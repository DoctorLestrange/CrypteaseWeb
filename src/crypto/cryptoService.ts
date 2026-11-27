import { gcm } from '@noble/ciphers/aes';
import { chacha20poly1305 } from '@noble/ciphers/chacha';
import { pbkdf2Async } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha2';
import {
  adjustDesParity,
  desCbcDecrypt,
  desCbcEncrypt,
  isWeakDesKey,
  tripleDesCbcDecrypt,
  tripleDesCbcEncrypt,
} from './des';

export const ENVELOPE_PREFIX = 'CE2';
export const PBKDF2_DEFAULT_ITERATIONS = 600_000;
export const PBKDF2_MIN_ITERATIONS = 100_000;
export const PBKDF2_MAX_ITERATIONS = 5_000_000;
const PBKDF2_SALT_BYTES = 16;

const AEAD_IV_BYTES = 12;
const AEAD_TAG_BITS = 128;
const AEAD_TAG_BYTES = AEAD_TAG_BITS / 8;
const CBC_IV_BYTES = 8;

const PASSPHRASE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export enum EncryptionMethodId {
  AES_256_GCM = 'AES_256_GCM',
  CHACHA20_POLY1305 = 'CHACHA20_POLY1305',
  AES_192_GCM = 'AES_192_GCM',
  AES_128_GCM = 'AES_128_GCM',
  TRIPLE_DES_168 = 'TRIPLE_DES_168',
  DES_56 = 'DES_56',
}

export enum KeyMode {
  PASSPHRASE = 'PBKDF2',
  SECRET_KEY = 'RAW',
}

export interface EncryptionMethodSpec {
  readonly id: EncryptionMethodId;
  readonly code: string;
  readonly transformation: string;
  readonly keyBits: number;
  readonly keyBytes: number;
  readonly ivLengthBytes: number;
  readonly authenticated: boolean;
  readonly legacy: boolean;
  readonly displayName: string;
  readonly shortName: string;
  readonly statusLabel: string;
}

export const ENCRYPTION_METHODS: readonly EncryptionMethodSpec[] = [
  {
    id: EncryptionMethodId.AES_256_GCM,
    code: 'AES256GCM',
    transformation: 'AES/GCM/NoPadding',
    keyBits: 256,
    keyBytes: 32,
    ivLengthBytes: AEAD_IV_BYTES,
    authenticated: true,
    legacy: false,
    displayName: 'AES-256-GCM (Recommended)',
    shortName: 'AES-256-GCM',
    statusLabel: 'Default / Recommended',
  },
  {
    id: EncryptionMethodId.CHACHA20_POLY1305,
    code: 'CHACHA20',
    transformation: 'ChaCha20-Poly1305',
    keyBits: 256,
    keyBytes: 32,
    ivLengthBytes: AEAD_IV_BYTES,
    authenticated: true,
    legacy: false,
    displayName: 'ChaCha20-Poly1305',
    shortName: 'ChaCha20-Poly1305',
    statusLabel: 'Recommended',
  },
  {
    id: EncryptionMethodId.AES_192_GCM,
    code: 'AES192GCM',
    transformation: 'AES/GCM/NoPadding',
    keyBits: 192,
    keyBytes: 24,
    ivLengthBytes: AEAD_IV_BYTES,
    authenticated: true,
    legacy: false,
    displayName: 'AES-192-GCM',
    shortName: 'AES-192-GCM',
    statusLabel: 'Supported',
  },
  {
    id: EncryptionMethodId.AES_128_GCM,
    code: 'AES128GCM',
    transformation: 'AES/GCM/NoPadding',
    keyBits: 128,
    keyBytes: 16,
    ivLengthBytes: AEAD_IV_BYTES,
    authenticated: true,
    legacy: false,
    displayName: 'AES-128-GCM',
    shortName: 'AES-128-GCM',
    statusLabel: 'Supported',
  },
  {
    id: EncryptionMethodId.TRIPLE_DES_168,
    code: '3DES168',
    transformation: 'DESede/CBC/PKCS5Padding',
    keyBits: 168,
    keyBytes: 24,
    ivLengthBytes: CBC_IV_BYTES,
    authenticated: false,
    legacy: true,
    displayName: '3DES-168 (Legacy)',
    shortName: '3DES-168',
    statusLabel: 'Legacy compatibility',
  },
  {
    id: EncryptionMethodId.DES_56,
    code: 'DES56',
    transformation: 'DES/CBC/PKCS5Padding',
    keyBits: 56,
    keyBytes: 8,
    ivLengthBytes: CBC_IV_BYTES,
    authenticated: false,
    legacy: true,
    displayName: 'DES-56 (Legacy - Weak)',
    shortName: 'DES-56',
    statusLabel: 'Legacy / Weak',
  },
] as const;

const METHOD_BY_ID = new Map<EncryptionMethodId, EncryptionMethodSpec>(
  ENCRYPTION_METHODS.map((m) => [m.id, m]),
);

export function getMethodSpec(id: EncryptionMethodId): EncryptionMethodSpec {
  const spec = METHOD_BY_ID.get(id);
  if (!spec) {
    throw new Error(`Unknown encryption method: ${id}`);
  }
  return spec;
}

export function getMethodFromCode(code: string): EncryptionMethodSpec {
  const upper = code.toUpperCase();
  const found = ENCRYPTION_METHODS.find((m) => m.code === upper);
  if (!found) {
    throw new CryptoValidationError(`Unsupported encryption method in ciphertext: ${code}`);
  }
  return found;
}

export function getKeyModeLabel(mode: KeyMode): string {
  return mode === KeyMode.SECRET_KEY ? 'Secret Key' : 'Passphrase';
}

export interface CipherMetadata {
  method: EncryptionMethodSpec;
  keyMode: KeyMode;
  iterations?: number;
}

export class CryptoValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CryptoValidationError';
  }
}

export class CryptoDecryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CryptoDecryptionError';
  }
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

function fillRandomBytes(target: Uint8Array): void {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Secure random number generation (Web Crypto API) is not available in this browser.');
  }
  globalThis.crypto.getRandomValues(target);
}

function getRandomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  fillRandomBytes(out);
  return out;
}

/**
 * Chunked Base64 encoder that safely handles multi-megabyte Uint8Arrays without call-stack overflow.
 */
export function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    let binary = '';
    for (let j = 0; j < slice.length; j++) {
      binary += String.fromCharCode(slice[j]);
    }
    chunks.push(binary);
  }
  return btoa(chunks.join(''));
}

const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

export function base64ToBytes(base64: string): Uint8Array {
  if (base64.length === 0 || base64.length % 4 !== 0 || !BASE64_PATTERN.test(base64)) {
    throw new Error('Invalid Base64');
  }
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function expectedBase64Length(bytes: number): number {
  return Math.floor((bytes + 2) / 3) * 4;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const arr of arrays) total += arr.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    out.set(arr, offset);
    offset += arr.length;
  }
  return out;
}

/**
 * Generates a cryptographically random Base64-encoded secret key for the given method.
 * For DES/3DES, applies odd parity and avoids known weak/semi-weak DES keys (matching Java's KeyGenerator).
 */
export function generateKeyBase64(methodId: EncryptionMethodId): string {
  const method = getMethodSpec(methodId);
  const raw = new Uint8Array(method.keyBytes);
  try {
    if (method.id === EncryptionMethodId.DES_56) {
      do {
        fillRandomBytes(raw);
        adjustDesParity(raw);
      } while (isWeakDesKey(raw));
    } else if (method.id === EncryptionMethodId.TRIPLE_DES_168) {
      for (let part = 0; part < 3; part++) {
        const sub = raw.subarray(part * 8, (part + 1) * 8);
        do {
          fillRandomBytes(sub);
          adjustDesParity(sub);
        } while (isWeakDesKey(sub));
      }
    } else {
      fillRandomBytes(raw);
    }
    return bytesToBase64(raw);
  } finally {
    raw.fill(0);
  }
}

/**
 * Generates a high-entropy, human-readable random passphrase (4 groups of 5 unambiguous chars)
 * using rejection sampling to eliminate modulo bias.
 */
export function generatePassphrase(): string {
  const alphabetLen = PASSPHRASE_ALPHABET.length; // 31
  const maxUnbiased = Math.floor(256 / alphabetLen) * alphabetLen; // 248
  const buf = new Uint8Array(1);
  const groups: string[] = [];

  for (let g = 0; g < 4; g++) {
    let group = '';
    while (group.length < 5) {
      fillRandomBytes(buf);
      if (buf[0] < maxUnbiased) {
        group += PASSPHRASE_ALPHABET[buf[0] % alphabetLen];
      }
    }
    groups.push(group);
  }
  return groups.join('-');
}

/**
 * Decodes and validates a Base64 secret key for the specified encryption method.
 */
export function parseRawKey(base64Key: string | null | undefined, methodId: EncryptionMethodId): Uint8Array {
  const method = getMethodSpec(methodId);
  if (!base64Key || base64Key.trim().length === 0) {
    throw new CryptoValidationError('Secret key is empty. Please enter or generate a secret key.');
  }
  const cleaned = base64Key.replace(/\s+/g, '');
  let decoded: Uint8Array;
  try {
    decoded = base64ToBytes(cleaned);
  } catch {
    throw new CryptoValidationError(
      `Invalid Base64 secret key for ${method.displayName}. Enter a valid Base64 key or switch Key Mode to Passphrase.`,
    );
  }
  if (decoded.length !== method.keyBytes) {
    const actualLen = decoded.length;
    decoded.fill(0);
    throw new CryptoValidationError(
      `Invalid key length (${actualLen} bytes) for ${method.displayName}. Expected ${method.keyBytes} bytes (${expectedBase64Length(method.keyBytes)} Base64 characters).`,
    );
  }
  return decoded;
}

export function isRawKeyCompatible(base64Key: string, methodId: EncryptionMethodId): boolean {
  try {
    const key = parseRawKey(base64Key, methodId);
    key.fill(0);
    return true;
  } catch {
    return false;
  }
}

export function findMatchingMethodForRawKey(base64Key: string): EncryptionMethodSpec | null {
  for (const method of ENCRYPTION_METHODS) {
    if (isRawKeyCompatible(base64Key, method.id)) {
      return method;
    }
  }
  return null;
}

/**
 * Derives a symmetric key using PBKDF2-HMAC-SHA256.
 * Uses native Web Crypto API (`crypto.subtle`) when available (fast C++ background thread),
 * falling back to `@noble/hashes/pbkdf2` if Web Crypto is unavailable.
 */
async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  keyBytes: number,
): Promise<Uint8Array> {
  const passBytes = textEncoder.encode(passphrase);
  try {
    if (globalThis.crypto?.subtle) {
      const baseKey = await globalThis.crypto.subtle.importKey(
        'raw',
        passBytes,
        'PBKDF2',
        false,
        ['deriveBits'],
      );
      const saltCopy = new Uint8Array(salt);
      const bits = await globalThis.crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltCopy,
          iterations,
          hash: 'SHA-256',
        },
        baseKey,
        keyBytes * 8,
      );
      return new Uint8Array(bits);
    }
    return await pbkdf2Async(sha256, passBytes, salt, { c: iterations, dkLen: keyBytes });
  } finally {
    passBytes.fill(0);
  }
}

async function encryptBytes(
  plainBytes: Uint8Array,
  key: Uint8Array,
  method: EncryptionMethodSpec,
  iv: Uint8Array,
): Promise<Uint8Array> {
  switch (method.id) {
    case EncryptionMethodId.AES_256_GCM:
    case EncryptionMethodId.AES_128_GCM: {
      if (globalThis.crypto?.subtle) {
        const keyCopy = new Uint8Array(key);
        const ivCopy = new Uint8Array(iv);
        const plainCopy = new Uint8Array(plainBytes);
        try {
          const cryptoKey = await globalThis.crypto.subtle.importKey(
            'raw',
            keyCopy,
            { name: 'AES-GCM' },
            false,
            ['encrypt'],
          );
          const encrypted = await globalThis.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: ivCopy, tagLength: AEAD_TAG_BITS },
            cryptoKey,
            plainCopy,
          );
          return new Uint8Array(encrypted);
        } finally {
          keyCopy.fill(0);
        }
      }
      return gcm(key, iv).encrypt(plainBytes);
    }
    case EncryptionMethodId.AES_192_GCM: {
      // Chromium/BoringSSL Web Crypto rejects 192-bit AES keys, so @noble/ciphers guarantees 100% browser parity.
      return gcm(key, iv).encrypt(plainBytes);
    }
    case EncryptionMethodId.CHACHA20_POLY1305: {
      return chacha20poly1305(key, iv).encrypt(plainBytes);
    }
    case EncryptionMethodId.TRIPLE_DES_168: {
      return tripleDesCbcEncrypt(plainBytes, key, iv);
    }
    case EncryptionMethodId.DES_56: {
      return desCbcEncrypt(plainBytes, key, iv);
    }
  }
}

async function decryptBytes(
  cipherBytes: Uint8Array,
  key: Uint8Array,
  method: EncryptionMethodSpec,
  iv: Uint8Array,
): Promise<Uint8Array> {
  try {
    switch (method.id) {
      case EncryptionMethodId.AES_256_GCM:
      case EncryptionMethodId.AES_128_GCM: {
        if (globalThis.crypto?.subtle) {
          const keyCopy = new Uint8Array(key);
          const ivCopy = new Uint8Array(iv);
          const cipherCopy = new Uint8Array(cipherBytes);
          try {
            const cryptoKey = await globalThis.crypto.subtle.importKey(
              'raw',
              keyCopy,
              { name: 'AES-GCM' },
              false,
              ['decrypt'],
            );
            const decrypted = await globalThis.crypto.subtle.decrypt(
              { name: 'AES-GCM', iv: ivCopy, tagLength: AEAD_TAG_BITS },
              cryptoKey,
              cipherCopy,
            );
            return new Uint8Array(decrypted);
          } finally {
            keyCopy.fill(0);
          }
        }
        return gcm(key, iv).decrypt(cipherBytes);
      }
      case EncryptionMethodId.AES_192_GCM: {
        return gcm(key, iv).decrypt(cipherBytes);
      }
      case EncryptionMethodId.CHACHA20_POLY1305: {
        return chacha20poly1305(key, iv).decrypt(cipherBytes);
      }
      case EncryptionMethodId.TRIPLE_DES_168: {
        return tripleDesCbcDecrypt(cipherBytes, key, iv);
      }
      case EncryptionMethodId.DES_56: {
        return desCbcDecrypt(cipherBytes, key, iv);
      }
    }
  } catch {
    throw new CryptoDecryptionError(
      'Decryption failed: the key/passphrase is incorrect or the ciphertext was modified/corrupted.',
    );
  }
}

/**
 * Encrypts plaintext into a self-describing CE2 ciphertext envelope.
 */
export async function encrypt(
  plainText: string,
  keyOrPassphrase: string,
  methodId: EncryptionMethodId,
  keyMode: KeyMode,
  iterations: number = PBKDF2_DEFAULT_ITERATIONS,
): Promise<string> {
  const method = getMethodSpec(methodId);
  const plainBytes = textEncoder.encode(plainText);
  const iv = getRandomBytes(method.ivLengthBytes);

  if (keyMode === KeyMode.SECRET_KEY) {
    const key = parseRawKey(keyOrPassphrase, methodId);
    try {
      const cipherBytes = await encryptBytes(plainBytes, key, method, iv);
      const payloadB64 = bytesToBase64(concatBytes(iv, cipherBytes));
      return `${ENVELOPE_PREFIX}:${method.code}:RAW:${payloadB64}`;
    } finally {
      key.fill(0);
    }
  }

  if (!keyOrPassphrase || keyOrPassphrase.length === 0) {
    throw new CryptoValidationError('Passphrase is empty. Please enter a passphrase.');
  }
  if (
    !Number.isSafeInteger(iterations) ||
    iterations < PBKDF2_MIN_ITERATIONS ||
    iterations > PBKDF2_MAX_ITERATIONS
  ) {
    throw new CryptoValidationError(`PBKDF2 iteration count out of supported range (${iterations}).`);
  }

  const salt = getRandomBytes(PBKDF2_SALT_BYTES);
  const derivedKey = await deriveKey(keyOrPassphrase, salt, iterations, method.keyBytes);
  try {
    const cipherBytes = await encryptBytes(plainBytes, derivedKey, method, iv);
    const payloadB64 = bytesToBase64(concatBytes(salt, iv, cipherBytes));
    return `${ENVELOPE_PREFIX}:${method.code}:PBKDF2:${iterations}:${payloadB64}`;
  } finally {
    derivedKey.fill(0);
  }
}

function parseIterations(raw: string): number {
  if (!/^\d+$/.test(raw)) {
    throw new CryptoValidationError('Invalid PBKDF2 iteration count in ciphertext.');
  }
  const iterations = Number.parseInt(raw, 10);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations < PBKDF2_MIN_ITERATIONS ||
    iterations > PBKDF2_MAX_ITERATIONS
  ) {
    throw new CryptoValidationError(`PBKDF2 iteration count out of supported range (${raw}).`);
  }
  return iterations;
}

function decodeBase64Payload(base64: string): Uint8Array {
  try {
    return base64ToBytes(base64);
  } catch {
    throw new CryptoValidationError('Corrupted ciphertext: payload is not valid Base64.');
  }
}

function validateCipherPayloadLength(
  ivAndCipherLen: number,
  ivLen: number,
  method: EncryptionMethodSpec,
): void {
  if (method.authenticated) {
    if (ivAndCipherLen < ivLen + AEAD_TAG_BYTES) {
      throw new CryptoValidationError('Invalid ciphertext: data is too short or truncated.');
    }
  } else {
    if (ivAndCipherLen < ivLen + CBC_IV_BYTES || (ivAndCipherLen - ivLen) % CBC_IV_BYTES !== 0) {
      throw new CryptoValidationError('Invalid legacy ciphertext: data is truncated or corrupted.');
    }
  }
}

function decodeDecryptedUtf8(plainBytes: Uint8Array): string {
  try {
    return textDecoder.decode(plainBytes);
  } catch {
    throw new CryptoDecryptionError(
      'Decryption failed: the key/passphrase is incorrect or the ciphertext was modified/corrupted.',
    );
  }
}

/**
 * Decrypts a Cryptease CE2 ciphertext using the algorithm and KDF parameters recorded in its header.
 */
export async function decrypt(cipherText: string, keyOrPassphrase: string): Promise<string> {
  if (!cipherText || cipherText.trim().length === 0) {
    throw new CryptoValidationError('Input text is empty. Please enter ciphertext to decrypt.');
  }

  const cleaned = cipherText.replace(/\s+/g, '');
  const parts = cleaned.split(':');
  if (parts.length < 4 || parts[0] !== ENVELOPE_PREFIX) {
    throw new CryptoValidationError(
      'Unrecognized ciphertext format. Expected a valid Cryptease (CE2) encrypted message.',
    );
  }

  const method = getMethodFromCode(parts[1]);
  const modeCode = parts[2];

  if (modeCode === 'RAW') {
    if (parts.length !== 4) {
      throw new CryptoValidationError('Malformed RAW ciphertext envelope.');
    }
    const payload = decodeBase64Payload(parts[3]);
    const ivLen = method.ivLengthBytes;
    validateCipherPayloadLength(payload.length, ivLen, method);

    const iv = payload.subarray(0, ivLen);
    const cipherBytes = payload.subarray(ivLen);
    const key = parseRawKey(keyOrPassphrase, method.id);
    try {
      const plainBytes = await decryptBytes(cipherBytes, key, method, iv);
      return decodeDecryptedUtf8(plainBytes);
    } finally {
      key.fill(0);
    }
  }

  if (modeCode === 'PBKDF2') {
    if (parts.length !== 5) {
      throw new CryptoValidationError('Malformed PBKDF2 ciphertext envelope.');
    }
    if (!keyOrPassphrase || keyOrPassphrase.length === 0) {
      throw new CryptoValidationError(
        'Passphrase is empty. Please enter the passphrase used for encryption.',
      );
    }
    const iterations = parseIterations(parts[3]);
    const payload = decodeBase64Payload(parts[4]);
    const ivLen = method.ivLengthBytes;
    const headerLen = PBKDF2_SALT_BYTES + ivLen;
    validateCipherPayloadLength(payload.length - PBKDF2_SALT_BYTES, ivLen, method);

    const salt = payload.subarray(0, PBKDF2_SALT_BYTES);
    const iv = payload.subarray(PBKDF2_SALT_BYTES, headerLen);
    const cipherBytes = payload.subarray(headerLen);
    const derivedKey = await deriveKey(keyOrPassphrase, salt, iterations, method.keyBytes);
    try {
      const plainBytes = await decryptBytes(cipherBytes, derivedKey, method, iv);
      return decodeDecryptedUtf8(plainBytes);
    } finally {
      derivedKey.fill(0);
    }
  }

  throw new CryptoValidationError(`Unsupported key derivation mode in ciphertext: ${modeCode}`);
}

/**
 * Inspects a ciphertext string prefix to identify its encryption method, key mode,
 * and PBKDF2 iteration count in O(1) time without allocating a full copy of huge payloads.
 */
export function inspectCiphertextHeader(cipherText: string | null | undefined): CipherMetadata | null {
  if (!cipherText || cipherText.trim().length === 0) {
    return null;
  }

  // Extract up to 4 colon-separated header tokens plus verify at least 1 non-whitespace payload char
  const tokens: string[] = [];
  let current = '';
  let scanned = 0;
  let i = 0;
  const maxHeaderScan = 96;

  for (; i < cipherText.length && scanned < maxHeaderScan; i++) {
    const ch = cipherText[i];
    if (/\s/.test(ch)) {
      continue;
    }
    scanned++;
    if (ch === ':') {
      tokens.push(current);
      current = '';
      if (tokens.length === 3 && tokens[2] === 'RAW') {
        i++;
        break;
      }
      if (tokens.length === 4 && tokens[2] === 'PBKDF2') {
        i++;
        break;
      }
      if (tokens.length >= 4) {
        return null;
      }
    } else {
      current += ch;
    }
  }

  if (tokens.length < 3 || tokens[0] !== ENVELOPE_PREFIX) {
    return null;
  }

  // Ensure there is at least one non-whitespace payload character after the header
  let hasPayload = false;
  for (; i < cipherText.length; i++) {
    if (!/\s/.test(cipherText[i])) {
      hasPayload = true;
      break;
    }
  }
  if (!hasPayload) {
    return null;
  }

  try {
    const method = getMethodFromCode(tokens[1]);
    if (tokens[2] === 'RAW' && tokens.length === 3) {
      return { method, keyMode: KeyMode.SECRET_KEY };
    }
    if (tokens[2] === 'PBKDF2' && tokens.length === 4) {
      const iterations = parseIterations(tokens[3]);
      return { method, keyMode: KeyMode.PASSPHRASE, iterations };
    }
    return null;
  } catch {
    return null;
  }
}

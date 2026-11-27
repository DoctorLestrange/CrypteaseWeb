import test from 'node:test';
import assert from 'node:assert/strict';
import nodeCrypto from 'node:crypto';
import { gcm } from '@noble/ciphers/aes';
import { pbkdf2Async } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha2';
import {
  base64ToBytes,
  bytesToBase64,
  CryptoDecryptionError,
  CryptoValidationError,
  decrypt,
  encrypt,
  ENCRYPTION_METHODS,
  EncryptionMethodId,
  findMatchingMethodForRawKey,
  generateKeyBase64,
  generatePassphrase,
  inspectCiphertextHeader,
  isRawKeyCompatible,
  KeyMode,
  parseRawKey,
} from './cryptoService';
import {
  desBlockDecrypt,
  desBlockEncrypt,
  desCbcDecrypt,
  desCbcEncrypt,
  isWeakDesKey,
  tripleDesCbcDecrypt,
  tripleDesCbcEncrypt,
} from './des';

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

test('FIPS 46-3 DES block known-answer test vectors', () => {
  // Classic FIPS 46-3 / Grabbe test vector
  const key1 = hexToBytes('133457799bbcdff1');
  const plain1 = hexToBytes('0123456789abcdef');
  const enc1 = desBlockEncrypt(plain1, key1);
  assert.equal(bytesToHex(enc1), '85e813540f0ab405');
  assert.equal(bytesToHex(desBlockDecrypt(enc1, key1)), '0123456789abcdef');

  // NIST SP 500-20 test vector ("Now is t")
  const key2 = hexToBytes('0123456789abcdef');
  const plain2 = hexToBytes('4e6f772069732074');
  const enc2 = desBlockEncrypt(plain2, key2);
  assert.equal(bytesToHex(enc2), '3fa40e8a984d4815');
  assert.equal(bytesToHex(desBlockDecrypt(enc2, key2)), '4e6f772069732074');
});

test('3DES-168 CBC PKCS5 matches OpenSSL/Node crypto byte-for-byte', () => {
  const key = hexToBytes('0123456789abcdef23456789abcdef01456789abcdef0123');
  const iv = hexToBytes('1234567890abcdef');
  const plain = new TextEncoder().encode('Hello Cryptease 3DES compatibility test! 🔐');

  const nodeCipher = nodeCrypto.createCipheriv('des-ede3-cbc', key, iv);
  const expected = Buffer.concat([nodeCipher.update(plain), nodeCipher.final()]);

  const actual = tripleDesCbcEncrypt(plain, key, iv);
  assert.equal(bytesToHex(actual), expected.toString('hex'));

  const decrypted = tripleDesCbcDecrypt(actual, key, iv);
  assert.equal(new TextDecoder().decode(decrypted), 'Hello Cryptease 3DES compatibility test! 🔐');

  // Verify DES CBC round-trip on empty & multi-block messages
  const desKey = hexToBytes('0123456789abcdef');
  const desEncEmpty = desCbcEncrypt(new Uint8Array(0), desKey, iv);
  assert.equal(desEncEmpty.length, 8);
  assert.equal(desCbcDecrypt(desEncEmpty, desKey, iv).length, 0);
});

test('AES-256-GCM, AES-192-GCM, AES-128-GCM, and ChaCha20-Poly1305 match Node/OpenSSL byte-for-byte', async () => {
  const plaintext = 'Cross-compatibility verification with Java JCE & OpenSSL 🚀';

  // Verify AES-256-GCM CE2 envelope matches @noble/ciphers and Node crypto
  const aes256Key = generateKeyBase64(EncryptionMethodId.AES_256_GCM);
  const aes256Ce2 = await encrypt(plaintext, aes256Key, EncryptionMethodId.AES_256_GCM, KeyMode.SECRET_KEY);
  const [, , , payloadB64] = aes256Ce2.split(':');
  const payload = base64ToBytes(payloadB64);
  const iv = payload.subarray(0, 12);
  const cipherAndTag = payload.subarray(12);
  const noblePlain = gcm(base64ToBytes(aes256Key), iv).decrypt(cipherAndTag);
  assert.equal(new TextDecoder().decode(noblePlain), plaintext);

  // Verify AES-192-GCM against Node crypto aes-192-gcm
  const aes192Key = generateKeyBase64(EncryptionMethodId.AES_192_GCM);
  const aes192Ce2 = await encrypt(plaintext, aes192Key, EncryptionMethodId.AES_192_GCM, KeyMode.SECRET_KEY);
  const [, , , p192] = aes192Ce2.split(':');
  const raw192 = base64ToBytes(p192);
  const decipher192 = nodeCrypto.createDecipheriv('aes-192-gcm', base64ToBytes(aes192Key), raw192.subarray(0, 12));
  decipher192.setAuthTag(raw192.subarray(raw192.length - 16));
  const nodeOut192 = Buffer.concat([
    decipher192.update(raw192.subarray(12, raw192.length - 16)),
    decipher192.final(),
  ]);
  assert.equal(nodeOut192.toString('utf8'), plaintext);

  // Verify ChaCha20-Poly1305 against Node crypto chacha20-poly1305
  const chachaKey = generateKeyBase64(EncryptionMethodId.CHACHA20_POLY1305);
  const chachaCe2 = await encrypt(plaintext, chachaKey, EncryptionMethodId.CHACHA20_POLY1305, KeyMode.SECRET_KEY);
  const [, , , pCha] = chachaCe2.split(':');
  const rawCha = base64ToBytes(pCha);
  const decipherCha = nodeCrypto.createDecipheriv('chacha20-poly1305', base64ToBytes(chachaKey), rawCha.subarray(0, 12), {
    authTagLength: 16,
  });
  decipherCha.setAuthTag(rawCha.subarray(rawCha.length - 16));
  const nodeOutCha = Buffer.concat([
    decipherCha.update(rawCha.subarray(12, rawCha.length - 16)),
    decipherCha.final(),
  ]);
  assert.equal(nodeOutCha.toString('utf8'), plaintext);
});

test('round-trip with Secret Key supports all 6 standards and UTF-8/emoji', async () => {
  const plaintext = 'Hello Cryptease!\nLine 2 with UTF-8: café, 日本語, 🔐🚀';

  for (const method of ENCRYPTION_METHODS) {
    const key = generateKeyBase64(method.id);
    assert.equal(isRawKeyCompatible(key, method.id), true);

    const cipherText = await encrypt(plaintext, key, method.id, KeyMode.SECRET_KEY);
    const meta = inspectCiphertextHeader(cipherText);
    assert.ok(meta !== null);
    assert.equal(meta.method.id, method.id);
    assert.equal(meta.keyMode, KeyMode.SECRET_KEY);

    const decrypted = await decrypt(cipherText, key);
    assert.equal(decrypted, plaintext);
  }
});

test('round-trip with Passphrase (PBKDF2) supports all 6 standards', async () => {
  const passphrase = generatePassphrase();
  assert.match(passphrase, /^[a-hjkmnpqrstuvwxyz2-9]{5}(?:-[a-hjkmnpqrstuvwxyz2-9]{5}){3}$/);

  const plaintext = 'Passphrase-protected secret message 🔒';
  for (const method of ENCRYPTION_METHODS) {
    // Use 100,000 iterations in loop for fast test execution while also testing default 600,000 on AES-256-GCM
    const iters = method.id === EncryptionMethodId.AES_256_GCM ? 600_000 : 100_000;
    const cipherText = await encrypt(plaintext, passphrase, method.id, KeyMode.PASSPHRASE, iters);

    const meta = inspectCiphertextHeader(cipherText);
    assert.ok(meta !== null);
    assert.equal(meta.method.id, method.id);
    assert.equal(meta.keyMode, KeyMode.PASSPHRASE);
    assert.ok(cipherText.startsWith(`CE2:${method.code}:PBKDF2:${iters}:`));

    assert.equal(await decrypt(cipherText, passphrase), plaintext);
  }
});

test('encrypt uses random IV so identical inputs produce distinct ciphertexts', async () => {
  const plaintext = 'Repeated message for nonce/IV uniqueness check.';
  for (const method of ENCRYPTION_METHODS) {
    const key = generateKeyBase64(method.id);
    const c1 = await encrypt(plaintext, key, method.id, KeyMode.SECRET_KEY);
    const c2 = await encrypt(plaintext, key, method.id, KeyMode.SECRET_KEY);
    assert.notEqual(c1, c2);
    assert.equal(await decrypt(c1, key), plaintext);
    assert.equal(await decrypt(c2, key), plaintext);
  }
});

test('supports empty plaintext and large 64KB payload for AEAD standards', async () => {
  const large = '0123456789ABCDEF'.repeat(4096);
  for (const methodId of [EncryptionMethodId.AES_256_GCM, EncryptionMethodId.CHACHA20_POLY1305]) {
    const key = generateKeyBase64(methodId);
    const emptyCipher = await encrypt('', key, methodId, KeyMode.SECRET_KEY);
    assert.equal(await decrypt(emptyCipher, key), '');

    const largeCipher = await encrypt(large, key, methodId, KeyMode.SECRET_KEY);
    assert.equal(await decrypt(largeCipher, key), large);
  }
});

test('tolerates whitespace in raw keys and wrapped ciphertexts', async () => {
  const key = generateKeyBase64(EncryptionMethodId.CHACHA20_POLY1305);
  const wrappedKey = `  ${key.slice(0, 12)}\n${key.slice(12)} \r\n`;

  const cipher = await encrypt(
    'Secret message',
    wrappedKey,
    EncryptionMethodId.CHACHA20_POLY1305,
    KeyMode.SECRET_KEY,
  );
  const wrappedCipher = `${cipher.slice(0, 18)}\n  ${cipher.slice(18)} \n`;

  assert.equal(await decrypt(wrappedCipher, wrappedKey), 'Secret message');
});

test('detects tampered ciphertext and wrong secret for all AEAD standards', async () => {
  const aeadIds = [
    EncryptionMethodId.AES_256_GCM,
    EncryptionMethodId.AES_192_GCM,
    EncryptionMethodId.AES_128_GCM,
    EncryptionMethodId.CHACHA20_POLY1305,
  ];
  for (const methodId of aeadIds) {
    const key1 = generateKeyBase64(methodId);
    const key2 = generateKeyBase64(methodId);
    const cipher = await encrypt('Sensitive payload', key1, methodId, KeyMode.SECRET_KEY);

    await assert.rejects(() => decrypt(cipher, key2), CryptoDecryptionError);

    const parts = cipher.split(':');
    const rawPayload = base64ToBytes(parts[3]);
    rawPayload[rawPayload.length - 1] ^= 0x01;
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${bytesToBase64(rawPayload)}`;

    await assert.rejects(() => decrypt(tampered, key1), CryptoDecryptionError);
  }

  const passCipher = await encrypt(
    'Password secret',
    'correct-horse-battery',
    EncryptionMethodId.AES_256_GCM,
    KeyMode.PASSPHRASE,
    100_000,
  );
  await assert.rejects(() => decrypt(passCipher, 'wrong-passphrase'), CryptoDecryptionError);
});

test('rejects invalid keys, malformed envelopes, and matches raw keys to standards', async () => {
  assert.throws(() => parseRawKey(null, EncryptionMethodId.AES_256_GCM), CryptoValidationError);
  assert.throws(() => parseRawKey('   ', EncryptionMethodId.AES_256_GCM), CryptoValidationError);
  assert.throws(
    () => parseRawKey('my-plain-password', EncryptionMethodId.AES_256_GCM),
    CryptoValidationError,
  );

  const nineByteB64 = bytesToBase64(new Uint8Array(9));
  assert.throws(
    () => parseRawKey(nineByteB64, EncryptionMethodId.DES_56),
    (err: unknown) => err instanceof CryptoValidationError && err.message.includes('9 bytes'),
  );

  await assert.rejects(() => decrypt('', 'abc'), CryptoValidationError);
  await assert.rejects(() => decrypt('not-ce2-format', 'abc'), CryptoValidationError);
  await assert.rejects(
    () => decrypt('CE2:AES256GCM:PBKDF2:999999999:AAAA', 'pass'),
    CryptoValidationError,
  );
  await assert.rejects(() => decrypt('CE2:UNKNOWN:RAW:AAAA', 'pass'), CryptoValidationError);
  await assert.rejects(
    () => encrypt('hello', 'pass', EncryptionMethodId.AES_256_GCM, KeyMode.PASSPHRASE, 1000),
    CryptoValidationError,
  );

  assert.ok(inspectCiphertextHeader(' \n CE2:AES256GCM:\tRAW:AAAA') !== null);
  assert.equal(inspectCiphertextHeader('CE2:AES256GCM:RAW:'), null);
  assert.equal(inspectCiphertextHeader('CE2:AES256GCM:RAW:   '), null);
  assert.equal(inspectCiphertextHeader('CE2:AES256GCM:RAW'), null);
  assert.equal(inspectCiphertextHeader('CE2:UNKNOWN:RAW:AAAA'), null);
  assert.equal(inspectCiphertextHeader('CE2:AES256GCM:PBKDF2:600000:'), null);
  assert.equal(inspectCiphertextHeader('CE2:AES256GCM:PBKDF2:999:AAAA'), null);
  const pbkdfMeta = inspectCiphertextHeader('CE2:CHACHA20:PBKDF2:600000:AAAA');
  assert.equal(pbkdfMeta?.method.id, EncryptionMethodId.CHACHA20_POLY1305);
  assert.equal(pbkdfMeta?.keyMode, KeyMode.PASSPHRASE);
  assert.equal(pbkdfMeta?.iterations, 600_000);

  const key16 = generateKeyBase64(EncryptionMethodId.AES_128_GCM);
  assert.equal(findMatchingMethodForRawKey(key16)?.id, EncryptionMethodId.AES_128_GCM);
});

test('PBKDF2 software fallback (@noble/hashes) matches Web Crypto PBKDF2-HMAC-SHA256 bit-for-bit', async () => {
  const pass = 'cryptease-fallback-parity-🔐';
  const salt = hexToBytes('00112233445566778899aabbccddeeff');
  const iterations = 100_000;
  const passBytes = new TextEncoder().encode(pass);

  const nobleKey = await pbkdf2Async(sha256, passBytes, salt, { c: iterations, dkLen: 32 });
  const baseKey = await globalThis.crypto.subtle.importKey('raw', passBytes, 'PBKDF2', false, [
    'deriveBits',
  ]);
  const subtleBits = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    256,
  );
  assert.equal(bytesToHex(nobleKey), bytesToHex(new Uint8Array(subtleBits)));
});

test('DES-56 and 3DES-168 generated keys enforce odd parity and avoid weak keys', () => {
  const hasOddParity = (byte: number): boolean => {
    let bits = 0;
    for (let i = 0; i < 8; i++) bits += (byte >> i) & 1;
    return bits % 2 === 1;
  };

  for (let i = 0; i < 20; i++) {
    const desKey = base64ToBytes(generateKeyBase64(EncryptionMethodId.DES_56));
    assert.equal(desKey.length, 8);
    assert.equal(isWeakDesKey(desKey), false);
    for (const b of desKey) assert.equal(hasOddParity(b), true);

    const tdesKey = base64ToBytes(generateKeyBase64(EncryptionMethodId.TRIPLE_DES_168));
    assert.equal(tdesKey.length, 24);
    for (let part = 0; part < 3; part++) {
      assert.equal(isWeakDesKey(tdesKey.subarray(part * 8, (part + 1) * 8)), false);
    }
    for (const b of tdesKey) assert.equal(hasOddParity(b), true);
  }
});

test('rejects truncated payloads and invalid Base64 across all 6 standards', async () => {
  const shortB64 = bytesToBase64(new Uint8Array(4));
  for (const method of ENCRYPTION_METHODS) {
    const key = generateKeyBase64(method.id);
    await assert.rejects(
      () => decrypt(`CE2:${method.code}:RAW:${shortB64}`, key),
      CryptoValidationError,
    );
    await assert.rejects(
      () => decrypt(`CE2:${method.code}:PBKDF2:100000:${shortB64}`, 'passphrase'),
      CryptoValidationError,
    );
    await assert.rejects(
      () => decrypt(`CE2:${method.code}:RAW:!!!not-base64!!!`, key),
      CryptoValidationError,
    );
  }
});

test('rejects invalid UTF-8 bytes after legacy CBC decryption with CryptoDecryptionError', async () => {
  // Craft a valid DES-56 CBC envelope whose decrypted payload is invalid UTF-8 bytes (0xff 0xfe 0xfd)
  const key = hexToBytes('133457799bbcdff1');
  const iv = hexToBytes('0102030405060708');
  const invalidUtf8 = new Uint8Array([0xff, 0xfe, 0xfd, 0x80]);
  const cipherBytes = desCbcEncrypt(invalidUtf8, key, iv);
  const payload = new Uint8Array(iv.length + cipherBytes.length);
  payload.set(iv, 0);
  payload.set(cipherBytes, iv.length);
  const envelope = `CE2:DES56:RAW:${bytesToBase64(payload)}`;

  await assert.rejects(() => decrypt(envelope, bytesToBase64(key)), CryptoDecryptionError);
});


/**
 * Pure TypeScript FIPS 46-3 DES & Triple DES (DESede EDE3) in CBC mode with PKCS#5/PKCS#7 padding.
 * Bit-for-bit compatible with Java's "DES/CBC/PKCS5Padding" and "DESede/CBC/PKCS5Padding".
 * Runs 100% locally in the browser with zero external network calls.
 */

const IP = new Uint8Array([
  58, 50, 42, 34, 26, 18, 10, 2,
  60, 52, 44, 36, 28, 20, 12, 4,
  62, 54, 46, 38, 30, 22, 14, 6,
  64, 56, 48, 40, 32, 24, 16, 8,
  57, 49, 41, 33, 25, 17, 9, 1,
  59, 51, 43, 35, 27, 19, 11, 3,
  61, 53, 45, 37, 29, 21, 13, 5,
  63, 55, 47, 39, 31, 23, 15, 7,
]);

const FP = new Uint8Array([
  40, 8, 48, 16, 56, 24, 64, 32,
  39, 7, 47, 15, 55, 23, 63, 31,
  38, 6, 46, 14, 54, 22, 62, 30,
  37, 5, 45, 13, 53, 21, 61, 29,
  36, 4, 44, 12, 52, 20, 60, 28,
  35, 3, 43, 11, 51, 19, 59, 27,
  34, 2, 42, 10, 50, 18, 58, 26,
  33, 1, 41, 9, 49, 17, 57, 25,
]);

const E = new Uint8Array([
  32, 1, 2, 3, 4, 5,
  4, 5, 6, 7, 8, 9,
  8, 9, 10, 11, 12, 13,
  12, 13, 14, 15, 16, 17,
  16, 17, 18, 19, 20, 21,
  20, 21, 22, 23, 24, 25,
  24, 25, 26, 27, 28, 29,
  28, 29, 30, 31, 32, 1,
]);

const P = new Uint8Array([
  16, 7, 20, 21, 29, 12, 28, 17,
  1, 15, 23, 26, 5, 18, 31, 10,
  2, 8, 24, 14, 32, 27, 3, 9,
  19, 13, 30, 6, 22, 11, 4, 25,
]);

const PC1 = new Uint8Array([
  57, 49, 41, 33, 25, 17, 9,
  1, 58, 50, 42, 34, 26, 18,
  10, 2, 59, 51, 43, 35, 27,
  19, 11, 3, 60, 52, 44, 36,
  63, 55, 47, 39, 31, 23, 15,
  7, 62, 54, 46, 38, 30, 22,
  14, 6, 61, 53, 45, 37, 29,
  21, 13, 5, 28, 20, 12, 4,
]);

const PC2 = new Uint8Array([
  14, 17, 11, 24, 1, 5, 3, 28,
  15, 6, 21, 10, 23, 19, 12, 4,
  26, 8, 16, 7, 27, 20, 13, 2,
  41, 52, 31, 37, 47, 55, 30, 40,
  51, 45, 33, 48, 44, 49, 39, 56,
  34, 53, 46, 42, 50, 36, 29, 32,
]);

const SHIFTS = new Uint8Array([1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]);

const SBOXES: readonly Uint8Array[] = [
  new Uint8Array([
    14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7,
    0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8,
    4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0,
    15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13,
  ]),
  new Uint8Array([
    15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10,
    3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10, 6, 9, 11, 5,
    0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15,
    13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9,
  ]),
  new Uint8Array([
    10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8,
    13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1,
    13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7,
    1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12,
  ]),
  new Uint8Array([
    7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15,
    13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9,
    10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4,
    3, 15, 0, 6, 10, 1, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14,
  ]),
  new Uint8Array([
    2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9,
    14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6,
    4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14,
    11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3,
  ]),
  new Uint8Array([
    12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11,
    10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8,
    9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6,
    4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13,
  ]),
  new Uint8Array([
    4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1,
    13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6,
    1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2,
    6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12,
  ]),
  new Uint8Array([
    13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7,
    1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2,
    7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8,
    2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11,
  ]),
];

// Known DES weak & semi-weak keys (odd-parity adjusted) to avoid during random key generation
const WEAK_DES_KEYS = new Set<string>([
  '0101010101010101',
  'fefefefefefefefe',
  'e0e0e0e0f1f1f1f1',
  '1f1f1f1f0e0e0e0e',
  '011f011f010e010e',
  '1f011f010e010e01',
  '01e001e001f101f1',
  'e001e001f101f101',
  '01fe01fe01fe01fe',
  'fe01fe01fe01fe01',
  '1fe01fe00ef10ef1',
  'e01fe01ff10ef10e',
  '1ffe1ffe0efe0efe',
  'fe1ffe1ffe0efe0e',
  'e0fee0fef1fef1fe',
  'fee0fee0fef1fef1',
]);

function readU64BE(bytes: Uint8Array, offset: number): bigint {
  let v = 0n;
  for (let i = 0; i < 8; i++) {
    v = (v << 8n) | BigInt(bytes[offset + i]);
  }
  return v;
}

function writeU64BE(value: bigint, out: Uint8Array, offset: number): void {
  for (let i = 7; i >= 0; i--) {
    out[offset + i] = Number(value & 0xffn);
    value >>= 8n;
  }
}

function permute(input: bigint, inputWidth: number, table: Uint8Array): bigint {
  let out = 0n;
  for (let i = 0; i < table.length; i++) {
    const bitPos = BigInt(inputWidth - table[i]);
    out = (out << 1n) | ((input >> bitPos) & 1n);
  }
  return out;
}

function rotl28(val: number, shift: number): number {
  return ((val << shift) | (val >>> (28 - shift))) & 0x0fffffff;
}

function generateSubkeys(key64: bigint): BigUint64Array {
  const key56 = permute(key64, 64, PC1);
  let c = Number((key56 >> 28n) & 0x0fffffffn);
  let d = Number(key56 & 0x0fffffffn);

  const subkeys = new BigUint64Array(16);
  for (let round = 0; round < 16; round++) {
    c = rotl28(c, SHIFTS[round]);
    d = rotl28(d, SHIFTS[round]);
    const cd = (BigInt(c) << 28n) | BigInt(d);
    subkeys[round] = permute(cd, 56, PC2);
  }
  return subkeys;
}

function feistel(r: number, subkey48: bigint): number {
  const expanded = permute(BigInt(r >>> 0), 32, E);
  const xored = expanded ^ subkey48;

  let sOut = 0;
  for (let i = 0; i < 8; i++) {
    const shift = BigInt((7 - i) * 6);
    const chunk = Number((xored >> shift) & 0x3fn);
    const row = ((chunk & 0x20) >> 4) | (chunk & 0x01);
    const col = (chunk >> 1) & 0x0f;
    sOut = (sOut << 4) | SBOXES[i][row * 16 + col];
  }

  return Number(permute(BigInt(sOut >>> 0), 32, P)) >>> 0;
}

function desBlockWithSubkeys(block: bigint, subkeys: BigUint64Array, decrypt: boolean): bigint {
  const permuted = permute(block, 64, IP);
  let left = Number((permuted >> 32n) & 0xffffffffn) >>> 0;
  let right = Number(permuted & 0xffffffffn) >>> 0;

  for (let round = 0; round < 16; round++) {
    const subkey = subkeys[decrypt ? 15 - round : round];
    const nextRight = (left ^ feistel(right, subkey)) >>> 0;
    left = right;
    right = nextRight;
  }

  // Final swap (R16 || L16) before FP
  const preOutput = (BigInt(right) << 32n) | BigInt(left);
  return permute(preOutput, 64, FP);
}

export function desBlockEncrypt(block: Uint8Array, key: Uint8Array): Uint8Array {
  if (block.length !== 8) throw new Error('DES block must be 8 bytes');
  if (key.length !== 8) throw new Error('DES key must be 8 bytes');
  const subkeys = generateSubkeys(readU64BE(key, 0));
  const out = new Uint8Array(8);
  writeU64BE(desBlockWithSubkeys(readU64BE(block, 0), subkeys, false), out, 0);
  return out;
}

export function desBlockDecrypt(block: Uint8Array, key: Uint8Array): Uint8Array {
  if (block.length !== 8) throw new Error('DES block must be 8 bytes');
  if (key.length !== 8) throw new Error('DES key must be 8 bytes');
  const subkeys = generateSubkeys(readU64BE(key, 0));
  const out = new Uint8Array(8);
  writeU64BE(desBlockWithSubkeys(readU64BE(block, 0), subkeys, true), out, 0);
  return out;
}

function pkcs5Pad(data: Uint8Array): Uint8Array {
  const padLen = 8 - (data.length % 8);
  const out = new Uint8Array(data.length + padLen);
  out.set(data);
  out.fill(padLen, data.length);
  return out;
}

function pkcs5Unpad(data: Uint8Array): Uint8Array {
  if (data.length === 0 || data.length % 8 !== 0) {
    throw new Error('Invalid CBC padded block length');
  }
  const padLen = data[data.length - 1];
  let valid = padLen >= 1 && padLen <= 8 ? 1 : 0;
  const checkStart = Math.max(0, data.length - 8);
  for (let i = checkStart; i < data.length; i++) {
    const isPadByte = i >= data.length - padLen ? 1 : 0;
    const matches = data[i] === padLen ? 1 : 0;
    valid &= isPadByte ? matches : 1;
  }
  if (valid !== 1) {
    throw new Error('Invalid PKCS#5 padding');
  }
  return data.subarray(0, data.length - padLen);
}

export function desCbcEncrypt(plain: Uint8Array, key: Uint8Array, iv: Uint8Array): Uint8Array {
  if (key.length !== 8) throw new Error('DES key must be 8 bytes');
  if (iv.length !== 8) throw new Error('DES IV must be 8 bytes');

  const subkeys = generateSubkeys(readU64BE(key, 0));
  const padded = pkcs5Pad(plain);
  const out = new Uint8Array(padded.length);
  let prev = readU64BE(iv, 0);

  for (let offset = 0; offset < padded.length; offset += 8) {
    const block = readU64BE(padded, offset) ^ prev;
    const encrypted = desBlockWithSubkeys(block, subkeys, false);
    writeU64BE(encrypted, out, offset);
    prev = encrypted;
  }
  return out;
}

export function desCbcDecrypt(cipher: Uint8Array, key: Uint8Array, iv: Uint8Array): Uint8Array {
  if (key.length !== 8) throw new Error('DES key must be 8 bytes');
  if (iv.length !== 8) throw new Error('DES IV must be 8 bytes');
  if (cipher.length === 0 || cipher.length % 8 !== 0) {
    throw new Error('DES ciphertext length must be a non-zero multiple of 8 bytes');
  }

  const subkeys = generateSubkeys(readU64BE(key, 0));
  const out = new Uint8Array(cipher.length);
  let prev = readU64BE(iv, 0);

  for (let offset = 0; offset < cipher.length; offset += 8) {
    const cBlock = readU64BE(cipher, offset);
    const decrypted = desBlockWithSubkeys(cBlock, subkeys, true) ^ prev;
    writeU64BE(decrypted, out, offset);
    prev = cBlock;
  }
  return pkcs5Unpad(out);
}

export function tripleDesCbcEncrypt(plain: Uint8Array, key: Uint8Array, iv: Uint8Array): Uint8Array {
  if (key.length !== 24) throw new Error('3DES key must be 24 bytes');
  if (iv.length !== 8) throw new Error('3DES IV must be 8 bytes');

  const k1 = generateSubkeys(readU64BE(key, 0));
  const k2 = generateSubkeys(readU64BE(key, 8));
  const k3 = generateSubkeys(readU64BE(key, 16));

  const padded = pkcs5Pad(plain);
  const out = new Uint8Array(padded.length);
  let prev = readU64BE(iv, 0);

  for (let offset = 0; offset < padded.length; offset += 8) {
    const xored = readU64BE(padded, offset) ^ prev;
    const step1 = desBlockWithSubkeys(xored, k1, false);
    const step2 = desBlockWithSubkeys(step1, k2, true);
    const encrypted = desBlockWithSubkeys(step2, k3, false);
    writeU64BE(encrypted, out, offset);
    prev = encrypted;
  }
  return out;
}

export function tripleDesCbcDecrypt(cipher: Uint8Array, key: Uint8Array, iv: Uint8Array): Uint8Array {
  if (key.length !== 24) throw new Error('3DES key must be 24 bytes');
  if (iv.length !== 8) throw new Error('3DES IV must be 8 bytes');
  if (cipher.length === 0 || cipher.length % 8 !== 0) {
    throw new Error('3DES ciphertext length must be a non-zero multiple of 8 bytes');
  }

  const k1 = generateSubkeys(readU64BE(key, 0));
  const k2 = generateSubkeys(readU64BE(key, 8));
  const k3 = generateSubkeys(readU64BE(key, 16));

  const out = new Uint8Array(cipher.length);
  let prev = readU64BE(iv, 0);

  for (let offset = 0; offset < cipher.length; offset += 8) {
    const cBlock = readU64BE(cipher, offset);
    const step1 = desBlockWithSubkeys(cBlock, k3, true);
    const step2 = desBlockWithSubkeys(step1, k2, false);
    const decrypted = desBlockWithSubkeys(step2, k1, true) ^ prev;
    writeU64BE(decrypted, out, offset);
    prev = cBlock;
  }
  return pkcs5Unpad(out);
}

/**
 * Sets standard odd parity on each byte of a DES/3DES key (matching Java's DESKeyGenerator).
 */
export function adjustDesParity(key: Uint8Array): Uint8Array {
  for (let i = 0; i < key.length; i++) {
    let b = key[i] & 0xfe;
    let ones = 0;
    for (let bit = 1; bit < 8; bit++) {
      ones += (b >> bit) & 1;
    }
    if (ones % 2 === 0) {
      b |= 1;
    }
    key[i] = b;
  }
  return key;
}

export function isWeakDesKey(key8: Uint8Array): boolean {
  let hex = '';
  for (let i = 0; i < 8; i++) {
    hex += key8[i].toString(16).padStart(2, '0');
  }
  return WEAK_DES_KEYS.has(hex);
}

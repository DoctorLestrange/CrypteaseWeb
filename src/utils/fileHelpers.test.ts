import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCharCount,
  MAX_KEY_FILE_BYTES,
  MAX_TEXT_FILE_BYTES,
  readLocalTextFile,
} from './fileHelpers';

test('formatCharCount handles singular, plural, and thousands separators', () => {
  assert.equal(formatCharCount(0), '0 chars');
  assert.equal(formatCharCount(1), '1 char');
  assert.equal(formatCharCount(42), '42 chars');
  assert.equal(formatCharCount(12_345), '12,345 chars');
});

test('readLocalTextFile decodes UTF-8 text and strips UTF-8 BOM cleanly', async () => {
  const bomAndText = new Uint8Array([
    0xef, 0xbb, 0xbf, // UTF-8 BOM
    ...new TextEncoder().encode('Hello Cryptease 🔐'),
  ]);
  const file = new File([bomAndText], 'note.txt', { type: 'text/plain' });
  const result = await readLocalTextFile(file, MAX_TEXT_FILE_BYTES, 'text file');
  assert.equal(result, 'Hello Cryptease 🔐');
});

test('readLocalTextFile rejects invalid UTF-8 binary files with a clear error', async () => {
  const binary = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xfe]);
  const file = new File([binary], 'image.png', { type: 'image/png' });
  await assert.rejects(
    () => readLocalTextFile(file, MAX_TEXT_FILE_BYTES, 'text file'),
    (err: unknown) => err instanceof Error && err.message.includes('not valid UTF-8 text'),
  );
});

test('readLocalTextFile enforces size limits with human-readable units', async () => {
  const oversizedKey = new Uint8Array(MAX_KEY_FILE_BYTES + 1).fill(0x41);
  const file = new File([oversizedKey], 'huge.key', { type: 'text/plain' });
  await assert.rejects(
    () => readLocalTextFile(file, MAX_KEY_FILE_BYTES, 'key file'),
    (err: unknown) =>
      err instanceof Error &&
      err.message.includes('too large') &&
      err.message.includes('4 KiB'),
  );
});

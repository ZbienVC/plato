// Run with: node --experimental-strip-types --test server/aiInput.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkVoiceText, checkPhotoMediaType, checkBarcode, MAX_VOICE_CHARS } from './aiInput.ts';

test('voice text is trimmed and required', () => {
  assert.deepEqual(checkVoiceText('  two eggs and toast '), { ok: true, value: 'two eggs and toast' });
  assert.equal(checkVoiceText('').ok, false);
  assert.equal(checkVoiceText('   ').ok, false);
  assert.equal(checkVoiceText(42).ok, false);
});

test('voice text over the limit is refused', () => {
  assert.equal(checkVoiceText('a'.repeat(MAX_VOICE_CHARS)).ok, true);
  assert.equal(checkVoiceText('a'.repeat(MAX_VOICE_CHARS + 1)).ok, false);
});

test('photo type defaults to jpeg and only allows image types', () => {
  assert.deepEqual(checkPhotoMediaType(undefined), { ok: true, value: 'image/jpeg' });
  assert.deepEqual(checkPhotoMediaType('IMAGE/PNG'), { ok: true, value: 'image/png' });
  assert.equal(checkPhotoMediaType('application/pdf').ok, false);
  assert.equal(checkPhotoMediaType('text/html').ok, false);
});

test('barcode must be digits', () => {
  assert.deepEqual(checkBarcode(' 0123456789012 '), { ok: true, value: '0123456789012' });
  assert.deepEqual(checkBarcode('0 12345-67890 5'), { ok: true, value: '012345678905' });
  assert.equal(checkBarcode('').ok, false);
  assert.equal(checkBarcode('abc123').ok, false);
  assert.equal(checkBarcode('../../x').ok, false);
  assert.equal(checkBarcode('1'.repeat(15)).ok, false);
});

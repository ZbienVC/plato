/**
 * Input checks for the AI and barcode routes. No imports, so they can be
 * tested on their own.
 */

// A spoken meal description is a sentence or two. This keeps one request
// from sending a huge prompt (and a huge bill) to the AI.
export const MAX_VOICE_CHARS = 2000;

// Image types the AI vision call accepts.
export const PHOTO_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export type Check<T> = { ok: true; value: T } | { ok: false; error: string };

export function checkVoiceText(raw: unknown): Check<string> {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return { ok: false, error: 'text required' };
  if (text.length > MAX_VOICE_CHARS) return { ok: false, error: `text must be ${MAX_VOICE_CHARS} characters or less` };
  return { ok: true, value: text };
}

export function checkPhotoMediaType(raw: unknown): Check<string> {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: 'image/jpeg' };
  const type = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!PHOTO_MEDIA_TYPES.includes(type)) return { ok: false, error: 'photo must be JPEG, PNG, WebP or GIF' };
  return { ok: true, value: type };
}

// Barcodes (UPC-E, UPC-A, EAN-8, EAN-13, GTIN-14) are 6 to 14 digits.
export function checkBarcode(raw: unknown): Check<string> {
  // Typed codes often have spaces or dashes; drop them.
  const code = typeof raw === 'string' ? raw.replace(/[\s-]/g, '') : '';
  if (!code) return { ok: false, error: 'barcode required' };
  if (!/^\d{6,14}$/.test(code)) return { ok: false, error: 'barcode must be 6 to 14 digits' };
  return { ok: true, value: code };
}

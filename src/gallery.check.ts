// What a customer sees must come from what the database function returns, and a
// link that cannot be opened must say so instead of showing a blank page.
//
// Run: npm run check
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { downloadName, formatLongDate, parseGallery } from './gallery';

const photo = (n: number, extra: object = {}) => ({
  id: `p${n}`,
  public_url: `https://example.test/photo_${n}.jpg`,
  storage_path: `2026-12-15/KIOSK_01/session_1/photo_${n}.jpg`,
  filename: `photo_${n}.jpg`,
  created_at: '2026-12-15T10:00:00Z',
  ...extra,
});
const payload = { session: { created_at: '2026-12-15T10:00:00Z' }, photos: [photo(1), photo(2), photo(3)] };

// ── A normal gallery, as an object and as a JSON string ───────────────────
for (const form of [payload, JSON.stringify(payload)]) {
  const g = parseGallery(form);
  assert.ok(g, 'a valid gallery must open');
  assert.strictEqual(g!.photos.length, 3, 'all three photos must show');
  assert.deepStrictEqual(g!.photos.map((p) => p.id), ['p1', 'p2', 'p3'], 'photos keep the order the database gives');
}

// ── A link that does not open: unknown or expired token, junk, missing data ─
assert.strictEqual(parseGallery(null), null, 'null (unknown or expired token) must be "not found"');
assert.strictEqual(parseGallery(undefined), null);
assert.strictEqual(parseGallery('not json {'), null, 'a broken reply must not crash the page');
assert.strictEqual(parseGallery({ photos: [photo(1)] }), null, 'a reply with no session is not a gallery');
assert.strictEqual(parseGallery(42), null);

// ── A session with nothing to show, and photos that cannot be shown ───────
assert.deepStrictEqual(parseGallery({ session: payload.session })!.photos, [], 'no photos list means an empty gallery');
assert.strictEqual(
  parseGallery({ ...payload, photos: [photo(1), photo(2, { public_url: '' }), photo(3, { public_url: null })] })!.photos.length,
  1,
  'a photo without a picture address must not be shown or counted'
);

// ── Names and dates ───────────────────────────────────────────────────────
assert.strictEqual(downloadName(photo(2) as any, 1), 'photo_2.jpg');
assert.strictEqual(downloadName(photo(2, { filename: '' }) as any, 1), 'snapify-photo-2.jpg', 'a photo with no file name still downloads under a name');
assert.strictEqual(formatLongDate('2026-12-15T12:00:00Z'), 'December 15, 2026');

// ── The things that would quietly break the real page ─────────────────────
const page = readFileSync('src/GalleryPage.tsx', 'utf8');
assert.ok(
  /\.rpc\('get_session_gallery', \{ p_share_token: token \}\)/.test(page),
  'the page must call get_session_gallery with p_share_token: that is the database function the booths\' QR links are made for'
);
assert.ok(/PHOTO_BUCKET/.test(page) && /'photobooth-photos'/.test(readFileSync('src/config.ts', 'utf8')), 'downloads must read the photobooth-photos bucket');
assert.ok(/\/gallery\/:token/.test(readFileSync('src/App.tsx', 'utf8')), 'the route the kiosk QR codes point at is /gallery/<token>');
assert.ok(/"destination": "\/index.html"/.test(readFileSync('vercel.json', 'utf8')), 'without the rewrite, opening /gallery/<token> on Vercel is a 404');
assert.ok(/noindex/.test(readFileSync('index.html', 'utf8')), 'galleries are private links and must stay out of search results');

console.log('✓ gallery: opens a valid link, says "not found" for an unknown or expired one, survives bad replies, and the database call, route and redirect are pinned');

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStorageObjectPath,
  extractOwnedStorageObject,
  isAdminClaim,
  isAdminRouteLocation,
  isSafePublicMediaReference,
  sanitizeStorageFolder,
  safeContentTypeForExtension,
  validateUploadFile,
} from './supabaseHelpers.ts';
import { resolveStoragePublicUrl, sanitizeSvgText } from './supabaseStorage.ts';

test('isAdminClaim accepts only app_metadata.role === admin and rejects user_metadata spoofing', () => {
  assert.equal(isAdminClaim(null), false);
  assert.equal(isAdminClaim({ app_metadata: {}, user_metadata: { role: 'admin' } }), false);
  assert.equal(isAdminClaim({ app_metadata: { role: 'user' } }), false);
  assert.equal(isAdminClaim({ app_metadata: { role: 'admin' } }), true);
});

test('sanitizeStorageFolder prevents path traversal and invalid chars', () => {
  assert.equal(sanitizeStorageFolder('../projects/frozen//'), 'projects/frozen');
  assert.equal(sanitizeStorageFolder('thomas-birthday/2026'), 'thomas-birthday/2026');
  assert.equal(sanitizeStorageFolder('///'), '');
});

test('validateUploadFile allows safe media/document types and blocks scripts/oversized files', () => {
  assert.deepEqual(validateUploadFile('image/jpeg', 1024, 'image'), {
    ok: true,
    kind: 'image',
    ext: 'jpg',
  });
  assert.deepEqual(validateUploadFile('video/mp4', 5 * 1024 * 1024, 'video'), {
    ok: true,
    kind: 'video',
    ext: 'mp4',
  });
  assert.deepEqual(validateUploadFile('audio/mpeg', 2 * 1024 * 1024, 'audio'), {
    ok: true,
    kind: 'audio',
    ext: 'mp3',
  });
  // SVG is recognized here and must additionally pass sanitizeSvgText before upload.
  assert.equal(validateUploadFile('image/svg+xml', 500).ok, true);
  assert.equal(validateUploadFile('application/pdf', 1024).ok, true);
  assert.equal(validateUploadFile('application/zip', 1024).ok, true);
  assert.equal(validateUploadFile('text/html', 100).ok, false);
  assert.equal(validateUploadFile('image/png', 25 * 1024 * 1024).ok, false);
  assert.equal(validateUploadFile('video/mp4', 1000, 'image').ok, false);
  assert.deepEqual(validateUploadFile('application/octet-stream', 500, undefined, 'active.svg'), {
    ok: true,
    kind: 'image',
    ext: 'svg',
  });
  assert.equal(validateUploadFile('text/plain', 100, undefined, 'active.html').ok, false);
  assert.equal(safeContentTypeForExtension('txt'), 'text/plain');
  assert.equal(safeContentTypeForExtension('html'), 'application/octet-stream');
});

test('upload extension lookups do not inherit object prototype properties', () => {
  assert.equal(safeContentTypeForExtension('constructor'), 'application/octet-stream');
  const result = validateUploadFile('application/octet-stream', 100, undefined, 'payload.constructor');
  assert.deepEqual(result, { ok: true, kind: 'file', ext: 'constructor' });
});

test('safe SVG is accepted only after active content and remote references are removed', () => {
  assert.ok(sanitizeSvgText('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>'));
  assert.equal(sanitizeSvgText('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), null);
  assert.equal(sanitizeSvgText('<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/x.png"/></svg>'), null);
  assert.equal(sanitizeSvgText('<svg><image href="relative.png"/></svg>'), null);
  assert.equal(sanitizeSvgText('<svg><image srcset="relative.png"/></svg>'), null);
});

test('buildStorageObjectPath produces clean safe storage paths', () => {
  assert.equal(
    buildStorageObjectPath('frozen/stages', 'png', 'abc-123'),
    'frozen/stages/abc-123.png'
  );
  assert.equal(
    buildStorageObjectPath('../bad/', 'JPG!', 'id/1'),
    'bad/id1.jpg'
  );
});

test('extractOwnedStorageObject parses Supabase public URLs and relative paths safely', () => {
  const url =
    'https://xyz.supabase.co/storage/v1/object/public/gallery/2026/photo-1.webp?v=2';
  assert.deepEqual(extractOwnedStorageObject(url), {
    bucket: 'gallery',
    path: '2026/photo-1.webp',
  });
  assert.deepEqual(extractOwnedStorageObject('timeline/a.jpg', 'memories'), {
    bucket: 'memories',
    path: 'timeline/a.jpg',
  });
  assert.equal(
    extractOwnedStorageObject('https://xyz.supabase.co/storage/v1/object/public/private/a.jpg'),
    null
  );
  assert.equal(extractOwnedStorageObject('../secret.env', 'memories'), null);
});

test('isSafePublicMediaReference allows http/https and rejects javascript/data', () => {
  assert.equal(isSafePublicMediaReference('https://example.com/photo.jpg'), true);
  assert.equal(isSafePublicMediaReference('javascript:alert(1)'), false);
  assert.equal(isSafePublicMediaReference('data:image/png;base64,abc'), false);
});

test('isAdminRouteLocation supports both GitHub Pages hash routing and direct /admin path', () => {
  assert.equal(isAdminRouteLocation('/', '#/admin'), true);
  assert.equal(isAdminRouteLocation('/my-repo/', '#/admin/'), true);
  assert.equal(isAdminRouteLocation('/admin', ''), true);
  assert.equal(isAdminRouteLocation('/my-repo/admin/', ''), true);
  assert.equal(isAdminRouteLocation('/my-repo/', ''), false);
  assert.equal(isAdminRouteLocation('/', '#/?admin=1'), false);
});

test('versioned gallery assets resolve as app assets instead of Storage objects', () => {
  assert.equal(
    resolveStoragePublicUrl('gallery', 'src/assets/images/selfie.jpeg'),
    './src/assets/images/selfie.jpeg'
  );
  assert.equal(
    resolveStoragePublicUrl('gallery', '/src/assets/images/formatura.jpeg'),
    './src/assets/images/formatura.jpeg'
  );
});

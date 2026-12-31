import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStorageObjectPath,
  extractOwnedStorageObject,
  isAdminClaim,
  isAdminRouteLocation,
  isSafePublicMediaReference,
  sanitizeStorageFolder,
  validateUploadFile,
} from './supabaseHelpers.ts';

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

test('validateUploadFile allows safe media types and blocks scripts/oversized files', () => {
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
  assert.equal(validateUploadFile('image/svg+xml', 500).ok, false);
  assert.equal(validateUploadFile('text/html', 100).ok, false);
  assert.equal(validateUploadFile('image/png', 25 * 1024 * 1024).ok, false);
  assert.equal(validateUploadFile('video/mp4', 1000, 'image').ok, false);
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

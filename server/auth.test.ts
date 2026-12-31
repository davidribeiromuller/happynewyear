import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  RateLimiter,
  createSessionExpiry,
  extractBearerToken,
  getExtensionForMimeType,
  hashPassword,
  isSafeMediaReference,
  isValidAdminPasswordStrength,
  resolveSafeUploadPath,
  signSessionToken,
  verifyEnvPassword,
  verifyPasswordAgainstHash,
  verifySessionToken,
} from './auth';

test('scrypt password hashing verifies valid password and rejects wrong one', () => {
  const cred = hashPassword('MinhaSenhaForte2027!');
  assert.equal(verifyPasswordAgainstHash('MinhaSenhaForte2027!', cred), true);
  assert.equal(verifyPasswordAgainstHash('Errada', cred), false);
});

test('verifyEnvPassword checks exact match with constant-time comparison', () => {
  assert.equal(verifyEnvPassword('segredo-123', 'segredo-123'), true);
  assert.equal(verifyEnvPassword('segredo-124', 'segredo-123'), false);
  assert.equal(verifyEnvPassword('', 'segredo-123'), false);
});

test('session token signing, verification, expiry, and revocation', () => {
  const secret = 'test-secret-key-for-hmac-verification';
  const revoked = new Set<string>();
  const now = 1000000;
  const token = signSessionToken(secret, createSessionExpiry(now));

  assert.equal(verifySessionToken(token, secret, revoked, now + 1000), true);
  assert.equal(verifySessionToken(token, 'wrong-secret', revoked, now + 1000), false);
  assert.equal(verifySessionToken(token, secret, revoked, now + 3 * 60 * 60 * 1000), false);

  revoked.add(token);
  assert.equal(verifySessionToken(token, secret, revoked, now + 1000), false);
});

test('extractBearerToken parses valid Authorization header safely', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('Basic dXNlcjpwYXNz'), null);
  assert.equal(extractBearerToken('Bearer bad token with spaces'), null);
  assert.equal(extractBearerToken(undefined), null);
});

test('resolveSafeUploadPath prevents path traversal and rejects unsafe extensions', () => {
  const base = path.resolve('/tmp/uploads-test');
  assert.ok(resolveSafeUploadPath(base, 'abc-123.jpg'));
  assert.equal(resolveSafeUploadPath(base, '../secret.jpg'), null);
  assert.equal(resolveSafeUploadPath(base, 'sub/file.jpg'), null);
  assert.equal(resolveSafeUploadPath(base, 'shell.html'), null);
  assert.equal(resolveSafeUploadPath(base, 'script.js'), null);
});

test('media references and MIME allowlist block dangerous schemes', () => {
  assert.equal(isSafeMediaReference('/api/media/photo-1.jpg'), true);
  assert.equal(isSafeMediaReference('https://example.com/a.png'), true);
  assert.equal(isSafeMediaReference('javascript:alert(1)'), false);
  assert.equal(isSafeMediaReference('/api/media/../etc/passwd'), false);
  assert.equal(getExtensionForMimeType('image/jpeg'), '.jpg');
  assert.equal(getExtensionForMimeType('text/html'), null);
  assert.equal(isValidAdminPasswordStrength('1234'), false);
  assert.equal(isValidAdminPasswordStrength('senha-forte-2027'), true);
});

test('RateLimiter blocks after threshold and resets on clear', () => {
  const rl = new RateLimiter();
  for (let i = 0; i < 8; i += 1) {
    rl.recordFailure('ip-1', 1000);
  }
  assert.equal(rl.isBlocked('ip-1', 2000), true);
  rl.clear('ip-1');
  assert.equal(rl.isBlocked('ip-1', 2000), false);
});

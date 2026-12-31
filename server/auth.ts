import crypto from 'node:crypto';
import path from 'node:path';

export interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface SessionRecord {
  createdAt: number;
  expiresAt: number;
}

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS = 8;

const ALLOWED_MEDIA_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
  '.mov',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
]);

export function hashPassword(password: string, saltHex?: string): StoredAdminCredential {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return {
    salt,
    hash: derived,
    createdAt: new Date().toISOString(),
  };
}

export function verifyPasswordAgainstHash(
  password: string,
  stored: StoredAdminCredential
): boolean {
  if (!password || !stored.salt || !stored.hash) return false;
  try {
    const derived = crypto.scryptSync(password, stored.salt, 64);
    const expected = Buffer.from(stored.hash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyEnvPassword(password: string, envPassword: string): boolean {
  if (!password || !envPassword) return false;
  const candidate = crypto.createHash('sha256').update(password).digest();
  const expected = crypto.createHash('sha256').update(envPassword).digest();
  return crypto.timingSafeEqual(candidate, expected);
}

export function isValidAdminPasswordStrength(password: string): boolean {
  return typeof password === 'string' && password.trim().length >= 8 && password.length <= 128;
}

export function signSessionToken(secret: string, expiresAt: number): string {
  const nonce = crypto.randomBytes(24).toString('base64url');
  const payload = `${expiresAt}.${nonce}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  revokedTokens: Set<string>,
  nowMs = Date.now()
): boolean {
  if (!token || revokedTokens.has(token)) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expiresStr, nonce, sig] = parts;
  if (!expiresStr || !nonce || !sig) return false;
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt <= nowMs) return false;

  const payload = `${expiresStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9._-]+)$/.exec(authHeader.trim());
  return match ? match[1] : null;
}

export function createSessionExpiry(nowMs = Date.now()): number {
  return nowMs + SESSION_TTL_MS;
}

export function resolveSafeUploadPath(uploadsDir: string, filename: string): string | null {
  if (!filename || typeof filename !== 'string') return null;
  // Strictly allow only flat UUID/safe alphanumeric filenames with allowlisted extensions
  if (!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(filename)) return null;
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_MEDIA_EXTENSIONS.has(ext)) return null;
  const base = path.resolve(uploadsDir);
  const resolved = path.resolve(base, filename);
  if (!resolved.startsWith(base + path.sep)) return null;
  return resolved;
}

export function getExtensionForMimeType(mimeType: string): string | null {
  const normalized = (mimeType || '').toLowerCase().split(';')[0].trim();
  const map: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov',
    'audio/mpeg': '.mp3',
    'audio/mp3': '.mp3',
    'audio/wav': '.wav',
    'audio/x-wav': '.wav',
    'audio/ogg': '.ogg',
    'audio/mp4': '.m4a',
    'audio/x-m4a': '.m4a',
  };
  return map[normalized] || null;
}

export function isSafeMediaReference(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/api/media/')) {
    return /^\/api\/media\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(trimmed);
  }
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/') || trimmed.startsWith('data:audio/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateGiftPayload(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  if (!obj.opening || typeof obj.opening !== 'object') return false;
  if (!Array.isArray(obj.timeline)) return false;
  if (!obj.frozen || typeof obj.frozen !== 'object') return false;
  if (!obj.thomas || typeof obj.thomas !== 'object') return false;
  if (!Array.isArray(obj.gallery)) return false;
  if (!Array.isArray(obj.gifts) || obj.gifts.length !== 4) return false;
  if (!obj.finalLetter || typeof obj.finalLetter !== 'object') return false;
  if (!obj.music || typeof obj.music !== 'object') return false;

  const frozenPhases = (obj.frozen as Record<string, unknown>).phases;
  const thomasPhases = (obj.thomas as Record<string, unknown>).phases;
  if (!Array.isArray(frozenPhases) || !Array.isArray(thomasPhases)) return false;

  // Validate media references across nested collections
  for (const entry of obj.timeline as Array<Record<string, unknown>>) {
    if (!entry || typeof entry.date !== 'string' || typeof entry.title !== 'string') {
      return false;
    }
    if (Array.isArray(entry.media)) {
      for (const m of entry.media as Array<Record<string, unknown>>) {
        if (!isSafeMediaReference(m?.src)) return false;
      }
    }
  }

  for (const g of obj.gallery as Array<Record<string, unknown>>) {
    if (!g || !isSafeMediaReference(g.src)) return false;
  }

  for (const phase of [...frozenPhases, ...thomasPhases] as Array<Record<string, unknown>>) {
    if (Array.isArray(phase?.media)) {
      for (const m of phase.media as Array<Record<string, unknown>>) {
        if (!isSafeMediaReference(m?.src)) return false;
      }
    }
  }

  const finalLetter = obj.finalLetter as Record<string, unknown>;
  if (!isSafeMediaReference(finalLetter.photoSrc)) return false;

  const music = obj.music as Record<string, unknown>;
  if (!isSafeMediaReference(music.audioSrc) || !isSafeMediaReference(music.coverSrc)) {
    return false;
  }

  const opening = obj.opening as Record<string, unknown>;
  if (typeof opening.publishedUrl === 'string' && opening.publishedUrl.trim()) {
    try {
      const u = new URL(opening.publishedUrl.trim());
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    } catch {
      return false;
    }
  }

  return true;
}

export class RateLimiter {
  private attempts = new Map<string, { count: number; resetAt: number }>();

  isBlocked(key: string, nowMs = Date.now()): boolean {
    const rec = this.attempts.get(key);
    if (!rec) return false;
    if (rec.resetAt <= nowMs) {
      this.attempts.delete(key);
      return false;
    }
    return rec.count >= MAX_FAILED_ATTEMPTS;
  }

  recordFailure(key: string, nowMs = Date.now()): void {
    const rec = this.attempts.get(key);
    if (!rec || rec.resetAt <= nowMs) {
      this.attempts.set(key, { count: 1, resetAt: nowMs + RATE_LIMIT_WINDOW_MS });
      return;
    }
    rec.count += 1;
  }

  clear(key: string): void {
    this.attempts.delete(key);
  }
}

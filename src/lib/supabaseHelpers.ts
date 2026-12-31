export type StorageBucket = 'memories' | 'projects' | 'gallery' | 'decorations';

export const ALLOWED_BUCKETS: readonly StorageBucket[] = [
  'memories',
  'projects',
  'gallery',
  'decorations',
] as const;

const IMAGE_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

const VIDEO_MIME_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

const AUDIO_MIME_EXT: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
};

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

export interface MinimalAuthUser {
  id?: string;
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
}

/**
 * Verifies the trusted server-controlled app_metadata.role === 'admin' claim.
 * Intentionally ignores user_metadata (which users can edit themselves).
 */
export function isAdminClaim(user: MinimalAuthUser | null | undefined): boolean {
  if (!user || !user.app_metadata || typeof user.app_metadata !== 'object') {
    return false;
  }
  return user.app_metadata.role === 'admin';
}

export function sanitizeStorageFolder(folder: string): string {
  return folder
    .toLowerCase()
    .replace(/[^a-z0-9/_-]/g, '')
    .replace(/\.\.+/g, '')
    .replace(/\/+/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .slice(0, 80);
}

export function validateUploadFile(
  mimeType: string,
  sizeBytes: number,
  expectedKind?: 'image' | 'video' | 'audio'
): { ok: true; kind: 'image' | 'video' | 'audio'; ext: string } | { ok: false; error: string } {
  const normalizedMime = mimeType.toLowerCase().trim();

  if (normalizedMime in IMAGE_MIME_EXT) {
    if (expectedKind && expectedKind !== 'image') {
      return { ok: false, error: 'Selecione um arquivo do tipo esperado.' };
    }
    if (sizeBytes <= 0 || sizeBytes > MAX_IMAGE_BYTES) {
      return { ok: false, error: 'A imagem deve ter no máximo 20 MB.' };
    }
    return { ok: true, kind: 'image', ext: IMAGE_MIME_EXT[normalizedMime] };
  }

  if (normalizedMime in VIDEO_MIME_EXT) {
    if (expectedKind && expectedKind !== 'video') {
      return { ok: false, error: 'Selecione um arquivo do tipo esperado.' };
    }
    if (sizeBytes <= 0 || sizeBytes > MAX_VIDEO_BYTES) {
      return { ok: false, error: 'O vídeo deve ter no máximo 60 MB.' };
    }
    return { ok: true, kind: 'video', ext: VIDEO_MIME_EXT[normalizedMime] };
  }

  if (normalizedMime in AUDIO_MIME_EXT) {
    if (expectedKind && expectedKind !== 'audio') {
      return { ok: false, error: 'Selecione um arquivo do tipo esperado.' };
    }
    if (sizeBytes <= 0 || sizeBytes > MAX_AUDIO_BYTES) {
      return { ok: false, error: 'O áudio deve ter no máximo 25 MB.' };
    }
    return { ok: true, kind: 'audio', ext: AUDIO_MIME_EXT[normalizedMime] };
  }

  return {
    ok: false,
    error: 'Formato não permitido. Use JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV, MP3, OGG, WAV ou M4A.',
  };
}

export function buildStorageObjectPath(folder: string, ext: string, uniqueId: string): string {
  const safeFolder = sanitizeStorageFolder(folder);
  const safeExt = ext.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  const safeId = uniqueId.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 64) || 'file';
  return safeFolder ? `${safeFolder}/${safeId}.${safeExt}` : `${safeId}.${safeExt}`;
}

export function extractOwnedStorageObject(
  publicUrlOrPath: string,
  fallbackBucket?: StorageBucket
): { bucket: StorageBucket; path: string } | null {
  const trimmed = publicUrlOrPath.trim();
  if (!trimmed) return null;

  // Match Supabase public storage URL: /storage/v1/object/public/<bucket>/<path>
  const match = trimmed.match(/\/storage\/v1\/object\/public\/([a-z0-9_-]+)\/(.+)$/i);
  if (match) {
    const bucket = match[1] as StorageBucket;
    const rawPath = decodeURIComponent(match[2].split('?')[0]);
    if (ALLOWED_BUCKETS.includes(bucket) && rawPath && !rawPath.includes('..')) {
      return { bucket, path: rawPath };
    }
    return null;
  }

  // Raw bucket-relative path (no scheme)
  if (
    fallbackBucket &&
    ALLOWED_BUCKETS.includes(fallbackBucket) &&
    !/^[a-z][a-z0-9+.-]*:/i.test(trimmed) &&
    !trimmed.startsWith('/') &&
    !trimmed.includes('..')
  ) {
    return { bucket: fallbackBucket, path: trimmed };
  }

  return null;
}

export function isSafePublicMediaReference(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/') || trimmed.startsWith('data:audio/')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Hash-compatible route detection for GitHub Pages (supports both #/admin and /admin).
 */
export function isAdminRouteLocation(pathname: string, hash: string): boolean {
  const cleanHash = hash.replace(/^#/, '').split('?')[0].replace(/\/+$/, '');
  if (cleanHash === '/admin' || cleanHash === 'admin') return true;
  const cleanPath = pathname.replace(/\/+$/, '');
  return cleanPath === '/admin' || cleanPath.endsWith('/admin');
}

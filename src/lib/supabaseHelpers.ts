export type StorageBucket = 'memories' | 'projects' | 'gallery' | 'decorations' | 'library';
export type UploadKind = 'image' | 'video' | 'audio' | 'document' | 'file';

export const ALLOWED_BUCKETS: readonly StorageBucket[] = [
  'memories',
  'projects',
  'gallery',
  'decorations',
  'library',
] as const;

const IMAGE_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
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
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
};

const DOCUMENT_MIME_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'text/csv': 'csv',
  'application/rtf': 'rtf',
};

const FILE_MIME_EXT: Record<string, string> = {
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'application/x-rar-compressed': 'rar',
  'application/vnd.rar': 'rar',
  'application/x-7z-compressed': '7z',
  'application/octet-stream': 'bin',
  'application/json': 'json',
  'text/markdown': 'md',
};

// Extensions that can be stored and downloaded without executing in the origin.
const SAFE_EXTENSION_KIND: Record<string, UploadKind> = {
  jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image', avif: 'image',
  mp4: 'video', webm: 'video', mov: 'video',
  mp3: 'audio', wav: 'audio', m4a: 'audio', ogg: 'audio', aac: 'audio',
  pdf: 'document', doc: 'document', docx: 'document', txt: 'document',
  ppt: 'document', pptx: 'document', xls: 'document', xlsx: 'document',
  csv: 'document', rtf: 'document', md: 'document', json: 'document',
  zip: 'file', rar: 'file', '7z': 'file', tar: 'file', gz: 'file',
  odt: 'document', ods: 'document', odp: 'document',
};

const BLOCKED_EXTENSIONS = new Set([
  'html', 'htm', 'xhtml', 'js', 'mjs', 'css', 'xml', 'exe', 'dll', 'bat',
  'cmd', 'com', 'scr', 'msi', 'sh', 'bash', 'ps1', 'jar', 'apk', 'app',
]);

// Storage must not inherit an arbitrary browser-supplied Content-Type. In
// particular, a .txt file must not be served as text/html and an SVG must
// always go through sanitizeSvgText before it is made public.
const SAFE_CONTENT_TYPE: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', aac: 'audio/aac',
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain', ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv', rtf: 'application/rtf', md: 'text/markdown', json: 'application/json',
  zip: 'application/zip', rar: 'application/vnd.rar', '7z': 'application/x-7z-compressed',
  tar: 'application/x-tar', gz: 'application/gzip',
  odt: 'application/vnd.oasis.opendocument.text',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  odp: 'application/vnd.oasis.opendocument.presentation',
};

export function safeContentTypeForExtension(extension: string): string {
  const normalized = extension.toLowerCase().replace(/[^a-z0-9]/g, '');
  return Object.prototype.hasOwnProperty.call(SAFE_CONTENT_TYPE, normalized)
    ? SAFE_CONTENT_TYPE[normalized]
    : 'application/octet-stream';
}

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB for documents/archives

export interface MinimalAuthUser {
  id?: string;
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
}

/** Verifies the trusted server-controlled app_metadata.role === 'admin' claim. */
export function isAdminClaim(user: MinimalAuthUser | null | undefined): boolean {
  if (!user || !user.app_metadata || typeof user.app_metadata !== 'object') return false;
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

export function fileExtension(fileName: string): string {
  const match = fileName.trim().match(/\.([a-z0-9]+)$/i);
  return match?.[1]?.toLowerCase() ?? '';
}

function expectedKindMatches(expectedKind: UploadKind | undefined, kind: UploadKind): boolean {
  return !expectedKind || expectedKind === kind;
}

function resultForKind(
  kind: UploadKind,
  ext: string,
  sizeBytes: number,
  expectedKind?: UploadKind
): { ok: true; kind: UploadKind; ext: string } | { ok: false; error: string } {
  if (!expectedKindMatches(expectedKind, kind)) {
    return { ok: false, error: 'Selecione um arquivo do tipo esperado.' };
  }
  const limits: Record<UploadKind, number> = {
    image: MAX_IMAGE_BYTES,
    video: MAX_VIDEO_BYTES,
    audio: MAX_AUDIO_BYTES,
    document: MAX_FILE_BYTES,
    file: MAX_FILE_BYTES,
  };
  const labels: Record<UploadKind, string> = {
    image: 'A imagem',
    video: 'O vídeo',
    audio: 'O áudio',
    document: 'O documento',
    file: 'O arquivo',
  };
  if (sizeBytes <= 0 || sizeBytes > limits[kind]) {
    return {
      ok: false,
      error: `${labels[kind]} deve ter no máximo ${Math.round(limits[kind] / 1024 / 1024)} MB.`,
    };
  }
  return { ok: true, kind, ext };
}

/**
 * Validates both browser MIME types and filename extensions. SVG is validated
 * separately before upload so active content is never stored.
 */
export function validateUploadFile(
  mimeType: string,
  sizeBytes: number,
  expectedKind?: UploadKind,
  fileName = ''
): { ok: true; kind: UploadKind; ext: string } | { ok: false; error: string } {
  const normalizedMime = mimeType.toLowerCase().trim();
  const extFromName = fileExtension(fileName);

  // The extension is a security boundary too: never let a generic or
  // misleading MIME type bypass SVG sanitization or activate a web format.
  if (extFromName === 'svg') {
    return resultForKind('image', 'svg', sizeBytes, expectedKind);
  }
  if (BLOCKED_EXTENSIONS.has(extFromName)) {
    return { ok: false, error: 'Este formato pode executar código. Envie outro formato seguro.' };
  }

  if (Object.prototype.hasOwnProperty.call(IMAGE_MIME_EXT, normalizedMime)) {
    return resultForKind('image', IMAGE_MIME_EXT[normalizedMime], sizeBytes, expectedKind);
  }
  if (Object.prototype.hasOwnProperty.call(VIDEO_MIME_EXT, normalizedMime)) {
    return resultForKind('video', VIDEO_MIME_EXT[normalizedMime], sizeBytes, expectedKind);
  }
  if (Object.prototype.hasOwnProperty.call(AUDIO_MIME_EXT, normalizedMime)) {
    return resultForKind('audio', AUDIO_MIME_EXT[normalizedMime], sizeBytes, expectedKind);
  }
  if (Object.prototype.hasOwnProperty.call(DOCUMENT_MIME_EXT, normalizedMime)) {
    return resultForKind('document', DOCUMENT_MIME_EXT[normalizedMime], sizeBytes, expectedKind);
  }
  if (Object.prototype.hasOwnProperty.call(FILE_MIME_EXT, normalizedMime)) {
    const ext = normalizedMime === 'application/octet-stream' && extFromName
      ? extFromName
      : FILE_MIME_EXT[normalizedMime];
    const kind = Object.prototype.hasOwnProperty.call(SAFE_EXTENSION_KIND, ext)
      ? SAFE_EXTENSION_KIND[ext]
      : 'file';
    if (BLOCKED_EXTENSIONS.has(ext)) {
      return { ok: false, error: 'Este formato pode executar código. Envie outro formato seguro.' };
    }
    return resultForKind(kind, ext || 'bin', sizeBytes, expectedKind);
  }

  // Some phones do not provide a reliable MIME type. Use a conservative
  // extension allowlist instead of trusting an arbitrary file type.
  if (extFromName) {
    if (extFromName === 'svg') {
      return resultForKind('image', 'svg', sizeBytes, expectedKind);
    }
    if (BLOCKED_EXTENSIONS.has(extFromName)) {
      return { ok: false, error: 'Este formato pode executar código. Envie outro formato seguro.' };
    }
    const kind = Object.prototype.hasOwnProperty.call(SAFE_EXTENSION_KIND, extFromName)
      ? SAFE_EXTENSION_KIND[extFromName]
      : undefined;
    if (kind) return resultForKind(kind, extFromName, sizeBytes, expectedKind);
    // Other binary formats are allowed as downloads, but never as active web content.
    return resultForKind('file', extFromName, sizeBytes, expectedKind);
  }

  return {
    ok: false,
    error: 'Formato não reconhecido. Envie uma imagem, vídeo, áudio, documento ou arquivo de download seguro.',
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

  const match = trimmed.match(/\/storage\/v1\/object\/public\/([a-z0-9_-]+)\/(.+)$/i);
  if (match) {
    const bucket = match[1] as StorageBucket;
    const rawPath = decodeURIComponent(match[2].split('?')[0]);
    if (ALLOWED_BUCKETS.includes(bucket) && rawPath && !rawPath.includes('..')) {
      return { bucket, path: rawPath };
    }
    return null;
  }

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

/** Hash-compatible route detection for GitHub Pages (supports #/admin and /admin). */
export function isAdminRouteLocation(pathname: string, hash: string): boolean {
  const cleanHash = hash.replace(/^#/, '').split('?')[0].replace(/\/+$/, '');
  if (cleanHash === '/admin' || cleanHash === 'admin') return true;
  const cleanPath = pathname.replace(/\/+$/, '');
  return cleanPath === '/admin' || cleanPath.endsWith('/admin');
}

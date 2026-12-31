import { getSupabaseClient, requireSupabaseClient } from './supabase';
import {
  buildStorageObjectPath,
  extractOwnedStorageObject,
  safeContentTypeForExtension,
  type StorageBucket,
  type UploadKind,
  validateUploadFile,
} from './supabaseHelpers';

export interface UploadedStorageFile {
  bucket: StorageBucket;
  path: string;
  publicUrl: string;
  kind: UploadKind;
}

const baseUrl = import.meta.env?.BASE_URL || './';
const assetBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

function appAssetPath(pathOrUrl: string): string | null {
  const normalized = pathOrUrl.trim().replace(/^\.\//, '').replace(/^\/+/, '');
  if (!normalized.startsWith('src/assets/') || normalized.split('/').includes('..')) return null;
  return normalized;
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function resolveStoragePublicUrl(bucket: StorageBucket, pathOrUrl: string): string {
  const trimmed = (pathOrUrl ?? '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const localAsset = appAssetPath(trimmed);
  if (localAsset) return `${assetBase}${localAsset}`;

  const client = getSupabaseClient();
  if (!client) return trimmed;
  const { data } = client.storage.from(bucket).getPublicUrl(trimmed);
  return data.publicUrl;
}

/**
 * Removes active SVG constructs before an SVG is made public. DOM parsing is
 * used in the browser; the conservative checks also cover non-DOM runtimes.
 */
export function sanitizeSvgText(source: string): string | null {
  const text = source.trim();
  if (!text || !/<svg[\s>]/i.test(text)) return null;
  if (/<script|foreignObject|iframe|object|embed|handler|<style|expression|javascript:|data:text\/html/i.test(text)) {
    return null;
  }

  if (typeof DOMParser !== 'undefined') {
    const document = new DOMParser().parseFromString(text, 'image/svg+xml');
    if (document.querySelector('parsererror') || document.documentElement?.localName !== 'svg') {
      return null;
    }
    const elements = Array.from(document.querySelectorAll('*'));
    for (const element of elements) {
      if (['script', 'foreignobject', 'iframe', 'object', 'embed', 'handler'].includes(element.localName.toLowerCase())) {
        return null;
      }
      for (const attribute of Array.from(element.attributes)) {
        const name = attribute.name.toLowerCase();
        const value = attribute.value.trim();
        if (name.startsWith('on')) return null;
        if (/(?:javascript:|data:text\/html|expression\s*\()/i.test(value)) return null;
        if ((name === 'href' || name === 'xlink:href' || name === 'src') && value && !value.startsWith('#')) {
          if (!/^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(value)) return null;
        }
        if (name === 'style' && /(?:url\s*\(|@import|expression\s*\()/i.test(value)) return null;
        if (name === 'srcset') return null;
        if (/url\s*\(/i.test(value) && !/url\s*\(\s*#[a-z0-9_-]+\s*\)/i.test(value)) return null;
      }
    }
    return new XMLSerializer().serializeToString(document.documentElement);
  }

  // Fallback for tests/SSR: ignore the standard SVG namespace, but reject
  // event handlers, active content and every non-local/external reference.
  const withoutNamespaces = text.replace(/\sxmlns(?::[a-z0-9_-]+)?\s*=\s*["'][^"']*["']/gi, '');
  if (/\son[a-z]+\s*=|https?:\/\/|javascript:|data:text\/html|expression\s*\(/i.test(withoutNamespaces)) return null;
  if (/\bstyle\s*=|\bsrcset\s*=/i.test(withoutNamespaces) || /@import/i.test(withoutNamespaces)) return null;
  const referencePattern = /\b(?:href|xlink:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let reference: RegExpExecArray | null;
  let foundReference = false;
  while ((reference = referencePattern.exec(withoutNamespaces)) !== null) {
    foundReference = true;
    const value = (reference[1] ?? reference[2] ?? reference[3] ?? '').trim();
    if (!value.startsWith('#') && !/^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(value)) return null;
  }
  if (/\b(?:href|xlink:href|src)\s*=/i.test(withoutNamespaces) && !foundReference) return null;
  const urlPattern = /url\s*\([^)]*\)/gi;
  let urlReference: RegExpExecArray | null;
  while ((urlReference = urlPattern.exec(withoutNamespaces)) !== null) {
    if (!/^url\s*\(\s*#[a-z0-9_-]+\s*\)$/i.test(urlReference[0])) return null;
  }
  return text;
}

export async function uploadStorageFile(
  bucket: StorageBucket,
  folder: string,
  file: File,
  expectedKind?: UploadKind
): Promise<UploadedStorageFile> {
  const check = validateUploadFile(file.type, file.size, expectedKind, file.name);
  if (!check.ok) throw new Error(check.error);

  let fileToUpload = file;
  let contentType = safeContentTypeForExtension(check.ext);
  if (check.ext === 'svg') {
    const sanitized = sanitizeSvgText(await file.text());
    if (!sanitized) {
      throw new Error('SVG não seguro. Remova scripts, referências externas e elementos ativos antes de enviar.');
    }
    fileToUpload = new File([sanitized], file.name, { type: 'image/svg+xml' });
    contentType = 'image/svg+xml';
  }

  const client = requireSupabaseClient();
  const objectPath = buildStorageObjectPath(folder, check.ext, createUuid());
  const { error } = await client.storage.from(bucket).upload(objectPath, fileToUpload, {
    contentType,
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw new Error(
      error.message.toLowerCase().includes('row-level security') ||
        error.message.toLowerCase().includes('unauthorized')
        ? 'Acesso negado para envio de arquivo. Verifique sua permissão administrativa.'
        : `Falha ao enviar arquivo: ${error.message}`
    );
  }

  const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
  return { bucket, path: objectPath, publicUrl: data.publicUrl, kind: check.kind };
}

export async function removeStorageFileIfOwned(
  pathOrUrl: string,
  fallbackBucket?: StorageBucket
): Promise<void> {
  // Versioned app assets are part of the repository, not Supabase Storage.
  if (appAssetPath(pathOrUrl)) return;
  const target = extractOwnedStorageObject(pathOrUrl, fallbackBucket);
  if (!target) return;
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.storage.from(target.bucket).remove([target.path]);
  if (error) console.warn('Não foi possível remover arquivo antigo do Storage:', error.message);
}

export async function replaceStorageFile(
  bucket: StorageBucket,
  folder: string,
  oldPathOrUrl: string,
  newFile: File,
  expectedKind?: UploadKind
): Promise<UploadedStorageFile> {
  const uploaded = await uploadStorageFile(bucket, folder, newFile, expectedKind);
  if (oldPathOrUrl.trim()) await removeStorageFileIfOwned(oldPathOrUrl, bucket);
  return uploaded;
}

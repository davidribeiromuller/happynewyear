import { getSupabaseClient, requireSupabaseClient } from './supabase';
import {
  buildStorageObjectPath,
  extractOwnedStorageObject,
  type StorageBucket,
  validateUploadFile,
} from './supabaseHelpers';

export interface UploadedStorageFile {
  bucket: StorageBucket;
  path: string;
  publicUrl: string;
  kind: 'image' | 'video' | 'audio';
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

  const client = getSupabaseClient();
  if (!client) return trimmed;
  const { data } = client.storage.from(bucket).getPublicUrl(trimmed);
  return data.publicUrl;
}

export async function uploadStorageFile(
  bucket: StorageBucket,
  folder: string,
  file: File,
  expectedKind?: 'image' | 'video' | 'audio'
): Promise<UploadedStorageFile> {
  const check = validateUploadFile(file.type, file.size, expectedKind);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const client = requireSupabaseClient();
  const objectPath = buildStorageObjectPath(folder, check.ext, createUuid());

  const { error } = await client.storage.from(bucket).upload(objectPath, file, {
    contentType: file.type,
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
  return {
    bucket,
    path: objectPath,
    publicUrl: data.publicUrl,
    kind: check.kind,
  };
}

export async function removeStorageFileIfOwned(
  pathOrUrl: string,
  fallbackBucket?: StorageBucket
): Promise<void> {
  const target = extractOwnedStorageObject(pathOrUrl, fallbackBucket);
  if (!target) return;

  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client.storage.from(target.bucket).remove([target.path]);
  if (error) {
    console.warn('Não foi possível remover arquivo antigo do Storage:', error.message);
  }
}

export async function replaceStorageFile(
  bucket: StorageBucket,
  folder: string,
  oldPathOrUrl: string,
  newFile: File,
  expectedKind?: 'image' | 'video' | 'audio'
): Promise<UploadedStorageFile> {
  const uploaded = await uploadStorageFile(bucket, folder, newFile, expectedKind);
  if (oldPathOrUrl.trim()) {
    await removeStorageFileIfOwned(oldPathOrUrl, bucket);
  }
  return uploaded;
}

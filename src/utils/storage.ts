import { createDefaultGiftData } from '../data/defaults';
import { GiftData } from '../types/memory';

function mergeWithDefaults(partial: Partial<GiftData>): GiftData {
  const defaults = createDefaultGiftData();
  return {
    ...defaults,
    ...partial,
    opening: { ...defaults.opening, ...(partial.opening ?? {}) },
    frozen: {
      ...defaults.frozen,
      ...(partial.frozen ?? {}),
      phases:
        partial.frozen?.phases && partial.frozen.phases.length > 0
          ? partial.frozen.phases
          : defaults.frozen.phases,
    },
    thomas: {
      ...defaults.thomas,
      ...(partial.thomas ?? {}),
      phases:
        partial.thomas?.phases && partial.thomas.phases.length > 0
          ? partial.thomas.phases
          : defaults.thomas.phases,
    },
    wrapped: { ...defaults.wrapped, ...(partial.wrapped ?? {}) },
    finalLetter: { ...defaults.finalLetter, ...(partial.finalLetter ?? {}) },
    music: { ...defaults.music, ...(partial.music ?? {}) },
    timeline: Array.isArray(partial.timeline) ? partial.timeline : defaults.timeline,
    gallery: Array.isArray(partial.gallery) ? partial.gallery : defaults.gallery,
    gifts:
      Array.isArray(partial.gifts) && partial.gifts.length === 4
        ? partial.gifts
        : defaults.gifts,
  };
}

// Public read-only fetch (visitors via QR code require no authentication)
export async function loadGiftData(): Promise<GiftData> {
  const response = await fetch('/api/gift', {
    method: 'GET',
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('Não foi possível carregar os dados do presente.');
  }
  const parsed = (await response.json()) as Partial<GiftData>;
  return mergeWithDefaults(parsed);
}

// Protected admin write — requires valid server-verified Bearer token
export async function saveGiftData(data: GiftData, adminToken: string): Promise<void> {
  const response = await fetch('/api/admin/gift', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const err = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Acesso negado ao salvar alterações.');
  }
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao ler arquivo selecionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Não foi possível ler este arquivo.'));
    reader.readAsDataURL(file);
  });
}

// Protected admin upload — stores validated file on server and returns /api/media/<id>
export async function uploadMediaFile(
  file: File,
  adminToken: string
): Promise<{ url: string; kind: 'image' | 'video' | 'audio' }> {
  const dataUrl = await fileToDataUrl(file);
  const response = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ dataUrl }),
  });
  if (!response.ok) {
    const err = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Não foi possível enviar o arquivo.');
  }
  return (await response.json()) as { url: string; kind: 'image' | 'video' | 'audio' };
}

export async function deleteServerMediaIfOwned(
  url: string,
  adminToken: string
): Promise<void> {
  if (!url.startsWith('/api/media/')) return;
  const filename = url.slice('/api/media/'.length);
  await fetch(`/api/admin/media/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  }).catch(() => {
    // Non-blocking cleanup
  });
}

export interface AdminStatus {
  configured: boolean;
  setupRequired: boolean;
  authenticated: boolean;
}

export async function fetchAdminStatus(token?: string | null): Promise<AdminStatus> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch('/api/admin/status', {
    method: 'GET',
    headers,
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('Não foi possível verificar o status administrativo.');
  }
  return (await response.json()) as AdminStatus;
}

export async function setupAdminPassword(password: string): Promise<string> {
  const response = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    token?: string;
    error?: string;
  };
  if (!response.ok || !payload.token) {
    throw new Error(payload.error || 'Não foi possível configurar a senha.');
  }
  return payload.token;
}

export async function loginAdmin(password: string): Promise<string> {
  const response = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    token?: string;
    error?: string;
  };
  if (!response.ok || !payload.token) {
    throw new Error(payload.error || 'Credencial administrativa inválida.');
  }
  return payload.token;
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {
    // Ignore network error during logout
  });
}

export function downloadGiftBackup(data: GiftData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `happy-new-year-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

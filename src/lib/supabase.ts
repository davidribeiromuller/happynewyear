import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const env = import.meta.env ?? {};
const rawUrl = (env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isValidSupabaseUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SUPABASE_URL = isValidSupabaseUrl(rawUrl) ? rawUrl : '';
export const SUPABASE_ANON_KEY = rawAnonKey;

/**
 * True only when both public browser variables (VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY) are provided. Never uses service_role keys.
 */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!clientInstance) {
    clientInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          'x-client-info': 'happy-new-year-2027-web',
        },
      },
    });
  }
  return clientInstance;
}

export function requireSupabaseClient(): SupabaseClient {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase não está configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
    );
  }
  return client;
}

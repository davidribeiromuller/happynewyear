import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, requireSupabaseClient } from './supabase';
import { isAdminClaim } from './supabaseHelpers';

export interface VerifiedAdminSession {
  session: Session;
  user: User;
}

export async function getVerifiedAdminSession(): Promise<VerifiedAdminSession | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.user) return null;

  // Validate against trusted server-side app_metadata claim
  if (!isAdminClaim(data.session.user)) {
    return null;
  }

  // Re-verify user from Supabase Auth server (prevents stale/tampered local session)
  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData.user || !isAdminClaim(userData.user)) {
    await client.auth.signOut();
    return null;
  }

  return { session: data.session, user: userData.user };
}

export async function signInAdmin(email: string, password: string): Promise<VerifiedAdminSession> {
  const client = requireSupabaseClient();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanEmail || !password) {
    throw new Error('Informe o e-mail e a senha administrativos.');
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error || !data.session || !data.user) {
    throw new Error('E-mail ou senha inválidos.');
  }

  if (!isAdminClaim(data.user)) {
    await client.auth.signOut();
    throw new Error(
      'Esta conta não possui autorização administrativa (app_metadata.role = admin).'
    );
  }

  return { session: data.session, user: data.user };
}

export async function signOutAdmin(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export function subscribeToAuthChanges(
  callback: (verified: VerifiedAdminSession | null) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const { data } = client.auth.onAuthStateChange((_event, session) => {
    if (session?.user && isAdminClaim(session.user)) {
      callback({ session, user: session.user });
    } else {
      callback(null);
    }
  });

  return () => {
    data.subscription.unsubscribe();
  };
}

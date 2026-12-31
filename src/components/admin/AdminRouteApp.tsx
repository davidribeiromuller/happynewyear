import { useEffect, useState } from 'react';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  getVerifiedAdminSession,
  subscribeToAuthChanges,
  type VerifiedAdminSession,
} from '../../lib/supabaseAuth';
import { AdminDashboard } from './AdminDashboard';
import { AdminLogin } from './AdminLogin';

interface AdminRouteAppProps {
  onExitToPublic: () => void;
}

export function AdminRouteApp({ onExitToPublic }: AdminRouteAppProps) {
  const [checking, setChecking] = useState(isSupabaseConfigured);
  const [verified, setVerified] = useState<VerifiedAdminSession | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setChecking(false);
      return;
    }

    let active = true;
    getVerifiedAdminSession()
      .then((session) => {
        if (active) setVerified(session);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    const unsubscribe = subscribeToAuthChanges((nextSession) => {
      if (active) setVerified(nextSession);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0F1115] text-sm text-slate-300">
        Verificando sessão administrativa...
      </main>
    );
  }

  if (!verified) {
    return (
      <AdminLogin
        onAuthenticated={(session) => setVerified(session)}
        onExitToPublic={onExitToPublic}
      />
    );
  }

  return (
    <AdminDashboard
      userEmail={verified.user.email || 'Administrador'}
      onExitToPublic={onExitToPublic}
      onSignedOut={() => setVerified(null)}
    />
  );
}

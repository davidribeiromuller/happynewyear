import { useState, type FormEvent } from 'react';
import { ArrowLeft, Database, Lock, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { signInAdmin, type VerifiedAdminSession } from '../../lib/supabaseAuth';

interface AdminLoginProps {
  onAuthenticated: (verified: VerifiedAdminSession) => void;
  onExitToPublic: () => void;
  initialNotice?: string;
}

export function AdminLogin({
  onAuthenticated,
  onExitToPublic,
  initialNotice = '',
}: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialNotice);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const verified = await signInAdmin(email, password);
      setPassword('');
      onAuthenticated(verified);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0F1115] px-4 py-10 text-[#F1F5F9]">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#171A21] p-7 shadow-2xl sm:p-9">
        <button
          type="button"
          onClick={onExitToPublic}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao website público
        </button>

        {!isSupabaseConfigured ? (
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-amber-300">
              <Database className="h-3.5 w-3.5" />
              Conexão Supabase pendente
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Configure o Supabase
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              O painel administrativo requer conexão real com seu projeto Supabase.
              Por segurança, o acesso permanece bloqueado até que as variáveis públicas
              sejam definidas.
            </p>

            <div className="mt-5 space-y-3 rounded-xl border border-white/10 bg-[#0F1115] p-4 text-xs leading-relaxed text-slate-300">
              <p className="font-semibold text-white">Passos necessários:</p>
              <ol className="list-decimal space-y-1.5 pl-4">
                <li>
                  Execute <code className="text-amber-300">supabase/schema.sql</code> no
                  SQL Editor do Supabase.
                </li>
                <li>
                  Crie sua conta em <strong>Authentication → Users</strong> (desative o
                  cadastro público).
                </li>
                <li>
                  Defina <code className="text-amber-300">app_metadata.role = &quot;admin&quot;</code>{' '}
                  conforme <code className="text-amber-300">supabase/SETUP.md</code>.
                </li>
                <li>
                  Configure <code className="text-amber-300">VITE_SUPABASE_URL</code> e{' '}
                  <code className="text-amber-300">VITE_SUPABASE_ANON_KEY</code> no
                  ambiente de build / GitHub Secrets.
                </li>
              </ol>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-3 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
              <Lock className="h-3.5 w-3.5" />
              Painel Administrativo
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Entrar para gerenciar
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Acesso restrito à conta administrativa autorizada no Supabase Auth. Não há
              cadastro público.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  E-mail administrativo
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@exemplo.com"
                  className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Senha
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                {submitting ? 'Verificando autorização...' : 'Entrar no painel'}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

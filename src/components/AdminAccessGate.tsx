import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock } from 'lucide-react';
import {
  fetchAdminStatus,
  loginAdmin,
  setupAdminPassword,
} from '../utils/storage';

interface AdminAccessGateProps {
  onAuthenticated: (token: string) => void;
  onExitToVisitor: () => void;
}

export function AdminAccessGate({
  onAuthenticated,
  onExitToVisitor,
}: AdminAccessGateProps) {
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAdminStatus()
      .then((status) => {
        if (!active) return;
        setSetupRequired(status.setupRequired);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Não foi possível conectar ao servidor de autenticação.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (setupRequired) {
      if (password.trim().length < 8) {
        setError('Defina uma senha com pelo menos 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas digitadas não coincidem.');
        return;
      }
      setSubmitting(true);
      try {
        const token = await setupAdminPassword(password);
        setPassword('');
        setConfirmPassword('');
        onAuthenticated(token);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Erro ao configurar senha.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Informe a senha administrativa.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await loginAdmin(password);
      setPassword('');
      onAuthenticated(token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Credencial administrativa inválida.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#201B0D] px-4 py-12 text-[#FCF8EF]">
      <div className="w-full max-w-md rounded-2xl border border-[#D49651]/35 bg-[#2A2310] p-7 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onExitToVisitor}
          className="mb-6 flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#F2CB91] transition-opacity hover:opacity-80"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Voltar ao modo visitante</span>
        </button>

        <div className="flex items-center gap-2.5 text-[#D49651]">
          {setupRequired ? (
            <KeyRound className="h-5 w-5" />
          ) : (
            <Lock className="h-5 w-5" />
          )}
          <span className="font-mono text-[11px] uppercase tracking-[0.2em]">
            {setupRequired ? 'Configuração inicial' : 'Acesso restrito'}
          </span>
        </div>

        <h1 className="mt-3 font-serif text-3xl font-medium text-[#FCF8EF]">
          {setupRequired
            ? 'Definir senha administrativa'
            : 'Gerenciamento do presente'}
        </h1>

        <p className="mt-2 text-xs leading-relaxed text-[#FCF8EF]/75">
          {setupRequired
            ? 'Nenhuma senha administrativa foi configurada ainda no servidor. Crie a senha inicial abaixo para proteger o gerenciamento de conteúdos.'
            : 'Esta área não aparece para visitantes do QR Code. Informe a senha verificada pelo servidor para habilitar a edição.'}
        </p>

        {loading ? (
          <p className="mt-8 text-sm italic text-[#F2CB91]">
            Verificando estado do servidor...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
              >
                {setupRequired ? 'Nova senha administrativa' : 'Senha administrativa'}
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete={setupRequired ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-[#825D0D]/55 bg-[#201B0D] px-3.5 py-2.5 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
              />
            </div>

            {setupRequired && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
                >
                  Confirmar senha
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#825D0D]/55 bg-[#201B0D] px-3.5 py-2.5 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs text-[#F28B82]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 min-h-[46px] w-full rounded-lg bg-[#D49651] px-5 py-2.5 text-sm font-semibold text-[#201B0D] transition-colors hover:bg-[#F2CB91] disabled:opacity-50"
            >
              {submitting
                ? 'Verificando...'
                : setupRequired
                  ? 'Salvar senha e entrar'
                  : 'Entrar'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

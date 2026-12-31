import { useCallback, useEffect, useState, type ComponentType } from 'react';
import {
  CalendarClock,
  ExternalLink,
  FolderOpen,
  Gift,
  Images,
  LayoutDashboard,
  LogOut,
  MailOpen,
  Menu,
  Music2,
  RefreshCw,
  Snowflake,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { fetchAdminSnapshot, type AdminSnapshot } from '../../lib/giftRepository';
import { signOutAdmin } from '../../lib/supabaseAuth';
import { computeWrappedStats } from '../../utils/logic';
import {
  GiftsManager,
  LettersManager,
  SettingsManager,
  WrappedManager,
} from './sections/ContentManagers';
import { FileLibraryManager } from './sections/FileLibraryManager';
import { GalleryManager } from './sections/GalleryManager';
import { ProjectManager } from './sections/ProjectManager';
import { TimelineManager } from './sections/TimelineManager';

type AdminTab =
  | 'overview'
  | 'timeline'
  | 'frozen'
  | 'thomas'
  | 'gallery'
  | 'files'
  | 'letters'
  | 'wrapped'
  | 'gifts'
  | 'settings';

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'timeline', label: 'Linha do tempo', icon: CalendarClock },
  { id: 'frozen', label: 'Projeto Frozen', icon: Snowflake },
  { id: 'thomas', label: 'Aniversário do Thomas', icon: Star },
  { id: 'gallery', label: 'Galeria', icon: Images },
  { id: 'files', label: 'Biblioteca de arquivos', icon: FolderOpen },
  { id: 'letters', label: 'Cartas e mensagens', icon: MailOpen },
  { id: 'wrapped', label: 'Wrapped 2026', icon: Sparkles },
  { id: 'gifts', label: 'Presentes 2027', icon: Gift },
  { id: 'settings', label: 'Música e configurações', icon: Music2 },
];

interface AdminDashboardProps {
  userEmail: string;
  onExitToPublic: () => void;
  onSignedOut: () => void;
}

export function AdminDashboard({
  userEmail,
  onExitToPublic,
  onSignedOut,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const notify = useCallback((text: string, isError = false) => {
    setNotice({ text, isError });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  }, []);

  const refresh = useCallback(async () => {
    setError('');
    try {
      const data = await fetchAdminSnapshot();
      setSnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados do Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleLogout = async () => {
    await signOutAdmin();
    onSignedOut();
  };

  const renderOverview = (data: AdminSnapshot) => {
    const stats = computeWrappedStats(data.giftData);
    const frozenProject = data.projects.find((p) => p.slug === 'frozen');
    const thomasProject = data.projects.find((p) => p.slug === 'thomas-birthday');
    const frozenCount = data.stages.filter((s) => s.project_id === frozenProject?.id).length;
    const thomasCount = data.stages.filter((s) => s.project_id === thomasProject?.id).length;

    const recentChanges = [
      ...data.timeline.map((r) => ({ label: `Lembrança: ${r.title}`, at: r.updated_at })),
      ...data.gallery.map((r) => ({ label: `Galeria: ${r.title || 'Mídia sem título'}`, at: r.updated_at })),
      ...data.stages.map((r) => ({ label: `Etapa: ${r.title}`, at: r.updated_at })),
      ...data.siteContent.map((r) => ({ label: `Texto: ${r.title || r.content_key}`, at: r.updated_at })),
    ]
      .filter((item) => item.at)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 6);

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Visão geral</h2>
          <p className="text-xs text-slate-400">
            Resumo real conectado ao banco PostgreSQL do Supabase.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Lembranças', value: data.timeline.length },
            { label: 'Fotografias', value: stats.photosCount },
            { label: 'Vídeos', value: stats.videosCount },
            { label: 'Etapas Frozen', value: frozenCount },
            { label: 'Etapas Thomas', value: thomasCount },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#171A21] p-4"
            >
              <p className="text-2xl font-semibold text-amber-300">{card.value}</p>
              <p className="mt-1 text-xs text-slate-400">{card.label}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#171A21] p-5">
          <h3 className="text-sm font-semibold text-white">Últimas alterações registradas</h3>
          {recentChanges.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Nenhuma alteração registrada ainda.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-white/5">
              {recentChanges.map((item, idx) => (
                <li
                  key={`${item.label}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <span className="text-slate-200">{item.label}</span>
                  <span className="font-mono text-slate-500">
                    {new Date(item.at).toLocaleString('pt-BR')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  };

  const renderActiveContent = () => {
    if (loading) {
      return (
        <div className="rounded-2xl border border-white/10 bg-[#171A21] p-10 text-center text-sm text-slate-400">
          Carregando dados do Supabase...
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-6 text-sm text-rose-200">
          <p className="font-semibold">Erro ao conectar com o Supabase</p>
          <p className="mt-1 text-xs text-rose-300">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
        </div>
      );
    }

    if (!snapshot) return null;

    const frozenProject = snapshot.projects.find((p) => p.slug === 'frozen');
    const thomasProject = snapshot.projects.find((p) => p.slug === 'thomas-birthday');

    switch (activeTab) {
      case 'overview':
        return renderOverview(snapshot);
      case 'timeline':
        return (
          <TimelineManager
            items={snapshot.timeline}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'frozen':
        return (
          <ProjectManager
            slug="frozen"
            heading="Projeto Frozen"
            project={frozenProject}
            stages={snapshot.stages.filter((s) => s.project_id === frozenProject?.id)}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'thomas':
        return (
          <ProjectManager
            slug="thomas-birthday"
            heading="Aniversário do Thomas"
            project={thomasProject}
            stages={snapshot.stages.filter((s) => s.project_id === thomasProject?.id)}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'gallery':
        return (
          <GalleryManager
            items={snapshot.gallery}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'files':
        return (
          <FileLibraryManager
            snapshot={snapshot}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'letters':
        return (
          <LettersManager
            snapshot={snapshot}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'wrapped':
        return (
          <WrappedManager
            snapshot={snapshot}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'gifts':
        return (
          <GiftsManager
            snapshot={snapshot}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
      case 'settings':
        return (
          <SettingsManager
            snapshot={snapshot}
            onRefresh={refresh}
            onNotify={notify}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/10 bg-[#14171D]/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Abrir menu administrativo"
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div>
            <p className="text-sm font-semibold text-white">Happy New Year 2027 — Admin</p>
            <p className="text-[11px] text-slate-400">{userEmail}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            aria-label="Recarregar dados"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Atualizar</span>
          </button>
          <button
            type="button"
            onClick={onExitToPublic}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/5"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ver site público</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-600/80"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } fixed inset-y-[61px] left-0 z-20 w-64 shrink-0 border-r border-white/10 bg-[#14171D] p-3 lg:static lg:block lg:min-h-[calc(100vh-61px)]`}
        >
          <nav className="space-y-1" aria-label="Menu do painel administrativo">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{renderActiveContent()}</main>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-xs font-medium shadow-xl ${
            notice.isError
              ? 'border-rose-500/50 bg-rose-950 text-rose-100'
              : 'border-emerald-500/40 bg-[#17211C] text-emerald-200'
          }`}
        >
          {notice.text}
        </div>
      )}
    </div>
  );
}

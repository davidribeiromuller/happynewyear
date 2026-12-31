import { useCallback, useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { AdminAccessGate } from './components/AdminAccessGate';
import { FinalLetterView } from './components/FinalLetterView';
import { GalleryView } from './components/GalleryView';
import { Gifts2027View } from './components/Gifts2027View';
import { GiftMobileTabBar, GiftTopNav } from './components/GiftTopNav';
import { MemoriesHub } from './components/MemoriesHub';
import { OpeningLetter } from './components/OpeningLetter';
import { OpeningScreen } from './components/OpeningScreen';
import { ProjectRetrospectiveView } from './components/ProjectRetrospectiveView';
import { QrCodeModal } from './components/QrCodeModal';
import { TimelineView } from './components/TimelineView';
import { WrappedView } from './components/WrappedView';
import { createDefaultGiftData } from './data/defaults';
import { AppSection, GiftData } from './types/memory';
import {
  loadGiftData,
  logoutAdmin,
  saveGiftData,
} from './utils/storage';

const ADMIN_PATH = '/gerenciar';

function isInitialAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === ADMIN_PATH;
}

function getInitialSection(): AppSection {
  if (typeof window === 'undefined') return 'opening';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return 'memories';
  }
  return 'opening';
}

export default function App() {
  const [data, setData] = useState<GiftData>(() => createDefaultGiftData());
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [section, setSection] = useState<AppSection>(() => getInitialSection());
  const [qrOpen, setQrOpen] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  // Admin state: strictly non-linked route + server-verified Bearer token in React memory only
  const [onAdminRoute, setOnAdminRoute] = useState<boolean>(() => isInitialAdminRoute());
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const canEdit = Boolean(adminToken);

  useEffect(() => {
    const onPopState = () => {
      setOnAdminRoute(window.location.pathname === ADMIN_PATH);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    loadGiftData()
      .then((saved) => {
        if (active) {
          setData(saved);
          setLoadError('');
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError('Não foi possível carregar as memórias no momento.');
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const persistUpdate = useCallback(
    (updater: (prev: GiftData) => GiftData) => {
      if (!adminToken) {
        setStorageError('Acesso negado. Entre no modo administrativo para salvar alterações.');
        return;
      }
      setStorageError('');
      setData((prev) => {
        const next = updater(prev);
        saveGiftData(next, adminToken)
          .then(() => {
            setSaveNotice('Alterações salvas no servidor.');
            window.setTimeout(() => setSaveNotice(''), 2200);
          })
          .catch((err: Error) => {
            setStorageError(err.message || 'Erro ao salvar alterações.');
            // If server rejected the token (401 expired/invalid), exit edit mode safely
            if (err.message.toLowerCase().includes('acesso negado')) {
              setAdminToken(null);
            }
          });
        return next;
      });
    },
    [adminToken]
  );

  const navigate = useCallback((next: AppSection) => {
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const exitAdminGateToVisitor = useCallback(() => {
    window.history.pushState({}, '', '/');
    setOnAdminRoute(false);
    setSection('opening');
  }, []);

  const handleAdminAuthenticated = useCallback((token: string) => {
    setAdminToken(token);
    setSection('memories');
  }, []);

  const handleLogout = useCallback(async () => {
    if (adminToken) {
      await logoutAdmin(adminToken);
    }
    setAdminToken(null);
    setSaveNotice('');
    setStorageError('');
    window.history.pushState({}, '', '/');
    setOnAdminRoute(false);
    setSection('opening');
  }, [adminToken]);

  // If manually navigated to the non-linked /gerenciar route and not authenticated, show gate only
  if (onAdminRoute && !adminToken) {
    return (
      <AdminAccessGate
        onAuthenticated={handleAdminAuthenticated}
        onExitToVisitor={exitAdminGateToVisitor}
      />
    );
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#201B0D] text-[#F2CB91]">
        <p className="font-serif text-xl italic">Abrindo nossas memórias...</p>
      </div>
    );
  }

  const showTopNav = section !== 'opening' && section !== 'opening-letter';

  return (
    <div className="min-h-screen w-full overflow-x-hidden">
      {showTopNav && (
        <GiftTopNav
          currentSection={section}
          onNavigate={navigate}
          onOpenQr={() => setQrOpen(true)}
          variant={section === 'frozen' ? 'frost' : 'forest'}
        />
      )}

      {loadError && (
        <div
          role="alert"
          className="fixed bottom-20 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-lg border border-[#D49651]/50 bg-[#393313] px-4 py-3 text-center text-xs text-[#FCF8EF] shadow-lg"
        >
          {loadError}
        </div>
      )}

      {storageError && (
        <div
          role="alert"
          className="fixed bottom-20 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-lg border border-[#F28B82]/50 bg-[#6B2737] px-4 py-3 text-center text-xs text-[#FCF8EF] shadow-lg"
        >
          {storageError}
        </div>
      )}

      {saveNotice && canEdit && (
        <div
          aria-live="polite"
          className="fixed right-4 top-16 z-40 rounded-lg border border-[#D49651]/40 bg-[#201B0D]/95 px-3.5 py-2 text-xs text-[#F2CB91] shadow-lg backdrop-blur-sm"
        >
          {saveNotice}
        </div>
      )}

      {section === 'opening' && (
        <OpeningScreen
          opening={data.opening}
          onStart={() => navigate('opening-letter')}
          onOpenQr={() => setQrOpen(true)}
        />
      )}

      {section === 'opening-letter' && (
        <OpeningLetter
          opening={data.opening}
          canEdit={canEdit}
          onUpdate={
            canEdit
              ? (patch) =>
                  persistUpdate((prev) => ({
                    ...prev,
                    opening: { ...prev.opening, ...patch },
                  }))
              : undefined
          }
          onBack={() => navigate('opening')}
          onContinue={() => navigate('memories')}
        />
      )}

      {section === 'memories' && (
        <MemoriesHub data={data} onNavigate={navigate} />
      )}

      {section === 'timeline' && (
        <TimelineView
          entries={data.timeline}
          canEdit={canEdit}
          adminToken={adminToken}
          onChange={
            canEdit
              ? (timeline) =>
                  persistUpdate((prev) => ({ ...prev, timeline }))
              : undefined
          }
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'frozen' && (
        <ProjectRetrospectiveView
          project={data.frozen}
          canEdit={canEdit}
          adminToken={adminToken}
          onUpdate={
            canEdit
              ? (frozen) => persistUpdate((prev) => ({ ...prev, frozen }))
              : undefined
          }
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'thomas' && (
        <ProjectRetrospectiveView
          project={data.thomas}
          canEdit={canEdit}
          adminToken={adminToken}
          onUpdate={
            canEdit
              ? (thomas) => persistUpdate((prev) => ({ ...prev, thomas }))
              : undefined
          }
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'gallery' && (
        <GalleryView
          items={data.gallery}
          canEdit={canEdit}
          adminToken={adminToken}
          onChange={
            canEdit
              ? (gallery) => persistUpdate((prev) => ({ ...prev, gallery }))
              : undefined
          }
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'wrapped' && (
        <WrappedView
          data={data}
          canEdit={canEdit}
          onUpdateWrapped={
            canEdit
              ? (patch) =>
                  persistUpdate((prev) => ({
                    ...prev,
                    wrapped: { ...prev.wrapped, ...patch },
                  }))
              : undefined
          }
          onNavigate={navigate}
        />
      )}

      {section === 'gifts' && (
        <Gifts2027View
          gifts={data.gifts}
          canEdit={canEdit}
          onUpdateGift={
            canEdit
              ? (id, patch) =>
                  persistUpdate((prev) => ({
                    ...prev,
                    gifts: prev.gifts.map((g) =>
                      g.id === id ? { ...g, ...patch } : g
                    ),
                  }))
              : undefined
          }
          onNavigate={navigate}
        />
      )}

      {section === 'final-letter' && (
        <FinalLetterView
          data={data}
          canEdit={canEdit}
          adminToken={adminToken}
          onUpdateLetter={
            canEdit
              ? (patch) =>
                  persistUpdate((prev) => ({
                    ...prev,
                    finalLetter: { ...prev.finalLetter, ...patch },
                  }))
              : undefined
          }
          onUpdateMusic={
            canEdit
              ? (patch) =>
                  persistUpdate((prev) => ({
                    ...prev,
                    music: { ...prev.music, ...patch },
                  }))
              : undefined
          }
          onImportBackup={
            canEdit ? (imported) => persistUpdate(() => imported) : undefined
          }
        />
      )}

      {showTopNav && (
        <GiftMobileTabBar currentSection={section} onNavigate={navigate} />
      )}

      {/* Session bar rendered ONLY after verified admin login — never shown to visitors */}
      {canEdit && (
        <div className="fixed bottom-16 right-3 z-40 md:bottom-4 md:right-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D49651]/45 bg-[#201B0D]/95 px-4 py-1.5 text-xs font-medium text-[#F2CB91] shadow-xl backdrop-blur-sm transition-colors hover:bg-[#393313]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sair da edição</span>
          </button>
        </div>
      )}

      <QrCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        publishedUrl={data.opening.publishedUrl}
        canEdit={canEdit}
        onUpdateUrl={
          canEdit
            ? (url) =>
                persistUpdate((prev) => ({
                  ...prev,
                  opening: { ...prev.opening, publishedUrl: url },
                }))
            : undefined
        }
      />
    </div>
  );
}

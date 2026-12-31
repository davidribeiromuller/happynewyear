import { useCallback, useEffect, useState } from 'react';
import { AdminRouteApp } from './components/admin/AdminRouteApp';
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
import { fetchPublicGiftData } from './lib/giftRepository';
import { isAdminRouteLocation } from './lib/supabaseHelpers';
import { subscribeToPublicContentUpdates } from './lib/sync';
import { AppSection, GiftData } from './types/memory';

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return isAdminRouteLocation(window.location.pathname, window.location.hash);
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
  const [onAdminRoute, setOnAdminRoute] = useState<boolean>(() => checkIsAdminRoute());
  const [data, setData] = useState<GiftData>(() => createDefaultGiftData());
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [section, setSection] = useState<AppSection>(() => getInitialSection());
  const [qrOpen, setQrOpen] = useState(false);

  // Sync route state across hashchange (GitHub Pages #/admin) and popstate (/admin)
  useEffect(() => {
    const syncRoute = () => setOnAdminRoute(checkIsAdminRoute());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const refreshPublicData = useCallback(async () => {
    try {
      const next = await fetchPublicGiftData();
      setData(next);
      setLoadError('');
    } catch {
      setLoadError('Não foi possível sincronizar as memórias no momento.');
    } finally {
      setLoaded(true);
    }
  }, []);

  // Load public read-only data from Supabase (graceful default if env not set yet)
  useEffect(() => {
    if (onAdminRoute) return;
    void refreshPublicData();
    const unsubscribe = subscribeToPublicContentUpdates(() => {
      void refreshPublicData();
    });
    return unsubscribe;
  }, [onAdminRoute, refreshPublicData]);

  const navigate = useCallback((next: AppSection) => {
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const exitAdminToPublic = useCallback(() => {
    if (window.location.hash) {
      window.location.hash = '#/';
    }
    if (window.location.pathname.replace(/\/+$/, '').endsWith('/admin')) {
      const basePath = window.location.pathname.replace(/\/admin\/?$/, '/') || '/';
      window.history.pushState({}, '', basePath);
    }
    setOnAdminRoute(false);
    setSection('opening');
    void refreshPublicData();
  }, [refreshPublicData]);

  // Independent private admin panel (/admin or #/admin). No links lead here from public pages.
  if (onAdminRoute) {
    return <AdminRouteApp onExitToPublic={exitAdminToPublic} />;
  }

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#201B0D] text-[#F2CB91]">
        <p className="font-serif text-xl italic">Abrindo nossas memórias...</p>
      </div>
    );
  }

  const showTopNav = section !== 'opening' && section !== 'opening-letter';

  // Public visitor experience is STRICTLY read-only (canEdit={false})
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
          canEdit={false}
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
          canEdit={false}
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'frozen' && (
        <ProjectRetrospectiveView
          project={data.frozen}
          canEdit={false}
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'thomas' && (
        <ProjectRetrospectiveView
          project={data.thomas}
          canEdit={false}
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'gallery' && (
        <GalleryView
          items={data.gallery}
          canEdit={false}
          onBack={() => navigate('memories')}
        />
      )}

      {section === 'wrapped' && (
        <WrappedView
          data={data}
          canEdit={false}
          onNavigate={navigate}
        />
      )}

      {section === 'gifts' && (
        <Gifts2027View
          gifts={data.gifts}
          canEdit={false}
          onNavigate={navigate}
        />
      )}

      {section === 'final-letter' && (
        <FinalLetterView
          data={data}
          canEdit={false}
        />
      )}

      {showTopNav && (
        <GiftMobileTabBar currentSection={section} onNavigate={navigate} />
      )}

      <QrCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        publishedUrl={data.opening.publishedUrl}
        canEdit={false}
      />
    </div>
  );
}

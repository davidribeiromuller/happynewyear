import { useCallback, useEffect, useState } from 'react';
import { AdminRouteApp } from './components/admin/AdminRouteApp';
import { PresentationExperience } from './components/presentation/PresentationExperience';
import { createDefaultGiftData } from './data/defaults';
import { fetchPublicGiftData } from './lib/giftRepository';
import { isAdminRouteLocation } from './lib/supabaseHelpers';
import { subscribeToPublicContentUpdates } from './lib/sync';
import type { GiftData } from './types/memory';

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return isAdminRouteLocation(window.location.pathname, window.location.hash);
}

function preferredReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function App() {
  const [onAdminRoute, setOnAdminRoute] = useState<boolean>(() => checkIsAdminRoute());
  const [data, setData] = useState<GiftData>(() => createDefaultGiftData());
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => preferredReducedMotion());

  // Sync route state across hashchange (GitHub Pages #/admin) and popstate (/admin).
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

  useEffect(() => {
    if (onAdminRoute) return;
    void refreshPublicData();
    const unsubscribe = subscribeToPublicContentUpdates(() => {
      void refreshPublicData();
    });
    return unsubscribe;
  }, [onAdminRoute, refreshPublicData]);

  const exitAdminToPublic = useCallback(() => {
    if (window.location.hash) window.location.hash = '#/';
    if (window.location.pathname.replace(/\/+$/, '').endsWith('/admin')) {
      const basePath = window.location.pathname.replace(/\/admin\/?$/, '/') || '/';
      window.history.pushState({}, '', basePath);
    }
    setOnAdminRoute(false);
    void refreshPublicData();
  }, [refreshPublicData]);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((current) => !current);
  }, []);

  if (onAdminRoute) {
    return <AdminRouteApp onExitToPublic={exitAdminToPublic} />;
  }

  if (!loaded) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#201B0D] px-6 text-center text-[#F2CB91]">
        <p className="font-serif text-xl italic">Abrindo nossas memórias...</p>
      </main>
    );
  }

  return (
    <>
      {loadError && (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-lg border border-[#D49651]/50 bg-[#393313] px-4 py-3 text-center text-xs text-[#FCF8EF] shadow-lg"
        >
          {loadError}
        </div>
      )}
      <PresentationExperience
        data={data}
        mainYouTubeId={data.music?.youtubeMainId ?? '6HvJnBpplPc'}
        finalYouTubeId={data.music?.youtubeFinalId ?? 'Sj8Tug54Hts'}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={toggleReducedMotion}
      />
    </>
  );
}

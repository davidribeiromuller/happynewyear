import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Music2, Pause, Play, Volume2, VolumeX } from 'lucide-react';

export interface AmbientMusicHandle {
  start: () => void;
  toggle: () => void;
}

interface AmbientMusicProps {
  videoId: string;
  directAudioSrc?: string;
  onTrackChange?: (track: string) => void;
}

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (element: HTMLElement | string, options: Record<string, unknown>) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<void>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      reject(new Error('YouTube player API indisponível'));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

/** Accepts a full YouTube URL, youtu.be link, embed/shorts URL, or video ID. */
export function extractYouTubeId(input: string): string {
  const trimmed = (input ?? '').trim();
  if (!trimmed) return '';
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be' || host === 'youtube-nocookie.com') {
      const id = url.pathname.split('/').filter(Boolean)[0] ?? '';
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const value = url.searchParams.get('v') ?? '';
      if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
      const match = url.pathname.match(/\/(embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
      return match?.[2] ?? '';
    }
  } catch {
    // Ignore malformed input and let the admin see the invalid setting.
  }
  return '';
}

export const AmbientMusic = forwardRef<AmbientMusicHandle, AmbientMusicProps>(
  function AmbientMusic({ videoId, directAudioSrc, onTrackChange }, ref) {
    const hostRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayer | null>(null);
    const audioRef = useRef<HTMLAudioElement>(null);
    const shouldPlayRef = useRef(false);
    const playingRef = useRef(false);
    const volumeRef = useRef(0.55);
    const mutedRef = useRef(false);
    const readyRef = useRef(false);

    const [playing, setPlaying] = useState(false);
    const [volume, setVolume] = useState(0.55);
    const [muted, setMuted] = useState(false);
    const [controlsOpen, setControlsOpen] = useState(false);
    const [unavailable, setUnavailable] = useState(false);

    const effectiveId = extractYouTubeId(videoId);
    const useDirectAudio = Boolean(directAudioSrc?.trim());
    const configured = useDirectAudio || Boolean(effectiveId);

    const applyVolume = useCallback(() => {
      const player = playerRef.current;
      if (player && readyRef.current) {
        player.setVolume(Math.round(volumeRef.current * 100));
        if (mutedRef.current) player.mute();
        else player.unMute();
      }
      const audio = audioRef.current;
      if (audio) {
        audio.volume = volumeRef.current;
        audio.muted = mutedRef.current;
      }
    }, []);

    const doPlay = useCallback(() => {
      if (!configured) {
        setUnavailable(true);
        return;
      }
      shouldPlayRef.current = true;
      setUnavailable(false);
      if (useDirectAudio) {
        const audio = audioRef.current;
        if (!audio) {
          shouldPlayRef.current = false;
          setUnavailable(true);
          return;
        }
        applyVolume();
        void audio.play().catch(() => {
          shouldPlayRef.current = false;
          playingRef.current = false;
          setPlaying(false);
          setUnavailable(true);
        });
        return;
      }
      const player = playerRef.current;
      if (player && readyRef.current) {
        if (!mutedRef.current) player.unMute();
        player.setVolume(Math.round(volumeRef.current * 100));
        player.playVideo();
      }
      // If the iframe is still loading, onReady starts it after this gesture.
    }, [configured, useDirectAudio, applyVolume]);

    const doPause = useCallback(() => {
      shouldPlayRef.current = false;
      playingRef.current = false;
      setPlaying(false);
      playerRef.current?.pauseVideo();
      audioRef.current?.pause();
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        start: doPlay,
        toggle: () => {
          if (playingRef.current) doPause();
          else doPlay();
        },
      }),
      [doPause, doPlay]
    );

    // Recreate the lightweight player when the chapter changes track. This
    // avoids leaving the previous song audible during the final letter.
    useEffect(() => {
      onTrackChange?.(effectiveId);
      setUnavailable(false);
      playingRef.current = false;
      setPlaying(false);
      const audio = audioRef.current;
      audio?.pause();
      if (useDirectAudio) {
        readyRef.current = false;
        applyVolume();
        if (shouldPlayRef.current && audio) {
          void audio.play().catch(() => {
            shouldPlayRef.current = false;
            playingRef.current = false;
            setPlaying(false);
            setUnavailable(true);
          });
        }
        return () => audio?.pause();
      }
      if (!effectiveId) {
        readyRef.current = false;
        return;
      }
      let cancelled = false;
      let player: YTPlayer | null = null;
      readyRef.current = false;

      loadYouTubeApi()
        .then(() => {
          if (cancelled || !hostRef.current || !window.YT) return;
          const mount = document.createElement('div');
          hostRef.current.innerHTML = '';
          hostRef.current.appendChild(mount);
          player = new window.YT.Player(mount, {
            width: '1',
            height: '1',
            videoId: effectiveId,
            playerVars: {
              autoplay: 0,
              controls: 0,
              disablekb: 1,
              enablejsapi: 1,
              fs: 0,
              iv_load_policy: 3,
              loop: 1,
              playlist: effectiveId,
              modestbranding: 1,
              playsinline: 1,
              rel: 0,
              origin: window.location.origin,
            },
            events: {
              onReady: () => {
                if (cancelled) return;
                readyRef.current = true;
                applyVolume();
                if (shouldPlayRef.current) {
                  if (!mutedRef.current) player?.unMute();
                  player?.setVolume(Math.round(volumeRef.current * 100));
                  player?.playVideo();
                }
              },
              onStateChange: (event: { data: number }) => {
                if (cancelled) return;
                if (event.data === 1) {
                  playingRef.current = true;
                  setPlaying(true);
                } else if (event.data === 2 || event.data === 0) {
                  playingRef.current = false;
                  setPlaying(false);
                }
              },
              onError: () => {
                if (!cancelled) {
                  shouldPlayRef.current = false;
                  setUnavailable(true);
                  playingRef.current = false;
                  setPlaying(false);
                }
              },
            },
          });
          playerRef.current = player;
        })
        .catch(() => {
          if (!cancelled) setUnavailable(true);
        });

      return () => {
        cancelled = true;
        readyRef.current = false;
        try {
          player?.destroy();
        } catch {
          // The iframe may already have been removed by the browser.
        }
        if (playerRef.current === player) playerRef.current = null;
      };
    }, [effectiveId, useDirectAudio, directAudioSrc, applyVolume, onTrackChange]);

    useEffect(() => {
      applyVolume();
    }, [volume, muted, applyVolume]);

    const changeVolume = (value: number) => {
      setVolume(value);
      volumeRef.current = value;
      if (value > 0 && mutedRef.current) {
        mutedRef.current = false;
        setMuted(false);
      }
      if (value === 0) {
        mutedRef.current = true;
        setMuted(true);
      }
    };

    return (
      <div className="presentation-music fixed right-4 top-4 z-40 sm:right-6 sm:top-5" data-no-swipe>
        <div ref={hostRef} aria-hidden="true" className="pointer-events-none absolute -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0" />
        {useDirectAudio && (
          <audio
            ref={audioRef}
            src={directAudioSrc}
            preload="none"
            loop
            onPlay={() => {
              playingRef.current = true;
              setPlaying(true);
            }}
            onPause={() => {
              playingRef.current = false;
              setPlaying(false);
            }}
            onError={() => {
              shouldPlayRef.current = false;
              playingRef.current = false;
              setPlaying(false);
              setUnavailable(true);
            }}
          />
        )}
        <div className="flex items-center gap-1 rounded-full border border-[#F2CB91]/35 bg-[#201B0D]/80 px-1.5 py-1 text-[#FCF8EF] shadow-[0_10px_30px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <button
            type="button"
            onClick={() => (playing ? doPause() : doPlay())}
            disabled={!configured}
            aria-label={playing ? 'Pausar música de fundo' : 'Reproduzir música de fundo'}
            title={configured ? (playing ? 'Pausar música' : 'Reproduzir música') : 'Música não configurada'}
            className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#D49651] text-[#201B0D] transition-transform hover:scale-105 hover:bg-[#F2CB91] disabled:opacity-40"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
          </button>
          <button
            type="button"
            onClick={() => setControlsOpen((value) => !value)}
            aria-label="Ajustar volume da música"
            title="Volume"
            className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#F2CB91] hover:bg-[#393313]"
          >
            <Music2 className="h-4 w-4" />
          </button>
          {controlsOpen && (
            <div className="flex items-center gap-2 pl-1 pr-2">
              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  mutedRef.current = next;
                  setMuted(next);
                  applyVolume();
                }}
                aria-label={muted ? 'Ativar som' : 'Silenciar'}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#F2CB91] hover:bg-[#393313]"
              >
                {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="Volume da música de fundo"
                onChange={(event) => changeVolume(Number(event.target.value))}
                className="h-1 w-20 accent-[#D49651]"
              />
            </div>
          )}
        </div>
        {unavailable && (
          <p className="mt-1 max-w-40 text-right text-[10px] leading-tight text-[#F2CB91]/80">
            Música indisponível no momento
          </p>
        )}
      </div>
    );
  }
);

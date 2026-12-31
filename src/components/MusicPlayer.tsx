import React, { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Pause,
  Play,
  Settings2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MusicConfig } from '../types/memory';
import { isSafeMediaUrl } from '../utils/logic';
import { uploadStorageFile } from '../lib/supabaseStorage';

interface MusicPlayerProps {
  music: MusicConfig;
  canEdit?: boolean;
  adminToken?: string | null;
  onUpdate?: (patch: Partial<MusicConfig>) => void;
}

export function MusicPlayer({
  music,
  canEdit = false,
  adminToken = null,
  onUpdate,
}: MusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioFileRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);

  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [configOpen, setConfigOpen] = useState(false);
  const [error, setError] = useState('');

  // Draft config fields
  const [draftTitle, setDraftTitle] = useState(music.title);
  const [draftArtist, setDraftArtist] = useState(music.artist);
  const [draftAudioSrc, setDraftAudioSrc] = useState(music.audioSrc);
  const [draftCoverSrc, setDraftCoverSrc] = useState(music.coverSrc);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setDuration(0);
  }, [music.audioSrc]);

  const togglePlay = async () => {
    setError('');
    const audio = audioRef.current;
    if (!music.audioSrc.trim()) {
      if (canEdit) setConfigOpen(true);
      setError('Nenhuma trilha sonora configurada ainda.');
      return;
    }
    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setError('Não foi possível reproduzir este link. Verifique se é um arquivo de áudio direto (.mp3, .ogg, .wav).');
        setPlaying(false);
      }
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!adminToken) {
      setError('Apenas o administrador autenticado pode enviar áudio.');
      return;
    }
    if (!file.type.startsWith('audio/')) {
      setError('Selecione um arquivo de áudio válido (.mp3, .wav, .m4a, .ogg).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Arquivo de áudio acima de 15 MB. Prefira usar um link direto HTTPS.');
      return;
    }
    try {
      const uploaded = await uploadStorageFile('decorations', 'music', file, 'audio');
      setDraftAudioSrc(uploaded.publicUrl);
      if (!draftTitle) {
        setDraftTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar arquivo de áudio.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/') || !adminToken) return;
    try {
      const uploaded = await uploadStorageFile('decorations', 'music', file, 'image');
      setDraftCoverSrc(uploaded.publicUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar imagem da capa.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveConfig = () => {
    if (!canEdit || !onUpdate) return;
    if (draftAudioSrc.trim() && !isSafeMediaUrl(draftAudioSrc)) {
      setError('Informe um link de áudio HTTPS/HTTP válido ou envie um arquivo.');
      return;
    }
    if (draftCoverSrc.trim() && !isSafeMediaUrl(draftCoverSrc)) {
      setError('Informe um link de capa HTTPS/HTTP válido ou envie uma imagem.');
      return;
    }
    onUpdate({
      title: draftTitle.trim(),
      artist: draftArtist.trim(),
      audioSrc: draftAudioSrc.trim(),
      coverSrc: draftCoverSrc.trim(),
    });
    setConfigOpen(false);
    setError('');
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="rounded-2xl border border-[#D49651]/35 bg-[#201B0D]/90 p-5 text-[#FCF8EF] shadow-xl backdrop-blur-sm">
      {/* Hidden audio element — NEVER autoplays */}
      {music.audioSrc && (
        <audio
          ref={audioRef}
          src={music.audioSrc}
          preload="none"
          onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => setPlaying(false)}
          onError={() => {
            setPlaying(false);
            setError('Não foi possível carregar este áudio.');
          }}
        />
      )}

      <div className="flex flex-wrap items-center gap-4">
        {/* Album Cover */}
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D49651]/35 bg-[#393313]">
          {music.coverSrc ? (
            <img
              src={music.coverSrc}
              alt={music.title || 'Capa da música'}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <Disc3
              className={`h-7 w-7 text-[#F2CB91]/80 ${playing ? 'animate-spin' : ''}`}
              style={{ animationDuration: '6s' }}
            />
          )}
        </div>

        {/* Info + progress */}
        <div className="min-w-0 flex-1 basis-[170px]">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D49651]">
            Trilha sonora da carta
          </p>
          <p className="font-serif text-xl font-medium leading-tight text-[#FCF8EF]">
            {music.title || 'Nenhuma música configurada'}
          </p>
          <p className="mt-0.5 text-xs leading-snug text-[#FCF8EF]/70">
            {music.artist || (canEdit ? 'Clique em configurar para escolher a música' : 'Trilha sonora opcional')}
          </p>

          {music.audioSrc && duration > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <span className="font-mono text-[10px] text-[#F2CB91] tabular-nums">
                {formatTime(progress)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={progress}
                aria-label="Posição da música"
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setProgress(val);
                  if (audioRef.current) audioRef.current.currentTime = val;
                }}
                className="h-1 flex-1 accent-[#D49651]"
              />
              <span className="font-mono text-[10px] text-[#F2CB91]/70 tabular-nums">
                {formatTime(duration)}
              </span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pausar música' : 'Reproduzir música'}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D49651] text-[#201B0D] transition-colors hover:bg-[#F2CB91]"
          >
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-[1px]" />}
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Ativar som' : 'Silenciar'}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#F2CB91] hover:bg-[#393313]"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            aria-label="Volume"
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setMuted(v === 0);
            }}
            className="hidden h-1 w-20 accent-[#D49651] sm:block"
          />

          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setDraftTitle(music.title);
                setDraftArtist(music.artist);
                setDraftAudioSrc(music.audioSrc);
                setDraftCoverSrc(music.coverSrc);
                setConfigOpen((v) => !v);
              }}
              aria-label="Configurar música"
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D49651]/35 px-3 py-1.5 text-xs font-medium text-[#F2CB91] hover:bg-[#393313]"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Configurar</span>
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-3 text-xs text-[#F28B82]">{error}</p>}

      {canEdit && configOpen && (
        <div className="mt-5 space-y-4 border-t border-[#D49651]/25 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#F2CB91]">
              Configurar música
            </h3>
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              aria-label="Fechar configuração de música"
              className="rounded p-1 hover:bg-[#393313]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Nome da música"
              className="rounded-lg border border-[#825D0D]/50 bg-[#2C2412] px-3 py-2 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
            />
            <input
              type="text"
              value={draftArtist}
              onChange={(e) => setDraftArtist(e.target.value)}
              placeholder="Nome do artista"
              className="rounded-lg border border-[#825D0D]/50 bg-[#2C2412] px-3 py-2 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="url"
              value={draftAudioSrc.startsWith('data:') ? '' : draftAudioSrc}
              onChange={(e) => setDraftAudioSrc(e.target.value)}
              placeholder="Link direto de áudio (https://...mp3)"
              className="min-w-[200px] flex-1 rounded-lg border border-[#825D0D]/50 bg-[#2C2412] px-3 py-2 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
            />
            <input
              ref={audioFileRef}
              type="file"
              accept="audio/*"
              onChange={handleAudioUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => audioFileRef.current?.click()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D49651]/40 bg-[#393313] px-3 py-2 text-xs font-medium text-[#F2CB91] hover:bg-[#57460D]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Enviar áudio</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="url"
              value={draftCoverSrc.startsWith('data:') ? '' : draftCoverSrc}
              onChange={(e) => setDraftCoverSrc(e.target.value)}
              placeholder="Link da imagem de capa (opcional)"
              className="min-w-[200px] flex-1 rounded-lg border border-[#825D0D]/50 bg-[#2C2412] px-3 py-2 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
            />
            <input
              ref={coverFileRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => coverFileRef.current?.click()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D49651]/40 bg-[#393313] px-3 py-2 text-xs font-medium text-[#F2CB91] hover:bg-[#57460D]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Enviar capa</span>
            </button>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftAudioSrc('');
                setDraftCoverSrc('');
                setDraftTitle('');
                setDraftArtist('');
              }}
              className="min-h-[38px] rounded-lg px-3 py-1.5 text-xs text-[#FCF8EF]/70 hover:bg-[#393313]"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={handleSaveConfig}
              className="min-h-[38px] rounded-lg bg-[#D49651] px-5 py-1.5 text-xs font-semibold text-[#201B0D] hover:bg-[#F2CB91]"
            >
              Salvar música
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

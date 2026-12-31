import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Video, X } from 'lucide-react';
import { MediaItem, MediaKind } from '../types/memory';
import { generateId, isSafeMediaUrl } from '../utils/logic';
import { uploadStorageFile } from '../lib/supabaseStorage';

interface MediaInputProps {
  onAdd: (item: MediaItem) => void;
  adminToken?: string | null;
  theme?: 'forest' | 'frost' | 'parchment';
  allowVideo?: boolean;
  label?: string;
}

export function MediaInput({
  onAdd,
  adminToken = null,
  theme = 'forest',
  allowVideo = true,
  label = 'Adicionar fotografia ou vídeo',
}: MediaInputProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlValue, setUrlValue] = useState('');
  const [kind, setKind] = useState<MediaKind>('image');
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isLight = theme === 'parchment';
  const surfaceClass = isLight
    ? 'border-[#9C7A3C]/35 bg-[#FCF8EF] text-[#2B2118]'
    : theme === 'frost'
      ? 'border-[#8BA8AD]/30 bg-[#1B2426]/80 text-[#DCE7E8]'
      : 'border-[#D49651]/30 bg-[#201B0D]/80 text-[#FCF8EF]';

  const buttonClass = isLight
    ? 'border-[#9C7A3C]/40 bg-[#EBE0CA]/70 text-[#2B2118] hover:bg-[#EBE0CA]'
    : theme === 'frost'
      ? 'border-[#8BA8AD]/35 bg-[#253336] text-[#DCE7E8] hover:bg-[#2F4247]'
      : 'border-[#D49651]/35 bg-[#393313]/80 text-[#F2CB91] hover:bg-[#57460D]';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!adminToken) {
      setError('Apenas o administrador autenticado pode enviar arquivos.');
      e.target.value = '';
      return;
    }

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isImage && !(allowVideo && isVideo)) {
      setError(
        allowVideo
          ? 'Selecione um arquivo de imagem ou vídeo compatível.'
          : 'Selecione um arquivo de imagem compatível.'
      );
      e.target.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('O arquivo é maior que 15 MB. Prefira compactar ou usar um link externo.');
      e.target.value = '';
      return;
    }

    setLoading(true);
    try {
      const uploaded = await uploadStorageFile('memories', 'uploads', file);
      onAdd({
        id: generateId('media'),
        kind: uploaded.kind === 'video' ? 'video' : 'image',
        src: uploaded.publicUrl,
        caption: caption.trim() || undefined,
      });
      setCaption('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar este arquivo. Tente novamente.'
      );
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const handleAddUrl = () => {
    setError('');
    if (!isSafeMediaUrl(urlValue)) {
      setError('Informe uma URL válida começando com https:// ou http://');
      return;
    }
    onAdd({
      id: generateId('media'),
      kind,
      src: urlValue.trim(),
      caption: caption.trim() || undefined,
    });
    setUrlValue('');
    setCaption('');
    setShowUrlForm(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
        <input
          ref={fileRef}
          type="file"
          accept={allowVideo ? 'image/*,video/*' : 'image/*'}
          onChange={handleFileChange}
          className="hidden"
          aria-label={label}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          className={`flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${buttonClass}`}
        >
          <ImagePlus className="h-4 w-4" />
          {loading ? 'Carregando...' : allowVideo ? 'Enviar foto ou vídeo' : 'Enviar fotografia'}
        </button>

        <button
          type="button"
          onClick={() => setShowUrlForm((v) => !v)}
          className={`flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${buttonClass}`}
        >
          <Link2 className="h-4 w-4" />
          {showUrlForm ? 'Fechar link' : 'Inserir por link'}
        </button>
      </div>

      {showUrlForm && (
        <div className={`rounded-xl border p-4 space-y-3 ${surfaceClass}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium">Adicionar mídia por URL</span>
            <button
              type="button"
              onClick={() => setShowUrlForm(false)}
              aria-label="Cancelar URL"
              className="rounded p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {allowVideo && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setKind('image')}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                  kind === 'image'
                    ? 'border-[#D49651] bg-[#D49651]/20'
                    : 'border-current/20 opacity-70 hover:opacity-100'
                }`}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Foto
              </button>
              <button
                type="button"
                onClick={() => setKind('video')}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                  kind === 'video'
                    ? 'border-[#D49651] bg-[#D49651]/20'
                    : 'border-current/20 opacity-70 hover:opacity-100'
                }`}
              >
                <Video className="h-3.5 w-3.5" />
                Vídeo
              </button>
            </div>
          )}

          <input
            type="url"
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-current/25 bg-transparent px-3 py-2 text-sm placeholder:opacity-45 focus:border-[#D49651] focus:outline-none"
          />
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Legenda opcional"
            className="w-full rounded-lg border border-current/25 bg-transparent px-3 py-2 text-sm placeholder:opacity-45 focus:border-[#D49651] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="min-h-[40px] rounded-lg bg-[#D49651] px-4 py-2 text-xs font-semibold text-[#201B0D] transition-opacity hover:opacity-90"
          >
            Adicionar mídia
          </button>
        </div>
      )}

      {error && <p className="text-xs text-[#E57373]">{error}</p>}
    </div>
  );
}

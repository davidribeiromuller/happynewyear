import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { GalleryItem, MediaItem } from '../types/memory';
import { formatPortugueseDate, generateId } from '../utils/logic';
import { MediaInput } from './MediaInput';

interface GalleryViewProps {
  items: GalleryItem[];
  canEdit?: boolean;
  hideChrome?: boolean;
  adminToken?: string | null;
  onChange?: (items: GalleryItem[]) => void;
  onBack: () => void;
}

export function GalleryView({
  items,
  canEdit = false,
  hideChrome = false,
  adminToken = null,
  onChange,
  onBack,
}: GalleryViewProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);

  // Form state for new / edited gallery record
  const [pendingMedia, setPendingMedia] = useState<MediaItem | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [handwrittenNote, setHandwrittenNote] = useState('');
  const [date, setDate] = useState('2026-07-13');
  const [aspect, setAspect] = useState<'portrait' | 'landscape' | 'square'>('portrait');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => (i === null ? null : (i + 1) % items.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, items.length]);

  const openAdd = () => {
    if (!canEdit) return;
    setEditingItem(null);
    setPendingMedia(null);
    setTitle('');
    setCaption('');
    setHandwrittenNote('');
    setDate('2026-07-13');
    setAspect('portrait');
    setFormError('');
    setAdding(true);
  };

  const openEdit = (item: GalleryItem) => {
    if (!canEdit) return;
    setEditingItem(item);
    setPendingMedia({ id: item.id, kind: item.kind, src: item.src });
    setTitle(item.title);
    setCaption(item.caption);
    setHandwrittenNote(item.handwrittenNote);
    setDate(item.date);
    setAspect(item.aspect);
    setFormError('');
    setAdding(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !onChange) return;
    if (!pendingMedia) {
      setFormError('Adicione uma fotografia ou vídeo antes de salvar.');
      return;
    }

    if (editingItem) {
      onChange(
        items.map((item) =>
          item.id === editingItem.id
            ? {
                ...item,
                kind: pendingMedia.kind === 'video' ? 'video' : 'image',
                src: pendingMedia.src,
                title: title.trim() || 'Registro especial',
                caption: caption.trim(),
                handwrittenNote: handwrittenNote.trim(),
                date,
                aspect,
              }
            : item
        )
      );
    } else {
      const next: GalleryItem = {
        id: generateId('gal'),
        kind: pendingMedia.kind === 'video' ? 'video' : 'image',
        src: pendingMedia.src,
        title: title.trim() || 'Registro especial',
        caption: caption.trim(),
        handwrittenNote: handwrittenNote.trim(),
        date,
        aspect,
      };
      onChange([...items, next]);
    }
    setAdding(false);
    setEditingItem(null);
    setPendingMedia(null);
  };

  const handleDelete = (id: string) => {
    if (!canEdit || !onChange) return;
    onChange(items.filter((x) => x.id !== id));
    setLightboxIdx(null);
  };

  const aspectClass = (a: GalleryItem['aspect']) => {
    if (a === 'landscape') return 'aspect-[4/3] sm:col-span-2';
    if (a === 'square') return 'aspect-square';
    return 'aspect-[3/4]';
  };

  const activeLightbox =
    lightboxIdx !== null ? items[lightboxIdx] ?? null : null;

  return (
    <section className="min-h-[calc(100vh-3.5rem)] w-full bg-gradient-to-b from-[#201B0D] via-[#2C2412] to-[#201B0D] pb-28 text-[#FCF8EF] md:pb-20">
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        {!hideChrome && (<div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-[#F2CB91] transition-colors hover:bg-[#393313]/60"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar às memórias</span>
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={openAdd}
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-[#D49651] px-5 py-2.5 text-xs font-semibold text-[#201B0D] transition-colors hover:bg-[#F2CB91]"
            >
              <ImagePlus className="h-4 w-4" />
              <span>Adicionar foto ou vídeo</span>
            </button>
          )}
        </div>)}

        <div className="mt-8 border-b border-[#D49651]/20 pb-8">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#D49651]">
            Acervo visual · {items.length}{' '}
            {items.length === 1 ? 'registro' : 'registros'}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium sm:text-5xl">
            HIGHLIGHTS —{' '}
            <span className="italic text-[#F2CB91]">My favorite memories</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FCF8EF]/80 sm:text-base">
            Molduras inspiradas em fotografias impressas, com diferentes
            proporções, legendas e pequenas notas manuscritas.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="mt-14 flex flex-col items-center rounded-2xl border border-dashed border-[#825D0D]/55 bg-[#393313]/25 px-6 py-20 text-center">
            <ImagePlus className="h-10 w-10 text-[#D49651]/75" />
            <h2 className="mt-5 font-serif text-2xl font-medium text-[#FCF8EF]">
              Sua galeria ainda está vazia
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#FCF8EF]/70">
              {canEdit
                ? 'Nenhuma imagem genérica foi colocada no lugar das suas memórias reais. Adicione fotografias ou vídeos para montar este mural.'
                : 'As fotografias e vídeos deste mural aparecerão aqui assim que forem publicados.'}
            </p>
            {canEdit && (
              <button
                type="button"
                onClick={openAdd}
                className="mt-6 flex min-h-[46px] items-center gap-2 rounded-full bg-[#D49651] px-6 py-2.5 text-xs font-semibold text-[#201B0D] hover:bg-[#F2CB91]"
              >
                <ImagePlus className="h-4 w-4" />
                <span>Adicionar primeira lembrança visual</span>
              </button>
            )}
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => (
              <figure
                key={item.id}
                className={`group flex flex-col justify-between rounded-sm bg-[#F8F2E6] p-3.5 pb-6 text-[#2B2118] shadow-[0_18px_45px_-16px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-1 ${
                  item.aspect === 'landscape' ? 'sm:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  aria-label={`Ampliar "${item.title}"`}
                  className={`relative w-full overflow-hidden bg-[#201B0D] ${
                    item.aspect === 'landscape'
                      ? 'aspect-[16/10]'
                      : item.aspect === 'square'
                        ? 'aspect-square'
                        : 'aspect-[3/4]'
                  }`}
                >
                  {item.kind === 'video' ? (
                    <video
                      src={item.src}
                      className="h-full w-full object-cover"
                      muted
                      playsInline
                    />
                  ) : (
                    <img
                      src={item.src}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                </button>

                <figcaption className="mt-4 flex flex-1 flex-col justify-between px-1">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7D6336]">
                          {formatPortugueseDate(item.date)}
                        </p>
                        <h2 className="mt-1 font-serif text-xl font-medium text-[#2B2118]">
                          {item.title}
                        </h2>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`Editar "${item.title}"`}
                            className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md text-[#5C4B3B] hover:bg-[#EBE0CA]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            aria-label={`Remover "${item.title}"`}
                            className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md text-[#6B2737] hover:bg-[#EBE0CA]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {item.caption && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4A3B2D]">
                        {item.caption}
                      </p>
                    )}
                  </div>

                  {item.handwrittenNote && (
                    <p className="mt-3 border-t border-[#9C7A3C]/20 pt-2.5 font-serif text-base italic text-[#6B5439]">
                      &ldquo;{item.handwrittenNote}&rdquo;
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {adding && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setAdding(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#D49651]/35 bg-[#241E0E] p-6 text-[#FCF8EF] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D49651]/20 pb-4">
              <h2 className="font-serif text-2xl font-medium text-[#F2CB91]">
                {editingItem ? 'Editar registro' : 'Adicionar à galeria'}
              </h2>
              <button
                type="button"
                onClick={() => setAdding(false)}
                aria-label="Fechar"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-[#393313]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <span className="mb-2 block text-xs font-medium text-[#F2CB91]">
                  {pendingMedia ? 'Substituir mídia' : 'Selecionar foto ou vídeo'}
                </span>
                <MediaInput
                  theme="forest"
                  adminToken={adminToken}
                  onAdd={(m) => {
                    setPendingMedia(m);
                    setFormError('');
                  }}
                />
                {pendingMedia && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-[#D49651]/35 bg-black/30">
                    {pendingMedia.kind === 'video' ? (
                      <video
                        src={pendingMedia.src}
                        controls
                        className="max-h-56 w-full object-contain"
                      />
                    ) : (
                      <img
                        src={pendingMedia.src}
                        alt="Pré-visualização"
                        className="max-h-56 w-full object-cover"
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#F2CB91]">
                    Título
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Nome da memória"
                    className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#F2CB91]">
                    Data
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#F2CB91]">
                  Proporção da moldura
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['portrait', 'landscape', 'square'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAspect(a)}
                      className={`min-h-[38px] rounded-lg border text-xs font-medium transition-colors ${
                        aspect === a
                          ? 'border-[#D49651] bg-[#57460D] text-[#FCF8EF]'
                          : 'border-[#825D0D]/35 bg-[#393313]/40 text-[#FCF8EF]/70'
                      }`}
                    >
                      {a === 'portrait'
                        ? 'Retrato'
                        : a === 'landscape'
                          ? 'Paisagem'
                          : 'Quadrada'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#F2CB91]">
                  Legenda personalizada
                </label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Contexto breve da foto ou vídeo"
                  className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#F2CB91]">
                  Nota manuscrita (opcional)
                </label>
                <input
                  type="text"
                  value={handwrittenNote}
                  onChange={(e) => setHandwrittenNote(e.target.value)}
                  placeholder="Uma frase carinhosa no rodapé da moldura"
                  className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2 font-serif text-base italic text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
                />
              </div>

              {formError && (
                <p className="text-xs text-[#F28B82]">{formError}</p>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="min-h-[42px] rounded-lg px-4 py-2 text-xs text-[#FCF8EF]/75 hover:bg-[#393313]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-lg bg-[#D49651] px-6 py-2 text-xs font-semibold text-[#201B0D] hover:bg-[#F2CB91]"
                >
                  Salvar na galeria
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {activeLightbox && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Fechar visualização"
            className="fixed right-4 top-4 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + items.length) % items.length);
                }}
                aria-label="Imagem anterior"
                className="fixed left-3 top-1/2 z-10 flex min-h-[48px] min-w-[48px] -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % items.length);
                }}
                aria-label="Próxima imagem"
                className="fixed right-3 top-1/2 z-10 flex min-h-[48px] min-w-[48px] -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {activeLightbox.kind === 'video' ? (
              <video
                src={activeLightbox.src}
                controls
                className="max-h-[70vh] w-full rounded-lg bg-black object-contain"
              />
            ) : (
              <img
                src={activeLightbox.src}
                alt={activeLightbox.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain"
              />
            )}
            <div className="max-w-xl text-center text-[#FCF8EF]">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F2CB91]">
                {formatPortugueseDate(activeLightbox.date)} · {lightboxIdx + 1} /{' '}
                {items.length}
              </p>
              <h2 className="mt-1 font-serif text-2xl">{activeLightbox.title}</h2>
              {activeLightbox.caption && (
                <p className="mt-1 text-sm text-[#FCF8EF]/80">
                  {activeLightbox.caption}
                </p>
              )}
              {activeLightbox.handwrittenNote && (
                <p className="mt-2 font-serif text-lg italic text-[#F2CB91]">
                  &ldquo;{activeLightbox.handwrittenNote}&rdquo;
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  Music2,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import { ASSET_BACKGROUNDS, TIMELINE_END_DATE, TIMELINE_START_DATE } from '../../data/defaults';
import type {
  ContentAttachment,
  GiftData,
  GalleryItem,
  MediaItem,
  ProjectRetrospective,
  TimelineEntry,
} from '../../types/memory';
import { computeWrappedStats } from '../../utils/logic';
import { AmbientMusic, extractYouTubeId, type AmbientMusicHandle } from './AmbientMusic';

type Theme = 'paper' | 'memories' | 'gold' | 'final';

interface SlideDef {
  id: string;
  chapterId: string;
  chapterIndex: number;
  chapterLabel: string;
  theme: Theme;
}

const CHAPTER_DEFINITIONS = [
  { id: 'opening', label: 'A carta' },
  { id: 'memories', label: 'Lembranças' },
  { id: 'wrapped', label: 'Retrospectiva de 2026' },
  { id: 'gifts', label: 'Presentes de 2027' },
  { id: 'final', label: 'A carta final' },
] as const;

const DEFAULT_CHAPTER_ORDER = CHAPTER_DEFINITIONS.map((chapter) => chapter.id);

const CONTENT_SLIDES: Array<Omit<SlideDef, 'chapterIndex' | 'chapterLabel'>> = [
  { id: 'opening-letter', chapterId: 'opening', theme: 'paper' },
  { id: 'memories-intro', chapterId: 'memories', theme: 'memories' },
  { id: 'timeline', chapterId: 'memories', theme: 'memories' },
  { id: 'frozen', chapterId: 'memories', theme: 'memories' },
  { id: 'thomas', chapterId: 'memories', theme: 'memories' },
  { id: 'gallery', chapterId: 'memories', theme: 'memories' },
  { id: 'wrapped', chapterId: 'wrapped', theme: 'gold' },
  { id: 'gifts', chapterId: 'gifts', theme: 'gold' },
  { id: 'final-letter', chapterId: 'final', theme: 'final' },
];

const ENVELOPE_SLIDE: SlideDef = {
  id: 'envelope',
  chapterId: 'envelope',
  chapterIndex: -1,
  chapterLabel: 'Uma carta para você',
  theme: 'paper',
};

type ChapterDefinition = (typeof CHAPTER_DEFINITIONS)[number];

function orderedChapterDefinitions(order: string[]): ChapterDefinition[] {
  const allowed = new Set<string>(CHAPTER_DEFINITIONS.map((chapter) => chapter.id));
  const requested = order.filter((id, index) => allowed.has(id) && order.indexOf(id) === index);
  const ranks = new Map(requested.map((id, index) => [id, index]));
  return [...CHAPTER_DEFINITIONS].sort(
    (a, b) => (ranks.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (ranks.get(b.id) ?? Number.MAX_SAFE_INTEGER)
  );
}

function buildSlides(order: string[], data: GiftData): SlideDef[] {
  const sortedChapters = orderedChapterDefinitions(order);
  const availableSlides = CONTENT_SLIDES.filter((slide) => {
    if (slide.id === 'frozen') return data.frozen.published !== false;
    if (slide.id === 'thomas') return data.thomas.published !== false;
    return true;
  });
  const slides: SlideDef[] = [ENVELOPE_SLIDE];
  sortedChapters.forEach((chapter, chapterIndex) => {
    availableSlides.filter((slide) => slide.chapterId === chapter.id).forEach((slide) => {
      slides.push({
        ...slide,
        chapterIndex,
        chapterLabel: `Capítulo ${chapterIndex + 1} · ${chapter.label}`,
      });
    });
  });
  return slides;
}

function chapterEyebrow(data: GiftData, chapterId: ChapterDefinition['id'], label: string): string {
  const fallbackOrder = DEFAULT_CHAPTER_ORDER;
  const order = data.presentation?.chapterOrder?.length ? data.presentation.chapterOrder : fallbackOrder;
  const index = orderedChapterDefinitions(order).findIndex((chapter) => chapter.id === chapterId);
  const fallbackIndex = fallbackOrder.indexOf(chapterId);
  return `Capítulo ${(index >= 0 ? index : fallbackIndex) + 1} · ${label}`;
}

function attachmentsFor(data: GiftData, targetType: string, targetId: string): ContentAttachment[] {
  return (data.attachments ?? [])
    .filter((attachment) => attachment.targetType === targetType && attachment.targetId === targetId)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
}

function attachmentMedia(attachments: ContentAttachment[]): MediaItem[] {
  return attachments.map((attachment) => ({
    ...attachment.file,
    id: attachment.id,
    caption: attachment.caption || attachment.file.caption,
  }));
}

function combineMedia(media: MediaItem[], attachments: ContentAttachment[]): MediaItem[] {
  const result = [...media];
  const known = new Set(result.map((item) => item.fileId || item.src));
  for (const item of attachmentMedia(attachments)) {
    const key = item.fileId || item.src;
    if (!known.has(key)) {
      result.push(item);
      known.add(key);
    }
  }
  return result;
}

function formatDate(date: string): string {
  if (!date) return '';
  const [year, month, day] = date.split('-');
  if (!year || !month || !day) return date;
  const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  return `${Number(day)} de ${months[Number(month) - 1] ?? month} de ${year}`;
}

function Lightbox({ items, index, onClose, onChange }: {
  items: MediaItem[];
  index: number;
  onClose: () => void;
  onChange: (index: number) => void;
}) {
  const item = items[index];
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight' && items.length > 1) onChange((index + 1) % items.length);
      if (event.key === 'ArrowLeft' && items.length > 1) onChange((index - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, onChange, onClose]);
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#100D08]/95 p-4" role="dialog" aria-modal="true" aria-label="Visualizar fotografia" onClick={onClose}>
      <button type="button" onClick={onClose} aria-label="Fechar visualização" className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#FCF8EF] hover:bg-white/20"><X className="h-5 w-5" /></button>
      <div className="max-h-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
        <img src={item.src} alt={item.caption || item.name || 'Memória ampliada'} className="max-h-[82dvh] w-auto max-w-full rounded-sm object-contain shadow-2xl" />
        {(item.caption || item.name) && <p className="mt-4 text-center font-serif text-lg italic text-[#F2CB91]">{item.caption || item.name}</p>}
        {items.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-4">
            <button type="button" onClick={() => onChange((index - 1 + items.length) % items.length)} aria-label="Fotografia anterior" className="rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ArrowLeft className="h-5 w-5" /></button>
            <span className="font-mono text-xs text-[#F2CB91]">{index + 1} / {items.length}</span>
            <button type="button" onClick={() => onChange((index + 1) % items.length)} aria-label="Próxima fotografia" className="rounded-full bg-white/10 p-3 text-white hover:bg-white/20"><ArrowRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
    </div>
  );
}

function MediaGrid({ items, className = '' }: { items: MediaItem[]; className?: string }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const images = items.filter((item) => item.kind === 'image');
  if (items.length === 0) return null;
  return (
    <>
      <div className={`grid gap-4 ${className}`}>
        {items.map((item) => {
          if (item.kind === 'image') {
            const imageIndex = images.findIndex((image) => image.id === item.id);
            return (
              <figure key={item.id} className="overflow-hidden rounded-sm border border-[#D49651]/25 bg-black/15">
                <button type="button" onClick={() => setLightboxIndex(imageIndex)} className="block w-full cursor-zoom-in" aria-label={`Ampliar ${item.caption || item.name || 'fotografia'}`}>
                  <img src={item.src} alt={item.caption || item.name || 'Fotografia da memória'} referrerPolicy="no-referrer" className="max-h-96 w-full object-cover transition-transform duration-500 hover:scale-[1.02]" />
                </button>
                {(item.caption || item.name) && <figcaption className="px-3 py-2 font-serif text-sm italic text-[#F2CB91]/85">{item.caption || item.name}</figcaption>}
              </figure>
            );
          }
          if (item.kind === 'video') {
            return (
              <figure key={item.id} className="overflow-hidden rounded-sm border border-[#D49651]/25 bg-black/30">
                <video src={item.src} controls playsInline className="max-h-96 w-full bg-black object-contain" />
                <a href={item.src} target="_blank" rel="noreferrer" download className="flex items-center gap-1.5 px-3 py-2 text-[11px] text-[#F2CB91] hover:text-[#FCF8EF]"><Download className="h-3.5 w-3.5" />Abrir ou baixar vídeo</a>
                {(item.caption || item.name) && <figcaption className="px-3 py-2 font-serif text-sm italic text-[#F2CB91]/85">{item.caption || item.name}</figcaption>}
              </figure>
            );
          }
          if (item.kind === 'audio') {
            return (
              <div key={item.id} className="rounded-xl border border-[#D49651]/25 bg-[#201B0D]/70 p-4 text-[#FCF8EF]">
                <p className="mb-2 flex items-center gap-2 font-serif text-lg italic text-[#F2CB91]"><Music2 className="h-4 w-4" />{item.name || 'Áudio da memória'}</p>
                <audio src={item.src} controls preload="none" className="w-full" />
                <a href={item.src} target="_blank" rel="noreferrer" download className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-[#F2CB91] hover:text-[#FCF8EF]"><Download className="h-3.5 w-3.5" />Abrir ou baixar áudio</a>
                {item.caption && <p className="mt-2 text-xs italic text-[#F2CB91]/75">{item.caption}</p>}
              </div>
            );
          }
          return (
            <a key={item.id} href={item.src} target="_blank" rel="noreferrer" download className="flex min-h-[76px] items-center gap-3 rounded-xl border border-[#D49651]/25 bg-[#201B0D]/65 p-4 text-[#FCF8EF] transition-colors hover:border-[#F2CB91]/60 hover:bg-[#393313]/70">
              <FileText className="h-6 w-6 shrink-0 text-[#D49651]" />
              <span className="min-w-0 flex-1"><span className="block truncate font-serif text-lg">{item.name || 'Abrir arquivo anexo'}</span><span className="mt-1 block text-[11px] text-[#F2CB91]/70">Abrir ou baixar arquivo</span></span>
              <Download className="h-4 w-4 shrink-0 text-[#F2CB91]" />
            </a>
          );
        })}
      </div>
      {lightboxIndex !== null && <Lightbox items={images} index={lightboxIndex} onClose={() => setLightboxIndex(null)} onChange={setLightboxIndex} />}
    </>
  );
}

function AttachmentList({
  data,
  targetType,
  targetId,
  additionalTargets = [],
  title = 'Arquivos desta página',
}: {
  data: GiftData;
  targetType: string;
  targetId: string;
  additionalTargets?: Array<{ targetType: string; targetId: string }>;
  title?: string;
}) {
  const attachments = [
    ...attachmentsFor(data, targetType, targetId),
    ...additionalTargets.flatMap((target) => attachmentsFor(data, target.targetType, target.targetId)),
  ];
  const items = combineMedia([], attachments);
  if (items.length === 0) return null;
  return (
    <section className="mt-8 border-t border-current/15 pt-5">
      <h3 className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">{title}</h3>
      <MediaGrid items={items} className="grid-cols-1 sm:grid-cols-2" />
    </section>
  );
}

function ChapterHeader({ eyebrow, title, description, light = false }: { eyebrow: string; title: string; description?: string; light?: boolean }) {
  return (
    <header className={`mx-auto max-w-3xl text-center ${light ? 'text-[#2B2118]' : 'text-[#FCF8EF]'}`}>
      <p className={`font-mono text-[10px] uppercase tracking-[0.28em] ${light ? 'text-[#7D6336]' : 'text-[#F2CB91]'}`}>{eyebrow}</p>
      <h1 className="mt-4 font-serif text-4xl font-medium leading-tight sm:text-6xl">{title}</h1>
      {description && <p className={`mx-auto mt-4 max-w-2xl font-serif text-lg italic leading-relaxed ${light ? 'text-[#5C4B3B]' : 'text-[#FCF8EF]/80'}`}>{description}</p>}
      <span aria-hidden="true" className={`mx-auto mt-6 block h-px w-20 ${light ? 'bg-[#9C7A3C]/50' : 'bg-[#D49651]/60'}`} />
    </header>
  );
}

function OpeningLetterChapter({ data }: { data: GiftData }) {
  const { opening } = data;
  return (
    <main className="presentation-paper relative min-h-[100dvh] overflow-hidden px-4 pb-32 pt-20 text-[#2B2118] sm:px-6">
      <img src={ASSET_BACKGROUNDS.vintagePaper} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(252,248,239,0.4)_0%,rgba(43,33,24,0.2)_100%)]" />
      <div className="relative z-10 mx-auto max-w-3xl">
        <ChapterHeader eyebrow={chapterEyebrow(data, 'opening', 'A carta inicial')} title={opening.letterTitle || 'Happy New Year, My Love!'} light />
        <article className="vintage-grain letter-lines mt-10 border border-[#9C7A3C]/40 bg-[#F9F3E7]/95 px-6 py-10 shadow-[0_28px_65px_-22px_rgba(43,33,24,0.4)] sm:px-12 sm:py-14">
          <p className="whitespace-pre-wrap font-serif text-xl leading-relaxed text-[#3B2E22] sm:text-2xl">{opening.letterBody}</p>
          {opening.letterSignature && <p className="mt-8 text-right font-serif text-2xl italic text-[#6B2737]">{opening.letterSignature}</p>}
          <AttachmentList data={data} targetType="opening_letter" targetId="opening" additionalTargets={[{ targetType: 'chapter', targetId: 'opening' }]} title="Registros desta carta" />
        </article>
      </div>
    </main>
  );
}

function MemoriesCover({ data }: { data: GiftData }) {
  return (
    <main className="presentation-memories relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-6 pb-32 text-center text-[#FCF8EF]">
      <img src={ASSET_BACKGROUNDS.ancientTree} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#201B0D]/80 via-[#393313]/60 to-[#201B0D]/95" />
      <div className="relative z-10 max-w-2xl animate-gentle-reveal">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#F2CB91]">{chapterEyebrow(data, 'memories', 'Lembranças')}</p>
        <h1 className="mt-5 font-serif text-5xl font-medium leading-tight sm:text-7xl">Lembranças</h1>
        <span aria-hidden="true" className="mx-auto mt-6 block h-px w-24 bg-[#D49651]/70" />
        <p className="mt-6 font-serif text-lg italic leading-relaxed text-[#FCF8EF]/85 sm:text-2xl">Tudo o que vivemos de 13 de julho a 31 de dezembro de 2026, guardado página por página.</p>
        <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.24em] text-[#F2CB91]/80">Avance para começar</p>
        <div className="mx-auto mt-8 max-w-2xl text-left"><AttachmentList data={data} targetType="memories" targetId="memories" additionalTargets={[{ targetType: 'chapter', targetId: 'memories' }]} title="Registros de lembranças" /></div>
      </div>
    </main>
  );
}

function TimelineChapter({ data }: { data: GiftData }) {
  const entries = [...data.timeline].sort((a, b) => a.date.localeCompare(b.date) || (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
  return (
    <main className="presentation-memories relative min-h-[100dvh] overflow-hidden px-4 pb-32 pt-20 text-[#FCF8EF] sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(210,145,81,0.16),transparent_55%),linear-gradient(180deg,#201B0D,#393313_55%,#201B0D)]" />
      <div className="relative z-10">
        <ChapterHeader eyebrow={chapterEyebrow(data, 'memories', 'Lembranças')} title="Nossa linha do tempo" description={`${formatDate(TIMELINE_START_DATE)} — ${formatDate(TIMELINE_END_DATE)}`} />
        {entries.length === 0 ? (
          <p className="mx-auto mt-16 max-w-md text-center font-serif text-xl italic text-[#FCF8EF]/65">Nenhuma lembrança publicada ainda. Os acontecimentos adicionados pelo administrador aparecerão aqui.</p>
        ) : (
          <div className="relative mx-auto mt-14 max-w-3xl">
            <span aria-hidden="true" className="absolute bottom-0 left-[19px] top-0 w-px bg-[#D49651]/35 sm:left-[23px]" />
            {entries.map((entry) => (
              <article key={entry.id} className="relative mb-12 pl-14 sm:pl-20">
                <time dateTime={entry.date} className="absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-full border border-[#D49651]/60 bg-[#201B0D] font-mono text-[10px] text-[#F2CB91] sm:h-12 sm:w-12">{entry.date.slice(8, 10)}</time>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D49651]">{formatDate(entry.date)} · {entry.category}</p>
                <h2 className="mt-2 font-serif text-3xl font-medium text-[#FCF8EF] sm:text-4xl">{entry.title}</h2>
                {entry.location && <p className="mt-1 text-xs italic text-[#F2CB91]/65">{entry.location}</p>}
                {entry.description && <p className="mt-4 whitespace-pre-wrap font-serif text-lg leading-relaxed text-[#FCF8EF]/85">{entry.description}</p>}
                <MediaGrid items={combineMedia(entry.media, attachmentsFor(data, 'timeline', entry.id))} className="mt-6 grid-cols-1" />
                {entry.caption && <p className="mt-4 border-t border-[#D49651]/20 pt-3 font-serif text-sm italic text-[#F2CB91]/80">{entry.caption}</p>}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function ProjectChapter({ data, project, projectKey }: { data: GiftData; project: ProjectRetrospective; projectKey: 'frozen' | 'thomas' }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const phases = project.phases;
  const activePhase = phases[Math.min(activeIndex, Math.max(0, phases.length - 1))];
  return (
    <main className={`presentation-project relative min-h-[100dvh] overflow-hidden px-4 pb-32 pt-20 sm:px-6 ${projectKey === 'frozen' ? 'text-[#DCE7E8]' : 'text-[#FCF8EF]'}`}>
      <img src={projectKey === 'frozen' ? ASSET_BACKGROUNDS.frozenBg : ASSET_BACKGROUNDS.thomasBg} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#201B0D]/85 via-[#201B0D]/75 to-[#201B0D]/95" />
      <div className="relative z-10 mx-auto max-w-4xl">
        <ChapterHeader eyebrow={chapterEyebrow(data, 'memories', 'Retrospectiva')} title={project.title} description={project.subtitle} />
        {project.specialMessage && <p className="mx-auto mt-8 max-w-3xl whitespace-pre-wrap text-center font-serif text-xl italic leading-relaxed text-[#F2CB91]/90">{project.specialMessage}</p>}
        {activePhase ? (
          <section className="mt-12 border-t border-white/15 pt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D49651]">{activePhase.label}</p><h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">{activePhase.title}</h2></div>
              <span className="font-mono text-xs text-[#F2CB91]/65">{activeIndex + 1} / {phases.length}</span>
            </div>
            {activePhase.content && <p className="mt-6 max-w-3xl whitespace-pre-wrap font-serif text-lg leading-relaxed opacity-90">{activePhase.content}</p>}
            <MediaGrid items={combineMedia(activePhase.media, attachmentsFor(data, 'project_stage', activePhase.id))} className="mt-7 grid-cols-1 sm:grid-cols-2" />
            {!activePhase.content && activePhase.media.length === 0 && attachmentsFor(data, 'project_stage', activePhase.id).length === 0 && <p className="mt-6 font-serif text-lg italic opacity-60">Nenhum registro adicionado ainda para esta etapa.</p>}
            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
              <button type="button" disabled={activeIndex === 0} onClick={() => setActiveIndex((index) => Math.max(0, index - 1))} className="flex min-h-[42px] items-center gap-2 rounded-full px-3 text-xs opacity-80 hover:bg-white/10 disabled:opacity-25"><ArrowLeft className="h-4 w-4" />Etapa anterior</button>
              <button type="button" disabled={activeIndex >= phases.length - 1} onClick={() => setActiveIndex((index) => Math.min(phases.length - 1, index + 1))} className="flex min-h-[42px] items-center gap-2 rounded-full px-3 text-xs opacity-80 hover:bg-white/10 disabled:opacity-25">Próxima etapa<ArrowRight className="h-4 w-4" /></button>
            </div>
          </section>
        ) : <p className="mt-12 text-center font-serif text-xl italic opacity-65">Nenhuma etapa publicada ainda.</p>}
        <AttachmentList data={data} targetType="project" targetId={projectKey === 'thomas' ? 'thomas-birthday' : 'frozen'} title="Registros do projeto" />
      </div>
    </main>
  );
}

function galleryMedia(item: GalleryItem): MediaItem {
  return { id: item.id, kind: item.kind, src: item.src, name: item.title, caption: item.caption || item.handwrittenNote };
}

function GalleryChapter({ data }: { data: GiftData }) {
  return (
    <main className="presentation-memories relative min-h-[100dvh] overflow-hidden px-4 pb-32 pt-20 text-[#FCF8EF] sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#201B0D,#393313_60%,#201B0D)]" />
      <div className="relative z-10 mx-auto max-w-5xl">
        <ChapterHeader eyebrow={chapterEyebrow(data, 'memories', 'Galeria')} title="Registros que ficam" description="Fotografias e vídeos guardados como parte desta história." />
        {data.gallery.length === 0 ? (
          <p className="mx-auto mt-16 max-w-md text-center font-serif text-xl italic text-[#FCF8EF]/65">A galeria está esperando pelo seu primeiro registro.</p>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {data.gallery.map((item) => {
              const items = combineMedia([galleryMedia(item)], attachmentsFor(data, 'gallery', item.id));
              return (
                <article key={item.id} className="min-w-0 rounded-sm border border-[#D49651]/20 bg-black/10 p-3">
                  <MediaGrid items={items} className="grid-cols-1" />
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

function WrappedChapter({ data }: { data: GiftData }) {
  const stats = computeWrappedStats(data);
  const notes = [
    ['Momentos favoritos', data.wrapped.favoriteMomentsNote],
    ['Datas importantes', data.wrapped.importantDatesNote],
    ['Músicas especiais', data.wrapped.specialSongsNote],
    ['Experiências marcantes', data.wrapped.definingExperiencesNote],
  ] as const;
  const filled = notes.filter(([, note]) => note.trim());
  const statItems = [
    { label: 'Lembranças', value: stats.memoriesCount },
    { label: 'Mídias guardadas', value: stats.mediaCount },
    { label: 'Fotos', value: stats.photosCount },
    { label: 'Vídeos', value: stats.videosCount },
    { label: 'Meses com registros', value: stats.monthsCoveredCount },
    { label: 'Projetos documentados', value: `${stats.projectsDocumentedCount} / 2` },
  ];
  return (
    <main className="presentation-gold relative min-h-[100dvh] overflow-hidden px-4 pb-32 pt-20 text-[#FCF8EF] sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(210,145,81,0.25),transparent_55%),linear-gradient(180deg,#393313,#201B0D)]" />
      <div className="relative z-10 mx-auto max-w-3xl">
        <ChapterHeader eyebrow={chapterEyebrow(data, 'wrapped', 'Retrospectiva de 2026')} title="Retrospectiva de 2026" description="Os momentos e registros que marcaram este ano, reunidos em uma história." />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {statItems.map((item) => (
            <div key={item.label} className="rounded-xl border border-[#D49651]/30 bg-[#393313]/45 p-4">
              <p className="font-serif text-3xl font-semibold tabular-nums text-[#F2CB91]">{item.value}</p>
              <p className="mt-1 text-xs text-[#FCF8EF]/75">{item.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F2CB91]/70">
          Frozen {stats.frozenPhasesFilled}/{data.frozen.phases.length} etapas · Thomas {stats.thomasPhasesFilled}/{data.thomas.phases.length} etapas
        </p>
        {filled.length > 0 && <div className="mt-12 space-y-8">{filled.map(([label, note]) => <section key={label} className="border-l border-[#D49651]/50 pl-5"><h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F2CB91]">{label}</h2><p className="mt-3 whitespace-pre-wrap font-serif text-xl italic leading-relaxed text-[#FCF8EF]/90">{note}</p></section>)}</div>}
        <section className="mt-12 rounded-2xl border border-[#D49651]/35 bg-[#201B0D]/55 p-6 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D49651]">Uma palavra para 2026</p>
          <p className="mt-3 font-serif text-3xl italic text-[#F2CB91]">{data.wrapped.yearClosingWord.trim() || '2026 em uma palavra'}</p>
        </section>
        <AttachmentList data={data} targetType="wrapped" targetId="wrapped" additionalTargets={[{ targetType: 'chapter', targetId: 'wrapped' }]} />
      </div>
    </main>
  );
}

function GiftsChapter({ data }: { data: GiftData }) {
  const [revealed, setRevealed] = useState<string[]>([]);
  const toggle = (id: string) => setRevealed((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  return (
    <main className="presentation-gold relative min-h-[100dvh] overflow-hidden px-4 pb-32 pt-20 text-[#FCF8EF] sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_bottom,rgba(210,145,81,0.22),transparent_55%),linear-gradient(180deg,#201B0D,#393313)]" />
      <div className="relative z-10 mx-auto max-w-3xl">
        <ChapterHeader eyebrow={chapterEyebrow(data, 'gifts', 'Presentes de 2027')} title="Presentes e expectativas para 2027" description="Promessas, desejos e mensagens para o novo ano." />
        {data.gifts.length === 0 ? <p className="mx-auto mt-16 max-w-md text-center font-serif text-xl italic text-[#FCF8EF]/65">Nenhuma mensagem de 2027 publicada ainda.</p> : <div className="mt-12 space-y-5">
          {data.gifts.map((gift) => {
            const isOpen = revealed.includes(gift.id);
            return (
              <article key={gift.id} className="border-b border-[#D49651]/25 pb-6">
                <div className="flex items-start gap-4"><span className="font-serif text-5xl leading-none text-[#D49651]/80">{gift.digit}</span><div><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#F2CB91]">{gift.type} · {gift.label}</p><h2 className="mt-2 font-serif text-2xl font-medium sm:text-3xl">{gift.title}</h2></div></div>
                {isOpen ? <p className="mt-5 whitespace-pre-wrap font-serif text-xl italic leading-relaxed text-[#FCF8EF]/90">{gift.message || 'Esta mensagem ainda está sendo escrita.'}</p> : <button type="button" onClick={() => toggle(gift.id)} className="mt-4 min-h-[42px] rounded-full border border-[#D49651]/40 px-4 py-2 text-xs text-[#F2CB91] hover:bg-[#D49651]/15">Abrir mensagem</button>}
                <AttachmentList data={data} targetType="gift" targetId={gift.id} title="Anexos deste presente" />
              </article>
            );
          })}
        </div>}
        <AttachmentList data={data} targetType="chapter" targetId="gifts" />
      </div>
    </main>
  );
}

function FinalLetterChapter({ data }: { data: GiftData }) {
  const { finalLetter } = data;
  return (
    <main className="presentation-final relative min-h-[100dvh] overflow-hidden px-4 pb-32 pt-20 text-[#2B2118] sm:px-6">
      <img src={ASSET_BACKGROUNDS.vintagePaper} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(252,248,239,0.45)_0%,rgba(43,33,24,0.22)_100%)]" />
      <div className="relative z-10 mx-auto max-w-3xl">
        <ChapterHeader eyebrow={chapterEyebrow(data, 'final', 'A carta final')} title={finalLetter.title || 'Happy New Year, My Love!'} description={finalLetter.date} light />
        <article className="vintage-grain mt-10 border border-[#9C7A3C]/40 bg-[#F9F3E7]/95 px-6 py-10 shadow-[0_28px_65px_-22px_rgba(43,33,24,0.4)] sm:px-12 sm:py-14">
          {finalLetter.photoSrc && <figure className="mb-8"><img src={finalLetter.photoSrc} alt={finalLetter.photoCaption || 'Fotografia especial'} className="max-h-96 w-full rounded-sm object-cover" />{finalLetter.photoCaption && <figcaption className="mt-2 text-center font-serif text-sm italic text-[#5C4B3B]">{finalLetter.photoCaption}</figcaption>}</figure>}
          <p className="whitespace-pre-wrap font-serif text-xl leading-relaxed text-[#3B2E22] sm:text-2xl">{finalLetter.body}</p>
          {finalLetter.signature && <p className="mt-8 text-right font-serif text-2xl italic text-[#6B2737]">{finalLetter.signature}</p>}
          <div className="mt-8 flex items-center gap-2 border-t border-[#9C7A3C]/25 pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#7D6336]"><Music2 className="h-4 w-4" />A trilha da carta final está nos controles de música</div>
          <AttachmentList data={data} targetType="final_letter" targetId="final" additionalTargets={[{ targetType: 'chapter', targetId: 'final' }]} title="Registros da carta final" />
        </article>
      </div>
    </main>
  );
}

function EnvelopeScene({ data, open, onOpen }: { data: GiftData; open: boolean; onOpen: () => void }) {
  return (
    <main className="presentation-paper relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 pb-28 pt-20 text-center text-[#2B2118]">
      <img src={ASSET_BACKGROUNDS.vintagePaper} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(252,248,239,0.35)_0%,rgba(43,33,24,0.28)_100%)]" />
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-[#7D6336] sm:text-xs">Uma carta guardada para você</p>
        <h1 className="mt-3 font-serif text-4xl font-medium leading-tight sm:text-6xl">{data.opening.headline || 'Happy New Year'}</h1>
        <p className="mt-2 font-serif text-base italic text-[#5C4B3B] sm:text-xl">{data.opening.subtitle || `${formatDate(TIMELINE_START_DATE)} — ${formatDate(TIMELINE_END_DATE)}`}</p>
        <div className="envelope-scene mt-10 sm:mt-14">
          <button type="button" onClick={onOpen} disabled={open} aria-label="Abrir a carta" className="envelope-button group relative block h-[210px] w-[min(84vw,350px)] disabled:cursor-default sm:h-[250px] sm:w-[400px]">
            <span aria-hidden="true" className={`envelope-letter vintage-grain absolute left-1/2 z-10 flex w-[88%] -translate-x-1/2 flex-col items-center border border-[#9C7A3C]/35 bg-[#F9F3E7] px-6 py-8 shadow-md ${open ? 'envelope-letter-raised' : ''}`}>
              <span className="font-serif text-lg italic text-[#5C4B3B]">Para você,</span><span className="mt-4 h-px w-16 bg-[#9C7A3C]/40" /><span className="mt-4 font-serif text-sm italic text-[#7D6336]">2026 · 2027</span>
            </span>
            <span aria-hidden="true" className="absolute inset-0 rounded-[3px] border border-[#9C7A3C]/50 bg-[#E5D5BC] shadow-[0_24px_55px_-18px_rgba(43,33,24,0.5)]" />
            <span aria-hidden="true" className="envelope-pocket absolute inset-x-0 bottom-0 z-20 h-[62%] border-t border-[#B79A70]/50 bg-[#EFE2CC]" />
            <span aria-hidden="true" className={`envelope-flap absolute inset-x-0 top-0 z-30 h-[58%] origin-top border-b border-[#B79A70]/50 bg-[#F3E8D6] ${open ? 'envelope-flap-open' : ''}`} />
            <span aria-hidden="true" className={`envelope-seal absolute left-1/2 top-[54%] z-40 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#6B2737] font-serif text-sm tracking-wider text-[#F6EFE2] shadow-[0_8px_18px_-4px_rgba(107,39,55,0.6),inset_0_2px_4px_rgba(255,255,255,0.22)] transition-all duration-500 group-hover:scale-105 ${open ? 'pointer-events-none scale-75 opacity-0' : ''}`}>Abrir</span>
          </button>
        </div>
        <p className="mt-10 font-serif text-sm italic text-[#5C4B3B]/90">{open ? 'Abrindo a carta...' : 'Toque no selo para abrir'}</p>
      </div>
    </main>
  );
}

interface PresentationExperienceProps {
  data: GiftData;
  mainYouTubeId: string;
  finalYouTubeId: string;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
}

export function PresentationExperience({ data, mainYouTubeId, finalYouTubeId, reducedMotion, onToggleReducedMotion }: PresentationExperienceProps) {
  const chapterOrder = data.presentation?.chapterOrder ?? DEFAULT_CHAPTER_ORDER;
  const slides = useMemo(
    () => buildSlides(chapterOrder, data),
    [chapterOrder, data.frozen.published, data.thomas.published]
  );
  const orderedChapters = useMemo(() => orderedChapterDefinitions(chapterOrder), [chapterOrder]);
  const firstContentSlideIndex = slides.findIndex((item) => item.id !== 'envelope');
  const [index, setIndex] = useState(0);
  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const musicRef = useRef<AmbientMusicHandle>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const envelopeTimerRef = useRef<number | null>(null);
  const slide = slides[Math.min(index, slides.length - 1)] ?? ENVELOPE_SLIDE;
  const isFinalChapter = slide.id === 'final-letter';
  const finalTrackId = extractYouTubeId(finalYouTubeId);
  const useFinalYouTube = isFinalChapter && Boolean(finalTrackId);
  const activeYouTubeId = useFinalYouTube ? finalTrackId : mainYouTubeId;

  useEffect(() => {
    return () => {
      if (envelopeTimerRef.current !== null) window.clearTimeout(envelopeTimerRef.current);
    };
  }, []);
  useEffect(() => {
    setIndex((current) => Math.min(current, slides.length - 1));
  }, [slides.length]);

  const goTo = useCallback((nextIndex: number) => {
    if (envelopeTimerRef.current !== null) {
      window.clearTimeout(envelopeTimerRef.current);
      envelopeTimerRef.current = null;
    }
    const destination = Math.max(0, Math.min(slides.length - 1, nextIndex));
    setIndex(destination);
    // Navigation must not restart music after the visitor has paused it.
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [slides.length]);

  const openEnvelope = useCallback(() => {
    if (envelopeOpen) return;
    setEnvelopeOpen(true);
    musicRef.current?.start();
    const destination = firstContentSlideIndex >= 0 ? firstContentSlideIndex : 0;
    envelopeTimerRef.current = window.setTimeout(() => goTo(destination), reducedMotion ? 60 : 950);
  }, [envelopeOpen, firstContentSlideIndex, goTo, reducedMotion]);

  const goPrev = useCallback(() => {
    if (index === 1) {
      setEnvelopeOpen(false);
      goTo(0);
      return;
    }
    goTo(index - 1);
  }, [goTo, index]);

  const goNext = useCallback(() => {
    if (index === 0) {
      openEnvelope();
      return;
    }
    goTo(index + 1);
  }, [goTo, index, openEnvelope]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(event.key)) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [role="dialog"], [data-no-swipe]') || target?.isContentEditable) return;
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      if (event.key === 'ArrowRight' || event.key === 'PageDown') goNext();
      else goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  const onTouchStart = (event: React.TouchEvent) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-no-swipe], input, textarea, select, button, video, audio, [role="dialog"], a')) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) goNext();
    else goPrev();
  };

  const renderSlide = () => {
    switch (slide.id) {
      case 'envelope': return <EnvelopeScene data={data} open={envelopeOpen} onOpen={openEnvelope} />;
      case 'opening-letter': return <OpeningLetterChapter data={data} />;
      case 'memories-intro': return <MemoriesCover data={data} />;
      case 'timeline': return <TimelineChapter data={data} />;
      case 'frozen': return <ProjectChapter data={data} project={data.frozen} projectKey="frozen" />;
      case 'thomas': return <ProjectChapter data={data} project={data.thomas} projectKey="thomas" />;
      case 'gallery': return <GalleryChapter data={data} />;
      case 'wrapped': return <WrappedChapter data={data} />;
      case 'gifts': return <GiftsChapter data={data} />;
      case 'final-letter': return <FinalLetterChapter data={data} />;
      default: return null;
    }
  };

  if (data.presentation?.published === false) {
    return <main className="presentation-paper flex min-h-[100dvh] items-center justify-center bg-[#EFE6D5] px-6 text-center text-[#2B2118]"><div><p className="font-mono text-xs uppercase tracking-[0.25em] text-[#7D6336]">Happy New Year 2027</p><h1 className="mt-4 font-serif text-4xl italic">Esta carta ainda está sendo preparada.</h1><p className="mt-4 font-serif text-lg text-[#5C4B3B]">Volte em alguns momentos.</p></div></main>;
  }

  const themeClass = slide.theme === 'paper' ? 'presentation-theme-paper' : slide.theme === 'memories' ? 'presentation-theme-memories' : slide.theme === 'gold' ? 'presentation-theme-gold' : 'presentation-theme-final';

  return (
    <div className={`presentation-stage relative min-h-[100dvh] w-full overflow-hidden ${themeClass}`} data-reduced-motion={reducedMotion ? 'true' : 'false'} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-40 h-[2px] bg-[#D49651]/85 transition-all duration-500" style={{ width: `${((index + 1) / slides.length) * 100}%` }} />
      <div ref={scrollRef} key={slide.id} className="presentation-slide relative z-10 h-[100dvh] w-full overflow-y-auto overflow-x-hidden scroll-smooth">{renderSlide()}</div>
      <div data-no-swipe className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-end justify-center gap-2 sm:justify-between px-4 pb-4 sm:px-7 sm:pb-6">
        <div className="pointer-events-auto hidden max-w-[42%] rounded-full sm:block bg-[#201B0D]/55 px-3 py-1.5 backdrop-blur-sm"><p className="truncate font-serif text-[11px] italic tracking-wide text-[#FCF8EF]/90 sm:text-xs">{slide.chapterLabel}</p></div>
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#F2CB91]/30 bg-[#201B0D]/75 p-1 shadow-lg backdrop-blur-md">
          <button type="button" onClick={goPrev} disabled={index === 0} aria-label="Momento anterior" title="Voltar" className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#FCF8EF]/85 hover:bg-[#393313] hover:text-[#F2CB91] disabled:opacity-30"><ArrowLeft className="h-4 w-4" /></button>
          <div className="flex items-center gap-1.5 px-1" aria-label={slide.chapterIndex >= 0 ? `Capítulo ${slide.chapterIndex + 1} de ${orderedChapters.length}` : 'Abertura da carta'}>
            {orderedChapters.map((chapter) => {
              const chapterPosition = orderedChapters.findIndex((item) => item.id === chapter.id);
              const active = chapter.id === slide.chapterId;
              const passed = slide.chapterIndex >= 0 && chapterPosition < slide.chapterIndex;
              return <button key={chapter.id} type="button" onClick={() => { const target = slides.findIndex((item) => item.chapterId === chapter.id && item.id !== 'envelope'); if (target >= 0) goTo(target); }} title={chapter.label} aria-label={`Ir para ${chapter.label}`} className={`h-1.5 rounded-full transition-all duration-300 ${active ? 'w-5 bg-[#F2CB91]' : passed ? 'w-1.5 bg-[#D49651]/70' : 'w-1.5 bg-[#FCF8EF]/25'}`} />;
            })}
          </div>
          <span className="hidden font-mono text-[10px] tabular-nums text-[#F2CB91]/80 sm:inline">{index + 1}/{slides.length}</span>
          <button type="button" onClick={goNext} disabled={index === slides.length - 1} aria-label="Próximo momento" title="Avançar" className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#D49651]/90 text-[#201B0D] hover:bg-[#F2CB91] disabled:opacity-30"><ArrowRight className="h-4 w-4" /></button>
        </div>
        <div className="pointer-events-auto"><button type="button" onClick={onToggleReducedMotion} aria-label={reducedMotion ? 'Ativar animações suaves' : 'Reduzir animações'} title={reducedMotion ? 'Ativar animações suaves' : 'Reduzir animações'} className={`flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border backdrop-blur-md ${reducedMotion ? 'border-[#F2CB91]/60 bg-[#D49651]/25 text-[#F2CB91]' : 'border-[#F2CB91]/25 bg-[#201B0D]/60 text-[#FCF8EF]/70 hover:text-[#F2CB91]'}`}>{reducedMotion ? <Sparkles className="h-4 w-4" /> : <Wind className="h-4 w-4" />}</button></div>
      </div>
      <AmbientMusic ref={musicRef} videoId={activeYouTubeId} directAudioSrc={useFinalYouTube ? '' : data.music?.audioSrc ?? ''} />
    </div>
  );
}

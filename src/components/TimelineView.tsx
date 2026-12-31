import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Camera,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  MEMORY_CATEGORIES,
  TIMELINE_END_DATE,
  TIMELINE_MONTHS,
  TIMELINE_START_DATE,
} from '../data/defaults';
import { MediaItem, MemoryFormat, TimelineEntry } from '../types/memory';
import {
  calculateTimelineProgress,
  countEntriesByMonth,
  formatPortugueseDate,
  generateId,
  getMonthKey,
  isValidTimelineDate,
  moveTimelineEntry,
  sortTimelineEntries,
} from '../utils/logic';
import { MediaInput } from './MediaInput';

interface TimelineViewProps {
  entries: TimelineEntry[];
  canEdit?: boolean;
  hideChrome?: boolean;
  adminToken?: string | null;
  onChange?: (entries: TimelineEntry[]) => void;
  onBack: () => void;
}

interface EntryDraft {
  id?: string;
  date: string;
  title: string;
  description: string;
  location: string;
  category: string;
  format: MemoryFormat;
  caption: string;
  media: MediaItem[];
}

const FORMAT_OPTIONS: {
  id: MemoryFormat;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'journal', label: 'Diário', hint: 'Página escrita', icon: BookOpen },
  { id: 'photo', label: 'Registro fotográfico', hint: 'Destaque visual', icon: Camera },
  { id: 'letter', label: 'Carta', hint: 'Nota íntima', icon: Mail },
];

export function TimelineView({
  entries,
  canEdit = false,
  hideChrome = false,
  adminToken = null,
  onChange,
  onBack,
}: TimelineViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<EntryDraft | null>(null);
  const [formError, setFormError] = useState('');

  const sortedEntries = useMemo(() => sortTimelineEntries(entries), [entries]);
  const monthCounts = useMemo(() => countEntriesByMonth(sortedEntries), [sortedEntries]);

  const visibleEntries = useMemo(() => {
    if (selectedMonth === 'all') return sortedEntries;
    return sortedEntries.filter((e) => getMonthKey(e.date) === selectedMonth);
  }, [sortedEntries, selectedMonth]);

  const progressPct = calculateTimelineProgress(selectedMonth);

  const openNewEntry = (defaultMonthKey?: string) => {
    if (!canEdit) return;
    const initialDate =
      defaultMonthKey && defaultMonthKey !== 'all'
        ? defaultMonthKey === '2026-07'
          ? '2026-07-13'
          : `${defaultMonthKey}-01`
        : TIMELINE_START_DATE;

    setDraft({
      date: initialDate,
      title: '',
      description: '',
      location: '',
      category: MEMORY_CATEGORIES[0],
      format: 'journal',
      caption: '',
      media: [],
    });
    setFormError('');
    setEditorOpen(true);
  };

  const openEditEntry = (entry: TimelineEntry) => {
    if (!canEdit) return;
    setDraft({
      id: entry.id,
      date: entry.date,
      title: entry.title,
      description: entry.description,
      location: entry.location ?? '',
      category: entry.category,
      format: entry.format,
      caption: entry.caption ?? '',
      media: entry.media,
    });
    setFormError('');
    setEditorOpen(true);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !onChange || !draft) return;

    if (!isValidTimelineDate(draft.date)) {
      setFormError('A data precisa estar entre 13 de julho de 2026 e 31 de dezembro de 2026.');
      return;
    }
    if (!draft.title.trim()) {
      setFormError('Informe um título para este acontecimento.');
      return;
    }

    if (draft.id) {
      const updated = entries.map((item) =>
        item.id === draft.id
          ? {
              ...item,
              date: draft.date,
              title: draft.title.trim(),
              description: draft.description.trim(),
              location: draft.location.trim() || undefined,
              category: draft.category,
              format: draft.format,
              caption: draft.caption.trim() || undefined,
              media: draft.media,
            }
          : item
      );
      onChange(sortTimelineEntries(updated));
    } else {
      const sameDateCount = entries.filter((i) => i.date === draft.date).length;
      const newEntry: TimelineEntry = {
        id: generateId('mem'),
        date: draft.date,
        title: draft.title.trim(),
        description: draft.description.trim(),
        location: draft.location.trim() || undefined,
        category: draft.category,
        format: draft.format,
        caption: draft.caption.trim() || undefined,
        media: draft.media,
        orderIndex: sameDateCount,
      };
      onChange(sortTimelineEntries([...entries, newEntry]));
    }

    setEditorOpen(false);
    setDraft(null);
    setFormError('');
  };

  const handleDelete = (id: string) => {
    if (!canEdit || !onChange) return;
    onChange(entries.filter((e) => e.id !== id));
  };

  const handleMove = (id: string, dir: 'up' | 'down') => {
    if (!canEdit || !onChange) return;
    onChange(moveTimelineEntry(entries, id, dir));
  };

  const sameDateNeighbors = (entry: TimelineEntry) => {
    const group = sortedEntries.filter((e) => e.date === entry.date);
    const localIdx = group.findIndex((e) => e.id === entry.id);
    return {
      canUp: localIdx > 0,
      canDown: localIdx < group.length - 1,
    };
  };

  return (
    <section className="min-h-[calc(100vh-3.5rem)] w-full bg-gradient-to-b from-[#201B0D] via-[#2A2411] to-[#201B0D] pb-28 text-[#FCF8EF] md:pb-20">
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-12">
        {/* Back link & Primary Action */}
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
              onClick={() => openNewEntry(selectedMonth)}
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-[#D49651] px-5 py-2.5 text-xs font-semibold text-[#201B0D] transition-colors hover:bg-[#F2CB91]"
            >
              <Plus className="h-4 w-4" />
              <span>Adicionar acontecimento</span>
            </button>
          )}
        </div>)}

        {/* Header */}
        <div className="mt-8 border-b border-[#D49651]/20 pb-8">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#D49651]">
            13 de julho — 31 de dezembro de 2026
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium text-[#FCF8EF] sm:text-5xl">
            Nossa Linha do Tempo
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FCF8EF]/80 sm:text-base">
            Cada mês guarda um espaço pronto para os acontecimentos reais de
            vocês. Adicione registros em formato de diário, fotografia ou carta.
          </p>

          {/* Visual progress indicator from July to December */}
          <div className="mt-7">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#F2CB91]/90">
              <span>13 Jul 2026</span>
              <span className="tabular-nums">
                {selectedMonth === 'all'
                  ? `Percurso completo · ${sortedEntries.length} ${sortedEntries.length === 1 ? 'registro' : 'registros'}`
                  : `${TIMELINE_MONTHS.find((m) => m.key === selectedMonth)?.fullLabel ?? ''} · ${progressPct}%`}
              </span>
              <span>31 Dez 2026</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#393313]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B2790B] via-[#D49651] to-[#F2CB91] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Month filter controls */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedMonth('all')}
              className={`min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                selectedMonth === 'all'
                  ? 'bg-[#D49651] text-[#201B0D]'
                  : 'bg-[#393313]/70 text-[#FCF8EF]/80 hover:bg-[#57460D] hover:text-[#FCF8EF]'
              }`}
            >
              Todos ({sortedEntries.length})
            </button>
            {TIMELINE_MONTHS.map((month) => (
              <button
                key={month.key}
                type="button"
                onClick={() => setSelectedMonth(month.key)}
                className={`min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors tabular-nums ${
                  selectedMonth === month.key
                    ? 'bg-[#D49651] text-[#201B0D]'
                    : 'bg-[#393313]/70 text-[#FCF8EF]/80 hover:bg-[#57460D] hover:text-[#FCF8EF]'
                }`}
              >
                {month.label} ({monthCounts[month.key] ?? 0})
              </button>
            ))}
          </div>
        </div>

        {/* Chronological month overview / entries */}
        <div className="mt-12 space-y-14">
          {TIMELINE_MONTHS.filter(
            (m) => selectedMonth === 'all' || selectedMonth === m.key
          ).map((month) => {
            const monthItems = visibleEntries.filter(
              (entry) => getMonthKey(entry.date) === month.key
            );
            return (
              <div key={month.key} className="relative">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#825D0D]/35 pb-3">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h2 className="font-serif text-3xl font-medium text-[#F2CB91]">
                      {month.fullLabel}
                    </h2>
                    <span className="text-xs text-[#FCF8EF]/60">
                      {month.note}
                    </span>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openNewEntry(month.key)}
                      className="flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-[#D49651] transition-colors hover:text-[#F2CB91]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Registrar em {month.label}</span>
                    </button>
                  )}
                </div>

                {monthItems.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-[#825D0D]/45 bg-[#393313]/25 px-6 py-8">
                    <p className="font-serif text-lg italic text-[#FCF8EF]/70">
                      Ainda não há acontecimentos registrados em {month.fullLabel.toLowerCase()}.
                    </p>
                    {canEdit && (
                      <p className="mt-1 text-xs text-[#FCF8EF]/55">
                        Use o botão acima para guardar uma data, texto, foto, vídeo ou carta deste mês.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-6 space-y-6">
                    {monthItems.map((entry) => {
                      const { canUp, canDown } = sameDateNeighbors(entry);
                      const isLetter = entry.format === 'letter';
                      const isPhoto = entry.format === 'photo';

                      return (
                        <article
                          key={entry.id}
                          className={`rounded-2xl p-6 transition-all sm:p-8 ${
                            isLetter
                              ? 'border border-[#9C7A3C]/45 bg-[#F6EFE2] text-[#2B2118] shadow-xl'
                              : isPhoto
                                ? 'border border-[#D49651]/35 bg-[#393313]/55 text-[#FCF8EF]'
                                : 'border border-[#825D0D]/40 bg-[#2C2512]/80 text-[#FCF8EF]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div
                                className={`flex flex-wrap items-center gap-2 font-mono text-xs ${
                                  isLetter ? 'text-[#7D6336]' : 'text-[#F2CB91]'
                                }`}
                              >
                                <span className="tabular-nums">
                                  {formatPortugueseDate(entry.date)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{entry.category}</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {entry.format === 'journal'
                                    ? 'Diário'
                                    : entry.format === 'photo'
                                      ? 'Fotografia'
                                      : 'Carta'}
                                </span>
                              </div>
                              <h3
                                className={`mt-2 font-serif text-2xl font-medium sm:text-3xl ${
                                  isLetter ? 'text-[#2B2118]' : 'text-[#FCF8EF]'
                                }`}
                              >
                                {entry.title}
                              </h3>
                              {entry.location && (
                                <p
                                  className={`mt-1 flex items-center gap-1.5 text-xs ${
                                    isLetter ? 'text-[#5C4B3B]' : 'text-[#FCF8EF]/70'
                                  }`}
                                >
                                  <MapPin className="h-3.5 w-3.5" />
                                  <span>{entry.location}</span>
                                </p>
                              )}
                            </div>

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                {canUp && (
                                  <button
                                    type="button"
                                    onClick={() => handleMove(entry.id, 'up')}
                                    aria-label={`Mover "${entry.title}" para cima`}
                                    className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg transition-colors ${
                                      isLetter
                                        ? 'hover:bg-[#EBE0CA]'
                                        : 'hover:bg-[#57460D]'
                                    }`}
                                  >
                                    <ArrowUp className="h-4 w-4" />
                                  </button>
                                )}
                                {canDown && (
                                  <button
                                    type="button"
                                    onClick={() => handleMove(entry.id, 'down')}
                                    aria-label={`Mover "${entry.title}" para baixo`}
                                    className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg transition-colors ${
                                      isLetter
                                        ? 'hover:bg-[#EBE0CA]'
                                        : 'hover:bg-[#57460D]'
                                    }`}
                                  >
                                    <ArrowDown className="h-4 w-4" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditEntry(entry)}
                                  aria-label={`Editar "${entry.title}"`}
                                  className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg transition-colors ${
                                    isLetter
                                      ? 'hover:bg-[#EBE0CA]'
                                      : 'hover:bg-[#57460D]'
                                  }`}
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(entry.id)}
                                  aria-label={`Excluir "${entry.title}"`}
                                  className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg transition-colors ${
                                    isLetter
                                      ? 'text-[#6B2737] hover:bg-[#EBE0CA]'
                                      : 'text-[#F2CB91]/80 hover:bg-[#6B2737]/50 hover:text-[#FCF8EF]'
                                  }`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>

                          {entry.media.length > 0 && (
                            <div
                              className={`mt-5 grid gap-4 ${
                                entry.media.length === 1
                                  ? 'grid-cols-1'
                                  : 'grid-cols-1 sm:grid-cols-2'
                              }`}
                            >
                              {entry.media.map((m) => (
                                <figure
                                  key={m.id}
                                  className={`overflow-hidden rounded-xl ${
                                    isPhoto
                                      ? 'bg-[#FCF8EF] p-2.5 pb-4 text-[#2B2118] shadow-md'
                                      : 'bg-black/20'
                                  }`}
                                >
                                  {m.kind === 'video' ? (
                                    <video
                                      src={m.src}
                                      controls
                                      className="max-h-96 w-full rounded-lg object-contain bg-black"
                                    />
                                  ) : (
                                    <img
                                      src={m.src}
                                      alt={m.caption || entry.title}
                                      referrerPolicy="no-referrer"
                                      className="max-h-96 w-full rounded-lg object-cover"
                                    />
                                  )}
                                  {m.caption && (
                                    <figcaption
                                      className={`mt-2 px-1 font-serif text-sm italic ${
                                        isPhoto
                                          ? 'text-[#5C4B3B]'
                                          : isLetter
                                            ? 'text-[#5C4B3B]'
                                            : 'text-[#F2CB91]/85'
                                      }`}
                                    >
                                      {m.caption}
                                    </figcaption>
                                  )}
                                </figure>
                              ))}
                            </div>
                          )}

                          {entry.description && (
                            <p
                              className={`mt-5 whitespace-pre-wrap leading-relaxed ${
                                isLetter
                                  ? 'font-serif text-xl italic text-[#3B2E22]'
                                  : 'text-sm text-[#FCF8EF]/88 sm:text-[15px]'
                              }`}
                            >
                              {entry.description}
                            </p>
                          )}

                          {entry.caption && (
                            <p
                              className={`mt-4 border-t pt-3 font-serif text-sm italic ${
                                isLetter
                                  ? 'border-[#9C7A3C]/20 text-[#5C4B3B]'
                                  : 'border-[#D49651]/20 text-[#F2CB91]/90'
                              }`}
                            >
                              {entry.caption}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {editorOpen && draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="timeline-editor-title"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSaveDraft}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#D49651]/35 bg-[#241E0E] p-6 text-[#FCF8EF] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D49651]/20 pb-4">
              <h2
                id="timeline-editor-title"
                className="font-serif text-2xl font-medium text-[#F2CB91]"
              >
                {draft.id ? 'Editar acontecimento' : 'Novo acontecimento'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Fechar formulário"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-[#393313]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Format picker */}
              <div>
                <span className="mb-2 block text-xs font-medium text-[#F2CB91]">
                  Formato da lembrança
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {FORMAT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = draft.format === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, format: opt.id })}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition-colors ${
                          active
                            ? 'border-[#D49651] bg-[#57460D]/70 text-[#FCF8EF]'
                            : 'border-[#825D0D]/35 bg-[#393313]/40 text-[#FCF8EF]/70 hover:text-[#FCF8EF]'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-[#F2CB91]" />
                        <span className="text-xs font-medium">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="tl-date"
                    className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
                  >
                    Data (13 jul – 31 dez 2026)
                  </label>
                  <input
                    id="tl-date"
                    type="date"
                    min={TIMELINE_START_DATE}
                    max={TIMELINE_END_DATE}
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    required
                    className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2.5 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tl-category"
                    className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
                  >
                    Categoria
                  </label>
                  <select
                    id="tl-category"
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2.5 text-sm text-[#FCF8EF] focus:border-[#D49651] focus:outline-none"
                  >
                    {MEMORY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="tl-title"
                  className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
                >
                  Título
                </label>
                <input
                  id="tl-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Dê um nome a este momento"
                  required
                  className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2.5 text-sm text-[#FCF8EF] placeholder:text-[#FCF8EF]/35 focus:border-[#D49651] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="tl-desc"
                  className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
                >
                  Descrição
                </label>
                <textarea
                  id="tl-desc"
                  rows={4}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft({ ...draft, description: e.target.value })
                  }
                  placeholder="Escreva o que tornou este dia inesquecível..."
                  className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2.5 text-sm text-[#FCF8EF] placeholder:text-[#FCF8EF]/35 focus:border-[#D49651] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="tl-location"
                    className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
                  >
                    Local (opcional)
                  </label>
                  <input
                    id="tl-location"
                    type="text"
                    value={draft.location}
                    onChange={(e) =>
                      setDraft({ ...draft, location: e.target.value })
                    }
                    placeholder="Ex.: cidade, casa, lugar especial"
                    className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2.5 text-sm text-[#FCF8EF] placeholder:text-[#FCF8EF]/35 focus:border-[#D49651] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tl-caption"
                    className="mb-1.5 block text-xs font-medium text-[#F2CB91]"
                  >
                    Pequena legenda (opcional)
                  </label>
                  <input
                    id="tl-caption"
                    type="text"
                    value={draft.caption}
                    onChange={(e) =>
                      setDraft({ ...draft, caption: e.target.value })
                    }
                    placeholder="Uma frase curta de rodapé"
                    className="w-full rounded-lg border border-[#825D0D]/50 bg-[#201B0D] px-3 py-2.5 text-sm text-[#FCF8EF] placeholder:text-[#FCF8EF]/35 focus:border-[#D49651] focus:outline-none"
                  />
                </div>
              </div>

              {/* Media attachments */}
              <div className="border-t border-[#D49651]/20 pt-4">
                <span className="mb-2 block text-xs font-medium text-[#F2CB91]">
                  Fotografias e vídeos
                </span>
                <MediaInput
                  theme="forest"
                  adminToken={adminToken}
                  onAdd={(mediaItem) =>
                    setDraft({ ...draft, media: [...draft.media, mediaItem] })
                  }
                />
                {draft.media.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {draft.media.map((m) => (
                      <div
                        key={m.id}
                        className="relative overflow-hidden rounded-lg border border-[#D49651]/30 bg-black/30"
                      >
                        {m.kind === 'video' ? (
                          <video src={m.src} className="h-24 w-full object-cover" />
                        ) : (
                          <img
                            src={m.src}
                            alt={m.caption || 'Mídia anexada'}
                            className="h-24 w-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              media: draft.media.filter((x) => x.id !== m.id),
                            })
                          }
                          aria-label="Remover mídia"
                          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-[#FCF8EF] hover:bg-[#6B2737]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {formError && (
                <p className="text-xs text-[#F28B82]">{formError}</p>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[44px] rounded-lg px-4 py-2 text-xs font-medium text-[#FCF8EF]/75 hover:bg-[#393313]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-lg bg-[#D49651] px-6 py-2 text-xs font-semibold text-[#201B0D] hover:bg-[#F2CB91]"
                >
                  Salvar lembrança
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

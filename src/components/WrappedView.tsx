import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
} from 'lucide-react';
import { AppSection, GiftData, WrappedCustomFields } from '../types/memory';
import { computeWrappedStats } from '../utils/logic';

interface WrappedViewProps {
  data: GiftData;
  canEdit?: boolean;
  hideChrome?: boolean;
  onUpdateWrapped?: (patch: Partial<WrappedCustomFields>) => void;
  onNavigate: (section: AppSection) => void;
}

export function WrappedView({
  data,
  canEdit = false,
  hideChrome = false,
  onUpdateWrapped,
  onNavigate,
}: WrappedViewProps) {
  const [slide, setSlide] = useState(0);
  const [editingField, setEditingField] = useState<keyof WrappedCustomFields | null>(null);
  const [draftValue, setDraftValue] = useState('');

  const stats = useMemo(() => computeWrappedStats(data), [data]);

  const startEdit = (key: keyof WrappedCustomFields) => {
    if (!canEdit) return;
    setDraftValue(data.wrapped[key]);
    setEditingField(key);
  };

  const saveEdit = () => {
    if (!canEdit || !onUpdateWrapped || !editingField) return;
    onUpdateWrapped({ [editingField]: draftValue });
    setEditingField(null);
  };

  const totalSlides = 5;

  const slides = [
    {
      kicker: '01 · Abertura',
      title: 'Um resumo do nosso 2026',
      content: (
        <div className="space-y-6">
          <p className="max-w-xl text-base leading-relaxed text-[#FCF8EF]/85 sm:text-lg">
            Cada número abaixo é calculado diretamente a partir do que você já
            registrou neste presente — sem dados inventados.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2 sm:grid-cols-3">
            <div className="rounded-xl border border-[#D49651]/30 bg-[#393313]/50 p-5">
              <p className="font-serif text-4xl font-semibold text-[#F2CB91] tabular-nums sm:text-5xl">
                {stats.memoriesCount}
              </p>
              <p className="mt-2 text-xs text-[#FCF8EF]/75">
                Lembranças na linha do tempo
              </p>
            </div>
            <div className="rounded-xl border border-[#D49651]/30 bg-[#393313]/50 p-5">
              <p className="font-serif text-4xl font-semibold text-[#F2CB91] tabular-nums sm:text-5xl">
                {stats.mediaCount}
              </p>
              <p className="mt-2 text-xs text-[#FCF8EF]/75">
                Fotografias e vídeos guardados
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-[#D49651]/30 bg-[#393313]/50 p-5 sm:col-span-1">
              <p className="font-serif text-4xl font-semibold text-[#F2CB91] tabular-nums sm:text-5xl">
                {stats.projectsDocumentedCount} / 2
              </p>
              <p className="mt-2 text-xs text-[#FCF8EF]/75">
                Projetos documentados
              </p>
            </div>
          </div>
          {stats.memoriesCount === 0 && stats.mediaCount === 0 && (
            <p className="font-serif text-lg italic text-[#F2CB91]/85">
              {canEdit
                ? 'Assim que você adicionar memórias, fotos ou projetos, os números aqui serão atualizados automaticamente.'
                : 'Os números serão exibidos automaticamente conforme novas memórias forem publicadas.'}
            </p>
          )}
        </div>
      ),
    },
    {
      kicker: '02 · Registros & Projetos',
      title: 'Onde guardamos cada pedaço',
      content: (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#D49651]/25 bg-[#393313]/45 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#D49651]">
              Acervo visual
            </p>
            <p className="mt-3 font-serif text-4xl font-semibold text-[#FCF8EF] tabular-nums">
              {stats.photosCount} fotos · {stats.videosCount} vídeos
            </p>
            <p className="mt-2 text-xs text-[#FCF8EF]/75">
              Distribuídos entre {stats.monthsCoveredCount} {stats.monthsCoveredCount === 1 ? 'mês' : 'meses'} com registros.
            </p>
          </div>
          <div className="rounded-xl border border-[#D49651]/25 bg-[#393313]/45 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#D49651]">
              Projetos compartilhados
            </p>
            <p className="mt-3 font-serif text-2xl font-medium text-[#FCF8EF] tabular-nums">
              Frozen: {stats.frozenPhasesFilled}/{data.frozen.phases.length} etapas
            </p>
            <p className="mt-1 font-serif text-2xl font-medium text-[#FCF8EF] tabular-nums">
              Thomas: {stats.thomasPhasesFilled}/{data.thomas.phases.length} etapas
            </p>
          </div>
        </div>
      ),
    },
    {
      kicker: '03 · Favoritos',
      title: 'Momentos favoritos & datas importantes',
      content: (
        <div className="space-y-6">
          <EditableWrappedField
            label="Momentos favoritos"
            placeholder={canEdit ? 'Escreva os momentos favoritos de 2026...' : 'Ainda não preenchido.'}
            value={data.wrapped.favoriteMomentsNote}
            canEdit={canEdit}
            isEditing={editingField === 'favoriteMomentsNote'}
            draft={draftValue}
            onStart={() => startEdit('favoriteMomentsNote')}
            onChange={setDraftValue}
            onCancel={() => setEditingField(null)}
            onSave={saveEdit}
          />
          <EditableWrappedField
            label="Datas importantes"
            placeholder={canEdit ? 'Registre aqui as datas que merecem ficar em destaque...' : 'Ainda não preenchido.'}
            value={data.wrapped.importantDatesNote}
            canEdit={canEdit}
            isEditing={editingField === 'importantDatesNote'}
            draft={draftValue}
            onStart={() => startEdit('importantDatesNote')}
            onChange={setDraftValue}
            onCancel={() => setEditingField(null)}
            onSave={saveEdit}
          />
        </div>
      ),
    },
    {
      kicker: '04 · Trilha & Vivências',
      title: 'Músicas especiais & experiências marcantes',
      content: (
        <div className="space-y-6">
          <EditableWrappedField
            label="Músicas especiais"
            placeholder={canEdit ? 'Liste as músicas que marcaram o ano...' : 'Ainda não preenchido.'}
            value={data.wrapped.specialSongsNote}
            canEdit={canEdit}
            isEditing={editingField === 'specialSongsNote'}
            draft={draftValue}
            onStart={() => startEdit('specialSongsNote')}
            onChange={setDraftValue}
            onCancel={() => setEditingField(null)}
            onSave={saveEdit}
          />
          <EditableWrappedField
            label="Experiências marcantes"
            placeholder={canEdit ? 'Conte quais experiências mais definiram 2026...' : 'Ainda não preenchido.'}
            value={data.wrapped.definingExperiencesNote}
            canEdit={canEdit}
            isEditing={editingField === 'definingExperiencesNote'}
            draft={draftValue}
            onStart={() => startEdit('definingExperiencesNote')}
            onChange={setDraftValue}
            onCancel={() => setEditingField(null)}
            onSave={saveEdit}
          />
        </div>
      ),
    },
    {
      kicker: '05 · Uma palavra para 2026',
      title: data.wrapped.yearClosingWord.trim()
        ? data.wrapped.yearClosingWord
        : '2026 em uma palavra',
      content: (
        <div className="space-y-6">
          <EditableWrappedField
            label="Palavra ou frase de fechamento do ano"
            placeholder={canEdit ? 'Escreva a palavra ou frase que resume este capítulo...' : 'Ainda não definida.'}
            value={data.wrapped.yearClosingWord}
            canEdit={canEdit}
            isEditing={editingField === 'yearClosingWord'}
            draft={draftValue}
            onStart={() => startEdit('yearClosingWord')}
            onChange={setDraftValue}
            onCancel={() => setEditingField(null)}
            onSave={saveEdit}
          />

          {!hideChrome && (<div className="pt-4">
            <button
              type="button"
              onClick={() => onNavigate('gifts')}
              className="flex min-h-[48px] items-center gap-2 rounded-full bg-[#D49651] px-7 py-3 text-sm font-semibold text-[#201B0D] transition-colors hover:bg-[#F2CB91]"
            >
              <span>Descobrir GIFTS 2027</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>)}
        </div>
      ),
    },
  ];

  const active = slides[slide];

  return (
    <section className="flex min-h-[calc(100vh-3.5rem)] w-full flex-col justify-center bg-gradient-to-br from-[#201B0D] via-[#393313] to-[#1B1609] px-4 py-12 pb-28 text-[#FCF8EF] sm:px-6 md:pb-16">
      <div className="mx-auto w-full max-w-4xl">
        {/* Heading */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#D49651]">
              Retrospectiva anual · 2026
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium sm:text-5xl">
              Wrapped —{' '}
              <span className="italic text-[#F2CB91]">
                A little recap of our year
              </span>
            </h1>
          </div>
          <span className="font-mono text-xs text-[#F2CB91]/80 tabular-nums">
            Tela {slide + 1} de {totalSlides}
          </span>
        </div>

        {/* Slide progress bars */}
        <div className="mb-6 grid grid-cols-5 gap-2">
          {slides.map((s, idx) => (
            <button
              key={s.kicker}
              type="button"
              aria-label={`Ir para tela ${idx + 1}: ${s.title}`}
              onClick={() => {
                setSlide(idx);
                setEditingField(null);
              }}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= slide ? 'bg-[#D49651]' : 'bg-[#FCF8EF]/15 hover:bg-[#FCF8EF]/30'
              }`}
            />
          ))}
        </div>

        {/* Active Wrapped Card */}
        <article
          key={slide}
          className="animate-gentle-reveal rounded-2xl border border-[#D49651]/35 bg-[#201B0D]/80 p-7 shadow-2xl backdrop-blur-sm sm:p-12"
        >
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#D49651]">
            {active.kicker}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-medium leading-tight text-[#FCF8EF] sm:text-4xl">
            {active.title}
          </h2>
          <div className="mt-8">{active.content}</div>
        </article>

        {/* Controls */}
        <div className="mt-7 flex items-center justify-between">
          <button
            type="button"
            disabled={slide === 0}
            onClick={() => {
              setSlide((i) => Math.max(0, i - 1));
              setEditingField(null);
            }}
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-[#F2CB91] transition-colors hover:bg-[#393313]/70 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            disabled={slide >= totalSlides - 1}
            onClick={() => {
              setSlide((i) => Math.min(totalSlides - 1, i + 1));
              setEditingField(null);
            }}
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#57460D] px-5 py-2 text-xs font-medium text-[#FCF8EF] transition-colors hover:bg-[#825D0D] disabled:opacity-30"
          >
            <span>Próxima</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function EditableWrappedField({
  label,
  placeholder,
  value,
  canEdit,
  isEditing,
  draft,
  onStart,
  onChange,
  onCancel,
  onSave,
}: {
  label: string;
  placeholder: string;
  value: string;
  canEdit: boolean;
  isEditing: boolean;
  draft: string;
  onStart: () => void;
  onChange: (v: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#825D0D]/35 bg-[#393313]/40 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-[#F2CB91]">
          {label}
        </h3>
        {canEdit &&
          (!isEditing ? (
            <button
              type="button"
              onClick={onStart}
              className="flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-[#D49651] hover:bg-[#57460D]/60"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Editar</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[34px] rounded px-2 text-xs opacity-70 hover:opacity-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={onSave}
                className="flex min-h-[34px] items-center gap-1 rounded bg-[#D49651] px-3 text-xs font-semibold text-[#201B0D]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Salvar</span>
              </button>
            </div>
          ))}
      </div>
      {!isEditing ? (
        <p className="mt-3 whitespace-pre-wrap font-serif text-xl italic text-[#FCF8EF]/88">
          {value.trim() ? value : <span className="opacity-55">{placeholder}</span>}
        </p>
      ) : (
        <textarea
          rows={3}
          value={draft}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="mt-3 w-full rounded-lg border border-[#D49651]/45 bg-[#201B0D] px-3 py-2 text-sm text-[#FCF8EF] focus:outline-none"
        />
      )}
    </div>
  );
}

import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Gift,
  Pencil,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { ASSET_BACKGROUNDS } from '../data/defaults';
import { ProjectPhase, ProjectRetrospective } from '../types/memory';
import { MediaInput } from './MediaInput';

interface ProjectRetrospectiveViewProps {
  project: ProjectRetrospective;
  canEdit?: boolean;
  hideChrome?: boolean;
  adminToken?: string | null;
  onUpdate?: (project: ProjectRetrospective) => void;
  onBack: () => void;
}

export function ProjectRetrospectiveView({
  project,
  canEdit = false,
  hideChrome = false,
  adminToken = null,
  onUpdate,
  onBack,
}: ProjectRetrospectiveViewProps) {
  const isFrozen = project.id === 'frozen';
  const [activeIndex, setActiveIndex] = useState(0);
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [editingMessage, setEditingMessage] = useState(false);
  const [draftMessage, setDraftMessage] = useState(project.specialMessage);

  const activePhase = project.phases[activeIndex] ?? project.phases[0];
  const filledCount = project.phases.filter(
    (p) => p.content.trim().length > 0 || p.media.length > 0
  ).length;

  const startEditPhase = (phase: ProjectPhase) => {
    if (!canEdit) return;
    setDraftTitle(phase.title);
    setDraftContent(phase.content);
    setEditingPhaseId(phase.id);
  };

  const savePhase = () => {
    if (!canEdit || !onUpdate || !editingPhaseId) return;
    onUpdate({
      ...project,
      phases: project.phases.map((p) =>
        p.id === editingPhaseId
          ? {
              ...p,
              title: draftTitle.trim() || p.title,
              content: draftContent,
            }
          : p
      ),
    });
    setEditingPhaseId(null);
  };

  const saveSpecialMessage = () => {
    if (!canEdit || !onUpdate) return;
    onUpdate({ ...project, specialMessage: draftMessage });
    setEditingMessage(false);
  };

  // Distinct visual skins while staying inside the golden-memories narrative
  const theme = isFrozen
    ? {
        bg: 'bg-[#1B2426] text-[#DCE7E8]',
        bannerOverlay: 'from-[#1B2426]/65 via-[#1B2426]/60 to-[#1B2426]',
        bannerImg: ASSET_BACKGROUNDS.frozenBg,
        accent: 'text-[#B4CDD1]',
        goldHint: 'text-[#D49651]',
        card: 'border-[#8BA8AD]/30 bg-[#253336]/75',
        pillActive: 'bg-[#DCE7E8] text-[#1B2426]',
        pillIdle: 'bg-[#253336]/80 text-[#DCE7E8]/75 hover:bg-[#2F4247] hover:text-[#DCE7E8]',
        btnPrimary: 'bg-[#D49651] text-[#1B2426] hover:bg-[#F2CB91]',
        inputBg: 'border-[#8BA8AD]/35 bg-[#1B2426] text-[#DCE7E8]',
        mediaTheme: 'frost' as const,
        Icon: Snowflake,
      }
    : {
        bg: 'bg-[#241A0D] text-[#FCF8EF]',
        bannerOverlay: 'from-[#241A0D]/75 via-[#3B2912]/65 to-[#241A0D]',
        bannerImg: ASSET_BACKGROUNDS.thomasBg,
        accent: 'text-[#F2CB91]',
        goldHint: 'text-[#D49651]',
        card: 'border-[#D49651]/30 bg-[#3B2B14]/60',
        pillActive: 'bg-[#F2CB91] text-[#241A0D]',
        pillIdle: 'bg-[#3B2B14]/80 text-[#FCF8EF]/75 hover:bg-[#57401D] hover:text-[#FCF8EF]',
        btnPrimary: 'bg-[#D49651] text-[#201B0D] hover:bg-[#F2CB91]',
        inputBg: 'border-[#D49651]/35 bg-[#241A0D] text-[#FCF8EF]',
        mediaTheme: 'forest' as const,
        Icon: Gift,
      };

  const ThemeIcon = theme.Icon;

  return (
    <section
      className={`min-h-[calc(100vh-3.5rem)] w-full pb-28 md:pb-20 ${theme.bg}`}
    >
      {/* Distinct atmospheric chapter header */}
      <div className="relative overflow-hidden border-b border-white/10">
        <img
          src={theme.bannerImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-b ${theme.bannerOverlay}`}
        />

        <div className="relative mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          {!hideChrome && (<button
            type="button"
            onClick={onBack}
            className={`flex min-h-[44px] items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition-opacity hover:opacity-80 ${theme.accent}`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar às memórias</span>
          </button>)}

          <div className="mt-6 flex items-center gap-2.5">
            <ThemeIcon className={`h-5 w-5 ${theme.goldHint}`} />
            <span className="font-mono text-xs uppercase tracking-[0.22em] opacity-80 tabular-nums">
              Retrospectiva · {filledCount}/{project.phases.length} etapas registradas
            </span>
          </div>

          <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
            {project.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed opacity-85 sm:text-base">
            {project.subtitle}
          </p>
        </div>
      </div>

      {/* Interactive phase screen evolution stepper */}
      <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        <div className="flex gap-2 overflow-x-auto pb-3 md:flex-wrap md:overflow-visible">
          {project.phases.map((phase, idx) => {
            const hasContent =
              phase.content.trim().length > 0 || phase.media.length > 0;
            const isActive = idx === activeIndex;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setEditingPhaseId(null);
                }}
                className={`min-h-[42px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  isActive ? theme.pillActive : theme.pillIdle
                }`}
              >
                <span>{phase.label}</span>
                {hasContent && <span aria-hidden="true"> · ✓</span>}
              </button>
            );
          })}
        </div>

        {/* Active Evolution Screen */}
        {activePhase && (
          <article className={`mt-6 rounded-2xl border p-6 sm:p-10 ${theme.card}`}>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className={`font-mono text-xs uppercase tracking-[0.18em] ${theme.goldHint}`}>
                  {activePhase.label}
                </p>
                <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">
                  {activePhase.title}
                </h2>
              </div>

              {canEdit &&
                (editingPhaseId !== activePhase.id ? (
                  <button
                    type="button"
                    onClick={() => startEditPhase(activePhase)}
                    className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/20 px-4 py-2 text-xs font-medium transition-colors hover:bg-white/10"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Editar etapa</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPhaseId(null)}
                      className="min-h-[42px] rounded-lg px-3 py-2 text-xs opacity-75 hover:opacity-100"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={savePhase}
                      className={`flex min-h-[42px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${theme.btnPrimary}`}
                    >
                      <Check className="h-4 w-4" />
                      <span>Salvar etapa</span>
                    </button>
                  </div>
                ))}
            </div>

            {editingPhaseId === activePhase.id ? (
              <div className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium opacity-85">
                    Título desta etapa
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none ${theme.inputBg}`}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium opacity-85">
                    História real / anotações desta fase
                  </label>
                  <textarea
                    rows={6}
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    placeholder="Escreva aqui como foi esta fase do projeto..."
                    className={`w-full rounded-lg border px-3.5 py-3 text-sm leading-relaxed focus:outline-none ${theme.inputBg}`}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-6">
                {activePhase.content.trim() ? (
                  <p className="max-w-3xl whitespace-pre-wrap text-[15px] leading-relaxed opacity-90 sm:text-base">
                    {activePhase.content}
                  </p>
                ) : (
                  <p className="font-serif text-lg italic opacity-65">
                    {canEdit
                      ? 'Espaço reservado para registrar esta etapa do projeto. Clique em “Editar etapa” para escrever a história real.'
                      : 'Nenhum registro adicionado ainda para esta etapa.'}
                  </p>
                )}
              </div>
            )}

            {/* Media / Screenshots gallery for this phase */}
            <div className="mt-8 border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xs font-medium uppercase tracking-[0.16em] opacity-75">
                  Capturas de tela, fotos e vídeos desta etapa
                </h3>
                {canEdit && onUpdate && (
                  <MediaInput
                    theme={theme.mediaTheme}
                    adminToken={adminToken}
                    onAdd={(mediaItem) =>
                      onUpdate({
                        ...project,
                        phases: project.phases.map((p) =>
                          p.id === activePhase.id
                            ? { ...p, media: [...p.media, mediaItem] }
                            : p
                        ),
                      })
                    }
                  />
                )}
              </div>

              {activePhase.media.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-white/20 bg-black/15 px-6 py-10 text-center">
                  <p className="text-xs opacity-65">
                    Nenhuma captura ou imagem adicionada ainda para &ldquo;{activePhase.title}&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {activePhase.media.map((m) => (
                    <figure
                      key={m.id}
                      className="relative overflow-hidden rounded-xl border border-white/15 bg-black/30"
                    >
                      {m.kind === 'video' ? (
                        <video
                          src={m.src}
                          controls
                          className="max-h-80 w-full bg-black object-contain"
                        />
                      ) : (
                        <img
                          src={m.src}
                          alt={m.caption || activePhase.title}
                          referrerPolicy="no-referrer"
                          className="max-h-80 w-full object-cover"
                        />
                      )}
                      {m.caption && (
                        <figcaption className="px-3 py-2 text-xs italic opacity-80">
                          {m.caption}
                        </figcaption>
                      )}
                      {canEdit && onUpdate && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdate({
                              ...project,
                              phases: project.phases.map((p) =>
                                p.id === activePhase.id
                                  ? {
                                      ...p,
                                      media: p.media.filter((x) => x.id !== m.id),
                                    }
                                  : p
                              ),
                            })
                          }
                          aria-label="Remover imagem"
                          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white hover:bg-[#6B2737]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </figure>
                  ))}
                </div>
              )}
            </div>

            {/* Prev / Next evolution step */}
            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => {
                  setActiveIndex((i) => Math.max(0, i - 1));
                  setEditingPhaseId(null);
                }}
                className="flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium opacity-85 transition-colors hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Etapa anterior</span>
              </button>
              <span className="font-mono text-xs opacity-65 tabular-nums">
                {activeIndex + 1} / {project.phases.length}
              </span>
              <button
                type="button"
                disabled={activeIndex >= project.phases.length - 1}
                onClick={() => {
                  setActiveIndex((i) =>
                    Math.min(project.phases.length - 1, i + 1)
                  );
                  setEditingPhaseId(null);
                }}
                className="flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium opacity-85 transition-colors hover:bg-white/10 disabled:opacity-30"
              >
                <span>Próxima etapa</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </article>
        )}

        {/* Special closing message for this project */}
        <div className={`mt-10 rounded-2xl border p-6 sm:p-8 ${theme.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-medium">
              Mensagem especial sobre o projeto
            </h2>
            {canEdit &&
              (!editingMessage ? (
                <button
                  type="button"
                  onClick={() => {
                    setDraftMessage(project.specialMessage);
                    setEditingMessage(true);
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/20 px-3.5 py-2 text-xs font-medium hover:bg-white/10"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Editar mensagem</span>
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMessage(false)}
                    className="min-h-[40px] rounded-lg px-3 py-2 text-xs opacity-75"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={saveSpecialMessage}
                    className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold ${theme.btnPrimary}`}
                  >
                    Salvar
                  </button>
                </div>
              ))}
          </div>

          {!editingMessage ? (
            <p className="mt-4 whitespace-pre-wrap font-serif text-xl italic leading-relaxed opacity-85">
              {project.specialMessage.trim()
                ? project.specialMessage
                : canEdit
                  ? 'Escreva aqui o que este projeto significa para você.'
                  : 'Nenhuma mensagem registrada ainda.'}
            </p>
          ) : (
            <textarea
              rows={4}
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              placeholder="Escreva uma mensagem especial sobre este projeto..."
              className={`mt-4 w-full rounded-lg border px-4 py-3 font-serif text-lg italic focus:outline-none ${theme.inputBg}`}
            />
          )}
        </div>
      </div>
    </section>
  );
}

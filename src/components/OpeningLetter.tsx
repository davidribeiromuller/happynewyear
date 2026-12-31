import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pencil, X } from 'lucide-react';
import { ASSET_BACKGROUNDS } from '../data/defaults';
import { OpeningConfig } from '../types/memory';

interface OpeningLetterProps {
  opening: OpeningConfig;
  canEdit?: boolean;
  hideChrome?: boolean;
  onUpdate?: (patch: Partial<OpeningConfig>) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function OpeningLetter({
  opening,
  canEdit = false,
  hideChrome = false,
  onUpdate,
  onBack,
  onContinue,
}: OpeningLetterProps) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(opening.letterTitle);
  const [draftBody, setDraftBody] = useState(opening.letterBody);
  const [draftSignature, setDraftSignature] = useState(opening.letterSignature);

  const startEdit = () => {
    if (!canEdit) return;
    setDraftTitle(opening.letterTitle);
    setDraftBody(opening.letterBody);
    setDraftSignature(opening.letterSignature);
    setEditing(true);
  };

  const handleSave = () => {
    if (!canEdit || !onUpdate) return;
    onUpdate({
      letterTitle: draftTitle.trim() || 'Happy New Year, My Love!',
      letterBody: draftBody,
      letterSignature: draftSignature.trim(),
    });
    setEditing(false);
  };

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-[#EAE0CE] px-4 py-16 text-[#2B2118]">
      <img
        src={ASSET_BACKGROUNDS.vintagePaper}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,rgba(252,248,239,0.55)_0%,rgba(43,33,24,0.2)_100%)]"
      />

      <div className="relative z-10 w-full max-w-2xl animate-gentle-reveal">
        {/* Top quiet navigation */}
        {!hideChrome && (<div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#4A3B2D] transition-colors hover:bg-[#FCF8EF]/60 hover:text-[#2B2118]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar à capa</span>
          </button>

          {canEdit &&
            (!editing ? (
              <button
                type="button"
                onClick={startEdit}
                className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF]/80 px-4 py-2 text-xs font-medium text-[#2B2118] transition-colors hover:bg-[#FCF8EF]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#9C7A3C]" />
                <span>Editar carta</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="flex min-h-[44px] items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium text-[#5C4B3B] hover:bg-[#FCF8EF]/60"
                >
                  <X className="h-4 w-4" />
                  <span>Cancelar</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#2B2118] px-4 py-2 text-xs font-medium text-[#FCF8EF] hover:bg-[#3F3124]"
                >
                  <Check className="h-4 w-4" />
                  <span>Salvar carta</span>
                </button>
              </div>
            ))}
        </div>)}

        {/* Aged parchment letter card */}
        <article className="relative rounded-sm border border-[#9C7A3C]/45 bg-[#F8F1E4] p-3 shadow-[0_24px_60px_-24px_rgba(43,33,24,0.35)] sm:p-5">
          <div className="vintage-grain border border-[#9C7A3C]/30 px-6 py-10 sm:px-12 sm:py-14">
            <div className="flex items-center justify-between border-b border-[#9C7A3C]/25 pb-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8A6D3B]">
                Carta de abertura
              </span>
              <svg
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="h-5 w-5 text-[#9C7A3C]"
              >
                <path
                  d="M14 2C14 8.5 19.5 14 26 14C19.5 14 14 19.5 14 26C14 19.5 8.5 14 2 14C8.5 14 14 8.5 14 2Z"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
            </div>

            {!editing ? (
              <>
                <h1 className="mt-8 font-serif text-4xl font-medium leading-tight text-[#2B2118] sm:text-5xl">
                  {opening.letterTitle}
                </h1>

                <div className="letter-lines mt-8 min-h-[216px] whitespace-pre-wrap font-serif text-xl italic leading-[36px] text-[#3B2E22] sm:text-2xl sm:leading-[36px]">
                  {opening.letterBody || (
                    canEdit ? (
                      <span className="text-[#7A6A58]">
                        Clique em &ldquo;Editar carta&rdquo; para escrever sua mensagem de abertura.
                      </span>
                    ) : null
                  )}
                </div>

                {opening.letterSignature ? (
                  <div className="mt-10 flex flex-col items-end border-t border-[#9C7A3C]/20 pt-6">
                    <p className="font-serif text-2xl italic text-[#2B2118]">
                      {opening.letterSignature}
                    </p>
                  </div>
                ) : (
                  canEdit && (
                    <div className="mt-10 flex flex-col items-end border-t border-[#9C7A3C]/20 pt-6">
                      <p className="font-serif text-base italic text-[#7A6A58]">
                        Assinatura editável ao editar a carta
                      </p>
                    </div>
                  )
                )}
              </>
            ) : (
              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="opening-letter-title"
                    className="mb-1.5 block text-xs font-medium text-[#5C4B3B]"
                  >
                    Título da carta
                  </label>
                  <input
                    id="opening-letter-title"
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-4 py-2.5 font-serif text-2xl text-[#2B2118] focus:border-[#9C7A3C] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="opening-letter-body"
                    className="mb-1.5 block text-xs font-medium text-[#5C4B3B]"
                  >
                    Mensagem personalizada
                  </label>
                  <textarea
                    id="opening-letter-body"
                    rows={8}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    placeholder="Escreva ou substitua toda a mensagem de abertura..."
                    className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-4 py-3 font-serif text-xl italic leading-relaxed text-[#2B2118] focus:border-[#9C7A3C] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="opening-letter-sig"
                    className="mb-1.5 block text-xs font-medium text-[#5C4B3B]"
                  >
                    Assinatura (opcional)
                  </label>
                  <input
                    id="opening-letter-sig"
                    type="text"
                    value={draftSignature}
                    onChange={(e) => setDraftSignature(e.target.value)}
                    placeholder="Com todo o meu carinho..."
                    className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-4 py-2.5 font-serif text-lg italic text-[#2B2118] focus:border-[#9C7A3C] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Continue CTA */}
        {!hideChrome && (<div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onContinue}
            className="flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#2B2118] px-8 py-3 text-sm font-medium text-[#FCF8EF] shadow-lg transition-all hover:bg-[#3F3124] hover:shadow-xl"
          >
            <span>Entrar nas nossas memórias</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>)}
      </div>
    </main>
  );
}

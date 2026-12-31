import React, { useState } from 'react';
import { ArrowRight, Check, Pencil, RotateCcw } from 'lucide-react';
import { AppSection, GiftDigit } from '../types/memory';

interface Gifts2027ViewProps {
  gifts: GiftDigit[];
  canEdit?: boolean;
  hideChrome?: boolean;
  onUpdateGift?: (id: string, patch: Partial<GiftDigit>) => void;
  onNavigate: (section: AppSection) => void;
}

const GIFT_TYPES: GiftDigit['type'][] = [
  'Promessa',
  'Desejo',
  'Experiência',
  'Mensagem',
];

export function Gifts2027View({
  gifts,
  canEdit = false,
  hideChrome = false,
  onUpdateGift,
  onNavigate,
}: Gifts2027ViewProps) {
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [draftType, setDraftType] = useState<GiftDigit['type']>('Promessa');

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openEdit = (gift: GiftDigit, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canEdit) return;
    setDraftTitle(gift.title);
    setDraftMessage(gift.message);
    setDraftType(gift.type);
    setEditingId(gift.id);
    if (!revealedIds.includes(gift.id)) {
      setRevealedIds((prev) => [...prev, gift.id]);
    }
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !onUpdateGift || !editingId) return;
    onUpdateGift(editingId, {
      title: draftTitle.trim() || 'Para 2027',
      message: draftMessage,
      type: draftType,
    });
    setEditingId(null);
  };

  return (
    <section className="min-h-[calc(100vh-3.5rem)] w-full overflow-x-hidden bg-[radial-gradient(circle_at_top,#393313_0%,#1C170B_55%,#141007_100%)] px-4 py-14 pb-28 text-[#FCF8EF] sm:px-6 md:pb-20">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-[#D49651]">
            Quatro presentes para o próximo ano
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium sm:text-6xl">
            GIFTS —{' '}
            <span className="italic text-[#F2CB91]">Nothing new, just us</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#FCF8EF]/80 sm:text-base">
            Toque em cada número tridimensional de 2027 para virar e revelar uma
            promessa, desejo, experiência ou mensagem{' '}
            {canEdit ? 'editável.' : 'especial.'}
          </p>
        </div>

        {/* Interactive 3D Sculpted Numerals 2 · 0 · 2 · 7 */}
        <div className="perspective-stage mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {gifts.map((gift, idx) => {
            const isFlipped = revealedIds.includes(gift.id);
            const isEditing = editingId === gift.id;

            return (
              <div key={gift.id} className="perspective-stage h-[340px] w-full">
                <div
                  className={`digit-3d-wrap relative h-full w-full ${
                    isFlipped ? 'digit-3d-flipped' : ''
                  }`}
                >
                  {/* FRONT: Tactile 3D extruded golden numeral */}
                  <button
                    type="button"
                    onClick={() => toggleReveal(gift.id)}
                    aria-label={`Revelar número ${gift.digit} (${gift.label})`}
                    className="digit-3d-face group absolute inset-0 flex h-full w-full flex-col items-center justify-between rounded-2xl border border-[#D49651]/40 bg-gradient-to-b from-[#3B3014] via-[#2A220E] to-[#1A1509] p-6 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.75)] transition-transform duration-300 hover:-translate-y-1 hover:border-[#F2CB91]/70"
                  >
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D49651]">
                      {gift.type} · 0{idx + 1}
                    </span>

                    <span
                      className="digit-extrude lining-nums tabular-nums select-none font-serif text-[144px] font-bold leading-none text-[#F2CB91] transition-transform duration-500 group-hover:scale-105"
                      aria-hidden="true"
                    >
                      {gift.digit}
                    </span>

                    <span className="text-xs font-medium tracking-wide text-[#FCF8EF]/75 group-hover:text-[#FCF8EF]">
                      Toque para revelar
                    </span>
                  </button>

                  {/* BACK: Revealed editable 2027 message */}
                  <div className="digit-3d-face digit-3d-back absolute inset-0 flex h-full w-full flex-col justify-between rounded-2xl border border-[#F2CB91]/50 bg-[#F6EFE2] p-6 text-[#2B2118] shadow-[0_24px_48px_-16px_rgba(0,0,0,0.75)]">
                    {!isEditing ? (
                      <>
                        <div>
                          <div className="flex items-center justify-between border-b border-[#9C7A3C]/25 pb-3">
                            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C7A3C]">
                              {gift.digit} · {gift.type}
                            </span>
                            <div className="flex items-center gap-1">
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={(e) => openEdit(gift, e)}
                                  aria-label={`Editar mensagem do número ${gift.digit}`}
                                  className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md text-[#5C4B3B] hover:bg-[#EBE0CA]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleReveal(gift.id)}
                                aria-label={`Fechar número ${gift.digit}`}
                                className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md text-[#5C4B3B] hover:bg-[#EBE0CA]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <h2 className="mt-4 font-serif text-xl font-semibold leading-snug text-[#2B2118]">
                            {gift.title}
                          </h2>

                          <p className="mt-3 max-h-[160px] overflow-y-auto whitespace-pre-wrap font-serif text-lg italic leading-relaxed text-[#4A3B2D]">
                            {gift.message.trim()
                              ? gift.message
                              : canEdit
                                ? 'Clique no ícone de lápis para escrever sua mensagem real para 2027.'
                                : 'Uma mensagem especial guardada para 2027.'}
                          </p>
                        </div>

                        <p className="pt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#9C7A3C]">
                          Guardado para 2027
                        </p>
                      </>
                    ) : (
                      <form onSubmit={saveEdit} className="flex h-full flex-col justify-between gap-2">
                        <div className="space-y-2.5">
                          <select
                            value={draftType}
                            onChange={(e) =>
                              setDraftType(e.target.value as GiftDigit['type'])
                            }
                            aria-label="Tipo da mensagem"
                            className="w-full rounded-md border border-[#9C7A3C]/40 bg-[#FCF8EF] px-2.5 py-1.5 text-xs text-[#2B2118]"
                          >
                            {GIFT_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            placeholder="Título curto"
                            className="w-full rounded-md border border-[#9C7A3C]/40 bg-[#FCF8EF] px-2.5 py-1.5 text-xs font-medium text-[#2B2118]"
                          />
                          <textarea
                            rows={6}
                            value={draftMessage}
                            onChange={(e) => setDraftMessage(e.target.value)}
                            placeholder="Escreva sua promessa, desejo ou mensagem..."
                            className="w-full resize-none rounded-md border border-[#9C7A3C]/40 bg-[#FCF8EF] px-2.5 py-2 font-serif text-sm italic text-[#2B2118]"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-[36px] rounded px-2.5 text-xs text-[#5C4B3B]"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="flex min-h-[36px] items-center gap-1 rounded bg-[#2B2118] px-3 text-xs font-medium text-[#FCF8EF]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Salvar</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Utility actions */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() =>
              setRevealedIds(
                revealedIds.length === gifts.length
                  ? []
                  : gifts.map((g) => g.id)
              )
            }
            className="min-h-[44px] rounded-full border border-[#D49651]/40 px-5 py-2 text-xs font-medium text-[#F2CB91] transition-colors hover:bg-[#393313]"
          >
            {revealedIds.length === gifts.length
              ? 'Virar todos de volta'
              : 'Revelar todos os números'}
          </button>

          {!hideChrome && (<button
            type="button"
            onClick={() => onNavigate('final-letter')}
            className="flex min-h-[48px] items-center gap-2 rounded-full bg-[#D49651] px-7 py-2.5 text-sm font-semibold text-[#201B0D] transition-colors hover:bg-[#F2CB91]"
          >
            <span>Ler carta final</span>
            <ArrowRight className="h-4 w-4" />
          </button>)}
        </div>
      </div>
    </section>
  );
}

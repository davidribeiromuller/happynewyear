import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ASSET_BACKGROUNDS } from '../data/defaults';
import { FinalLetterConfig, GiftData, MusicConfig } from '../types/memory';
import { validateImportedGiftData } from '../utils/logic';
import { downloadGiftBackup } from '../utils/storage';
import { MediaInput } from './MediaInput';
import { MusicPlayer } from './MusicPlayer';

interface FinalLetterViewProps {
  data: GiftData;
  canEdit?: boolean;
  adminToken?: string | null;
  onUpdateLetter?: (patch: Partial<FinalLetterConfig>) => void;
  onUpdateMusic?: (patch: Partial<MusicConfig>) => void;
  onImportBackup?: (imported: GiftData) => void;
}

export function FinalLetterView({
  data,
  canEdit = false,
  adminToken = null,
  onUpdateLetter,
  onUpdateMusic,
  onImportBackup,
}: FinalLetterViewProps) {
  const { finalLetter, music } = data;
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(finalLetter.title);
  const [draftDate, setDraftDate] = useState(finalLetter.date);
  const [draftBody, setDraftBody] = useState(finalLetter.body);
  const [draftSignature, setDraftSignature] = useState(finalLetter.signature);
  const [draftPhotoCaption, setDraftPhotoCaption] = useState(
    finalLetter.photoCaption
  );
  const [backupFeedback, setBackupFeedback] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    if (!canEdit) return;
    setDraftTitle(finalLetter.title);
    setDraftDate(finalLetter.date);
    setDraftBody(finalLetter.body);
    setDraftSignature(finalLetter.signature);
    setDraftPhotoCaption(finalLetter.photoCaption);
    setEditing(true);
  };

  const handleSave = () => {
    if (!canEdit || !onUpdateLetter) return;
    onUpdateLetter({
      title: draftTitle.trim() || 'Happy New Year, My Love!',
      date: draftDate.trim(),
      body: draftBody,
      signature: draftSignature.trim(),
      photoCaption: draftPhotoCaption.trim(),
    });
    setEditing(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canEdit || !onImportBackup) return;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateImportedGiftData(parsed);
      if (!valid) {
        setBackupFeedback('Este arquivo não é um backup válido deste presente.');
        return;
      }
      onImportBackup(valid);
      setBackupFeedback('Backup importado com sucesso.');
    } catch {
      setBackupFeedback('Não foi possível ler o arquivo de backup.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <section className="relative min-h-[calc(100vh-3.5rem)] w-full overflow-x-hidden bg-[#EAE0CE] px-4 py-12 pb-28 text-[#2B2118] md:pb-20">
      <img
        src={ASSET_BACKGROUNDS.vintagePaper}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(252,248,239,0.5)_0%,rgba(43,33,24,0.22)_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-3xl space-y-8">
        {/* Music Player integrated into the closing experience */}
        <MusicPlayer
          music={music}
          canEdit={canEdit}
          adminToken={adminToken}
          onUpdate={onUpdateMusic}
        />

        {/* Edit controls (admin only) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#7D6336]">
            Carta final · Encerramento de 2026
          </span>
          {canEdit &&
            (!editing ? (
              <button
                type="button"
                onClick={startEdit}
                className="flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#9C7A3C]/45 bg-[#FCF8EF]/90 px-4 py-2 text-xs font-medium text-[#2B2118] hover:bg-[#FCF8EF]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#9C7A3C]" />
                <span>Editar carta final</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="flex min-h-[42px] items-center gap-1 rounded-lg px-3 py-2 text-xs text-[#5C4B3B] hover:bg-[#FCF8EF]/60"
                >
                  <X className="h-4 w-4" />
                  <span>Cancelar</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#2B2118] px-4 py-2 text-xs font-medium text-[#FCF8EF] hover:bg-[#3F3124]"
                >
                  <Check className="h-4 w-4" />
                  <span>Salvar carta</span>
                </button>
              </div>
            ))}
        </div>

        {/* Handwritten heirloom letter */}
        <article className="rounded-sm border border-[#9C7A3C]/45 bg-[#F8F1E4] p-3 shadow-[0_28px_65px_-22px_rgba(43,33,24,0.38)] sm:p-5">
          <div className="vintage-grain border border-[#9C7A3C]/30 px-6 py-10 sm:px-12 sm:py-16">
            {!editing ? (
              <>
                <p className="font-mono text-xs text-[#7D6336]">
                  {finalLetter.date || '31 de dezembro de 2026'}
                </p>

                <h1 className="mt-3 font-serif text-4xl font-medium leading-tight text-[#2B2118] sm:text-5xl">
                  {finalLetter.title}
                </h1>

                {/* Special optional photo slot */}
                {(finalLetter.photoSrc || canEdit) && (
                  <div className="mt-8">
                    {finalLetter.photoSrc ? (
                      <figure className="mx-auto max-w-md rounded-sm bg-[#FCF8EF] p-3 pb-5 shadow-md">
                        <div className="relative">
                          <img
                            src={finalLetter.photoSrc}
                            alt={finalLetter.photoCaption || 'Fotografia especial'}
                            referrerPolicy="no-referrer"
                            className="max-h-96 w-full object-cover"
                          />
                          {canEdit && onUpdateLetter && (
                            <button
                              type="button"
                              onClick={() => onUpdateLetter({ photoSrc: '' })}
                              aria-label="Remover fotografia especial"
                              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-[#6B2737]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        {finalLetter.photoCaption && (
                          <figcaption className="mt-3 text-center font-serif text-base italic text-[#5C4B3B]">
                            {finalLetter.photoCaption}
                          </figcaption>
                        )}
                      </figure>
                    ) : (
                      canEdit &&
                      onUpdateLetter && (
                        <div className="rounded-xl border border-dashed border-[#9C7A3C]/40 bg-[#FCF8EF]/55 p-6 text-center">
                          <p className="mb-3 font-serif text-base italic text-[#5C4B3B]">
                            Espaço opcional para uma fotografia especial de encerramento.
                          </p>
                          <div className="flex justify-center">
                            <MediaInput
                              theme="parchment"
                              adminToken={adminToken}
                              allowVideo={false}
                              label="Adicionar fotografia especial"
                              onAdd={(m) =>
                                onUpdateLetter({
                                  photoSrc: m.src,
                                  photoCaption: m.caption || finalLetter.photoCaption,
                                })
                              }
                            />
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}

                <div className="letter-lines mt-10 min-h-[252px] whitespace-pre-wrap font-serif text-xl italic leading-[36px] text-[#3B2E22] sm:text-2xl sm:leading-[36px]">
                  {finalLetter.body.trim() ? (
                    finalLetter.body
                  ) : (
                    <span className="text-[#7A6A58]">
                      {canEdit
                        ? 'Espaço reservado para sua carta final sobre o encerramento de 2026, o que viveram juntos e os desejos para 2027. Clique em “Editar carta final” para escrever suas próprias palavras.'
                        : 'A mensagem final de encerramento de 2026 aparecerá aqui.'}
                    </span>
                  )}
                </div>

                {finalLetter.signature ? (
                  <div className="mt-12 flex flex-col items-end border-t border-[#9C7A3C]/25 pt-6">
                    <p className="font-serif text-3xl italic text-[#2B2118]">
                      {finalLetter.signature}
                    </p>
                  </div>
                ) : (
                  canEdit && (
                    <div className="mt-12 flex flex-col items-end border-t border-[#9C7A3C]/25 pt-6">
                      <p className="font-serif text-base italic text-[#7A6A58]">
                        Sua assinatura aparecerá aqui
                      </p>
                    </div>
                  )
                )}
              </>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5C4B3B]">
                      Título
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-3 py-2 font-serif text-xl text-[#2B2118]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#5C4B3B]">
                      Data
                    </label>
                    <input
                      type="text"
                      value={draftDate}
                      onChange={(e) => setDraftDate(e.target.value)}
                      placeholder="31 de dezembro de 2026"
                      className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-3 py-2 text-sm text-[#2B2118]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C4B3B]">
                    Legenda da fotografia especial (opcional)
                  </label>
                  <input
                    type="text"
                    value={draftPhotoCaption}
                    onChange={(e) => setDraftPhotoCaption(e.target.value)}
                    className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-3 py-2 text-sm text-[#2B2118]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C4B3B]">
                    Texto da carta final
                  </label>
                  <textarea
                    rows={10}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    placeholder="Escreva uma mensagem pessoal encerrando 2026 e celebrando 2027..."
                    className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-4 py-3 font-serif text-xl italic leading-relaxed text-[#2B2118]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5C4B3B]">
                    Assinatura
                  </label>
                  <input
                    type="text"
                    value={draftSignature}
                    onChange={(e) => setDraftSignature(e.target.value)}
                    placeholder="Com amor..."
                    className="w-full rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-3 py-2 font-serif text-xl italic text-[#2B2118]"
                  />
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Backup & Preservation strip (strictly admin only — hidden from visitors) */}
        {canEdit && (
          <footer className="rounded-xl border border-[#9C7A3C]/30 bg-[#FCF8EF]/80 p-5 text-[#2B2118]">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7D6336]">
                  Preservação do presente
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5C4B3B]">
                  As alterações autorizadas ficam salvas no servidor. Você também
                  pode exportar ou importar uma cópia de segurança em JSON.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    downloadGiftBackup(data);
                    setBackupFeedback('Backup baixado com sucesso.');
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#9C7A3C]/45 bg-[#EBE0CA]/70 px-3.5 py-2 text-xs font-medium text-[#2B2118] hover:bg-[#EBE0CA]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exportar backup</span>
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#2B2118] px-3.5 py-2 text-xs font-medium text-[#FCF8EF] hover:bg-[#3F3124]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Importar backup</span>
                </button>
              </div>
            </div>
            {backupFeedback && (
              <p className="mt-3 text-xs font-medium text-[#6B5439]">
                {backupFeedback}
              </p>
            )}
          </footer>
        )}
      </div>
    </section>
  );
}

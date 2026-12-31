import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import {
  createGift2027,
  deleteGift2027,
  saveGift2027,
  upsertSiteContentEntries,
  upsertSiteSettings,
  type AdminSnapshot,
  type Gift2027Row,
} from '../../../lib/giftRepository';
import { removeStorageFileIfOwned, resolveStoragePublicUrl } from '../../../lib/supabaseStorage';
import { computeWrappedStats } from '../../../utils/logic';
import { AdminConfirmModal } from '../AdminConfirmModal';
import { AdminMediaUploader } from '../AdminMediaUploader';

interface CommonProps {
  snapshot: AdminSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

function getContentValue(snapshot: AdminSnapshot, key: string, fallback = ''): string {
  return snapshot.siteContent.find((r) => r.content_key === key)?.content ?? fallback;
}

function getSettingValue(snapshot: AdminSnapshot, key: string, fallback = ''): string {
  return snapshot.siteSettings.find((r) => r.setting_key === key)?.setting_value ?? fallback;
}

// -----------------------------------------------------------------------------
// 1. Cartas e mensagens (Abertura + Carta inicial + Carta final)
// -----------------------------------------------------------------------------
export function LettersManager({ snapshot, onRefresh, onNotify }: CommonProps) {
  const [headline, setHeadline] = useState(getContentValue(snapshot, 'opening_headline', 'Happy New Year'));
  const [subtitle, setSubtitle] = useState(getContentValue(snapshot, 'opening_subtitle'));
  const [openTitle, setOpenTitle] = useState(getContentValue(snapshot, 'opening_letter_title', 'Happy New Year, My Love!'));
  const [openBody, setOpenBody] = useState(getContentValue(snapshot, 'opening_letter_body'));
  const [openSig, setOpenSig] = useState(getContentValue(snapshot, 'opening_letter_signature'));

  const [finalTitle, setFinalTitle] = useState(getContentValue(snapshot, 'final_letter_title', 'Happy New Year, My Love!'));
  const [finalDate, setFinalDate] = useState(getContentValue(snapshot, 'final_letter_date', '31 de dezembro de 2026'));
  const [finalBody, setFinalBody] = useState(getContentValue(snapshot, 'final_letter_body'));
  const [finalSig, setFinalSig] = useState(getContentValue(snapshot, 'final_letter_signature'));
  const [finalPhotoPath, setFinalPhotoPath] = useState(getContentValue(snapshot, 'final_letter_photo_path'));
  const [finalPhotoCaption, setFinalPhotoCaption] = useState(getContentValue(snapshot, 'final_letter_photo_caption'));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHeadline(getContentValue(snapshot, 'opening_headline', 'Happy New Year'));
    setSubtitle(getContentValue(snapshot, 'opening_subtitle'));
    setOpenTitle(getContentValue(snapshot, 'opening_letter_title', 'Happy New Year, My Love!'));
    setOpenBody(getContentValue(snapshot, 'opening_letter_body'));
    setOpenSig(getContentValue(snapshot, 'opening_letter_signature'));
    setFinalTitle(getContentValue(snapshot, 'final_letter_title', 'Happy New Year, My Love!'));
    setFinalDate(getContentValue(snapshot, 'final_letter_date', '31 de dezembro de 2026'));
    setFinalBody(getContentValue(snapshot, 'final_letter_body'));
    setFinalSig(getContentValue(snapshot, 'final_letter_signature'));
    setFinalPhotoPath(getContentValue(snapshot, 'final_letter_photo_path'));
    setFinalPhotoCaption(getContentValue(snapshot, 'final_letter_photo_caption'));
  }, [snapshot.siteContent]);

  const handleSave = async () => {
    const previousPhotoPath = getContentValue(snapshot, 'final_letter_photo_path');
    setSaving(true);
    try {
      await upsertSiteContentEntries([
        { content_key: 'opening_headline', title: 'Título da tela inicial', content: headline },
        { content_key: 'opening_subtitle', title: 'Subtítulo da tela inicial', content: subtitle },
        { content_key: 'opening_letter_title', title: 'Título da carta inicial', content: openTitle },
        { content_key: 'opening_letter_body', title: 'Texto da carta inicial', content: openBody },
        { content_key: 'opening_letter_signature', title: 'Assinatura da carta inicial', content: openSig },
        { content_key: 'final_letter_title', title: 'Título da carta final', content: finalTitle },
        { content_key: 'final_letter_date', title: 'Data da carta final', content: finalDate },
        { content_key: 'final_letter_body', title: 'Texto da carta final', content: finalBody },
        { content_key: 'final_letter_signature', title: 'Assinatura da carta final', content: finalSig },
        { content_key: 'final_letter_photo_path', title: 'Foto da carta final', content: finalPhotoPath },
        { content_key: 'final_letter_photo_caption', title: 'Legenda da foto da carta final', content: finalPhotoCaption },
      ]);
      // Keep the previous object available until the database save succeeds.
      if (previousPhotoPath && previousPhotoPath !== finalPhotoPath) {
        await removeStorageFileIfOwned(previousPhotoPath, 'decorations');
      }
      await onRefresh();
      onNotify('Cartas e textos de abertura salvos no Supabase.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar cartas.', true);
    } finally {
      setSaving(false);
    }
  };

  const replaceFinalPhoto = (newPath: string) => {
    setFinalPhotoPath(newPath);
  };

  const clearFinalPhoto = () => {
    setFinalPhotoPath('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Cartas e mensagens</h2>
          <p className="text-xs text-slate-400">
            Edite a tela de abertura, a carta inicial e a carta final.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Salvando...' : 'Salvar cartas'}
        </button>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <h3 className="text-sm font-semibold text-white">Tela inicial e carta de abertura</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Título da tela inicial</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Subtítulo / período</label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Título da carta inicial</label>
            <input
              type="text"
              value={openTitle}
              onChange={(e) => setOpenTitle(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Assinatura</label>
            <input
              type="text"
              value={openSig}
              onChange={(e) => setOpenSig(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Mensagem da carta inicial</label>
          <textarea
            rows={4}
            value={openBody}
            onChange={(e) => setOpenBody(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <h3 className="text-sm font-semibold text-white">Carta final</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Título</label>
            <input
              type="text"
              value={finalTitle}
              onChange={(e) => setFinalTitle(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Data</label>
            <input
              type="text"
              value={finalDate}
              onChange={(e) => setFinalDate(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Assinatura</label>
            <input
              type="text"
              value={finalSig}
              onChange={(e) => setFinalSig(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Texto completo</label>
          <textarea
            rows={7}
            value={finalBody}
            onChange={(e) => setFinalBody(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-[#0F1115] p-4">
          <p className="text-xs font-medium text-slate-300">Fotografia especial da carta final</p>
          <AdminMediaUploader
            bucket="decorations"
            folder="letters"
            accept="image/*"
            expectedKind="image"
            label="Enviar foto especial"
            onUploaded={(files) => {
              if (files[0]) void replaceFinalPhoto(files[0].path);
            }}
            onExternalUrl={(url) => void replaceFinalPhoto(url)}
          />
          {finalPhotoPath && (
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={resolveStoragePublicUrl('decorations', finalPhotoPath)}
                alt="Foto da carta final"
                className="h-24 w-24 rounded-lg border border-white/10 object-cover"
              />
              <button
                type="button"
                onClick={() => void clearFinalPhoto()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover foto
              </button>
            </div>
          )}
          <input
            type="text"
            value={finalPhotoCaption}
            onChange={(e) => setFinalPhotoCaption(e.target.value)}
            placeholder="Legenda da fotografia..."
            className="w-full rounded-lg border border-white/15 bg-[#171A21] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 2. Wrapped 2026
// -----------------------------------------------------------------------------
export function WrappedManager({ snapshot, onRefresh, onNotify }: CommonProps) {
  const stats = computeWrappedStats(snapshot.giftData);
  const [favoriteMoments, setFavoriteMoments] = useState(getContentValue(snapshot, 'wrapped_favorite_moments'));
  const [importantDates, setImportantDates] = useState(getContentValue(snapshot, 'wrapped_important_dates'));
  const [specialSongs, setSpecialSongs] = useState(getContentValue(snapshot, 'wrapped_special_songs'));
  const [definingExp, setDefiningExp] = useState(getContentValue(snapshot, 'wrapped_defining_experiences'));
  const [closingWord, setClosingWord] = useState(getContentValue(snapshot, 'wrapped_closing_word'));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFavoriteMoments(getContentValue(snapshot, 'wrapped_favorite_moments'));
    setImportantDates(getContentValue(snapshot, 'wrapped_important_dates'));
    setSpecialSongs(getContentValue(snapshot, 'wrapped_special_songs'));
    setDefiningExp(getContentValue(snapshot, 'wrapped_defining_experiences'));
    setClosingWord(getContentValue(snapshot, 'wrapped_closing_word'));
  }, [snapshot.siteContent]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await upsertSiteContentEntries([
        { content_key: 'wrapped_favorite_moments', title: 'Momentos favoritos (Wrapped)', content: favoriteMoments },
        { content_key: 'wrapped_important_dates', title: 'Datas importantes (Wrapped)', content: importantDates },
        { content_key: 'wrapped_special_songs', title: 'Músicas especiais (Wrapped)', content: specialSongs },
        { content_key: 'wrapped_defining_experiences', title: 'Experiências marcantes (Wrapped)', content: definingExp },
        { content_key: 'wrapped_closing_word', title: 'Palavra final do ano (Wrapped)', content: closingWord },
      ]);
      await onRefresh();
      onNotify('Textos do Wrapped 2026 salvos.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar Wrapped.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Wrapped 2026</h2>
          <p className="text-xs text-slate-400">
            Os números são calculados automaticamente a partir dos registros reais do banco.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Salvando...' : 'Salvar Wrapped'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Lembranças', value: stats.memoriesCount },
          { label: 'Fotos', value: stats.photosCount },
          { label: 'Vídeos', value: stats.videosCount },
          { label: 'Presentes 2027 prontos', value: stats.giftsRevealedReadyCount },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/10 bg-[#171A21] p-4"
          >
            <p className="text-2xl font-semibold text-amber-300">{item.value}</p>
            <p className="mt-1 text-xs text-slate-400">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <div>
          <label className="mb-1 block text-xs text-slate-300">Momentos favoritos</label>
          <textarea
            rows={3}
            value={favoriteMoments}
            onChange={(e) => setFavoriteMoments(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Datas importantes</label>
          <textarea
            rows={3}
            value={importantDates}
            onChange={(e) => setImportantDates(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Músicas especiais</label>
          <textarea
            rows={3}
            value={specialSongs}
            onChange={(e) => setSpecialSongs(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Experiências marcantes</label>
          <textarea
            rows={3}
            value={definingExp}
            onChange={(e) => setDefiningExp(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Palavra de encerramento do ano</label>
          <input
            type="text"
            value={closingWord}
            onChange={(e) => setClosingWord(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 3. Presentes 2027 (2 · 0 · 2 · 7)
// -----------------------------------------------------------------------------
export function GiftsManager({ snapshot, onRefresh, onNotify }: CommonProps) {
  const [drafts, setDrafts] = useState<Gift2027Row[]>(snapshot.gifts);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Gift2027Row | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setDrafts([...snapshot.gifts].sort((a, b) => a.number_position - b.number_position));
  }, [snapshot.gifts]);

  const updateField = (id: string, patch: Partial<Gift2027Row>) => {
    setDrafts((prev) => prev.map((gift) => gift.id === id ? { ...gift, ...patch } : gift));
  };

  const openNew = () => {
    const position = Math.max(-1, ...drafts.map((gift) => gift.number_position)) + 1;
    setDrafts((current) => [
      ...current,
      {
        id: `new-${Date.now()}`,
        number_position: position,
        digit: '✦',
        label: 'Nova mensagem',
        gift_type: 'Mensagem',
        title: '',
        message: '',
        display_order: position,
        is_published: true,
        updated_at: new Date().toISOString(),
      },
    ]);
  };

  const handleSave = async (row: Gift2027Row) => {
    setSavingId(row.id);
    try {
      if (row.id.startsWith('new-')) {
        await createGift2027({
          number_position: row.number_position,
          digit: row.digit || '✦',
          label: row.label,
          gift_type: row.gift_type,
          title: row.title,
          message: row.message,
          display_order: row.display_order,
          is_published: row.is_published,
        });
      } else {
        await saveGift2027({
          id: row.id,
          gift_type: row.gift_type,
          title: row.title,
          message: row.message,
          is_published: row.is_published,
        });
      }
      await onRefresh();
      onNotify(row.id.startsWith('new-') ? 'Nova mensagem de 2027 criada.' : 'Mensagem de 2027 salva.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar presente.', true);
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGift2027(deleteTarget.id);
      setDeleteTarget(null);
      await onRefresh();
      onNotify('Mensagem adicional removida.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir mensagem.', true);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Presentes 2027</h2>
          <p className="text-xs text-slate-400">
            Edite as quatro mensagens iniciais ou crie novas promessas, desejos e recordações.
          </p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400">
          <Plus className="h-4 w-4" />Nova mensagem
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {drafts.map((row) => {
          const isNew = row.id.startsWith('new-');
          const canDelete = isNew || row.number_position >= 4;
          return (
            <div key={row.id} className="space-y-3 rounded-2xl border border-white/10 bg-[#171A21] p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 font-serif text-2xl text-amber-300">{row.digit}</span>
                  <div>
                    <p className="text-sm font-medium text-white">{row.label || 'Mensagem'}</p>
                    <p className="text-[11px] text-slate-400">Posição {row.number_position + 1}{isNew ? ' · rascunho' : ''}</p>
                  </div>
                </div>
                <select value={row.gift_type} onChange={(event) => updateField(row.id, { gift_type: event.target.value as Gift2027Row['gift_type'] })} className="rounded-lg border border-white/15 bg-[#0F1115] px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none">
                  <option value="Promessa">Promessa</option>
                  <option value="Desejo">Desejo</option>
                  <option value="Experiência">Experiência</option>
                  <option value="Mensagem">Mensagem</option>
                </select>
              </div>

              <input type="text" value={row.title} onChange={(event) => updateField(row.id, { title: event.target.value })} placeholder="Título" className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none" />
              <textarea rows={4} value={row.message} onChange={(event) => updateField(row.id, { message: event.target.value })} placeholder="Escreva a mensagem guardada para 2027..." className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none" />
              <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={row.is_published} onChange={(event) => updateField(row.id, { is_published: event.target.checked })} className="h-4 w-4 accent-amber-500" />
                Visível para visitantes
              </label>
              <div className="flex flex-wrap justify-end gap-2">
                {canDelete && <button type="button" onClick={() => isNew ? setDrafts((current) => current.filter((gift) => gift.id !== row.id)) : setDeleteTarget(row)} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"><Trash2 className="h-3.5 w-3.5" />Remover</button>}
                <button type="button" onClick={() => void handleSave(row)} disabled={savingId === row.id} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50">
                  <Save className="h-3.5 w-3.5" />{savingId === row.id ? 'Salvando...' : isNew ? 'Criar mensagem' : 'Salvar mensagem'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Excluir mensagem adicional"
        description={`Deseja excluir "${deleteTarget?.title || 'mensagem sem título'}"? As quatro mensagens iniciais serão preservadas.`}
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// -----------------------------------------------------------------------------
// 4. Música ambiente e configurações (NUNCA armazena segredos)
// -----------------------------------------------------------------------------
export function SettingsManager({ snapshot, onRefresh, onNotify }: CommonProps) {
  const [experienceName, setExperienceName] = useState(getSettingValue(snapshot, 'experience_name', 'Happy New Year 2027'));
  const [youtubeMainId, setYoutubeMainId] = useState(getSettingValue(snapshot, 'music_youtube_id', '6HvJnBpplPc'));
  const [youtubeFinalId, setYoutubeFinalId] = useState(getSettingValue(snapshot, 'final_music_youtube_id', 'Sj8Tug54Hts'));
  const [musicTitle, setMusicTitle] = useState(getSettingValue(snapshot, 'music_title'));
  const [musicArtist, setMusicArtist] = useState(getSettingValue(snapshot, 'music_artist'));
  const [musicCoverPath, setMusicCoverPath] = useState(getSettingValue(snapshot, 'music_cover_path'));
  const [musicAudioPath, setMusicAudioPath] = useState(getSettingValue(snapshot, 'music_audio_path'));
  const [chapterOrder, setChapterOrder] = useState(snapshot.giftData.presentation.chapterOrder);
  const [presentationPublished, setPresentationPublished] = useState(snapshot.giftData.presentation.published);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setExperienceName(getSettingValue(snapshot, 'experience_name', 'Happy New Year 2027'));
    setYoutubeMainId(getSettingValue(snapshot, 'music_youtube_id', '6HvJnBpplPc'));
    setYoutubeFinalId(getSettingValue(snapshot, 'final_music_youtube_id', 'Sj8Tug54Hts'));
    setMusicTitle(getSettingValue(snapshot, 'music_title'));
    setMusicArtist(getSettingValue(snapshot, 'music_artist'));
    setMusicCoverPath(getSettingValue(snapshot, 'music_cover_path'));
    setMusicAudioPath(getSettingValue(snapshot, 'music_audio_path'));
  }, [snapshot.siteSettings]);

  useEffect(() => {
    setChapterOrder(snapshot.giftData.presentation.chapterOrder);
    setPresentationPublished(snapshot.giftData.presentation.published);
  }, [snapshot.giftData.presentation]);

  const moveChapter = (index: number, delta: number) => {
    const destination = index + delta;
    if (destination < 0 || destination >= chapterOrder.length) return;
    const next = [...chapterOrder];
    const [moved] = next.splice(index, 1);
    next.splice(destination, 0, moved);
    setChapterOrder(next);
  };

  const handleSave = async () => {
    const previousAudioPath = getSettingValue(snapshot, 'music_audio_path');
    const previousCoverPath = getSettingValue(snapshot, 'music_cover_path');
    setSaving(true);
    try {
      await upsertSiteSettings([
        { setting_key: 'experience_name', setting_value: experienceName },
        { setting_key: 'music_youtube_id', setting_value: youtubeMainId.trim() },
        { setting_key: 'final_music_youtube_id', setting_value: youtubeFinalId.trim() },
        { setting_key: 'music_title', setting_value: musicTitle },
        { setting_key: 'music_artist', setting_value: musicArtist },
        { setting_key: 'music_cover_path', setting_value: musicCoverPath },
        { setting_key: 'music_audio_path', setting_value: musicAudioPath },
        { setting_key: 'chapter_order', setting_value: JSON.stringify(chapterOrder) },
        { setting_key: 'presentation_published', setting_value: String(presentationPublished) },
      ]);
      // Storage cleanup is deliberately deferred until the settings are saved.
      if (previousAudioPath && previousAudioPath !== musicAudioPath) {
        await removeStorageFileIfOwned(previousAudioPath, 'decorations');
      }
      if (previousCoverPath && previousCoverPath !== musicCoverPath) {
        await removeStorageFileIfOwned(previousCoverPath, 'decorations');
      }
      await onRefresh();
      onNotify('Músicas e configurações salvas no Supabase.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar configurações.', true);
    } finally {
      setSaving(false);
    }
  };

  const replaceAsset = (newPath: string, setter: (val: string) => void) => {
    // Uploads only update the draft. handleSave removes replaced objects after
    // a successful upsert, so a failed save cannot delete the active file.
    setter(newPath);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Música e configurações</h2>
          <p className="text-xs text-slate-400">
            Defina as trilhas da apresentação e os textos gerais. Nunca armazene senhas
            ou chaves nesta seção.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Salvando...' : 'Salvar configurações'}
        </button>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <h3 className="text-sm font-semibold text-white">Identidade da apresentação</h3>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Nome da experiência</label>
          <input
            type="text"
            value={experienceName}
            onChange={(e) => setExperienceName(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Ordem da apresentação</h3>
            <p className="mt-1 text-xs text-slate-400">Reordene os capítulos sem editar código. O envelope inicial permanece como abertura.</p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={presentationPublished}
              onChange={(event) => setPresentationPublished(event.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
            Apresentação publicada
          </label>
        </div>
        <div className="space-y-2">
          {chapterOrder.map((chapterId, index) => {
            const labels: Record<string, string> = {
              opening: 'A carta inicial',
              memories: 'Lembranças',
              wrapped: 'Retrospectiva de 2026',
              gifts: 'Presentes e expectativas de 2027',
              final: 'A carta final',
            };
            return (
              <div key={chapterId} className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0F1115] px-3 py-2">
                <span className="font-mono text-xs text-amber-300">{index + 1}</span>
                <span className="min-w-0 flex-1 text-xs text-slate-200">Capítulo {index + 1} · {labels[chapterId] ?? chapterId}</span>
                <button type="button" onClick={() => moveChapter(index, -1)} disabled={index === 0} aria-label="Subir capítulo" className="rounded p-1.5 text-slate-400 hover:bg-white/10 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => moveChapter(index, 1)} disabled={index === chapterOrder.length - 1} aria-label="Descer capítulo" className="rounded p-1.5 text-slate-400 hover:bg-white/10 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <div>
          <h3 className="text-sm font-semibold text-white">Trilha de fundo (YouTube)</h3>
          <p className="mt-1 text-xs text-slate-400">
            Cole o link do YouTube ou apenas o ID do vídeo. A música da carta final substitui
            automaticamente a trilha ao chegar no último capítulo. O visitante controla reprodução e volume.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Música de fundo (antes da carta final)
            </label>
            <input
              type="text"
              value={youtubeMainId}
              onChange={(e) => setYoutubeMainId(e.target.value)}
              placeholder="https://youtu.be/... ou ID do vídeo"
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <p className="mt-1 font-mono text-[10px] text-slate-500">
              Atual: {youtubeMainId || 'nenhuma'}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Música da carta final
            </label>
            <input
              type="text"
              value={youtubeFinalId}
              onChange={(e) => setYoutubeFinalId(e.target.value)}
              placeholder="https://youtu.be/... ou ID do vídeo"
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <p className="mt-1 font-mono text-[10px] text-slate-500">
              Atual: {youtubeFinalId || 'nenhuma'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <div>
          <h3 className="text-sm font-semibold text-white">Áudio próprio (opcional)</h3>
          <p className="mt-1 text-xs text-slate-400">
            Se enviar um arquivo de áudio, ele substitui a trilha de fundo dos capítulos iniciais. A carta final sempre usa a música final do YouTube quando configurada.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Título da música</label>
            <input
              type="text"
              value={musicTitle}
              onChange={(e) => setMusicTitle(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Artista</label>
            <input
              type="text"
              value={musicArtist}
              onChange={(e) => setMusicArtist(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-white/10 bg-[#0F1115] p-4">
          <p className="text-xs font-medium text-slate-300">Arquivo de áudio (MP3 / OGG / WAV / M4A)</p>
          <AdminMediaUploader
            bucket="decorations"
            folder="music"
            accept="audio/*"
            expectedKind="audio"
            label="Enviar música"
            onUploaded={(files) => {
              if (files[0]) void replaceAsset(files[0].path, setMusicAudioPath);
            }}
            onExternalUrl={(url) => void replaceAsset(url, setMusicAudioPath)}
          />
          {musicAudioPath && (
            <div className="space-y-2 pt-2">
              <audio
                controls
                src={resolveStoragePublicUrl('decorations', musicAudioPath)}
                className="w-full"
              />
              <button
                type="button"
                onClick={() => void replaceAsset('', setMusicAudioPath)}
                className="inline-flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover áudio próprio (voltar ao YouTube)
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-xl border border-white/10 bg-[#0F1115] p-4">
          <p className="text-xs font-medium text-slate-300">Capa opcional da música</p>
          <AdminMediaUploader
            bucket="decorations"
            folder="music"
            accept="image/*"
            expectedKind="image"
            label="Enviar capa"
            onUploaded={(files) => {
              if (files[0]) void replaceAsset(files[0].path, setMusicCoverPath);
            }}
            onExternalUrl={(url) => void replaceAsset(url, setMusicCoverPath)}
          />
          {musicCoverPath && (
            <div className="flex items-center gap-3 pt-1">
              <img
                src={resolveStoragePublicUrl('decorations', musicCoverPath)}
                alt="Capa"
                className="h-16 w-16 rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={() => void replaceAsset('', setMusicCoverPath)}
                className="inline-flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover capa
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

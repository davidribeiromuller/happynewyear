import { useEffect, useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import {
  saveGift2027,
  upsertSiteContentEntries,
  upsertSiteSettings,
  type AdminSnapshot,
  type Gift2027Row,
} from '../../../lib/giftRepository';
import { removeStorageFileIfOwned, resolveStoragePublicUrl } from '../../../lib/supabaseStorage';
import { computeWrappedStats } from '../../../utils/logic';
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
      await onRefresh();
      onNotify('Cartas e textos de abertura salvos no Supabase.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar cartas.', true);
    } finally {
      setSaving(false);
    }
  };

  const replaceFinalPhoto = async (newPath: string) => {
    if (finalPhotoPath && finalPhotoPath !== newPath) {
      await removeStorageFileIfOwned(finalPhotoPath, 'decorations');
    }
    setFinalPhotoPath(newPath);
  };

  const clearFinalPhoto = async () => {
    if (finalPhotoPath) {
      await removeStorageFileIfOwned(finalPhotoPath, 'decorations');
    }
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

  useEffect(() => {
    setDrafts([...snapshot.gifts].sort((a, b) => a.number_position - b.number_position));
  }, [snapshot.gifts]);

  const updateField = (id: string, patch: Partial<Gift2027Row>) => {
    setDrafts((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleSave = async (row: Gift2027Row) => {
    setSavingId(row.id);
    try {
      await saveGift2027({
        id: row.id,
        gift_type: row.gift_type,
        title: row.title,
        message: row.message,
      });
      await onRefresh();
      onNotify(`Mensagem do número ${row.digit} salva.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar presente.', true);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Presentes 2027</h2>
        <p className="text-xs text-slate-400">
          Configure as quatro mensagens reveladas nos cartões tridimensionais 2, 0, 2 e 7.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {drafts.map((row) => (
          <div
            key={row.id}
            className="space-y-3 rounded-2xl border border-white/10 bg-[#171A21] p-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 font-serif text-2xl text-amber-300">
                  {row.digit}
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{row.label}</p>
                  <p className="text-[11px] text-slate-400">Posição {row.number_position + 1}</p>
                </div>
              </div>
              <select
                value={row.gift_type}
                onChange={(e) =>
                  updateField(row.id, {
                    gift_type: e.target.value as Gift2027Row['gift_type'],
                  })
                }
                className="rounded-lg border border-white/15 bg-[#0F1115] px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="Promessa">Promessa</option>
                <option value="Desejo">Desejo</option>
                <option value="Experiência">Experiência</option>
                <option value="Mensagem">Mensagem</option>
              </select>
            </div>

            <input
              type="text"
              value={row.title}
              onChange={(e) => updateField(row.id, { title: e.target.value })}
              placeholder="Título"
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <textarea
              rows={4}
              value={row.message}
              onChange={(e) => updateField(row.id, { message: e.target.value })}
              placeholder="Escreva a mensagem guardada para 2027..."
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleSave(row)}
                disabled={savingId === row.id}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingId === row.id ? 'Salvando...' : 'Salvar número'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 4. Música e configurações (NUNCA armazena segredos)
// -----------------------------------------------------------------------------
export function SettingsManager({ snapshot, onRefresh, onNotify }: CommonProps) {
  const [experienceName, setExperienceName] = useState(getSettingValue(snapshot, 'experience_name', 'Happy New Year 2027'));
  const [publishedUrl, setPublishedUrl] = useState(getSettingValue(snapshot, 'published_url'));
  const [musicTitle, setMusicTitle] = useState(getSettingValue(snapshot, 'music_title'));
  const [musicArtist, setMusicArtist] = useState(getSettingValue(snapshot, 'music_artist'));
  const [musicCoverPath, setMusicCoverPath] = useState(getSettingValue(snapshot, 'music_cover_path'));
  const [musicAudioPath, setMusicAudioPath] = useState(getSettingValue(snapshot, 'music_audio_path'));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setExperienceName(getSettingValue(snapshot, 'experience_name', 'Happy New Year 2027'));
    setPublishedUrl(getSettingValue(snapshot, 'published_url'));
    setMusicTitle(getSettingValue(snapshot, 'music_title'));
    setMusicArtist(getSettingValue(snapshot, 'music_artist'));
    setMusicCoverPath(getSettingValue(snapshot, 'music_cover_path'));
    setMusicAudioPath(getSettingValue(snapshot, 'music_audio_path'));
  }, [snapshot.siteSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await upsertSiteSettings([
        { setting_key: 'experience_name', setting_value: experienceName },
        { setting_key: 'published_url', setting_value: publishedUrl.trim() },
        { setting_key: 'music_title', setting_value: musicTitle },
        { setting_key: 'music_artist', setting_value: musicArtist },
        { setting_key: 'music_cover_path', setting_value: musicCoverPath },
        { setting_key: 'music_audio_path', setting_value: musicAudioPath },
      ]);
      await onRefresh();
      onNotify('Configurações e música salvas no Supabase.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar configurações.', true);
    } finally {
      setSaving(false);
    }
  };

  const replaceAsset = async (
    oldPath: string,
    newPath: string,
    setter: (val: string) => void
  ) => {
    if (oldPath && oldPath !== newPath) {
      await removeStorageFileIfOwned(oldPath, 'decorations');
    }
    setter(newPath);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Música e configurações</h2>
          <p className="text-xs text-slate-400">
            Defina o endereço público do QR Code e a trilha sonora. Nunca armazene senhas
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
        <h3 className="text-sm font-semibold text-white">Identidade pública e QR Code</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Nome da experiência</label>
            <input
              type="text"
              value={experienceName}
              onChange={(e) => setExperienceName(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Endereço publicado (GitHub Pages) para o QR Code
            </label>
            <input
              type="url"
              value={publishedUrl}
              onChange={(e) => setPublishedUrl(e.target.value)}
              placeholder="https://SEU-USUARIO.github.io/SEU-REPOSITORIO/"
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <h3 className="text-sm font-semibold text-white">Trilha sonora (sem autoplay)</h3>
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
              if (files[0]) void replaceAsset(musicAudioPath, files[0].path, setMusicAudioPath);
            }}
            onExternalUrl={(url) => void replaceAsset(musicAudioPath, url, setMusicAudioPath)}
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
                onClick={() => void replaceAsset(musicAudioPath, '', setMusicAudioPath)}
                className="inline-flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover áudio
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
              if (files[0]) void replaceAsset(musicCoverPath, files[0].path, setMusicCoverPath);
            }}
            onExternalUrl={(url) => void replaceAsset(musicCoverPath, url, setMusicCoverPath)}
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
                onClick={() => void replaceAsset(musicCoverPath, '', setMusicCoverPath)}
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

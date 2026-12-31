import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { MEMORY_CATEGORIES, TIMELINE_END_DATE, TIMELINE_START_DATE } from '../../../data/defaults';
import {
  deleteTimelineMemory,
  saveTimelineMemory,
  updateTimelineOrder,
  type TimelineMemoryRow,
} from '../../../lib/giftRepository';
import { removeStorageFileIfOwned, resolveStoragePublicUrl } from '../../../lib/supabaseStorage';
import type { StorageBucket } from '../../../lib/supabaseHelpers';
import type { MemoryFormat } from '../../../types/memory';
import { generateId } from '../../../utils/logic';
import { AdminConfirmModal } from '../AdminConfirmModal';
import { AdminMediaUploader } from '../AdminMediaUploader';

interface TimelineManagerProps {
  items: TimelineMemoryRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

interface DraftState {
  id?: string;
  title: string;
  description: string;
  event_date: string;
  location: string;
  category: string;
  format: MemoryFormat;
  caption: string;
  media: TimelineMemoryRow['media'];
  display_order: number;
  is_published: boolean;
}

const emptyDraft = (order: number): DraftState => ({
  title: '',
  description: '',
  event_date: '',
  location: '',
  category: MEMORY_CATEGORIES[0],
  format: 'journal',
  caption: '',
  media: [],
  display_order: order,
  is_published: true,
});

export function TimelineManager({ items, onRefresh, onNotify }: TimelineManagerProps) {
  const [editing, setEditing] = useState<DraftState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TimelineMemoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openNew = () => setEditing(emptyDraft(items.length));

  const openEdit = (row: TimelineMemoryRow) =>
    setEditing({
      id: row.id,
      title: row.title,
      description: row.description,
      event_date: row.event_date ?? '',
      location: row.location || '',
      category: row.category || MEMORY_CATEGORIES[0],
      format: row.format || 'journal',
      caption: row.caption || '',
      media: [...(row.media ?? [])],
      display_order: row.display_order,
      is_published: row.is_published,
    });

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.title.trim() && !editing.description.trim() && editing.media.length === 0) {
      onNotify('Adicione uma descrição, uma fotografia ou um título para a lembrança.', true);
      return;
    }
    if (editing.event_date && (editing.event_date < TIMELINE_START_DATE || editing.event_date > TIMELINE_END_DATE)) {
      onNotify('A data, quando informada, deve estar entre 13/07/2026 e 31/12/2026.', true);
      return;
    }

    const originalMedia = items.find((item) => item.id === editing.id)?.media ?? [];
    setSaving(true);
    try {
      await saveTimelineMemory(editing);
      const retainedReferences = new Set(editing.media.map((item) => item.path || item.src));
      for (const previous of originalMedia) {
        const reference = previous.path || previous.src;
        if (reference && !retainedReferences.has(reference)) {
          await removeStorageFileIfOwned(reference, (previous.bucket as StorageBucket | undefined) || 'memories');
        }
      }
      setEditing(null);
      await onRefresh();
      onNotify('Lembrança salva no Supabase.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar lembrança.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTimelineMemory(deleteTarget);
      setDeleteTarget(null);
      await onRefresh();
      onNotify('Lembrança e arquivos associados removidos.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir lembrança.', true);
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (idx: number, delta: number) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const current = items[idx];
    const target = items[targetIdx];
    if (current.event_date !== target.event_date) {
      onNotify('Reordene dentro do mesmo dia ou do grupo sem data para preservar a cronologia.', true);
      return;
    }
    const group = items.filter((row) => row.event_date === current.event_date);
    const groupIndex = group.findIndex((row) => row.id === current.id);
    const reordered = [...group];
    const [moved] = reordered.splice(groupIndex, 1);
    reordered.splice(groupIndex + delta, 0, moved);
    try {
      await updateTimelineOrder(
        reordered.map((row, orderIndex) => ({ id: row.id, display_order: orderIndex }))
      );
      await onRefresh();
      onNotify('Ordem atualizada.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao reordenar.', true);
    }
  };

  const handleTogglePublished = async (row: TimelineMemoryRow) => {
    try {
      await saveTimelineMemory({ ...row, is_published: !row.is_published });
      await onRefresh();
      onNotify(row.is_published ? 'Lembrança ocultada dos visitantes.' : 'Lembrança publicada.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar publicação.', true);
    }
  };

  const removeMediaItem = (mediaId: string) => {
    if (!editing) return;
    // The original object is removed only after a successful save below.
    setEditing({
      ...editing,
      media: editing.media.filter((m) => m.id !== mediaId),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Linha do tempo</h2>
          <p className="text-xs text-slate-400">
            Gerencie acontecimentos entre 13/07/2026 e 31/12/2026. Arquivos ficam no bucket{' '}
            <code className="text-amber-300">memories</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" />
          Nova lembrança
        </button>
      </div>

      {editing && (
        <div className="space-y-4 rounded-2xl border border-amber-400/30 bg-[#171A21] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              {editing.id ? 'Editar lembrança' : 'Nova lembrança'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-300">Título (opcional)</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Data (opcional)</label>
              <input
                type="date"
                min={TIMELINE_START_DATE}
                max={TIMELINE_END_DATE}
                value={editing.event_date}
                onChange={(e) => setEditing({ ...editing, event_date: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Local (opcional)</label>
              <input
                type="text"
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Categoria</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {MEMORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Formato visual</label>
              <select
                value={editing.format}
                onChange={(e) =>
                  setEditing({ ...editing, format: e.target.value as MemoryFormat })
                }
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="journal">Página de diário</option>
                <option value="photo">Moldura fotográfica</option>
                <option value="letter">Pequena carta</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Descrição</label>
            <textarea
              rows={4}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Legenda opcional</label>
            <input
              type="text"
              value={editing.caption}
              onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="space-y-3 rounded-xl border border-white/10 bg-[#0F1115] p-4">
            <p className="text-xs font-medium text-slate-300">Fotografias e vídeos</p>
            <AdminMediaUploader
              bucket="memories"
              folder="timeline"
              allowedKinds={['image', 'video']}
              multiple
              label="Enviar fotos ou vídeos"
              onUploaded={(files) => {
                setEditing((prev) =>
                  prev
                    ? {
                        ...prev,
                        media: [
                          ...prev.media,
                          ...files.filter((f) => f.kind === 'image' || f.kind === 'video').map((f) => ({
                            id: generateId('tl-m'),
                            kind: f.kind === 'video' ? ('video' as const) : ('image' as const),
                            src: f.publicUrl,
                            path: f.path,
                          })),
                        ],
                      }
                    : null
                );
              }}
              onExternalUrl={(url, kind) => {
                if (kind !== 'image' && kind !== 'video') {
                  onNotify('Use a Biblioteca de arquivos para anexar áudios, documentos ou outros formatos.', true);
                  return;
                }
                setEditing((prev) =>
                  prev
                    ? {
                        ...prev,
                        media: [
                          ...prev.media,
                          {
                            id: generateId('tl-u'),
                            kind: kind === 'video' ? 'video' : 'image',
                            src: url,
                          },
                        ],
                      }
                    : null
                );
              }}
            />

            {editing.media.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {editing.media.map((m) => (
                  <div
                    key={m.id}
                    className="group relative overflow-hidden rounded-lg border border-white/10 bg-black"
                  >
                    {m.kind === 'video' ? (
                      <video
                        src={resolveStoragePublicUrl('memories', m.src)}
                        className="h-28 w-full object-cover"
                        muted
                        controls
                      />
                    ) : (
                      <img
                        src={resolveStoragePublicUrl('memories', m.src)}
                        alt={m.caption || 'Prévia'}
                        className="h-28 w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => void removeMediaItem(m.id)}
                      aria-label="Remover mídia"
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/75 p-1.5 text-rose-300 hover:bg-rose-600 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={editing.is_published}
                onChange={(e) =>
                  setEditing({ ...editing, is_published: e.target.checked })
                }
                className="h-4 w-4 accent-amber-500"
              />
              Visível para visitantes (publicado)
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[40px] rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Salvando...' : 'Salvar lembrança'}
              </button>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#171A21] p-10 text-center text-sm text-slate-400">
          Nenhuma lembrança cadastrada ainda. Clique em &quot;Nova lembrança&quot; para adicionar.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((row, idx) => (
            <div
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171A21] px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-amber-300">{row.event_date || 'Sem data'}</span>
                  <span className="text-sm font-medium text-white">{row.title || 'Lembrança sem título'}</span>
                  {!row.is_published && (
                    <span className="rounded bg-slate-700 px-2 py-0.5 text-[10px] text-slate-200">
                      Rascunho
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  {row.category} · {(row.media ?? []).length} mídia(s)
                  {row.location ? ` · ${row.location}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Mover para cima"
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleMove(idx, 1)}
                  disabled={idx === items.length - 1}
                  aria-label="Mover para baixo"
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleTogglePublished(row)}
                  aria-label={row.is_published ? 'Ocultar' : 'Publicar'}
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  {row.is_published ? <Eye className="h-4 w-4 text-emerald-400" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(row)}
                  aria-label="Editar lembrança"
                  className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-amber-300"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(row)}
                  aria-label="Excluir lembrança"
                  className="rounded-lg p-2 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Excluir lembrança"
        description={`Tem certeza que deseja excluir "${deleteTarget?.title}"? As fotografias e vídeos enviados para esta lembrança também serão removidos do Storage.`}
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

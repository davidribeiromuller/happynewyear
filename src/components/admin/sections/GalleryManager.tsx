import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteGalleryItem,
  saveGalleryItem,
  updateGalleryOrder,
  type GalleryItemRow,
} from '../../../lib/giftRepository';
import { resolveStoragePublicUrl, type UploadedStorageFile } from '../../../lib/supabaseStorage';
import type { UploadKind } from '../../../lib/supabaseHelpers';
import { AdminConfirmModal } from '../AdminConfirmModal';
import { AdminMediaUploader } from '../AdminMediaUploader';

interface GalleryManagerProps {
  items: GalleryItemRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function GalleryManager({ items, onRefresh, onNotify }: GalleryManagerProps) {
  const [editing, setEditing] = useState<GalleryItemRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItemRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleBulkUpload = async (
    files: UploadedStorageFile[]
  ) => {
    try {
      let order = items.length;
      const mediaFiles = files.filter((f) => f.kind === 'image' || f.kind === 'video');
      if (mediaFiles.length !== files.length) {
        onNotify('A galeria aceita somente imagens e vídeos. Outros arquivos podem ser anexados na biblioteca.', true);
      }
      for (const f of mediaFiles) {
        await saveGalleryItem({
          title: '',
          description: '',
          handwritten_note: '',
          media_path: f.path,
          media_type: f.kind === 'video' ? 'video' : 'image',
          aspect: 'portrait',
          event_date: null,
          display_order: order++,
          is_published: true,
        });
      }
      await onRefresh();
      onNotify(`${mediaFiles.length} arquivo(s) adicionado(s) à galeria.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar na galeria.', true);
    }
  };

  const handleAddExternal = async (url: string, kind: UploadKind) => {
    if (kind !== 'image' && kind !== 'video') {
      onNotify('A galeria aceita somente imagens e vídeos. Use a biblioteca para outros arquivos.', true);
      return;
    }
    try {
      await saveGalleryItem({
        title: '',
        description: '',
        handwritten_note: '',
        media_path: url,
        media_type: kind === 'video' ? 'video' : 'image',
        aspect: 'landscape',
        event_date: null,
        display_order: items.length,
        is_published: true,
      });
      await onRefresh();
      onNotify('Mídia adicionada à galeria.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao adicionar mídia.', true);
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await saveGalleryItem({
        id: editing.id,
        title: editing.title,
        description: editing.description,
        handwritten_note: editing.handwritten_note,
        media_path: editing.media_path,
        media_type: editing.media_type,
        aspect: editing.aspect,
        event_date: editing.event_date || null,
        display_order: editing.display_order,
        is_published: editing.is_published,
      });
      setEditing(null);
      await onRefresh();
      onNotify('Item da galeria atualizado.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar item.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGalleryItem(deleteTarget);
      setDeleteTarget(null);
      await onRefresh();
      onNotify('Item e arquivo removidos permanentemente.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir item.', true);
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (idx: number, delta: number) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    try {
      await updateGalleryOrder(reordered.map((it, i) => ({ id: it.id, display_order: i })));
      await onRefresh();
      onNotify('Ordem da galeria atualizada.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao reordenar galeria.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Galeria</h2>
          <p className="text-xs text-slate-400">
            Envie múltiplas fotos ou vídeos diretamente para o bucket{' '}
            <code className="text-amber-300">gallery</code>.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <p className="mb-3 text-xs font-medium text-slate-300">
          Adicionar fotografias ou vídeos
        </p>
        <AdminMediaUploader
          bucket="gallery"
          folder="highlights"
          allowedKinds={['image', 'video']}
          multiple
          label="Upload múltiplo (fotos / vídeos)"
          onUploaded={(files) => void handleBulkUpload(files)}
          onExternalUrl={(url, kind) => void handleAddExternal(url, kind)}
        />
      </div>

      {editing && (
        <div className="space-y-4 rounded-2xl border border-amber-400/30 bg-[#171A21] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Editar item da galeria</h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Título</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Data</label>
              <input
                type="date"
                value={editing.event_date ?? ''}
                onChange={(e) => setEditing({ ...editing, event_date: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Proporção</label>
              <select
                value={editing.aspect}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    aspect: e.target.value as GalleryItemRow['aspect'],
                  })
                }
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="portrait">Retrato</option>
                <option value="landscape">Paisagem</option>
                <option value="square">Quadrada</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Legenda / descrição</label>
            <textarea
              rows={2}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Nota manuscrita (estilo fotografia impressa)
            </label>
            <input
              type="text"
              value={editing.handwritten_note}
              onChange={(e) =>
                setEditing({ ...editing, handwritten_note: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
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
              Publicado na galeria pública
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
                onClick={() => void handleSaveEdit()}
                disabled={saving}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#171A21] p-10 text-center text-sm text-slate-400">
          Nenhuma fotografia ou vídeo na galeria ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#171A21]"
            >
              <div className="relative h-48 bg-black">
                {item.media_type === 'video' ? (
                  <video
                    src={resolveStoragePublicUrl('gallery', item.media_path)}
                    className="h-full w-full object-cover"
                    muted
                    controls
                  />
                ) : (
                  <img
                    src={resolveStoragePublicUrl('gallery', item.media_path)}
                    alt={item.title || 'Item da galeria'}
                    className="h-full w-full object-cover"
                  />
                )}
                {!item.is_published && (
                  <span className="absolute left-2 top-2 rounded bg-black/80 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                    Rascunho
                  </span>
                )}
              </div>

              <div className="space-y-2 p-3.5">
                <p className="truncate text-sm font-medium text-white">
                  {item.title || 'Sem título'}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {item.event_date || 'Sem data'} ·{' '}
                  {item.media_type === 'video' ? 'Vídeo' : 'Foto'}
                </p>

                <div className="flex items-center justify-between border-t border-white/10 pt-2">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => void handleMove(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Mover antes"
                      className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMove(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label="Mover depois"
                      className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        void saveGalleryItem({
                          ...item,
                          is_published: !item.is_published,
                        }).then(onRefresh)
                      }
                      aria-label={item.is_published ? 'Ocultar' : 'Publicar'}
                      className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      {item.is_published ? (
                        <Eye className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(item)}
                      aria-label="Editar item"
                      className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-amber-300"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label="Excluir item"
                      className="rounded p-1.5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Excluir arquivo da galeria"
        description="Esta ação remove permanentemente o registro do banco de dados e o arquivo do Supabase Storage."
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

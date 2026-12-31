import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import {
  deleteProjectStage,
  saveProjectStage,
  updateProjectMeta,
  updateStageOrder,
  type ProjectRow,
  type ProjectStageRow,
} from '../../../lib/giftRepository';
import { removeStorageFileIfOwned, resolveStoragePublicUrl } from '../../../lib/supabaseStorage';
import { generateId } from '../../../utils/logic';
import { AdminConfirmModal } from '../AdminConfirmModal';
import { AdminMediaUploader } from '../AdminMediaUploader';

interface ProjectManagerProps {
  slug: 'frozen' | 'thomas-birthday';
  heading: string;
  project: ProjectRow | undefined;
  stages: ProjectStageRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

interface StageDraft {
  id?: string;
  stage_key: string;
  label: string;
  title: string;
  description: string;
  stage_date: string;
  image_path: string;
  video_path: string;
  media: ProjectStageRow['media'];
  display_order: number;
}

export function ProjectManager({
  slug,
  heading,
  project,
  stages,
  onRefresh,
  onNotify,
}: ProjectManagerProps) {
  const [metaTitle, setMetaTitle] = useState(project?.title ?? '');
  const [metaSubtitle, setMetaSubtitle] = useState(project?.subtitle ?? '');
  const [metaDescription, setMetaDescription] = useState(project?.description ?? '');
  const [metaContent, setMetaContent] = useState(project?.content ?? '');
  const [metaPublished, setMetaPublished] = useState(project?.is_published ?? true);
  const [savingMeta, setSavingMeta] = useState(false);

  const [editingStage, setEditingStage] = useState<StageDraft | null>(null);
  const [savingStage, setSavingStage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectStageRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setMetaTitle(project?.title ?? '');
    setMetaSubtitle(project?.subtitle ?? '');
    setMetaDescription(project?.description ?? '');
    setMetaContent(project?.content ?? '');
    setMetaPublished(project?.is_published ?? true);
  }, [project?.id, project?.updated_at]);

  if (!project) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-[#171A21] p-6 text-sm text-amber-200">
        Projeto <code className="font-mono">{slug}</code> não encontrado na tabela{' '}
        <code>projects</code>. Execute <code>supabase/schema.sql</code> para criar os
        dois projetos iniciais.
      </div>
    );
  }

  const orderedStages = [...stages].sort((a, b) => a.display_order - b.display_order);

  const handleSaveMeta = async () => {
    setSavingMeta(true);
    try {
      await updateProjectMeta(project.id, {
        title: metaTitle.trim() || project.title,
        subtitle: metaSubtitle,
        description: metaDescription,
        content: metaContent,
        is_published: metaPublished,
      });
      await onRefresh();
      onNotify(`Apresentação de ${heading} atualizada.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar apresentação.', true);
    } finally {
      setSavingMeta(false);
    }
  };

  const openNewStage = () =>
    setEditingStage({
      stage_key: `etapa-${orderedStages.length + 1}`,
      label: `${String(orderedStages.length + 1).padStart(2, '0')}. Nova etapa`,
      title: '',
      description: '',
      stage_date: '',
      image_path: '',
      video_path: '',
      media: [],
      display_order: orderedStages.length,
    });

  const openEditStage = (stage: ProjectStageRow) =>
    setEditingStage({
      id: stage.id,
      stage_key: stage.stage_key,
      label: stage.label,
      title: stage.title,
      description: stage.description,
      stage_date: stage.stage_date ?? '',
      image_path: stage.image_path,
      video_path: stage.video_path,
      media: [...(stage.media ?? [])],
      display_order: stage.display_order,
    });

  const handleSaveStage = async () => {
    if (!editingStage || !editingStage.title.trim()) {
      onNotify('Informe o título da etapa.', true);
      return;
    }
    const originalStage = stages.find((stage) => stage.id === editingStage.id);
    const originalReferences = originalStage
      ? Array.from(new Set([
          ...[originalStage.image_path, originalStage.video_path],
          ...(originalStage.media ?? []).map((item) => item.path || item.src),
        ].filter((reference): reference is string => Boolean(reference))))
      : [];
    setSavingStage(true);
    try {
      await saveProjectStage({
        ...editingStage,
        project_id: project.id,
        stage_date: editingStage.stage_date || null,
      });
      const retainedReferences = new Set([
        editingStage.image_path,
        editingStage.video_path,
        ...editingStage.media.map((item) => item.path || item.src),
      ].filter((reference): reference is string => Boolean(reference)));
      for (const reference of originalReferences) {
        if (!retainedReferences.has(reference)) await removeStorageFileIfOwned(reference, 'projects');
      }
      setEditingStage(null);
      await onRefresh();
      onNotify('Etapa salva no Supabase.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar etapa.', true);
    } finally {
      setSavingStage(false);
    }
  };

  const handleDeleteStage = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProjectStage(deleteTarget);
      setDeleteTarget(null);
      await onRefresh();
      onNotify('Etapa e arquivos removidos.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir etapa.', true);
    } finally {
      setDeleting(false);
    }
  };

  const handleMoveStage = async (idx: number, delta: number) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= orderedStages.length) return;
    const next = [...orderedStages];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    try {
      await updateStageOrder(next.map((s, i) => ({ id: s.id, display_order: i })));
      await onRefresh();
      onNotify('Ordem das etapas atualizada.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao reordenar etapas.', true);
    }
  };

  const removeStageMedia = (id: string) => {
    if (!editingStage) return;
    const target = editingStage.media.find((m) => m.id === id);
    // Keep the saved stage untouched until the user confirms the edit.
    setEditingStage({
      ...editingStage,
      image_path: target?.kind === 'image' ? '' : editingStage.image_path,
      video_path: target?.kind === 'video' ? '' : editingStage.video_path,
      media: editingStage.media.filter((m) => m.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">{heading}</h2>
        <p className="text-xs text-slate-400">
          Ambiente independente (<code className="text-amber-300">slug: {slug}</code>).
          Mídias salvas em <code className="text-amber-300">projects/{slug}/</code>.
        </p>
      </div>

      {/* Presentation */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <h3 className="text-sm font-semibold text-white">Apresentação e mensagem especial</h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Título</label>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Subtítulo</label>
            <input
              type="text"
              value={metaSubtitle}
              onChange={(e) => setMetaSubtitle(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">Apresentação breve</label>
          <textarea
            rows={2}
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">
            Mensagem especial da retrospectiva
          </label>
          <textarea
            rows={4}
            value={metaContent}
            onChange={(e) => setMetaContent(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={metaPublished}
              onChange={(e) => setMetaPublished(e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
            Projeto publicado no website
          </label>
          <button
            type="button"
            onClick={() => void handleSaveMeta()}
            disabled={savingMeta}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {savingMeta ? 'Salvando...' : 'Salvar apresentação'}
          </button>
        </div>
      </div>

      {/* Stages */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">
            Etapas de desenvolvimento ({orderedStages.length})
          </h3>
          <button
            type="button"
            onClick={openNewStage}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova etapa
          </button>
        </div>

        {editingStage && (
          <div className="space-y-4 rounded-2xl border border-amber-400/30 bg-[#171A21] p-5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">
                {editingStage.id ? 'Editar etapa' : 'Nova etapa'}
              </h4>
              <button
                type="button"
                onClick={() => setEditingStage(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Rótulo da etapa</label>
                <input
                  type="text"
                  value={editingStage.label}
                  onChange={(e) =>
                    setEditingStage({ ...editingStage, label: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Título *</label>
                <input
                  type="text"
                  value={editingStage.title}
                  onChange={(e) =>
                    setEditingStage({ ...editingStage, title: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Data (opcional)</label>
                <input
                  type="date"
                  value={editingStage.stage_date}
                  onChange={(e) =>
                    setEditingStage({ ...editingStage, stage_date: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Descrição / relato</label>
              <textarea
                rows={4}
                value={editingStage.description}
                onChange={(e) =>
                  setEditingStage({ ...editingStage, description: e.target.value })
                }
                className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-white/10 bg-[#0F1115] p-4">
              <p className="text-xs font-medium text-slate-300">
                Imagens, capturas de tela e vídeos
              </p>
              <AdminMediaUploader
                bucket="projects"
                folder={slug}
                allowedKinds={['image', 'video']}
                multiple
                label="Enviar mídia da etapa"
                onUploaded={(files) => {
                  setEditingStage((prev) =>
                    prev
                      ? {
                          ...prev,
                          media: [
                            ...prev.media,
                            ...files.filter((f) => f.kind === 'image' || f.kind === 'video').map((f) => ({
                              id: generateId('st-m'),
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
                  setEditingStage((prev) =>
                    prev
                      ? {
                          ...prev,
                          media: [
                            ...prev.media,
                            {
                              id: generateId('st-u'),
                              kind: kind === 'video' ? 'video' : 'image',
                              src: url,
                            },
                          ],
                        }
                      : null
                  );
                }}
              />

              {editingStage.media.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {editingStage.media.map((m) => (
                    <div
                      key={m.id}
                      className="relative overflow-hidden rounded-lg border border-white/10 bg-black"
                    >
                      {m.kind === 'video' ? (
                        <video
                          src={resolveStoragePublicUrl('projects', m.src)}
                          className="h-28 w-full object-cover"
                          muted
                          controls
                        />
                      ) : (
                        <img
                          src={resolveStoragePublicUrl('projects', m.src)}
                          alt={m.caption || 'Prévia'}
                          className="h-28 w-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => void removeStageMedia(m.id)}
                        aria-label="Remover mídia da etapa"
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/75 p-1.5 text-rose-300 hover:bg-rose-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingStage(null)}
                className="min-h-[40px] rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleSaveStage()}
                disabled={savingStage}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingStage ? 'Salvando...' : 'Salvar etapa'}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {orderedStages.map((stage, idx) => (
            <div
              key={stage.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171A21] px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">
                  {stage.label || `${idx + 1}.`} — {stage.title}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  {(stage.media ?? []).length} mídia(s)
                  {stage.description ? ` · ${stage.description.slice(0, 70)}` : ' · Sem texto ainda'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleMoveStage(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Mover etapa para cima"
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleMoveStage(idx, 1)}
                  disabled={idx === orderedStages.length - 1}
                  aria-label="Mover etapa para baixo"
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditStage(stage)}
                  aria-label="Editar etapa"
                  className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-amber-300"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(stage)}
                  aria-label="Excluir etapa"
                  className="rounded-lg p-2 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Excluir etapa do projeto"
        description={`Deseja excluir "${deleteTarget?.title}"? As mídias enviadas para esta etapa também serão removidas do Storage.`}
        busy={deleting}
        onConfirm={() => void handleDeleteStage()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

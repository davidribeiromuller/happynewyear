import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  File as FileIcon,
  FileText,
  Image as ImageIcon,
  Music2,
  Pencil,
  Save,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  deleteMediaFile,
  saveMediaFile,
  setContentAttachments,
  updateMediaFileOrder,
  type AdminSnapshot,
  type ContentAttachmentRow,
  type MediaFileRow,
} from '../../../lib/giftRepository';
import {
  removeStorageFileIfOwned,
  resolveStoragePublicUrl,
  uploadStorageFile,
} from '../../../lib/supabaseStorage';
import type { StorageBucket, UploadKind } from '../../../lib/supabaseHelpers';
import { AdminConfirmModal } from '../AdminConfirmModal';

const CATEGORIES = [
  'Fotografias',
  'Vídeos',
  'Áudios',
  'Cartas e mensagens',
  'Documentos',
  'Projetos',
  'Lembranças',
  'Presentes',
  'Outros',
] as const;

interface FileLibraryManagerProps {
  snapshot: AdminSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

interface TargetOption {
  key: string;
  type: string;
  id: string;
  label: string;
}

function categoryFolder(category: string): string {
  const folders: Record<string, string> = {
    Fotografias: 'fotografias',
    'Vídeos': 'videos',
    'Áudios': 'audios',
    'Cartas e mensagens': 'cartas',
    Documentos: 'documentos',
    Projetos: 'projetos',
    Lembranças: 'lembrancas',
    Presentes: 'presentes',
    Outros: 'outros',
  };
  return folders[category] ?? 'outros';
}

function guessCategory(file: File): string {
  if (file.type.startsWith('image/')) return 'Fotografias';
  if (file.type.startsWith('video/')) return 'Vídeos';
  if (file.type.startsWith('audio/')) return 'Áudios';
  if (/pdf|word|officedocument|text\/plain/i.test(file.type)) return 'Documentos';
  return 'Outros';
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extensionOf(path: string): string {
  return path.split('.').pop()?.toUpperCase() || 'ARQUIVO';
}

function FilePreview({ file, compact = false }: { file: MediaFileRow; compact?: boolean }) {
  const url = resolveStoragePublicUrl(file.bucket, file.storage_path);
  const className = compact ? 'h-14 w-14' : 'h-20 w-20';
  if (file.kind === 'image') {
    return <img src={url} alt={file.display_name} className={`${className} rounded-lg object-cover`} />;
  }
  if (file.kind === 'video') {
    return <video src={url} muted className={`${className} rounded-lg bg-black object-cover`} />;
  }
  if (file.kind === 'audio') {
    return (
      <span className={`${className} flex items-center justify-center rounded-lg bg-amber-500/15 text-amber-300`}>
        <Music2 className="h-6 w-6" />
      </span>
    );
  }
  return (
    <span className={`${className} flex items-center justify-center rounded-lg bg-white/5 text-slate-300`}>
      {file.kind === 'document' ? <FileText className="h-6 w-6" /> : <FileIcon className="h-6 w-6" />}
    </span>
  );
}

function KindIcon({ kind }: { kind: UploadKind }) {
  if (kind === 'image') return <ImageIcon className="h-4 w-4" />;
  if (kind === 'video') return <Video className="h-4 w-4" />;
  if (kind === 'audio') return <Music2 className="h-4 w-4" />;
  if (kind === 'document') return <FileText className="h-4 w-4" />;
  return <FileIcon className="h-4 w-4" />;
}

export function FileLibraryManager({ snapshot, onRefresh, onNotify }: FileLibraryManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todos');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<MediaFileRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaFileRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [targetKey, setTargetKey] = useState('opening_letter:opening');
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [attachmentCaption, setAttachmentCaption] = useState('');
  const [attachmentSaving, setAttachmentSaving] = useState(false);

  const targets = useMemo<TargetOption[]>(() => {
    const result: TargetOption[] = [
      { key: 'opening_letter:opening', type: 'opening_letter', id: 'opening', label: 'Carta inicial' },
      { key: 'final_letter:final', type: 'final_letter', id: 'final', label: 'Carta final' },
      { key: 'memories:memories', type: 'memories', id: 'memories', label: 'Capítulo Lembranças' },
      { key: 'wrapped:wrapped', type: 'wrapped', id: 'wrapped', label: 'Retrospectiva de 2026' },
      ...snapshot.projects.map((project) => ({
        key: `project:${project.slug}`,
        type: 'project',
        id: project.slug,
        label: `Projeto: ${project.title || project.slug}`,
      })),
      ...snapshot.timeline.map((row) => ({
        key: `timeline:${row.id}`,
        type: 'timeline',
        id: row.id,
        label: `Lembrança: ${row.title || row.event_date}`,
      })),
      ...snapshot.stages.map((row) => ({
        key: `project_stage:${row.id}`,
        type: 'project_stage',
        id: row.id,
        label: `Etapa: ${row.title || row.label || row.id}`,
      })),
      ...snapshot.gallery.map((row) => ({
        key: `gallery:${row.id}`,
        type: 'gallery',
        id: row.id,
        label: `Galeria: ${row.title || 'Registro sem título'}`,
      })),
      ...snapshot.gifts.map((row) => ({
        key: `gift:${row.id}`,
        type: 'gift',
        id: row.id,
        label: `Presente 2027: ${row.title || row.digit}`,
      })),
      ...['opening', 'memories', 'wrapped', 'gifts', 'final'].map((id) => ({
        key: `chapter:${id}`,
        type: 'chapter',
        id,
        label: `Capítulo inteiro: ${{ opening: 'A carta', memories: 'Lembranças', wrapped: 'Retrospectiva de 2026', gifts: 'Presentes de 2027', final: 'Carta final' }[id] ?? id}`,
      })),
    ];
    return result;
  }, [snapshot.projects, snapshot.stages, snapshot.timeline, snapshot.gallery, snapshot.gifts]);

  const selectedTarget = targets.find((target) => target.key === targetKey) ?? targets[0];

  useEffect(() => {
    if (!selectedTarget) return;
    const current = snapshot.attachments
      .filter((row) => row.target_type === selectedTarget.type && row.target_id === selectedTarget.id)
      .sort((a, b) => a.display_order - b.display_order)
      .map((row) => row.file_id);
    setSelectedFiles(current);
    setAttachmentCaption(
      snapshot.attachments.find(
        (row) => row.target_type === selectedTarget.type && row.target_id === selectedTarget.id && row.caption
      )?.caption ?? ''
    );
  }, [selectedTarget?.key, snapshot.attachments]);

  const sortedFiles = useMemo(
    () => [...snapshot.files].sort((a, b) => a.display_order - b.display_order || a.created_at.localeCompare(b.created_at)),
    [snapshot.files]
  );

  const filteredFiles = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('pt-BR');
    return sortedFiles.filter((file) => {
      if (category !== 'Todos' && file.category !== category) return false;
      if (!term) return true;
      return [file.display_name, file.original_name, file.description, file.caption]
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(term);
    });
  }, [sortedFiles, query, category]);

  const usageFor = (fileId: string): ContentAttachmentRow[] =>
    snapshot.attachments.filter((row) => row.file_id === fileId);

  const usageLabel = (row: ContentAttachmentRow): string => {
    const target = targets.find((item) => item.type === row.target_type && item.id === row.target_id);
    return target?.label ?? `${row.target_type}: ${row.target_id}`;
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      let order = snapshot.files.length;
      for (const file of Array.from(files)) {
        const fileCategory = category === 'Todos' ? guessCategory(file) : category;
        const uploaded = await uploadStorageFile('library', `library/${categoryFolder(fileCategory)}`, file);
        await saveMediaFile({
          bucket: uploaded.bucket,
          storage_path: uploaded.path,
          original_name: file.name,
          display_name: file.name,
          category: fileCategory,
          description: '',
          caption: '',
          mime_type: file.type || 'application/octet-stream',
          file_ext: uploaded.path.split('.').pop() ?? 'bin',
          size_bytes: file.size,
          kind: uploaded.kind,
          display_order: order++,
          is_published: true,
        });
      }
      await onRefresh();
      onNotify(`${files.length} arquivo(s) adicionado(s) à biblioteca.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao enviar arquivos.', true);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await saveMediaFile(draft);
      setDraft(null);
      await onRefresh();
      onNotify('Arquivo atualizado na biblioteca.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar arquivo.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleReplace = async (file: File | undefined) => {
    if (!draft || !file) return;
    setSaving(true);
    try {
      const oldPath = draft.storage_path;
      const oldBucket: StorageBucket = draft.bucket;
      const uploaded = await uploadStorageFile('library', `library/${categoryFolder(draft.category)}`, file);
      const updated = await saveMediaFile({
        ...draft,
        bucket: uploaded.bucket,
        storage_path: uploaded.path,
        original_name: file.name,
        mime_type: file.type || 'application/octet-stream',
        file_ext: uploaded.path.split('.').pop() ?? 'bin',
        size_bytes: file.size,
        kind: uploaded.kind,
      });
      if (oldPath !== updated.storage_path || oldBucket !== updated.bucket) {
        await removeStorageFileIfOwned(oldPath, oldBucket);
      }
      setDraft(null);
      await onRefresh();
      onNotify('Arquivo substituído; os vínculos foram preservados.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao substituir arquivo.', true);
    } finally {
      setSaving(false);
      if (replaceRef.current) replaceRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMediaFile(deleteTarget);
      setDeleteTarget(null);
      await onRefresh();
      onNotify('Arquivo e vínculos removidos.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir arquivo.', true);
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (index: number, delta: number) => {
    const destination = index + delta;
    if (destination < 0 || destination >= sortedFiles.length) return;
    const reordered = [...sortedFiles];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(destination, 0, moved);
    try {
      await updateMediaFileOrder(reordered.map((file, order) => ({ id: file.id, display_order: order })));
      await onRefresh();
      onNotify('Ordem da biblioteca atualizada.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao reordenar.', true);
    }
  };

  const toggleSelected = (fileId: string) => {
    setSelectedFiles((current) =>
      current.includes(fileId) ? current.filter((id) => id !== fileId) : [...current, fileId]
    );
  };

  const moveSelected = (index: number, delta: number) => {
    const destination = index + delta;
    if (destination < 0 || destination >= selectedFiles.length) return;
    const next = [...selectedFiles];
    const [moved] = next.splice(index, 1);
    next.splice(destination, 0, moved);
    setSelectedFiles(next);
  };

  const handleSaveAttachments = async () => {
    if (!selectedTarget) return;
    setAttachmentSaving(true);
    try {
      await setContentAttachments(selectedTarget.type, selectedTarget.id, selectedFiles, attachmentCaption.trim());
      await onRefresh();
      onNotify('Anexos do conteúdo atualizados.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar anexos.', true);
    } finally {
      setAttachmentSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Biblioteca de arquivos</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
            Envie do computador ou celular, organize e reutilize fotografias, vídeos, áudios,
            documentos e outros arquivos em qualquer capítulo. Os arquivos ficam no Supabase Storage.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Aceitos: JPG, PNG, WEBP, GIF, SVG válido, MP4, WEBM, MOV, MP3, WAV, M4A, OGG,
            PDF, DOC/DOCX, TXT, PPT/PPTX, XLS/XLSX, ZIP e outros arquivos de download seguro.
          </p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          {uploading ? 'Enviando...' : 'Enviar arquivos'}
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(event) => void handleUpload(event.target.files)}
        />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#171A21] p-4 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Pesquisar por nome, descrição ou legenda..."
            className="w-full rounded-lg border border-white/15 bg-[#0F1115] py-2.5 pl-9 pr-3 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </label>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
          aria-label="Filtrar por categoria"
        >
          <option value="Todos">Todas as categorias</option>
          {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      <div className="space-y-2">
        {filteredFiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#171A21] p-10 text-center text-sm text-slate-400">
            {snapshot.files.length === 0
              ? 'A biblioteca está vazia. Envie o primeiro arquivo para começar.'
              : 'Nenhum arquivo encontrado com esses filtros.'}
          </div>
        ) : (
          filteredFiles.map((file) => {
            const usage = usageFor(file.id);
            return (
              <article key={file.id} className="rounded-2xl border border-white/10 bg-[#171A21] p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <FilePreview file={file} compact />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-sm font-medium text-white">{file.display_name || file.original_name}</h3>
                      {!file.is_published && <span className="rounded bg-slate-700 px-2 py-0.5 text-[10px] text-slate-200">Oculto</span>}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {file.category} · {extensionOf(file.storage_path)} · {formatBytes(file.size_bytes)}
                    </p>
                    {file.description && <p className="mt-1 line-clamp-2 text-xs text-slate-300">{file.description}</p>}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {usage.length === 0 ? (
                        <span className="text-[10px] text-slate-500">Ainda não vinculado a um conteúdo</span>
                      ) : (
                        usage.slice(0, 4).map((row) => (
                          <span key={row.id} className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] text-amber-200">
                            {usageLabel(row)}
                          </span>
                        ))
                      )}
                      {usage.length > 4 && <span className="text-[10px] text-slate-500">+{usage.length - 4} usos</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <a
                      href={resolveStoragePublicUrl(file.bucket, file.storage_path)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Abrir arquivo"
                      className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button type="button" onClick={() => void handleMove(sortedFiles.indexOf(file), -1)} disabled={sortedFiles.indexOf(file) === 0} aria-label="Mover para cima" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                    <button type="button" onClick={() => void handleMove(sortedFiles.indexOf(file), 1)} disabled={sortedFiles.indexOf(file) === sortedFiles.length - 1} aria-label="Mover para baixo" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setDraft({ ...file })} aria-label="Editar arquivo" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-amber-300"><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setDeleteTarget(file)} aria-label="Excluir arquivo" className="rounded-lg p-2 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {draft && (
        <section className="space-y-4 rounded-2xl border border-amber-400/30 bg-[#171A21] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Editar arquivo</h3>
            <button type="button" onClick={() => setDraft(null)} className="rounded-lg p-1 text-slate-400 hover:bg-white/10"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Nome de exibição</label>
              <input value={draft.display_name} onChange={(event) => setDraft({ ...draft, display_name: event.target.value })} className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Categoria</label>
              <select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none">
                {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Descrição</label>
            <textarea rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Legenda pública</label>
            <input value={draft.caption} onChange={(event) => setDraft({ ...draft, caption: event.target.value })} className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none" />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={draft.is_published} onChange={(event) => setDraft({ ...draft, is_published: event.target.checked })} className="h-4 w-4 accent-amber-500" />
            Arquivo publicado para a apresentação
          </label>
          <div className="rounded-xl border border-white/10 bg-[#0F1115] p-4">
            <p className="text-xs font-medium text-slate-300">Substituir o arquivo</p>
            <p className="mt-1 text-[11px] text-slate-500">O nome, a descrição e todos os vínculos serão mantidos.</p>
            <input ref={replaceRef} type="file" className="mt-3 block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-500 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-950" onChange={(event) => void handleReplace(event.target.files?.[0])} />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setDraft(null)} className="min-h-[40px] rounded-lg border border-white/15 px-4 py-2 text-xs text-slate-300 hover:bg-white/5">Cancelar</button>
            <button type="button" onClick={() => void handleSave()} disabled={saving} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Salvando...' : 'Salvar alterações'}</button>
          </div>
        </section>
      )}

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#171A21] p-5">
        <div>
          <h3 className="text-sm font-semibold text-white">Anexar arquivos a um conteúdo</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Selecione um conteúdo e marque quantos arquivos quiser. A ordem dos cartões abaixo define
            a ordem de exibição; o mesmo arquivo pode aparecer em vários lugares.
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Conteúdo de destino</label>
            <select value={targetKey} onChange={(event) => setTargetKey(event.target.value)} className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none">
              {targets.map((target) => <option key={target.key} value={target.key}>{target.label}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Legenda dos anexos (opcional)</label>
            <input value={attachmentCaption} onChange={(event) => setAttachmentCaption(event.target.value)} className="w-full rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none" />
          </div>
        </div>

        {selectedFiles.length > 0 && (
          <div className="space-y-2 rounded-xl border border-white/10 bg-[#0F1115] p-3">
            <p className="text-xs font-medium text-slate-300">Ordem dos anexos</p>
            {selectedFiles.map((fileId, index) => {
              const file = snapshot.files.find((item) => item.id === fileId);
              if (!file) return null;
              return (
                <div key={fileId} className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-200">
                  <span className="w-5 font-mono text-amber-300">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{file.display_name}</span>
                  <button type="button" onClick={() => moveSelected(index, -1)} disabled={index === 0} aria-label="Subir anexo" className="rounded p-1 hover:bg-white/10 disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => moveSelected(index, 1)} disabled={index === selectedFiles.length - 1} aria-label="Descer anexo" className="rounded p-1 hover:bg-white/10 disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => toggleSelected(fileId)} aria-label="Remover anexo" className="rounded p-1 text-rose-300 hover:bg-rose-500/20"><X className="h-3.5 w-3.5" /></button>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sortedFiles.map((file) => (
            <label key={file.id} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs transition-colors ${selectedFiles.includes(file.id) ? 'border-amber-400/60 bg-amber-500/10 text-amber-100' : 'border-white/10 bg-[#0F1115] text-slate-300 hover:border-white/25'}`}>
              <input type="checkbox" checked={selectedFiles.includes(file.id)} onChange={() => toggleSelected(file.id)} className="h-4 w-4 shrink-0 accent-amber-500" />
              <KindIcon kind={file.kind} />
              <span className="min-w-0 flex-1 truncate">{file.display_name || file.original_name}</span>
            </label>
          ))}
        </div>
        {sortedFiles.length === 0 && <p className="text-xs text-slate-500">Envie arquivos à biblioteca antes de criar anexos.</p>}
        <div className="flex justify-end">
          <button type="button" onClick={() => void handleSaveAttachments()} disabled={attachmentSaving || !selectedTarget} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50"><Save className="h-4 w-4" />{attachmentSaving ? 'Salvando...' : 'Salvar anexos'}</button>
        </div>
      </section>

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Excluir arquivo da biblioteca"
        description={`Deseja excluir "${deleteTarget?.display_name}"? Os vínculos com os conteúdos também serão removidos e o objeto será apagado do Storage.`}
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

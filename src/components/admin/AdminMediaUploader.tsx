import { useRef, useState } from 'react';
import { Link2, Loader2, Upload } from 'lucide-react';
import { isSafePublicMediaReference, validateUploadFile, type StorageBucket, type UploadKind } from '../../lib/supabaseHelpers';
import { uploadStorageFile, type UploadedStorageFile } from '../../lib/supabaseStorage';

interface AdminMediaUploaderProps {
  bucket: StorageBucket;
  folder: string;
  accept?: string;
  expectedKind?: UploadKind;
  allowedKinds?: readonly UploadKind[];
  multiple?: boolean;
  label?: string;
  onUploaded: (files: UploadedStorageFile[]) => void;
  allowExternalUrl?: boolean;
  onExternalUrl?: (url: string, kind: UploadKind) => void;
}

export function AdminMediaUploader({
  bucket,
  folder,
  accept = 'image/*,video/*',
  expectedKind,
  allowedKinds,
  multiple = false,
  label = 'Enviar arquivo',
  onUploaded,
  allowExternalUrl = true,
  onExternalUrl,
}: AdminMediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [urlValue, setUrlValue] = useState('');
  const [showUrl, setShowUrl] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    setUploading(true);
    const results: UploadedStorageFile[] = [];
    try {
      const files = Array.from(fileList);
      if (allowedKinds) {
        for (const file of files) {
          const check = validateUploadFile(file.type, file.size, expectedKind, file.name);
          if (!check.ok) throw new Error(check.error);
          if (!allowedKinds.includes(check.kind)) {
            throw new Error('Este editor aceita somente imagens e vídeos. Use a Biblioteca de arquivos para outros formatos.');
          }
        }
      }
      for (const file of files) {
        const uploaded = await uploadStorageFile(bucket, folder, file, expectedKind);
        results.push(uploaded);
      }
      if (results.length > 0) {
        onUploaded(results);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao enviar arquivo.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    setError('');
    const trimmed = urlValue.trim();
    if (!isSafePublicMediaReference(trimmed)) {
      setError('Informe uma URL pública válida iniciando com https:// ou http://.');
      return;
    }
    const guessedKind: UploadKind =
      expectedKind ??
      (/\.(mp4|webm|mov)(\?|$)/i.test(trimmed)
        ? 'video'
        : /\.(mp3|ogg|wav|m4a|aac)(\?|$)/i.test(trimmed)
        ? 'audio'
        : /\.(pdf|docx?|txt|pptx?|xlsx?|csv|rtf|md|json)(\?|$)/i.test(trimmed)
        ? 'document'
        : /\.(zip|rar|7z|tar|gz)(\?|$)/i.test(trimmed)
        ? 'file'
        : 'image');
    if (allowedKinds && !allowedKinds.includes(guessedKind)) {
      setError('Este editor aceita somente imagens e vídeos. Use a Biblioteca de arquivos para outros formatos.');
      return;
    }
    onExternalUrl?.(trimmed, guessedKind);
    setUrlValue('');
    setShowUrl(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          {uploading ? 'Enviando para o Storage...' : label}
        </button>

        {allowExternalUrl && onExternalUrl && (
          <button
            type="button"
            onClick={() => setShowUrl((prev) => !prev)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
          >
            <Link2 className="h-3.5 w-3.5" />
            Usar URL
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </div>

      {showUrl && onExternalUrl && (
        <div className="flex flex-wrap gap-2">
          <input
            type="url"
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            placeholder="https://..."
            className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#0F1115] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            Adicionar
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

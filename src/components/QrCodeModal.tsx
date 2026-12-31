import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Link2, X } from 'lucide-react';
import { isSafeWebUrl } from '../utils/logic';

interface QrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  publishedUrl: string;
  canEdit?: boolean;
  onUpdateUrl?: (url: string) => void;
}

export function QrCodeModal({
  isOpen,
  onClose,
  publishedUrl,
  canEdit = false,
  onUpdateUrl,
}: QrCodeModalProps) {
  const defaultUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname.replace(/\/admin\/?$/, '/')}`
      : '';
  const effectiveUrl = publishedUrl || defaultUrl;
  const [urlInput, setUrlInput] = useState(effectiveUrl);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUrlInput(effectiveUrl);
    }
  }, [isOpen, effectiveUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const candidate = (canEdit ? urlInput : effectiveUrl).trim();
    if (!isSafeWebUrl(candidate)) {
      setQrDataUrl('');
      setError('Endereço do website indisponível.');
      return;
    }
    setError('');
    let active = true;
    QRCode.toDataURL(candidate, {
      width: 320,
      margin: 2,
      color: {
        dark: '#2B2118',
        light: '#FCF8EF',
      },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) {
          setQrDataUrl('');
          setError('Não foi possível gerar o QR Code para este endereço.');
        }
      });
    return () => {
      active = false;
    };
  }, [isOpen, urlInput, effectiveUrl, canEdit]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const targetUrl = (canEdit ? urlInput : effectiveUrl).trim();

  const handleSaveUrl = () => {
    if (!canEdit || !onUpdateUrl) return;
    const trimmed = urlInput.trim();
    if (!isSafeWebUrl(trimmed)) {
      setError('Informe um endereço válido começando com https:// ou http://');
      return;
    }
    onUpdateUrl(trimmed);
  };

  const handleCopy = async () => {
    if (!isSafeWebUrl(targetUrl)) return;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Não foi possível copiar automaticamente.');
    }
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = 'happy-new-year-2027-qrcode.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#9C7A3C]/40 bg-[#F6EFE2] p-6 text-[#2B2118] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#9C7A3C]/25 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9C7A3C]">
              Acesso por QR Code
            </p>
            <h2
              id="qr-modal-title"
              className="mt-1 font-serif text-2xl font-semibold text-[#2B2118]"
            >
              Compartilhar este presente
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de QR Code"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#5C4B3B] transition-colors hover:bg-[#EBE0CA] hover:text-[#2B2118]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <div className="flex h-60 w-60 items-center justify-center rounded-xl border border-[#9C7A3C]/35 bg-[#FCF8EF] p-3 shadow-inner">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR Code para abrir Happy New Year 2027"
                className="h-full w-full object-contain"
              />
            ) : (
              <p className="px-4 text-center text-xs text-[#5C4B3B]">
                Gerando código do website...
              </p>
            )}
          </div>

          <p className="mt-3 text-center text-xs leading-relaxed text-[#5C4B3B]">
            Este QR Code abre diretamente este website em modo de visualização.
          </p>
        </div>

        {canEdit ? (
          <>
            <div className="mt-5 space-y-2">
              <label
                htmlFor="qr-url-input"
                className="flex items-center gap-1.5 text-xs font-medium text-[#2B2118]"
              >
                <Link2 className="h-3.5 w-3.5 text-[#9C7A3C]" />
                Endereço publicado do website
              </label>
              <div className="flex gap-2">
                <input
                  id="qr-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onBlur={handleSaveUrl}
                  placeholder="https://seu-endereco-publicado"
                  className="min-w-0 flex-1 rounded-lg border border-[#9C7A3C]/40 bg-[#FCF8EF] px-3 py-2.5 text-sm text-[#2B2118] placeholder:text-[#5C4B3B]/50 focus:border-[#9C7A3C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copiar endereço"
                  className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#9C7A3C]/40 bg-[#EBE0CA] px-3 py-2 text-xs font-medium text-[#2B2118] transition-colors hover:bg-[#DFCFAF]"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              {error && <p className="text-xs text-[#6B2737]">{error}</p>}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              {onUpdateUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput(defaultUrl);
                    onUpdateUrl(defaultUrl);
                  }}
                  className="min-h-[44px] rounded-lg px-4 py-2 text-xs font-medium text-[#5C4B3B] transition-colors hover:bg-[#EBE0CA] hover:text-[#2B2118]"
                >
                  Usar endereço atual
                </button>
              )}
              <button
                type="button"
                onClick={handleDownload}
                disabled={!qrDataUrl}
                className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2B2118] px-5 py-2.5 text-xs font-medium text-[#FCF8EF] transition-colors hover:bg-[#3F3124] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-4 w-4" />
                Baixar PNG
              </button>
            </div>
          </>
        ) : (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copiar link deste website"
              className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#9C7A3C]/40 bg-[#EBE0CA] px-4 py-2 text-xs font-medium text-[#2B2118] transition-colors hover:bg-[#DFCFAF]"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Link copiado' : 'Copiar link'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrDataUrl}
              className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2B2118] px-5 py-2.5 text-xs font-medium text-[#FCF8EF] transition-colors hover:bg-[#3F3124] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              Baixar PNG
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

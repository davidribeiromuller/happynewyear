import React from 'react';
import { QrCode, ArrowRight } from 'lucide-react';
import { ASSET_BACKGROUNDS } from '../data/defaults';
import { OpeningConfig } from '../types/memory';

interface OpeningScreenProps {
  opening: OpeningConfig;
  onStart: () => void;
  onOpenQr: () => void;
}

function StarOrnament({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2L13.6 9.4L21 12L13.6 14.6L12 22L10.4 14.6L3 12L10.4 9.4L12 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function OpeningScreen({
  opening,
  onStart,
  onOpenQr,
}: OpeningScreenProps) {
  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#EFE6D5] px-4 py-10 text-[#2B2118]">
      {/* Vintage textured parchment background */}
      <img
        src={ASSET_BACKGROUNDS.vintagePaper}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(246,239,226,0.22)_0%,rgba(43,33,24,0.24)_100%)]"
      />

      {/* Quiet top-right QR access trigger */}
      <div className="fixed right-4 top-4 z-20 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={onOpenQr}
          className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[#9C7A3C]/45 bg-[#FCF8EF]/90 px-4 py-2 text-xs font-medium text-[#2B2118] shadow-sm backdrop-blur-sm transition-colors hover:bg-[#FCF8EF]"
        >
          <QrCode className="h-4 w-4 text-[#9C7A3C]" />
          <span>QR Code</span>
        </button>
      </div>

      {/* Central Vintage Card */}
      <button
        type="button"
        onClick={onStart}
        aria-label="Abrir presente digital Happy New Year 2027"
        className="group relative z-10 w-full max-w-xl animate-gentle-reveal rounded-sm border border-[#9C7A3C]/55 bg-[#F6EFE2]/95 p-3 text-center shadow-[0_28px_70px_-20px_rgba(43,33,24,0.38)] transition-transform duration-500 ease-out hover:-translate-y-1 focus-visible:outline-[#9C7A3C] sm:p-4"
      >
        {/* Inner decorative heirloom double frame */}
        <div className="vintage-grain relative flex flex-col items-center border border-[#9C7A3C]/45 px-6 py-12 sm:px-12 sm:py-16">
          {/* Corner botanical diamond ornaments */}
          <span
            aria-hidden="true"
            className="absolute left-3 top-3 h-3 w-3 rotate-45 border border-[#9C7A3C]/50"
          />
          <span
            aria-hidden="true"
            className="absolute right-3 top-3 h-3 w-3 rotate-45 border border-[#9C7A3C]/50"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 left-3 h-3 w-3 rotate-45 border border-[#9C7A3C]/50"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 h-3 w-3 rotate-45 border border-[#9C7A3C]/50"
          />

          {/* Delicate floating stars */}
          <div className="mb-8 flex items-center gap-4 text-[#9C7A3C]">
            <StarOrnament className="h-3 w-3 opacity-60 animate-twinkle-soft" />
            <span className="h-px w-10 bg-[#9C7A3C]/40" aria-hidden="true" />
            <StarOrnament className="h-5 w-5 animate-float-slow" />
            <span className="h-px w-10 bg-[#9C7A3C]/40" aria-hidden="true" />
            <StarOrnament className="h-3 w-3 opacity-60 animate-twinkle-soft" />
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#7D6336]">
            Edição Especial · 2027
          </p>

          <h1 className="mt-4 font-serif text-5xl font-medium leading-[1.08] tracking-tight text-[#2B2118] sm:text-6xl">
            {opening.headline || 'Happy New Year'}
          </h1>

          <p className="mt-3 font-serif text-lg italic text-[#5C4B3B] sm:text-xl">
            {opening.subtitle || '13 de julho de 2026 — 31 de dezembro de 2026'}
          </p>

          <div
            aria-hidden="true"
            className="my-8 flex w-full max-w-[200px] items-center gap-3 text-[#9C7A3C]"
          >
            <span className="h-px flex-1 bg-[#9C7A3C]/35" />
            <StarOrnament className="h-2.5 w-2.5 opacity-80" />
            <span className="h-px flex-1 bg-[#9C7A3C]/35" />
          </div>

          {/* Interactive wax-seal button */}
          <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#6B2737] text-[#F6EFE2] shadow-[0_10px_24px_-6px_rgba(107,39,55,0.55),inset_0_2px_4px_rgba(255,255,255,0.2)] transition-transform duration-300 group-hover:scale-105">
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-[#F2CB91]/40"
            />
            <span className="font-serif text-lg font-medium tracking-wider">
              Abrir
            </span>
          </span>

          <span className="mt-6 flex items-center gap-1.5 text-xs font-medium tracking-[0.14em] text-[#5C4B3B] uppercase transition-colors group-hover:text-[#2B2118]">
            <span>Clique no cartão para começar</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </button>

      <p className="relative z-10 mt-8 font-serif text-sm italic text-[#4B3C2D]">
        Um presente digital feito para ser descoberto por etapas.
      </p>
    </main>
  );
}

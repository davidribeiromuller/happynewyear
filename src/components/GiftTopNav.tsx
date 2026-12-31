import React from 'react';
import { QrCode } from 'lucide-react';
import { AppSection } from '../types/memory';

interface GiftTopNavProps {
  currentSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenQr: () => void;
  variant?: 'forest' | 'frost';
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'opening-letter', label: 'Carta' },
  { id: 'memories', label: 'Memórias' },
  { id: 'wrapped', label: 'Wrapped' },
  { id: 'gifts', label: '2027' },
  { id: 'final-letter', label: 'Final' },
];

export function GiftTopNav({
  currentSection,
  onNavigate,
  onOpenQr,
  variant = 'forest',
}: GiftTopNavProps) {
  const isMemoryChild =
    currentSection === 'timeline' ||
    currentSection === 'frozen' ||
    currentSection === 'thomas' ||
    currentSection === 'gallery';

  const barBg =
    variant === 'frost'
      ? 'border-[#8BA8AD]/20 bg-[#1B2426]/85 text-[#DCE7E8]'
      : 'border-[#D49651]/20 bg-[#201B0D]/85 text-[#FCF8EF]';

  const activeColor = variant === 'frost' ? 'text-[#DCE7E8] underline decoration-[#D49651] underline-offset-8' : 'text-[#F2CB91] underline decoration-[#D49651] underline-offset-8';

  return (
    <header
      className={`sticky top-0 z-30 w-full border-b backdrop-blur-md ${barBg}`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('opening')}
          className="shrink-0 whitespace-nowrap font-serif text-lg font-semibold tracking-tight text-[#FCF8EF] transition-opacity hover:opacity-80"
        >
          Our 2027
        </button>

        {/* Zone 2: Concise single-line nav links (hidden on very small widths; bottom mobile bar covers thumbs) */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentSection === item.id ||
              (item.id === 'memories' && isMemoryChild);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 text-xs font-medium tracking-wide transition-colors ${
                  isActive
                    ? activeColor
                    : 'text-[#FCF8EF]/70 hover:text-[#FCF8EF]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary utility action */}
        <button
          type="button"
          onClick={onOpenQr}
          aria-label="Abrir QR Code do site"
          className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D49651]/35 bg-[#393313]/60 px-3 py-1.5 text-xs font-medium text-[#F2CB91] transition-colors hover:bg-[#57460D]"
        >
          <QrCode className="h-3.5 w-3.5" />
          <span>QR Code</span>
        </button>
      </div>
    </header>
  );
}

export function GiftMobileTabBar({
  currentSection,
  onNavigate,
}: {
  currentSection: AppSection;
  onNavigate: (section: AppSection) => void;
}) {
  const isMemoryChild =
    currentSection === 'timeline' ||
    currentSection === 'frozen' ||
    currentSection === 'thomas' ||
    currentSection === 'gallery';

  return (
    <nav
      aria-label="Navegação rápida"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#D49651]/20 bg-[#201B0D]/95 backdrop-blur-md md:hidden"
    >
      <div className="grid h-14 grid-cols-5 items-center px-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            currentSection === item.id ||
            (item.id === 'memories' && isMemoryChild);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex min-h-[44px] items-center justify-center whitespace-nowrap text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#F2CB91]' : 'text-[#FCF8EF]/60'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

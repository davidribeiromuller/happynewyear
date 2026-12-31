import type { AnimationEvent } from 'react';

type StampKind = 'heart' | 'flower' | 'mail' | 'gift';
type StampTone = 'rust' | 'sage' | 'gold' | 'rose';

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="love-heart-icon">
      <path
        d="M12 20.4S4.7 16 2.8 11.7C1.1 7.8 3.5 4 7.3 4c2 0 3.6 1.1 4.7 2.7C13.1 5.1 14.7 4 16.7 4c3.8 0 6.2 3.8 4.5 7.7C19.3 16 12 20.4 12 20.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

function StampIcon({ kind }: { kind: StampKind }) {
  if (kind === 'heart') return <HeartIcon />;
  if (kind === 'flower') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="love-stamp-icon">
        <g fill="currentColor">
          <ellipse cx="12" cy="6.2" rx="3.1" ry="5.2" />
          <ellipse cx="12" cy="17.8" rx="3.1" ry="5.2" />
          <ellipse cx="6.2" cy="12" rx="5.2" ry="3.1" />
          <ellipse cx="17.8" cy="12" rx="5.2" ry="3.1" />
          <ellipse cx="7.9" cy="7.9" rx="3" ry="4.8" transform="rotate(-45 7.9 7.9)" />
          <ellipse cx="16.1" cy="16.1" rx="3" ry="4.8" transform="rotate(-45 16.1 16.1)" />
          <ellipse cx="16.1" cy="7.9" rx="3" ry="4.8" transform="rotate(45 16.1 7.9)" />
          <ellipse cx="7.9" cy="16.1" rx="3" ry="4.8" transform="rotate(45 7.9 16.1)" />
        </g>
        <circle cx="12" cy="12" r="2.6" fill="#D49A32" />
      </svg>
    );
  }
  if (kind === 'mail') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="love-stamp-icon">
        <rect x="3" y="5" width="18" height="14" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="m3.5 6 8.5 7 8.5-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="love-stamp-icon">
      <path d="M4 10h16v11H4zM3 7h18v4H3zM12 7v14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M12 7C9 7 7.5 5.8 7.5 4.5S9 2 10.5 3 12 7 12 7Zm0 0c3 0 4.5-1.2 4.5-2.5S15 2 13.5 3 12 7 12 7Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

function LoveStamp({ kind, tone }: { kind: StampKind; tone: StampTone }) {
  return (
    <span className={`love-stamp love-stamp-${tone}`}>
      <StampIcon kind={kind} />
      <span className="love-stamp-lines"><i /><i /></span>
    </span>
  );
}

interface LoveEnvelopeSceneProps {
  headline: string;
  subtitle: string;
  open: boolean;
  onOpen: () => void;
  onComplete: () => void;
}

export function LoveEnvelopeScene({ headline, subtitle, open, onOpen, onComplete }: LoveEnvelopeSceneProps) {
  const handleLetterAnimationEnd = (event: AnimationEvent<HTMLSpanElement>) => {
    if (open && event.target === event.currentTarget) onComplete();
  };

  return (
    <main className="love-envelope-page presentation-paper relative flex min-h-[100dvh] flex-col items-center justify-center overflow-x-hidden px-4 pb-32 pt-12 text-center text-[#2B2118] sm:px-6">
      <div className="love-scene-texture" aria-hidden="true" />
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
        <p className="love-scene-eyebrow">Uma carta guardada para você</p>
        <h1 className="love-scene-title">Sent With Love</h1>
        <p className="love-scene-headline">{headline}</p>
        <p className="love-scene-subtitle">{subtitle}</p>

        <div className={`love-envelope ${open ? 'is-opening' : ''}`}>
          <button
            type="button"
            onClick={onOpen}
            disabled={open}
            aria-label={open ? 'Abrindo a carta' : 'Abrir a carta'}
            aria-busy={open}
            className="love-envelope-button group"
          >
            <span className="love-envelope-base" aria-hidden="true" />
            <span
              className="love-envelope-letter vintage-grain"
              aria-hidden="true"
              onAnimationEnd={handleLetterAnimationEnd}
            >
              <span className="love-letter-stamps">
                <LoveStamp kind="heart" tone="rust" />
                <LoveStamp kind="flower" tone="sage" />
                <LoveStamp kind="mail" tone="gold" />
                <LoveStamp kind="gift" tone="rose" />
              </span>
              <span className="love-letter-heart-badge"><HeartIcon /></span>
              <span className="love-letter-lines"><i /><i /><i /></span>
            </span>
            <span className="love-envelope-pocket" aria-hidden="true" />
            <span className="love-envelope-flap" aria-hidden="true">
              <svg viewBox="0 0 400 480" preserveAspectRatio="none">
                <path d="M4 4 200 220 396 4" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              </svg>
            </span>
            <span className="love-envelope-seal" aria-hidden="true"><HeartIcon /></span>
          </button>
        </div>

        <p className="love-envelope-hint" aria-live="polite">
          {open ? 'Abrindo a carta...' : 'Toque no selo para abrir'}
        </p>
        <p className="love-scene-footer">{headline}</p>
      </div>
    </main>
  );
}

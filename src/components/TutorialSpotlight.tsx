import React, { useEffect, useState } from 'react';
import { getActiveTutorialStep } from '../game/prologue';
import { PrologueState } from '../game/types';

interface TutorialSpotlightProps {
  prologue: PrologueState;
  enabled: boolean;
}

interface SpotlightBox {
  left: number;
  top: number;
  width: number;
  height: number;
  label: string;
}

/**
 * Non-blocking tutorial spotlight overlay that ONLY runs while the tutorial is
 * active (!completed && !skipped). Highlights the exact UI icon/button the
 * player must press for the current tutorial step.
 */
export const TutorialSpotlight: React.FC<TutorialSpotlightProps> = ({
  prologue,
  enabled,
}) => {
  const [box, setBox] = useState<SpotlightBox | null>(null);
  const activeStep = getActiveTutorialStep(prologue);

  useEffect(() => {
    if (!enabled || !activeStep || !activeStep.spotlightTarget) {
      setBox(null);
      return;
    }

    const measure = () => {
      const primary = document.querySelector(
        `[data-tutorial-target="${activeStep.spotlightTarget}"]`
      ) as HTMLElement | null;
      const fallback = activeStep.spotlightFallback
        ? (document.querySelector(
            `[data-tutorial-target="${activeStep.spotlightFallback}"]`
          ) as HTMLElement | null)
        : null;

      const el =
        primary && primary.getBoundingClientRect().width > 0
          ? primary
          : fallback && fallback.getBoundingClientRect().width > 0
            ? fallback
            : null;

      if (!el) {
        setBox(null);
        return;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) {
        setBox(null);
        return;
      }

      const pad = 6;
      setBox({
        left: Math.max(2, rect.left - pad),
        top: Math.max(2, rect.top - pad),
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
        label: activeStep.spotlightLabel || '¡Pulsa aquí!',
      });
    };

    measure();
    const interval = window.setInterval(measure, 180);
    window.addEventListener('resize', measure);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', measure);
    };
  }, [enabled, activeStep?.id, activeStep?.spotlightTarget, activeStep?.spotlightFallback]);

  if (!box) return null;

  const showAbove = box.top > 68;
  const labelTop = showAbove ? box.top - 42 : box.top + box.height + 10;
  const centerX = box.left + box.width / 2;
  const clampedLabelLeft = Math.max(
    84,
    Math.min((typeof window !== 'undefined' ? window.innerWidth : 1024) - 84, centerX)
  );

  return (
    <div
      data-testid="tutorial-spotlight"
      className="fixed inset-0 z-[75] pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Crisp glowing amber frame around target button */}
      <div
        className="absolute rounded-2xl border-2 border-amber-300 shadow-[0_0_0_3px_rgba(251,191,36,0.35),0_0_24px_rgba(251,191,36,0.55)] transition-all duration-150"
        style={{
          left: box.left,
          top: box.top,
          width: box.width,
          height: box.height,
        }}
      />

      {/* Callout badge + pointing chevron */}
      <div
        className="absolute -translate-x-1/2 flex flex-col items-center gap-0.5 animate-bounce"
        style={{
          left: clampedLabelLeft,
          top: labelTop,
        }}
      >
        {!showAbove && (
          <span className="text-amber-300 text-sm leading-none drop-shadow">▲</span>
        )}
        <div className="px-2.5 py-1 rounded-xl bg-amber-400 text-neutral-950 font-black text-[10px] sm:text-[11px] whitespace-nowrap shadow-xl border border-amber-100">
          {box.label}
        </div>
        {showAbove && (
          <span className="text-amber-300 text-sm leading-none drop-shadow">▼</span>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  PROLOGUE_COMPLETION_REWARD,
  PROLOGUE_STEPS,
  PROLOGUE_STORY_SLIDES,
  TutorialTier,
  getActiveTutorialStep,
  getPrologueStepValue,
} from '../game/prologue';
import { PrologueState } from '../game/types';

const TIER_META: Record<TutorialTier, { label: string; color: string; bg: string }> = {
  basico: { label: 'Básico', color: '#34d399', bg: 'rgba(6,78,59,0.75)' },
  intermedio: { label: 'Intermedio', color: '#fbbf24', bg: 'rgba(120,53,15,0.75)' },
  avanzado: { label: 'Avanzado', color: '#c084fc', bg: 'rgba(88,28,135,0.75)' },
};

interface PrologueStoryModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

export const PrologueStoryModal: React.FC<PrologueStoryModalProps> = ({
  isOpen,
  onComplete,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);

  if (!isOpen) return null;

  const slide = PROLOGUE_STORY_SLIDES[slideIdx] || PROLOGUE_STORY_SLIDES[0];
  const isFirst = slideIdx === 0;
  const isLast = slideIdx === PROLOGUE_STORY_SLIDES.length - 1;

  return (
    <div
      data-testid="prologue-story-modal"
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6 bg-black/85 select-none"
    >
      <div
        className="w-full max-w-xl rounded-3xl border-2 p-4 sm:p-7 shadow-2xl text-neutral-100 flex flex-col gap-3 sm:gap-4 max-h-[95dvh] overflow-y-auto"
        style={{
          borderColor: slide.accentColor,
          background: `linear-gradient(155deg, ${slide.bgFrom} 0%, ${slide.bgTo} 100%)`,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl border bg-neutral-950/75 shrink-0"
              style={{ borderColor: slide.accentColor }}
            >
              {slide.icon}
            </div>
            <div>
              <div
                className="text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
                style={{ color: slide.accentColor }}
              >
                {slide.chapter}
              </div>
              <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
                {slide.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onComplete}
            className="text-[11px] font-bold text-neutral-300 hover:text-white px-2.5 py-1 rounded-xl bg-neutral-950/70 border border-neutral-700 cursor-pointer shrink-0"
          >
            Saltar
          </button>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed text-neutral-200 bg-neutral-950/60 border border-neutral-800/80 rounded-2xl p-3 sm:p-4">
          {slide.body}
        </p>

        <div
          className="rounded-xl px-3 py-2 text-[11px] sm:text-xs font-bold text-center border bg-neutral-950/75"
          style={{ borderColor: `${slide.accentColor}80`, color: slide.accentColor }}
        >
          {slide.highlight}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            {PROLOGUE_STORY_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setSlideIdx(idx)}
                aria-label={`Ir al capítulo ${idx + 1}`}
                className="h-2 rounded-full transition-all cursor-pointer"
                style={{
                  width: idx === slideIdx ? 22 : 8,
                  backgroundColor: idx === slideIdx ? slide.accentColor : '#52525b',
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                onClick={() => setSlideIdx((p) => Math.max(0, p - 1))}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-neutral-900 border border-neutral-700 text-neutral-200 hover:bg-neutral-800 cursor-pointer"
              >
                Anterior
              </button>
            )}
            {isLast ? (
              <button
                onClick={onComplete}
                className="px-4 py-2 rounded-xl text-xs font-black uppercase text-neutral-950 cursor-pointer shadow-lg"
                style={{ backgroundColor: slide.accentColor }}
              >
                ¡Iniciar Tutorial!
              </button>
            ) : (
              <button
                onClick={() => setSlideIdx((p) => Math.min(PROLOGUE_STORY_SLIDES.length - 1, p + 1))}
                className="px-4 py-2 rounded-xl text-xs font-black uppercase text-neutral-950 cursor-pointer shadow-lg"
                style={{ backgroundColor: slide.accentColor }}
              >
                Siguiente
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface PrologueTrackerProps {
  prologue: PrologueState;
  onOpenStory: () => void;
  onOpenGuide?: () => void;
  onOpenCrafting?: () => void;
  onOpenInventory?: () => void;
  onOpenMap?: () => void;
  onSkip?: () => void;
}

export const PrologueTracker: React.FC<PrologueTrackerProps> = ({
  prologue,
  onOpenStory,
  onOpenGuide,
  onOpenCrafting,
  onOpenInventory,
  onOpenMap,
  onSkip,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight <= 540 : false
  );

  if (prologue.completed || prologue.skipped) return null;

  const completedCount = PROLOGUE_STEPS.filter(
    (step) => getPrologueStepValue(prologue, step.id) >= step.target
  ).length;
  const activeStep = getActiveTutorialStep(prologue) || PROLOGUE_STEPS[PROLOGUE_STEPS.length - 1];
  const activeCurrent = Math.min(activeStep.target, getPrologueStepValue(prologue, activeStep.id));
  const tierMeta = TIER_META[activeStep.tier];

  return (
    <div
      data-testid="prologue-tracker"
      className={`fixed left-[max(8px,env(safe-area-inset-left))] top-[114px] sm:top-[144px] z-20 pointer-events-auto select-none ${
        collapsed ? 'w-auto' : 'w-[202px] sm:w-[238px] max-h-[calc(100dvh-270px)] overflow-y-auto'
      }`}
    >
      <div className="bg-stone-950/92 border border-amber-700/70 rounded-md shadow-xl overflow-hidden text-stone-100">
        {/* Header with clear [-] minimize toggle */}
        <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#1e1812] border-b border-amber-900/50">
          <button
            onClick={() => setCollapsed((p) => !p)}
            className="flex items-center gap-1.5 text-[9px] font-bold uppercase text-amber-200 cursor-pointer truncate"
          >
            <span>📜</span>
            <span className="truncate">
              {collapsed ? `Guía ${completedCount}/${PROLOGUE_STEPS.length}` : `Guía Imperial (${completedCount}/${PROLOGUE_STEPS.length})`}
            </span>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            {!collapsed && onOpenGuide && (
              <button
                onClick={onOpenGuide}
                className="text-[9px] px-1 py-0.5 rounded bg-stone-900 border border-sky-700/70 text-sky-200 hover:text-white cursor-pointer"
                title="Abrir Códice"
                aria-label="Abrir Códice"
              >
                📘
              </button>
            )}
            {!collapsed && (
              <button
                onClick={onOpenStory}
                className="text-[9px] px-1 py-0.5 rounded bg-stone-900 border border-amber-700/70 text-amber-200 hover:text-white cursor-pointer"
                title="Ver crónica de Zan Dur"
                aria-label="Ver crónica de Zan Dur"
              >
                📖
              </button>
            )}
            <button
              onClick={() => setCollapsed((p) => !p)}
              className="w-5 h-4 rounded bg-stone-900 hover:bg-stone-800 border border-stone-600 text-[10px] font-mono font-bold text-amber-200 flex items-center justify-center cursor-pointer leading-none"
              aria-label={collapsed ? 'Expandir guía' : 'Minimizar guía'}
              title={collapsed ? 'Expandir' : 'Minimizar'}
            >
              {collapsed ? '+' : '−'}
            </button>
          </div>
        </div>

        {/* Active Step Card (hidden cleanly when minimized) */}
        {!collapsed && (
        <div className="p-2 space-y-1.5">
          <div
            onClick={() => collapsed && setCollapsed(false)}
            className={`rounded-xl px-2 py-1.5 border border-amber-500/80 bg-amber-950/45 text-[10px] ${
              collapsed ? 'cursor-pointer' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1 font-bold">
              <span className="text-amber-100 truncate">
                {activeStep.icon} {activeStep.index + 1}. {activeStep.title}
              </span>
              <span className="font-mono tabular-nums text-amber-300 shrink-0">
                {activeCurrent}/{activeStep.target}
              </span>
            </div>

            <div className="flex items-center gap-1.5 mt-1">
              <span
                className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded"
                style={{ color: tierMeta.color, backgroundColor: tierMeta.bg }}
              >
                {tierMeta.label}
              </span>
              <span className="text-[9px] text-amber-200/90 leading-snug line-clamp-2">
                {activeStep.hintMessage}
              </span>
            </div>

            {/* Quick contextual button */}
            {(activeStep.id === 'open_forge' || activeStep.id === 'forge') && onOpenCrafting && (
              <button
                onClick={onOpenCrafting}
                className="mt-1.5 w-full py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 text-[9px] font-black uppercase cursor-pointer"
              >
                Abrir La Forja [C]
              </button>
            )}
            {(activeStep.id === 'open_inventory' || activeStep.id === 'equip_sword') && onOpenInventory && (
              <button
                onClick={onOpenInventory}
                className="mt-1.5 w-full py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 text-[9px] font-black uppercase cursor-pointer"
              >
                Abrir Mochila [I]
              </button>
            )}
            {activeStep.id === 'open_map' && onOpenMap && (
              <button
                onClick={onOpenMap}
                className="mt-1.5 w-full py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-neutral-950 text-[9px] font-black uppercase cursor-pointer"
              >
                Abrir Mapa [M]
              </button>
            )}
          </div>

          {!collapsed && (
            <>
              <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                {PROLOGUE_STEPS.map((step) => {
                  const current = Math.min(step.target, getPrologueStepValue(prologue, step.id));
                  const done = current >= step.target;
                  const active = step.id === activeStep.id && !done;
                  return (
                    <div
                      key={step.id}
                      className={`rounded-lg px-2 py-1 border text-[9px] flex items-center justify-between gap-1 ${
                        done
                          ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
                          : active
                            ? 'bg-amber-950/35 border-amber-600/70 text-amber-100 font-bold'
                            : 'bg-neutral-900/70 border-neutral-800 text-neutral-400'
                      }`}
                    >
                      <span className="truncate">
                        {done ? '✅' : step.icon} {step.index + 1}. {step.title}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {current}/{step.target}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-1 border-t border-neutral-800 flex items-center justify-between gap-1 text-[9px] font-mono">
                <span className="text-amber-300 truncate">
                  +{PROLOGUE_COMPLETION_REWARD.gold}🪙 +{PROLOGUE_COMPLETION_REWARD.diamonds}💠 +{PROLOGUE_COMPLETION_REWARD.stars}⭐
                </span>
                {onSkip && (
                  <button
                    onClick={onSkip}
                    className="text-neutral-400 hover:text-white underline font-sans cursor-pointer shrink-0"
                  >
                    Saltar
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        )}
      </div>
    </div>
  );
};

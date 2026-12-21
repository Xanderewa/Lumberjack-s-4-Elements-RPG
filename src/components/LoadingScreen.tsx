import React, { useEffect, useState } from 'react';
import {
  PORTAL_LOADING_THEMES,
  PORTAL_MIN_LEVELS,
  STARTUP_ASSET_LAYERS,
  STARTUP_LOADING_TIPS,
} from '../game/prologue';
import { PortalTransitionState } from '../game/types';

interface StartupLoadingScreenProps {
  progress: number;
  stageLabel: string;
}

const EMBER_PARTICLES = [
  { left: '12%', delay: '0s', size: 4, color: '#fbbf24' },
  { left: '24%', delay: '0.6s', size: 3, color: '#34d399' },
  { left: '38%', delay: '1.2s', size: 5, color: '#fb923c' },
  { left: '53%', delay: '0.3s', size: 3, color: '#fde68a' },
  { left: '67%', delay: '0.9s', size: 4, color: '#34d399' },
  { left: '79%', delay: '1.5s', size: 4, color: '#fbbf24' },
  { left: '88%', delay: '0.4s', size: 3, color: '#fb923c' },
];

export const StartupLoadingScreen: React.FC<StartupLoadingScreenProps> = ({
  progress,
  stageLabel,
}) => {
  const [tipIndex, setTipIndex] = useState(0);
  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % STARTUP_LOADING_TIPS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      data-testid="startup-loading-screen"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-3 sm:p-5 text-neutral-100 select-none overflow-hidden bg-neutral-950"
    >
      {/* Layer 1: Key art backdrop */}
      {!bgFailed && (
        <img
          src="/art/title_key_art.jpg"
          alt="Ciudadela Imperial de Zan Dur y portales elementales"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-105"
        />
      )}

      {/* Layer 2: Multi-stop atmospheric scrim */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(6,78,59,0.55) 0%, rgba(9,13,18,0.82) 55%, rgba(5,7,10,0.96) 100%)',
        }}
      />

      {/* Layer 3: Subtle floating embers */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {EMBER_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="absolute bottom-6 rounded-full opacity-75 animate-bounce"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              animationDelay: p.delay,
              animationDuration: `${2.2 + (idx % 3) * 0.6}s`,
            }}
          />
        ))}
      </div>

      {/* Layer 4: Foreground HUD */}
      <div className="relative z-10 w-full max-w-lg flex flex-col items-center gap-3 sm:gap-4 max-h-[96dvh] overflow-y-auto py-1">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-emerald-950/92 border-2 border-emerald-400/85 shadow-2xl flex items-center justify-center text-2xl sm:text-3xl shrink-0">
            🌲
          </div>
          <div className="text-left">
            <div className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.22em] text-emerald-300 font-bold">
              Continente Zan Dur · Shy Wu Zar
            </div>
            <h1 className="text-lg sm:text-2xl font-black uppercase tracking-tight text-white leading-tight">
              Zan Dur: 4 Elements RPG
            </h1>
            <p className="text-[11px] sm:text-xs text-amber-300 font-bold uppercase tracking-wider mt-0.5">
              Imperio · Forja Imperial · 4 Santuarios Elementales
            </p>
          </div>
        </div>

        <div className="w-full bg-neutral-950/92 border border-emerald-600/75 rounded-2xl p-3 sm:p-4 shadow-2xl space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-neutral-200 font-semibold truncate pr-2">{stageLabel}</span>
            <span className="text-emerald-300 font-black tabular-nums">{clamped}%</span>
          </div>

          <div className="w-full h-2.5 bg-neutral-900 rounded-full overflow-hidden border border-neutral-800">
            <div
              className="h-full rounded-full transition-all duration-200 ease-out"
              style={{
                width: `${clamped}%`,
                background: 'linear-gradient(90deg, #10b981 0%, #34d399 55%, #facc15 100%)',
              }}
            />
          </div>

          {/* Asset loading layer checklist */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
            {STARTUP_ASSET_LAYERS.map((layer) => {
              const ready = clamped >= layer.threshold;
              return (
                <div
                  key={layer.id}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] ${
                    ready
                      ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                      : 'bg-neutral-900/80 border-neutral-800 text-neutral-400'
                  }`}
                >
                  <span className="shrink-0">{ready ? '✅' : layer.icon}</span>
                  <span className="truncate">{layer.label}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-neutral-800/90 flex items-start gap-2">
            <span className="text-sm shrink-0 mt-0.5">⚒️</span>
            <p className="text-[10px] sm:text-[11px] leading-relaxed text-neutral-300">
              {STARTUP_LOADING_TIPS[tipIndex]}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PortalLoadingOverlayProps {
  transition: PortalTransitionState;
}

export const PortalLoadingOverlay: React.FC<PortalLoadingOverlayProps> = ({
  transition,
}) => {
  const [bgFailed, setBgFailed] = useState(false);
  useEffect(() => {
    setBgFailed(false);
  }, [transition.bannerArt]);
  const theme = PORTAL_LOADING_THEMES[transition.dungeonId] || PORTAL_LOADING_THEMES.overworld;
  const minLevel = PORTAL_MIN_LEVELS[transition.dungeonId] ?? 1;
  const clamped = Math.max(0, Math.min(100, Math.round(transition.progress)));
  const bgSrc = transition.bannerArt || '/art/loading_portal_art.jpg';
  const displayTitle = transition.titleOverride || theme.title;
  const displaySubtitle = transition.subtitleOverride || theme.subtitle;

  const portalLayers = [
    { label: 'Sello dimensional y terreno', done: clamped >= 28 },
    { label: 'Texturas, luces y niebla del reino', done: clamped >= 58 },
    { label: 'Entidades, cofres y guardián', done: clamped >= 88 },
  ];

  return (
    <div
      data-testid="portal-loading-overlay"
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center p-3 sm:p-5 text-neutral-100 select-none overflow-hidden bg-neutral-950"
    >
      {/* Layer 1: Portal key art */}
      {!bgFailed && (
        <img
          src={bgSrc}
          alt={displayTitle}
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-105"
        />
      )}

      {/* Layer 2: Realm-tinted atmosphere */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 30%, ${theme.bgFrom}cc 0%, ${theme.bgTo}f2 82%)`,
        }}
      />

      {/* Layer 3: Foreground progress panel */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-3 sm:gap-4">
        <div
          className="w-14 h-14 sm:w-18 sm:h-18 rounded-3xl flex items-center justify-center text-3xl sm:text-4xl border-2 shadow-2xl"
          style={{
            backgroundColor: 'rgba(10, 10, 14, 0.88)',
            borderColor: theme.accentColor,
          }}
        >
          {theme.icon}
        </div>

        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] font-bold">
            <span style={{ color: theme.accentColor }}>
              {transition.floor > 0 ? `Escalón ${transition.floor}` : 'Viaje Regional'}
            </span>
            <span className="text-neutral-500">·</span>
            <span className="text-neutral-200">Nivel mín. {minLevel}</span>
          </div>
          <h2 className="text-lg sm:text-2xl font-black uppercase tracking-tight text-white">
            {displayTitle}
          </h2>
          <p className="text-[11px] sm:text-xs text-neutral-300">{displaySubtitle}</p>
        </div>

        <div
          className="w-full bg-neutral-950/92 rounded-2xl p-3 sm:p-4 shadow-2xl space-y-2.5 border"
          style={{ borderColor: `${theme.accentColor}99` }}
        >
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-neutral-200 truncate pr-2">{transition.stageLabel}</span>
            <span className="font-black tabular-nums" style={{ color: theme.accentColor }}>
              {clamped}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-neutral-900 rounded-full overflow-hidden border border-neutral-800">
            <div
              className="h-full rounded-full transition-all duration-150 ease-out"
              style={{
                width: `${clamped}%`,
                backgroundColor: theme.accentColor,
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-1 pt-0.5">
            {portalLayers.map((pl) => (
              <div
                key={pl.label}
                className="flex items-center gap-1.5 text-[10px] font-mono text-neutral-300"
              >
                <span>{pl.done ? '✅' : '⏳'}</span>
                <span className={pl.done ? 'text-white' : 'text-neutral-400'}>{pl.label}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-neutral-800/80 text-neutral-300">
            <span className="truncate">
              Guardián: <strong className="text-white">{theme.bossName}</strong>
            </span>
            <span className="font-mono text-amber-300 shrink-0 ml-2">Nv. {minLevel}+</span>
          </div>

          <div className="pt-1.5 border-t border-neutral-800/80 text-[10px] sm:text-[11px] text-neutral-300 leading-relaxed flex items-start gap-2">
            <span className="shrink-0">🧭</span>
            <span>{theme.tip}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

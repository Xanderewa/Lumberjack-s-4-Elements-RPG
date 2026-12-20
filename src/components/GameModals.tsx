import React, { useEffect, useState } from 'react';
import { DifficultyMode, GameMode, PlayerClass, PlayerStats } from '../game/types';
import { CLASS_PROFILES } from '../game/rules';
import { DIFFICULTY_PROFILES } from '../game/quests';
import { HERO_SKINS, getClassPortraitUrl } from '../game/skins';
import { PWAInstallButton } from './PWAInstallButton';

interface GameModalsProps {
  state: GameMode;
  stats: PlayerStats;
  fallenInfo?: { lostGold: number; lostXp: number; respawnHp: number } | null;
  isMusicMuted?: boolean;
  onToggleMusic?: () => void;
  onOpenGuide?: () => void;
  onStart: (selectedClass?: PlayerClass, difficulty?: DifficultyMode) => void;
  onChangeDifficulty: (mode: DifficultyMode) => void;
  onResume: () => void;
  onRespawn: () => void;
  onRestart: () => void;
  onGoTitle: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  state,
  stats,
  fallenInfo,
  isMusicMuted = false,
  onToggleMusic,
  onOpenGuide,
  onStart,
  onChangeDifficulty,
  onResume,
  onRespawn,
  onRestart,
  onGoTitle,
}) => {
  const [selectedClass, setSelectedClass] = useState<PlayerClass>(stats.playerClass || 'lumberjack');
  const [difficulty, setDifficulty] = useState<DifficultyMode>(stats.difficulty || 'normal');
  const [bgFailed, setBgFailed] = useState(false);
  const [brokenPortraits, setBrokenPortraits] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setDifficulty(stats.difficulty || 'normal');
  }, [stats.difficulty]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        onStart(selectedClass, difficulty);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, onStart, selectedClass, difficulty]);

  if (state === 'playing') return null;

  return (
    <div
      className={`fixed inset-0 z-40 flex select-none ${
        state === 'title'
          ? 'items-end justify-center pb-3 sm:pb-5 px-2.5 sm:px-4 bg-neutral-950 overflow-hidden'
          : 'items-center justify-center p-3 sm:p-4 bg-black/75'
      }`}
    >
      {/* Full-bleed Key Art Backdrop on Title Screen */}
      {state === 'title' && (
        <>
          {!bgFailed && (
            <img
              src="/art/title_key_art.jpg"
              alt="Campamento de supervivencia Zar Du frente a los 4 portales elementales"
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
            />
          )}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(6,12,16,0.35) 0%, rgba(6,12,16,0.18) 38%, rgba(6,10,14,0.82) 72%, rgba(5,7,10,0.96) 100%)',
            }}
          />

          {/* Floating top-right title controls */}
          <div className="absolute top-[max(10px,env(safe-area-inset-top))] right-[max(10px,env(safe-area-inset-right))] z-20 flex items-center gap-1.5">
            {onOpenGuide && (
              <button
                onClick={onOpenGuide}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-950/90 hover:bg-neutral-900 border border-sky-500/80 text-sky-200 text-[11px] font-bold flex items-center gap-1 shadow-xl cursor-pointer"
                aria-label="Abrir Guía e Instrucciones"
              >
                <span>📘</span>
                <span className="hidden sm:inline">Guía</span>
              </button>
            )}
            {onToggleMusic && (
              <button
                onClick={onToggleMusic}
                className="w-8 h-8 rounded-xl bg-neutral-950/90 hover:bg-neutral-900 border border-emerald-500/80 text-emerald-200 text-sm flex items-center justify-center shadow-xl cursor-pointer"
                title={isMusicMuted ? 'Activar música de fondo' : 'Silenciar música de fondo'}
                aria-label={isMusicMuted ? 'Activar música' : 'Silenciar música'}
              >
                {isMusicMuted ? '🔇' : '🎵'}
              </button>
            )}
          </div>
        </>
      )}

      {/* 1. TITLE SCREEN */}
      {state === 'title' && (
        <div className="relative z-10 w-full max-w-3xl max-h-[92dvh] overflow-y-auto flex flex-col items-center gap-2 sm:gap-2.5 text-neutral-100">
          {/* Title Crest floating cleanly over art */}
          <div className="text-center mb-0.5">
            <div className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.26em] text-emerald-300 font-bold">
              Shy Wu Zar · Zar Du
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white uppercase leading-none drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]">
              Lumberjack&apos;s Quest 3D
            </h1>
            <p className="text-[11px] sm:text-xs font-bold text-amber-300 mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              Supervivencia · Forja +10 · 10 Skins · 4 Salas Elementales
            </p>
          </div>

          {/* Main Compact Command Card */}
          <div className="w-full bg-neutral-950/90 border-2 border-emerald-500/75 rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 shadow-2xl flex flex-col gap-2">
            {/* 3 Starter Class Cards with AI Portraits */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {(['lumberjack', 'dwarf', 'mage'] as PlayerClass[]).map((cKey) => {
                const prof = CLASS_PROFILES[cKey];
                const isSelected = selectedClass === cKey;
                const portrait = getClassPortraitUrl(cKey);
                const failed = brokenPortraits[`cls_${cKey}`];
                return (
                  <button
                    key={cKey}
                    onClick={() => setSelectedClass(cKey)}
                    className={`flex items-center gap-2 text-left p-1.5 sm:p-2 rounded-xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-950/95 border-emerald-400'
                        : 'bg-neutral-900/90 border-neutral-800 hover:border-neutral-600'
                    }`}
                  >
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg overflow-hidden border border-neutral-700 shrink-0 bg-neutral-950">
                      {!failed ? (
                        <img
                          src={portrait}
                          alt={prof.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenPortraits((p) => ({ ...p, [`cls_${cKey}`]: true }))
                          }
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-lg">
                          {prof.icon}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <strong className="text-[11px] sm:text-xs text-white block truncate">
                        {prof.name}
                      </strong>
                      <span className="text-[9px] sm:text-[10px] text-amber-300 font-semibold block truncate">
                        {prof.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Preview strip of all 10 AI hero skins */}
            <div className="hidden sm:flex [@media(max-height:520px)]:hidden items-center justify-between gap-2 bg-neutral-900/80 border border-neutral-800 rounded-xl px-2.5 py-1.5">
              <span className="text-[10px] font-bold uppercase text-neutral-300 shrink-0">
                10 Skins IA
              </span>
              <div className="flex items-center gap-1 overflow-x-auto">
                {HERO_SKINS.map((skin) => (
                  <div
                    key={skin.id}
                    title={`${skin.name} · ${skin.role}`}
                    className="w-7 h-7 rounded-lg overflow-hidden border shrink-0 bg-neutral-950"
                    style={{ borderColor: skin.starter ? skin.accentColor : '#3f3f46' }}
                  >
                    {!brokenPortraits[skin.id] ? (
                      <img
                        src={skin.portraitUrl}
                        alt={skin.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenPortraits((p) => ({ ...p, [skin.id]: true }))
                        }
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs">
                        {skin.icon}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Difficulty Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              {(['weak', 'normal', 'extreme'] as DifficultyMode[]).map((mode) => {
                const prof = DIFFICULTY_PROFILES[mode];
                const active = difficulty === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => {
                      setDifficulty(mode);
                      onChangeDifficulty(mode);
                    }}
                    className={`py-1 sm:py-1.5 px-2 rounded-xl border text-[10px] sm:text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-neutral-800 border-amber-400 text-white'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-600'
                    }`}
                  >
                    {prof.badge}
                  </button>
                );
              })}
            </div>

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                data-start="true"
                onClick={() => onStart(selectedClass, difficulty)}
                className="flex-1 sm:flex-none px-7 sm:px-9 py-2 sm:py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl transition-all cursor-pointer active:scale-95"
              >
                ¡Comenzar Aventura!
              </button>
              {onOpenGuide && (
                <button
                  onClick={onOpenGuide}
                  className="px-3.5 py-2 sm:py-2.5 rounded-2xl bg-neutral-900 hover:bg-neutral-800 border border-sky-600/80 text-sky-200 font-bold text-xs uppercase cursor-pointer"
                >
                  📘 Guía
                </button>
              )}
              <PWAInstallButton />
            </div>

            <div className="text-[9px] sm:text-[10px] text-neutral-400 font-medium text-center truncate">
              WASD Mover · Espacio Acción · Q/E/F/G/R Habilidades · C Forja · I Mochila · J Misiones · N Hablar · M Mapa
            </div>
          </div>
        </div>
      )}

      {/* 2. PAUSED MODAL */}
      {state === 'paused' && (
        <div className="w-full max-w-sm bg-neutral-900 border-2 border-neutral-700 rounded-3xl p-5 sm:p-6 shadow-2xl text-center flex flex-col items-center gap-3 text-neutral-100">
          <span className="text-3xl">⏸️</span>
          <h2 className="text-xl font-black uppercase tracking-wider text-amber-300">
            JUEGO EN PAUSA
          </h2>
          <p className="text-xs text-neutral-400">
            El bosque, el subterráneo y las mazmorras están detenidos.
          </p>

          <div className="w-full flex flex-col gap-1.5">
            <span className="text-[10px] uppercase font-bold text-neutral-400">Dificultad</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['weak', 'normal', 'extreme'] as DifficultyMode[]).map((mode) => {
                const prof = DIFFICULTY_PROFILES[mode];
                const active = (stats.difficulty || 'normal') === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => onChangeDifficulty(mode)}
                    className={`py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                      active
                        ? 'bg-neutral-800 border-amber-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-600'
                    }`}
                  >
                    {prof.badge}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-full flex flex-col gap-2 pt-1">
            <button
              onClick={onResume}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-neutral-950 font-black text-sm uppercase tracking-wider transition-colors cursor-pointer"
            >
              Reanudar [Esc / P]
            </button>
            <div className="grid grid-cols-2 gap-2">
              {onOpenGuide && (
                <button
                  onClick={onOpenGuide}
                  className="py-2 rounded-xl bg-sky-950 hover:bg-sky-900 border border-sky-600 text-sky-200 font-bold text-xs cursor-pointer"
                >
                  📘 Guía
                </button>
              )}
              {onToggleMusic && (
                <button
                  onClick={onToggleMusic}
                  className="py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-emerald-200 font-bold text-xs cursor-pointer"
                >
                  {isMusicMuted ? '🔇 Música OFF' : '🎵 Música ON'}
                </button>
              )}
            </div>
            <button
              onClick={onRestart}
              className="w-full py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Reiniciar Partida
            </button>
            <button
              onClick={onGoTitle}
              className="w-full py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Menú Principal
            </button>
          </div>
        </div>
      )}

      {/* 3. HAS CAÍDO */}
      {state === 'fallen' && (
        <div className="w-full max-w-md bg-neutral-950 border-2 border-red-700/80 rounded-3xl p-5 sm:p-7 shadow-2xl text-center flex flex-col items-center gap-4 text-neutral-100">
          <span className="text-4xl">💀🪓</span>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-wider text-red-500">
              HAS CAÍDO EN COMBATE
            </h2>
            <p className="text-xs text-neutral-300 mt-1">
              Conservas tu inventario, armas, skins y mazmorras desbloqueadas.
            </p>
          </div>

          <div className="w-full bg-neutral-900 border border-neutral-800 rounded-2xl p-4 text-left font-mono space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-neutral-400 uppercase">Oro Perdido (-20%):</span>
              <strong className="text-red-400 tabular-nums">
                -{fallenInfo?.lostGold ?? Math.floor(stats.gold * 0.2)} 🪙
              </strong>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-neutral-400 uppercase">XP Perdida (-10%):</span>
              <strong className="text-orange-400 tabular-nums">
                -{fallenInfo?.lostXp ?? Math.floor(stats.xp * 0.1)} XP
              </strong>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-neutral-400 uppercase">Nivel Conservado:</span>
              <strong className="text-sky-400 tabular-nums">Nivel {stats.level}</strong>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-neutral-400 uppercase">Salud de Reaparición:</span>
              <strong className="text-emerald-400 tabular-nums">
                50% HP ({fallenInfo?.respawnHp ?? Math.floor(stats.maxHp * 0.5)} HP)
              </strong>
            </div>
          </div>

          <button
            data-start="true"
            onClick={onRespawn}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black text-sm uppercase tracking-wider shadow-xl transition-transform active:scale-95 cursor-pointer"
          >
            Reaparecer en La Forja (50% HP)
          </button>
        </div>
      )}

      {/* 4. VICTORY */}
      {state === 'victory' && (
        <div className="w-full max-w-md bg-gradient-to-b from-neutral-950 via-amber-950/40 to-neutral-950 border-2 border-yellow-500/80 rounded-3xl p-6 sm:p-8 shadow-2xl text-center flex flex-col items-center gap-5 text-neutral-100">
          <span className="text-5xl">🏆👑</span>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-yellow-400">
              ¡VICTORIA SUPREMA!
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              ¡Has derrotado al temido Rey Liche en el Abismo Infernal y liberado Shy Wu Zar!
            </p>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 bg-neutral-900/90 border border-amber-600/50 rounded-2xl p-4 text-left font-mono">
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Nivel Final</span>
              <strong className="text-sm text-yellow-300 tabular-nums">Nivel {stats.level}</strong>
            </div>
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Minerales</span>
              <strong className="text-sm text-sky-300 tabular-nums">{stats.rocksMined} ⛏️</strong>
            </div>
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Oro</span>
              <strong className="text-sm text-amber-300 tabular-nums">{stats.gold} 🪙</strong>
            </div>
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Vencidos</span>
              <strong className="text-sm text-rose-300 tabular-nums">{stats.enemiesDefeated} ⚔️</strong>
            </div>
          </div>

          <button
            data-start="true"
            onClick={onRestart}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-neutral-950 font-black text-sm uppercase tracking-wider shadow-xl transition-transform active:scale-95 cursor-pointer"
          >
            Continuar la Exploración
          </button>
        </div>
      )}
    </div>
  );
};

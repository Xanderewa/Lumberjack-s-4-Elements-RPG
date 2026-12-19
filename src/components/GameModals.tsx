import React, { useEffect, useState } from 'react';
import { DifficultyMode, GameMode, PlayerClass, PlayerStats } from '../game/types';
import { CLASS_PROFILES } from '../game/rules';
import { DIFFICULTY_PROFILES } from '../game/quests';
import { PWAInstallButton } from './PWAInstallButton';

interface GameModalsProps {
  state: GameMode;
  stats: PlayerStats;
  fallenInfo?: { lostGold: number; lostXp: number; respawnHp: number } | null;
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
  onStart,
  onChangeDifficulty,
  onResume,
  onRespawn,
  onRestart,
  onGoTitle
}) => {
  const [selectedClass, setSelectedClass] = useState<PlayerClass>(stats.playerClass || 'lumberjack');
  const [difficulty, setDifficulty] = useState<DifficultyMode>(stats.difficulty || 'normal');

  useEffect(() => {
    setDifficulty(stats.difficulty || 'normal');
  }, [stats.difficulty]);

  // Listen for Enter / Space on Title screen to start immediately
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
          ? 'items-end justify-center pb-5 sm:pb-8 px-3 sm:px-4 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none'
          : 'items-center justify-center p-3 sm:p-4 bg-black/70'
      }`}
    >
      {/* 1. TITLE SCREEN OVER LIVE 3D FORGE FLYOVER */}
      {state === 'title' && (
        <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-neutral-950/92 border-2 border-emerald-500/80 rounded-3xl p-3.5 sm:p-5 shadow-2xl text-center flex flex-col items-center gap-2 sm:gap-3 text-neutral-100 pointer-events-auto">
          <div className="w-full flex flex-col items-center">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase drop-shadow-md">
              LUMBERJACK&apos;S QUEST 3D
            </h1>
            <p className="text-xs font-bold text-amber-400 mt-0.5">
              Action RPG · Modelado 3D &amp; Texturas PBR · El Subsuelo y 4 Mazmorras
            </p>
          </div>

          {/* Class Selection Grid */}
          <div className="w-full text-left">
            <div className="grid grid-cols-3 gap-2">
              {(['lumberjack', 'dwarf', 'mage'] as PlayerClass[]).map(cKey => {
                const prof = CLASS_PROFILES[cKey];
                const isSelected = selectedClass === cKey;
                return (
                  <button
                    key={cKey}
                    onClick={() => setSelectedClass(cKey)}
                    className={`flex flex-col items-center text-center p-2 rounded-2xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-950/95 border-emerald-400 ring-2 ring-emerald-500/40'
                        : 'bg-neutral-900/90 border-neutral-800 hover:border-neutral-700 opacity-85'
                    }`}
                  >
                    <span className="text-xl">{prof.icon}</span>
                    <strong className="text-xs text-white block">{prof.name}</strong>
                    <span className="text-[10px] text-amber-300 font-semibold">{prof.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Class Description */}
            <div className="mt-2 bg-neutral-900/90 border border-neutral-800 rounded-xl px-3 py-1.5 text-[11px] text-neutral-300">
              <span className="font-bold text-emerald-400 mr-1">{CLASS_PROFILES[selectedClass].name}:</span>
              {CLASS_PROFILES[selectedClass].description}
            </div>
          </div>

          {/* Difficulty Selector */}
          <div className="w-full flex flex-col gap-1.5">
            <div className="grid grid-cols-3 gap-2">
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
                    className={`py-1.5 px-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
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
            <p className="text-[10px] text-neutral-400">
              {DIFFICULTY_PROFILES[difficulty].description}
            </p>
          </div>

          {/* Primary Action Button */}
          <div className="flex flex-wrap items-center justify-center gap-2 w-full">
            <button
              data-start="true"
              onClick={() => onStart(selectedClass, difficulty)}
              className="w-full sm:w-auto px-8 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-black text-sm uppercase tracking-wider shadow-xl transition-all cursor-pointer active:scale-95"
            >
              ¡Comenzar Partida! [Enter / Espacio]
            </button>
            <PWAInstallButton />
          </div>

          <div className="text-[10px] text-neutral-400 font-medium">
            WASD Mover · Espacio Acción · J Misiones · N Hablar · V Cámara 3D · 1-4 Herramientas
          </div>
        </div>
      )}

      {/* 2. PAUSED MODAL */}
      {state === 'paused' && (
        <div className="w-full max-w-sm bg-neutral-900 border-2 border-neutral-700 rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center gap-4 text-neutral-100">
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

          <div className="w-full flex flex-col gap-2.5 pt-1">
            <button
              onClick={onResume}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-neutral-950 font-black text-sm uppercase tracking-wider transition-colors cursor-pointer"
            >
              Reanudar [Esc / P]
            </button>
            <button
              onClick={onRestart}
              className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Reiniciar Partida
            </button>
            <button
              onClick={onGoTitle}
              className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Menú Principal
            </button>
          </div>
        </div>
      )}

      {/* 3. HAS CAÍDO (ROGUELITE DEATH MODAL - Critical Priority) */}
      {state === 'fallen' && (
        <div className="w-full max-w-md bg-neutral-950 border-2 border-red-700/80 rounded-3xl p-5 sm:p-7 shadow-2xl text-center flex flex-col items-center gap-4 text-neutral-100 animate-in fade-in zoom-in-95">
          <span className="text-4xl animate-pulse">💀🪓</span>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-wider text-red-500">
              HAS CAÍDO EN COMBATE
            </h2>
            <p className="text-xs text-neutral-300 mt-1">
              Las fuerzas oscuras te han vencido, pero tu alma es inquebrantable. Conservas todo tu inventario, armas y mazmorras desbloqueadas.
            </p>
          </div>

          {/* Penalties & Survival Status */}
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
              <strong className="text-sky-400 tabular-nums">Nivel {stats.level} (Sin bajar)</strong>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-neutral-400 uppercase">Salud de Reaparición:</span>
              <strong className="text-emerald-400 tabular-nums">50% HP ({fallenInfo?.respawnHp ?? Math.floor(stats.maxHp * 0.5)} HP)</strong>
            </div>
            <div className="flex justify-between items-center text-xs pt-1 border-t border-neutral-800">
              <span className="text-neutral-400 uppercase">Lugar de Reaparición:</span>
              <strong className="text-amber-300">La Forja (Centro del Bosque)</strong>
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

      {/* 4. VICTORY (CONQUERED LICH KING) */}
      {state === 'victory' && (
        <div className="w-full max-w-md bg-gradient-to-b from-neutral-950 via-amber-950/40 to-neutral-950 border-2 border-yellow-500/80 rounded-3xl p-6 sm:p-8 shadow-2xl text-center flex flex-col items-center gap-5 text-neutral-100">
          <span className="text-5xl animate-bounce">🏆👑</span>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-yellow-400">
              ¡VICTORIA SUPREMA!
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              ¡Has derrotado al temido Rey Liche en el Abismo Infernal y liberado todas las tierras de la oscuridad!
            </p>
          </div>

          {/* Mastery Metrics */}
          <div className="w-full grid grid-cols-2 gap-2 bg-neutral-900/90 border border-amber-600/50 rounded-2xl p-4 text-left font-mono">
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Nivel Final</span>
              <strong className="text-sm text-yellow-300 tabular-nums">Nivel {stats.level}</strong>
            </div>
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Minerales Extraídos</span>
              <strong className="text-sm text-sky-300 tabular-nums">{stats.rocksMined} ⛏️</strong>
            </div>
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Oro Acumulado</span>
              <strong className="text-sm text-amber-300 tabular-nums">{stats.gold} 🪙</strong>
            </div>
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase">Enemigos Vencidos</span>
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

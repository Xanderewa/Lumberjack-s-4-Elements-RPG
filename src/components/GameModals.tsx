import React, { useEffect, useState } from 'react';
import { DifficultyMode, GameMode, PlayerClass, PlayerStats } from '../game/types';
import { DIFFICULTY_PROFILES } from '../game/quests';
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
  const [difficulty, setDifficulty] = useState<DifficultyMode>(
    stats.difficulty === 'extreme' ? 'extreme' : 'normal'
  );
  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    setDifficulty(stats.difficulty === 'extreme' ? 'extreme' : 'normal');
  }, [stats.difficulty]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        onStart(stats.playerClass || 'lumberjack', difficulty);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, onStart, stats.playerClass, difficulty]);

  if (state !== 'title' && state !== 'paused' && state !== 'fallen' && state !== 'victory') {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex select-none ${
        state === 'title'
          ? 'items-center justify-center p-4 bg-[#0b0908] overflow-hidden'
          : 'items-center justify-center p-3 sm:p-4 bg-black/80'
      }`}
    >
      {/* Full-bleed Key Art Backdrop with Minimalist Imperial Chiaroscuro Vignette */}
      {state === 'title' && (
        <>
          {!bgFailed && (
            <img
              src="/art/title_key_art.jpg"
              alt="Zan Dur: 4 Elements RPG"
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none brightness-[0.72] contrast-[1.08] saturate-[0.82]"
            />
          )}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 42%, rgba(28,18,12,0.22) 0%, rgba(10,8,7,0.72) 56%, rgba(6,5,5,0.97) 100%)',
            }}
          />

          {/* Top-right sound toggle */}
          {onToggleMusic && (
            <div className="absolute top-[max(12px,env(safe-area-inset-top))] right-[max(12px,env(safe-area-inset-right))] z-20">
              <button
                onClick={onToggleMusic}
                className="w-9 h-9 rounded-lg bg-[#18120e]/95 hover:bg-[#241b15] border border-[#8b6b3f]/70 text-amber-200 text-sm flex items-center justify-center shadow-xl cursor-pointer transition-colors"
                title={isMusicMuted ? 'Activar música medieval' : 'Silenciar música medieval'}
                aria-label={isMusicMuted ? 'Activar música' : 'Silenciar música'}
              >
                {isMusicMuted ? '🔇' : '♪'}
              </button>
            </div>
          )}
        </>
      )}

      {/* 1. MINIMALIST IMPERIAL TITLE SCREEN */}
      {state === 'title' && (
        <div className="relative z-10 w-full max-w-lg flex flex-col items-center gap-5 text-stone-100">
          {/* Heraldic Crest & Game Title */}
          <div className="text-center px-2">
            <div className="flex items-center justify-center gap-2.5 mb-2">
              <span className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-amber-500/80" />
              <span className="text-[10px] font-serif uppercase tracking-[0.34em] text-amber-400/90 font-semibold">
                Imperio de Zan Dur
              </span>
              <span className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-amber-500/80" />
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-black tracking-[0.06em] text-stone-100 uppercase leading-tight drop-shadow-[0_6px_22px_rgba(0,0,0,0.98)]">
              ZAN DUR: 4 ELEMENTS RPG
            </h1>
            <p className="text-xs sm:text-sm font-serif tracking-[0.18em] uppercase text-amber-200/80 mt-1.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              Supervivencia, Forja Imperial y Conquista Elemental
            </p>
          </div>

          {/* Minimalist Bronze & Stone Command Panel */}
          <div className="w-full bg-[#14100d]/95 border-2 border-[#8b6b3f]/80 rounded-xl p-4 sm:p-5 shadow-[0_28px_80px_rgba(0,0,0,0.95)] flex flex-col gap-3.5">
            {/* Primary Actions: ENTRAR A ZAN DUR + GUÍA */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                data-start="true"
                onClick={() => onStart(stats.playerClass || 'lumberjack', difficulty)}
                className="flex-1 px-6 py-3.5 rounded-lg bg-gradient-to-b from-amber-500 via-amber-600 to-amber-800 hover:from-amber-400 hover:to-amber-600 border border-amber-300/70 text-stone-950 font-serif font-black text-sm sm:text-base uppercase tracking-[0.14em] shadow-xl transition-all cursor-pointer active:scale-[0.98]"
              >
                ENTRAR A ZAN DUR
              </button>
              {onOpenGuide && (
                <button
                  onClick={onOpenGuide}
                  className="px-5 py-3.5 rounded-lg bg-[#211a14] hover:bg-[#2c221a] border border-[#7c613d]/80 text-amber-200 font-serif font-bold text-xs sm:text-sm uppercase tracking-[0.12em] cursor-pointer transition-colors"
                >
                  GUÍA
                </button>
              )}
            </div>

            {/* Difficulty Section — Exact 2 Buttons: MODO NORMAL & MODO ANÁRQUICO */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-stone-400 font-semibold px-0.5">
                <span>Selector de Dificultad</span>
                <span className={difficulty === 'extreme' ? 'text-red-400 font-bold' : 'text-amber-300'}>
                  {difficulty === 'extreme' ? 'ANÁRQUICO ×5 ACTIVO' : 'NORMAL 1×'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDifficulty('normal');
                    onChangeDifficulty('normal');
                  }}
                  aria-pressed={difficulty === 'normal'}
                  className={`py-2.5 px-3 rounded-lg border-2 text-left transition-all cursor-pointer ${
                    difficulty === 'normal'
                      ? 'bg-[#2a2016] border-amber-500 text-amber-100 shadow-[0_0_18px_rgba(217,119,6,0.28)]'
                      : 'bg-[#1a1511] border-stone-800 text-stone-300 hover:border-amber-700/70'
                  }`}
                >
                  <span className="block font-serif font-black text-xs sm:text-sm tracking-wider uppercase">
                    MODO NORMAL
                  </span>
                  <span className="block text-[10px] text-amber-300/85 mt-0.5">
                    Balance clásico (1× HP y Daño)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDifficulty('extreme');
                    onChangeDifficulty('extreme');
                  }}
                  aria-pressed={difficulty === 'extreme'}
                  style={{
                    backgroundColor: difficulty === 'extreme' ? '#DC2626' : '#7F1D1D',
                    borderColor: difficulty === 'extreme' ? '#FCA5A5' : '#DC2626',
                    boxShadow:
                      difficulty === 'extreme'
                        ? '0 0 24px rgba(220, 38, 38, 0.7), inset 0 0 12px rgba(255,255,255,0.18)'
                        : '0 0 12px rgba(220, 38, 38, 0.3)',
                  }}
                  className="py-2.5 px-3 rounded-lg border-2 text-left text-white transition-all cursor-pointer hover:brightness-110"
                >
                  <span className="block font-serif font-black text-xs sm:text-sm tracking-wider uppercase">
                    MODO ANÁRQUICO
                  </span>
                  <span className="block text-[10px] text-red-100 font-semibold mt-0.5">
                    ×5 HP/Daño · Botín Épico/Supremo
                  </span>
                </button>
              </div>
            </div>

            <PWAInstallButton />
          </div>
        </div>
      )}

      {/* 2. PAUSED MODAL */}
      {state === 'paused' && (
        <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto bg-[#16120f] border-2 border-[#8b6b3f] rounded-2xl p-4 sm:p-6 shadow-2xl text-center flex flex-col items-center gap-2.5 sm:gap-3 text-neutral-100">
          <span className="text-2xl sm:text-3xl">⏸️</span>
          <h2 className="text-xl font-serif font-black uppercase tracking-wider text-amber-300">
            JUEGO EN PAUSA
          </h2>
          <p className="text-xs text-stone-400">
            El continente de Zan Dur y sus mazmorras están detenidos.
          </p>

          <div className="w-full flex flex-col gap-1.5">
            <span className="text-[10px] uppercase font-bold text-stone-400">Dificultad</span>
            <div className="grid grid-cols-2 gap-2">
              {(['normal', 'extreme'] as DifficultyMode[]).map((mode) => {
                const prof = DIFFICULTY_PROFILES[mode];
                const active = (stats.difficulty === 'extreme' ? 'extreme' : 'normal') === mode;
                const isAnarchic = mode === 'extreme';
                return (
                  <button
                    key={mode}
                    onClick={() => onChangeDifficulty(mode)}
                    style={
                      isAnarchic
                        ? {
                            backgroundColor: active ? '#DC2626' : '#450a0a',
                            borderColor: active ? '#FCA5A5' : '#DC2626',
                          }
                        : undefined
                    }
                    className={`py-2 px-2 rounded-lg border text-[11px] font-black uppercase cursor-pointer ${
                      isAnarchic
                        ? 'text-white'
                        : active
                          ? 'bg-[#2c2117] border-amber-400 text-amber-200'
                          : 'bg-[#1c1612] border-stone-800 text-stone-400 hover:border-stone-600'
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
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-neutral-950 font-black text-sm uppercase tracking-wider transition-colors cursor-pointer"
            >
              Reanudar [Esc]
            </button>
            <div className="grid grid-cols-2 gap-2">
              {onOpenGuide && (
                <button
                  onClick={onOpenGuide}
                  className="py-2 rounded-lg bg-[#1d1712] hover:bg-[#2a211a] border border-amber-700/60 text-amber-200 font-bold text-xs cursor-pointer"
                >
                  📘 Guía
                </button>
              )}
              {onToggleMusic && (
                <button
                  onClick={onToggleMusic}
                  className="py-2 rounded-lg bg-[#1d1712] hover:bg-[#2a211a] border border-stone-700 text-emerald-200 font-bold text-xs cursor-pointer"
                >
                  {isMusicMuted ? '🔇 Música OFF' : '🎵 Música ON'}
                </button>
              )}
            </div>
            <button
              onClick={onRestart}
              className="w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Reiniciar Partida
            </button>
            <button
              onClick={onGoTitle}
              className="w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-400 hover:text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Menú Principal
            </button>
          </div>
        </div>
      )}

      {/* 3. HAS CAÍDO */}
      {state === 'fallen' && (
        <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#16100e] border-2 border-red-700/80 rounded-2xl p-4 sm:p-7 shadow-2xl text-center flex flex-col items-center gap-3 sm:gap-4 text-neutral-100">
          <span className="text-4xl">💀⚔️</span>
          <div>
            <h2 className="text-2xl font-serif font-black uppercase tracking-wider text-red-500">
              HAS CAÍDO EN COMBATE
            </h2>
            <p className="text-xs text-stone-300 mt-1">
              Conservas tu mochila, equipo, habilidades y mazmorras desbloqueadas.
            </p>
          </div>

          <div className="w-full bg-[#100c0a] border border-stone-800 rounded-xl p-4 text-left font-mono space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-stone-400 uppercase">Oro Perdido (-20%):</span>
              <strong className="text-red-400 tabular-nums">
                -{fallenInfo?.lostGold ?? Math.floor(stats.gold * 0.2)} 🪙
              </strong>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-stone-400 uppercase">XP Perdida (-10%):</span>
              <strong className="text-orange-400 tabular-nums">
                -{fallenInfo?.lostXp ?? Math.floor(stats.xp * 0.1)} XP
              </strong>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-stone-400 uppercase">Nivel Conservado:</span>
              <strong className="text-sky-400 tabular-nums">Nivel {stats.level}</strong>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-stone-400 uppercase">Salud de Reaparición:</span>
              <strong className="text-emerald-400 tabular-nums">
                50% HP ({fallenInfo?.respawnHp ?? Math.floor(stats.maxHp * 0.5)} HP)
              </strong>
            </div>
          </div>

          <button
            data-start="true"
            onClick={onRespawn}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-700 via-orange-600 to-amber-500 hover:from-red-600 hover:to-amber-400 text-white font-serif font-black text-sm uppercase tracking-wider shadow-xl transition-transform active:scale-95 cursor-pointer"
          >
            Reaparecer en La Forja (50% HP)
          </button>
        </div>
      )}

      {/* 4. VICTORY */}
      {state === 'victory' && (
        <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-gradient-to-b from-[#17120e] via-[#2a1c11] to-[#120e0b] border-2 border-amber-500/80 rounded-2xl p-4 sm:p-8 shadow-2xl text-center flex flex-col items-center gap-4 sm:gap-5 text-neutral-100">
          <span className="text-5xl">🏆👑</span>
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-black uppercase tracking-wider text-amber-400">
              ¡VICTORIA SUPREMA!
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 mt-1">
              ¡Has derrotado al temido Rey Liche en el Abismo Infernal y liberado Zan Dur!
            </p>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 bg-[#110d0a] border border-amber-600/50 rounded-xl p-4 text-left font-mono">
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Nivel Final</span>
              <strong className="text-sm text-yellow-300 tabular-nums">Nivel {stats.level}</strong>
            </div>
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Minerales</span>
              <strong className="text-sm text-sky-300 tabular-nums">{stats.rocksMined} ⛏️</strong>
            </div>
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Oro</span>
              <strong className="text-sm text-amber-300 tabular-nums">{stats.gold} 🪙</strong>
            </div>
            <div>
              <span className="text-[10px] text-stone-400 block uppercase">Vencidos</span>
              <strong className="text-sm text-rose-300 tabular-nums">{stats.enemiesDefeated} ⚔️</strong>
            </div>
          </div>

          <button
            data-start="true"
            onClick={onRestart}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-stone-950 font-serif font-black text-sm uppercase tracking-wider shadow-xl transition-transform active:scale-95 cursor-pointer"
          >
            Continuar la Exploración
          </button>
        </div>
      )}
    </div>
  );
};

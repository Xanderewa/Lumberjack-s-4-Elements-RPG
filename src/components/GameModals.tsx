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
  const [highlightedSkinId, setHighlightedSkinId] = useState<string>('dragon_knight');
  const [bgFailed, setBgFailed] = useState(false);
  const [brokenPortraits, setBrokenPortraits] = useState<Record<string, boolean>>({});
  const highlightedSkin = HERO_SKINS.find((s) => s.id === highlightedSkinId) || HERO_SKINS[0];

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

  if (state === 'title' || state === 'paused' || state === 'fallen' || state === 'victory') {
    // render below
  } else {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex select-none ${
        state === 'title'
          ? 'items-end justify-center pb-3 sm:pb-6 px-2.5 sm:px-5 bg-stone-950 overflow-hidden'
          : 'items-center justify-center p-3 sm:p-4 bg-black/78'
      }`}
    >
      {/* Full-bleed Key Art Backdrop with Serious Dark-Medieval Chiaroscuro Vignette */}
      {state === 'title' && (
        <>
          {!bgFailed && (
            <img
              src="/art/title_key_art.jpg"
              alt="Crónicas de Zar Du frente a los 4 santuarios elementales"
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none brightness-[0.82] contrast-[1.08] saturate-[0.78]"
            />
          )}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 50% 30%, rgba(28,18,12,0.16) 0%, rgba(12,10,9,0.58) 58%, rgba(8,7,6,0.96) 100%)',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,8,7,0.68) 0%, rgba(12,10,9,0.12) 28%, rgba(10,9,8,0.82) 70%, rgba(7,6,6,0.98) 100%)',
            }}
          />

          {/* Floating top-right title controls */}
          <div className="absolute top-[max(12px,env(safe-area-inset-top))] right-[max(12px,env(safe-area-inset-right))] z-20 flex items-center gap-1.5">
            {onOpenGuide && (
              <button
                onClick={onOpenGuide}
                className="px-3 py-1.5 rounded-md bg-stone-950/90 hover:bg-stone-900 border border-amber-700/60 text-amber-200 text-[11px] font-semibold tracking-wide flex items-center gap-1.5 shadow-xl cursor-pointer transition-colors"
                aria-label="Abrir Guía e Instrucciones"
              >
                <span>Códice</span>
              </button>
            )}
            {onToggleMusic && (
              <button
                onClick={onToggleMusic}
                className="w-8 h-8 rounded-md bg-stone-950/90 hover:bg-stone-900 border border-amber-700/50 text-amber-200 text-xs flex items-center justify-center shadow-xl cursor-pointer transition-colors"
                title={isMusicMuted ? 'Activar música medieval' : 'Silenciar música medieval'}
                aria-label={isMusicMuted ? 'Activar música' : 'Silenciar música'}
              >
                {isMusicMuted ? '🔇' : '♪'}
              </button>
            )}
          </div>
        </>
      )}

      {/* 1. SERIOUS ANCIENT MEDIEVAL TITLE SCREEN */}
      {state === 'title' && (
        <div className="relative z-10 w-full max-w-3xl max-h-[92dvh] overflow-y-auto flex flex-col items-center gap-2.5 sm:gap-3 text-stone-100">
          {/* Heraldic Editorial Crest */}
          <div className="text-center mb-0.5 px-2">
            <div className="flex items-center justify-center gap-2.5 mb-1">
              <span className="h-px w-8 sm:w-14 bg-gradient-to-r from-transparent to-amber-600/80" />
              <span className="text-[9px] sm:text-[10px] font-serif uppercase tracking-[0.34em] text-amber-400/90 font-semibold">
                Continente Zan Dur · Shy Wu Zar
              </span>
              <span className="h-px w-8 sm:w-14 bg-gradient-to-l from-transparent to-amber-600/80" />
            </div>
            <h1 className="font-serif text-2xl sm:text-4xl font-bold tracking-[0.06em] text-stone-100 uppercase leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
              Zan Dur Dynasty: 4 Elements
            </h1>
            <p className="text-[10px] sm:text-xs font-serif tracking-[0.2em] uppercase text-amber-200/80 mt-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              Crónicas de Zan Dur y los Cuatro Elementos
            </p>
          </div>

          {/* Obsidian & Forged-Bronze War Hall Panel */}
          <div className="w-full bg-stone-950/92 border border-amber-700/50 rounded-lg p-3 sm:p-4 shadow-[0_24px_80px_rgba(0,0,0,0.9)] flex flex-col gap-2.5">
            {/* 3 Starter Class Cards */}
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
                    className={`flex items-center gap-2 text-left p-1.5 sm:p-2 rounded-md border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-950/40 border-amber-500/85 shadow-[inset_0_0_20px_rgba(180,83,9,0.2)]'
                        : 'bg-stone-900/75 border-stone-800 hover:border-amber-800/70'
                    }`}
                  >
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded overflow-hidden border border-stone-700 shrink-0 bg-stone-950">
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
                      <strong className="font-serif text-[11px] sm:text-xs text-stone-100 block truncate">
                        {prof.name}
                      </strong>
                      <span className="text-[9px] sm:text-[10px] text-amber-400/85 block truncate">
                        {prof.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Interactive 10-Skin Armory Preview Strip */}
            <div className="hidden sm:flex [@media(max-height:520px)]:hidden items-center justify-between gap-3 bg-stone-900/65 border border-stone-800/90 rounded-md px-3 py-2">
              <div className="min-w-0 shrink">
                <div className="text-[9px] uppercase tracking-[0.22em] text-amber-400/85 font-semibold">
                  Armería 3D · 10 Aspectos
                </div>
                <div className="text-[11px] text-stone-200 font-serif truncate">
                  {highlightedSkin.name}{' '}
                  <span className="text-stone-400 font-sans text-[10px]">· {highlightedSkin.role}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto shrink-0">
                {HERO_SKINS.map((skin) => {
                  const isActive = skin.id === highlightedSkinId;
                  const isNew3d =
                    skin.id === 'dragon_knight' ||
                    skin.id === 'necromancer' ||
                    skin.id === 'witch_shadow' ||
                    skin.id === 'elf';
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => setHighlightedSkinId(skin.id)}
                      onMouseEnter={() => setHighlightedSkinId(skin.id)}
                      title={`${skin.name} · ${skin.role}${isNew3d ? ' (Modelo 3D Angular)' : ''}`}
                      className={`w-7 h-7 rounded overflow-hidden border shrink-0 bg-stone-950 cursor-pointer transition-all ${
                        isActive
                          ? 'border-amber-400 scale-105'
                          : isNew3d
                            ? 'border-amber-700/75 opacity-90 hover:opacity-100'
                            : 'border-stone-700 opacity-75 hover:opacity-100'
                      }`}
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
                    </button>
                  );
                })}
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
                    className={`py-1.5 px-2 rounded-md border text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase cursor-pointer transition-colors ${
                      active
                        ? 'bg-stone-800/95 border-amber-500/80 text-amber-200'
                        : 'bg-stone-900/70 border-stone-800 text-stone-400 hover:border-stone-600 hover:text-stone-200'
                    }`}
                  >
                    {prof.badge}
                  </button>
                );
              })}
            </div>

            {/* Primary Forged-Bronze CTA Row */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              <button
                data-start="true"
                onClick={() => onStart(selectedClass, difficulty)}
                className="flex-1 sm:flex-none px-8 sm:px-11 py-2.5 rounded-md bg-gradient-to-b from-amber-500 via-amber-600 to-amber-700 hover:from-amber-400 hover:to-amber-600 border border-amber-300/60 text-stone-950 font-serif font-bold text-xs sm:text-sm uppercase tracking-[0.16em] shadow-xl transition-all cursor-pointer active:scale-[0.98]"
              >
                Entrar a Zar Du
              </button>
              {onOpenGuide && (
                <button
                  onClick={onOpenGuide}
                  className="px-4 py-2.5 rounded-md bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 font-semibold text-xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  Guía
                </button>
              )}
              <PWAInstallButton />
            </div>

            <div className="text-[9px] sm:text-[10px] text-stone-500 tracking-wide text-center truncate">
              WASD Mover · Espacio Acción · Q/E/F/G/R Habilidades · P Perfil 3D · C Forja · I Mochila · M Mapa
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

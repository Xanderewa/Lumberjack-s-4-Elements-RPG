import React, { useState } from 'react';
import { PlayerStats, CharacterAppearance, PlayerClass } from '../game/types';
import { CLASS_PROFILES } from '../game/rules';
import { HERO_SKINS, getClassPortraitUrl } from '../game/skins';
import { sound } from '../game/sound';

interface CharacterModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  onAllocateStat: (statType: 'fuerza' | 'vida' | 'agilidad') => void;
  onUpdateAppearance: (app: CharacterAppearance) => void;
  onSwitchClass?: (newClass: PlayerClass) => void;
}

export const CharacterModal: React.FC<CharacterModalProps> = ({
  isOpen,
  onClose,
  stats,
  onAllocateStat,
  onUpdateAppearance,
  onSwitchClass,
}) => {
  const [tab, setTab] = useState<'stats' | 'classes' | 'appearance'>('stats');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const currentClass = CLASS_PROFILES[stats.playerClass];
  const switchTab = (next: 'stats' | 'classes' | 'appearance') => {
    sound.playUiClick();
    setTab(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none">
      <div className="w-full max-w-2xl bg-neutral-900 border-2 border-indigo-600/80 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col text-neutral-100 max-h-[95dvh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-950 to-neutral-900 px-4 py-2.5 sm:px-5 sm:py-3 border-b border-indigo-800/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl sm:text-2xl">👤</span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black tracking-wide text-indigo-300 truncate">
                PERSONAJE &amp; ATRIBUTOS (NV. {stats.level})
              </h2>
              <p className="text-[10px] sm:text-xs text-indigo-400/90 truncate">
                {currentClass.icon} {currentClass.name} · {currentClass.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer shrink-0"
            aria-label="Cerrar Personaje"
          >
            ✕
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-neutral-800 bg-neutral-950/60 shrink-0">
          <button
            onClick={() => switchTab('stats')}
            className={`flex-1 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'stats'
                ? 'border-indigo-500 text-indigo-300 bg-indigo-950/30'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>⚔️</span> Atributos
          </button>
          <button
            onClick={() => switchTab('classes')}
            className={`flex-1 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'classes'
                ? 'border-indigo-500 text-indigo-300 bg-indigo-950/30'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>🛡️</span> 3 Clases
          </button>
          <button
            onClick={() => switchTab('appearance')}
            className={`flex-1 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'appearance'
                ? 'border-indigo-500 text-indigo-300 bg-indigo-950/30'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>🎨</span> 10 Skins
          </button>
        </div>

        {/* Body Content */}
        <div className="p-3 sm:p-5 overflow-y-auto space-y-3 flex-1">
          {tab === 'stats' && (
            <div className="space-y-3">
              <div className="bg-indigo-950/50 border border-indigo-700/60 rounded-2xl p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-indigo-300 uppercase font-bold tracking-wider block">
                    Puntos Disponibles
                  </span>
                  <span className="text-lg sm:text-xl font-black text-amber-300 font-mono">
                    {stats.statPoints} Puntos
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs text-neutral-300 text-right max-w-[260px]">
                  +3 puntos por cada nivel talando, picando minerales y venciendo enemigos.
                </span>
              </div>

              <div className="space-y-2">
                {[
                  {
                    key: 'fuerza' as const,
                    icon: '💪',
                    label: 'FUERZA',
                    color: 'text-red-400',
                    btnBg: 'bg-red-600 hover:bg-red-500',
                    desc: 'Aumenta daño de armas (+4 DMG), minería (+2.5) y magia.',
                  },
                  {
                    key: 'vida' as const,
                    icon: '❤️',
                    label: 'VIDA',
                    color: 'text-emerald-400',
                    btnBg: 'bg-emerald-600 hover:bg-emerald-500',
                    desc: 'Aumenta la salud máxima permanente (+15 HP por punto).',
                  },
                  {
                    key: 'agilidad' as const,
                    icon: '⚡',
                    label: 'AGILIDAD',
                    color: 'text-sky-400',
                    btnBg: 'bg-sky-600 hover:bg-sky-500',
                    desc: 'Aumenta velocidad de movimiento (+4) y golpe crítico (+1.5%).',
                  },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="bg-neutral-950/75 border border-neutral-800 rounded-2xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl sm:text-2xl shrink-0">{row.icon}</span>
                      <div className="min-w-0">
                        <h4 className={`text-xs sm:text-sm font-bold ${row.color}`}>{row.label}</h4>
                        <p className="text-[10px] sm:text-xs text-neutral-400">{row.desc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-sm sm:text-base font-bold text-neutral-100">
                        +{stats[row.key]}
                      </span>
                      <button
                        disabled={stats.statPoints <= 0}
                        onClick={() => {
                          onAllocateStat(row.key);
                          sound.playLevelUp();
                        }}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm cursor-pointer ${
                          stats.statPoints > 0
                            ? `${row.btnBg} text-white active:scale-95`
                            : 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                        }`}
                        aria-label={`Aumentar ${row.label}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'classes' && (
            <div className="space-y-2.5">
              {(['lumberjack', 'dwarf', 'mage'] as PlayerClass[]).map((cKey) => {
                const prof = CLASS_PROFILES[cKey];
                const isActive = stats.playerClass === cKey;
                const portrait = getClassPortraitUrl(cKey);
                return (
                  <div
                    key={cKey}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-indigo-950/70 border-indigo-400'
                        : 'bg-neutral-950/65 border-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-neutral-700 shrink-0 bg-neutral-950">
                        <img
                          src={portrait}
                          alt={prof.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className="text-sm text-white">{prof.name}</strong>
                          <span className="text-[10px] text-amber-300 font-semibold">{prof.title}</span>
                          {isActive && (
                            <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-500 px-1.5 py-0.5 rounded font-bold">
                              Activa
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-0.5">{prof.description}</p>
                      </div>
                    </div>

                    {onSwitchClass && (
                      <button
                        disabled={isActive}
                        onClick={() => {
                          onSwitchClass(cKey);
                          sound.playEquip();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase cursor-pointer shrink-0 ${
                          isActive
                            ? 'bg-neutral-800 text-neutral-500 cursor-default'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        }`}
                      >
                        {isActive ? 'Activa' : 'Elegir'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-300">
                <span className="font-bold uppercase tracking-wider">
                  Colección de 10 Skins IA
                </span>
                <span className="font-mono text-emerald-300 font-bold">
                  {HERO_SKINS.filter((s) => stats.unlockedSkins?.includes(s.id)).length}/{HERO_SKINS.length} desbloqueadas
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {HERO_SKINS.map((skin) => {
                  const isUnlocked = Boolean(skin.starter || stats.unlockedSkins?.includes(skin.id));
                  const isCurrent =
                    stats.appearance.skinId === skin.id ||
                    (stats.appearance.skinId === 'viking' && skin.id === 'dragon_knight');
                  const failed = brokenImages[skin.id];

                  return (
                    <button
                      key={skin.id}
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (!isUnlocked) return;
                        onUpdateAppearance({
                          ...stats.appearance,
                          skinId: skin.id,
                          shirtColor: skin.shirtColor,
                          pantsColor: skin.pantsColor,
                          hairColor: skin.hairColor,
                          hairStyle: skin.hairStyle,
                        });
                        sound.playEquip();
                      }}
                      className={`rounded-2xl border-2 text-left flex flex-col overflow-hidden transition-all ${
                        isCurrent
                          ? 'bg-indigo-950/85 border-emerald-400 cursor-pointer'
                          : isUnlocked
                            ? 'bg-neutral-950/85 border-neutral-800 hover:border-indigo-400 cursor-pointer'
                            : 'bg-neutral-950/50 border-neutral-900 opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="aspect-square w-full bg-neutral-950 relative overflow-hidden">
                        {!failed ? (
                          <img
                            src={skin.portraitUrl}
                            alt={skin.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((p) => ({ ...p, [skin.id]: true }))
                            }
                            className={`w-full h-full object-cover object-top ${
                              isUnlocked ? '' : 'grayscale'
                            }`}
                          />
                        ) : (
                          <div
                            className="w-full h-full flex items-center justify-center text-3xl"
                            style={{
                              background: `linear-gradient(135deg, ${skin.shirtColor} 0%, #09090b 100%)`,
                            }}
                          >
                            {skin.icon}
                          </div>
                        )}
                        {isCurrent && (
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-500 text-neutral-950 text-[8px] font-black uppercase">
                            Equipada
                          </span>
                        )}
                        {!isUnlocked && (
                          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-neutral-950/90 text-amber-300 text-[8px] font-black">
                            🔒 {skin.cost}🪙
                          </span>
                        )}
                      </div>
                      <div className="p-2 flex flex-col gap-0.5">
                        <strong className="text-[10px] text-white leading-tight truncate">
                          {skin.name}
                        </strong>
                        <span
                          className="text-[9px] font-bold truncate"
                          style={{ color: skin.accentColor }}
                        >
                          {skin.role}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-neutral-400 text-center">
                Compra las skins bloqueadas en el Puesto de Duncan (🏪 Tienda → 10 Skins).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

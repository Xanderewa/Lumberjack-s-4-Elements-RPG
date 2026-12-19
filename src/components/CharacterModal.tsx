import React, { useState } from 'react';
import { PlayerStats, CharacterAppearance, PlayerClass } from '../game/types';
import { CLASS_PROFILES } from '../game/rules';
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
  onSwitchClass
}) => {
  const [tab, setTab] = useState<'stats' | 'classes' | 'appearance'>('stats');

  if (!isOpen) return null;

  const currentClass = CLASS_PROFILES[stats.playerClass];

  const skinsList = [
    {
      id: 'classic',
      name: 'Leñador Clásico',
      shirtColor: '#dc2626',
      pantsColor: '#1e3a8a',
      hairStyle: 'lumber' as const,
      desc: 'El clásico leñador con franela roja y gorro de lana.'
    },
    {
      id: 'viking',
      name: 'Berserker Vikingo',
      shirtColor: '#78350f',
      pantsColor: '#3f3f46',
      hairStyle: 'warrior' as const,
      desc: 'Armadura nórdica de cuero y pieles.'
    },
    {
      id: 'elf',
      name: 'Guardabosques Élfico',
      shirtColor: '#15803d',
      pantsColor: '#166534',
      hairStyle: 'wild' as const,
      desc: 'Túnica verde esmeralda y capa silenciosa.'
    },
    {
      id: 'dwarf_miner',
      name: 'Minero Real Enano',
      shirtColor: '#b45309',
      pantsColor: '#475569',
      hairStyle: 'warrior' as const,
      desc: 'Casco con linterna y coraza de cobre.'
    },
    {
      id: 'shadow_ninja',
      name: 'Caballero de Obsidiana',
      shirtColor: '#18181b',
      pantsColor: '#09090b',
      hairStyle: 'short' as const,
      desc: 'Ropajes oscuros para infiltrarse en la noche.'
    },
    {
      id: 'necromancer',
      name: 'Nigromante del Vacío',
      shirtColor: '#3b0764',
      pantsColor: '#1e1b4b',
      hairStyle: 'wild' as const,
      desc: 'Ropaje sombrío que desafía a la muerte.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 select-none">
      <div className="w-full max-w-xl bg-neutral-900 border-2 border-indigo-600/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-neutral-100 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-950 to-neutral-900 px-5 py-3.5 border-b border-indigo-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">👤✨</span>
            <div>
              <h2 className="text-base font-black tracking-wide text-indigo-300">
                PERSONAJE & ATRIBUTOS (NIVEL {stats.level})
              </h2>
              <p className="text-xs text-indigo-400/80">
                {currentClass.icon} {currentClass.name} · {currentClass.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer"
            aria-label="Cerrar Personaje"
          >
            ✕
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-neutral-800 bg-neutral-950/40">
          <button
            onClick={() => setTab('stats')}
            className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              tab === 'stats'
                ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>⚔️</span> Atributos RPG
          </button>
          <button
            onClick={() => setTab('classes')}
            className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              tab === 'classes'
                ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>🛡️</span> 3 Clases
          </button>
          <button
            onClick={() => setTab('appearance')}
            className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              tab === 'appearance'
                ? 'border-indigo-500 text-indigo-300 bg-indigo-950/20'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <span>🎨</span> Skins Pixel Art
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {tab === 'stats' && (
            <div className="space-y-4">
              {/* Stat Points Banner */}
              <div className="bg-indigo-950/50 border border-indigo-700/60 rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-indigo-300 uppercase font-bold tracking-wider block">
                    Puntos Disponibles
                  </span>
                  <span className="text-xl font-black text-amber-300 font-mono">
                    {stats.statPoints} Puntos
                  </span>
                </div>
                <span className="text-xs text-neutral-300">
                  Gana +3 puntos al subir de nivel talando, picando minerales y venciendo monstruos.
                </span>
              </div>

              {/* Stats Allocations */}
              <div className="space-y-3">
                {/* 1. FUERZA */}
                <div className="bg-neutral-950/70 border border-neutral-800 rounded-2xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">💪</span>
                    <div>
                      <h4 className="text-sm font-bold text-red-400">FUERZA</h4>
                      <p className="text-xs text-neutral-400">
                        Aumenta el daño de las 10 espadas (+4 DMG), minería (+2.5) y magia.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base font-bold text-neutral-100">
                      +{stats.fuerza}
                    </span>
                    <button
                      disabled={stats.statPoints <= 0}
                      onClick={() => {
                        onAllocateStat('fuerza');
                        sound.playLevelUp();
                      }}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-transform cursor-pointer ${
                        stats.statPoints > 0
                          ? 'bg-red-600 hover:bg-red-500 text-white active:scale-95 shadow-md shadow-red-900/40'
                          : 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                      }`}
                      aria-label="Aumentar Fuerza"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* 2. VIDA */}
                <div className="bg-neutral-950/70 border border-neutral-800 rounded-2xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">❤️</span>
                    <div>
                      <h4 className="text-sm font-bold text-emerald-400">VIDA</h4>
                      <p className="text-xs text-neutral-400">
                        Aumenta la salud máxima permanente (+15 HP por punto).
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base font-bold text-neutral-100">
                      +{stats.vida}
                    </span>
                    <button
                      disabled={stats.statPoints <= 0}
                      onClick={() => {
                        onAllocateStat('vida');
                        sound.playLevelUp();
                      }}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-transform cursor-pointer ${
                        stats.statPoints > 0
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95 shadow-md shadow-emerald-900/40'
                          : 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                      }`}
                      aria-label="Aumentar Vida"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* 3. AGILIDAD */}
                <div className="bg-neutral-950/70 border border-neutral-800 rounded-2xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⚡</span>
                    <div>
                      <h4 className="text-sm font-bold text-sky-400">AGILIDAD</h4>
                      <p className="text-xs text-neutral-400">
                        Aumenta la velocidad de movimiento (+4) y probabilidad de golpe crítico (+1.5%).
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base font-bold text-neutral-100">
                      +{stats.agilidad}
                    </span>
                    <button
                      disabled={stats.statPoints <= 0}
                      onClick={() => {
                        onAllocateStat('agilidad');
                        sound.playLevelUp();
                      }}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-transform cursor-pointer ${
                        stats.statPoints > 0
                          ? 'bg-sky-600 hover:bg-sky-500 text-white active:scale-95 shadow-md shadow-sky-900/40'
                          : 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                      }`}
                      aria-label="Aumentar Agilidad"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'classes' && (
            <div className="space-y-3">
              {(['lumberjack', 'dwarf', 'mage'] as PlayerClass[]).map(cKey => {
                const prof = CLASS_PROFILES[cKey];
                const isActive = stats.playerClass === cKey;

                return (
                  <div
                    key={cKey}
                    className={`p-4 rounded-2xl border-2 flex items-center justify-between transition-all ${
                      isActive
                        ? 'bg-indigo-950/70 border-indigo-500 ring-2 ring-indigo-500/30'
                        : 'bg-neutral-950/60 border-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{prof.icon}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-sm text-white">{prof.name}</strong>
                          <span className="text-[10px] text-amber-300 font-semibold">{prof.title}</span>
                          {isActive && (
                            <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-500 px-1.5 py-0.5 rounded font-bold">
                              Clase Activa
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-400 mt-1 max-w-sm">{prof.description}</p>
                      </div>
                    </div>

                    {onSwitchClass && (
                      <button
                        disabled={isActive}
                        onClick={() => {
                          onSwitchClass(cKey);
                          sound.playLevelUp();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
                          isActive
                            ? 'bg-neutral-800 text-neutral-500 cursor-default'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md'
                        }`}
                      >
                        {isActive ? 'Activo' : 'Elegir'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-4">
              <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                Skins Desbloqueadas:
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {skinsList.map(skin => {
                  const isUnlocked = stats.unlockedSkins?.includes(skin.id);
                  const isCurrent = stats.appearance.skinId === skin.id;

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
                          hairStyle: skin.hairStyle
                        });
                        sound.playLevelUp();
                      }}
                      className={`p-3 rounded-2xl border-2 text-left flex flex-col gap-1 transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-indigo-950/80 border-indigo-400 ring-2 ring-indigo-500/40'
                          : isUnlocked
                          ? 'bg-neutral-950/70 border-neutral-800 hover:border-neutral-700'
                          : 'bg-neutral-950/40 border-neutral-900 opacity-40 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <strong className="text-xs text-white">{skin.name}</strong>
                        {isCurrent && <span className="text-[9px] text-emerald-400 font-bold">Activa</span>}
                        {!isUnlocked && <span className="text-[9px] text-amber-500 font-bold">🔒 Tienda</span>}
                      </div>
                      <p className="text-[10px] text-neutral-400">{skin.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

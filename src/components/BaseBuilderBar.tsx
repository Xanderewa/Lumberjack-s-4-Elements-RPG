import React, { useState } from 'react';
import { BaseStructure, BaseStructureKind, PlayerStats } from '../game/types';
import {
  BASE_STRUCTURE_DEFS,
  BASE_STRUCTURE_ORDER,
  BaseStructureCategory,
  STRUCTURE_TIERS,
  canAffordStructureCost,
  getStructureUpgradeCost,
} from '../game/survivalBase';
import { ItemArtIcon } from './ItemArtIcon';

const STORAGE_ART_KINDS = new Set(['storage_chest', 'large_chest', 'royal_chest', 'storage_shelf']);

interface BaseBuilderBarProps {
  stats: PlayerStats;
  selectedKind: BaseStructureKind;
  rotation: number;
  nearbyStructure: BaseStructure | null;
  movingStructure?: BaseStructure | null;
  targetValid?: boolean;
  hasTappedCell?: boolean;
  onSelectKind: (kind: BaseStructureKind) => void;
  onRotate: () => void;
  onPlace: () => void;
  onUpgradeNearby: (structure: BaseStructure) => void;
  onDemolishNearby: (structure: BaseStructure) => void;
  onStartMove?: (structure: BaseStructure) => void;
  onConfirmMove?: () => void;
  onCancelMove?: () => void;
  onClose: () => void;
}

const BUILD_CATEGORIES: Array<{ id: BaseStructureCategory; label: string; icon: string }> = [
  { id: 'estructuras', label: 'Estructuras', icon: '🏛️' },
  { id: 'defensas', label: 'Defensas', icon: '🛡️' },
  { id: 'estaciones', label: 'Estaciones', icon: '⚒️' },
  { id: 'muebles', label: 'Muebles', icon: '🪑' },
];

export const BaseBuilderBar: React.FC<BaseBuilderBarProps> = ({
  stats,
  selectedKind,
  rotation,
  nearbyStructure,
  movingStructure = null,
  targetValid = true,
  hasTappedCell = false,
  onSelectKind,
  onRotate,
  onPlace,
  onUpgradeNearby,
  onDemolishNearby,
  onStartMove,
  onConfirmMove,
  onCancelMove,
  onClose,
}) => {
  const [category, setCategory] = useState<BaseStructureCategory>('estructuras');
  const pool = {
    wood: stats.wood,
    stone: stats.stone,
    iron: stats.iron,
    coal: stats.coal ?? 0,
    gold: stats.gold,
  };
  const visibleKinds = BASE_STRUCTURE_ORDER.filter(
    (k) => BASE_STRUCTURE_DEFS[k].category === category
  );
  const activeDef = BASE_STRUCTURE_DEFS[movingStructure ? movingStructure.kind : selectedKind];
  const canPlace = canAffordStructureCost(pool, activeDef.buildCost) && targetValid;
  const upgradeCost = nearbyStructure ? getStructureUpgradeCost(nearbyStructure) : null;
  const canUpgrade = Boolean(upgradeCost && canAffordStructureCost(pool, upgradeCost));

  const formatMiniCost = (cost: { wood?: number; stone?: number; iron?: number; coal?: number; gold?: number }) => (
    <span className="flex items-center gap-1 font-mono text-[9px] leading-none">
      {cost.wood ? <span className={stats.wood >= cost.wood ? 'text-amber-200' : 'text-red-400'}>🪵{cost.wood}</span> : null}
      {cost.stone ? <span className={stats.stone >= cost.stone ? 'text-stone-200' : 'text-red-400'}>🪨{cost.stone}</span> : null}
      {cost.iron ? <span className={stats.iron >= cost.iron ? 'text-slate-200' : 'text-red-400'}>🔩{cost.iron}</span> : null}
      {cost.gold ? <span className={stats.gold >= cost.gold ? 'text-yellow-300' : 'text-red-400'}>🪙{cost.gold}</span> : null}
    </span>
  );

  return (
    <>
      {/* Top Mode Banner */}
      <div className="fixed top-[max(6px,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-40 pointer-events-none select-none">
        <div
          className="px-4 sm:px-6 py-1 rounded border border-[#a87c4f] text-amber-100 font-serif text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase shadow-xl whitespace-nowrap"
          style={{ background: 'linear-gradient(180deg, #2d2219 0%, #19130f 100%)' }}
        >
          Modo Construcción · Zan Dur
        </div>
      </div>

      {/* Top-Right Exit Button cleanly below the minimap */}
      <div className="fixed top-[max(176px,calc(env(safe-area-inset-top)+170px))] sm:top-[max(198px,calc(env(safe-area-inset-top)+192px))] right-[max(8px,env(safe-area-inset-right))] z-40 pointer-events-auto select-none">
        <button
          onClick={onClose}
          className="px-2.5 py-1 rounded border border-[#8a6239] bg-stone-950/95 hover:bg-red-950 text-amber-100 text-[9px] font-bold uppercase tracking-wider cursor-pointer shadow-lg flex items-center gap-1.5"
        >
          <span>Salir</span>
          <span className="px-1 rounded bg-stone-800 border border-stone-600 text-[9px] font-mono">X</span>
        </button>
      </div>

      {/* Tactical Status Hint & Red Legend above dock */}
      <div className="fixed bottom-[98px] sm:bottom-[98px] right-[max(8px,env(safe-area-inset-right))] z-30 pointer-events-none select-none flex flex-col items-end gap-1">
        <div className="px-2.5 py-1 rounded bg-stone-950/92 border border-stone-700 text-[10px] font-semibold text-stone-100 flex items-center gap-1.5 shadow-lg">
          <span className={`w-2.5 h-2.5 rounded-xs border ${targetValid ? 'bg-emerald-500/50 border-emerald-400' : 'bg-red-500/50 border-red-400'}`} />
          <span>{targetValid ? (hasTappedCell ? 'Casilla lista · [E] Colocar' : 'Toca el suelo para colocar') : 'Bloqueado / Obstáculo'}</span>
        </div>
      </div>

      {/* Optional compact bar when inspecting an existing structure */}
      {nearbyStructure && !movingStructure && (
        <div className="fixed bottom-[112px] sm:bottom-[104px] left-[max(8px,env(safe-area-inset-left))] z-30 pointer-events-auto select-none">
          <div className="px-2 py-1 rounded border border-amber-700/80 bg-stone-950/95 flex items-center gap-1.5 shadow-lg text-[10px]">
            <span className="text-amber-200 font-bold truncate max-w-[130px]">
              {BASE_STRUCTURE_DEFS[nearbyStructure.kind].icon} {BASE_STRUCTURE_DEFS[nearbyStructure.kind].name} Nv.{nearbyStructure.tier}
            </span>
            {onStartMove && (
              <button
                onClick={() => onStartMove(nearbyStructure)}
                className="px-1.5 py-0.5 rounded bg-sky-900 hover:bg-sky-800 border border-sky-600 text-sky-100 font-bold cursor-pointer"
              >
                Mover
              </button>
            )}
            {upgradeCost && (
              <button
                onClick={() => onUpgradeNearby(nearbyStructure)}
                disabled={!canUpgrade}
                className="px-1.5 py-0.5 rounded bg-amber-800 hover:bg-amber-700 disabled:opacity-40 border border-amber-500 text-amber-100 font-bold cursor-pointer"
              >
                Nv.{nearbyStructure.tier + 1}
              </button>
            )}
            <button
              onClick={() => onDemolishNearby(nearbyStructure)}
              className="px-1.5 py-0.5 rounded bg-red-950 hover:bg-red-900 border border-red-700 text-red-200 font-bold cursor-pointer"
            >
              Quitar
            </button>
          </div>
        </div>
      )}

      {/* Slim Tactical Bottom Dock (<20% height) matching mockup */}
      <div className="fixed bottom-0 left-0 right-0 z-30 pointer-events-auto select-none px-1.5 sm:px-3 pb-[max(6px,env(safe-area-inset-bottom))]">
        <div
          className="mx-auto max-w-5xl rounded-t-md border-t-2 border-x border-[#8a6239] p-1.5 sm:p-2 shadow-[0_-12px_40px_rgba(0,0,0,0.85)] flex items-stretch gap-2"
          style={{ background: 'linear-gradient(180deg, #211a14 0%, #14100d 100%)' }}
        >
          {/* Left Category Icons */}
          <div className="flex items-center gap-1 shrink-0 border-r border-[#4f3924] pr-1.5">
            {BUILD_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`flex flex-col items-center justify-center w-14 sm:w-[70px] h-14 sm:h-16 rounded border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4d351e] border-[#d4a96a] text-amber-100'
                      : 'bg-stone-950/90 border-stone-800 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <span className="text-base sm:text-lg leading-none">{cat.icon}</span>
                  <span className="text-[8.5px] sm:text-[9px] font-semibold mt-1 whitespace-nowrap px-0.5">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Center Scrollable Piece Cards */}
          <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto">
            {movingStructure ? (
              <div className="flex items-center gap-2 px-3 py-2 rounded border border-sky-500/80 bg-sky-950/50 text-sky-100 text-xs w-full">
                <span className="text-xl">{activeDef.icon}</span>
                <div className="min-w-0">
                  <strong className="block truncate">Moviendo: {activeDef.name} ({STRUCTURE_TIERS[movingStructure.tier].shortLabel})</strong>
                  <span className="text-[10px] text-sky-200/85">Toca cualquier casilla verde para reubicar sin perder contenido.</span>
                </div>
              </div>
            ) : (
              visibleKinds.map((kind) => {
                const def = BASE_STRUCTURE_DEFS[kind];
                const active = selectedKind === kind;
                const affordable = canAffordStructureCost(pool, def.buildCost);
                return (
                  <button
                    key={kind}
                    onClick={() => onSelectKind(kind)}
                    className={`flex flex-col items-center justify-between min-w-[72px] sm:min-w-[82px] h-14 sm:h-16 px-1.5 py-1 rounded border shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#3d2d1d] border-[#e6be7a] text-amber-100 shadow-inner'
                        : affordable
                          ? 'bg-stone-950/90 border-stone-700 text-stone-200 hover:border-amber-600/70'
                          : 'bg-stone-950/60 border-stone-800 text-stone-500'
                    }`}
                  >
                    {STORAGE_ART_KINDS.has(kind) ? (
                      <ItemArtIcon kind={kind as any} rarity={kind === 'royal_chest' ? 'legendario' : 'raro'} size={22} />
                    ) : (
                      <span className="text-lg sm:text-xl leading-none">{def.icon}</span>
                    )}
                    <span className="text-[9px] font-bold truncate max-w-full leading-tight">{def.name}</span>
                    {formatMiniCost(def.buildCost)}
                  </button>
                );
              })
            )}
          </div>

          {/* Right Action Buttons Stack */}
          <div className="flex flex-col justify-between gap-1 shrink-0 w-24 sm:w-28 border-l border-[#4f3924] pl-1.5">
            <button
              onClick={onRotate}
              className="w-full py-0.5 sm:py-1 rounded border border-stone-600 bg-stone-900 hover:bg-stone-800 text-stone-200 text-[9px] sm:text-[10px] font-bold cursor-pointer"
            >
              ↻ Rotar {Math.round((rotation * 180) / Math.PI) % 360}°
            </button>
            {movingStructure ? (
              <>
                <button
                  onClick={onConfirmMove}
                  className="w-full py-0.5 sm:py-1 rounded border border-sky-400 bg-sky-700 hover:bg-sky-600 text-white text-[9px] sm:text-[10px] font-black uppercase cursor-pointer"
                >
                  Colocar [E]
                </button>
                <button
                  onClick={onCancelMove}
                  className="w-full py-0.5 rounded border border-red-800 bg-red-950 hover:bg-red-900 text-red-200 text-[9px] font-bold uppercase cursor-pointer"
                >
                  Cancelar [X]
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onPlace}
                  disabled={!canPlace}
                  className="w-full py-0.5 sm:py-1 rounded border border-emerald-400 bg-emerald-800 hover:bg-emerald-700 disabled:bg-stone-800 disabled:border-stone-700 disabled:text-stone-500 text-white text-[9px] sm:text-[10px] font-black uppercase cursor-pointer"
                >
                  Confirmar [E]
                </button>
                <button
                  onClick={onClose}
                  className="w-full py-0.5 rounded border border-red-800 bg-red-950 hover:bg-red-900 text-red-200 text-[9px] font-bold uppercase cursor-pointer"
                >
                  Cancelar [X]
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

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

interface BaseBuilderBarProps {
  stats: PlayerStats;
  selectedKind: BaseStructureKind;
  rotation: number;
  nearbyStructure: BaseStructure | null;
  movingStructure?: BaseStructure | null;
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

const BUILD_CATEGORIES: Array<{ id: 'todas' | BaseStructureCategory; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'estructuras', label: 'Estructuras' },
  { id: 'estaciones', label: 'Estaciones' },
  { id: 'defensas', label: 'Defensas' },
  { id: 'muebles', label: 'Muebles' },
];

export const BaseBuilderBar: React.FC<BaseBuilderBarProps> = ({
  stats,
  selectedKind,
  rotation,
  nearbyStructure,
  movingStructure = null,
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
  const [category, setCategory] = useState<'todas' | BaseStructureCategory>('todas');
  const pool = {
    wood: stats.wood,
    stone: stats.stone,
    iron: stats.iron,
    coal: stats.coal ?? 0,
    gold: stats.gold,
  };
  const visibleKinds = BASE_STRUCTURE_ORDER.filter(
    (k) => category === 'todas' || BASE_STRUCTURE_DEFS[k].category === category
  );
  const activeDef = BASE_STRUCTURE_DEFS[movingStructure ? movingStructure.kind : selectedKind];
  const canPlace = canAffordStructureCost(pool, activeDef.buildCost);
  const upgradeCost = nearbyStructure ? getStructureUpgradeCost(nearbyStructure) : null;
  const canUpgrade = Boolean(upgradeCost && canAffordStructureCost(pool, upgradeCost));

  const formatCost = (cost: { wood?: number; stone?: number; iron?: number; coal?: number; gold?: number }) => (
    <span className="flex items-center gap-1.5 font-mono text-[10px]">
      {cost.wood ? <span className={stats.wood >= cost.wood ? 'text-amber-300' : 'text-red-400'}>{cost.wood}🪵</span> : null}
      {cost.stone ? <span className={stats.stone >= cost.stone ? 'text-slate-300' : 'text-red-400'}>{cost.stone}🪨</span> : null}
      {cost.coal ? <span className={(stats.coal ?? 0) >= cost.coal ? 'text-neutral-200' : 'text-red-400'}>{cost.coal}⚫</span> : null}
      {cost.iron ? <span className={stats.iron >= cost.iron ? 'text-zinc-300' : 'text-red-400'}>{cost.iron}🔩</span> : null}
      {cost.gold ? <span className={stats.gold >= cost.gold ? 'text-yellow-300' : 'text-red-400'}>{cost.gold}🪙</span> : null}
    </span>
  );

  return (
    <div className="fixed bottom-12 sm:bottom-14 left-1/2 -translate-x-1/2 z-30 w-[96vw] max-w-3xl pointer-events-auto select-none">
      <div className="bg-neutral-950/96 border-2 border-amber-500/80 rounded-2xl p-2 shadow-2xl flex flex-col gap-1.5">
        {/* Category Tabs + Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {BUILD_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                  category === cat.id
                    ? 'bg-amber-500 text-neutral-950'
                    : 'bg-neutral-900 text-neutral-300 hover:text-white border border-neutral-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white text-xs font-bold cursor-pointer shrink-0"
            aria-label="Cerrar modo construcción"
          >
            ✕
          </button>
        </div>

        {/* Structure selector */}
        {!movingStructure && (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {visibleKinds.map((kind) => {
              const def = BASE_STRUCTURE_DEFS[kind];
              const active = selectedKind === kind;
              const affordable = canAffordStructureCost(pool, def.buildCost);
              return (
                <button
                  key={kind}
                  onClick={() => onSelectKind(kind)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                    active
                      ? 'bg-amber-600 border-amber-300 text-white'
                      : affordable
                        ? 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:border-amber-500/60'
                        : 'bg-neutral-900/70 border-neutral-800 text-neutral-500'
                  }`}
                >
                  <span>{def.icon}</span>
                  <span>{def.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active piece or Move banner */}
        {movingStructure ? (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-950/80 border border-sky-500/80 rounded-xl px-2.5 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg">{activeDef.icon}</span>
              <div className="min-w-0">
                <strong className="text-xs text-sky-200 block">
                  Moviendo: {activeDef.name} ({STRUCTURE_TIERS[movingStructure.tier].shortLabel})
                </strong>
                <p className="text-[10px] text-sky-100/80 truncate">
                  Camina al destino en tu parcela 30×30. Tu contenido y nivel se conservan.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onRotate}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-[11px] font-bold text-neutral-200 cursor-pointer"
              >
                ↻ {Math.round((rotation * 180) / Math.PI) % 360}°
              </button>
              <button
                onClick={onConfirmMove}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black uppercase cursor-pointer"
              >
                Colocar Aquí [E]
              </button>
              <button
                onClick={onCancelMove}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-600 text-neutral-200 text-[11px] font-bold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-900 border border-neutral-800 rounded-xl px-2.5 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg">{activeDef.icon}</span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <strong className="text-xs text-white">{activeDef.name}</strong>
                  {formatCost(activeDef.buildCost)}
                </div>
                <p className="hidden sm:block text-[10px] text-neutral-400 truncate">
                  {activeDef.description} (Nv.1 Madera → Nv.2 Roble → Nv.3 Salón de Piedra)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onRotate}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-[11px] font-bold text-neutral-200 cursor-pointer"
                title="Girar estructura (R)"
              >
                ↻ {Math.round((rotation * 180) / Math.PI) % 360}°
              </button>
              <button
                onClick={onPlace}
                disabled={!canPlace}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-neutral-800 disabled:text-neutral-500 text-white text-[11px] font-black uppercase cursor-pointer"
              >
                Colocar [E]
              </button>
            </div>
          </div>
        )}

        {/* Nearby Existing Structure Actions: Move / Upgrade / Demolish */}
        {nearbyStructure && !movingStructure && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-950/60 border border-amber-600/70 rounded-xl px-2.5 py-1.5">
            <div className="flex items-center gap-2 text-[11px] min-w-0">
              <span>{BASE_STRUCTURE_DEFS[nearbyStructure.kind].icon}</span>
              <span className="font-bold text-amber-200 truncate">
                {BASE_STRUCTURE_DEFS[nearbyStructure.kind].name} · {STRUCTURE_TIERS[nearbyStructure.tier].shortLabel}
              </span>
              <span className="text-neutral-300 font-mono text-[10px]">
                HP {nearbyStructure.hp}/{nearbyStructure.maxHp}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onStartMove && (
                <button
                  onClick={() => onStartMove(nearbyStructure)}
                  className="px-2 py-1 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-[10px] font-black cursor-pointer"
                  title="Mover estación o mueble sin perder su contenido"
                >
                  ↔️ Mover
                </button>
              )}
              {upgradeCost ? (
                <button
                  onClick={() => onUpgradeNearby(nearbyStructure)}
                  disabled={!canUpgrade}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-neutral-800 disabled:text-neutral-500 text-white text-[10px] font-black cursor-pointer"
                >
                  <span>⬆️ Mejorar Nv.{nearbyStructure.tier + 1}</span>
                  {formatCost(upgradeCost)}
                </button>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                  Nivel Máx. (Salón de Piedra)
                </span>
              )}
              <button
                onClick={() => onDemolishNearby(nearbyStructure)}
                className="px-2 py-1 rounded-lg bg-red-950 hover:bg-red-900 border border-red-700 text-red-200 text-[10px] font-bold cursor-pointer"
              >
                Demoler
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

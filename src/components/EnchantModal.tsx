import React, { useState } from 'react';
import { PlayerStats } from '../game/types';
import {
  MAX_RUNE_RANK,
  RUNE_DEFS,
  RuneId,
  canUpgradeRune,
  getRuneRank,
  getRuneUpgradeCost,
} from '../game/runeSystem';

interface EnchantModalProps {
  isOpen: boolean;
  stats: PlayerStats;
  onClose: () => void;
  onUpgradeRune: (runeId: RuneId) => void;
  onEquipRune: (runeId: RuneId | null) => void;
}

export const EnchantModal: React.FC<EnchantModalProps> = ({
  isOpen,
  stats,
  onClose,
  onUpgradeRune,
  onEquipRune,
}) => {
  const [selectedId, setSelectedId] = useState<RuneId>((stats.equippedRuneId as RuneId) || 'fire');
  if (!isOpen) return null;

  const selected = RUNE_DEFS.find((r) => r.id === selectedId) || RUNE_DEFS[0];
  const rank = getRuneRank(stats, selected.id);
  const cost = getRuneUpgradeCost(selected, rank);
  const canUp = canUpgradeRune(stats, selected.id);
  const isEquipped = stats.equippedRuneId === selected.id;
  const scale = rank > 0 ? 1 + (rank - 1) * 0.25 : 1;

  return (
    <div
      data-testid="enchant-modal"
      className="fixed inset-0 z-[72] flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none"
    >
      <div className="w-full max-w-4xl bg-[#16100c] border-2 border-[#a87c45] rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.92)] flex flex-col max-h-[94dvh] text-stone-100">
        {/* AI Art Banner */}
        <div className="relative h-14 sm:h-16 shrink-0 overflow-hidden border-b border-[#7c5c36]">
          <img
            src="/assets/ai/enchant_banner.jpg"
            alt="Altar de Runas Imperial"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-black/85 flex items-center justify-between px-3 sm:px-5">
            <div className="min-w-0">
              <div className="text-[9px] font-black uppercase tracking-[0.2em] text-violet-300">
                Encantamiento Elemental
              </div>
              <h2 className="text-base sm:text-xl font-serif font-black text-amber-100 leading-tight truncate">
                🔮 Altar de Runas Imperial
              </h2>
              <div className="flex items-center gap-2.5 text-[10px] font-mono text-stone-200 mt-0.5">
                <span className="text-yellow-300">🪙 {stats.gold}</span>
                <span className="text-purple-300">✨ {stats.magicEssence || 0}</span>
                <span className="text-cyan-300">💠 {stats.diamonds || 0}</span>
                <span className="text-amber-200">⭐ {stats.stars || 0}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar Altar de Runas"
              className="w-8 h-8 rounded-lg bg-[#1d140e]/95 border border-[#8b683e] text-amber-200 hover:text-white flex items-center justify-center cursor-pointer font-bold shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-2 p-2 overflow-y-auto">
          {/* Left: 4 Elemental Rune Stones */}
          <div className="grid grid-cols-2 gap-1.5 content-start">
            {RUNE_DEFS.map((rune) => {
              const rRank = getRuneRank(stats, rune.id);
              const active = rune.id === selected.id;
              const eq = stats.equippedRuneId === rune.id;
              return (
                <button
                  key={rune.id}
                  onClick={() => setSelectedId(rune.id)}
                  className={`relative rounded-xl border p-1.5 text-left flex flex-col gap-1 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2a1d14] border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                      : 'bg-[#1a130e] border-[#543c26] hover:border-[#8b683e]'
                  }`}
                >
                  <div className="relative h-20 sm:h-24 w-full rounded-lg overflow-hidden bg-stone-950 border border-[#6e5130]">
                    <img
                      src={rune.artUrl}
                      alt={rune.name}
                      className="w-full h-full object-cover"
                    />
                    {eq && (
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-950/95 border border-emerald-400/80 text-[8px] font-black uppercase text-emerald-300">
                        Inscrita
                      </span>
                    )}
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/85 border border-amber-500/60 text-[8.5px] font-mono font-black text-amber-300">
                      Nv.{rRank}/{MAX_RUNE_RANK}
                    </span>
                  </div>
                  <div>
                    <div className="text-[11px] font-serif font-black truncate" style={{ color: rune.color }}>
                      {rune.name}
                    </div>
                    <div className="text-[9px] text-stone-400">
                      Elemento: {rune.elementLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Rune Detail & Upgrade */}
          <div className="rounded-2xl bg-[#1d150f] border border-[#7c5c36] p-2.5 flex flex-col justify-between gap-1.5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <img
                  src={selected.artUrl}
                  alt={selected.name}
                  className="w-12 h-12 rounded-xl object-cover border-2 shrink-0"
                  style={{ borderColor: selected.color }}
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-serif font-black truncate leading-tight" style={{ color: selected.color }}>
                    {selected.name}
                  </h3>
                  <div className="text-[9.5px] font-mono text-amber-200">
                    Rango actual: {rank}/{MAX_RUNE_RANK}
                  </div>
                  <div className="text-[9px] text-stone-400">
                    Activa reacciones elementales con cada golpe.
                  </div>
                </div>
              </div>

              <p className="text-[9.5px] text-stone-300 leading-snug">
                {selected.description}
              </p>

              <div className="grid grid-cols-2 gap-1 text-[9.5px]">
                <div className="rounded-lg bg-[#140e0a] border border-[#4a3622] px-2 py-1">
                  <span className="text-stone-400 text-[8px] block uppercase font-bold">Bonus ATQ</span>
                  <span className="text-orange-300 font-mono font-bold">
                    +{Math.round(selected.baseAtqPct * scale * 100)}%
                  </span>
                </div>
                <div className="rounded-lg bg-[#140e0a] border border-[#4a3622] px-2 py-1">
                  <span className="text-stone-400 text-[8px] block uppercase font-bold">Bonus DEF</span>
                  <span className="text-sky-300 font-mono font-bold">
                    +{Math.round(selected.baseDefPct * scale * 100)}%
                  </span>
                </div>
                <div className="rounded-lg bg-[#140e0a] border border-[#4a3622] px-2 py-1">
                  <span className="text-stone-400 text-[8px] block uppercase font-bold">Daño a Jefes</span>
                  <span className="text-rose-300 font-mono font-bold">
                    +{Math.round(selected.baseBossDmgPct * scale * 100)}%
                  </span>
                </div>
                <div className="rounded-lg bg-[#140e0a] border border-[#4a3622] px-2 py-1">
                  <span className="text-stone-400 text-[8px] block uppercase font-bold">Robo de Vida</span>
                  <span className="text-emerald-300 font-mono font-bold">
                    +{Math.round(selected.baseLifestealPct * scale * 100)}%
                  </span>
                </div>
              </div>

              {rank < MAX_RUNE_RANK && (
                <div className="rounded-lg bg-[#140e0a] border border-[#5d4327] px-2 py-1 text-[9.5px] font-mono flex items-center gap-2 flex-wrap">
                  <span className="text-stone-400">Coste:</span>
                  <span className="text-yellow-300">🪙 {cost.gold}</span>
                  <span className="text-purple-300">✨ {cost.magicEssence}</span>
                  <span className="text-cyan-300">💠 {cost.diamonds}</span>
                  {cost.stars > 0 && <span className="text-amber-200">⭐ {cost.stars}</span>}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onUpgradeRune(selected.id)}
                disabled={!canUp || rank >= MAX_RUNE_RANK}
                className={`py-2 rounded-xl text-[11px] font-black uppercase border transition-all ${
                  canUp && rank < MAX_RUNE_RANK
                    ? 'bg-gradient-to-r from-violet-700 to-fuchsia-600 border-violet-300 text-white cursor-pointer hover:brightness-110'
                    : 'bg-stone-900 border-stone-700 text-stone-500 cursor-not-allowed'
                }`}
              >
                {rank >= MAX_RUNE_RANK ? 'Máximo' : rank === 0 ? '🔮 Forjar' : `⬆️ Subir Nv.${rank + 1}`}
              </button>
              <button
                onClick={() => onEquipRune(isEquipped ? null : selected.id)}
                disabled={rank <= 0 && !isEquipped}
                className={`py-2 rounded-xl text-[11px] font-black uppercase border transition-all ${
                  rank > 0 || isEquipped
                    ? isEquipped
                      ? 'bg-amber-950 border-amber-500 text-amber-200 cursor-pointer hover:bg-amber-900'
                      : 'bg-emerald-700 border-emerald-400 text-white cursor-pointer hover:brightness-110'
                    : 'bg-stone-900 border-stone-700 text-stone-500 cursor-not-allowed'
                }`}
              >
                {isEquipped ? 'Quitar' : '⚔️ Inscribir'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

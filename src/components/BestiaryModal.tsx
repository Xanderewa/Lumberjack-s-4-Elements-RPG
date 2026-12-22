import React, { useState } from 'react';
import { PlayerStats } from '../game/types';
import { BESTIARY_ENTRIES, getBestiaryProgress } from '../game/bestiarySystem';

interface BestiaryModalProps {
  isOpen: boolean;
  stats: PlayerStats;
  onClose: () => void;
  onClaimReward: (entryId: string) => void;
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({
  isOpen,
  stats,
  onClose,
  onClaimReward,
}) => {
  const [selectedId, setSelectedId] = useState<string>(BESTIARY_ENTRIES[0].id);
  if (!isOpen) return null;

  const selected = BESTIARY_ENTRIES.find((e) => e.id === selectedId) || BESTIARY_ENTRIES[0];
  const sp = getBestiaryProgress(stats.bestiaryKills, stats.bestiaryClaimed, selected);
  const totalKills = Object.values(stats.bestiaryKills || {}).reduce((a, b) => a + b, 0);
  const totalClaimable = BESTIARY_ENTRIES.filter(
    (e) => getBestiaryProgress(stats.bestiaryKills, stats.bestiaryClaimed, e).canClaim
  ).length;
  const pct = Math.min(100, Math.round((sp.kills / Math.max(1, sp.nextTarget)) * 100));

  return (
    <div
      data-testid="bestiary-modal"
      className="fixed inset-0 z-[72] flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none"
    >
      <div className="w-full max-w-4xl bg-[#16100c] border-2 border-[#a87c45] rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.92)] flex flex-col max-h-[94dvh] text-stone-100">
        {/* AI Art Header Banner */}
        <div className="relative h-14 sm:h-16 shrink-0 overflow-hidden border-b border-[#7c5c36]">
          <img
            src="/assets/ai/bestiary_banner.jpg"
            alt="Bestiario Imperial"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/80 flex items-center justify-between px-3 sm:px-5">
            <div className="min-w-0">
              <div className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-400">
                Códice Imperial · {totalKills} Cacerías
              </div>
              <h2 className="text-base sm:text-xl font-serif font-black text-amber-100 leading-tight truncate">
                📖 Bestiario de Zan Dur
              </h2>
              {totalClaimable > 0 && (
                <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/70 text-emerald-300 text-[9px] font-black">
                  {totalClaimable} recompensa{totalClaimable > 1 ? 's' : ''} lista{totalClaimable > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar Bestiario"
              className="w-8 h-8 rounded-lg bg-[#1d140e]/95 border border-[#8b683e] text-amber-200 hover:text-white flex items-center justify-center cursor-pointer font-bold shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body: 2-Column Horizontal RPG Layout */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[1.35fr_1fr] gap-2 p-2 overflow-y-auto">
          {/* Left: 10 Bespoke AI Art Portrait Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 max-h-[235px] md:max-h-none">
            {BESTIARY_ENTRIES.map((entry) => {
              const p = getBestiaryProgress(stats.bestiaryKills, stats.bestiaryClaimed, entry);
              const active = entry.id === selected.id;
              return (
                <button
                  key={entry.id}
                  onClick={() => setSelectedId(entry.id)}
                  className={`flex items-center gap-2 p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2a1d14] border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                      : entry.isBoss
                        ? 'bg-[#1c1210] border-red-900/70 hover:border-amber-600/80'
                        : 'bg-[#1a130e] border-[#4f3924] hover:border-[#8b683e]'
                  }`}
                >
                  <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden border border-[#7c5c36] shrink-0 bg-stone-950">
                    <img
                      src={entry.artUrl}
                      alt={entry.name}
                      className="w-full h-full object-cover"
                    />
                    {p.canClaim && (
                      <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-stone-950" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] font-bold text-amber-100 truncate leading-tight">
                      {entry.name}
                    </div>
                    <div className="text-[9px] text-stone-400 truncate">
                      {entry.isBoss ? '👑 Jefe' : entry.subtitle}
                    </div>
                    <div className="flex items-center justify-between mt-0.5 text-[9px] font-mono">
                      <span className="text-amber-300">{p.kills} bajas</span>
                      <span className="text-emerald-400">Nv.{p.unlockedTiers}/3</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Creature Detail Card */}
          <div className="rounded-2xl bg-[#1d150f] border border-[#7c5c36] p-2.5 flex flex-col justify-between gap-1.5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-amber-500/80 shrink-0 shadow-lg bg-stone-950">
                  <img
                    src={selected.artUrl}
                    alt={selected.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className={`inline-block px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border mb-0.5 ${
                    selected.isBoss
                      ? 'bg-red-950/90 border-red-500/70 text-red-200'
                      : 'bg-amber-950/90 border-amber-600/70 text-amber-200'
                  }`}>
                    {selected.isBoss ? '👑 Jefe de Región' : selected.subtitle}
                  </span>
                  <h3 className="text-sm sm:text-base font-serif font-black text-amber-100 truncate">
                    {selected.name}
                  </h3>
                  <div className="text-[10px] text-stone-400 truncate">
                    📍 {selected.zone}
                  </div>
                </div>
              </div>

              <p className="text-[10.5px] text-stone-300 leading-snug">
                {selected.description}
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="rounded-lg bg-[#140e0a] border border-[#4a3622] px-2 py-1.5">
                  <span className="text-stone-400 block text-[8.5px] uppercase font-bold">Debilidad</span>
                  <span className="text-sky-300 font-bold">⚡ {selected.weakness}</span>
                </div>
                <div className="rounded-lg bg-[#140e0a] border border-[#4a3622] px-2 py-1.5">
                  <span className="text-stone-400 block text-[8.5px] uppercase font-bold">Rango Códice</span>
                  <span className="text-amber-300 font-mono font-bold">
                    {sp.claimedTiers}/3 Reclamados
                  </span>
                </div>
              </div>

              {/* Tier Progress */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono">
                  <span className="text-stone-300">Progreso hacia rango siguiente</span>
                  <span className="text-amber-300 font-bold">
                    {sp.kills}/{sp.nextTarget}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-stone-950 border border-[#5d4327] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[9.5px] text-stone-400 flex items-center gap-2 flex-wrap">
                  <span>Recompensa/Rango:</span>
                  <span className="text-yellow-300 font-mono">🪙 {selected.rewardPerTier.gold}</span>
                  <span className="text-cyan-300 font-mono">💠 {selected.rewardPerTier.diamonds}</span>
                  {selected.rewardPerTier.stars > 0 && (
                    <span className="text-amber-200 font-mono">⭐ {selected.rewardPerTier.stars}</span>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => onClaimReward(selected.id)}
              disabled={!sp.canClaim}
              className={`w-full py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                sp.canClaim
                  ? 'bg-gradient-to-r from-emerald-700 to-emerald-500 border-emerald-300 text-white cursor-pointer hover:brightness-110 shadow-lg'
                  : 'bg-stone-900 border-stone-700 text-stone-500 cursor-not-allowed'
              }`}
            >
              {sp.canClaim
                ? '🎁 Reclamar Recompensa de Maestría'
                : sp.claimedTiers >= 3
                  ? '✅ Maestría Completada'
                  : `Caza ${Math.max(0, sp.nextTarget - sp.kills)} más para desbloquear`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

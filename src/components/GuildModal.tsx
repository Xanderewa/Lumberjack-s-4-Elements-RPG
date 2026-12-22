import React, { useState } from 'react';
import { PlayerStats } from '../game/types';
import {
  COMPANION_INFO,
  DAILY_BOUNTIES,
  IMPERIAL_ACHIEVEMENTS,
} from '../game/guildSystem';

interface GuildModalProps {
  isOpen: boolean;
  stats: PlayerStats;
  onClose: () => void;
  onClaimBounty: (bountyId: 'daily_kills' | 'daily_gather' | 'daily_cook') => void;
  onClaimAchievement: (achId: string) => void;
  onSelectPet: (pet: 'wolf' | 'fairy' | null) => void;
}

type GuildTab = 'bounties' | 'achievements' | 'companions';

export const GuildModal: React.FC<GuildModalProps> = ({
  isOpen,
  stats,
  onClose,
  onClaimBounty,
  onClaimAchievement,
  onSelectPet,
}) => {
  const [tab, setTab] = useState<GuildTab>('bounties');
  if (!isOpen) return null;

  const readyBounties = DAILY_BOUNTIES.filter(
    (b) => (stats.guildProgress?.[b.id] || 0) >= b.target && !stats.guildClaimed?.[b.id]
  ).length;
  const readyAchs = IMPERIAL_ACHIEVEMENTS.filter(
    (a) => a.getValue(stats) >= a.target && !stats.achievementsClaimed?.[a.id]
  ).length;

  return (
    <div
      data-testid="guild-modal"
      className="fixed inset-0 z-[72] flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none"
    >
      <div className="w-full max-w-4xl bg-[#16100c] border-2 border-[#a87c45] rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.92)] flex flex-col max-h-[94dvh] text-stone-100">
        {/* AI Art Header */}
        <div className="relative h-20 sm:h-24 shrink-0 overflow-hidden border-b border-[#7c5c36]">
          <img
            src="/assets/ai/guild_banner.jpg"
            alt="Gremio Imperial de Zan Dur"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/55 to-black/85 flex items-center justify-between px-3 sm:px-5">
            <div className="min-w-0">
              <div className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-400">
                Salón de Aventureros
              </div>
              <h2 className="text-base sm:text-xl font-serif font-black text-amber-100 leading-tight truncate">
                🏛️ Gremio Imperial
              </h2>
              <div className="flex items-center gap-1.5 mt-1">
                {(
                  [
                    ['bounties', `Contratos${readyBounties ? ` (${readyBounties})` : ''}`],
                    ['achievements', `Logros${readyAchs ? ` (${readyAchs})` : ''}`],
                    ['companions', 'Compañero IA'],
                  ] as Array<[GuildTab, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setTab(id)}
                    className={`px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase border cursor-pointer transition-colors ${
                      tab === id
                        ? 'bg-amber-600 border-amber-300 text-stone-950'
                        : 'bg-black/65 border-[#6e5130] text-amber-200 hover:bg-[#2a1d14]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar Gremio"
              className="w-8 h-8 rounded-lg bg-[#1d140e]/95 border border-[#8b683e] text-amber-200 hover:text-white flex items-center justify-center cursor-pointer font-bold shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-2.5 sm:p-3 overflow-y-auto">
          {tab === 'bounties' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DAILY_BOUNTIES.map((b) => {
                const val = Math.min(b.target, stats.guildProgress?.[b.id] || 0);
                const claimed = Boolean(stats.guildClaimed?.[b.id]);
                const canClaim = val >= b.target && !claimed;
                const pct = Math.round((val / b.target) * 100);
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                      canClaim
                        ? 'bg-[#211c12] border-emerald-400/80'
                        : 'bg-[#1b140f] border-[#62472b]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{b.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-serif font-black text-amber-100 truncate">
                            {b.title}
                          </div>
                          <div className="text-[9.5px] font-mono text-amber-300">
                            {val}/{b.target}
                          </div>
                        </div>
                      </div>
                      <p className="text-[10px] text-stone-300 leading-snug">{b.description}</p>
                      <div className="w-full h-1.5 rounded-full bg-stone-950 overflow-hidden border border-[#4a3622]">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-emerald-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[9.5px] font-mono flex items-center gap-2 flex-wrap">
                        <span className="text-yellow-300">🪙 {b.reward.gold}</span>
                        <span className="text-cyan-300">💠 {b.reward.diamonds}</span>
                        {b.reward.stars > 0 && <span className="text-amber-200">⭐ {b.reward.stars}</span>}
                        <span className="text-emerald-300">+{b.reward.xp} XP</span>
                      </div>
                    </div>
                    <button
                      onClick={() => onClaimBounty(b.id)}
                      disabled={!canClaim}
                      className={`w-full py-1.5 rounded-lg text-[10px] font-black uppercase border ${
                        canClaim
                          ? 'bg-emerald-600 border-emerald-300 text-white cursor-pointer hover:brightness-110'
                          : 'bg-stone-900 border-stone-700 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? '✅ Cobrado' : canClaim ? '🎁 Reclamar' : 'En curso'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {IMPERIAL_ACHIEVEMENTS.map((a) => {
                const raw = a.getValue(stats);
                const val = Math.min(a.target, raw);
                const claimed = Boolean(stats.achievementsClaimed?.[a.id]);
                const canClaim = raw >= a.target && !claimed;
                return (
                  <div
                    key={a.id}
                    className={`rounded-xl border p-2 flex items-center gap-2.5 ${
                      canClaim
                        ? 'bg-[#211c12] border-emerald-400/80'
                        : 'bg-[#1b140f] border-[#523c26]'
                    }`}
                  >
                    <span className="text-xl w-9 h-9 rounded-lg bg-stone-950 border border-[#6e5130] flex items-center justify-center shrink-0">
                      {a.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-[11px] text-amber-100 truncate">{a.title}</strong>
                        <span className="text-[9px] font-mono text-amber-300 shrink-0">
                          {val}/{a.target}
                        </span>
                      </div>
                      <p className="text-[9.5px] text-stone-400 truncate">{a.description}</p>
                      <div className="text-[9px] font-mono flex items-center gap-2">
                        <span className="text-yellow-300">🪙{a.reward.gold}</span>
                        <span className="text-cyan-300">💠{a.reward.diamonds}</span>
                        {a.reward.stars > 0 && <span className="text-amber-200">⭐{a.reward.stars}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => onClaimAchievement(a.id)}
                      disabled={!canClaim}
                      className={`px-2 py-1.5 rounded-lg text-[9.5px] font-black uppercase border shrink-0 ${
                        canClaim
                          ? 'bg-emerald-600 border-emerald-300 text-white cursor-pointer'
                          : 'bg-stone-900 border-stone-700 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? '✅' : canClaim ? 'Cobrar' : '—'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'companions' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COMPANION_INFO.map((c) => {
                const active = stats.activePet === c.id;
                return (
                  <div
                    key={c.id}
                    className={`rounded-2xl border p-2.5 flex items-center gap-3 transition-all ${
                      active
                        ? 'bg-[#2a1d14] border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                        : 'bg-[#1a130e] border-[#5d4327]'
                    }`}
                  >
                    <img
                      src={c.artUrl}
                      alt={c.name}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border-2 shrink-0 bg-stone-950"
                      style={{ borderColor: active ? c.color : '#6e5130' }}
                    />
                    <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-xs sm:text-sm font-serif font-black" style={{ color: c.color }}>
                          {c.name}
                        </div>
                        <div className="text-[9.5px] text-amber-200 font-bold">{c.role}</div>
                        <p className="text-[10px] text-stone-300 leading-snug mt-0.5">
                          {c.description}
                        </p>
                      </div>
                      <button
                        onClick={() => onSelectPet(active ? null : c.id)}
                        className={`w-full py-1.5 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${
                          active
                            ? 'bg-emerald-700 border-emerald-300 text-white'
                            : 'bg-[#2e2116] border-[#a87c45] text-amber-100 hover:brightness-110'
                        }`}
                      >
                        {active ? '✅ Activo en Combate' : 'Invocar Compañero'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

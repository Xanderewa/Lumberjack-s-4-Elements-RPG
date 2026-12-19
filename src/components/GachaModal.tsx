import React, { useState } from 'react';
import { GachaPullResult, PlayerStats } from '../game/types';
import {
  GACHA_COMPANIONS,
  GACHA_PITY_MAX,
  MAX_COMPANION_STARS,
  SHARD_EXCHANGE_GOLD_COST,
  getCompanionBonuses,
  getCompanionById,
} from '../game/gacha';

interface GachaModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  onPull: (count: 1 | 10) => GachaPullResult[] | null;
  onEquipCompanion: (companionId: string | null) => void;
  onExchangeShards: (count: number) => void;
}

const RARITY_STYLES: Record<3 | 4 | 5, { border: string; bg: string; label: string; badge: string }> = {
  5: {
    border: 'border-amber-400',
    bg: 'bg-gradient-to-b from-amber-950/90 via-neutral-950 to-neutral-950',
    label: '★★★★★',
    badge: 'bg-amber-400 text-neutral-950',
  },
  4: {
    border: 'border-purple-400',
    bg: 'bg-gradient-to-b from-purple-950/85 via-neutral-950 to-neutral-950',
    label: '★★★★',
    badge: 'bg-purple-400 text-neutral-950',
  },
  3: {
    border: 'border-sky-500/80',
    bg: 'bg-gradient-to-b from-sky-950/75 via-neutral-950 to-neutral-950',
    label: '★★★',
    badge: 'bg-sky-400 text-neutral-950',
  },
};

export const GachaModal: React.FC<GachaModalProps> = ({
  isOpen,
  onClose,
  stats,
  onPull,
  onEquipCompanion,
  onExchangeShards,
}) => {
  const [lastResults, setLastResults] = useState<GachaPullResult[]>([]);

  if (!isOpen) return null;

  const shards = stats.astralShards || 0;
  const pity = stats.gachaPity || 0;
  const pityRemaining = Math.max(1, GACHA_PITY_MAX - pity);
  const equippedComp = getCompanionById(stats.equippedCompanionId);
  const activeBonuses = getCompanionBonuses(stats);

  const handleSummon = (count: 1 | 10) => {
    const res = onPull(count);
    if (res && res.length > 0) {
      setLastResults(res);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 select-none">
      <div className="w-full max-w-5xl max-h-[92vh] bg-neutral-950 border-2 border-purple-500/75 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100">
        {/* Top Bar */}
        <div className="px-4 py-3 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-400 flex items-center justify-center text-xl shrink-0">
              🌟
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-amber-300 tracking-wide truncate">
                ALTAR DE INVOCACIÓN ASTRAL
              </h2>
              <p className="text-[11px] text-neutral-400 truncate">
                Invoca Espíritus Guardianes, Constelaciones C0–C6 y Armas Raras de Shy Wu Zar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1 rounded-xl bg-purple-950 border border-purple-500/80 text-xs font-mono font-bold tabular-nums text-purple-100">
              🌟 {shards} Cristales
            </div>
            <div className="px-3 py-1 rounded-xl bg-amber-950 border border-amber-600/80 text-xs font-mono font-bold tabular-nums text-amber-200">
              🪙 {stats.gold} Oro
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar Altar de Invocación"
              className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white font-bold text-sm cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Banner, Pity, Summon Controls & Results */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            {/* Featured 5-Star Banner */}
            <div className="rounded-2xl border border-amber-500/70 bg-gradient-to-br from-indigo-950 via-purple-950/90 to-neutral-950 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-amber-400 text-neutral-950 text-[10px] font-black uppercase tracking-wider">
                  Banner Astral Activo
                </span>
                <span className="text-xs font-mono tabular-nums text-purple-200">
                  Piedad 5★: {pity}/{GACHA_PITY_MAX} (faltan {pityRemaining})
                </span>
              </div>

              <div className="w-full h-2 bg-neutral-950 rounded-full overflow-hidden border border-purple-800">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-400 to-amber-300 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (pity / GACHA_PITY_MAX) * 100)}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {GACHA_COMPANIONS.filter((c) => c.rarity === 5).map((feat) => (
                  <div
                    key={feat.id}
                    className="rounded-xl bg-neutral-950/80 border border-amber-500/60 p-2.5 flex items-center gap-2.5"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl border shrink-0"
                      style={{ borderColor: feat.color, backgroundColor: '#18181b' }}
                    >
                      {feat.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-200 truncate">{feat.name}</div>
                      <div className="text-[10px] text-neutral-400 truncate">★★★★★ · {feat.title}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summon Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => handleSummon(1)}
                  disabled={shards < 1}
                  className={`py-2.5 px-3 rounded-xl font-black text-xs uppercase border transition-colors cursor-pointer ${
                    shards >= 1
                      ? 'bg-sky-600 hover:bg-sky-500 text-white border-sky-400'
                      : 'bg-neutral-900 text-neutral-500 border-neutral-800 cursor-not-allowed'
                  }`}
                >
                  Invocar ×1 (1 🌟)
                </button>
                <button
                  onClick={() => handleSummon(10)}
                  disabled={shards < 10}
                  className={`py-2.5 px-3 rounded-xl font-black text-xs uppercase border transition-colors cursor-pointer ${
                    shards >= 10
                      ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950 border-amber-300'
                      : 'bg-neutral-900 text-neutral-500 border-neutral-800 cursor-not-allowed'
                  }`}
                >
                  Invocar ×10 (10 🌟)
                </button>
              </div>

              {/* Shard Exchange */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-purple-800/50 text-[11px]">
                <span className="text-neutral-300">
                  Forjar Cristales con Oro ({SHARD_EXCHANGE_GOLD_COST} 🪙 c/u):
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onExchangeShards(1)}
                    disabled={stats.gold < SHARD_EXCHANGE_GOLD_COST}
                    className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] cursor-pointer ${
                      stats.gold >= SHARD_EXCHANGE_GOLD_COST
                        ? 'bg-neutral-900 hover:bg-neutral-800 text-amber-300 border-amber-500/70'
                        : 'bg-neutral-950 text-neutral-600 border-neutral-800 cursor-not-allowed'
                    }`}
                  >
                    +1 🌟
                  </button>
                  <button
                    onClick={() => onExchangeShards(5)}
                    disabled={stats.gold < SHARD_EXCHANGE_GOLD_COST * 5}
                    className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] cursor-pointer ${
                      stats.gold >= SHARD_EXCHANGE_GOLD_COST * 5
                        ? 'bg-neutral-900 hover:bg-neutral-800 text-amber-300 border-amber-500/70'
                        : 'bg-neutral-950 text-neutral-600 border-neutral-800 cursor-not-allowed'
                    }`}
                  >
                    +5 🌟
                  </button>
                </div>
              </div>
            </div>

            {/* Latest Summon Reveal Results */}
            <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-neutral-300">
                  Resultado de Invocación {lastResults.length > 0 ? `(${lastResults.length})` : ''}
                </h3>
                {lastResults.length > 0 && (
                  <button
                    onClick={() => setLastResults([])}
                    className="text-[11px] text-neutral-400 hover:text-white cursor-pointer"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              {lastResults.length === 0 ? (
                <p className="text-xs text-neutral-400 py-4 text-center">
                  Pulsa <strong className="text-sky-300">Invocar ×1</strong> o <strong className="text-amber-300">Invocar ×10</strong> para recibir Compañeros Guardianes, Armas y Tesoros.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {lastResults.map((item) => {
                    const st = RARITY_STYLES[item.rarity];
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${st.border} ${st.bg}`}
                      >
                        <div className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-700 flex items-center justify-center text-lg shrink-0">
                          {item.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 justify-between">
                            <span className="text-xs font-black text-white truncate">{item.name}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ${st.badge}`}>
                              {st.label}
                            </span>
                          </div>
                          <p className="text-[10px] text-neutral-300 leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Unlocked Guardian Companions & Constellation Roster */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            {/* Currently Equipped Summary */}
            <div className="rounded-2xl border border-emerald-600/60 bg-emerald-950/30 p-3 flex items-center justify-between gap-3">
              {equippedComp ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl border shrink-0"
                      style={{ borderColor: equippedComp.color, backgroundColor: '#18181b' }}
                    >
                      {equippedComp.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-emerald-300 truncate">
                        Guardián Activo: {equippedComp.name} (C{stats.companionStars?.[equippedComp.id] || 0})
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-neutral-200 truncate">
                        +{Math.round(activeBonuses.atkPct * 100)}% ATQ · +{Math.round(activeBonuses.critPct * 100)}% Crit · +{Math.round(activeBonuses.goldMult * 100)}% Oro · +{Math.round(activeBonuses.xpMult * 100)}% EXP
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onEquipCompanion(null)}
                    className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[11px] font-bold text-neutral-300 cursor-pointer shrink-0"
                  >
                    Retirar
                  </button>
                </>
              ) : (
                <div className="text-xs text-neutral-300">
                  Ningún Espíritu Guardián equipado. Selecciona uno abajo para obtener bonificaciones pasivas.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-neutral-300">
                Catálogo de Guardianes ({(stats.unlockedCompanions || []).length}/{GACHA_COMPANIONS.length})
              </h3>
              <span className="text-[10px] font-mono text-neutral-400">
                Tiros totales: {stats.gachaPulls || 0}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {GACHA_COMPANIONS.map((comp) => {
                const unlocked = (stats.unlockedCompanions || []).includes(comp.id);
                const equipped = stats.equippedCompanionId === comp.id;
                const stars = stats.companionStars?.[comp.id] || 0;
                const st = RARITY_STYLES[comp.rarity];

                return (
                  <div
                    key={comp.id}
                    className={`rounded-xl border p-3 flex flex-col gap-2 ${
                      unlocked ? `${st.border} ${st.bg}` : 'border-neutral-800 bg-neutral-900/50 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-lg border shrink-0"
                          style={{ borderColor: unlocked ? comp.color : '#3f3f46', backgroundColor: '#18181b' }}
                        >
                          {comp.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">{comp.name}</div>
                          <div className="text-[10px] text-neutral-400 truncate">{comp.title}</div>
                        </div>
                      </div>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black shrink-0 ${st.badge}`}>
                        {comp.rarity}★
                      </span>
                    </div>

                    <p className="text-[10px] text-neutral-300 leading-snug">{comp.description}</p>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-800/80">
                      <div className="flex items-center gap-0.5 text-[10px] font-mono">
                        <span className="text-amber-300 font-bold mr-1">C{stars}</span>
                        {Array.from({ length: MAX_COMPANION_STARS }).map((_, idx) => (
                          <span key={idx} className={idx < stars ? 'text-amber-400' : 'text-neutral-700'}>
                            ★
                          </span>
                        ))}
                      </div>

                      {unlocked ? (
                        <button
                          onClick={() => onEquipCompanion(equipped ? null : comp.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer border ${
                            equipped
                              ? 'bg-emerald-500 text-neutral-950 border-emerald-300'
                              : 'bg-neutral-800 hover:bg-neutral-700 text-white border-neutral-600'
                          }`}
                        >
                          {equipped ? 'Equipado ✓' : 'Equipar'}
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-neutral-500">🔒 Por invocar</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

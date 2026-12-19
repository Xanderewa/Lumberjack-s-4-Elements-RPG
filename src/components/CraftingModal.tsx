import React, { useState } from 'react';
import {
  ArmorItem,
  ArtifactItem,
  AxeTier,
  FishingRodTier,
  PickaxeTier,
  PlayerStats,
  SwordItem,
} from '../game/types';
import {
  ARMORS_DATABASE,
  ARTIFACTS_DATABASE,
  AXE_TIERS,
  ExtendedForgeCost,
  FISHING_ROD_TIERS,
  PICKAXE_TIERS,
  SWORDS_DATABASE,
  canAffordForgeCost,
} from '../game/rules';
import {
  BOSS_DROP_META,
  MAX_GEAR_UPGRADE_LEVEL,
  calculateArmorUpgradeBonus,
  calculateWeaponUpgradeBonus,
  getGearUpgradeCost,
} from '../game/prologue';

interface CraftingModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  onCraftSword: (sword: SwordItem) => void;
  onUpgradeAxe: (nextTier: AxeTier) => void;
  onUpgradePickaxe: (nextTier: PickaxeTier) => void;
  onUpgradeFishingRod: (nextTier: FishingRodTier) => void;
  onCraftArmor: (armor: ArmorItem) => void;
  onCraftArtifact: (artifact: ArtifactItem) => void;
  onCraftPotion: (type: 'hp' | 'mp' | 'shield') => void;
  onUpgradeGear: (kind: 'weapon' | 'armor', id: string) => void;
}

export const CraftingModal: React.FC<CraftingModalProps> = ({
  isOpen,
  onClose,
  stats,
  onCraftSword,
  onUpgradeAxe,
  onUpgradePickaxe,
  onUpgradeFishingRod,
  onCraftArmor,
  onCraftArtifact,
  onCraftPotion,
  onUpgradeGear,
}) => {
  const [tab, setTab] = useState<'swords' | 'tools' | 'gear' | 'upgrade' | 'alchemy'>('swords');

  if (!isOpen) return null;

  const totalGems = stats.gems.ruby + stats.gems.sapphire + stats.gems.emerald;
  const bossDrops = stats.bossDrops || {
    magmaCore: 0,
    emberScale: 0,
    frostHeart: 0,
    soulShard: 0,
    voidCrystal: 0,
  };
  const nextAxe = stats.axeTierIndex < AXE_TIERS.length - 1 ? AXE_TIERS[stats.axeTierIndex + 1] : null;
  const nextPickaxe = stats.pickaxeTierIndex < PICKAXE_TIERS.length - 1 ? PICKAXE_TIERS[stats.pickaxeTierIndex + 1] : null;
  const currentRodIdx = stats.hasFishingRod ? stats.fishingRodTierIndex : -1;
  const nextRod = currentRodIdx < FISHING_ROD_TIERS.length - 1 ? FISHING_ROD_TIERS[currentRodIdx + 1] : null;

  const checkCost = (cost?: ExtendedForgeCost) => canAffordForgeCost(stats, cost);

  const renderCost = (cost?: ExtendedForgeCost) => {
    if (!cost) return null;
    const dropMeta = cost.bossDrop ? BOSS_DROP_META[cost.bossDrop.key] : null;
    const ownedDrop = cost.bossDrop ? bossDrops[cost.bossDrop.key] || 0 : 0;
    return (
      <div className="flex flex-wrap justify-end gap-1.5 text-[10px] font-mono text-neutral-400">
        {cost.wood ? <span className={stats.wood >= cost.wood ? 'text-amber-300' : 'text-red-400'}>{cost.wood}🪵</span> : null}
        {cost.stone ? <span className={stats.stone >= cost.stone ? 'text-slate-300' : 'text-red-400'}>{cost.stone}🪨</span> : null}
        {cost.iron ? <span className={stats.iron >= cost.iron ? 'text-zinc-300' : 'text-red-400'}>{cost.iron}🔩</span> : null}
        {cost.gold ? <span className={stats.gold >= cost.gold ? 'text-yellow-300' : 'text-red-400'}>{cost.gold}🪙</span> : null}
        {cost.gems ? <span className={totalGems >= cost.gems ? 'text-pink-400' : 'text-red-400'}>{cost.gems}💎</span> : null}
        {cost.diamonds ? (
          <span className={(stats.diamonds || 0) >= cost.diamonds ? 'text-cyan-300' : 'text-red-400'}>
            {cost.diamonds}💠
          </span>
        ) : null}
        {cost.stars ? (
          <span className={(stats.stars || 0) >= cost.stars ? 'text-amber-200' : 'text-red-400'}>
            {cost.stars}⭐
          </span>
        ) : null}
        {cost.essence ? <span className={stats.magicEssence >= cost.essence ? 'text-purple-300' : 'text-red-400'}>{cost.essence}✨</span> : null}
        {cost.dreamEssence ? (
          <span className={(stats.dreamEssence || 0) >= cost.dreamEssence ? 'text-fuchsia-300' : 'text-red-400'}>
            {cost.dreamEssence}🌸
          </span>
        ) : null}
        {cost.bossDrop && dropMeta ? (
          <span
            className={ownedDrop >= cost.bossDrop.count ? 'font-bold' : 'text-red-400'}
            style={ownedDrop >= cost.bossDrop.count ? { color: dropMeta.color } : undefined}
            title={dropMeta.name}
          >
            {cost.bossDrop.count}
            {dropMeta.icon}
          </span>
        ) : null}
      </div>
    );
  };

  const craftableArtifacts = Object.values(ARTIFACTS_DATABASE).filter((a) => Boolean(a.craftCost));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none">
      <div className="relative w-full max-w-3xl bg-neutral-950 border-2 border-amber-600/80 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-2xl flex flex-col gap-2 sm:gap-3 text-neutral-100 max-h-[96vh] sm:max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-neutral-800 pb-1.5 sm:pb-2.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl sm:text-2xl shrink-0">⚒️</span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black uppercase text-amber-400 leading-tight truncate">
                La Forja Extendida
              </h2>
              <p className="hidden md:block text-[11px] text-neutral-400">
                15 espadas (incl. legendarias y prismática), 7 hachas, 7 picos, 4 cañas, armaduras y reliquias.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar forja"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Resources Bar */}
        <div className="flex flex-col gap-1 bg-neutral-900 border border-neutral-800 rounded-xl px-2 py-1.5 text-[10px] sm:text-[11px] font-mono shrink-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-yellow-400">🪙 {stats.gold}</span>
            <span className="text-amber-300">🪵 {stats.wood}</span>
            <span className="text-slate-300">🪨 {stats.stone}</span>
            <span className="text-zinc-300">🔩 {stats.iron}</span>
            <span className="text-pink-400">💎 {totalGems}</span>
            <span className="text-cyan-300 font-bold">💠 {stats.diamonds || 0}</span>
            <span className="text-amber-200 font-bold">⭐ {stats.stars || 0}</span>
            <span className="text-purple-300">✨ {stats.magicEssence}</span>
            <span className="text-fuchsia-300">🌸 {stats.dreamEssence || 0}</span>
            <span className="text-sky-300">🐟 {stats.fish}</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-neutral-800/80 text-[10px] whitespace-nowrap">
            <span className="text-neutral-500 uppercase font-sans font-bold shrink-0">Jefes:</span>
            {Object.values(BOSS_DROP_META).map((meta) => (
              <span
                key={meta.key}
                className="px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-800 shrink-0"
                style={{ color: meta.color }}
                title={`${meta.name} (${meta.source})`}
              >
                {meta.icon} {meta.shortName}: {bossDrops[meta.key] || 0}
              </span>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-neutral-800 pb-1.5 shrink-0 whitespace-nowrap">
          <button
            onClick={() => setTab('swords')}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer shrink-0 ${
              tab === 'swords' ? 'bg-amber-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            ⚔️ Armas ({SWORDS_DATABASE.length})
          </button>
          <button
            onClick={() => setTab('tools')}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer shrink-0 ${
              tab === 'tools' ? 'bg-amber-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            ⛏️ Herramientas
          </button>
          <button
            onClick={() => setTab('gear')}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer shrink-0 ${
              tab === 'gear' ? 'bg-amber-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🛡️ Armaduras
          </button>
          <button
            data-tutorial-target="upgrade-tab-btn"
            onClick={() => setTab('upgrade')}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer shrink-0 ${
              tab === 'upgrade' ? 'bg-cyan-600 text-white' : 'bg-neutral-900 text-cyan-300 hover:text-white border border-cyan-800/60'
            }`}
          >
            ⬆️ Mejorar (+Nv)
          </button>
          <button
            onClick={() => setTab('alchemy')}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer shrink-0 ${
              tab === 'alchemy' ? 'bg-amber-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🧪 Alquimia
          </button>
        </div>

        {/* Tab 1: 15 Swords */}
        {tab === 'swords' && (
          <div className="overflow-y-auto space-y-2 pr-1 flex-1">
            {SWORDS_DATABASE.map((sword) => {
              const isEquipped = stats.equippedSwordId === sword.id;
              const isUnlocked = stats.unlockedWeapons?.includes(sword.id);
              const isQuestLocked = Boolean(sword.unlockAchievementId) && !stats.unlockedAchievements?.includes(sword.unlockAchievementId!);
              const canAfford = Boolean(sword.craftCost) && checkCost(sword.craftCost);

              return (
                <div
                  key={sword.id}
                  className={`flex items-center justify-between gap-2 p-3 rounded-2xl border ${
                    sword.isLegendary
                      ? 'bg-amber-950/35 border-amber-500/70'
                      : 'bg-neutral-900 border-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg border shrink-0"
                      style={{ borderColor: sword.bladeColor, backgroundColor: '#18181b' }}
                    >
                      {sword.isLegendary ? '🌟' : '🗡️'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-xs sm:text-sm text-white font-bold">{sword.name}</strong>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-amber-300 font-mono">
                          T{sword.tier}
                        </span>
                        {sword.isLegendary && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/60 font-bold">
                            Legendaria
                          </span>
                        )}
                        {isEquipped && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-600 font-bold">
                            Equipada
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">{sword.description}</p>
                      {sword.passiveDesc && (
                        <p className="text-[10px] text-fuchsia-300 font-semibold mt-0.5">✦ {sword.passiveDesc}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-neutral-300 mt-1 font-mono">
                        <span className="text-red-400">Daño: {sword.damage}</span>
                        <span className="text-amber-400">Crít: {Math.round(sword.critChance * 100)}%</span>
                        <span className="text-sky-400">Vel: {sword.attackSpeed}ms</span>
                        {sword.lifeSteal ? <span className="text-emerald-400">Robo vida: {Math.round(sword.lifeSteal * 100)}%</span> : null}
                        {sword.bonusBossDmg ? <span className="text-orange-400">Jefes: +{Math.round(sword.bonusBossDmg * 100)}%</span> : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {isQuestLocked && !isUnlocked ? (
                      <span className="text-[10px] px-2.5 py-1 rounded-xl bg-neutral-900 border border-amber-500/50 text-amber-300 font-bold text-center">
                        Completa 20/20<br />misiones
                      </span>
                    ) : sword.craftCost ? (
                      <>
                        {renderCost(sword.craftCost)}
                        <button
                          data-tutorial-target={canAfford ? 'craft-action-btn' : undefined}
                          disabled={!canAfford}
                          onClick={() => onCraftSword(sword)}
                          className={`px-3 py-1.5 rounded-xl font-black text-xs uppercase cursor-pointer ${
                            canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950'
                              : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                          }`}
                        >
                          {isUnlocked ? 'Equipar / Reforjar' : 'Forjar'}
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] text-emerald-400 font-bold">
                        {isUnlocked ? '✓ Desbloqueada' : 'Recompensa'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Tools (7 Axes / 7 Pickaxes / 4 Rods) */}
        {tab === 'tools' && (
          <div className="overflow-y-auto space-y-3 pr-1 flex-1">
            <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 flex justify-between items-center gap-3">
              <div>
                <strong className="text-sm text-white">🪓 Hacha ({stats.axeTierIndex + 1}/{AXE_TIERS.length})</strong>
                {nextAxe ? (
                  <>
                    <p className="text-xs text-amber-300 font-bold mt-0.5">{nextAxe.name} (Daño: {nextAxe.damage})</p>
                    <p className="text-[11px] text-neutral-400">{nextAxe.description}</p>
                  </>
                ) : (
                  <p className="text-xs text-emerald-400 mt-1">¡Hacha Astral al máximo!</p>
                )}
              </div>
              {nextAxe && (
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {renderCost({ wood: nextAxe.woodCost, ...nextAxe.extraCost })}
                  <button
                    disabled={!checkCost({ wood: nextAxe.woodCost, ...nextAxe.extraCost })}
                    onClick={() => onUpgradeAxe(nextAxe)}
                    className="px-3.5 py-1.5 rounded-xl font-bold text-xs uppercase bg-emerald-600 hover:bg-emerald-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                  >
                    Mejorar
                  </button>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 flex justify-between items-center gap-3">
              <div>
                <strong className="text-sm text-white">⛏️ Pico ({stats.pickaxeTierIndex + 1}/{PICKAXE_TIERS.length})</strong>
                {nextPickaxe ? (
                  <>
                    <p className="text-xs text-sky-300 font-bold mt-0.5">{nextPickaxe.name} (Poder: {nextPickaxe.miningPower})</p>
                    <p className="text-[11px] text-neutral-400">{nextPickaxe.description}</p>
                  </>
                ) : (
                  <p className="text-xs text-emerald-400 mt-1">¡Pico Celestial al máximo!</p>
                )}
              </div>
              {nextPickaxe && (
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {renderCost(nextPickaxe.cost)}
                  <button
                    disabled={!checkCost(nextPickaxe.cost)}
                    onClick={() => onUpgradePickaxe(nextPickaxe)}
                    className="px-3.5 py-1.5 rounded-xl font-bold text-xs uppercase bg-sky-600 hover:bg-sky-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                  >
                    Mejorar
                  </button>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 flex justify-between items-center gap-3">
              <div>
                <strong className="text-sm text-white">
                  🎣 Caña ({stats.hasFishingRod ? stats.fishingRodTierIndex + 1 : 0}/{FISHING_ROD_TIERS.length})
                </strong>
                {nextRod ? (
                  <>
                    <p className="text-xs text-cyan-300 font-bold mt-0.5">{nextRod.name} (+{nextRod.fishBonus} peces)</p>
                    <p className="text-[11px] text-neutral-400">{nextRod.description}</p>
                  </>
                ) : (
                  <p className="text-xs text-emerald-400 mt-1">¡Caña Astral al máximo!</p>
                )}
              </div>
              {nextRod && (
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {renderCost(nextRod.cost)}
                  <button
                    disabled={!checkCost(nextRod.cost)}
                    onClick={() => onUpgradeFishingRod(nextRod)}
                    className="px-3.5 py-1.5 rounded-xl font-bold text-xs uppercase bg-cyan-600 hover:bg-cyan-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                  >
                    {stats.hasFishingRod ? 'Mejorar' : 'Forjar'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Armors & Craftable Artifacts */}
        {tab === 'gear' && (
          <div className="overflow-y-auto space-y-2 pr-1 flex-1">
            <div className="text-[11px] font-bold uppercase text-amber-300 px-1">Armaduras ({ARMORS_DATABASE.length})</div>
            {ARMORS_DATABASE.map((armor) => {
              const owned = stats.unlockedArmors?.includes(armor.id);
              const equipped = stats.equippedArmorId === armor.id;
              const canAfford = checkCost(armor.craftCost);
              return (
                <div
                  key={armor.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-neutral-900 border border-neutral-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl">{armor.icon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="text-xs sm:text-sm text-white">{armor.name}</strong>
                        <span className="text-[10px] font-mono text-sky-300">-{Math.round(armor.defense * 100)}% daño · +{armor.bonusHp} HP</span>
                        {equipped && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-600 font-bold">
                            Equipada
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-400">{armor.description}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {!owned && renderCost(armor.craftCost)}
                    <button
                      disabled={!owned && !canAfford}
                      onClick={() => onCraftArmor(armor)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs uppercase cursor-pointer ${
                        equipped
                          ? 'bg-emerald-700 text-white'
                          : owned
                            ? 'bg-sky-600 hover:bg-sky-500 text-white'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950'
                              : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                      }`}
                    >
                      {equipped ? 'Puesta' : owned ? 'Equipar' : 'Forjar'}
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="text-[11px] font-bold uppercase text-fuchsia-300 px-1 pt-2">Reliquias Forjables</div>
            {craftableArtifacts.map((art) => {
              const canAfford = checkCost(art.craftCost);
              const equipped = stats.equippedArtifactId === art.id;
              return (
                <div
                  key={art.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-neutral-900 border border-purple-900/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl">{art.icon}</span>
                    <div>
                      <strong className="text-xs sm:text-sm text-white">{art.name}</strong>
                      <p className="text-[11px] text-neutral-400">{art.description}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {renderCost(art.craftCost)}
                    <button
                      disabled={!canAfford}
                      onClick={() => onCraftArtifact(art)}
                      className="px-3 py-1.5 rounded-xl font-bold text-xs uppercase bg-purple-600 hover:bg-purple-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                    >
                      {equipped ? 'Equipada' : 'Forjar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab: Upgrade Owned Weapons & Armors (+0 -> +10) */}
        {tab === 'upgrade' && (
          <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            <div className="text-[11px] text-neutral-400 px-1">
              Mejora tu equipo hasta <strong className="text-cyan-300">+{MAX_GEAR_UPGRADE_LEVEL}</strong> usando madera, piedra, oro, diamantes, estrellas y núcleos de jefes.
            </div>

            <div className="text-[11px] font-bold uppercase text-amber-300 px-1 pt-1">Armas Desbloqueadas</div>
            {SWORDS_DATABASE.filter((s) => stats.unlockedWeapons?.includes(s.id)).map((sword) => {
              const lv = stats.weaponUpgrades?.[sword.id] || 0;
              const isMax = lv >= MAX_GEAR_UPGRADE_LEVEL;
              const curBonus = calculateWeaponUpgradeBonus(lv);
              const nextBonus = calculateWeaponUpgradeBonus(lv + 1);
              const cost = getGearUpgradeCost(sword.tier, lv, 'weapon');
              const affordable = !isMax && checkCost(cost);
              const curDmg = Math.round(sword.damage * curBonus.damageMult);
              const nextDmg = Math.round(sword.damage * nextBonus.damageMult);
              const curCrit = Math.round((sword.critChance + curBonus.bonusCrit) * 100);
              const nextCrit = Math.round((sword.critChance + nextBonus.bonusCrit) * 100);

              return (
                <div
                  key={`up_w_${sword.id}`}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-neutral-900 border border-neutral-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg border shrink-0 bg-neutral-950"
                      style={{ borderColor: sword.bladeColor }}
                    >
                      {sword.isLegendary ? '🌟' : '🗡️'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-xs sm:text-sm text-white">
                          {sword.name}{' '}
                          {lv > 0 && <span className="text-cyan-300 font-mono">+{lv}</span>}
                        </strong>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-amber-300 font-mono">
                          {lv}/{MAX_GEAR_UPGRADE_LEVEL}
                        </span>
                        {stats.equippedSwordId === sword.id && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-600 font-bold">
                            Equipada
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-neutral-300 mt-1">
                        <span className="text-red-400">
                          Daño: {curDmg}
                          {!isMax && <span className="text-emerald-400"> → {nextDmg}</span>}
                        </span>
                        <span className="text-amber-300">
                          Crít: {curCrit}%
                          {!isMax && <span className="text-emerald-400"> → {nextCrit}%</span>}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {isMax ? (
                      <span className="text-[10px] px-2.5 py-1 rounded-xl bg-cyan-950 border border-cyan-500 text-cyan-300 font-black">
                        MÁX +{MAX_GEAR_UPGRADE_LEVEL}
                      </span>
                    ) : (
                      <>
                        {renderCost(cost)}
                        <button
                          data-tutorial-target={affordable ? 'craft-action-btn' : undefined}
                          disabled={!affordable}
                          onClick={() => onUpgradeGear('weapon', sword.id)}
                          className="px-3 py-1.5 rounded-xl font-black text-xs uppercase bg-cyan-600 hover:bg-cyan-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                        >
                          Mejorar +{lv + 1}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="text-[11px] font-bold uppercase text-sky-300 px-1 pt-2">Armaduras Desbloqueadas</div>
            {(stats.unlockedArmors || []).length === 0 ? (
              <div className="p-3 rounded-2xl bg-neutral-900/70 border border-neutral-800 text-xs text-neutral-400">
                Forja primero una armadura en la pestaña &quot;Armaduras y Reliquias&quot; para poder subirla de nivel.
              </div>
            ) : (
              ARMORS_DATABASE.filter((a) => stats.unlockedArmors?.includes(a.id)).map((armor, idx) => {
                const lv = stats.armorUpgrades?.[armor.id] || 0;
                const isMax = lv >= MAX_GEAR_UPGRADE_LEVEL;
                const curBonus = calculateArmorUpgradeBonus(lv);
                const nextBonus = calculateArmorUpgradeBonus(lv + 1);
                const cost = getGearUpgradeCost(Math.max(2, idx * 2 + 2), lv, 'armor');
                const affordable = !isMax && checkCost(cost);
                const curDef = Math.round((armor.defense + curBonus.bonusDefense) * 100);
                const nextDef = Math.round((armor.defense + nextBonus.bonusDefense) * 100);
                const curHp = Math.round(armor.bonusHp * curBonus.hpMult);
                const nextHp = Math.round(armor.bonusHp * nextBonus.hpMult);

                return (
                  <div
                    key={`up_a_${armor.id}`}
                    className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-neutral-900 border border-neutral-800"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{armor.icon}</span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className="text-xs sm:text-sm text-white">
                            {armor.name}{' '}
                            {lv > 0 && <span className="text-cyan-300 font-mono">+{lv}</span>}
                          </strong>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-sky-300 font-mono">
                            {lv}/{MAX_GEAR_UPGRADE_LEVEL}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-neutral-300 mt-1">
                          <span className="text-sky-300">
                            Def: -{curDef}%
                            {!isMax && <span className="text-emerald-400"> → -{nextDef}%</span>}
                          </span>
                          <span className="text-rose-300">
                            HP: +{curHp}
                            {!isMax && <span className="text-emerald-400"> → +{nextHp}</span>}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {isMax ? (
                        <span className="text-[10px] px-2.5 py-1 rounded-xl bg-cyan-950 border border-cyan-500 text-cyan-300 font-black">
                          MÁX +{MAX_GEAR_UPGRADE_LEVEL}
                        </span>
                      ) : (
                        <>
                          {renderCost(cost)}
                          <button
                            disabled={!affordable}
                            onClick={() => onUpgradeGear('armor', armor.id)}
                            className="px-3 py-1.5 rounded-xl font-black text-xs uppercase bg-sky-600 hover:bg-sky-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                          >
                            Mejorar +{lv + 1}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 4: Alchemy */}
        {tab === 'alchemy' && (
          <div className="overflow-y-auto space-y-3 pr-1 flex-1">
            <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 flex justify-between items-center">
              <div>
                <strong className="text-sm text-red-400">🧪❤️ Poción de Vida</strong>
                <p className="text-xs text-neutral-300 mt-0.5">Restaura +45 HP instantáneamente.</p>
                <span className="text-[10px] text-neutral-400 font-mono">Receta: 5 Piedras + 1 Esencia Mágica (o 2 Peces)</span>
              </div>
              <button
                disabled={!(stats.stone >= 5 && stats.magicEssence >= 1) && !(stats.fish >= 2)}
                onClick={() => onCraftPotion('hp')}
                className="px-4 py-2 rounded-xl font-bold text-xs uppercase bg-red-600 hover:bg-red-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
              >
                Preparar
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 flex justify-between items-center">
              <div>
                <strong className="text-sm text-sky-400">🧪💙 Poción de Maná</strong>
                <p className="text-xs text-neutral-300 mt-0.5">Restaura +35 MP para conjurar hechizos.</p>
                <span className="text-[10px] text-neutral-400 font-mono">Receta: 10 Madera + 2 Esencia Mágica</span>
              </div>
              <button
                disabled={stats.wood < 10 || stats.magicEssence < 2}
                onClick={() => onCraftPotion('mp')}
                className="px-4 py-2 rounded-xl font-bold text-xs uppercase bg-sky-600 hover:bg-sky-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
              >
                Preparar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

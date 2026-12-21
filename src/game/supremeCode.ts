import { ARMOR_PIECES_DATABASE, POTIONS_DATABASE } from './equipmentData';
import { MAX_DURABILITY, SKILL_TREE_DEFS } from './progression';
import { ARMORS_DATABASE, AXE_TIERS, FISHING_ROD_TIERS, PICKAXE_TIERS, SWORDS_DATABASE, getXpThreshold } from './rules';
import { InventorySlot, PlayerStats } from './types';

export const SUPREME_TEST_CODES = ['ZANDUR-SUPREMO', '4ELEMENTS-MAX'];

export function isSupremeTestCode(raw: string): boolean {
  const normalized = (raw || '').trim().toUpperCase();
  return SUPREME_TEST_CODES.includes(normalized);
}

export function applySupremeTestCode(
  stats: PlayerStats,
  inventory: (InventorySlot | null)[]
): { ok: boolean; nextStats: PlayerStats; nextInventory: (InventorySlot | null)[]; message: string } {
  const allWeaponIds = SWORDS_DATABASE.map((s) => s.id);
  const bestSword = SWORDS_DATABASE[SWORDS_DATABASE.length - 1];
  const allArmorIds = ARMORS_DATABASE.map((a) => a.id);
  const allPieceIds = ARMOR_PIECES_DATABASE.map((p) => p.id);

  const weaponDurability: Record<string, number> = {};
  for (const id of allWeaponIds) weaponDurability[id] = MAX_DURABILITY;
  const armorDurability: Record<string, number> = {};
  for (const id of allArmorIds) armorDurability[id] = MAX_DURABILITY;
  const armorPieceDurability: Record<string, number> = {};
  for (const id of allPieceIds) armorPieceDurability[id] = MAX_DURABILITY;

  const unlockedSkills: Record<string, number> = {};
  for (const sk of SKILL_TREE_DEFS) unlockedSkills[sk.id] = sk.maxLevel;

  const weaponUpgrades: Record<string, number> = { ...(stats.weaponUpgrades || {}) };
  for (const id of allWeaponIds) weaponUpgrades[id] = Math.max(weaponUpgrades[id] || 0, 10);

  const nextStats: PlayerStats = {
    ...stats,
    level: Math.max(stats.level, 100),
    xp: 0,
    nextXp: getXpThreshold(Math.max(stats.level, 100)),
    maxHp: Math.max(stats.maxHp, 2600),
    hp: Math.max(stats.maxHp, 2600),
    maxMp: Math.max(stats.maxMp, 1200),
    mp: Math.max(stats.maxMp, 1200),
    statPoints: Math.max(stats.statPoints, 50),
    fuerza: Math.max(stats.fuerza, 45),
    vida: Math.max(stats.vida, 45),
    agilidad: Math.max(stats.agilidad, 40),
    wood: 99999,
    stone: 99999,
    iron: 99999,
    ironOre: 99999,
    coal: 99999,
    goldOre: 99999,
    gold: 99999,
    planks: 99999,
    scrap: 99999,
    fish: 9999,
    diamonds: 9999,
    stars: 9999,
    magicEssence: 9999,
    dreamEssence: 9999,
    astralShards: 9999,
    energy: stats.maxEnergy || 500,
    gems: { ruby: 9999, sapphire: 9999, emerald: 9999 },
    bossDrops: {
      magmaCore: 99,
      emberScale: 99,
      frostHeart: 99,
      soulShard: 99,
      voidCrystal: 99,
    },
    unlockedWeapons: allWeaponIds,
    equippedSwordId: bestSword.id,
    unlockedArmors: allArmorIds,
    equippedArmorId: ARMORS_DATABASE[ARMORS_DATABASE.length - 1]?.id || null,
    unlockedArmorPieces: allPieceIds,
    equippedArmorSet: {
      helmet: 'armor_celestial_helmet',
      chest: 'armor_celestial_chest',
      gloves: 'armor_celestial_gloves',
      legs: 'armor_celestial_legs',
      boots: 'armor_celestial_boots',
    },
    axeTierIndex: AXE_TIERS.length - 1,
    pickaxeTierIndex: PICKAXE_TIERS.length - 1,
    fishingRodTierIndex: FISHING_ROD_TIERS.length - 1,
    hasFishingRod: true,
    weaponDurability,
    armorDurability,
    armorPieceDurability,
    toolDurability: { axe: MAX_DURABILITY, pickaxe: MAX_DURABILITY, fishing_rod: MAX_DURABILITY },
    weaponUpgrades,
    unlockedSkills,
    supremeCodeUnlocked: true,
  };

  // Add top-tier potions to inventory (10x each of 6 supreme/legendary/epic potions)
  const nextInventory = [...inventory];
  const bonusPotions = POTIONS_DATABASE.filter(
    (p) => p.rarity === 'supremo' || p.rarity === 'legendario'
  );
  for (const pot of bonusPotions) {
    const existingIdx = nextInventory.findIndex((s) => s?.itemId === pot.id);
    if (existingIdx >= 0 && nextInventory[existingIdx]) {
      nextInventory[existingIdx] = {
        ...nextInventory[existingIdx]!,
        count: Math.max(nextInventory[existingIdx]!.count, 10),
      };
      continue;
    }
    const emptyIdx = nextInventory.findIndex((s) => s === null);
    if (emptyIdx === -1) break;
    nextInventory[emptyIdx] = {
      id: `slot_${pot.id}_${Date.now()}`,
      itemId: pot.id,
      name: pot.name,
      type: 'potion',
      icon: '🧪',
      count: 10,
      maxStack: 20,
      description: pot.description,
      healHp: pot.healHp,
      restoreMp: pot.restoreMp,
      restoreEnergy: pot.restoreEnergy,
      shieldGain: pot.shieldGain,
      atkBuffSec: pot.atkBuffSec,
      speedBuffSec: pot.speedBuffSec,
      cleanse: pot.cleanse,
      rarity: pot.rarity,
      flaskShape: pot.flaskShape,
      liquidColor: pot.liquidColor,
    };
  }

  return {
    ok: true,
    nextStats,
    nextInventory,
    message: '👑 Código Supremo activado: Nivel 100, armaduras Celestiales, todas las armas, habilidades Nv.5 y recursos al máximo.',
  };
}

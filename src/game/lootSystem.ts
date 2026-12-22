import {
  BossDropKey,
  DifficultyMode,
  DungeonId,
  InventorySlot,
} from './types';
import {
  ARMOR_PIECES_DATABASE,
  ArmorPieceItem,
  POTIONS_DATABASE,
  PotionRecipe,
} from './equipmentData';
import { ARTIFACTS_DATABASE, SWORDS_DATABASE } from './rules';
import {
  RESOURCE_CATALOG,
  StackableResourceKey,
  createResourceInventorySlot,
} from './resourceInventory';
import { ItemRarity, getSwordRarity } from './progression';

export const OPEN_CHEST_DURATION_SEC = 4.0;
export const MAX_HARVEST_YIELD = 3;

export interface LootDropRoll {
  key: StackableResourceKey;
  amount: number;
  probability: number;
}

export interface MonsterLootResult {
  goldDrop: number;
  resourceBundle: Partial<Record<StackableResourceKey, number>>;
  extraItems: InventorySlot[];
  rarityTag?: ItemRarity;
}

/**
 * Caps any gathering drop (wood from trees, stone/ores from rocks) to at most MAX_HARVEST_YIELD (3).
 */
export function clampHarvestYield(amount: number, min = 1): number {
  const safeMin = Math.max(0, Math.min(MAX_HARVEST_YIELD, Math.floor(min)));
  return Math.max(safeMin, Math.min(MAX_HARVEST_YIELD, Math.round(amount)));
}

/**
 * Weighted crafting material drop table for defeated monsters & bosses.
 * Quantities are intentionally restrained (1-3 for standard enemies, richer variety for bosses/Anárquico).
 */
export function rollMonsterMaterialDrops(
  enemyType: string,
  isBoss: boolean,
  isMiniBoss: boolean,
  difficulty: DifficultyMode,
  rng: () => number = Math.random
): MonsterLootResult {
  const isAnarchic = difficulty === 'extreme';
  const probBoost = isAnarchic ? 1.38 : 1.0;
  const bundle: Partial<Record<StackableResourceKey, number>> = {};
  const extraItems: InventorySlot[] = [];

  const addRes = (key: StackableResourceKey, amount: number) => {
    const qty = Math.max(1, Math.floor(amount));
    bundle[key] = (bundle[key] || 0) + qty;
  };

  const t = enemyType.toLowerCase();

  // Base thematic drops with explicit probabilities (reduced quantities!)
  const table: LootDropRoll[] = [];
  if (t.includes('wolf') || t.includes('spider') || t.includes('stag') || t.includes('fox') || t.includes('owl') || t.includes('chimera')) {
    table.push(
      { key: 'leather', amount: isBoss ? 3 : 1, probability: isBoss ? 0.95 : 0.45 },
      { key: 'fiber', amount: isBoss ? 3 : 1, probability: isBoss ? 0.85 : 0.35 }
    );
  } else if (t.includes('skeleton') || t.includes('lich') || t.includes('wraith')) {
    table.push(
      { key: 'scrap', amount: isBoss ? 3 : 1, probability: isBoss ? 0.9 : 0.42 },
      { key: 'coal', amount: isBoss ? 3 : 1, probability: isBoss ? 0.75 : 0.28 },
      { key: 'magicEssence', amount: isBoss ? 3 : 1, probability: isBoss ? 0.8 : 0.16 }
    );
  } else if (t.includes('golem') || t.includes('warden') || t.includes('treant')) {
    table.push(
      { key: 'stone', amount: isBoss ? 3 : 1, probability: isBoss ? 0.9 : 0.5 },
      { key: 'ironOre', amount: isBoss ? 3 : 1, probability: isBoss ? 0.82 : 0.3 },
      { key: 'scrap', amount: isBoss ? 2 : 1, probability: isBoss ? 0.7 : 0.25 }
    );
  } else if (t.includes('witch') || t.includes('shaman') || t.includes('empress') || t.includes('dream')) {
    table.push(
      { key: 'magicEssence', amount: isBoss ? 3 : 1, probability: isBoss ? 0.9 : 0.36 },
      { key: 'fiber', amount: isBoss ? 2 : 1, probability: isBoss ? 0.75 : 0.34 },
      { key: 'dreamEssence', amount: isBoss ? 2 : 1, probability: isBoss ? 0.65 : 0.12 }
    );
  } else {
    // Bandits, goblins, zombies, knights, slimes
    table.push(
      { key: 'fiber', amount: isBoss ? 3 : 1, probability: isBoss ? 0.85 : 0.35 },
      { key: 'scrap', amount: isBoss ? 2 : 1, probability: isBoss ? 0.8 : 0.32 },
      { key: 'leather', amount: isBoss ? 2 : 1, probability: isBoss ? 0.7 : 0.22 }
    );
  }

  // Secondary bonus material & dye chances across all enemies
  table.push(
    { key: 'planks', amount: 1, probability: isBoss ? 0.55 : isMiniBoss ? 0.25 : 0.08 },
    { key: 'coal', amount: isBoss ? 2 : 1, probability: isBoss ? 0.65 : 0.14 },
    { key: 'iron', amount: 1, probability: isBoss ? 0.6 : isMiniBoss ? 0.28 : 0.07 },
    { key: 'goldOre', amount: 1, probability: isBoss ? 0.5 : isMiniBoss ? 0.22 : 0.05 },
    { key: 'dyeRed', amount: 1, probability: isBoss ? 0.22 : 0.025 },
    { key: 'dyeGreen', amount: 1, probability: isBoss ? 0.2 : 0.025 },
    { key: 'dyeBlue', amount: 1, probability: isBoss ? 0.2 : 0.025 },
    { key: 'dyePurple', amount: 1, probability: isBoss ? 0.16 : 0.015 },
    { key: 'dyeGold', amount: 1, probability: isBoss ? 0.15 : 0.012 }
  );

  for (const row of table) {
    if (rng() < Math.min(0.98, row.probability * probBoost)) {
      addRes(row.key, row.amount);
    }
  }

  // Gems / Diamonds / Stars rare rolls
  if (isBoss) {
    addRes('diamonds', isAnarchic ? 2 : 1);
    addRes('stars', isAnarchic ? 2 : 1);
  } else if (isMiniBoss) {
    if (rng() < 0.45 * probBoost) addRes('ruby', 1);
    if (rng() < 0.35 * probBoost) addRes('diamonds', 1);
    if (rng() < 0.35 * probBoost) addRes('stars', 1);
  } else {
    if (rng() < 0.06 * probBoost) addRes('emerald', 1);
    if (rng() < 0.05 * probBoost) addRes('sapphire', 1);
    if (rng() < 0.04 * probBoost) addRes('ruby', 1);
    if (rng() < 0.03 * probBoost) addRes('stars', 1);
  }

  // Chance for a potion slot drop
  const potionChance = isBoss ? 0.85 : isMiniBoss ? 0.35 : 0.12;
  if (rng() < Math.min(0.95, potionChance * probBoost)) {
    const potPool = POTIONS_DATABASE.filter((p) =>
      isBoss
        ? p.rarity === 'epico' || p.rarity === 'legendario' || (isAnarchic && p.rarity === 'supremo')
        : isMiniBoss
          ? p.rarity === 'raro' || p.rarity === 'epico'
          : p.rarity === 'comun' || p.rarity === 'raro'
    );
    const chosen = potPool[Math.floor(rng() * potPool.length)] || POTIONS_DATABASE[0];
    extraItems.push(createPotionSlot(chosen, 1));
  }

  let rarityTag: ItemRarity | undefined;
  if (isAnarchic) {
    rarityTag = isBoss ? 'supremo' : isMiniBoss ? 'legendario' : 'epico';
  }

  const goldDrop = isBoss
    ? (isAnarchic ? 180 : 95)
    : isMiniBoss
      ? (isAnarchic ? 52 : 26)
      : (isAnarchic ? 16 : 8);

  return {
    goldDrop,
    resourceBundle: bundle,
    extraItems,
    rarityTag,
  };
}

export function createPotionSlot(pot: PotionRecipe, count = 1): InventorySlot {
  return {
    id: `pot_${pot.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    itemId: pot.id,
    name: pot.name,
    type: 'potion',
    icon: '🧪',
    count,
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

export function createArmorInventorySlot(piece: ArmorPieceItem): InventorySlot {
  const slotIcon =
    piece.slot === 'helmet'
      ? '🪖'
      : piece.slot === 'chest'
        ? '🛡️'
        : piece.slot === 'gloves'
          ? '🧤'
          : piece.slot === 'legs'
            ? '👖'
            : '👢';
  return {
    id: `arm_${piece.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    itemId: piece.id,
    name: piece.name,
    type: 'armor',
    icon: slotIcon,
    count: 1,
    maxStack: 1,
    description: piece.description,
    rarity: piece.rarity,
    armorData: {
      id: piece.id,
      name: piece.name,
      tier:
        piece.rarity === 'supremo'
          ? 5
          : piece.rarity === 'legendario'
            ? 4
            : piece.rarity === 'epico'
              ? 3
              : piece.rarity === 'raro'
                ? 2
                : 1,
      defense: piece.defense,
      bonusHp: piece.bonusHp,
      color: piece.primaryColor,
      icon: slotIcon,
      description: piece.description,
      craftCost: piece.craftCost,
    },
  };
}

export type WorldChestTier = 'common' | 'rare' | 'vault' | 'boss';

export const CHEST_LOOT_CAPACITY = 20;

export function inferChestTier(lootTable: {
  gold?: number;
  diamonds?: number;
  stars?: number;
  swordId?: string;
  artifactId?: string;
}): WorldChestTier {
  if (lootTable.swordId || lootTable.artifactId || (lootTable.diamonds ?? 0) >= 2 || (lootTable.stars ?? 0) >= 2) {
    return 'vault';
  }
  if ((lootTable.gold ?? 0) >= 140 || (lootTable.diamonds ?? 0) >= 1) {
    return 'rare';
  }
  return 'common';
}

interface WeightedChestEntry {
  weight: number;
  minQty: number;
  maxQty: number;
  key: StackableResourceKey;
}

const CHEST_MATERIAL_TABLES: Record<WorldChestTier, WeightedChestEntry[]> = {
  common: [
    { key: 'wood', weight: 22, minQty: 2, maxQty: 6 },
    { key: 'stone', weight: 20, minQty: 2, maxQty: 6 },
    { key: 'fiber', weight: 18, minQty: 2, maxQty: 5 },
    { key: 'leather', weight: 14, minQty: 1, maxQty: 3 },
    { key: 'scrap', weight: 16, minQty: 2, maxQty: 4 },
    { key: 'coal', weight: 16, minQty: 2, maxQty: 5 },
    { key: 'ironOre', weight: 12, minQty: 1, maxQty: 3 },
    { key: 'planks', weight: 10, minQty: 1, maxQty: 3 },
    { key: 'dyeRed', weight: 4, minQty: 1, maxQty: 1 },
    { key: 'dyeGreen', weight: 4, minQty: 1, maxQty: 1 },
    { key: 'dyeBlue', weight: 4, minQty: 1, maxQty: 1 },
    { key: 'fish', weight: 10, minQty: 1, maxQty: 3 },
  ],
  rare: [
    { key: 'iron', weight: 18, minQty: 1, maxQty: 4 },
    { key: 'planks', weight: 16, minQty: 2, maxQty: 5 },
    { key: 'leather', weight: 16, minQty: 2, maxQty: 4 },
    { key: 'scrap', weight: 15, minQty: 2, maxQty: 6 },
    { key: 'coal', weight: 14, minQty: 2, maxQty: 6 },
    { key: 'goldOre', weight: 14, minQty: 1, maxQty: 3 },
    { key: 'magicEssence', weight: 12, minQty: 1, maxQty: 3 },
    { key: 'ruby', weight: 7, minQty: 1, maxQty: 2 },
    { key: 'sapphire', weight: 7, minQty: 1, maxQty: 2 },
    { key: 'emerald', weight: 7, minQty: 1, maxQty: 2 },
    { key: 'dyeGold', weight: 5, minQty: 1, maxQty: 1 },
    { key: 'dyePurple', weight: 5, minQty: 1, maxQty: 1 },
    { key: 'diamonds', weight: 4, minQty: 1, maxQty: 1 },
    { key: 'stars', weight: 3, minQty: 1, maxQty: 1 },
  ],
  vault: [
    { key: 'iron', weight: 16, minQty: 3, maxQty: 6 },
    { key: 'goldOre', weight: 15, minQty: 2, maxQty: 5 },
    { key: 'planks', weight: 14, minQty: 3, maxQty: 6 },
    { key: 'leather', weight: 14, minQty: 2, maxQty: 5 },
    { key: 'magicEssence', weight: 14, minQty: 2, maxQty: 4 },
    { key: 'dreamEssence', weight: 10, minQty: 1, maxQty: 3 },
    { key: 'ruby', weight: 9, minQty: 1, maxQty: 2 },
    { key: 'sapphire', weight: 9, minQty: 1, maxQty: 2 },
    { key: 'emerald', weight: 9, minQty: 1, maxQty: 2 },
    { key: 'diamonds', weight: 8, minQty: 1, maxQty: 2 },
    { key: 'stars', weight: 7, minQty: 1, maxQty: 2 },
    { key: 'dyeGold', weight: 6, minQty: 1, maxQty: 2 },
    { key: 'dyePurple', weight: 6, minQty: 1, maxQty: 2 },
  ],
  boss: [
    { key: 'diamonds', weight: 14, minQty: 1, maxQty: 3 },
    { key: 'stars', weight: 14, minQty: 1, maxQty: 3 },
    { key: 'dreamEssence', weight: 12, minQty: 2, maxQty: 4 },
    { key: 'magicEssence', weight: 12, minQty: 2, maxQty: 5 },
    { key: 'iron', weight: 10, minQty: 3, maxQty: 7 },
    { key: 'magmaCore', weight: 5, minQty: 1, maxQty: 1 },
    { key: 'emberScale', weight: 5, minQty: 1, maxQty: 1 },
    { key: 'frostHeart', weight: 5, minQty: 1, maxQty: 1 },
    { key: 'soulShard', weight: 4, minQty: 1, maxQty: 1 },
    { key: 'voidCrystal', weight: 4, minQty: 1, maxQty: 1 },
  ],
};

function pickWeighted<T extends { weight: number }>(items: T[], rng: () => number): T {
  const total = items.reduce((s, it) => s + it.weight, 0);
  let r = rng() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

/**
 * Generates rich, probability-weighted chest contents as InventorySlot[] for the dual-panel loot modal.
 */
export function rollWorldChestLoot(
  lootTable: {
    gold?: number;
    wood?: number;
    stone?: number;
    coal?: number;
    ironOre?: number;
    iron?: number;
    goldOre?: number;
    diamonds?: number;
    stars?: number;
    magicEssence?: number;
    gems?: number;
    dreamEssence?: number;
    swordId?: string;
    artifactId?: string;
  },
  dungeonId: DungeonId,
  difficulty: DifficultyMode,
  rng: () => number = Math.random
): { slots: (InventorySlot | null)[]; gold: number; tier: WorldChestTier } {
  const tier = inferChestTier(lootTable);
  const isAnarchic = difficulty === 'extreme';
  const slots: (InventorySlot | null)[] = Array(CHEST_LOOT_CAPACITY).fill(null);
  let idx = 0;

  const pushSlot = (slot: InventorySlot) => {
    if (idx >= CHEST_LOOT_CAPACITY) return;
    // Try stacking identical materials first
    if (slot.type === 'material' && slot.maxStack > 1) {
      for (let i = 0; i < idx; i++) {
        const ex = slots[i];
        if (ex && ex.type === 'material' && ex.itemId === slot.itemId && ex.count < ex.maxStack) {
          const take = Math.min(ex.maxStack - ex.count, slot.count);
          ex.count += take;
          slot.count -= take;
          if (slot.count <= 0) return;
        }
      }
    }
    slots[idx++] = slot;
  };

  // 1. Seed guaranteed curated items from chest blueprint (sword / artifact)
  if (lootTable.swordId) {
    const sw = SWORDS_DATABASE.find((s) => s.id === lootTable.swordId);
    if (sw) {
      pushSlot({
        id: `cl_sw_${Date.now()}_${idx}`,
        itemId: sw.id,
        name: sw.name,
        type: 'sword',
        icon: '🗡️',
        count: 1,
        maxStack: 1,
        description: sw.description,
        rarity: getSwordRarity(sw),
        swordData: sw,
      });
    }
  }
  if (lootTable.artifactId) {
    const art = ARTIFACTS_DATABASE[lootTable.artifactId as keyof typeof ARTIFACTS_DATABASE];
    if (art) {
      pushSlot({
        id: `cl_art_${Date.now()}_${idx}`,
        itemId: art.id,
        name: art.name,
        type: 'artifact',
        icon: art.icon,
        count: 1,
        maxStack: 1,
        description: art.description,
        rarity: 'epico',
        artifactData: art,
      });
    }
  }

  // 2. Include scaled baseline materials from the chest blueprint (capped reasonably)
  const basePairs: Array<[StackableResourceKey, number | undefined]> = [
    ['wood', lootTable.wood ? Math.min(8, Math.max(2, Math.round(lootTable.wood * 0.4))) : undefined],
    ['stone', lootTable.stone ? Math.min(8, Math.max(2, Math.round(lootTable.stone * 0.4))) : undefined],
    ['coal', lootTable.coal],
    ['ironOre', lootTable.ironOre],
    ['iron', lootTable.iron],
    ['goldOre', lootTable.goldOre],
    ['magicEssence', lootTable.magicEssence],
    ['dreamEssence', lootTable.dreamEssence],
    ['diamonds', lootTable.diamonds],
    ['stars', lootTable.stars],
  ];
  for (const [k, qty] of basePairs) {
    if (qty && qty > 0) {
      pushSlot(createResourceInventorySlot(k, Math.min(RESOURCE_CATALOG[k].maxStack, qty)));
    }
  }

  // 3. Weighted random material rolls (4 to 7 distinct rolls depending on tier & difficulty)
  const rollTable = CHEST_MATERIAL_TABLES[tier];
  const rollCount = (tier === 'vault' || tier === 'boss' ? 5 : tier === 'rare' ? 4 : 3) + (isAnarchic ? 2 : 0);
  for (let r = 0; r < rollCount; r++) {
    const picked = pickWeighted(rollTable, rng);
    const qty = picked.minQty + Math.floor(rng() * (picked.maxQty - picked.minQty + 1));
    pushSlot(createResourceInventorySlot(picked.key, qty));
  }

  // 4. Weighted potion drop (1–2 flasks)
  const potRoll = rng();
  if (potRoll < (tier === 'common' ? 0.72 : 0.92)) {
    const desiredRarity: ItemRarity[] =
      tier === 'vault' || tier === 'boss' || isAnarchic
        ? ['raro', 'epico', 'legendario', 'supremo']
        : tier === 'rare'
          ? ['comun', 'raro', 'epico']
          : ['comun', 'raro'];
    const pool = POTIONS_DATABASE.filter((p) => desiredRarity.includes(p.rarity));
    const chosen = pool[Math.floor(rng() * pool.length)] || POTIONS_DATABASE[0];
    pushSlot(createPotionSlot(chosen, tier === 'vault' && rng() < 0.45 ? 2 : 1));
  }

  // 5. Weighted bonus Armor Piece drop
  const armorChance =
    (tier === 'vault' ? 0.55 : tier === 'boss' ? 0.75 : tier === 'rare' ? 0.3 : 0.14) *
    (isAnarchic ? 1.35 : 1);
  if (rng() < Math.min(0.95, armorChance)) {
    const allowed: ItemRarity[] =
      isAnarchic && (tier === 'vault' || tier === 'boss')
        ? ['epico', 'legendario', 'supremo']
        : tier === 'vault' || tier === 'boss'
          ? ['raro', 'epico', 'legendario']
          : tier === 'rare'
            ? ['comun', 'raro', 'epico']
            : ['comun', 'raro'];
    const pool = ARMOR_PIECES_DATABASE.filter((p) => allowed.includes(p.rarity));
    if (pool.length > 0) {
      pushSlot(createArmorInventorySlot(pool[Math.floor(rng() * pool.length)]));
    }
  }

  // 6. Weighted bonus Weapon or Amulet/Artifact drop
  const gearChance =
    (tier === 'vault' ? 0.35 : tier === 'boss' ? 0.6 : tier === 'rare' ? 0.18 : 0.08) *
    (isAnarchic ? 1.4 : 1);
  if (rng() < Math.min(0.9, gearChance)) {
    if (rng() < 0.65) {
      const swordPool = SWORDS_DATABASE.filter((s) =>
        isAnarchic
          ? s.tier >= 5
          : tier === 'vault' || tier === 'boss'
            ? s.tier >= 4 && s.tier <= 11
            : tier === 'rare'
              ? s.tier >= 2 && s.tier <= 7
              : s.tier >= 1 && s.tier <= 4
      );
      if (swordPool.length > 0) {
        const sw = swordPool[Math.floor(rng() * swordPool.length)];
        pushSlot({
          id: `cl_rnd_sw_${Date.now()}_${idx}`,
          itemId: sw.id,
          name: sw.name,
          type: 'sword',
          icon: '🗡️',
          count: 1,
          maxStack: 1,
          description: sw.description,
          rarity: getSwordRarity(sw),
          swordData: sw,
        });
      }
    } else {
      const arts = Object.values(ARTIFACTS_DATABASE);
      const art = arts[Math.floor(rng() * arts.length)];
      if (art) {
        pushSlot({
          id: `cl_rnd_art_${Date.now()}_${idx}`,
          itemId: art.id,
          name: art.name,
          type: 'artifact',
          icon: art.icon,
          count: 1,
          maxStack: 1,
          description: art.description,
          rarity: 'epico',
          artifactData: art,
        });
      }
    }
  }

  // 7. Realm-specific boss relic chance inside elemental dungeons
  if (
    (dungeonId === 'lava' || dungeonId === 'fire' || dungeonId === 'ice' || dungeonId === 'infernal' || dungeonId === 'imagination') &&
    rng() < (tier === 'vault' ? 0.38 : 0.16)
  ) {
    const relicKey: BossDropKey =
      dungeonId === 'lava'
        ? 'magmaCore'
        : dungeonId === 'fire'
          ? 'emberScale'
          : dungeonId === 'ice'
            ? 'frostHeart'
            : dungeonId === 'imagination'
              ? 'voidCrystal'
              : 'soulShard';
    pushSlot(createResourceInventorySlot(relicKey, 1));
  }

  const goldBase = lootTable.gold ?? (tier === 'vault' ? 140 : tier === 'rare' ? 75 : 35);
  const gold = Math.round(goldBase * (isAnarchic ? 1.8 : 0.75));
  return { slots, gold, tier };
}

import {
  BaseStructureKind,
  BossDropKey,
  CraftingStationMode,
  DifficultyMode,
  InventorySlot,
  PlayerStats,
} from './types';
import { ItemRarity } from './progression';

export type StackableResourceKey =
  | 'wood'
  | 'stone'
  | 'coal'
  | 'ironOre'
  | 'goldOre'
  | 'iron'
  | 'planks'
  | 'scrap'
  | 'leather'
  | 'fiber'
  | 'dyeRed'
  | 'dyeGreen'
  | 'dyeBlue'
  | 'dyeGold'
  | 'dyePurple'
  | 'magicEssence'
  | 'dreamEssence'
  | 'ruby'
  | 'sapphire'
  | 'emerald'
  | 'diamonds'
  | 'stars'
  | 'fish'
  | BossDropKey;

export interface ResourceItemMeta {
  key: StackableResourceKey;
  itemId: string;
  name: string;
  icon: string;
  maxStack: number;
  rarity: ItemRarity;
  description: string;
}

export const RESOURCE_CATALOG: Record<StackableResourceKey, ResourceItemMeta> = {
  wood: {
    key: 'wood',
    itemId: 'mat_wood',
    name: 'Madera de Roble',
    icon: '🪵',
    maxStack: 20,
    rarity: 'comun',
    description: 'Troncos talados en los bosques de Zan Dur. Materia prima para refinar tablones, estructuras y fogatas.',
  },
  stone: {
    key: 'stone',
    itemId: 'mat_stone',
    name: 'Piedra Bruta',
    icon: '🪨',
    maxStack: 20,
    rarity: 'comun',
    description: 'Bloques de roca extraídos con pico. Esencial para muros de piedra, hornos y mejoras de base.',
  },
  coal: {
    key: 'coal',
    itemId: 'mat_coal',
    name: 'Carbón Mineral',
    icon: '🖤',
    maxStack: 50,
    rarity: 'comun',
    description: 'Combustible de alta combustión para alimentar el Horno de Fundición Imperial.',
  },
  ironOre: {
    key: 'ironOre',
    itemId: 'mat_iron_ore',
    name: 'Mena de Hierro',
    icon: '⛏️',
    maxStack: 20,
    rarity: 'comun',
    description: 'Mineral ferroso sin refinar. Fúndelo en el Horno de Base para obtener Lingotes de Hierro.',
  },
  goldOre: {
    key: 'goldOre',
    itemId: 'mat_gold_ore',
    name: 'Mena de Oro',
    icon: '🪙',
    maxStack: 20,
    rarity: 'raro',
    description: 'Mineral áureo de vetas profundas. Se funde en el Horno Imperial para acuñar oro.',
  },
  iron: {
    key: 'iron',
    itemId: 'mat_iron_ingot',
    name: 'Lingote de Hierro',
    icon: '🔩',
    maxStack: 20,
    rarity: 'raro',
    description: 'Metal refinado en horno. Base indispensable para armas, armaduras y refuerzos de taller.',
  },
  planks: {
    key: 'planks',
    itemId: 'mat_planks',
    name: 'Tablones Refinados',
    icon: '📐',
    maxStack: 20,
    rarity: 'raro',
    description: 'Madera cepillada en la Mesa de Carpintería. Material clave para defensas, mobiliario y estaciones.',
  },
  scrap: {
    key: 'scrap',
    itemId: 'mat_scrap',
    name: 'Chatarra Imperial',
    icon: '⚙️',
    maxStack: 50,
    rarity: 'comun',
    description: 'Piezas recuperadas en el Reciclador. Se reutilizan para reparar o forjar equipo.',
  },
  leather: {
    key: 'leather',
    itemId: 'mat_leather',
    name: 'Cuero Curtido',
    icon: '🧶',
    maxStack: 20,
    rarity: 'raro',
    description: 'Piel resistente de bestias y refuerzos. Se procesa en la Mesa de Compostura para armaduras y mochilas.',
  },
  fiber: {
    key: 'fiber',
    itemId: 'mat_fiber',
    name: 'Fibra y Tela',
    icon: '🧵',
    maxStack: 50,
    rarity: 'comun',
    description: 'Hebra vegetal tejida para vendajes, túnicas, capas y mochilas de expedición.',
  },
  dyeRed: {
    key: 'dyeRed',
    itemId: 'mat_dye_red',
    name: 'Tinte Carmesí',
    icon: '🧪',
    maxStack: 20,
    rarity: 'raro',
    description: 'Pigmento imperial escarlata para teñir cofres y estantes de tu base.',
  },
  dyeGreen: {
    key: 'dyeGreen',
    itemId: 'mat_dye_green',
    name: 'Tinte Esmeralda',
    icon: '🧪',
    maxStack: 20,
    rarity: 'raro',
    description: 'Extracto botánico de Zan Dur para teñir cofres y estantes.',
  },
  dyeBlue: {
    key: 'dyeBlue',
    itemId: 'mat_dye_blue',
    name: 'Tinte Zafiro',
    icon: '🧪',
    maxStack: 20,
    rarity: 'raro',
    description: 'Pigmento glacial azul profundo para personalizar tus almacenes.',
  },
  dyeGold: {
    key: 'dyeGold',
    itemId: 'mat_dye_gold',
    name: 'Tinte Áureo',
    icon: '✨',
    maxStack: 20,
    rarity: 'epico',
    description: 'Polvo dorado de laca real para cofres y estantes imperiales.',
  },
  dyePurple: {
    key: 'dyePurple',
    itemId: 'mat_dye_purple',
    name: 'Tinte Violeta',
    icon: '🔮',
    maxStack: 20,
    rarity: 'epico',
    description: 'Pigmento arcano nocturno para teñir mobiliario de almacenamiento.',
  },
  magicEssence: {
    key: 'magicEssence',
    itemId: 'mat_magic_essence',
    name: 'Cristal Elemental',
    icon: '🔮',
    maxStack: 50,
    rarity: 'epico',
    description: 'Esencia condensada de los 4 Elementos para alquimia superior y forja rúnica.',
  },
  dreamEssence: {
    key: 'dreamEssence',
    itemId: 'mat_dream_essence',
    name: 'Esencia Onírica',
    icon: '🌌',
    maxStack: 50,
    rarity: 'legendario',
    description: 'Polvo estelar del Reino de la Imaginación para reliquias prismáticas.',
  },
  ruby: {
    key: 'ruby',
    itemId: 'mat_ruby',
    name: 'Rubí Carmesí',
    icon: '♦️',
    maxStack: 50,
    rarity: 'epico',
    description: 'Gema de fuego empleada en armas ígneas y engastes imperiales.',
  },
  sapphire: {
    key: 'sapphire',
    itemId: 'mat_sapphire',
    name: 'Zafiro Glacial',
    icon: '🔷',
    maxStack: 50,
    rarity: 'epico',
    description: 'Gema helada para hojas criogénicas y escudos arcanos.',
  },
  emerald: {
    key: 'emerald',
    itemId: 'mat_emerald',
    name: 'Esmeralda Viva',
    icon: '💚',
    maxStack: 50,
    rarity: 'epico',
    description: 'Gema del bosque antiguo que potencia herramientas y vitalidad.',
  },
  diamonds: {
    key: 'diamonds',
    itemId: 'mat_diamond',
    name: 'Diamante Puro',
    icon: '💎',
    maxStack: 50,
    rarity: 'legendario',
    description: 'Cristal irrompible de altísima pureza para armas y armaduras dracónicas o celestiales.',
  },
  stars: {
    key: 'stars',
    itemId: 'mat_star',
    name: 'Estrella Astral',
    icon: '🌟',
    maxStack: 50,
    rarity: 'supremo',
    description: 'Fragmento celestial supremo empleado en las reliquias más poderosas de Zan Dur.',
  },
  fish: {
    key: 'fish',
    itemId: 'mat_fish',
    name: 'Pescado Fresco',
    icon: '🐟',
    maxStack: 20,
    rarity: 'comun',
    description: 'Captura de los estanques y lagos del imperio. Útil para cocina, comercio y misiones.',
  },
  magmaCore: {
    key: 'magmaCore',
    itemId: 'mat_boss_magma',
    name: 'Núcleo de Magma',
    icon: '🌋',
    maxStack: 20,
    rarity: 'legendario',
    description: 'Trofeo ardiente del Gólem de Magma Ancestral.',
  },
  emberScale: {
    key: 'emberScale',
    itemId: 'mat_boss_ember',
    name: 'Escama de Brasas',
    icon: '🐉',
    maxStack: 20,
    rarity: 'legendario',
    description: 'Escama volcánica arrancada al Draco Ígneo.',
  },
  frostHeart: {
    key: 'frostHeart',
    itemId: 'mat_boss_frost',
    name: 'Corazón Glacial',
    icon: '🧊',
    maxStack: 20,
    rarity: 'legendario',
    description: 'Cristal perpetuo del Yeti de la Ventisca.',
  },
  soulShard: {
    key: 'soulShard',
    itemId: 'mat_boss_soul',
    name: 'Fragmento de Alma',
    icon: '💀',
    maxStack: 20,
    rarity: 'supremo',
    description: 'Reliquia abisal del Rey Liche.',
  },
  voidCrystal: {
    key: 'voidCrystal',
    itemId: 'mat_boss_void',
    name: 'Cristal del Vacío',
    icon: '✨',
    maxStack: 20,
    rarity: 'supremo',
    description: 'Prisma supremo de la Quimera y los señores cósmicos.',
  },
};

export const RESOURCE_ITEM_ID_TO_KEY: Record<string, StackableResourceKey> = Object.values(
  RESOURCE_CATALOG
).reduce((acc, meta) => {
  acc[meta.itemId] = meta.key;
  return acc;
}, {} as Record<string, StackableResourceKey>);

export const ALL_RESOURCE_KEYS = Object.keys(RESOURCE_CATALOG) as StackableResourceKey[];

export function createResourceInventorySlot(
  key: StackableResourceKey,
  count: number
): InventorySlot {
  const meta = RESOURCE_CATALOG[key];
  return {
    id: `res_${key}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    itemId: meta.itemId,
    name: meta.name,
    type: 'material',
    icon: meta.icon,
    count: Math.max(1, Math.min(meta.maxStack, Math.floor(count))),
    maxStack: meta.maxStack,
    description: meta.description,
    rarity: meta.rarity,
  };
}

export function ensureSlotLength(
  inventory: (InventorySlot | null)[],
  capacity: number
): (InventorySlot | null)[] {
  const next = inventory.slice(0, Math.max(capacity, inventory.length));
  while (next.length < capacity) next.push(null);
  return next;
}

export function countOccupiedSlots(
  inventory: (InventorySlot | null)[],
  capacity?: number
): { used: number; capacity: number } {
  const cap = Math.max(1, capacity ?? inventory.length);
  let used = 0;
  for (let i = 0; i < cap; i++) {
    if (inventory[i] && (inventory[i] as InventorySlot).count > 0) {
      used++;
    }
  }
  return { used, capacity: cap };
}

export function countResourceInSlots(
  slots: (InventorySlot | null)[] | undefined,
  key: StackableResourceKey
): number {
  if (!slots || slots.length === 0) return 0;
  const itemId = RESOURCE_CATALOG[key].itemId;
  let total = 0;
  for (const s of slots) {
    if (s && s.type === 'material' && s.itemId === itemId) {
      total += s.count;
    }
  }
  return total;
}

export function addResourceToInventory(
  inventory: (InventorySlot | null)[],
  key: StackableResourceKey,
  amount: number,
  capacity: number
): {
  inventory: (InventorySlot | null)[];
  added: number;
  overflow: number;
} {
  const qty = Math.max(0, Math.floor(amount));
  const next = ensureSlotLength(inventory, capacity).map((s) => (s ? { ...s } : null));
  if (qty <= 0) return { inventory: next, added: 0, overflow: 0 };

  const meta = RESOURCE_CATALOG[key];
  let remaining = qty;
  let added = 0;

  // 1. Top up existing partial stacks within active backpack capacity
  for (let i = 0; i < capacity && remaining > 0; i++) {
    const slot = next[i];
    if (slot && slot.type === 'material' && slot.itemId === meta.itemId && slot.count < meta.maxStack) {
      const space = meta.maxStack - slot.count;
      const take = Math.min(space, remaining);
      slot.count += take;
      slot.maxStack = meta.maxStack;
      slot.rarity = slot.rarity || meta.rarity;
      remaining -= take;
      added += take;
    }
  }

  // 2. Open new stacks in empty backpack slots up to capacity
  for (let i = 0; i < capacity && remaining > 0; i++) {
    if (!next[i]) {
      const take = Math.min(meta.maxStack, remaining);
      next[i] = createResourceInventorySlot(key, take);
      remaining -= take;
      added += take;
    }
  }

  return {
    inventory: next,
    added,
    overflow: remaining,
  };
}

export function consumeResourceFromInventory(
  inventory: (InventorySlot | null)[],
  key: StackableResourceKey,
  amount: number
): {
  inventory: (InventorySlot | null)[];
  consumed: number;
  success: boolean;
} {
  const qty = Math.max(0, Math.floor(amount));
  const next = inventory.map((s) => (s ? { ...s } : null));
  if (qty === 0) return { inventory: next, consumed: 0, success: true };

  const available = countResourceInSlots(next, key);
  if (available < qty) {
    return { inventory: next, consumed: 0, success: false };
  }

  const itemId = RESOURCE_CATALOG[key].itemId;
  let remaining = qty;

  // Consume from the smallest / last stacks first to free up slots cleanly
  for (let i = next.length - 1; i >= 0 && remaining > 0; i--) {
    const slot = next[i];
    if (slot && slot.type === 'material' && slot.itemId === itemId) {
      const take = Math.min(slot.count, remaining);
      slot.count -= take;
      remaining -= take;
      if (slot.count <= 0) {
        next[i] = null;
      }
    }
  }

  return { inventory: next, consumed: qty, success: true };
}

export function syncStatsResourcesFromInventory(
  stats: PlayerStats,
  inventory: (InventorySlot | null)[]
): PlayerStats {
  const nextGems = {
    ruby: countResourceInSlots(inventory, 'ruby'),
    sapphire: countResourceInSlots(inventory, 'sapphire'),
    emerald: countResourceInSlots(inventory, 'emerald'),
  };
  const nextBossDrops = {
    magmaCore: countResourceInSlots(inventory, 'magmaCore'),
    emberScale: countResourceInSlots(inventory, 'emberScale'),
    frostHeart: countResourceInSlots(inventory, 'frostHeart'),
    soulShard: countResourceInSlots(inventory, 'soulShard'),
    voidCrystal: countResourceInSlots(inventory, 'voidCrystal'),
  };

  return {
    ...stats,
    wood: countResourceInSlots(inventory, 'wood'),
    stone: countResourceInSlots(inventory, 'stone'),
    coal: countResourceInSlots(inventory, 'coal'),
    ironOre: countResourceInSlots(inventory, 'ironOre'),
    goldOre: countResourceInSlots(inventory, 'goldOre'),
    iron: countResourceInSlots(inventory, 'iron'),
    planks: countResourceInSlots(inventory, 'planks'),
    scrap: countResourceInSlots(inventory, 'scrap'),
    leather: countResourceInSlots(inventory, 'leather'),
    fiber: countResourceInSlots(inventory, 'fiber'),
    dyeRed: countResourceInSlots(inventory, 'dyeRed'),
    dyeGreen: countResourceInSlots(inventory, 'dyeGreen'),
    dyeBlue: countResourceInSlots(inventory, 'dyeBlue'),
    dyeGold: countResourceInSlots(inventory, 'dyeGold'),
    dyePurple: countResourceInSlots(inventory, 'dyePurple'),
    magicEssence: countResourceInSlots(inventory, 'magicEssence'),
    dreamEssence: countResourceInSlots(inventory, 'dreamEssence'),
    diamonds: countResourceInSlots(inventory, 'diamonds'),
    stars: countResourceInSlots(inventory, 'stars'),
    fish: countResourceInSlots(inventory, 'fish'),
    gems: nextGems,
    bossDrops: nextBossDrops,
  };
}

export function getStatResourceAmount(stats: PlayerStats, key: StackableResourceKey): number {
  switch (key) {
    case 'wood':
      return stats.wood || 0;
    case 'stone':
      return stats.stone || 0;
    case 'coal':
      return stats.coal || 0;
    case 'ironOre':
      return stats.ironOre || 0;
    case 'goldOre':
      return stats.goldOre || 0;
    case 'iron':
      return stats.iron || 0;
    case 'planks':
      return stats.planks || 0;
    case 'scrap':
      return stats.scrap || 0;
    case 'leather':
      return stats.leather || 0;
    case 'fiber':
      return stats.fiber || 0;
    case 'dyeRed':
      return stats.dyeRed || 0;
    case 'dyeGreen':
      return stats.dyeGreen || 0;
    case 'dyeBlue':
      return stats.dyeBlue || 0;
    case 'dyeGold':
      return stats.dyeGold || 0;
    case 'dyePurple':
      return stats.dyePurple || 0;
    case 'magicEssence':
      return stats.magicEssence || 0;
    case 'dreamEssence':
      return stats.dreamEssence || 0;
    case 'ruby':
      return stats.gems?.ruby || 0;
    case 'sapphire':
      return stats.gems?.sapphire || 0;
    case 'emerald':
      return stats.gems?.emerald || 0;
    case 'diamonds':
      return stats.diamonds || 0;
    case 'stars':
      return stats.stars || 0;
    case 'fish':
      return stats.fish || 0;
    default:
      return stats.bossDrops?.[key] || 0;
  }
}

/**
 * Ensures numeric resources in stats (from initial seed or pre-update save files)
 * exist as tangible stackable InventorySlot entries inside backpack (overflow goes to Base Chest).
 */
export function migrateLegacyResourcesToInventory(
  stats: PlayerStats,
  inventory: (InventorySlot | null)[],
  capacity: number
): {
  stats: PlayerStats;
  inventory: (InventorySlot | null)[];
} {
  let nextInv = ensureSlotLength(inventory, capacity);
  const chestCap = Math.max(24, (stats.storageChest || []).length);
  let nextChest = ensureSlotLength(stats.storageChest || [], chestCap);

  for (const key of ALL_RESOURCE_KEYS) {
    const statCount = Math.max(0, Math.floor(getStatResourceAmount(stats, key)));
    const invCount = countResourceInSlots(nextInv, key);
    const delta = statCount - invCount;
    if (delta > 0) {
      const res = addResourceToInventory(nextInv, key, delta, capacity);
      nextInv = res.inventory;
      if (res.overflow > 0) {
        const chestRes = addResourceToInventory(nextChest, key, res.overflow, chestCap);
        nextChest = chestRes.inventory;
      }
    }
  }

  const syncedStats = syncStatsResourcesFromInventory(
    { ...stats, storageChest: nextChest },
    nextInv
  );
  return { stats: syncedStats, inventory: nextInv };
}

export type ResourceBundle = Partial<Record<StackableResourceKey, number>> & {
  gems?: number;
};

export function grantResourceBundle(
  stats: PlayerStats,
  inventory: (InventorySlot | null)[],
  bundle: ResourceBundle,
  capacity: number,
  overflowToChest: boolean = false
): {
  stats: PlayerStats;
  inventory: (InventorySlot | null)[];
  addedTotal: number;
  overflowTotal: number;
  sentToChestTotal: number;
} {
  let nextInv = ensureSlotLength(inventory, capacity);
  const chestCap = Math.max(24, (stats.storageChest || []).length);
  let nextChest = ensureSlotLength(stats.storageChest || [], chestCap);
  let addedTotal = 0;
  let overflowTotal = 0;
  let sentToChestTotal = 0;

  const expanded: Partial<Record<StackableResourceKey, number>> = { ...bundle };
  if ((bundle.gems || 0) > 0) {
    expanded.ruby = (expanded.ruby || 0) + (bundle.gems || 0);
  }

  for (const key of ALL_RESOURCE_KEYS) {
    const amt = Math.max(0, Math.floor(expanded[key] || 0));
    if (amt <= 0) continue;
    const res = addResourceToInventory(nextInv, key, amt, capacity);
    nextInv = res.inventory;
    addedTotal += res.added;
    if (res.overflow > 0) {
      if (overflowToChest) {
        const chestRes = addResourceToInventory(nextChest, key, res.overflow, chestCap);
        nextChest = chestRes.inventory;
        sentToChestTotal += chestRes.added;
        overflowTotal += chestRes.overflow;
      } else {
        overflowTotal += res.overflow;
      }
    }
  }

  const nextStats = syncStatsResourcesFromInventory(
    { ...stats, storageChest: nextChest },
    nextInv
  );
  return {
    stats: nextStats,
    inventory: nextInv,
    addedTotal,
    overflowTotal,
    sentToChestTotal,
  };
}

export function canAffordResourceBundle(
  stats: PlayerStats,
  inventory: (InventorySlot | null)[],
  bundle: ResourceBundle
): boolean {
  for (const key of ALL_RESOURCE_KEYS) {
    const req = Math.max(0, Math.floor(bundle[key] || 0));
    if (req <= 0) continue;
    const avail = Math.max(countResourceInSlots(inventory, key), getStatResourceAmount(stats, key));
    if (avail < req) return false;
  }
  if ((bundle.gems || 0) > 0) {
    const invGems =
      countResourceInSlots(inventory, 'ruby') +
      countResourceInSlots(inventory, 'sapphire') +
      countResourceInSlots(inventory, 'emerald');
    const statGems = (stats.gems?.ruby || 0) + (stats.gems?.sapphire || 0) + (stats.gems?.emerald || 0);
    if (Math.max(invGems, statGems) < (bundle.gems || 0)) return false;
  }
  return true;
}

export function spendResourceBundle(
  stats: PlayerStats,
  inventory: (InventorySlot | null)[],
  bundle: ResourceBundle,
  capacity: number
): {
  success: boolean;
  stats: PlayerStats;
  inventory: (InventorySlot | null)[];
} {
  if (!canAffordResourceBundle(stats, inventory, bundle)) {
    return { success: false, stats, inventory };
  }

  let nextInv = ensureSlotLength(inventory, capacity);
  for (const key of ALL_RESOURCE_KEYS) {
    const req = Math.max(0, Math.floor(bundle[key] || 0));
    if (req <= 0) continue;
    const res = consumeResourceFromInventory(nextInv, key, req);
    if (res.success) {
      nextInv = res.inventory;
    }
  }

  let remGems = Math.max(0, Math.floor(bundle.gems || 0));
  for (const gKey of ['ruby', 'sapphire', 'emerald'] as const) {
    if (remGems <= 0) break;
    const avail = countResourceInSlots(nextInv, gKey);
    const take = Math.min(avail, remGems);
    if (take > 0) {
      nextInv = consumeResourceFromInventory(nextInv, gKey, take).inventory;
      remGems -= take;
    }
  }

  const nextStats = syncStatsResourcesFromInventory(stats, nextInv);
  return { success: true, stats: nextStats, inventory: nextInv };
}

export function transferSlotWithStackMerge(
  source: (InventorySlot | null)[],
  target: (InventorySlot | null)[],
  sourceIndex: number,
  targetCapacity: number
): {
  source: (InventorySlot | null)[];
  target: (InventorySlot | null)[];
  transferred: number;
  overflow: number;
} {
  const nextSource = source.map((s) => (s ? { ...s } : null));
  const nextTarget = ensureSlotLength(target, targetCapacity).map((s) => (s ? { ...s } : null));
  const item = nextSource[sourceIndex];
  if (!item || item.count <= 0) {
    return { source: nextSource, target: nextTarget, transferred: 0, overflow: 0 };
  }

  // Resource stacks merge neatly via resource helper
  const resKey = item.type === 'material' ? RESOURCE_ITEM_ID_TO_KEY[item.itemId] : undefined;
  if (resKey) {
    const res = addResourceToInventory(nextTarget, resKey, item.count, targetCapacity);
    const leftover = item.count - res.added;
    if (leftover <= 0) {
      nextSource[sourceIndex] = null;
    } else if (nextSource[sourceIndex]) {
      (nextSource[sourceIndex] as InventorySlot).count = leftover;
    }
    return {
      source: nextSource,
      target: res.inventory,
      transferred: res.added,
      overflow: res.overflow,
    };
  }

  // Non-resource stackable items (e.g., potions)
  let remaining = item.count;
  let moved = 0;
  if (item.maxStack > 1) {
    for (let i = 0; i < targetCapacity && remaining > 0; i++) {
      const tSlot = nextTarget[i];
      if (tSlot && tSlot.itemId === item.itemId && tSlot.count < tSlot.maxStack) {
        const take = Math.min(tSlot.maxStack - tSlot.count, remaining);
        tSlot.count += take;
        remaining -= take;
        moved += take;
      }
    }
  }
  for (let i = 0; i < targetCapacity && remaining > 0; i++) {
    if (!nextTarget[i]) {
      const take = Math.min(item.maxStack, remaining);
      nextTarget[i] = { ...item, id: `${item.id}_mv_${i}_${Date.now()}`, count: take };
      remaining -= take;
      moved += take;
    }
  }

  if (remaining <= 0) {
    nextSource[sourceIndex] = null;
  } else if (nextSource[sourceIndex]) {
    (nextSource[sourceIndex] as InventorySlot).count = remaining;
  }

  return {
    source: nextSource,
    target: nextTarget,
    transferred: moved,
    overflow: remaining,
  };
}

export type StationPanelTab =
  | 'swords'
  | 'gear'
  | 'tools'
  | 'alchemy'
  | 'recipes'
  | 'furnace'
  | 'carpentry'
  | 'recycler'
  | 'repair'
  | 'storage';

export function getStationAllowedTabs(mode: CraftingStationMode): StationPanelTab[] {
  switch (mode) {
    case 'furnace':
      return ['furnace'];
    case 'carpentry':
      return ['carpentry'];
    case 'recycler':
      return ['recycler'];
    case 'repair':
      return ['repair'];
    case 'storage':
      return ['storage'];
    case 'pocket':
    default:
      // Pocket Forge strictly separates crafting from Base industrial refining/repair/storage stations
      return ['swords', 'gear', 'tools', 'alchemy', 'recipes'];
  }
}

export function getSalvageYieldForSlot(slot: InventorySlot): {
  scrap: number;
  iron: number;
  wood: number;
  leather: number;
  fiber: number;
  magicEssence: number;
} {
  const rarityMult =
    slot.rarity === 'supremo'
      ? 5
      : slot.rarity === 'legendario'
        ? 4
        : slot.rarity === 'epico'
          ? 3
          : slot.rarity === 'raro'
            ? 2
            : 1;

  if (slot.type === 'sword') {
    const tier = Math.max(1, slot.swordData?.tier || 1);
    return {
      scrap: 3 + tier * 2,
      iron: Math.max(1, Math.floor(tier * 1.4)),
      wood: tier <= 2 ? 3 : 0,
      leather: tier >= 3 ? 1 : 0,
      fiber: 0,
      magicEssence: tier >= 6 ? Math.floor(tier / 3) : 0,
    };
  }
  if (slot.type === 'armor') {
    const tier = Math.max(1, slot.armorData?.tier || 1);
    return {
      scrap: 4 + tier * 2,
      iron: tier >= 2 ? tier * 2 : 1,
      wood: 0,
      leather: 2 + tier,
      fiber: 2,
      magicEssence: tier >= 4 ? tier - 2 : 0,
    };
  }
  if (slot.type === 'axe' || slot.type === 'pickaxe' || slot.type === 'fishing_rod') {
    return {
      scrap: 3,
      iron: 1,
      wood: 3,
      leather: 1,
      fiber: 1,
      magicEssence: 0,
    };
  }
  if (slot.type === 'artifact') {
    return {
      scrap: 5 * rarityMult,
      iron: 2 * rarityMult,
      wood: 0,
      leather: 0,
      fiber: 0,
      magicEssence: 2 * rarityMult,
    };
  }
  // Consumable / miscellaneous item salvage
  return {
    scrap: 1 * rarityMult,
    iron: 0,
    wood: 0,
    leather: 0,
    fiber: 1,
    magicEssence: slot.rarity === 'epico' || slot.rarity === 'legendario' ? 1 : 0,
  };
}

export function rollAnarchicBonusLoot(
  difficulty: DifficultyMode,
  isBoss: boolean,
  rng: () => number = Math.random
): {
  rarityTier: 'epico' | 'legendario' | 'supremo' | null;
  bundle: ResourceBundle;
  goldBonus: number;
} {
  if (difficulty !== 'extreme') {
    return { rarityTier: null, bundle: {}, goldBonus: 0 };
  }
  const r = rng();
  if (isBoss) {
    if (r < 0.35) {
      return {
        rarityTier: 'supremo',
        bundle: { diamonds: 2, stars: 2, magicEssence: 6, iron: 6, leather: 4 },
        goldBonus: 260,
      };
    }
    return {
      rarityTier: 'legendario',
      bundle: { diamonds: 1, stars: 1, magicEssence: 4, ruby: 2, sapphire: 1, iron: 5, leather: 3 },
      goldBonus: 180,
    };
  }

  // Non-boss Anarchic Mode drop boost (25% Epic, 10% Legendary, 3% Supreme)
  if (r < 0.03) {
    return { rarityTier: 'supremo', bundle: { stars: 1, diamonds: 1, magicEssence: 2 }, goldBonus: 95 };
  }
  if (r < 0.13) {
    return { rarityTier: 'legendario', bundle: { diamonds: 1, magicEssence: 2, leather: 2 }, goldBonus: 55 };
  }
  if (r < 0.38) {
    return { rarityTier: 'epico', bundle: { ruby: 1, magicEssence: 1, iron: 2, scrap: 3 }, goldBonus: 32 };
  }
  return { rarityTier: null, bundle: { scrap: 2, leather: 1 }, goldBonus: 15 };
}

export type StorageStructureKind = 'storage_chest' | 'large_chest' | 'royal_chest' | 'storage_shelf';

export const STORAGE_STRUCTURE_CAPACITIES: Record<StorageStructureKind, number> = {
  storage_chest: 20,
  large_chest: 30,
  royal_chest: 40,
  storage_shelf: 50,
};

export function isStorageStructureKind(kind?: BaseStructureKind | string | null): kind is StorageStructureKind {
  return (
    kind === 'storage_chest' ||
    kind === 'large_chest' ||
    kind === 'royal_chest' ||
    kind === 'storage_shelf'
  );
}

export function getChestCapacityForKind(kind?: BaseStructureKind | string | null): number {
  if (kind && isStorageStructureKind(kind)) {
    return STORAGE_STRUCTURE_CAPACITIES[kind];
  }
  return 20;
}

export type DyeResourceKey = 'dyeRed' | 'dyeGreen' | 'dyeBlue' | 'dyeGold' | 'dyePurple';

export interface DyeOption {
  id: string;
  name: string;
  hex: string;
  swatch: string;
  dyeKey: DyeResourceKey | null;
}

export const DYE_OPTIONS: DyeOption[] = [
  { id: 'natural', name: 'Natural', hex: '', swatch: '#9a683a', dyeKey: null },
  { id: 'red', name: 'Carmesí', hex: '#991b1b', swatch: '#ef4444', dyeKey: 'dyeRed' },
  { id: 'green', name: 'Esmeralda', hex: '#166534', swatch: '#22c55e', dyeKey: 'dyeGreen' },
  { id: 'blue', name: 'Zafiro', hex: '#1e3a8a', swatch: '#3b82f6', dyeKey: 'dyeBlue' },
  { id: 'gold', name: 'Áureo', hex: '#a16207', swatch: '#eab308', dyeKey: 'dyeGold' },
  { id: 'purple', name: 'Violeta', hex: '#581c87', swatch: '#a855f7', dyeKey: 'dyePurple' },
];

export function resolveChestSlots(
  stats: PlayerStats,
  chestId: string = 'base_st_chest',
  kind: BaseStructureKind = 'storage_chest'
): (InventorySlot | null)[] {
  const cap = getChestCapacityForKind(kind);
  const perChest = stats.chestInventories?.[chestId];
  if (Array.isArray(perChest) && perChest.length > 0) {
    return ensureSlotLength(perChest.slice(0, Math.max(cap, perChest.length)), cap);
  }
  if (chestId === 'base_st_chest' && Array.isArray(stats.storageChest)) {
    // Preserve any legacy items stored at indices >= 20 while honoring the 20-slot tier
    const legacy = stats.storageChest;
    const hasTrailingItems = legacy.slice(cap).some(Boolean);
    const trimmed = hasTrailingItems ? legacy : legacy.slice(0, cap);
    return ensureSlotLength(trimmed, cap);
  }
  return ensureSlotLength([], cap);
}

export function updateChestSlotsInStats(
  stats: PlayerStats,
  chestId: string,
  slots: (InventorySlot | null)[],
  kind: BaseStructureKind = 'storage_chest'
): PlayerStats {
  const cap = getChestCapacityForKind(kind);
  const normalized = ensureSlotLength(slots, cap);
  const nextMap = {
    ...(stats.chestInventories || {}),
    [chestId]: normalized,
  };
  return {
    ...stats,
    chestInventories: nextMap,
    storageChest: chestId === 'base_st_chest' ? normalized : stats.storageChest,
  };
}

export function splitInventorySlotStack(
  slots: (InventorySlot | null)[],
  slotIndex: number,
  capacity: number
): {
  slots: (InventorySlot | null)[];
  split: boolean;
  reason?: string;
} {
  const next = ensureSlotLength(slots, capacity).map((s) => (s ? { ...s } : null));
  const target = next[slotIndex];
  if (!target || target.count < 2) {
    return { slots: next, split: false, reason: 'Necesitas al menos 2 unidades para dividir.' };
  }
  const emptyIdx = next.findIndex((s, idx) => idx < capacity && !s);
  if (emptyIdx === -1) {
    return { slots: next, split: false, reason: 'No hay ranura libre para dividir la pila.' };
  }
  const moveCount = Math.floor(target.count / 2);
  target.count -= moveCount;
  next[emptyIdx] = {
    ...target,
    id: `${target.id}_sp_${emptyIdx}_${Date.now()}`,
    count: moveCount,
  };
  return { slots: next, split: true };
}

export function sortAndMergeSlots(
  slots: (InventorySlot | null)[],
  capacity: number
): (InventorySlot | null)[] {
  const next = ensureSlotLength(slots, capacity).map((s) => (s ? { ...s } : null));
  const merged: InventorySlot[] = [];

  for (let i = 0; i < next.length; i++) {
    const item = next[i];
    if (!item || item.count <= 0) continue;
    let remaining = item.count;

    if (item.maxStack > 1) {
      for (const existing of merged) {
        if (existing.itemId === item.itemId && existing.type === item.type && existing.count < existing.maxStack) {
          const take = Math.min(existing.maxStack - existing.count, remaining);
          existing.count += take;
          remaining -= take;
          if (remaining <= 0) break;
        }
      }
    }
    while (remaining > 0) {
      const chunk = Math.min(item.maxStack || 1, remaining);
      merged.push({ ...item, count: chunk });
      remaining -= chunk;
    }
  }

  const typeOrder: Record<string, number> = {
    sword: 1,
    axe: 2,
    pickaxe: 3,
    fishing_rod: 4,
    armor: 5,
    artifact: 6,
    potion: 7,
    material: 8,
    pet: 9,
  };
  merged.sort((a, b) => {
    const oa = typeOrder[a.type] ?? 99;
    const ob = typeOrder[b.type] ?? 99;
    if (oa !== ob) return oa - ob;
    return a.name.localeCompare(b.name);
  });

  const out: (InventorySlot | null)[] = new Array(Math.max(capacity, merged.length)).fill(null);
  for (let i = 0; i < merged.length; i++) {
    out[i] = merged[i];
  }
  return out;
}

export function takeAllFromChest(
  chestSlots: (InventorySlot | null)[],
  backpackSlots: (InventorySlot | null)[],
  backpackCapacity: number,
  chestCapacity: number
): {
  chestSlots: (InventorySlot | null)[];
  backpackSlots: (InventorySlot | null)[];
  movedStacks: number;
  leftoverStacks: number;
} {
  let nextChest = ensureSlotLength(chestSlots, chestCapacity).map((s) => (s ? { ...s } : null));
  let nextPack = ensureSlotLength(backpackSlots, backpackCapacity).map((s) => (s ? { ...s } : null));
  let movedStacks = 0;

  for (let i = 0; i < nextChest.length; i++) {
    if (!nextChest[i]) continue;
    const res = transferSlotWithStackMerge(nextChest, nextPack, i, backpackCapacity);
    nextChest = res.source;
    nextPack = res.target;
    if (res.transferred > 0) movedStacks++;
  }

  const leftoverStacks = nextChest.filter(Boolean).length;
  return { chestSlots: nextChest, backpackSlots: nextPack, movedStacks, leftoverStacks };
}

export function depositAllToChest(
  backpackSlots: (InventorySlot | null)[],
  chestSlots: (InventorySlot | null)[],
  backpackCapacity: number,
  chestCapacity: number,
  startIndex: number = 5
): {
  backpackSlots: (InventorySlot | null)[];
  chestSlots: (InventorySlot | null)[];
  movedStacks: number;
  leftoverStacks: number;
} {
  let nextPack = ensureSlotLength(backpackSlots, backpackCapacity).map((s) => (s ? { ...s } : null));
  let nextChest = ensureSlotLength(chestSlots, chestCapacity).map((s) => (s ? { ...s } : null));
  let movedStacks = 0;

  for (let i = Math.max(0, startIndex); i < backpackCapacity; i++) {
    if (!nextPack[i]) continue;
    const res = transferSlotWithStackMerge(nextPack, nextChest, i, chestCapacity);
    nextPack = res.source;
    nextChest = res.target;
    if (res.transferred > 0) movedStacks++;
  }

  const leftoverStacks = nextPack.slice(Math.max(0, startIndex), backpackCapacity).filter(Boolean).length;
  return { backpackSlots: nextPack, chestSlots: nextChest, movedStacks, leftoverStacks };
}


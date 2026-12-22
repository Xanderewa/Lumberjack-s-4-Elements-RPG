import { ItemRarity, MAX_DURABILITY, RARITY_META, getDurabilityMultiplier } from './progression';
import { InventorySlot, PlayerStats, SwordItem } from './types';

// ---------------------------------------------------------------------------
// 1. 5-PIECE VISIBLE ARMOR SYSTEM (25 unique pieces across 5 rarities)
// ---------------------------------------------------------------------------
export type ArmorSlot = 'helmet' | 'chest' | 'gloves' | 'legs' | 'boots';

export const ARMOR_SLOTS: ArmorSlot[] = ['helmet', 'chest', 'gloves', 'legs', 'boots'];

export const ARMOR_SLOT_META: Record<ArmorSlot, { label: string; shortLabel: string; icon: string }> = {
  helmet: { label: 'Casco', shortLabel: 'Casco', icon: '🪖' },
  chest: { label: 'Pechera', shortLabel: 'Pechera', icon: '🛡️' },
  gloves: { label: 'Guantes', shortLabel: 'Guantes', icon: '🧤' },
  legs: { label: 'Grebas', shortLabel: 'Grebas', icon: '👖' },
  boots: { label: 'Botas', shortLabel: 'Botas', icon: '👢' },
};

export type ArmorVisualStyle = 'leather_iron' | 'dark_steel' | 'royal_bronze' | 'dragon_ember' | 'celestial';

export interface ArmorPieceCost {
  wood?: number;
  stone?: number;
  iron?: number;
  gold?: number;
  planks?: number;
  scrap?: number;
  coal?: number;
  gems?: number;
  essence?: number;
  dreamEssence?: number;
  diamonds?: number;
  stars?: number;
}

export interface ArmorPieceItem {
  id: string;
  slot: ArmorSlot;
  rarity: ItemRarity;
  setName: string;
  name: string;
  defense: number; // % dmg reduction (e.g. 0.04 = 4%)
  bonusHp: number;
  bonusAtk: number;
  critBonus: number;
  primaryColor: string;
  trimColor: string;
  emissiveColor?: string;
  visualStyle: ArmorVisualStyle;
  description: string;
  craftCost: ArmorPieceCost;
}

interface ArmorSetTemplate {
  key: string;
  rarity: ItemRarity;
  setName: string;
  style: ArmorVisualStyle;
  primaryColor: string;
  trimColor: string;
  emissiveColor?: string;
  slotNames: Record<ArmorSlot, string>;
  slotDesc: Record<ArmorSlot, string>;
  baseDef: Record<ArmorSlot, number>;
  baseHp: Record<ArmorSlot, number>;
  baseAtk: Record<ArmorSlot, number>;
  baseCrit: Record<ArmorSlot, number>;
  slotCosts: Record<ArmorSlot, ArmorPieceCost>;
}

const ARMOR_SET_TEMPLATES: ArmorSetTemplate[] = [
  {
    key: 'iron',
    rarity: 'comun',
    setName: 'Acero de Frontera',
    style: 'leather_iron',
    primaryColor: '#6b7280',
    trimColor: '#78553a',
    slotNames: {
      helmet: 'Casco de Hierro Curtido',
      chest: 'Pechera de Cuero y Hierro',
      gloves: 'Guantes Remachados',
      legs: 'Grebas de Guardia',
      boots: 'Botas de Cuero Reforzado',
    },
    slotDesc: {
      helmet: 'Protección frontal básica de la milicia de Zan Dur.',
      chest: 'Cota ligera con placas de hierro sobre cuero grueso.',
      gloves: 'Manoplas de combate para empuñar mejor las herramientas.',
      legs: 'Rodilleras y musleras remachadas para patrullar bosques.',
      boots: 'Botas pesadas resistentes al lodo y las zarzas.',
    },
    baseDef: { helmet: 0.025, chest: 0.045, gloves: 0.015, legs: 0.025, boots: 0.015 },
    baseHp: { helmet: 16, chest: 36, gloves: 10, legs: 20, boots: 12 },
    baseAtk: { helmet: 0, chest: 0, gloves: 2, legs: 0, boots: 1 },
    baseCrit: { helmet: 0, chest: 0, gloves: 0.01, legs: 0, boots: 0 },
    slotCosts: {
      helmet: { iron: 3, wood: 4, gold: 18 },
      chest: { iron: 5, wood: 6, gold: 28 },
      gloves: { iron: 2, wood: 4, gold: 14 },
      legs: { iron: 4, wood: 4, gold: 22 },
      boots: { iron: 2, wood: 5, gold: 16 },
    },
  },
  {
    key: 'dark_steel',
    rarity: 'raro',
    setName: 'Acero Oscuro',
    style: 'dark_steel',
    primaryColor: '#3f4552',
    trimColor: '#9ca3af',
    emissiveColor: '#f97316',
    slotNames: {
      helmet: 'Yelmo Alado de Acero Oscuro',
      chest: 'Coraza Escamada Oscura',
      gloves: 'Guanteletes de Púas',
      legs: 'Grebas Articuladas Oscuras',
      boots: 'Botas Blindadas de Sombra',
    },
    slotDesc: {
      helmet: 'Yelmo afilado con alas de hierro y visera carmesí.',
      chest: 'Escamas ennegrecidas con hombreras de púas.',
      gloves: 'Guanteletes con clavos que potencian cada golpe.',
      legs: 'Placas superpuestas diseñadas para resistir embestidas.',
      boots: 'Suela reforzada para combates en terrenos hostiles.',
    },
    baseDef: { helmet: 0.04, chest: 0.07, gloves: 0.025, legs: 0.04, boots: 0.025 },
    baseHp: { helmet: 32, chest: 68, gloves: 20, legs: 42, boots: 24 },
    baseAtk: { helmet: 2, chest: 3, gloves: 5, legs: 2, boots: 2 },
    baseCrit: { helmet: 0.01, chest: 0, gloves: 0.02, legs: 0, boots: 0.01 },
    slotCosts: {
      helmet: { iron: 8, coal: 3, gold: 55 },
      chest: { iron: 12, coal: 5, gold: 80 },
      gloves: { iron: 6, coal: 2, gold: 45 },
      legs: { iron: 10, coal: 4, gold: 65 },
      boots: { iron: 7, coal: 2, gold: 48 },
    },
  },
  {
    key: 'royal_bronze',
    rarity: 'epico',
    setName: 'Bronce Dorado Real',
    style: 'royal_bronze',
    primaryColor: '#b58d3d',
    trimColor: '#e9c46a',
    emissiveColor: '#fbbf24',
    slotNames: {
      helmet: 'Yelmo del León Dorado',
      chest: 'Coraza Real de Bronce',
      gloves: 'Guanteletes de la Dinastía',
      legs: 'Grebas del León Imperial',
      boots: 'Botas Doradas Grabadas',
    },
    slotDesc: {
      helmet: 'Relieve de león alado reservado para generales imperiales.',
      chest: 'Escamas de bronce dorado con medallón solar.',
      gloves: 'Refuerzos de latón y púas de gala para batalla.',
      legs: 'Rodilleras esculpidas con la efigie del león de Zan Dur.',
      boots: 'Grabados rúnicos que otorgan firmeza y vigor.',
    },
    baseDef: { helmet: 0.055, chest: 0.095, gloves: 0.035, legs: 0.055, boots: 0.035 },
    baseHp: { helmet: 55, chest: 115, gloves: 36, legs: 72, boots: 42 },
    baseAtk: { helmet: 4, chest: 7, gloves: 9, legs: 4, boots: 4 },
    baseCrit: { helmet: 0.02, chest: 0.01, gloves: 0.03, legs: 0.01, boots: 0.01 },
    slotCosts: {
      helmet: { iron: 14, gold: 130, gems: 3, essence: 2 },
      chest: { iron: 20, gold: 190, gems: 5, essence: 4 },
      gloves: { iron: 10, gold: 105, gems: 2, essence: 2 },
      legs: { iron: 16, gold: 155, gems: 4, essence: 3 },
      boots: { iron: 12, gold: 115, gems: 2, essence: 2 },
    },
  },
  {
    key: 'dragon',
    rarity: 'legendario',
    setName: 'Dracónica de Brasas',
    style: 'dragon_ember',
    primaryColor: '#2d2926',
    trimColor: '#c2571a',
    emissiveColor: '#fb923c',
    slotNames: {
      helmet: 'Yelmo con Cuernos de Dragón',
      chest: 'Coraza de Escamas Ígneas',
      gloves: 'Garras del Señor Dracónico',
      legs: 'Grebas de Obsidiana y Magma',
      boots: 'Botas del Despertar Ígneo',
    },
    slotDesc: {
      helmet: 'Cuernos volcánicos que canalizan furia ardiente.',
      chest: 'Vetas de magma vivo corren entre placas de dragón.',
      gloves: 'Aumentan brutalmente la fuerza y probabilidad crítica.',
      legs: 'Protección mítica forjada en el corazón de la lava.',
      boots: 'Espolones incandescentes que desbordan energía.',
    },
    baseDef: { helmet: 0.075, chest: 0.125, gloves: 0.045, legs: 0.075, boots: 0.045 },
    baseHp: { helmet: 95, chest: 195, gloves: 62, legs: 125, boots: 75 },
    baseAtk: { helmet: 8, chest: 14, gloves: 18, legs: 9, boots: 8 },
    baseCrit: { helmet: 0.025, chest: 0.02, gloves: 0.04, legs: 0.02, boots: 0.02 },
    slotCosts: {
      helmet: { iron: 24, gold: 280, gems: 8, essence: 6, diamonds: 2 },
      chest: { iron: 36, gold: 420, gems: 12, essence: 10, diamonds: 3 },
      gloves: { iron: 18, gold: 230, gems: 6, essence: 5, diamonds: 1 },
      legs: { iron: 28, gold: 330, gems: 9, essence: 7, diamonds: 2 },
      boots: { iron: 20, gold: 250, gems: 6, essence: 5, diamonds: 1 },
    },
  },
  {
    key: 'celestial',
    rarity: 'supremo',
    setName: 'Celestial de Zan Dur',
    style: 'celestial',
    primaryColor: '#cbd5e1',
    trimColor: '#38bdf8',
    emissiveColor: '#7dd3fc',
    slotNames: {
      helmet: 'Corona Alada Celestial',
      chest: 'Égida de Luz Estelar',
      gloves: 'Guanteletes del Firmamento',
      legs: 'Grebas de Plata Astral',
      boots: 'Botas del Horizonte Eterno',
    },
    slotDesc: {
      helmet: 'Alas plateadas envueltas en el resplandor de los 4 Elementos.',
      chest: 'Armadura suprema con núcleo astral de resistencia infinita.',
      gloves: 'Filigrana luminosa que multiplica cada estocada.',
      legs: 'Placas de plata celeste casi ingrávidas e indestructibles.',
      boots: 'Suelas radiantes que deslizan al portador sobre el campo.',
    },
    baseDef: { helmet: 0.095, chest: 0.15, gloves: 0.06, legs: 0.095, boots: 0.06 },
    baseHp: { helmet: 145, chest: 290, gloves: 95, legs: 185, boots: 110 },
    baseAtk: { helmet: 14, chest: 24, gloves: 28, legs: 16, boots: 14 },
    baseCrit: { helmet: 0.035, chest: 0.03, gloves: 0.05, legs: 0.025, boots: 0.025 },
    slotCosts: {
      helmet: { iron: 36, gold: 520, gems: 15, essence: 12, dreamEssence: 4, diamonds: 4, stars: 3 },
      chest: { iron: 50, gold: 760, gems: 22, essence: 18, dreamEssence: 6, diamonds: 6, stars: 5 },
      gloves: { iron: 28, gold: 430, gems: 12, essence: 10, dreamEssence: 3, diamonds: 3, stars: 2 },
      legs: { iron: 40, gold: 600, gems: 16, essence: 14, dreamEssence: 5, diamonds: 4, stars: 3 },
      boots: { iron: 30, gold: 460, gems: 12, essence: 10, dreamEssence: 3, diamonds: 3, stars: 2 },
    },
  },
];

export const ARMOR_PIECES_DATABASE: ArmorPieceItem[] = ARMOR_SET_TEMPLATES.flatMap((tpl) =>
  ARMOR_SLOTS.map((slot) => ({
    id: `armor_${tpl.key}_${slot}`,
    slot,
    rarity: tpl.rarity,
    setName: tpl.setName,
    name: tpl.slotNames[slot],
    defense: tpl.baseDef[slot],
    bonusHp: tpl.baseHp[slot],
    bonusAtk: tpl.baseAtk[slot],
    critBonus: tpl.baseCrit[slot],
    primaryColor: tpl.primaryColor,
    trimColor: tpl.trimColor,
    emissiveColor: tpl.emissiveColor,
    visualStyle: tpl.style,
    description: tpl.slotDesc[slot],
    craftCost: tpl.slotCosts[slot],
  }))
);

export function getArmorPieceById(id: string | undefined | null): ArmorPieceItem | null {
  if (!id) return null;
  return ARMOR_PIECES_DATABASE.find((p) => p.id === id) || null;
}

export function getArmorPieceDurability(stats: PlayerStats, pieceId: string): number {
  const raw = stats.armorPieceDurability?.[pieceId];
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(MAX_DURABILITY, raw)) : MAX_DURABILITY;
}

export function getEquippedArmorPieces(stats: PlayerStats): Partial<Record<ArmorSlot, ArmorPieceItem>> {
  const out: Partial<Record<ArmorSlot, ArmorPieceItem>> = {};
  const set = stats.equippedArmorSet;
  if (!set) return out;
  for (const slot of ARMOR_SLOTS) {
    const piece = getArmorPieceById(set[slot]);
    if (piece) out[slot] = piece;
  }
  return out;
}

export function calculateFullArmorSetBonuses(stats: PlayerStats): {
  defense: number;
  bonusHp: number;
  bonusAtk: number;
  critBonus: number;
  equippedCount: number;
  fullSetRarity: ItemRarity | null;
  fullSetName: string | null;
} {
  const equipped = getEquippedArmorPieces(stats);
  let defense = 0;
  let bonusHp = 0;
  let bonusAtk = 0;
  let critBonus = 0;
  let count = 0;
  const rarities: ItemRarity[] = [];
  let setName: string | null = null;

  for (const slot of ARMOR_SLOTS) {
    const piece = equipped[slot];
    if (!piece) continue;
    count++;
    rarities.push(piece.rarity);
    setName = piece.setName;
    const durMult = getDurabilityMultiplier(getArmorPieceDurability(stats, piece.id));
    defense += piece.defense * durMult;
    bonusHp += Math.round(piece.bonusHp * durMult);
    bonusAtk += Math.round(piece.bonusAtk * durMult);
    critBonus += piece.critBonus * durMult;
  }

  const fullSetRarity =
    count === 5 && rarities.every((r) => r === rarities[0]) ? rarities[0] : null;
  if (fullSetRarity) {
    // +12% Full-Set Harmony Bonus
    defense *= 1.12;
    bonusHp = Math.round(bonusHp * 1.12);
    bonusAtk = Math.round(bonusAtk * 1.12);
    critBonus *= 1.12;
  }

  return {
    defense,
    bonusHp,
    bonusAtk,
    critBonus,
    equippedCount: count,
    fullSetRarity,
    fullSetName: fullSetRarity ? setName : null,
  };
}

export function canAffordArmorPieceCost(stats: PlayerStats, cost: ArmorPieceCost): boolean {
  const totalGems = (stats.gems?.ruby || 0) + (stats.gems?.sapphire || 0) + (stats.gems?.emerald || 0);
  if ((cost.wood ?? 0) > stats.wood) return false;
  if ((cost.stone ?? 0) > stats.stone) return false;
  if ((cost.iron ?? 0) > stats.iron) return false;
  if ((cost.gold ?? 0) > stats.gold) return false;
  if ((cost.planks ?? 0) > (stats.planks ?? 0)) return false;
  if ((cost.scrap ?? 0) > (stats.scrap ?? 0)) return false;
  if ((cost.coal ?? 0) > (stats.coal ?? 0)) return false;
  if ((cost.gems ?? 0) > totalGems) return false;
  if ((cost.essence ?? 0) > stats.magicEssence) return false;
  if ((cost.dreamEssence ?? 0) > (stats.dreamEssence ?? 0)) return false;
  if ((cost.diamonds ?? 0) > (stats.diamonds ?? 0)) return false;
  if ((cost.stars ?? 0) > (stats.stars ?? 0)) return false;
  return true;
}

export function deductArmorPieceCost(stats: PlayerStats, cost: ArmorPieceCost): PlayerStats {
  const gems = { ...stats.gems };
  let rem = cost.gems ?? 0;
  for (const key of ['ruby', 'sapphire', 'emerald'] as const) {
    if (rem <= 0) break;
    const take = Math.min(gems[key], rem);
    gems[key] -= take;
    rem -= take;
  }
  return {
    ...stats,
    wood: stats.wood - (cost.wood ?? 0),
    stone: stats.stone - (cost.stone ?? 0),
    iron: stats.iron - (cost.iron ?? 0),
    gold: stats.gold - (cost.gold ?? 0),
    planks: (stats.planks ?? 0) - (cost.planks ?? 0),
    scrap: (stats.scrap ?? 0) - (cost.scrap ?? 0),
    coal: (stats.coal ?? 0) - (cost.coal ?? 0),
    gems,
    magicEssence: stats.magicEssence - (cost.essence ?? 0),
    dreamEssence: (stats.dreamEssence ?? 0) - (cost.dreamEssence ?? 0),
    diamonds: (stats.diamonds ?? 0) - (cost.diamonds ?? 0),
    stars: (stats.stars ?? 0) - (cost.stars ?? 0),
  };
}

export function craftArmorPieceInStats(
  stats: PlayerStats,
  pieceId: string
): { ok: boolean; nextStats: PlayerStats; reason?: string } {
  const piece = getArmorPieceById(pieceId);
  if (!piece) return { ok: false, nextStats: stats, reason: 'Pieza no encontrada.' };
  const unlocked = stats.unlockedArmorPieces || [];
  if (unlocked.includes(pieceId)) return { ok: false, nextStats: stats, reason: 'Ya forjada.' };
  if (!canAffordArmorPieceCost(stats, piece.craftCost)) {
    return { ok: false, nextStats: stats, reason: 'Materiales insuficientes.' };
  }
  const deducted = deductArmorPieceCost(stats, piece.craftCost);
  const next: PlayerStats = {
    ...deducted,
    unlockedArmorPieces: [...unlocked, pieceId],
    equippedArmorSet: { ...(stats.equippedArmorSet || {}), [piece.slot]: pieceId },
    armorPieceDurability: { ...(stats.armorPieceDurability || {}), [pieceId]: MAX_DURABILITY },
    itemsCrafted: (stats.itemsCrafted || 0) + 1,
  };
  return { ok: true, nextStats: next };
}

export function unlockEquipmentFromSlots(
  stats: PlayerStats,
  slots: (InventorySlot | null)[]
): PlayerStats {
  let unlockedArmorPieces = stats.unlockedArmorPieces || [];
  let armorPieceDurability = stats.armorPieceDurability || {};
  let changed = false;

  for (const s of slots) {
    if (!s) continue;
    if (s.type === 'armor' && getArmorPieceById(s.itemId)) {
      if (!unlockedArmorPieces.includes(s.itemId)) {
        unlockedArmorPieces = [...unlockedArmorPieces, s.itemId];
        changed = true;
      }
      if (armorPieceDurability[s.itemId] === undefined) {
        armorPieceDurability = { ...armorPieceDurability, [s.itemId]: MAX_DURABILITY };
        changed = true;
      }
    }
  }

  if (!changed) return stats;
  return {
    ...stats,
    unlockedArmorPieces,
    armorPieceDurability,
  };
}

export function equipArmorPieceInStats(
  stats: PlayerStats,
  pieceId: string,
  inventorySlots?: (InventorySlot | null)[]
): { ok: boolean; nextStats: PlayerStats } {
  const piece = getArmorPieceById(pieceId);
  if (!piece) return { ok: false, nextStats: stats };

  let nextStats = stats;
  const inUnlocked = (stats.unlockedArmorPieces || []).includes(pieceId);
  const inBackpack = Boolean(inventorySlots?.some((s) => s && s.type === 'armor' && s.itemId === pieceId));
  if (!inUnlocked && !inBackpack) {
    return { ok: false, nextStats: stats };
  }
  if (!inUnlocked && inBackpack) {
    nextStats = {
      ...nextStats,
      unlockedArmorPieces: [...(nextStats.unlockedArmorPieces || []), pieceId],
      armorPieceDurability: {
        ...(nextStats.armorPieceDurability || {}),
        [pieceId]: nextStats.armorPieceDurability?.[pieceId] ?? MAX_DURABILITY,
      },
    };
  }
  return {
    ok: true,
    nextStats: {
      ...nextStats,
      equippedArmorSet: { ...(nextStats.equippedArmorSet || {}), [piece.slot]: pieceId },
    },
  };
}

export function unequipArmorPieceInStats(stats: PlayerStats, slot: ArmorSlot): PlayerStats {
  const nextSet = { ...(stats.equippedArmorSet || {}) };
  delete nextSet[slot];
  return {
    ...stats,
    equippedArmorSet: nextSet,
  };
}

export function unequipArmorPieceToBackpack(
  stats: PlayerStats,
  inventory: (InventorySlot | null)[],
  slot: ArmorSlot,
  capacity: number
): { ok: boolean; stats: PlayerStats; inventory: (InventorySlot | null)[]; targetSlotIdx: number | null; pieceName?: string } {
  const pieceId = stats.equippedArmorSet?.[slot];
  if (!pieceId) {
    return { ok: false, stats, inventory, targetSlotIdx: null };
  }
  const piece = getArmorPieceById(pieceId);
  const nextStats = unequipArmorPieceInStats(
    {
      ...stats,
      unlockedArmorPieces: (stats.unlockedArmorPieces || []).includes(pieceId)
        ? stats.unlockedArmorPieces
        : [...(stats.unlockedArmorPieces || []), pieceId],
    },
    slot
  );

  const nextInv: (InventorySlot | null)[] = Array.from(
    { length: Math.max(capacity, inventory.length) },
    (_, i) => inventory[i] ?? null
  );

  const existingIdx = nextInv.findIndex((s) => s && s.type === 'armor' && s.itemId === pieceId);
  if (existingIdx >= 0) {
    return { ok: true, stats: nextStats, inventory: nextInv, targetSlotIdx: existingIdx, pieceName: piece?.name };
  }

  let emptyIdx = nextInv.findIndex((s, i) => i >= 5 && i < capacity && s === null);
  if (emptyIdx < 0) {
    emptyIdx = nextInv.findIndex((s, i) => i < capacity && s === null);
  }
  if (emptyIdx >= 0 && piece) {
    nextInv[emptyIdx] = {
      id: `armor_${piece.id}_${Date.now()}_${emptyIdx}`,
      itemId: piece.id,
      type: 'armor',
      count: 1,
      maxStack: 1,
      name: piece.name,
      icon: ARMOR_SLOT_META[piece.slot].icon,
      description: `Armadura de ${ARMOR_SLOT_META[piece.slot].label.toLowerCase()} (+${piece.defense} DEF)`,
    };
    return { ok: true, stats: nextStats, inventory: nextInv, targetSlotIdx: emptyIdx, pieceName: piece.name };
  }

  return { ok: true, stats: nextStats, inventory: nextInv, targetSlotIdx: null, pieceName: piece?.name };
}

// ---------------------------------------------------------------------------
// 2. WEAPON SILHOUETTES & VISUAL PROFILES
// ---------------------------------------------------------------------------
export type WeaponSilhouette = 'sword' | 'axe' | 'hammer' | 'daggers' | 'spear';

export function getWeaponSilhouette(sword: Pick<SwordItem, 'id' | 'name' | 'tier'>): WeaponSilhouette {
  const key = `${sword.id} ${sword.name}`.toLowerCase();
  if (key.includes('martillo') || key.includes('hammer') || key.includes('lava')) return 'hammer';
  if (key.includes('hacha') || key.includes('axe') || key.includes('segadora')) return 'axe';
  if (key.includes('daga') || key.includes('filo solar') || key.includes('fire')) return 'daggers';
  if (key.includes('lanza') || key.includes('criogénica') || key.includes('ice')) return 'spear';
  return 'sword';
}

export function getRarityGlowHex(rarity: ItemRarity): string {
  return RARITY_META[rarity].textColor;
}

// ---------------------------------------------------------------------------
// 3. EXPANDED POTIONS & ELIXIRS (16 distinct flasks across 5 rarities)
// ---------------------------------------------------------------------------
export type FlaskShape =
  | 'round'
  | 'diamond'
  | 'spiked_fire'
  | 'curved'
  | 'tall_vial'
  | 'horned'
  | 'supreme_orb'
  | 'triangle';

export interface PotionRecipe {
  id: string;
  name: string;
  rarity: ItemRarity;
  flaskShape: FlaskShape;
  liquidColor: string;
  glowColor: string;
  description: string;
  healHp?: number;
  restoreMp?: number;
  restoreEnergy?: number;
  shieldGain?: number;
  atkBuffSec?: number;
  speedBuffSec?: number;
  cleanse?: boolean;
  craftCost: {
    gold: number;
    wood?: number;
    fish?: number;
    essence?: number;
    dreamEssence?: number;
    gems?: number;
    diamonds?: number;
    stars?: number;
  };
}

export const POTIONS_DATABASE: PotionRecipe[] = [
  // Común (4)
  {
    id: 'pot_hp_small',
    name: 'Vial de Vida Menor',
    rarity: 'comun',
    flaskShape: 'round',
    liquidColor: '#ef4444',
    glowColor: '#f87171',
    description: 'Restaura +95 HP al instante.',
    healHp: 95,
    craftCost: { gold: 18, wood: 2 },
  },
  {
    id: 'pot_mp_small',
    name: 'Vial de Maná Menor',
    rarity: 'comun',
    flaskShape: 'tall_vial',
    liquidColor: '#3b82f6',
    glowColor: '#60a5fa',
    description: 'Restaura +65 MP arcano.',
    restoreMp: 65,
    craftCost: { gold: 18, wood: 2 },
  },
  {
    id: 'pot_energy_herbal',
    name: 'Infusión de Vigor',
    rarity: 'comun',
    flaskShape: 'curved',
    liquidColor: '#22c55e',
    glowColor: '#4ade80',
    description: 'Recupera +60 de Energía de viaje.',
    restoreEnergy: 60,
    craftCost: { gold: 20, fish: 1 },
  },
  {
    id: 'pot_antidote',
    name: 'Antídoto del Bosque',
    rarity: 'comun',
    flaskShape: 'triangle',
    liquidColor: '#84cc16',
    glowColor: '#a3e635',
    description: 'Limpia veneno/maldición y sana +40 HP.',
    healHp: 40,
    cleanse: true,
    craftCost: { gold: 22, wood: 3 },
  },
  // Raro (3)
  {
    id: 'pot_hp_med',
    name: 'Frasco de Sangre Vital',
    rarity: 'raro',
    flaskShape: 'round',
    liquidColor: '#dc2626',
    glowColor: '#fb7185',
    description: 'Restaura +220 HP en pleno combate.',
    healHp: 220,
    craftCost: { gold: 45, fish: 2, essence: 1 },
  },
  {
    id: 'pot_mp_med',
    name: 'Elixir de Zafiro',
    rarity: 'raro',
    flaskShape: 'diamond',
    liquidColor: '#0284c7',
    glowColor: '#38bdf8',
    description: 'Restaura +145 MP y purifica el alma.',
    restoreMp: 145,
    cleanse: true,
    craftCost: { gold: 45, essence: 1 },
  },
  {
    id: 'pot_swiftness',
    name: 'Poción de Celeridad',
    rarity: 'raro',
    flaskShape: 'curved',
    liquidColor: '#14b8a6',
    glowColor: '#2dd4bf',
    description: '+Velocidad 25s y +90 Energía.',
    speedBuffSec: 25,
    restoreEnergy: 90,
    craftCost: { gold: 52, fish: 2, essence: 1 },
  },
  // Épico (3)
  {
    id: 'pot_fury_gold',
    name: 'Tónico de Furia Imperial',
    rarity: 'epico',
    flaskShape: 'spiked_fire',
    liquidColor: '#f59e0b',
    glowColor: '#fde047',
    description: 'Aumenta la velocidad y poder de ataque 30s.',
    atkBuffSec: 30,
    healHp: 110,
    craftCost: { gold: 85, essence: 2, gems: 1 },
  },
  {
    id: 'pot_glacial_shield',
    name: 'Frasco de Égida Glacial',
    rarity: 'epico',
    flaskShape: 'diamond',
    liquidColor: '#06b6d4',
    glowColor: '#67e8f9',
    description: 'Otorga +160 de escudo y +80 HP.',
    shieldGain: 160,
    healHp: 80,
    craftCost: { gold: 90, essence: 2, gems: 1 },
  },
  {
    id: 'pot_shadow_arcane',
    name: 'Esencia de Bruja Sombría',
    rarity: 'epico',
    flaskShape: 'horned',
    liquidColor: '#9333ea',
    glowColor: '#c084fc',
    description: 'Restaura +220 MP y otorga +120 escudo.',
    restoreMp: 220,
    shieldGain: 120,
    craftCost: { gold: 95, essence: 3 },
  },
  // Legendario (3)
  {
    id: 'pot_dragon_blood',
    name: 'Sangre de Dragón',
    rarity: 'legendario',
    flaskShape: 'horned',
    liquidColor: '#ea580c',
    glowColor: '#fb923c',
    description: 'Sana +480 HP, +25s de Furia y limpia debuffs.',
    healHp: 480,
    atkBuffSec: 25,
    cleanse: true,
    craftCost: { gold: 160, essence: 5, gems: 2, diamonds: 1 },
  },
  {
    id: 'pot_astral_surge',
    name: 'Néctar de las Estrellas',
    rarity: 'legendario',
    flaskShape: 'diamond',
    liquidColor: '#6366f1',
    glowColor: '#a5b4fc',
    description: 'Recupera +300 MP, +200 Energía y +220 escudo.',
    restoreMp: 300,
    restoreEnergy: 200,
    shieldGain: 220,
    craftCost: { gold: 165, essence: 4, dreamEssence: 1, stars: 1 },
  },
  {
    id: 'pot_phoenix_tears',
    name: 'Lágrima de Fénix',
    rarity: 'legendario',
    flaskShape: 'spiked_fire',
    liquidColor: '#f43f5e',
    glowColor: '#fda4af',
    description: 'Cura +600 HP y regenera +30s de velocidad.',
    healHp: 600,
    speedBuffSec: 30,
    cleanse: true,
    craftCost: { gold: 185, essence: 6, diamonds: 1 },
  },
  // Supremo (3)
  {
    id: 'pot_supreme_elixir',
    name: 'Elixir Supremo Prismático',
    rarity: 'supremo',
    flaskShape: 'supreme_orb',
    liquidColor: '#e879f9',
    glowColor: '#38bdf8',
    description: 'Restaura +999 HP, +500 MP, +300 Energía y +400 Escudo.',
    healHp: 999,
    restoreMp: 500,
    restoreEnergy: 300,
    shieldGain: 400,
    cleanse: true,
    craftCost: { gold: 320, essence: 8, dreamEssence: 2, diamonds: 2, stars: 2 },
  },
  {
    id: 'pot_warlord_ambrosia',
    name: 'Ambrosía de los 4 Elementos',
    rarity: 'supremo',
    flaskShape: 'horned',
    liquidColor: '#facc15',
    glowColor: '#fb7185',
    description: '+45s Furia, +45s Celeridad, +500 HP y +350 Escudo.',
    healHp: 500,
    shieldGain: 350,
    atkBuffSec: 45,
    speedBuffSec: 45,
    cleanse: true,
    craftCost: { gold: 350, essence: 10, dreamEssence: 2, diamonds: 2, stars: 2 },
  },
  {
    id: 'pot_eternal_horizon',
    name: 'Cáliz del Horizonte Eterno',
    rarity: 'supremo',
    flaskShape: 'supreme_orb',
    liquidColor: '#22d3ee',
    glowColor: '#f0abfc',
    description: 'Restaura por completo la vitalidad, energía y purifica toda maldición.',
    healHp: 1500,
    restoreMp: 800,
    restoreEnergy: 500,
    shieldGain: 600,
    cleanse: true,
    craftCost: { gold: 420, essence: 12, dreamEssence: 3, diamonds: 3, stars: 3 },
  },
];

// ---------------------------------------------------------------------------
// 4. CARPENTRY & RECYCLING WORKSTATION RECIPES
// ---------------------------------------------------------------------------
export interface CarpentryRecipe {
  id: string;
  name: string;
  icon: string;
  description: string;
  cost: { wood?: number; stone?: number; iron?: number; planks?: number; coal?: number; gold?: number };
  output: {
    planks?: number;
    wood?: number;
    coal?: number;
    scrap?: number;
    iron?: number;
    gold?: number;
    shieldGain?: number;
  };
}

export const CARPENTRY_RECIPES: CarpentryRecipe[] = [
  {
    id: 'carp_planks_3',
    name: 'Tablones de Roble (×3)',
    icon: '🪵',
    description: 'Asierra troncos en tablones finos para construcciones y equipo.',
    cost: { wood: 6 },
    output: { planks: 3 },
  },
  {
    id: 'carp_planks_8',
    name: 'Vigas Reforzadas (×8)',
    icon: '📐',
    description: 'Lote eficiente de carpintería ideal para grandes salones.',
    cost: { wood: 14, stone: 2 },
    output: { planks: 8 },
  },
  {
    id: 'carp_charcoal',
    name: 'Carbón Vegetal (×4)',
    icon: '⚫',
    description: 'Seca y carboniza recortes de madera para alimentar el horno.',
    cost: { wood: 8 },
    output: { coal: 4 },
  },
  {
    id: 'carp_shield_crate',
    name: 'Refuerzo de Escudo (+120)',
    icon: '🛡️',
    description: 'Prepara placas de madera curada que otorgan escudo temporal.',
    cost: { planks: 4, iron: 1 },
    output: { shieldGain: 120 },
  },
  {
    id: 'carp_trade_crate',
    name: 'Caja Mercantil',
    icon: '📦',
    description: 'Fabrica muebles pequeños y véndelos al instante por oro.',
    cost: { planks: 5, wood: 4 },
    output: { gold: 48 },
  },
];

export interface RecyclingRecipe {
  id: string;
  name: string;
  icon: string;
  description: string;
  cost: { wood?: number; stone?: number; scrap?: number; coal?: number; iron?: number; goldOre?: number; fish?: number };
  output: { iron?: number; coal?: number; gold?: number; scrap?: number; essence?: number; diamonds?: number };
}

export const RECYCLING_RECIPES: RecyclingRecipe[] = [
  {
    id: 'rec_scrap_from_stone',
    name: 'Triturar Piedra → Chatarra',
    icon: '⚙️',
    description: 'Desmenuza escombros para recuperar piezas metálicas reciclables.',
    cost: { stone: 10 },
    output: { scrap: 4, coal: 1 },
  },
  {
    id: 'rec_iron_from_scrap',
    name: 'Fundir Chatarra → Hierro',
    icon: '🔩',
    description: 'Convierte 5 unidades de chatarra en 2 lingotes de hierro puro.',
    cost: { scrap: 5, coal: 1 },
    output: { iron: 2 },
  },
  {
    id: 'rec_coal_from_wood',
    name: 'Prensar Madera → Carbón',
    icon: '🔥',
    description: 'Recicla astillas viejas en combustible limpio para el horno.',
    cost: { wood: 10 },
    output: { coal: 4, scrap: 1 },
  },
  {
    id: 'rec_gold_from_ore',
    name: 'Refinar Mena → Oro',
    icon: '🪙',
    description: 'Extrae oro puro y residuos útiles a partir de mena bruta.',
    cost: { goldOre: 3, coal: 1 },
    output: { gold: 65, scrap: 2 },
  },
  {
    id: 'rec_essence_from_scrap',
    name: 'Destilar Chatarra → Esencia',
    icon: '✨',
    description: 'Purifica aleaciones arcanas para obtener esencia mágica.',
    cost: { scrap: 10, iron: 2 },
    output: { essence: 2 },
  },
  {
    id: 'rec_diamond_from_iron',
    name: 'Cristalizar Diamante',
    icon: '💎',
    description: 'Comprime carbón y hierro a alta presión en la trituradora.',
    cost: { coal: 12, iron: 6 },
    output: { diamonds: 1 },
  },
];

// Discount applied at Repair Bench when placed in Base 30x30
export const REPAIR_BENCH_DISCOUNT = 0.4; // -40% repair cost

// ---------------------------------------------------------------------------
// 5. DYE RECIPES FOR STORAGE CHESTS & SHELVES
// ---------------------------------------------------------------------------
export interface DyeCraftRecipe {
  id: string;
  dyeKey: 'dyeRed' | 'dyeGreen' | 'dyeBlue' | 'dyeGold' | 'dyePurple';
  name: string;
  rarity: 'raro' | 'epico';
  colorHex: string;
  description: string;
  cost: {
    gold?: number;
    wood?: number;
    stone?: number;
    coal?: number;
    fiber?: number;
    fish?: number;
    goldOre?: number;
    essence?: number;
  };
}

export const DYE_RECIPES: DyeCraftRecipe[] = [
  {
    id: 'craft_dye_red',
    dyeKey: 'dyeRed',
    name: 'Tinte Carmesí',
    rarity: 'raro',
    colorHex: '#ef4444',
    description: 'Pigmento escarlata imperial para teñir cualquier cofre o estante.',
    cost: { wood: 4, coal: 2, gold: 18 },
  },
  {
    id: 'craft_dye_green',
    dyeKey: 'dyeGreen',
    name: 'Tinte Esmeralda',
    rarity: 'raro',
    colorHex: '#22c55e',
    description: 'Pigmento herbal esmeralda para personalizar almacenes de base.',
    cost: { wood: 4, fiber: 3, gold: 18 },
  },
  {
    id: 'craft_dye_blue',
    dyeKey: 'dyeBlue',
    name: 'Tinte Zafiro',
    rarity: 'raro',
    colorHex: '#3b82f6',
    description: 'Extracto azul profundo para distinguir cofres de equipo o minerales.',
    cost: { stone: 4, coal: 1, gold: 20 },
  },
  {
    id: 'craft_dye_gold',
    dyeKey: 'dyeGold',
    name: 'Tinte Áureo',
    rarity: 'epico',
    colorHex: '#eab308',
    description: 'Laca dorada imperial para destacar cofres reales y tesoros.',
    cost: { wood: 4, coal: 2, gold: 35 },
  },
  {
    id: 'craft_dye_purple',
    dyeKey: 'dyePurple',
    name: 'Tinte Violeta',
    rarity: 'epico',
    colorHex: '#a855f7',
    description: 'Tinte arcano púrpura destilado para estantes y arcones místicos.',
    cost: { fiber: 4, coal: 2, gold: 35 },
  },
];


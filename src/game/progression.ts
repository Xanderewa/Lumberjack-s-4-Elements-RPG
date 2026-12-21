import {
  ArmorItem,
  ArtifactItem,
  BossDropKey,
  PlayerStats,
  SwordItem,
} from './types';

// ---------------------------------------------------------------------------
// 1. RARITY SYSTEM (Común, Raro, Épico, Legendario, Supremo)
// ---------------------------------------------------------------------------
export type ItemRarity = 'comun' | 'raro' | 'epico' | 'legendario' | 'supremo';

export interface RarityMeta {
  id: ItemRarity;
  label: string;
  order: number;
  textColor: string;
  borderColor: string;
  bgColor: string;
  badgeBg: string;
  glowColor: string;
}

export const RARITY_ORDER: ItemRarity[] = ['comun', 'raro', 'epico', 'legendario', 'supremo'];

export const RARITY_META: Record<ItemRarity, RarityMeta> = {
  comun: {
    id: 'comun',
    label: 'Común',
    order: 0,
    textColor: '#cbd5e1',
    borderColor: '#64748b',
    bgColor: 'rgba(51, 65, 85, 0.35)',
    badgeBg: 'rgba(71, 85, 105, 0.55)',
    glowColor: 'rgba(148, 163, 184, 0.25)',
  },
  raro: {
    id: 'raro',
    label: 'Raro',
    order: 1,
    textColor: '#60a5fa',
    borderColor: '#3b82f6',
    bgColor: 'rgba(30, 58, 138, 0.38)',
    badgeBg: 'rgba(37, 99, 235, 0.45)',
    glowColor: 'rgba(96, 165, 250, 0.38)',
  },
  epico: {
    id: 'epico',
    label: 'Épico',
    order: 2,
    textColor: '#c084fc',
    borderColor: '#a855f7',
    bgColor: 'rgba(88, 28, 135, 0.38)',
    badgeBg: 'rgba(147, 51, 234, 0.45)',
    glowColor: 'rgba(192, 132, 252, 0.42)',
  },
  legendario: {
    id: 'legendario',
    label: 'Legendario',
    order: 3,
    textColor: '#fbbf24',
    borderColor: '#d97706',
    bgColor: 'rgba(120, 53, 15, 0.42)',
    badgeBg: 'rgba(180, 83, 9, 0.5)',
    glowColor: 'rgba(251, 191, 36, 0.45)',
  },
  supremo: {
    id: 'supremo',
    label: 'Supremo',
    order: 4,
    textColor: '#fb7185',
    borderColor: '#e11d48',
    bgColor: 'rgba(136, 19, 55, 0.42)',
    badgeBg: 'rgba(190, 18, 60, 0.5)',
    glowColor: 'rgba(251, 113, 133, 0.5)',
  },
};

export function getSwordRarity(sword: Pick<SwordItem, 'tier' | 'isLegendary' | 'element'>): ItemRarity {
  if (sword.tier >= 14 || sword.element === 'imagination') return 'supremo';
  if (sword.tier >= 11 || sword.isLegendary) return 'legendario';
  if (sword.tier >= 7) return 'epico';
  if (sword.tier >= 3) return 'raro';
  return 'comun';
}

export function getArmorRarity(armor: Pick<ArmorItem, 'tier' | 'element'>): ItemRarity {
  if (armor.tier >= 6 || armor.element === 'imagination') return 'supremo';
  if (armor.tier >= 4) return 'legendario';
  if (armor.tier >= 3) return 'epico';
  if (armor.tier >= 2) return 'raro';
  return 'comun';
}

export function getToolRarity(tierIndex: number): ItemRarity {
  if (tierIndex >= 6) return 'supremo';
  if (tierIndex >= 4) return 'legendario';
  if (tierIndex >= 3) return 'epico';
  if (tierIndex >= 1) return 'raro';
  return 'comun';
}

export function getArtifactRarity(art: Pick<ArtifactItem, 'id' | 'craftCost'>): ItemRarity {
  if (art.id === 'dream_crown') return 'supremo';
  if (art.id === 'magma_core' || art.id === 'ice_heart' || art.id === 'soul_lantern') return 'legendario';
  if ((art.craftCost?.essence ?? 0) >= 8 || (art.craftCost?.gems ?? 0) >= 10) return 'epico';
  return 'raro';
}

// ---------------------------------------------------------------------------
// 2. EQUIPMENT DURABILITY SYSTEM (0..100, gentle penalty at 0, never soft-lock)
// ---------------------------------------------------------------------------
export const MAX_DURABILITY = 100;
export const BROKEN_EFFECT_MULT = 0.55;
export const WORN_THRESHOLD = 25;

export type ToolKey = 'axe' | 'pickaxe' | 'fishing_rod';

export function clampDurability(val: number): number {
  if (!Number.isFinite(val)) return MAX_DURABILITY;
  return Math.max(0, Math.min(MAX_DURABILITY, Math.round(val * 10) / 10));
}

export function getWeaponDurability(stats: PlayerStats, swordId: string): number {
  const val = stats.weaponDurability?.[swordId];
  return typeof val === 'number' ? clampDurability(val) : MAX_DURABILITY;
}

export function getArmorDurability(stats: PlayerStats, armorId: string | null | undefined): number {
  if (!armorId) return MAX_DURABILITY;
  const val = stats.armorDurability?.[armorId];
  return typeof val === 'number' ? clampDurability(val) : MAX_DURABILITY;
}

export function getToolDurability(stats: PlayerStats, tool: ToolKey): number {
  const val = stats.toolDurability?.[tool];
  return typeof val === 'number' ? clampDurability(val) : MAX_DURABILITY;
}

export function getDurabilityMultiplier(durability: number): number {
  if (durability <= 0) return BROKEN_EFFECT_MULT;
  if (durability <= WORN_THRESHOLD) return 0.85;
  return 1.0;
}

export function getDurabilityLabel(durability: number): { label: string; color: string } {
  if (durability <= 0) return { label: 'Dañado', color: '#f87171' };
  if (durability <= WORN_THRESHOLD) return { label: 'Desgastado', color: '#fbbf24' };
  return { label: 'Óptimo', color: '#4ade80' };
}

export function drainWeaponDurabilityInStats(stats: PlayerStats, swordId: string, amount: number): number {
  if (!stats.weaponDurability) stats.weaponDurability = {};
  const next = clampDurability(getWeaponDurability(stats, swordId) - Math.max(0, amount));
  stats.weaponDurability[swordId] = next;
  return next;
}

export function drainArmorDurabilityInStats(stats: PlayerStats, armorId: string, amount: number): number {
  if (!stats.armorDurability) stats.armorDurability = {};
  const next = clampDurability(getArmorDurability(stats, armorId) - Math.max(0, amount));
  stats.armorDurability[armorId] = next;
  return next;
}

export function drainToolDurabilityInStats(stats: PlayerStats, tool: ToolKey, amount: number): number {
  if (!stats.toolDurability) {
    stats.toolDurability = { axe: MAX_DURABILITY, pickaxe: MAX_DURABILITY, fishing_rod: MAX_DURABILITY };
  }
  const next = clampDurability(getToolDurability(stats, tool) - Math.max(0, amount));
  stats.toolDurability[tool] = next;
  return next;
}

export interface RepairCost {
  gold: number;
  iron?: number;
  wood?: number;
}

export function getRepairCost(currentDurability: number, rarity: ItemRarity): RepairCost {
  const missing = Math.max(0, MAX_DURABILITY - clampDurability(currentDurability));
  if (missing <= 0) return { gold: 0 };
  const mult = 1 + RARITY_META[rarity].order * 0.45;
  const gold = Math.max(5, Math.ceil((missing * 0.35) * mult));
  const iron = missing >= 35 && RARITY_META[rarity].order >= 1 ? Math.ceil((missing / 45) * Math.max(1, RARITY_META[rarity].order)) : 0;
  const wood = missing >= 25 && RARITY_META[rarity].order === 0 ? Math.ceil(missing / 30) : 0;
  return {
    gold,
    ...(iron > 0 ? { iron } : {}),
    ...(wood > 0 ? { wood } : {}),
  };
}

export function canAffordRepair(stats: PlayerStats, cost: RepairCost): boolean {
  if (stats.gold < cost.gold) return false;
  if (stats.iron < (cost.iron ?? 0)) return false;
  if (stats.wood < (cost.wood ?? 0)) return false;
  return true;
}

export function applyRepairToStats(
  stats: PlayerStats,
  category: 'weapon' | 'armor' | 'tool',
  id: string,
  rarity: ItemRarity
): { ok: boolean; nextStats: PlayerStats; cost: RepairCost } {
  const current =
    category === 'weapon'
      ? getWeaponDurability(stats, id)
      : category === 'armor'
        ? getArmorDurability(stats, id)
        : getToolDurability(stats, id as ToolKey);
  const cost = getRepairCost(current, rarity);
  if (current >= MAX_DURABILITY || !canAffordRepair(stats, cost)) {
    return { ok: false, nextStats: stats, cost };
  }
  const next: PlayerStats = {
    ...stats,
    gold: stats.gold - cost.gold,
    iron: stats.iron - (cost.iron ?? 0),
    wood: stats.wood - (cost.wood ?? 0),
    weaponDurability: { ...(stats.weaponDurability ?? {}) },
    armorDurability: { ...(stats.armorDurability ?? {}) },
    toolDurability: {
      axe: stats.toolDurability?.axe ?? MAX_DURABILITY,
      pickaxe: stats.toolDurability?.pickaxe ?? MAX_DURABILITY,
      fishing_rod: stats.toolDurability?.fishing_rod ?? MAX_DURABILITY,
    },
  };
  if (category === 'weapon') next.weaponDurability![id] = MAX_DURABILITY;
  else if (category === 'armor') next.armorDurability![id] = MAX_DURABILITY;
  else next.toolDurability![id as ToolKey] = MAX_DURABILITY;
  return { ok: true, nextStats: next, cost };
}

// ---------------------------------------------------------------------------
// 3. PROGRESSIVE SKILL TREE (Árbol de Habilidades)
// ---------------------------------------------------------------------------
export type SkillId = 'dash' | 'whirlwind' | 'magic' | 'ice_shield' | 'ultimate';

export interface SkillCost {
  minLevel: number;
  gold: number;
  essence?: number;
  dreamEssence?: number;
  bossDrop?: { key: BossDropKey; count: number };
}

export interface SkillTreeNodeDef {
  id: SkillId;
  name: string;
  keyBind: string;
  icon: string;
  rarity: ItemRarity;
  maxLevel: number;
  starterUnlocked: boolean;
  description: string;
  bonusPerLevelLabel: string;
  unlockCost: SkillCost;
  upgradeBaseGold: number;
  upgradeBaseEssence: number;
}

export const SKILL_TREE_DEFS: SkillTreeNodeDef[] = [
  {
    id: 'dash',
    name: 'Evasión Imperial',
    keyBind: 'Q',
    icon: '💨',
    rarity: 'comun',
    maxLevel: 5,
    starterUnlocked: true,
    description: 'Deslizamiento veloz que esquiva ataques enemigos y reposiciona en combate.',
    bonusPerLevelLabel: '-8% enfriamiento por nivel',
    unlockCost: { minLevel: 1, gold: 0 },
    upgradeBaseGold: 30,
    upgradeBaseEssence: 1,
  },
  {
    id: 'whirlwind',
    name: 'Torbellino de Acero',
    keyBind: 'E',
    icon: '🌀',
    rarity: 'raro',
    maxLevel: 5,
    starterUnlocked: false,
    description: 'Giro devastador de 360° que golpea a todos los enemigos cercanos.',
    bonusPerLevelLabel: '+16% daño y -7% enfriamiento por nivel',
    unlockCost: { minLevel: 2, gold: 25 },
    upgradeBaseGold: 45,
    upgradeBaseEssence: 1,
  },
  {
    id: 'magic',
    name: 'Descarga Arcana',
    keyBind: 'F',
    icon: '🔥',
    rarity: 'epico',
    maxLevel: 5,
    starterUnlocked: false,
    description: 'Proyectil elemental concentrado que perfora la guardia enemiga a distancia.',
    bonusPerLevelLabel: '+18% poder arcano y -6% enfriamiento por nivel',
    unlockCost: { minLevel: 3, gold: 50, essence: 2 },
    upgradeBaseGold: 65,
    upgradeBaseEssence: 2,
  },
  {
    id: 'ice_shield',
    name: 'Égida Glacial',
    keyBind: 'G',
    icon: '❄️',
    rarity: 'legendario',
    maxLevel: 5,
    starterUnlocked: false,
    description: 'Barrera rúnica de escarcha que absorbe impactos y ralentiza atacantes.',
    bonusPerLevelLabel: '+20% escudo y -7% enfriamiento por nivel',
    unlockCost: { minLevel: 5, gold: 90, essence: 4 },
    upgradeBaseGold: 95,
    upgradeBaseEssence: 3,
  },
  {
    id: 'ultimate',
    name: 'Cataclismo de Zan Dur',
    keyBind: 'R',
    icon: '⚡',
    rarity: 'supremo',
    maxLevel: 5,
    starterUnlocked: false,
    description: 'Invoca la furia de los 4 Elementos en una onda de choque imperial devastadora.',
    bonusPerLevelLabel: '+22% daño elemental y -8% enfriamiento por nivel',
    unlockCost: { minLevel: 8, gold: 150, essence: 6, dreamEssence: 2 },
    upgradeBaseGold: 140,
    upgradeBaseEssence: 5,
  },
];

export const DEFAULT_UNLOCKED_SKILLS: Record<string, number> = {
  dash: 1,
};

export function getSkillDef(skillId: SkillId): SkillTreeNodeDef {
  return SKILL_TREE_DEFS.find((s) => s.id === skillId) || SKILL_TREE_DEFS[0];
}

export function getSkillLevel(stats: PlayerStats, skillId: SkillId): number {
  const map = stats.unlockedSkills;
  if (!map) {
    return getSkillDef(skillId).starterUnlocked ? 1 : 0;
  }
  const lv = map[skillId];
  if (typeof lv === 'number' && lv >= 1) return Math.min(getSkillDef(skillId).maxLevel, Math.floor(lv));
  return 0;
}

export function isSkillUnlockedInStats(stats: PlayerStats, skillId: SkillId): boolean {
  return getSkillLevel(stats, skillId) >= 1;
}

export function getSkillPowerMult(stats: PlayerStats, skillId: SkillId): number {
  const lv = Math.max(1, getSkillLevel(stats, skillId));
  const step =
    skillId === 'ultimate' ? 0.22 :
    skillId === 'ice_shield' ? 0.20 :
    skillId === 'magic' ? 0.18 :
    skillId === 'whirlwind' ? 0.16 : 0.10;
  return 1 + (lv - 1) * step;
}

export function getSkillCooldownMult(stats: PlayerStats, skillId: SkillId): number {
  const lv = Math.max(1, getSkillLevel(stats, skillId));
  const step =
    skillId === 'dash' || skillId === 'ultimate' ? 0.08 :
    skillId === 'whirlwind' || skillId === 'ice_shield' ? 0.07 : 0.06;
  return Math.max(0.55, 1 - (lv - 1) * step);
}

export function getSkillUpgradeCost(skillId: SkillId, currentLevel: number): SkillCost {
  const def = getSkillDef(skillId);
  const nextLv = Math.max(2, currentLevel + 1);
  return {
    minLevel: def.unlockCost.minLevel + (nextLv - 1) * 2,
    gold: Math.round(def.upgradeBaseGold * Math.pow(1.45, nextLv - 2)),
    essence: Math.max(1, Math.round(def.upgradeBaseEssence * (nextLv - 1))),
    ...(skillId === 'ultimate' && nextLv >= 3 ? { dreamEssence: nextLv - 1 } : {}),
  };
}

export function canUnlockSkill(stats: PlayerStats, skillId: SkillId): { ok: boolean; reason?: string } {
  const def = getSkillDef(skillId);
  if (isSkillUnlockedInStats(stats, skillId)) return { ok: false, reason: 'Ya desbloqueada' };
  const cost = def.unlockCost;
  if (stats.level < cost.minLevel) return { ok: false, reason: `Requiere Nv.${cost.minLevel}` };
  if (stats.gold < cost.gold) return { ok: false, reason: `Faltan ${cost.gold - stats.gold} Oro` };
  if ((cost.essence ?? 0) > stats.magicEssence) {
    return { ok: false, reason: `Faltan ${(cost.essence ?? 0) - stats.magicEssence} Esencia` };
  }
  if ((cost.dreamEssence ?? 0) > (stats.dreamEssence ?? 0)) {
    return { ok: false, reason: `Faltan ${(cost.dreamEssence ?? 0) - (stats.dreamEssence ?? 0)} Esencia Onírica` };
  }
  return { ok: true };
}

export function unlockSkillInStats(stats: PlayerStats, skillId: SkillId): { ok: boolean; nextStats: PlayerStats; reason?: string } {
  const check = canUnlockSkill(stats, skillId);
  if (!check.ok) return { ok: false, nextStats: stats, reason: check.reason };
  const def = getSkillDef(skillId);
  const next: PlayerStats = {
    ...stats,
    gold: stats.gold - def.unlockCost.gold,
    magicEssence: stats.magicEssence - (def.unlockCost.essence ?? 0),
    dreamEssence: (stats.dreamEssence ?? 0) - (def.unlockCost.dreamEssence ?? 0),
    unlockedSkills: {
      ...(stats.unlockedSkills ?? { ...DEFAULT_UNLOCKED_SKILLS }),
      [skillId]: 1,
    },
  };
  return { ok: true, nextStats: next };
}

export function canUpgradeSkill(stats: PlayerStats, skillId: SkillId): { ok: boolean; cost: SkillCost; reason?: string } {
  const def = getSkillDef(skillId);
  const lv = getSkillLevel(stats, skillId);
  const cost = getSkillUpgradeCost(skillId, Math.max(1, lv));
  if (lv <= 0) return { ok: false, cost, reason: 'Bloqueada' };
  if (lv >= def.maxLevel) return { ok: false, cost, reason: 'Nivel máximo' };
  if (stats.level < cost.minLevel) return { ok: false, cost, reason: `Requiere Nv.${cost.minLevel}` };
  if (stats.gold < cost.gold) return { ok: false, cost, reason: `Faltan ${cost.gold - stats.gold} Oro` };
  if ((cost.essence ?? 0) > stats.magicEssence) {
    return { ok: false, cost, reason: `Faltan ${(cost.essence ?? 0) - stats.magicEssence} Esencia` };
  }
  if ((cost.dreamEssence ?? 0) > (stats.dreamEssence ?? 0)) {
    return { ok: false, cost, reason: `Faltan ${(cost.dreamEssence ?? 0) - (stats.dreamEssence ?? 0)} Esencia Onírica` };
  }
  return { ok: true, cost };
}

export function upgradeSkillInStats(stats: PlayerStats, skillId: SkillId): { ok: boolean; nextStats: PlayerStats; reason?: string } {
  const check = canUpgradeSkill(stats, skillId);
  if (!check.ok) return { ok: false, nextStats: stats, reason: check.reason };
  const lv = getSkillLevel(stats, skillId);
  const next: PlayerStats = {
    ...stats,
    gold: stats.gold - check.cost.gold,
    magicEssence: stats.magicEssence - (check.cost.essence ?? 0),
    dreamEssence: (stats.dreamEssence ?? 0) - (check.cost.dreamEssence ?? 0),
    unlockedSkills: {
      ...(stats.unlockedSkills ?? { ...DEFAULT_UNLOCKED_SKILLS }),
      [skillId]: lv + 1,
    },
  };
  return { ok: true, nextStats: next };
}

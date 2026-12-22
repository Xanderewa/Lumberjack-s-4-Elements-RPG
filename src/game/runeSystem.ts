import { ElementalStatus } from './combatSystem';
import { PlayerStats } from './types';

export type RuneId = 'fire' | 'ice' | 'storm' | 'void';

export interface RuneDef {
  id: RuneId;
  name: string;
  elementLabel: string;
  status: ElementalStatus;
  artUrl: string;
  color: string;
  description: string;
  baseAtqPct: number;
  baseDefPct: number;
  baseCritBonus: number;
  baseBossDmgPct: number;
  baseLifestealPct: number;
  upgradeCostBase: {
    gold: number;
    magicEssence: number;
    diamonds: number;
    stars: number;
  };
}

export const RUNE_DEFS: RuneDef[] = [
  {
    id: 'fire',
    name: 'Runa de Brasa',
    elementLabel: 'Fuego',
    status: 'burn',
    artUrl: '/assets/ai/rune_fire.jpg',
    color: '#fb923c',
    description: 'Graba llamas imperiales en tu hoja. Aplica Quemadura y potencia el ataque.',
    baseAtqPct: 0.12,
    baseDefPct: 0,
    baseCritBonus: 0.03,
    baseBossDmgPct: 0,
    baseLifestealPct: 0,
    upgradeCostBase: { gold: 120, magicEssence: 4, diamonds: 1, stars: 0 },
  },
  {
    id: 'ice',
    name: 'Runa Glacial',
    elementLabel: 'Hielo',
    status: 'freeze',
    artUrl: '/assets/ai/rune_ice.jpg',
    color: '#38bdf8',
    description: 'Escarcha protectora. Aplica Congelación y reduce el daño recibido.',
    baseAtqPct: 0.05,
    baseDefPct: 0.12,
    baseCritBonus: 0,
    baseBossDmgPct: 0,
    baseLifestealPct: 0,
    upgradeCostBase: { gold: 120, magicEssence: 4, diamonds: 1, stars: 0 },
  },
  {
    id: 'storm',
    name: 'Runa de Tormenta',
    elementLabel: 'Choque',
    status: 'shock',
    artUrl: '/assets/ai/rune_storm.jpg',
    color: '#a78bfa',
    description: 'Descargas relámpago al impactar. Aplica Choque y eleva el golpe crítico.',
    baseAtqPct: 0.08,
    baseDefPct: 0,
    baseCritBonus: 0.08,
    baseBossDmgPct: 0.04,
    baseLifestealPct: 0,
    upgradeCostBase: { gold: 150, magicEssence: 5, diamonds: 2, stars: 0 },
  },
  {
    id: 'void',
    name: 'Runa del Vacío',
    elementLabel: 'Veneno / Vacío',
    status: 'poison',
    artUrl: '/assets/ai/rune_void.jpg',
    color: '#34d399',
    description: 'Esencia corrupta. Aplica Veneno, daño extra a jefes y robo de vida.',
    baseAtqPct: 0.08,
    baseDefPct: 0,
    baseCritBonus: 0.04,
    baseBossDmgPct: 0.15,
    baseLifestealPct: 0.03,
    upgradeCostBase: { gold: 190, magicEssence: 6, diamonds: 2, stars: 1 },
  },
];

export const MAX_RUNE_RANK = 5;

export function getRuneRank(stats: PlayerStats, runeId: RuneId): number {
  return Math.max(0, Math.min(MAX_RUNE_RANK, stats.runeRanks?.[runeId] || 0));
}

export function getRuneUpgradeCost(rune: RuneDef, currentRank: number) {
  const mult = Math.max(1, currentRank + 1);
  return {
    gold: rune.upgradeCostBase.gold * mult,
    magicEssence: rune.upgradeCostBase.magicEssence * mult,
    diamonds: rune.upgradeCostBase.diamonds + (currentRank >= 2 ? 1 : 0),
    stars: rune.upgradeCostBase.stars + (currentRank >= 3 ? 1 : 0),
  };
}

export function canUpgradeRune(stats: PlayerStats, runeId: RuneId): boolean {
  const rune = RUNE_DEFS.find((r) => r.id === runeId);
  if (!rune) return false;
  const rank = getRuneRank(stats, runeId);
  if (rank >= MAX_RUNE_RANK) return false;
  const c = getRuneUpgradeCost(rune, rank);
  return (
    stats.gold >= c.gold &&
    (stats.magicEssence || 0) >= c.magicEssence &&
    (stats.diamonds || 0) >= c.diamonds &&
    (stats.stars || 0) >= c.stars
  );
}

export function upgradeRuneInStats(
  stats: PlayerStats,
  runeId: RuneId
): { stats: PlayerStats; ok: boolean; newRank: number } {
  const rune = RUNE_DEFS.find((r) => r.id === runeId);
  if (!rune || !canUpgradeRune(stats, runeId)) {
    return { stats, ok: false, newRank: getRuneRank(stats, runeId) };
  }
  const rank = getRuneRank(stats, runeId);
  const c = getRuneUpgradeCost(rune, rank);
  const newRank = rank + 1;
  return {
    stats: {
      ...stats,
      gold: stats.gold - c.gold,
      magicEssence: (stats.magicEssence || 0) - c.magicEssence,
      diamonds: (stats.diamonds || 0) - c.diamonds,
      stars: (stats.stars || 0) - c.stars,
      runeRanks: { ...(stats.runeRanks || {}), [runeId]: newRank },
      equippedRuneId: stats.equippedRuneId || runeId,
    },
    ok: true,
    newRank,
  };
}

export function getActiveRuneBonuses(stats: PlayerStats): {
  rune: RuneDef | null;
  rank: number;
  atqMult: number;
  defMult: number;
  bossDmgMult: number;
  lifestealPct: number;
  element: ElementalStatus | null;
} {
  const id = stats.equippedRuneId as RuneId | null | undefined;
  if (!id) {
    return { rune: null, rank: 0, atqMult: 1, defMult: 1, bossDmgMult: 1, lifestealPct: 0, element: null };
  }
  const rune = RUNE_DEFS.find((r) => r.id === id);
  const rank = rune ? Math.max(1, getRuneRank(stats, id)) : 0;
  if (!rune || rank <= 0) {
    return { rune: null, rank: 0, atqMult: 1, defMult: 1, bossDmgMult: 1, lifestealPct: 0, element: null };
  }
  const scale = 1 + (rank - 1) * 0.25;
  return {
    rune,
    rank,
    atqMult: 1 + rune.baseAtqPct * scale,
    defMult: 1 + rune.baseDefPct * scale,
    bossDmgMult: 1 + rune.baseBossDmgPct * scale,
    lifestealPct: rune.baseLifestealPct * scale,
    element: rune.status,
  };
}

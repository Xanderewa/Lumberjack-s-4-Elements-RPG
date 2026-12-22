import { PlayerStats } from './types';

export interface BountyDef {
  id: 'daily_kills' | 'daily_gather' | 'daily_cook';
  title: string;
  description: string;
  icon: string;
  target: number;
  reward: { gold: number; diamonds: number; stars: number; xp: number };
}

export const DAILY_BOUNTIES: BountyDef[] = [
  {
    id: 'daily_kills',
    title: 'Purga de Frontera',
    description: 'Derrota criaturas o saqueadores en cualquier región.',
    icon: '⚔️',
    target: 8,
    reward: { gold: 180, diamonds: 2, stars: 1, xp: 140 },
  },
  {
    id: 'daily_gather',
    title: 'Suministro Imperial',
    description: 'Tala árboles o pica vetas de mineral.',
    icon: '🪓',
    target: 6,
    reward: { gold: 140, diamonds: 2, stars: 0, xp: 110 },
  },
  {
    id: 'daily_cook',
    title: 'Banquete de Campaña',
    description: 'Cocina platos o infusiones en la Hoguera.',
    icon: '🍲',
    target: 2,
    reward: { gold: 120, diamonds: 1, stars: 1, xp: 95 },
  },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  target: number;
  getValue: (stats: PlayerStats) => number;
  reward: { gold: number; diamonds: number; stars: number };
}

export const IMPERIAL_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_blood',
    title: 'Primer Corte',
    description: 'Derrota a 5 enemigos.',
    icon: '🗡️',
    target: 5,
    getValue: (s) => s.enemiesDefeated || 0,
    reward: { gold: 80, diamonds: 1, stars: 0 },
  },
  {
    id: 'ach_lumberjack',
    title: 'Maestro del Bosque',
    description: 'Tala 25 árboles.',
    icon: '🌲',
    target: 25,
    getValue: (s) => s.treesFelled || 0,
    reward: { gold: 110, diamonds: 2, stars: 0 },
  },
  {
    id: 'ach_chef',
    title: 'Chef Imperial',
    description: 'Cocina 5 raciones en la Hoguera.',
    icon: '👨‍🍳',
    target: 5,
    getValue: (s) => s.dishesCooked || 0,
    reward: { gold: 150, diamonds: 2, stars: 1 },
  },
  {
    id: 'ach_runemaster',
    title: 'Señor de las Runas',
    description: 'Inscribe o mejora cualquier runa elemental.',
    icon: '🔮',
    target: 1,
    getValue: (s) => Object.values(s.runeRanks || {}).reduce((a, b) => a + b, 0),
    reward: { gold: 160, diamonds: 3, stars: 1 },
  },
  {
    id: 'ach_bestiary',
    title: 'Erudito del Códice',
    description: 'Registra 20 cacerías totales en el Bestiario.',
    icon: '📖',
    target: 20,
    getValue: (s) => Object.values(s.bestiaryKills || {}).reduce((a, b) => a + b, 0),
    reward: { gold: 220, diamonds: 4, stars: 2 },
  },
  {
    id: 'ach_boss_slayer',
    title: 'Matador de Titanes',
    description: 'Derrota a 3 jefes elementales.',
    icon: '👑',
    target: 3,
    getValue: (s) => Object.values(s.dungeonsCleared || {}).filter(Boolean).length,
    reward: { gold: 320, diamonds: 5, stars: 3 },
  },
  {
    id: 'ach_anarchic',
    title: 'Conquistador Anárquico',
    description: 'Alcanza nivel 15 en tu aventura.',
    icon: '🔥',
    target: 15,
    getValue: (s) => s.level || 1,
    reward: { gold: 400, diamonds: 6, stars: 3 },
  },
  {
    id: 'ach_legend',
    title: 'Leyenda de Zan Dur',
    description: 'Alcanza nivel 50 y forja tu legado.',
    icon: '⭐',
    target: 50,
    getValue: (s) => s.level || 1,
    reward: { gold: 900, diamonds: 15, stars: 8 },
  },
];

export const COMPANION_INFO = [
  {
    id: 'wolf' as const,
    name: 'Lobo de Ceniza',
    role: 'Combate Cuerpo a Cuerpo',
    artUrl: '/assets/ai/companion_wolf.jpg',
    description: 'Se lanza contra enemigos cercanos cada 1.75s infligiendo daño escalado con tu nivel.',
    color: '#fbbf24',
  },
  {
    id: 'fairy' as const,
    name: 'Hada Astral',
    role: 'Curación y Soporte',
    artUrl: '/assets/ai/companion_fairy.jpg',
    description: 'Restaura automáticamente 4% de tu vida máxima cada 2.6s durante el combate.',
    color: '#38bdf8',
  },
];

export function getTodayKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function ensureGuildDailyReset(stats: PlayerStats, nowMs = Date.now()): PlayerStats {
  const today = getTodayKey(nowMs);
  if (stats.guildDayKey === today) return stats;
  return {
    ...stats,
    guildDayKey: today,
    guildProgress: { daily_kills: 0, daily_gather: 0, daily_cook: 0 },
    guildClaimed: {},
  };
}

export function claimBountyReward(
  stats: PlayerStats,
  bountyId: BountyDef['id']
): { stats: PlayerStats; claimed: boolean; xp: number } {
  const def = DAILY_BOUNTIES.find((b) => b.id === bountyId);
  if (!def) return { stats, claimed: false, xp: 0 };
  const val = stats.guildProgress?.[bountyId] || 0;
  if (val < def.target || stats.guildClaimed?.[bountyId]) return { stats, claimed: false, xp: 0 };

  return {
    stats: {
      ...stats,
      gold: stats.gold + def.reward.gold,
      diamonds: (stats.diamonds || 0) + def.reward.diamonds,
      stars: (stats.stars || 0) + def.reward.stars,
      guildClaimed: { ...(stats.guildClaimed || {}), [bountyId]: true },
    },
    claimed: true,
    xp: def.reward.xp,
  };
}

export function claimAchievementReward(
  stats: PlayerStats,
  achId: string
): { stats: PlayerStats; claimed: boolean } {
  const def = IMPERIAL_ACHIEVEMENTS.find((a) => a.id === achId);
  if (!def) return { stats, claimed: false };
  const val = def.getValue(stats);
  if (val < def.target || stats.achievementsClaimed?.[achId]) return { stats, claimed: false };

  return {
    stats: {
      ...stats,
      gold: stats.gold + def.reward.gold,
      diamonds: (stats.diamonds || 0) + def.reward.diamonds,
      stars: (stats.stars || 0) + def.reward.stars,
      achievementsClaimed: { ...(stats.achievementsClaimed || {}), [achId]: true },
    },
    claimed: true,
  };
}

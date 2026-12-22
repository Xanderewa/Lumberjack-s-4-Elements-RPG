import { PlayerStats } from './types';

export interface BestiaryEntry {
  id: string;
  name: string;
  subtitle: string;
  artUrl: string;
  isBoss: boolean;
  zone: string;
  weakness: string;
  description: string;
  matchTypes: string[];
  tiers: [number, number, number];
  rewardPerTier: { gold: number; diamonds: number; stars: number };
}

export const BESTIARY_ENTRIES: BestiaryEntry[] = [
  {
    id: 'wolf',
    name: 'Lobo de Ceniza',
    subtitle: 'Depredador Veloz',
    artUrl: '/assets/ai/mob_wolf.jpg',
    isBoss: false,
    zone: 'Bosques de Shy Wu Zar',
    weakness: 'Fuego',
    description: 'Caza en manada al caer la noche. Fuente fiable de carne salvaje.',
    matchTypes: ['wolf', 'alpha_wolf', 'hound'],
    tiers: [1, 5, 15],
    rewardPerTier: { gold: 45, diamonds: 1, stars: 0 },
  },
  {
    id: 'goblin',
    name: 'Goblin Saqueador',
    subtitle: 'Bandido de Senderos',
    artUrl: '/assets/ai/mob_goblin.jpg',
    isBoss: false,
    zone: 'Bastión de Hierro & Bosques',
    weakness: 'Choque',
    description: 'Astuto ladrón armado con dagas oxidadas. Suele portar oro y bayas.',
    matchTypes: ['goblin', 'raider', 'bandit', 'orc'],
    tiers: [1, 5, 15],
    rewardPerTier: { gold: 50, diamonds: 1, stars: 0 },
  },
  {
    id: 'spider',
    name: 'Araña Umbría',
    subtitle: 'Acechadora Venenosa',
    artUrl: '/assets/ai/mob_spider.jpg',
    isBoss: false,
    zone: 'Mina Subterránea & Mansión',
    weakness: 'Fuego / Explosión',
    description: 'Escupe telarañas pegajosas para frenar a sus presas antes de atacar.',
    matchTypes: ['spider', 'shadow_spider'],
    tiers: [1, 5, 15],
    rewardPerTier: { gold: 60, diamonds: 1, stars: 0 },
  },
  {
    id: 'specter',
    name: 'Espectro de la Mansión',
    subtitle: 'Espíritu Errante',
    artUrl: '/assets/ai/mob_specter.jpg',
    isBoss: false,
    zone: 'Mansión Vieja',
    weakness: 'Choque / Quebradura',
    description: 'Guardián encapuchado que ronda los pasillos brumosos con su farol pálido.',
    matchTypes: ['witch', 'skeleton', 'ghost', 'wraith', 'zombie', 'mansion_specter'],
    tiers: [1, 5, 15],
    rewardPerTier: { gold: 75, diamonds: 2, stars: 1 },
  },
  {
    id: 'magma_golem',
    name: 'Gólem de Magma',
    subtitle: 'Coloso Volcánico',
    artUrl: '/assets/ai/boss_magma.jpg',
    isBoss: true,
    zone: 'Portal de Lava',
    weakness: 'Hielo / Vapor',
    description: 'Forjado en basalto fundido; genera ondas expansivas en el suelo.',
    matchTypes: ['magma_golem', 'golem'],
    tiers: [1, 3, 6],
    rewardPerTier: { gold: 180, diamonds: 3, stars: 1 },
  },
  {
    id: 'fire_wyrm',
    name: 'Wyrm de Fuego',
    subtitle: 'Dragón Ancestral',
    artUrl: '/assets/ai/boss_wyrm.jpg',
    isBoss: true,
    zone: 'Reino de Fuego & Tierras Infernales',
    weakness: 'Hielo / Vapor',
    description: 'Aliento ígneo y escamas de bronce. Protege valiosas escamas de ascua.',
    matchTypes: ['fire_wyrm', 'dragon'],
    tiers: [1, 3, 6],
    rewardPerTier: { gold: 220, diamonds: 4, stars: 2 },
  },
  {
    id: 'ice_boss',
    name: 'Guardián Glacial',
    subtitle: 'Caballero de Escarcha',
    artUrl: '/assets/ai/boss_ice.jpg',
    isBoss: true,
    zone: 'Santuario de Hielo',
    weakness: 'Fuego / Vapor',
    description: 'Armadura cristalina capaz de desatar tormentas heladas en área.',
    matchTypes: ['ice_boss', 'frost_knight', 'yeti'],
    tiers: [1, 3, 6],
    rewardPerTier: { gold: 210, diamonds: 4, stars: 2 },
  },
  {
    id: 'prism_chimera',
    name: 'Quimera Prismática',
    subtitle: 'Bestia Onírica',
    artUrl: '/assets/ai/boss_chimera.jpg',
    isBoss: true,
    zone: 'Reino de la Imaginación',
    weakness: 'Corrosión',
    description: 'Criatura arcana de cristal violeta y melena dorada que distorsiona el aire.',
    matchTypes: ['prism_chimera', 'chimera'],
    tiers: [1, 3, 6],
    rewardPerTier: { gold: 240, diamonds: 5, stars: 2 },
  },
  {
    id: 'lich_king',
    name: 'Rey Liche',
    subtitle: 'Soberano de las Criptas',
    artUrl: '/assets/ai/boss_lich.jpg',
    isBoss: true,
    zone: 'Cámara Infernal (Piso 5)',
    weakness: 'Fuego / Explosión',
    description: 'Monarca esquelético con corona de bronce y magia espectral.',
    matchTypes: ['lich', 'lich_king'],
    tiers: [1, 3, 5],
    rewardPerTier: { gold: 280, diamonds: 5, stars: 2 },
  },
  {
    id: 'cosmic_void',
    name: 'Señor del Vacío Cósmico',
    subtitle: 'Jefe Supremo (Nv.100)',
    artUrl: '/assets/ai/boss_void.jpg',
    isBoss: true,
    zone: 'Vacío Cósmico',
    weakness: 'Reacciones Elementales',
    description: 'Entidad estelar de obsidiana que custodia los secretos finales de Zan Dur.',
    matchTypes: ['cosmic_boss', 'void_lord'],
    tiers: [1, 2, 4],
    rewardPerTier: { gold: 500, diamonds: 10, stars: 5 },
  },
];

export function matchBestiaryEntryId(enemyType: string): string | null {
  const norm = (enemyType || '').toLowerCase();
  for (const entry of BESTIARY_ENTRIES) {
    if (entry.matchTypes.some((t) => norm === t)) {
      return entry.id;
    }
  }
  for (const entry of BESTIARY_ENTRIES) {
    if (entry.matchTypes.some((t) => norm.includes(t))) {
      return entry.id;
    }
  }
  return null;
}

export function getBestiaryProgress(
  killsMap: Record<string, number> | undefined,
  claimedMap: Record<string, number> | undefined,
  entry: BestiaryEntry
): {
  kills: number;
  claimedTiers: number;
  unlockedTiers: number;
  canClaim: boolean;
  nextTarget: number;
} {
  const kills = Math.max(0, killsMap?.[entry.id] || 0);
  const claimedTiers = Math.max(0, Math.min(3, claimedMap?.[entry.id] || 0));
  const unlockedTiers = entry.tiers.filter((req) => kills >= req).length;
  const nextTarget = unlockedTiers >= 3 ? entry.tiers[2] : entry.tiers[unlockedTiers];
  return {
    kills,
    claimedTiers,
    unlockedTiers,
    canClaim: unlockedTiers > claimedTiers,
    nextTarget,
  };
}

export function claimBestiaryTierReward(
  stats: PlayerStats,
  entryId: string
): { stats: PlayerStats; claimed: boolean; gold: number; diamonds: number; stars: number } {
  const entry = BESTIARY_ENTRIES.find((e) => e.id === entryId);
  if (!entry) return { stats, claimed: false, gold: 0, diamonds: 0, stars: 0 };

  const progress = getBestiaryProgress(stats.bestiaryKills, stats.bestiaryClaimed, entry);
  if (!progress.canClaim) return { stats, claimed: false, gold: 0, diamonds: 0, stars: 0 };

  const nextClaimed = { ...(stats.bestiaryClaimed || {}), [entryId]: progress.claimedTiers + 1 };
  const r = entry.rewardPerTier;
  return {
    stats: {
      ...stats,
      gold: stats.gold + r.gold,
      diamonds: (stats.diamonds || 0) + r.diamonds,
      stars: (stats.stars || 0) + r.stars,
      bestiaryClaimed: nextClaimed,
    },
    claimed: true,
    gold: r.gold,
    diamonds: r.diamonds,
    stars: r.stars,
  };
}

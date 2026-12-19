import { DifficultyMode, EnemyConfig, DungeonId } from './types';
import { applyDifficultyToEnemy } from './rules';

// Continent Scale: Shy Wu Zar = 50km x 50km (100 x 100 chunks, each chunk = 500m x 500m = 768x768 game px)
export const SHY_CHUNK_TILES = 16;
export const SHY_TILE_SIZE = 48;
export const SHY_CHUNK_SIZE = SHY_CHUNK_TILES * SHY_TILE_SIZE; // 768 px
export const SHY_CHUNK_KM = 0.5; // 500m per chunk
export const SHY_HALF_CHUNKS = 50; // cx, cy in [-50, 49] => 100 x 100 = 50km x 50km!
export const SHY_WORLD_KM = SHY_HALF_CHUNKS * 2 * SHY_CHUNK_KM; // 50 km
export const COSMIC_VOID_REQUIRED_LEVEL = 100;

export type ShyBiome =
  | 'emerald_village'
  | 'sakura_village'
  | 'bamboo_village'
  | 'jade_port'
  | 'imperial_palace'
  | 'red_castle'
  | 'frost_citadel'
  | 'mage_tower'
  | 'meadow_plains'
  | 'sword_forest'
  | 'stone_highlands'
  | 'demon_wastes'
  | 'amber_oasis';

export type ShyPropKind =
  | 'house'
  | 'market_stall'
  | 'potion_stall'
  | 'altar'
  | 'gacha_altar'
  | 'garden'
  | 'castle_gate'
  | 'lantern'
  | 'tree_oak'
  | 'tree_sakura'
  | 'tree_bamboo'
  | 'stone_pillar'
  | 'villager'
  | 'fountain'
  | 'well'
  | 'bench'
  | 'fence'
  | 'cart'
  | 'signpost'
  | 'crates'
  | 'shrine'
  | 'flower_patch'
  | 'rock';

export interface ShyVillagerInfo {
  name: string;
  role: 'blacksmith' | 'merchant' | 'alchemist' | 'farmer' | 'monk' | 'guard' | 'scholar';
  color: string;
  dialogue: string;
}

export interface ShyProp {
  id: string;
  kind: ShyPropKind;
  x: number; // world px
  y: number; // world px
  rotation: number;
  scale: number;
  collisionRadius: number;
  halfW?: number; // AABB half width in game px for rectangular solid structures
  halfD?: number; // AABB half depth in game px
  houseStyle?: 'oak' | 'brick' | 'sakura' | 'stone' | 'bamboo';
  color?: string;
  label?: string;
  villager?: ShyVillagerInfo;
}

export interface ShyChunkData {
  key: string;
  cx: number;
  cy: number;
  biome: ShyBiome;
  originX: number;
  originY: number;
  hasRoadNS: boolean;
  hasRoadEW: boolean;
  isSafeZone: boolean;
  landmarkName?: string;
  props: ShyProp[];
  enemySpawns: Array<{ config: EnemyConfig; x: number; y: number }>;
}

export interface ContinentPoi {
  id: string;
  name: string;
  subtitle: string;
  kind: 'village' | 'castle' | 'market' | 'dungeon' | 'altar' | 'cosmic_void' | 'tower' | 'secret';
  cx: number;
  cy: number;
  x: number; // world px
  y: number; // world px
  kmX: number; // 0..50 km
  kmY: number; // 0..50 km
  icon: string;
  color: string;
  recommendedLevel: number;
  targetRealm?: DungeonId;
  hasMarket?: boolean;
  hasPotionStall?: boolean;
  isEnterableCastle?: boolean;
}

export const SHY_BIOME_META: Record<
  ShyBiome,
  { name: string; icon: string; groundColor: number; mapColor: string; accent: string }
> = {
  emerald_village: { name: 'Aldea Esmeralda', icon: '🏡', groundColor: 0x3b7a45, mapColor: '#22c55e', accent: '#facc15' },
  sakura_village: { name: 'Aldea de los Cerezos', icon: '🌸', groundColor: 0x4f8454, mapColor: '#f472b6', accent: '#fbcfe8' },
  bamboo_village: { name: 'Villa del Bambú', icon: '🎋', groundColor: 0x386e42, mapColor: '#10b981', accent: '#86efac' },
  jade_port: { name: 'Puerto de Jade', icon: '⚓', groundColor: 0x3c7d63, mapColor: '#14b8a6', accent: '#5eead4' },
  imperial_palace: { name: 'Palacio Imperial Shy Wu Zar', icon: '🏯', groundColor: 0x57534e, mapColor: '#f59e0b', accent: '#fde047' },
  red_castle: { name: 'Fortaleza del Dragón Rojo', icon: '🏰', groundColor: 0x5c3631, mapColor: '#ef4444', accent: '#fca5a5' },
  frost_citadel: { name: 'Ciudadela de Hielo', icon: '❄️', groundColor: 0x64748b, mapColor: '#38bdf8', accent: '#bae6fd' },
  mage_tower: { name: 'Torre de los Magos', icon: '🗼', groundColor: 0x4c4270, mapColor: '#a855f7', accent: '#d8b4fe' },
  meadow_plains: { name: 'Praderas de Shy Wu Zar', icon: '🌿', groundColor: 0x3f7a44, mapColor: '#367c44', accent: '#86efac' },
  sword_forest: { name: 'Bosque de las Espadas', icon: '⚔️', groundColor: 0x2d5e37, mapColor: '#1e4d2b', accent: '#4ade80' },
  stone_highlands: { name: 'Altiplano de Piedra', icon: '⛰️', groundColor: 0x52525b, mapColor: '#64748b', accent: '#cbd5e1' },
  demon_wastes: { name: 'Tierras de Demonios', icon: '😈', groundColor: 0x472830, mapColor: '#7f1d1d', accent: '#f87171' },
  amber_oasis: { name: 'Oasis de Ámbar', icon: '🏜️', groundColor: 0x927042, mapColor: '#d97706', accent: '#fde68a' },
};

function hash2D(cx: number, cy: number, salt = 0): number {
  let n = Math.imul(cx, 374761393) + Math.imul(cy, 668265263) + Math.imul(salt, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function shyChunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToShyChunk(x: number, y: number): { cx: number; cy: number } {
  return {
    cx: Math.floor(x / SHY_CHUNK_SIZE),
    cy: Math.floor(y / SHY_CHUNK_SIZE),
  };
}

export function worldPxToKm(x: number, y: number): { kmX: number; kmY: number } {
  const cx = x / SHY_CHUNK_SIZE;
  const cy = y / SHY_CHUNK_SIZE;
  return {
    kmX: Math.max(0, Math.min(SHY_WORLD_KM, (cx + SHY_HALF_CHUNKS) * SHY_CHUNK_KM)),
    kmY: Math.max(0, Math.min(SHY_WORLD_KM, (cy + SHY_HALF_CHUNKS) * SHY_CHUNK_KM)),
  };
}

export function kmToWorldPx(kmX: number, kmY: number): { x: number; y: number } {
  const cx = kmX / SHY_CHUNK_KM - SHY_HALF_CHUNKS;
  const cy = kmY / SHY_CHUNK_KM - SHY_HALF_CHUNKS;
  return {
    x: cx * SHY_CHUNK_SIZE,
    y: cy * SHY_CHUNK_SIZE,
  };
}

export function getCosmicVoidStatus(level: number): { unlocked: boolean; requiredLevel: number; remaining: number } {
  return {
    unlocked: level >= COSMIC_VOID_REQUIRED_LEVEL,
    requiredLevel: COSMIC_VOID_REQUIRED_LEVEL,
    remaining: Math.max(0, COSMIC_VOID_REQUIRED_LEVEL - level),
  };
}

// Major handcrafted continent landmarks spanning the 50x50 km continent Shy Wu Zar
export const SHY_CONTINENT_POIS: ContinentPoi[] = [
  {
    id: 'poi_spawn',
    name: 'Aldea Esmeralda',
    subtitle: 'Capital Inicial · Altar, Casas, Jardines, Mercado y Pociones',
    kind: 'village',
    cx: 0,
    cy: 0,
    x: SHY_CHUNK_SIZE * 0.5,
    y: SHY_CHUNK_SIZE * 0.5,
    kmX: 25.0,
    kmY: 25.0,
    icon: '🏡',
    color: '#22c55e',
    recommendedLevel: 1,
    hasMarket: true,
    hasPotionStall: true,
  },
  {
    id: 'poi_imperial_palace',
    name: 'Palacio Imperial Shy Wu Zar',
    subtitle: 'Castillo Enterable · Misiones Secretas, Pasillos y Vacío Cósmico',
    kind: 'castle',
    cx: 1,
    cy: -1,
    x: 1.5 * SHY_CHUNK_SIZE,
    y: -0.5 * SHY_CHUNK_SIZE,
    kmX: 25.5,
    kmY: 24.5,
    icon: '🏯',
    color: '#f59e0b',
    recommendedLevel: 8,
    targetRealm: 'castle_interior',
    isEnterableCastle: true,
  },
  {
    id: 'poi_cosmic_void',
    name: 'Vacío Cósmico (Subterráneo)',
    subtitle: 'Bloqueado hasta Nivel 100 · Acceso desde la cripta del Palacio',
    kind: 'cosmic_void',
    cx: 1,
    cy: -1,
    x: 1.5 * SHY_CHUNK_SIZE,
    y: -0.5 * SHY_CHUNK_SIZE + 80,
    kmX: 25.55,
    kmY: 24.35,
    icon: '🌌',
    color: '#c084fc',
    recommendedLevel: 100,
    targetRealm: 'cosmic_void',
  },
  {
    id: 'poi_sakura_village',
    name: 'Aldea de los Cerezos',
    subtitle: 'Aldea Oriental · Puesto de Pociones y Mercado de Seda',
    kind: 'village',
    cx: 2,
    cy: 0,
    x: 2.5 * SHY_CHUNK_SIZE,
    y: 0.5 * SHY_CHUNK_SIZE,
    kmX: 26.0,
    kmY: 25.0,
    icon: '🌸',
    color: '#f472b6',
    recommendedLevel: 5,
    hasMarket: true,
    hasPotionStall: true,
  },
  {
    id: 'poi_bamboo_village',
    name: 'Villa del Bambú',
    subtitle: 'Dojo Marcial · Herreros y Maestros de Espada',
    kind: 'village',
    cx: -2,
    cy: 0,
    x: -1.5 * SHY_CHUNK_SIZE,
    y: 0.5 * SHY_CHUNK_SIZE,
    kmX: 24.0,
    kmY: 25.0,
    icon: '🎋',
    color: '#10b981',
    recommendedLevel: 4,
    hasMarket: true,
    hasPotionStall: true,
  },
  {
    id: 'poi_jade_port',
    name: 'Puerto de Jade',
    subtitle: 'Gran Mercado de Intercambio del Sur',
    kind: 'market',
    cx: 0,
    cy: 3,
    x: 0.5 * SHY_CHUNK_SIZE,
    y: 3.5 * SHY_CHUNK_SIZE,
    kmX: 25.0,
    kmY: 26.5,
    icon: '⚓',
    color: '#14b8a6',
    recommendedLevel: 10,
    hasMarket: true,
    hasPotionStall: true,
  },
  {
    id: 'poi_mage_tower',
    name: 'Torre de los Magos',
    subtitle: 'Gremio Arcano · Pergaminos y Altares de Maná',
    kind: 'tower',
    cx: 0,
    cy: -4,
    x: 0.5 * SHY_CHUNK_SIZE,
    y: -3.5 * SHY_CHUNK_SIZE,
    kmX: 25.0,
    kmY: 23.0,
    icon: '🗼',
    color: '#a855f7',
    recommendedLevel: 18,
    hasPotionStall: true,
  },
  {
    id: 'poi_red_castle',
    name: 'Fortaleza del Dragón Rojo',
    subtitle: 'Castillo del Este · Pasillos de Lava y Reliquias',
    kind: 'castle',
    cx: 6,
    cy: 2,
    x: 6.5 * SHY_CHUNK_SIZE,
    y: 2.5 * SHY_CHUNK_SIZE,
    kmX: 28.0,
    kmY: 26.0,
    icon: '🏰',
    color: '#ef4444',
    recommendedLevel: 32,
    targetRealm: 'castle_interior',
    isEnterableCastle: true,
  },
  {
    id: 'poi_frost_citadel',
    name: 'Ciudadela de Hielo',
    subtitle: 'Bastión del Norte · Secretos Helados y Armaduras',
    kind: 'castle',
    cx: -5,
    cy: -6,
    x: -4.5 * SHY_CHUNK_SIZE,
    y: -5.5 * SHY_CHUNK_SIZE,
    kmX: 22.5,
    kmY: 22.0,
    icon: '❄️',
    color: '#38bdf8',
    recommendedLevel: 40,
    targetRealm: 'castle_interior',
    isEnterableCastle: true,
  },
  {
    id: 'poi_amber_oasis',
    name: 'Oasis de Ámbar',
    subtitle: 'Puesto Comercial del Desierto Occidental',
    kind: 'village',
    cx: -14,
    cy: 12,
    x: -13.5 * SHY_CHUNK_SIZE,
    y: 12.5 * SHY_CHUNK_SIZE,
    kmX: 18.0,
    kmY: 31.0,
    icon: '🏜️',
    color: '#f59e0b',
    recommendedLevel: 26,
    hasMarket: true,
    hasPotionStall: true,
  },
  {
    id: 'poi_iron_citadel',
    name: 'Bastión del Acero',
    subtitle: 'Capital de los Herreros del Norte Lejano',
    kind: 'village',
    cx: 18,
    cy: -22,
    x: 18.5 * SHY_CHUNK_SIZE,
    y: -21.5 * SHY_CHUNK_SIZE,
    kmX: 34.0,
    kmY: 14.0,
    icon: '⚒️',
    color: '#94a3b8',
    recommendedLevel: 55,
    hasMarket: true,
    hasPotionStall: true,
  },
  {
    id: 'poi_demon_frontier',
    name: 'Frontera Demoníaca',
    subtitle: 'Tierras de Demonios · Nivel Extremo',
    kind: 'dungeon',
    cx: 30,
    cy: -28,
    x: 30.5 * SHY_CHUNK_SIZE,
    y: -27.5 * SHY_CHUNK_SIZE,
    kmX: 40.0,
    kmY: 11.0,
    icon: '😈',
    color: '#dc2626',
    recommendedLevel: 72,
    targetRealm: 'infernal_lands',
  },
  {
    id: 'poi_secret_grove',
    name: 'Santuario Oculto del Alba',
    subtitle: 'Altar Secreto en las Montañas del Sur',
    kind: 'secret',
    cx: -24,
    cy: 26,
    x: -23.5 * SHY_CHUNK_SIZE,
    y: 26.5 * SHY_CHUNK_SIZE,
    kmX: 13.0,
    kmY: 38.0,
    icon: '✨',
    color: '#e879f9',
    recommendedLevel: 48,
  },
  {
    id: 'poi_sunset_watch',
    name: 'Mirador del Crepúsculo',
    subtitle: 'Frontera Oeste · 50 km de exploración continua',
    kind: 'altar',
    cx: -40,
    cy: -8,
    x: -39.5 * SHY_CHUNK_SIZE,
    y: -7.5 * SHY_CHUNK_SIZE,
    kmX: 5.0,
    kmY: 21.0,
    icon: '🌄',
    color: '#fb923c',
    recommendedLevel: 65,
  },
];

export function pickShyBiome(cx: number, cy: number): ShyBiome {
  if (cx === 0 && cy === 0) return 'emerald_village';
  if (cx === 1 && cy === -1) return 'imperial_palace';
  if (cx === 2 && cy === 0) return 'sakura_village';
  if (cx === -2 && cy === 0) return 'bamboo_village';
  if (cx === 0 && cy === 3) return 'jade_port';
  if (cx === 0 && cy === -4) return 'mage_tower';
  if (cx === 6 && cy === 2) return 'red_castle';
  if (cx === -5 && cy === -6) return 'frost_citadel';
  if (cx === -14 && cy === 12) return 'amber_oasis';

  // Procedural outer continent biomes across all 10,000 chunks
  const dist = Math.hypot(cx, cy);
  const r = hash2D(cx, cy, 17);
  if (cx > 12 && cy < -8) return r < 0.7 ? 'demon_wastes' : 'stone_highlands';
  if (cy < -14) return r < 0.55 ? 'frost_citadel' : 'stone_highlands';
  if (cx < -10 && cy > 8) return r < 0.65 ? 'amber_oasis' : 'meadow_plains';
  if (dist > 4 && r > 0.94) return 'sakura_village';
  if (r < 0.36) return 'sword_forest';
  if (r < 0.72) return 'meadow_plains';
  return 'stone_highlands';
}

export function generateShyChunk(
  cx: number,
  cy: number,
  difficulty: DifficultyMode = 'normal'
): ShyChunkData {
  const clampedCx = Math.max(-SHY_HALF_CHUNKS, Math.min(SHY_HALF_CHUNKS - 1, cx));
  const clampedCy = Math.max(-SHY_HALF_CHUNKS, Math.min(SHY_HALF_CHUNKS - 1, cy));
  const originX = clampedCx * SHY_CHUNK_SIZE;
  const originY = clampedCy * SHY_CHUNK_SIZE;
  const centerX = originX + SHY_CHUNK_SIZE / 2;
  const centerY = originY + SHY_CHUNK_SIZE / 2;
  const biome = pickShyBiome(clampedCx, clampedCy);
  const key = shyChunkKey(clampedCx, clampedCy);
  const props: ShyProp[] = [];
  const enemySpawns: Array<{ config: EnemyConfig; x: number; y: number }> = [];

  const hasRoadEW = clampedCy === 0 || Math.abs(clampedCy) % 8 === 0;
  const hasRoadNS = clampedCx === 0 || Math.abs(clampedCx) % 8 === 0;
  const isVillage =
    biome === 'emerald_village' ||
    biome === 'sakura_village' ||
    biome === 'bamboo_village' ||
    biome === 'jade_port' ||
    biome === 'amber_oasis' ||
    biome === 'imperial_palace' ||
    biome === 'mage_tower';

  const makeProp = (
    idx: number,
    kind: ShyPropKind,
    ox: number,
    oy: number,
    collisionRadius: number,
    extra: Partial<ShyProp> = {}
  ): ShyProp => ({
    id: `shy_${key}_${idx}`,
    kind,
    x: originX + ox,
    y: originY + oy,
    rotation: extra.rotation ?? hash2D(clampedCx, clampedCy, idx * 13) * Math.PI * 2,
    scale: extra.scale ?? 1,
    collisionRadius,
    halfW: extra.halfW,
    halfD: extra.halfD,
    houseStyle: extra.houseStyle,
    color: extra.color,
    label: extra.label,
    villager: extra.villager,
  });

  if (biome === 'emerald_village') {
    // Rich spawn village surrounding central forge (580..620) & clear of Mine (394,792) and Portal (600,298)
    props.push(
      makeProp(1, 'altar', 200, 210, 26, { label: 'Altar de la Aurora', rotation: 0 }),
      makeProp(2, 'gacha_altar', 415, 435, 24, { label: 'Altar de Invocación Astral', rotation: 0 }),
      makeProp(3, 'house', 155, 420, 56, {
        halfW: 56,
        halfD: 48,
        houseStyle: 'oak',
        color: '#9a3412',
        label: 'Casa del Leñador',
        rotation: 0,
      }),
      makeProp(4, 'house', 735, 155, 56, {
        halfW: 56,
        halfD: 48,
        houseStyle: 'stone',
        color: '#1d4ed8',
        label: 'Casa de la Erudita Lin-Yu',
        rotation: 0,
      }),
      makeProp(5, 'market_stall', 205, 625, 32, { halfW: 34, halfD: 22, label: 'Mercado de Intercambio', color: '#f59e0b', rotation: 0 }),
      makeProp(6, 'potion_stall', 345, 625, 32, { halfW: 34, halfD: 22, label: 'Puesto de Pociones', color: '#a855f7', rotation: 0 }),
      makeProp(7, 'fountain', 370, 175, 28, { rotation: 0 }),
      makeProp(8, 'well', 290, 330, 18, { label: 'Pozo del Valle', rotation: 0 }),
      makeProp(9, 'garden', 485, 165, 0, { rotation: 0, scale: 1.15 }),
      makeProp(10, 'cart', 120, 585, 22, { rotation: 0.3 }),
      makeProp(11, 'crates', 265, 645, 16, { rotation: 0.2 }),
      makeProp(12, 'bench', 325, 215, 14, { rotation: 0 }),
      makeProp(13, 'bench', 415, 215, 14, { rotation: 0 }),
      makeProp(14, 'signpost', 495, 485, 10, { label: 'Cruce Shy Wu Zar', rotation: 0 }),
      makeProp(15, 'fence', 445, 225, 12, { rotation: 0 }),
      makeProp(16, 'fence', 525, 225, 12, { rotation: 0 }),
      makeProp(17, 'lantern', 265, 290, 7, { rotation: 0 }),
      makeProp(18, 'lantern', 455, 290, 7, { rotation: 0 }),
      makeProp(19, 'lantern', 275, 535, 7, { rotation: 0 }),
      makeProp(20, 'lantern', 470, 535, 7, { rotation: 0 }),
      makeProp(21, 'villager', 205, 575, 14, {
        label: 'Mercader Lin',
        villager: {
          name: 'Mercader Lin',
          role: 'merchant',
          color: '#d97706',
          dialogue: '¡Bienvenido al Mercado de Intercambio de Shy Wu Zar! Pulsa [N] para comerciar.',
        },
      }),
      makeProp(22, 'villager', 345, 575, 14, {
        label: 'Boticaria Mei',
        villager: {
          name: 'Boticaria Mei',
          role: 'alchemist',
          color: '#9333ea',
          dialogue: 'Tengo pociones frescas para tu viaje al Palacio Imperial.',
        },
      }),
      makeProp(23, 'villager', 495, 225, 14, {
        label: 'Jardinero Tomás',
        villager: {
          name: 'Jardinero Tomás',
          role: 'farmer',
          color: '#15803d',
          dialogue: 'Este jardín protege la aldea con hierbas curativas.',
        },
      })
    );
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      props.push(makeProp(30 + i, 'flower_patch', 370 + Math.cos(ang) * 285, 360 + Math.sin(ang) * 265, 0));
    }
  } else if (biome === 'imperial_palace' || biome === 'red_castle' || biome === 'frost_citadel') {
    const gateLabel =
      biome === 'imperial_palace'
        ? 'Palacio Imperial Shy Wu Zar'
        : biome === 'red_castle'
          ? 'Fortaleza del Dragón Rojo'
          : 'Ciudadela de Hielo';
    props.push(
      makeProp(1, 'castle_gate', 384, 290, 62, {
        halfW: 85,
        halfD: 48,
        label: gateLabel,
        color: biome === 'red_castle' ? '#b91c1c' : biome === 'frost_citadel' ? '#0284c7' : '#d97706',
        rotation: 0,
      }),
      makeProp(2, 'altar', 175, 535, 26, { label: 'Altar Real', rotation: 0 }),
      makeProp(3, 'gacha_altar', 600, 535, 24, { label: 'Altar de Invocación Real', rotation: 0 }),
      makeProp(4, 'garden', 590, 380, 0, { rotation: 0, scale: 1.05 }),
      makeProp(5, 'stone_pillar', 210, 295, 18, { rotation: 0 }),
      makeProp(6, 'stone_pillar', 558, 295, 18, { rotation: 0 }),
      makeProp(7, 'lantern', 290, 440, 7, { rotation: 0 }),
      makeProp(8, 'lantern', 478, 440, 7, { rotation: 0 }),
      makeProp(9, 'bench', 270, 560, 14, { rotation: 0 }),
      makeProp(10, 'bench', 498, 560, 14, { rotation: 0 }),
      makeProp(11, 'villager', 310, 495, 14, {
        label: 'Guardia Imperial',
        villager: {
          name: 'Guardia Imperial',
          role: 'guard',
          color: '#b45309',
          dialogue: 'Entra al Palacio para descubrir sus misiones secretas y el sello del Vacío Cósmico (Nv. 100).',
        },
      }),
      makeProp(12, 'flower_patch', 200, 410, 0),
      makeProp(13, 'flower_patch', 570, 430, 0)
    );
  } else if (isVillage) {
    const style = biome === 'sakura_village' ? 'sakura' : biome === 'bamboo_village' ? 'bamboo' : biome === 'amber_oasis' ? 'stone' : 'brick';
    const wallColor = biome === 'sakura_village' ? '#be185d' : biome === 'amber_oasis' ? '#b45309' : '#0f766e';
    const treeKind: ShyPropKind = biome === 'sakura_village' ? 'tree_sakura' : biome === 'bamboo_village' ? 'tree_bamboo' : 'tree_oak';
    props.push(
      makeProp(1, 'house', 195, 225, 56, { halfW: 56, halfD: 48, houseStyle: style, color: wallColor, label: `Casa del Valle (${SHY_BIOME_META[biome].name})`, rotation: 0 }),
      makeProp(2, 'house', 575, 225, 56, { halfW: 56, halfD: 48, houseStyle: style, color: '#7c2d12', label: 'Residencia del Maestro', rotation: 0 }),
      makeProp(3, 'house', 384, 155, 56, { halfW: 56, halfD: 48, houseStyle: 'stone', color: '#1d4ed8', label: 'Posada de Shy Wu Zar', rotation: 0 }),
      makeProp(4, 'market_stall', 225, 545, 32, { halfW: 34, halfD: 22, label: 'Mercado de Intercambio', color: '#f59e0b', rotation: 0 }),
      makeProp(5, 'potion_stall', 545, 545, 32, { halfW: 34, halfD: 22, label: 'Puesto de Pociones', color: '#a855f7', rotation: 0 }),
      makeProp(6, 'altar', 384, 384, 26, { label: 'Altar del Pueblo', rotation: 0 }),
      makeProp(7, 'well', 384, 495, 18, { label: 'Pozo del Pueblo', rotation: 0 }),
      makeProp(8, 'garden', 240, 384, 0, { rotation: 0 }),
      makeProp(9, 'cart', 135, 535, 22, { rotation: 0.4 }),
      makeProp(10, 'crates', 625, 540, 16, { rotation: 0.1 }),
      makeProp(11, 'lantern', 300, 330, 7, { rotation: 0 }),
      makeProp(12, 'lantern', 468, 330, 7, { rotation: 0 }),
      makeProp(13, 'bench', 330, 420, 14, { rotation: 0 }),
      makeProp(14, 'villager', 225, 500, 14, {
        label: 'Comerciante',
        villager: {
          name: 'Comerciante',
          role: 'merchant',
          color: '#f59e0b',
          dialogue: 'Cambiamos minerales y gemas por oro puro.',
        },
      }),
      makeProp(15, 'villager', 545, 500, 14, {
        label: 'Alquimista',
        villager: {
          name: 'Alquimista',
          role: 'alchemist',
          color: '#a855f7',
          dialogue: 'Pociones de vida y maná al instante.',
        },
      }),
      makeProp(16, 'villager', 455, 384, 14, {
        label: 'Erudito del Pueblo',
        villager: {
          name: 'Erudito del Pueblo',
          role: 'scholar',
          color: '#0284c7',
          dialogue: 'Observa las rutas de Shy Wu Zar: cada casa tiene hogar y cofres.',
        },
      }),
      makeProp(17, treeKind, 105, 380, 16),
      makeProp(18, treeKind, 665, 380, 16),
      makeProp(19, 'flower_patch', 175, 445, 0),
      makeProp(20, 'flower_patch', 595, 445, 0)
    );
  } else {
    // Rich Wild chunks across the 50x50km continent so nothing feels empty
    const treeCount = biome === 'sword_forest' ? 9 : biome === 'stone_highlands' ? 6 : 7;
    for (let i = 0; i < treeCount; i++) {
      let tx = 80 + hash2D(clampedCx, clampedCy, i * 3 + 1) * 608;
      let ty = 80 + hash2D(clampedCx, clampedCy, i * 3 + 2) * 608;
      // Avoid blocking center crossroads if road runs through chunk
      if (hasRoadNS && Math.abs(tx - 384) < 75) tx += tx < 384 ? -85 : 85;
      if (hasRoadEW && Math.abs(ty - 384) < 75) ty += ty < 384 ? -85 : 85;
      const tk: ShyPropKind =
        biome === 'sword_forest'
          ? hash2D(clampedCx, clampedCy, i + 99) > 0.45
            ? 'tree_bamboo'
            : 'tree_oak'
          : biome === 'stone_highlands'
            ? hash2D(clampedCx, clampedCy, i + 45) > 0.35
              ? 'rock'
              : 'stone_pillar'
            : biome === 'demon_wastes'
              ? hash2D(clampedCx, clampedCy, i + 45) > 0.4
                ? 'rock'
                : 'stone_pillar'
              : hash2D(clampedCx, clampedCy, i + 88) > 0.78
                ? 'tree_sakura'
                : 'tree_oak';
      props.push(makeProp(i + 1, tk, tx, ty, tk === 'rock' || tk === 'stone_pillar' ? 19 : 15));
    }

    // Road infrastructure & scenic points in wild chunks
    if (hasRoadNS || hasRoadEW) {
      props.push(
        makeProp(40, 'lantern', 330, 325, 7, { rotation: 0 }),
        makeProp(41, 'lantern', 438, 445, 7, { rotation: 0 }),
        makeProp(42, 'signpost', 438, 330, 10, { rotation: 0 })
      );
      if (hash2D(clampedCx, clampedCy, 310) > 0.55) {
        props.push(makeProp(43, 'cart', 310, 440, 22, { rotation: 0.5 }));
        props.push(makeProp(44, 'crates', 278, 452, 16, { rotation: 0 }));
      }
    }

    // Occasional solitary cabin (enterable!) along the continent roads/meadows
    if (hash2D(clampedCx, clampedCy, 222) > 0.76 && !(clampedCx === 1 && clampedCy === 0)) {
      props.push(
        makeProp(46, 'house', 210, 200, 56, {
          halfW: 56,
          halfD: 48,
          houseStyle: biome === 'stone_highlands' || biome === 'demon_wastes' ? 'stone' : 'oak',
          color: '#9a3412',
          label: 'Cabaña de Viajero',
          rotation: 0,
        }),
        makeProp(47, 'well', 295, 225, 18, { rotation: 0 }),
        makeProp(48, 'fence', 140, 265, 12, { rotation: 0 })
      );
    }

    if (hash2D(clampedCx, clampedCy, 200) > 0.65) {
      props.push(makeProp(50, 'shrine', 565, 205, 22, { label: 'Santuario del Camino', rotation: 0 }));
    }
    for (let f = 0; f < 4; f++) {
      const fx = 95 + hash2D(clampedCx, clampedCy, 250 + f * 2) * 580;
      const fy = 95 + hash2D(clampedCx, clampedCy, 251 + f * 2) * 580;
      props.push(makeProp(52 + f, 'flower_patch', fx, fy, 0));
    }

    // Gentle scaling enemies outside safe village chunks
    const dist = Math.hypot(clampedCx, clampedCy);
    const enemyCount = dist < 2 ? 1 : dist < 8 ? 2 : 3;
    for (let i = 0; i < enemyCount; i++) {
      const ex = originX + 160 + hash2D(clampedCx, clampedCy, 300 + i * 2) * 440;
      const ey = originY + 160 + hash2D(clampedCx, clampedCy, 301 + i * 2) * 440;
      const levelScale = 1 + Math.min(2.5, dist * 0.08);
      const base: EnemyConfig =
        biome === 'demon_wastes'
          ? {
              type: 'basalt_demon',
              name: 'Demonio de Shy Wu Zar',
              hp: Math.round(110 * levelScale),
              maxHp: Math.round(110 * levelScale),
              damage: Math.round(10 * levelScale),
              speed: 90,
              color: '#dc2626',
              size: 18,
              xpValue: Math.round(48 * levelScale),
              goldDrop: Math.round(35 * levelScale),
              woodDrop: 0,
              behavior: 'dash',
              attackRange: 30,
              attackCooldown: 1.6,
            }
          : {
              type: 'forest_slime',
              name: dist < 3 ? 'Espíritu de Pradera' : 'Bandido Marcial',
              hp: Math.round(38 * levelScale),
              maxHp: Math.round(38 * levelScale),
              damage: Math.round((dist < 3 ? 3 : 6) * levelScale),
              speed: dist < 3 ? 65 : 88,
              color: dist < 3 ? '#4ade80' : '#f59e0b',
              size: 15,
              xpValue: Math.round(24 * levelScale),
              goldDrop: Math.round(16 * levelScale),
              woodDrop: 0,
              behavior: 'chase',
              attackRange: 24,
              attackCooldown: 1.6,
            };
      enemySpawns.push({ config: applyDifficultyToEnemy(base, difficulty), x: ex, y: ey });
    }
  }

  const matchedPoi = SHY_CONTINENT_POIS.find((p) => p.cx === clampedCx && p.cy === clampedCy);
  return {
    key,
    cx: clampedCx,
    cy: clampedCy,
    biome,
    originX,
    originY,
    hasRoadNS,
    hasRoadEW,
    isSafeZone: isVillage || (Math.abs(clampedCx) <= 1 && Math.abs(clampedCy) <= 1 && clampedCy >= -1),
    landmarkName: matchedPoi?.name,
    props,
    enemySpawns,
  };
}

// Compute compass direction & km distance from player world px to a target POI/waypoint
export function getWaypointGuidance(
  playerX: number,
  playerY: number,
  targetX: number,
  targetY: number
): { distKm: number; distMeters: number; angleRad: number; cardinal: string } {
  const dx = targetX - playerX;
  const dy = targetY - playerY;
  const pxDist = Math.hypot(dx, dy);
  const meters = Math.round((pxDist / SHY_CHUNK_SIZE) * (SHY_CHUNK_KM * 1000));
  const distKm = meters / 1000;
  const angleRad = Math.atan2(dy, dx);
  const deg = ((angleRad * 180) / Math.PI + 360) % 360;
  const dirs = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return { distKm, distMeters: meters, angleRad, cardinal };
}

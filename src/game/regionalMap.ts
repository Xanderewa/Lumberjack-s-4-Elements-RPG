/**
 * Mapa Regional tipo Last Day on Earth (~30 km de escala alrededor de Base Zar Du)
 * + Sistema de Energía (Máximo 500, recarga +10 por minuto incluso offline).
 */

import { AssetPackId } from './assetPacks';
import { DungeonId, RegionalZoneId } from './types';

export const MAX_ENERGY = 500;
export const ENERGY_REGEN_PER_MIN = 10;
export const ENERGY_MS_PER_POINT = 60_000 / ENERGY_REGEN_PER_MIN; // 6000 ms = 6s por +1 energía

export type RegionalZoneKind =
  | 'base'
  | 'forest'
  | 'cliffs'
  | 'mansion'
  | 'raider_base'
  | 'merchant'
  | 'portal';

export interface RegionalZone {
  id: RegionalZoneId;
  name: string;
  kind: RegionalZoneKind;
  icon: string;
  color: string;
  description: string;
  /** Coordenadas relativas en el mapa (0..100%) para posicionar nodos sobre la ilustración. */
  mapX: number;
  mapY: number;
  /** Distancia real desde Base Zar Du (escala ~30 km). */
  distanceKm: number;
  energyCost: number;
  minLevel: number;
  dangerLabel: string;
  packId: AssetPackId;
  bannerArt: string;
  /** Si el nodo abre una mazmorra/escena existente directamente. */
  targetDungeon?: DungeonId;
  /** Botín de expedición/saqueo cuando es una zona regional. */
  lootPreview: string[];
  expeditionLoot?: {
    wood?: number;
    stone?: number;
    coal?: number;
    ironOre?: number;
    iron?: number;
    goldOre?: number;
    gold?: number;
    diamonds?: number;
    stars?: number;
    xp?: number;
    hpCost?: number;
    magicEssence?: number;
  };
  /** Si es una base saqueable con tiempo de reutilización. */
  raidCooldownMs?: number;
}

export const REGIONAL_ZONES: RegionalZone[] = [
  {
    id: 'zar_du_base',
    name: 'Base Zar Du',
    kind: 'base',
    icon: '🏡',
    color: '#22c55e',
    description: 'Tu refugio principal. Construye y mejora suelos, muros, puertas, horno y almacén en 3 niveles.',
    mapX: 50,
    mapY: 50,
    distanceKm: 0,
    energyCost: 0,
    minLevel: 1,
    dangerLabel: 'Segura',
    packId: 'zar_du_base',
    bannerArt: '/art/furnace_base_art.jpg',
    targetDungeon: 'overworld',
    lootPreview: ['Construcción 3 niveles', 'Horno y Fundición', 'Almacén y Hoguera'],
  },
  {
    id: 'pine_forest',
    name: 'Bosque de Pinos',
    kind: 'forest',
    icon: '🌲',
    color: '#4ade80',
    description: 'Bosque cercano ideal para talar madera, recoger bayas y cazar tus primeras pieles.',
    mapX: 35,
    mapY: 42,
    distanceKm: 3,
    energyCost: 15,
    minLevel: 1,
    dangerLabel: 'Fácil',
    packId: 'forest_zones',
    bannerArt: '/art/regional_map_bg.jpg',
    lootPreview: ['Madera abundante', 'Piedra suelta', 'Monedas'],
    expeditionLoot: { wood: 26, stone: 8, gold: 28, xp: 35, hpCost: 8 },
  },
  {
    id: 'merchant_camp',
    name: 'El Mercader',
    kind: 'merchant',
    icon: '🛒',
    color: '#fbbf24',
    description: 'Caravana viajera con trueques raros, planos de mochilas, armas y pociones.',
    mapX: 62,
    mapY: 57,
    distanceKm: 5,
    energyCost: 18,
    minLevel: 1,
    dangerLabel: 'Neutral',
    packId: 'merchant_camp',
    bannerArt: '/art/regional_map_bg.jpg',
    lootPreview: ['Tienda y Trueque', 'Planos y Pociones', 'Ofertas Diarias'],
  },
  {
    id: 'coal_cliffs',
    name: 'Acantilados de Carbón',
    kind: 'cliffs',
    icon: '⚫',
    color: '#94a3b8',
    description: 'Riscos sombríos repletos de carbón para alimentar el Horno y piedra resistente.',
    mapX: 41,
    mapY: 26,
    distanceKm: 6,
    energyCost: 24,
    minLevel: 2,
    dangerLabel: 'Media',
    packId: 'cliffs_mines',
    bannerArt: '/art/furnace_base_art.jpg',
    targetDungeon: 'subterranean',
    lootPreview: ['Carbón', 'Piedra', 'Mineral de Hierro'],
    expeditionLoot: { coal: 10, stone: 22, ironOre: 5, xp: 55, hpCost: 14 },
  },
  {
    id: 'iron_cliffs',
    name: 'Acantilados de Hierro',
    kind: 'cliffs',
    icon: '⛏️',
    color: '#38bdf8',
    description: 'Vetas profundas de hierro en bruto y oro. Funde el mineral en tu Horno.',
    mapX: 63,
    mapY: 18,
    distanceKm: 9,
    energyCost: 34,
    minLevel: 4,
    dangerLabel: 'Moderada',
    packId: 'cliffs_mines',
    bannerArt: '/art/furnace_base_art.jpg',
    lootPreview: ['Mineral de Hierro', 'Carbón', 'Mineral de Oro'],
    expeditionLoot: { ironOre: 12, coal: 8, goldOre: 3, stone: 20, xp: 85, hpCost: 22 },
  },
  {
    id: 'abandoned_base',
    name: 'Base Abandonada',
    kind: 'raider_base',
    icon: '🏚️',
    color: '#fb923c',
    description: 'Antiguo refugio saqueable con cofres olvidados, madera de roble y herramientas.',
    mapX: 71,
    mapY: 35,
    distanceKm: 11,
    energyCost: 38,
    minLevel: 5,
    dangerLabel: 'Saqueo · Media',
    packId: 'raider_bases',
    bannerArt: '/art/old_mansion_art.jpg',
    lootPreview: ['Cofres de Saqueo', 'Hierro y Madera', 'Oro'],
    expeditionLoot: { wood: 30, iron: 4, ironOre: 6, gold: 95, coal: 5, xp: 110, hpCost: 26 },
    raidCooldownMs: 120_000,
  },
  {
    id: 'ancient_forest',
    name: 'Bosque Ancestral',
    kind: 'forest',
    icon: '🌳',
    color: '#10b981',
    description: 'Espesura mística habitada por treants. Excelente fuente de madera y esencia mágica.',
    mapX: 37,
    mapY: 68,
    distanceKm: 12,
    energyCost: 42,
    minLevel: 6,
    dangerLabel: 'Alta',
    packId: 'forest_zones',
    bannerArt: '/art/regional_map_bg.jpg',
    lootPreview: ['Madera Ancestral', 'Esencia Mágica', 'Oro'],
    expeditionLoot: { wood: 48, stone: 14, magicEssence: 4, gold: 80, xp: 130, hpCost: 28 },
  },
  {
    id: 'old_mansion',
    name: 'Mansión Vieja',
    kind: 'mansion',
    icon: '🏚️',
    color: '#c084fc',
    description: 'Ruina gótica embrujada. Reúne reliquias, diamantes, oro y cofres oscuros.',
    mapX: 15,
    mapY: 42,
    distanceKm: 15,
    energyCost: 52,
    minLevel: 10,
    dangerLabel: 'Peligrosa',
    packId: 'old_mansion',
    bannerArt: '/art/old_mansion_art.jpg',
    lootPreview: ['Diamantes', 'Estrellas', 'Oro y Esencia'],
    expeditionLoot: { gold: 180, iron: 6, diamonds: 2, stars: 1, magicEssence: 6, xp: 200, hpCost: 42 },
    raidCooldownMs: 180_000,
  },
  {
    id: 'bandit_fortress',
    name: 'Fortaleza de Bandidos',
    kind: 'raider_base',
    icon: '🏴‍☠️',
    color: '#ef4444',
    description: 'Base fortificada lista para saquear. Repleta de lingotes, oro y botín militar.',
    mapX: 84,
    mapY: 50,
    distanceKm: 19,
    energyCost: 65,
    minLevel: 15,
    dangerLabel: 'Saqueo · Alta',
    packId: 'raider_bases',
    bannerArt: '/art/old_mansion_art.jpg',
    lootPreview: ['Lingotes de Hierro', 'Oro abundante', 'Diamantes'],
    expeditionLoot: { iron: 10, gold: 260, coal: 10, diamonds: 2, stars: 2, xp: 260, hpCost: 55 },
    raidCooldownMs: 240_000,
  },
  {
    id: 'portal_lava',
    name: 'Portal de Lava',
    kind: 'portal',
    icon: '🌋',
    color: '#f97316',
    description: 'Grieta volcánica elemental. Requiere equipo de hierro o superior.',
    mapX: 13,
    mapY: 20,
    distanceKm: 24,
    energyCost: 60,
    minLevel: 5,
    dangerLabel: 'Portal · Nv.5+',
    packId: 'elemental_lava',
    bannerArt: '/art/loading_portal_art.jpg',
    targetDungeon: 'lava',
    lootPreview: ['Núcleo de Magma', 'Rubíes', 'Jefe Elemental'],
  },
  {
    id: 'portal_fire',
    name: 'Portal de Fuego',
    kind: 'portal',
    icon: '🔥',
    color: '#ef4444',
    description: 'Santuario ígneo custodiado por el Señor de las Llamas.',
    mapX: 30,
    mapY: 11,
    distanceKm: 26,
    energyCost: 65,
    minLevel: 12,
    dangerLabel: 'Portal · Nv.12+',
    packId: 'elemental_fire',
    bannerArt: '/art/loading_portal_art.jpg',
    targetDungeon: 'fire',
    lootPreview: ['Escama de Brasa', 'Oro', 'Jefe Ígneo'],
  },
  {
    id: 'portal_ice',
    name: 'Portal de Hielo',
    kind: 'portal',
    icon: '❄️',
    color: '#38bdf8',
    description: 'Caverna glaciar del Yeti Ancestral y cristales de escarcha.',
    mapX: 84,
    mapY: 20,
    distanceKm: 28,
    energyCost: 70,
    minLevel: 20,
    dangerLabel: 'Portal · Nv.20+',
    packId: 'elemental_ice',
    bannerArt: '/art/loading_portal_art.jpg',
    targetDungeon: 'ice',
    lootPreview: ['Corazón de Escarcha', 'Zafiros', 'Jefe Glaciar'],
  },
  {
    id: 'portal_imagination',
    name: 'Portal de la Imaginación',
    kind: 'portal',
    icon: '✨',
    color: '#34d399',
    description: 'Dimensión onírica con magos sabios, fauna mística y cristales de sueño.',
    mapX: 85,
    mapY: 74,
    distanceKm: 25,
    energyCost: 55,
    minLevel: 8,
    dangerLabel: 'Portal · Nv.8+',
    packId: 'imagination_realm',
    bannerArt: '/art/loading_portal_art.jpg',
    targetDungeon: 'imagination',
    lootPreview: ['Esencia Onírica', 'Héroes Caídos', 'Cristales'],
  },
  {
    id: 'portal_infernal',
    name: 'Portal Infernal',
    kind: 'portal',
    icon: '😈',
    color: '#a855f7',
    description: 'La grieta más profunda de Zar Du. Solo aventureros experimentados.',
    mapX: 24,
    mapY: 76,
    distanceKm: 30,
    energyCost: 85,
    minLevel: 30,
    dangerLabel: 'Portal · Nv.30+',
    packId: 'elemental_infernal',
    bannerArt: '/art/loading_portal_art.jpg',
    targetDungeon: 'infernal',
    lootPreview: ['Fragmento de Alma', 'Estrellas', 'Jefe Infernal'],
  },
];

export interface EnergyRegenResult {
  energy: number;
  maxEnergy: number;
  energyUpdatedAt: number;
  gained: number;
  secondsToNextPoint: number;
}

/**
 * Calcula la regeneración de Energía a +10/min (+1 cada 6 segundos),
 * incluyendo el tiempo transcurrido mientras la app estuvo cerrada.
 */
export function computeEnergyRegen(
  currentEnergy: number | undefined,
  maxEnergy: number = MAX_ENERGY,
  lastUpdatedAt: number | undefined,
  nowMs: number = Date.now()
): EnergyRegenResult {
  const safeMax = Math.max(100, maxEnergy || MAX_ENERGY);
  const baseEnergy = Math.max(0, Math.min(safeMax, Math.floor(currentEnergy ?? safeMax)));
  if (baseEnergy >= safeMax) {
    return {
      energy: safeMax,
      maxEnergy: safeMax,
      energyUpdatedAt: nowMs,
      gained: 0,
      secondsToNextPoint: 0,
    };
  }
  const safeLast = lastUpdatedAt && lastUpdatedAt <= nowMs ? lastUpdatedAt : nowMs;
  const elapsedMs = Math.max(0, nowMs - safeLast);
  const pointsGained = Math.floor(elapsedMs / ENERGY_MS_PER_POINT);
  const nextEnergy = Math.min(safeMax, baseEnergy + pointsGained);

  if (nextEnergy >= safeMax) {
    return {
      energy: safeMax,
      maxEnergy: safeMax,
      energyUpdatedAt: nowMs,
      gained: nextEnergy - baseEnergy,
      secondsToNextPoint: 0,
    };
  }

  const consumedMs = pointsGained * ENERGY_MS_PER_POINT;
  const nextUpdatedAt = safeLast + consumedMs;
  const remainderMs = Math.max(0, nowMs - nextUpdatedAt);
  const secondsToNextPoint = Math.max(1, Math.ceil((ENERGY_MS_PER_POINT - remainderMs) / 1000));

  return {
    energy: nextEnergy,
    maxEnergy: safeMax,
    energyUpdatedAt: nextUpdatedAt,
    gained: nextEnergy - baseEnergy,
    secondsToNextPoint,
  };
}

export function calculateTravelEnergyCost(distanceKm: number): number {
  if (distanceKm <= 0) return 0;
  return Math.max(10, Math.round(distanceKm * 2.8 + 6));
}

export function getRegionalZoneById(id: RegionalZoneId): RegionalZone {
  return REGIONAL_ZONES.find((z) => z.id === id) || REGIONAL_ZONES[0];
}

export function canTravelToZone(
  energy: number,
  zone: RegionalZone,
  playerLevel: number,
  raidedBases: Record<string, number> = {},
  nowMs: number = Date.now()
): { ok: boolean; reason?: string; cooldownSeconds?: number } {
  if (zone.id === 'zar_du_base') return { ok: true };
  if (playerLevel < zone.minLevel) {
    return { ok: false, reason: `Requiere Nivel ${zone.minLevel}+ (actual: Nv.${playerLevel}).` };
  }
  const readyAt = raidedBases[zone.id] || 0;
  if (readyAt > nowMs) {
    const secs = Math.ceil((readyAt - nowMs) / 1000);
    return { ok: false, reason: `En recuperación (${secs}s).`, cooldownSeconds: secs };
  }
  if (energy < zone.energyCost) {
    const missing = zone.energyCost - energy;
    const mins = Math.ceil(missing / ENERGY_REGEN_PER_MIN);
    return {
      ok: false,
      reason: `Energía insuficiente: necesitas ${zone.energyCost} ⚡ (tienes ${energy}). Espera ~${mins} min (+10/min).`,
    };
  }
  return { ok: true };
}

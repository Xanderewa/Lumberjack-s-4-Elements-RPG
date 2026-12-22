/**
 * Mapa Regional tipo Last Day on Earth (~30 km de escala alrededor de Base Zar Du 30x30)
 * + Sistema de Energía (Máximo 500, recarga +10 por minuto incluso offline).
 * Cada destino carga un escenario 3D REAL (sin recursos automáticos al tocar Explorar).
 */

import { AssetPackId } from './assetPacks';
import { DungeonId, RegionalZoneId } from './types';

export const MAX_ENERGY = 500;
export const ENERGY_REGEN_PER_MIN = 10;
export const ENERGY_MS_PER_POINT = 60_000 / ENERGY_REGEN_PER_MIN; // 6000 ms = 6s por +1 energía
export const WORLD_ZONE_RESET_MS = 30 * 60 * 1000; // 30 minutos para reinicio automático de zonas peligrosas y jefes

export interface ZoneResetCheckResult {
  didReset: boolean;
  nextResetAt: number;
  remainingMs: number;
  clearedRaidedZones: number;
}

/**
 * Checks whether the 30-minute global timer has expired for dangerous zones, bosses, and world chests.
 * Pure helper so tests and runtime share identical logic.
 */
export function checkWorldZoneReset(
  currentResetAt: number | undefined,
  nowMs: number = Date.now(),
  raidedBases: Record<string, number> = {}
): ZoneResetCheckResult {
  if (!currentResetAt || currentResetAt <= 0 || !Number.isFinite(currentResetAt)) {
    const nextResetAt = nowMs + WORLD_ZONE_RESET_MS;
    return { didReset: false, nextResetAt, remainingMs: WORLD_ZONE_RESET_MS, clearedRaidedZones: 0 };
  }
  if (nowMs >= currentResetAt) {
    const nextResetAt = nowMs + WORLD_ZONE_RESET_MS;
    return {
      didReset: true,
      nextResetAt,
      remainingMs: WORLD_ZONE_RESET_MS,
      clearedRaidedZones: Object.keys(raidedBases).length,
    };
  }
  return {
    didReset: false,
    nextResetAt: currentResetAt,
    remainingMs: Math.max(0, currentResetAt - nowMs),
    clearedRaidedZones: 0,
  };
}

export function formatResetCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export type RegionalZoneKind =
  | 'base'
  | 'forest'
  | 'valley'
  | 'cliffs'
  | 'mansion'
  | 'raider_base'
  | 'merchant'
  | 'dimension'
  | 'portal';

export interface RegionalZone {
  id: RegionalZoneId;
  name: string;
  kind: RegionalZoneKind;
  riskTag: 'Segura' | 'Farmeo Tranquilo' | 'Minas' | 'Incursión / Saqueo' | 'Comercio' | 'Dimensión' | 'Portal Elemental';
  icon: string;
  color: string;
  description: string;
  /** Coordenadas relativas en el mapa (0..100%) para posicionar nodos sin solapar. */
  mapX: number;
  mapY: number;
  /** Distancia real desde Base Zar Du (escala ~30 km). */
  distanceKm: number;
  energyCost: number;
  minLevel: number;
  dangerLabel: string;
  packId: AssetPackId;
  bannerArt: string;
  /** Escena de destino: 'survival_base', portal elemental o escenario regional jugable real. */
  targetDungeon?: DungeonId;
  /** Vista previa de los recursos/contenido que el jugador encontrará explorando la zona. */
  lootPreview: string[];
  /** Si es una base saqueable con tiempo de reutilización. */
  raidCooldownMs?: number;
}

export const REGIONAL_ZONES: RegionalZone[] = [
  {
    id: 'zar_du_base',
    name: 'Base Zan Dur (30×30)',
    kind: 'base',
    riskTag: 'Segura',
    icon: '🏡',
    color: '#22c55e',
    description: 'Tu parcela privada 30×30. Construye muros, ventanas, puertas, horno, cofres, muebles y defiende tu hogar en 3 niveles.',
    mapX: 50,
    mapY: 51,
    distanceKm: 0,
    energyCost: 0,
    minLevel: 1,
    dangerLabel: 'Segura · Base 30×30',
    packId: 'zar_du_base',
    bannerArt: '/art/furnace_base_art.jpg',
    targetDungeon: 'survival_base',
    lootPreview: ['Construcción 30×30', 'Horno y Cofres', 'Muebles y 3 Niveles'],
  },
  {
    id: 'pine_forest',
    name: 'Bosque de Pinos',
    kind: 'forest',
    riskTag: 'Farmeo Tranquilo',
    icon: '🌲',
    color: '#4ade80',
    description: 'Claro boscoso tranquilo para talar madera, picar piedra superficial y cazar lobos jóvenes.',
    mapX: 35,
    mapY: 42,
    distanceKm: 3,
    energyCost: 15,
    minLevel: 1,
    dangerLabel: 'Fácil · Farmeo',
    packId: 'forest_zones',
    bannerArt: '/art/title_key_art.jpg',
    lootPreview: ['Pinos y Robles', 'Vetas de Carbón', 'Cofres del Bosque'],
  },
  {
    id: 'merchant_camp',
    name: 'El Mercader',
    kind: 'merchant',
    riskTag: 'Comercio',
    icon: '🛒',
    color: '#fbbf24',
    description: 'Caravana viajera real con campamento iluminado, puestos de intercambio y cofres raros.',
    mapX: 62,
    mapY: 58,
    distanceKm: 5,
    energyCost: 18,
    minLevel: 1,
    dangerLabel: 'Neutral · Trueque',
    packId: 'merchant_camp',
    bannerArt: '/art/regional_map_bg.jpg',
    lootPreview: ['Campamento Interactivo', 'Tienda Especial', 'Ofertas Diarias'],
  },
  {
    id: 'coal_cliffs',
    name: 'Acantilados de Carbón',
    kind: 'cliffs',
    riskTag: 'Minas',
    icon: '⚫',
    color: '#94a3b8',
    description: 'Riscos sombríos repletos de vetas de carbón y piedra para alimentar tu Horno.',
    mapX: 41,
    mapY: 27,
    distanceKm: 6,
    energyCost: 24,
    minLevel: 2,
    dangerLabel: 'Media · Minas',
    packId: 'cliffs_mines',
    bannerArt: '/art/furnace_base_art.jpg',
    lootPreview: ['Carbón abundante', 'Mineral de Hierro', 'Gólems de Roca'],
  },
  {
    id: 'echo_valley',
    name: 'Valle de los Ecos',
    kind: 'valley',
    riskTag: 'Farmeo Tranquilo',
    icon: '🌿',
    color: '#2dd4bf',
    description: 'Pradera serena con árboles nobles, riachuelos cristalinos y cofres perdidos.',
    mapX: 25,
    mapY: 57,
    distanceKm: 7,
    energyCost: 22,
    minLevel: 2,
    dangerLabel: 'Fácil · Valle',
    packId: 'forest_zones',
    bannerArt: '/art/title_key_art.jpg',
    lootPreview: ['Madera Noble', 'Hierro superficial', 'Cofres Raros'],
  },
  {
    id: 'iron_cliffs',
    name: 'Acantilados de Hierro',
    kind: 'cliffs',
    riskTag: 'Minas',
    icon: '⛏️',
    color: '#38bdf8',
    description: 'Escarpas mineras ricas en mineral de hierro en bruto y filones de oro. Lleva pico mejorado.',
    mapX: 59,
    mapY: 20,
    distanceKm: 9,
    energyCost: 34,
    minLevel: 4,
    dangerLabel: 'Moderada · Minas',
    packId: 'cliffs_mines',
    bannerArt: '/art/furnace_base_art.jpg',
    lootPreview: ['Mineral de Hierro', 'Mineral de Oro', 'Carbón'],
  },
  {
    id: 'abandoned_base',
    name: 'Base Abandonada',
    kind: 'raider_base',
    riskTag: 'Incursión / Saqueo',
    icon: '🏚️',
    color: '#fb923c',
    description: 'Refugio rival abandonado con empalizada rompible, guardias y cofres de bóveda. ¡Vigila el ruido!',
    mapX: 70,
    mapY: 36,
    distanceKm: 11,
    energyCost: 38,
    minLevel: 5,
    dangerLabel: 'Saqueo · Muros Nv.1',
    packId: 'raider_bases',
    bannerArt: '/art/old_mansion_art.jpg',
    lootPreview: ['Muros Rompibles', 'Bóvedas de Saqueo', 'Aviso de Ruido'],
    raidCooldownMs: 120_000,
  },
  {
    id: 'ancient_forest',
    name: 'Bosque Ancestral',
    kind: 'forest',
    riskTag: 'Farmeo Tranquilo',
    icon: '🌳',
    color: '#10b981',
    description: 'Espesura mística repleta de madera antigua, vetas ocultas y bestias del bosque.',
    mapX: 37,
    mapY: 73,
    distanceKm: 12,
    energyCost: 40,
    minLevel: 6,
    dangerLabel: 'Media-Alta · Bosque',
    packId: 'forest_zones',
    bannerArt: '/art/title_key_art.jpg',
    lootPreview: ['Robles Antiguos', 'Carbón y Hierro', 'Cofres Raros'],
  },
  {
    id: 'emerald_valley',
    name: 'Valle Esmeralda',
    kind: 'valley',
    riskTag: 'Farmeo Tranquilo',
    icon: '🏞️',
    color: '#34d399',
    description: 'Fértil valle rodeado de montañas con vetas mixtas, robles gigantes y botín dorado.',
    mapX: 54,
    mapY: 76,
    distanceKm: 14,
    energyCost: 44,
    minLevel: 7,
    dangerLabel: 'Media · Valle',
    packId: 'forest_zones',
    bannerArt: '/art/title_key_art.jpg',
    lootPreview: ['Vetas de Oro', 'Madera Abundante', 'Cofres del Valle'],
  },
  {
    id: 'old_mansion',
    name: 'Mansión Vieja',
    kind: 'mansion',
    riskTag: 'Incursión / Saqueo',
    icon: '🦇',
    color: '#c084fc',
    description: 'Ruina gótica embrujada con muros de piedra rompibles, esqueletos, brujas y reliquias oscuras.',
    mapX: 15,
    mapY: 42,
    distanceKm: 15,
    energyCost: 52,
    minLevel: 10,
    dangerLabel: 'Peligrosa · Saqueo',
    packId: 'old_mansion',
    bannerArt: '/art/old_mansion_art.jpg',
    lootPreview: ['Bóvedas Góticas', 'Diamantes y Estrellas', 'Muros Rompibles'],
    raidCooldownMs: 180_000,
  },
  {
    id: 'quartz_canyon',
    name: 'Cañón de Cuarzo',
    kind: 'cliffs',
    riskTag: 'Minas',
    icon: '💠',
    color: '#f472b6',
    description: 'Desfiladero bañado al atardecer con cristales de diamante, oro puro e hierro profundo.',
    mapX: 72,
    mapY: 16,
    distanceKm: 17,
    energyCost: 54,
    minLevel: 12,
    dangerLabel: 'Alta · Minas Raras',
    packId: 'cliffs_mines',
    bannerArt: '/art/regional_map_bg.jpg',
    lootPreview: ['Diamantes', 'Mineral de Oro', 'Hierro Profundo'],
  },
  {
    id: 'bandit_fortress',
    name: 'Fortaleza de Bandidos',
    kind: 'raider_base',
    riskTag: 'Incursión / Saqueo',
    icon: '🏴‍☠️',
    color: '#ef4444',
    description: 'Campamento fortificado con muros de Roble (Nv.2), puertas rompibles y cofres militares.',
    mapX: 83,
    mapY: 49,
    distanceKm: 19,
    energyCost: 62,
    minLevel: 15,
    dangerLabel: 'Saqueo · Muros Nv.2',
    packId: 'raider_bases',
    bannerArt: '/art/old_mansion_art.jpg',
    lootPreview: ['Muros Roble Nv.2', 'Botín Militar', 'Guardias Élite'],
    raidCooldownMs: 240_000,
  },
  {
    id: 'iron_bastion',
    name: 'Bastión del Hierro Negro',
    kind: 'raider_base',
    riskTag: 'Incursión / Saqueo',
    icon: '🏰',
    color: '#f87171',
    description: 'Ciudadela oscura blindada en Piedra (Nv.3). Rompe sus defensas para saquear su bóveda imperial.',
    mapX: 86,
    mapY: 34,
    distanceKm: 22,
    energyCost: 72,
    minLevel: 20,
    dangerLabel: 'Extrema · Muros Nv.3',
    packId: 'raider_bases',
    bannerArt: '/art/old_mansion_art.jpg',
    lootPreview: ['Muros Piedra Nv.3', 'Lingotes y Diamantes', 'Caballeros'],
    raidCooldownMs: 300_000,
  },
  {
    id: 'portal_lava',
    name: 'Portal de Lava',
    kind: 'portal',
    riskTag: 'Portal Elemental',
    icon: '🌋',
    color: '#f97316',
    description: 'Grieta volcánica elemental. Requiere equipo de hierro o superior.',
    mapX: 13,
    mapY: 21,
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
    id: 'portal_imagination',
    name: 'Portal de la Imaginación',
    kind: 'portal',
    riskTag: 'Portal Elemental',
    icon: '✨',
    color: '#34d399',
    description: 'Dimensión onírica con magos sabios, fauna mística y cristales de sueño.',
    mapX: 82,
    mapY: 75,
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
    id: 'portal_fire',
    name: 'Portal de Fuego',
    kind: 'portal',
    riskTag: 'Portal Elemental',
    icon: '🔥',
    color: '#ef4444',
    description: 'Santuario ígneo custodiado por el Señor de las Llamas.',
    mapX: 29,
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
    id: 'twilight_dimension',
    name: 'Dimensión del Crepúsculo',
    kind: 'dimension',
    riskTag: 'Dimensión',
    icon: '🌌',
    color: '#a78bfa',
    description: 'Reino astral flotante con monolitos luminosos, diamantes, estrellas y guardianes arcanos.',
    mapX: 69,
    mapY: 85,
    distanceKm: 27,
    energyCost: 68,
    minLevel: 16,
    dangerLabel: 'Dimensión · Nv.16+',
    packId: 'imagination_realm',
    bannerArt: '/art/loading_portal_art.jpg',
    lootPreview: ['Cristales Astrales', 'Diamantes y Estrellas', 'Esencia Onírica'],
  },
  {
    id: 'portal_ice',
    name: 'Portal de Hielo',
    kind: 'portal',
    riskTag: 'Portal Elemental',
    icon: '❄️',
    color: '#38bdf8',
    description: 'Caverna glaciar del Yeti Ancestral y cristales de escarcha.',
    mapX: 87,
    mapY: 18,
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
    id: 'portal_infernal',
    name: 'Portal Infernal',
    kind: 'portal',
    riskTag: 'Portal Elemental',
    icon: '😈',
    color: '#a855f7',
    description: 'La grieta más profunda de Zar Du. Solo aventureros experimentados.',
    mapX: 16,
    mapY: 79,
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

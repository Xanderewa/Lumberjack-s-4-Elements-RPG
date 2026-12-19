/**
 * Sistema de Base de Supervivencia (estilo Last Day on Earth) con construcción libre
 * y mejora progresiva de 3 niveles:
 *   Nivel 1: Madera
 *   Nivel 2: Madera de Roble
 *   Nivel 3: Salón de Piedra
 */

import { BaseStructure, BaseStructureKind, BaseStructureTier } from './types';

export const BASE_GRID_SIZE = 48; // Alineado con TILE_SIZE del mundo

export interface StructureResourceCost {
  wood?: number;
  stone?: number;
  iron?: number;
  coal?: number;
  gold?: number;
}

export interface StructureTierMeta {
  tier: BaseStructureTier;
  name: string;
  shortLabel: string;
  hpMult: number;
  color: string;
  trimColor: string;
  accentColor: string;
}

export const STRUCTURE_TIERS: Record<BaseStructureTier, StructureTierMeta> = {
  1: {
    tier: 1,
    name: 'Madera',
    shortLabel: 'Nv.1 Madera',
    hpMult: 1,
    color: '#b07b4f',
    trimColor: '#7c4d25',
    accentColor: '#d4a373',
  },
  2: {
    tier: 2,
    name: 'Madera de Roble',
    shortLabel: 'Nv.2 Roble',
    hpMult: 2.2,
    color: '#7c4d2b',
    trimColor: '#4e2f1a',
    accentColor: '#d97706',
  },
  3: {
    tier: 3,
    name: 'Salón de Piedra',
    shortLabel: 'Nv.3 Piedra',
    hpMult: 4.5,
    color: '#7b8794',
    trimColor: '#475569',
    accentColor: '#f59e0b',
  },
};

export interface BaseStructureDefinition {
  kind: BaseStructureKind;
  name: string;
  icon: string;
  description: string;
  baseHp: number;
  blocksMovement: boolean;
  isStation?: boolean;
  upgradable: boolean;
  buildCost: StructureResourceCost;
  upgradeCosts: Record<2 | 3, StructureResourceCost>;
}

export const BASE_STRUCTURE_DEFS: Record<BaseStructureKind, BaseStructureDefinition> = {
  floor: {
    kind: 'floor',
    name: 'Suelo',
    icon: '🟫',
    description: 'Cimiento de la base para apoyar estaciones y muros.',
    baseHp: 120,
    blocksMovement: false,
    upgradable: true,
    buildCost: { wood: 4 },
    upgradeCosts: {
      2: { wood: 8, stone: 2 },
      3: { stone: 12, iron: 2 },
    },
  },
  wall: {
    kind: 'wall',
    name: 'Muro',
    icon: '🧱',
    description: 'Protege la base de incursiones y delimita habitaciones.',
    baseHp: 220,
    blocksMovement: true,
    upgradable: true,
    buildCost: { wood: 6 },
    upgradeCosts: {
      2: { wood: 10, stone: 4 },
      3: { stone: 16, iron: 3 },
    },
  },
  door: {
    kind: 'door',
    name: 'Puerta',
    icon: '🚪',
    description: 'Acceso seguro para entrar y salir de tu fortaleza.',
    baseHp: 180,
    blocksMovement: false,
    upgradable: true,
    buildCost: { wood: 8, iron: 1 },
    upgradeCosts: {
      2: { wood: 12, iron: 2 },
      3: { stone: 14, iron: 4 },
    },
  },
  defense_spike: {
    kind: 'defense_spike',
    name: 'Defensa de Estacas',
    icon: '🛡️',
    description: 'Empalizada con púas que frena y daña enemigos cercanos.',
    baseHp: 190,
    blocksMovement: true,
    upgradable: true,
    buildCost: { wood: 10, stone: 2 },
    upgradeCosts: {
      2: { wood: 14, iron: 2 },
      3: { stone: 14, iron: 5 },
    },
  },
  furnace: {
    kind: 'furnace',
    name: 'Horno de Fundición',
    icon: '🔥',
    description: 'Funde mineral de hierro y oro usando carbón o madera.',
    baseHp: 260,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { stone: 14, wood: 8 },
    upgradeCosts: {
      2: { stone: 20, iron: 4 },
      3: { stone: 30, iron: 10, gold: 40 },
    },
  },
  storage_chest: {
    kind: 'storage_chest',
    name: 'Cofre Almacén',
    icon: '📦',
    description: 'Guarda botín, minerales y armas de forma permanente.',
    baseHp: 200,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 12, iron: 2 },
    upgradeCosts: {
      2: { wood: 16, iron: 4 },
      3: { stone: 12, iron: 8, gold: 30 },
    },
  },
  campfire: {
    kind: 'campfire',
    name: 'Hoguera',
    icon: '🏕️',
    description: 'Da luz cálida y regenera salud al descansar cerca.',
    baseHp: 140,
    blocksMovement: false,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 8, stone: 6 },
    upgradeCosts: {
      2: { wood: 10, stone: 12 },
      3: { stone: 18, iron: 4 },
    },
  },
  workbench: {
    kind: 'workbench',
    name: 'Mesa de Trabajo',
    icon: '🛠️',
    description: 'Estación de crafteo rápido para armas, ropa y mochilas.',
    baseHp: 220,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 14, stone: 4 },
    upgradeCosts: {
      2: { wood: 18, iron: 4 },
      3: { stone: 20, iron: 8, gold: 35 },
    },
  },
};

export const BASE_STRUCTURE_ORDER: BaseStructureKind[] = [
  'floor',
  'wall',
  'door',
  'defense_spike',
  'furnace',
  'storage_chest',
  'campfire',
  'workbench',
];

export interface BaseResourcePool {
  wood: number;
  stone: number;
  iron: number;
  coal?: number;
  gold?: number;
}

export function getStructureMaxHp(kind: BaseStructureKind, tier: BaseStructureTier): number {
  const def = BASE_STRUCTURE_DEFS[kind];
  const meta = STRUCTURE_TIERS[tier];
  return Math.round(def.baseHp * meta.hpMult);
}

export function getStructureTierMeta(tier: BaseStructureTier): StructureTierMeta {
  return STRUCTURE_TIERS[tier];
}

export function snapToBaseGrid(worldX: number, worldY: number): { gx: number; gy: number; x: number; y: number } {
  const gx = Math.round(worldX / BASE_GRID_SIZE);
  const gy = Math.round(worldY / BASE_GRID_SIZE);
  return { gx, gy, x: gx * BASE_GRID_SIZE, y: gy * BASE_GRID_SIZE };
}

export function canAffordStructureCost(pool: BaseResourcePool, cost: StructureResourceCost): boolean {
  if (cost.wood && pool.wood < cost.wood) return false;
  if (cost.stone && pool.stone < cost.stone) return false;
  if (cost.iron && pool.iron < cost.iron) return false;
  if (cost.coal && (pool.coal ?? 0) < cost.coal) return false;
  if (cost.gold && (pool.gold ?? 0) < cost.gold) return false;
  return true;
}

export function getStructureUpgradeCost(structure: BaseStructure): StructureResourceCost | null {
  const def = BASE_STRUCTURE_DEFS[structure.kind];
  if (!def.upgradable || structure.tier >= 3) return null;
  const nextTier = (structure.tier + 1) as 2 | 3;
  return def.upgradeCosts[nextTier];
}

export function canPlaceStructure(
  existing: BaseStructure[],
  gx: number,
  gy: number,
  kind: BaseStructureKind
): { ok: boolean; reason?: string } {
  const occupied = existing.filter((s) => s.gx === gx && s.gy === gy);
  if (kind === 'floor') {
    if (occupied.some((s) => s.kind === 'floor')) {
      return { ok: false, reason: 'Ya hay un suelo aquí.' };
    }
    return { ok: true };
  }
  // No-floor structures can sit on top of a floor, but not overlap each other
  if (occupied.some((s) => s.kind !== 'floor')) {
    return { ok: false, reason: 'Casilla ocupada por otra estructura.' };
  }
  return { ok: true };
}

export function getDemolishRefund(structure: BaseStructure): StructureResourceCost {
  const def = BASE_STRUCTURE_DEFS[structure.kind];
  const base = def.buildCost;
  const factor = 0.5;
  const refund: StructureResourceCost = {};
  if (base.wood) refund.wood = Math.max(1, Math.floor(base.wood * factor * structure.tier));
  if (base.stone) refund.stone = Math.max(1, Math.floor(base.stone * factor * structure.tier));
  if (base.iron) refund.iron = Math.max(1, Math.floor(base.iron * factor));
  return refund;
}

export function hasBaseStation(structures: BaseStructure[] | undefined, kind: BaseStructureKind): boolean {
  if (!structures) return false;
  return structures.some((s) => s.kind === kind);
}

/**
 * Pequeño refugio inicial en la zona de Base Zar Du (cerca del centro del claro),
 * con suelo de madera, dos muros de esquina, puerta, hoguera, cofre almacén y mesa.
 * El jugador puede expandirlo y mejorarlo a Roble (Nv.2) y Salón de Piedra (Nv.3).
 */
export function createDefaultBaseStructures(): BaseStructure[] {
  const cx = 24; // ~1152 px (al este/sur del claro principal de Zar Du)
  const cy = 26; // ~1248 px
  const make = (
    id: string,
    kind: BaseStructureKind,
    gx: number,
    gy: number,
    tier: BaseStructureTier = 1,
    rotation = 0
  ): BaseStructure => {
    const maxHp = getStructureMaxHp(kind, tier);
    return {
      id,
      kind,
      tier,
      gx,
      gy,
      x: gx * BASE_GRID_SIZE,
      y: gy * BASE_GRID_SIZE,
      rotation,
      hp: maxHp,
      maxHp,
    };
  };

  return [
    // Plataforma inicial 3x3 de madera (Nv.1)
    make('base_f_1', 'floor', cx - 1, cy - 1, 1),
    make('base_f_2', 'floor', cx, cy - 1, 1),
    make('base_f_3', 'floor', cx + 1, cy - 1, 1),
    make('base_f_4', 'floor', cx - 1, cy, 1),
    make('base_f_5', 'floor', cx, cy, 1),
    make('base_f_6', 'floor', cx + 1, cy, 1),
    // Muros protectores y puerta (sin solapar con estaciones)
    make('base_w_1', 'wall', cx - 1, cy - 1, 1),
    make('base_w_2', 'wall', cx, cy - 1, 1),
    make('base_w_3', 'wall', cx + 1, cy - 1, 1),
    make('base_w_4', 'wall', cx - 1, cy + 1, 1),
    make('base_d_1', 'door', cx, cy + 1, 1),
    // Estaciones de supervivencia iniciales
    make('base_st_chest', 'storage_chest', cx - 1, cy, 1),
    make('base_st_bench', 'workbench', cx + 1, cy, 1),
    make('base_st_fire', 'campfire', cx + 2, cy + 1, 1),
    make('base_def_1', 'defense_spike', cx - 2, cy + 1, 1),
  ];
}

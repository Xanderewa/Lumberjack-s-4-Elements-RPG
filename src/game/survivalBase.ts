/**
 * Sistema de Base de Supervivencia dedicada 30x30 (estilo Last Day on Earth)
 * con construcción libre, ventanas, estaciones físicas, muebles, movimiento sin pérdida
 * de contenido y mejora progresiva de 3 niveles:
 *   Nivel 1: Madera
 *   Nivel 2: Madera de Roble
 *   Nivel 3: Salón de Piedra
 */

import { BaseStructure, BaseStructureKind, BaseStructureTier } from './types';

export const BASE_GRID_SIZE = 48; // Alineado con TILE_SIZE del mundo
export const BASE_PLOT_SIZE = 30; // Parcela dedicada 30x30
export const BASE_PLOT_MIN = 0;
export const BASE_PLOT_MAX = BASE_PLOT_SIZE - 1; // 29
export const BASE_PLOT_CENTER_GX = 15;
export const BASE_PLOT_CENTER_GY = 15;
export const BASE_WORLD_WIDTH = BASE_PLOT_SIZE * BASE_GRID_SIZE; // 1440 px
export const BASE_WORLD_HEIGHT = BASE_PLOT_SIZE * BASE_GRID_SIZE; // 1440 px

export type BaseStructureCategory = 'estructuras' | 'estaciones' | 'defensas' | 'muebles';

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
  textureUrl: string;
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
    textureUrl: '/textures/packs/tex_base_wood_t1.jpg',
  },
  2: {
    tier: 2,
    name: 'Madera de Roble',
    shortLabel: 'Nv.2 Roble',
    hpMult: 2.3,
    color: '#7c4d2b',
    trimColor: '#4e2f1a',
    accentColor: '#d97706',
    textureUrl: '/textures/packs/tex_base_oak_t2.jpg',
  },
  3: {
    tier: 3,
    name: 'Salón de Piedra',
    shortLabel: 'Nv.3 Piedra',
    hpMult: 4.8,
    color: '#7b8794',
    trimColor: '#475569',
    accentColor: '#f59e0b',
    textureUrl: '/textures/packs/tex_base_stone_t3.jpg',
  },
};

export interface BaseStructureDefinition {
  kind: BaseStructureKind;
  name: string;
  icon: string;
  category: BaseStructureCategory;
  description: string;
  baseHp: number;
  blocksMovement: boolean;
  isStation?: boolean;
  isFloorLike?: boolean; // floor / rug sit underneath walls or furniture
  upgradable: boolean;
  buildCost: StructureResourceCost;
  upgradeCosts: Record<2 | 3, StructureResourceCost>;
}

export const BASE_STRUCTURE_DEFS: Record<BaseStructureKind, BaseStructureDefinition> = {
  floor: {
    kind: 'floor',
    name: 'Suelo',
    icon: '🟫',
    category: 'estructuras',
    description: 'Cimiento de la base para construir habitaciones y apoyar estaciones.',
    baseHp: 120,
    blocksMovement: false,
    isFloorLike: true,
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
    category: 'estructuras',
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
    category: 'estructuras',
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
  window: {
    kind: 'window',
    name: 'Ventana',
    icon: '🪟',
    category: 'estructuras',
    description: 'Muro con ventanal iluminado que deja pasar la luz del claro.',
    baseHp: 165,
    blocksMovement: true,
    upgradable: true,
    buildCost: { wood: 6, stone: 2 },
    upgradeCosts: {
      2: { wood: 10, iron: 2 },
      3: { stone: 14, iron: 3 },
    },
  },
  defense_spike: {
    kind: 'defense_spike',
    name: 'Estacas',
    icon: '🛡️',
    category: 'defensas',
    description: 'Empalizada con púas que frena y daña enemigos cercanos.',
    baseHp: 195,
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
    name: 'Horno',
    icon: '🔥',
    category: 'estaciones',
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
  carpentry_bench: {
    kind: 'carpentry_bench',
    name: 'Carpintería',
    icon: '🪚',
    category: 'estaciones',
    description: 'Asierra troncos en tablones reforzados, vigas, carbón vegetal y cajas.',
    baseHp: 210,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 14, stone: 4 },
    upgradeCosts: {
      2: { wood: 20, iron: 3 },
      3: { stone: 18, iron: 8, gold: 30 },
    },
  },
  recycler: {
    kind: 'recycler',
    name: 'Reciclador',
    icon: '⚙️',
    category: 'estaciones',
    description: 'Tritura piedra y chatarra en lingotes de hierro, carbón, esencia y diamantes.',
    baseHp: 250,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { stone: 12, iron: 4, wood: 6 },
    upgradeCosts: {
      2: { stone: 18, iron: 8 },
      3: { stone: 26, iron: 14, gold: 45 },
    },
  },
  repair_bench: {
    kind: 'repair_bench',
    name: 'Compostura',
    icon: '🛠️',
    category: 'estaciones',
    description: 'Mesa con piedra de afilar y yunque. Reduce un 40% el coste de reparación.',
    baseHp: 230,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 12, iron: 5, stone: 6 },
    upgradeCosts: {
      2: { wood: 16, iron: 8 },
      3: { stone: 22, iron: 12, gold: 40 },
    },
  },
  storage_chest: {
    kind: 'storage_chest',
    name: 'Cofre Pequeño',
    icon: '📦',
    category: 'estaciones',
    description: 'Cofre de madera arqueado (20 huecos). Movible sin perder contenido.',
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
  large_chest: {
    kind: 'large_chest',
    name: 'Cofre Grande',
    icon: '🧰',
    category: 'estaciones',
    description: 'Arcón reforzado con hierro remachado de 30 huecos.',
    baseHp: 290,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 20, iron: 6, stone: 4 },
    upgradeCosts: {
      2: { wood: 24, iron: 10 },
      3: { stone: 18, iron: 14, gold: 45 },
    },
  },
  royal_chest: {
    kind: 'royal_chest',
    name: 'Cofre Real',
    icon: '👑',
    category: 'estaciones',
    description: 'Cofre imperial lacado con filigrana áurea y jade de 40 huecos.',
    baseHp: 380,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 28, iron: 10, gold: 85 },
    upgradeCosts: {
      2: { wood: 32, iron: 14, gold: 120 },
      3: { stone: 24, iron: 18, gold: 180 },
    },
  },
  storage_shelf: {
    kind: 'storage_shelf',
    name: 'Estante Alto',
    icon: '🗄️',
    category: 'estaciones',
    description: 'Estantería alta de 3 niveles con capacidad máxima de 50 huecos.',
    baseHp: 440,
    blocksMovement: true,
    isStation: true,
    upgradable: true,
    buildCost: { wood: 34, iron: 12, stone: 10, gold: 90 },
    upgradeCosts: {
      2: { wood: 40, iron: 16, gold: 140 },
      3: { stone: 30, iron: 22, gold: 210 },
    },
  },
  campfire: {
    kind: 'campfire',
    name: 'Hoguera',
    icon: '🏕️',
    category: 'estaciones',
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
    name: 'Mesa Trabajo',
    icon: '🛠️',
    category: 'estaciones',
    description: 'Estación física de crafteo rápido para armas, ropa y mochilas.',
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
  bed: {
    kind: 'bed',
    name: 'Cama',
    icon: '🛏️',
    category: 'muebles',
    description: 'Cama acogedora de supervivencia que acelera el descanso en casa.',
    baseHp: 130,
    blocksMovement: true,
    upgradable: true,
    buildCost: { wood: 10, gold: 10 },
    upgradeCosts: {
      2: { wood: 14, iron: 2, gold: 25 },
      3: { wood: 18, iron: 4, gold: 60 },
    },
  },
  table: {
    kind: 'table',
    name: 'Mesa',
    icon: '🪑',
    category: 'muebles',
    description: 'Mesa robusta de madera para decorar tu comedor o sala de mapas.',
    baseHp: 110,
    blocksMovement: true,
    upgradable: true,
    buildCost: { wood: 8 },
    upgradeCosts: {
      2: { wood: 12, iron: 1 },
      3: { stone: 10, iron: 2 },
    },
  },
  chair: {
    kind: 'chair',
    name: 'Silla',
    icon: '🪑',
    category: 'muebles',
    description: 'Asiento tallado artesanal para acompañar tu mesa o chimenea.',
    baseHp: 90,
    blocksMovement: false,
    upgradable: true,
    buildCost: { wood: 4 },
    upgradeCosts: {
      2: { wood: 8 },
      3: { wood: 10, iron: 1 },
    },
  },
  torch: {
    kind: 'torch',
    name: 'Antorcha',
    icon: '🕯️',
    category: 'muebles',
    description: 'Ilumina los rincones de tu parcela 30x30 con luz cálida de noche.',
    baseHp: 80,
    blocksMovement: false,
    upgradable: true,
    buildCost: { wood: 3, coal: 1 },
    upgradeCosts: {
      2: { wood: 5, iron: 1 },
      3: { iron: 3, gold: 15 },
    },
  },
  rug: {
    kind: 'rug',
    name: 'Alfombra',
    icon: '🧶',
    category: 'muebles',
    description: 'Tapete tejido que da calidez sobre cualquier suelo de la base.',
    baseHp: 60,
    blocksMovement: false,
    isFloorLike: true,
    upgradable: true,
    buildCost: { wood: 4, gold: 8 },
    upgradeCosts: {
      2: { gold: 24 },
      3: { gold: 55 },
    },
  },
  banner: {
    kind: 'banner',
    name: 'Estandarte',
    icon: '🚩',
    category: 'muebles',
    description: 'Insignia de Zar Du que marca el prestigio de tu fortaleza.',
    baseHp: 95,
    blocksMovement: false,
    upgradable: true,
    buildCost: { wood: 5, gold: 12 },
    upgradeCosts: {
      2: { wood: 8, iron: 2, gold: 25 },
      3: { iron: 4, gold: 60 },
    },
  },
};

export const BASE_STRUCTURE_ORDER: BaseStructureKind[] = [
  'floor',
  'wall',
  'door',
  'window',
  'defense_spike',
  'furnace',
  'carpentry_bench',
  'recycler',
  'repair_bench',
  'storage_chest',
  'large_chest',
  'royal_chest',
  'storage_shelf',
  'campfire',
  'workbench',
  'bed',
  'table',
  'chair',
  'torch',
  'rug',
  'banner',
];

export interface BaseResourcePool {
  wood: number;
  stone: number;
  iron: number;
  coal?: number;
  gold?: number;
}

export function isInsideBasePlot(gx: number, gy: number): boolean {
  return gx >= BASE_PLOT_MIN && gx <= BASE_PLOT_MAX && gy >= BASE_PLOT_MIN && gy <= BASE_PLOT_MAX;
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
  kind: BaseStructureKind,
  opts?: { enforcePlotBounds?: boolean; ignoreStructureId?: string }
): { ok: boolean; reason?: string } {
  if (opts?.enforcePlotBounds !== false && !isInsideBasePlot(gx, gy)) {
    return { ok: false, reason: 'Fuera de tu parcela 30×30.' };
  }
  const occupied = existing.filter(
    (s) => s.gx === gx && s.gy === gy && s.id !== opts?.ignoreStructureId
  );
  if (kind === 'floor') {
    if (occupied.some((s) => s.kind === 'floor')) {
      return { ok: false, reason: 'Ya hay un suelo aquí.' };
    }
    return { ok: true };
  }
  if (kind === 'rug') {
    if (occupied.some((s) => s.kind === 'rug')) {
      return { ok: false, reason: 'Ya hay una alfombra aquí.' };
    }
    return { ok: true };
  }
  // Estructuras normales / estaciones / muebles se apoyan encima de suelo o alfombra
  if (occupied.some((s) => !BASE_STRUCTURE_DEFS[s.kind]?.isFloorLike)) {
    return { ok: false, reason: 'Casilla ocupada por otra estructura.' };
  }
  return { ok: true };
}

/**
 * Mueve una estructura/estación/mueble dentro de la parcela 30x30
 * preservando su nivel, HP y cualquier contenido vinculado (ej. Cofre Almacén).
 */
export function moveStructureInBase(
  existing: BaseStructure[],
  structureId: string,
  targetGx: number,
  targetGy: number,
  rotation?: number
): { ok: boolean; reason?: string; list: BaseStructure[] } {
  const target = existing.find((s) => s.id === structureId);
  if (!target) return { ok: false, reason: 'Estructura no encontrada.', list: existing };

  const check = canPlaceStructure(existing, targetGx, targetGy, target.kind, {
    enforcePlotBounds: true,
    ignoreStructureId: structureId,
  });
  if (!check.ok) return { ok: false, reason: check.reason, list: existing };

  const list = existing.map((s) =>
    s.id === structureId
      ? {
          ...s,
          gx: targetGx,
          gy: targetGy,
          x: targetGx * BASE_GRID_SIZE,
          y: targetGy * BASE_GRID_SIZE,
          rotation: typeof rotation === 'number' ? rotation : s.rotation,
        }
      : s
  );
  return { ok: true, list };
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
 * Refugio inicial acogedor en el centro de la parcela dedicada 30x30 (15, 15).
 * Incluye cimientos, muros, ventanas, puerta, estacas, hoguera, cofre, mesa de trabajo,
 * cama, mesa, antorchas y estandarte.
 */
export function createDefaultBaseStructures(): BaseStructure[] {
  const cx = BASE_PLOT_CENTER_GX; // 15
  const cy = BASE_PLOT_CENTER_GY; // 15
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

  const floors: BaseStructure[] = [];
  for (let gx = cx - 2; gx <= cx + 2; gx++) {
    for (let gy = cy - 2; gy <= cy + 1; gy++) {
      floors.push(make(`base_f_${gx}_${gy}`, 'floor', gx, gy, 1));
    }
  }

  return [
    ...floors,
    // Alfombra interior
    make('base_rug_1', 'rug', cx, cy - 1, 1),
    make('base_rug_2', 'rug', cx, cy, 1),
    // Muros perimetrales con ventanas y puerta frontal
    make('base_w_n1', 'wall', cx - 2, cy - 2, 1),
    make('base_win_n2', 'window', cx - 1, cy - 2, 1),
    make('base_w_n3', 'wall', cx, cy - 2, 1),
    make('base_win_n4', 'window', cx + 1, cy - 2, 1),
    make('base_w_n5', 'wall', cx + 2, cy - 2, 1),
    make('base_w_l1', 'wall', cx - 2, cy - 1, 1, Math.PI / 2),
    make('base_w_l2', 'wall', cx - 2, cy, 1, Math.PI / 2),
    make('base_w_r1', 'wall', cx + 2, cy - 1, 1, Math.PI / 2),
    make('base_w_r2', 'wall', cx + 2, cy, 1, Math.PI / 2),
    make('base_w_s1', 'wall', cx - 2, cy + 1, 1),
    make('base_w_s2', 'wall', cx - 1, cy + 1, 1),
    make('base_d_main', 'door', cx, cy + 1, 1),
    make('base_w_s3', 'wall', cx + 1, cy + 1, 1),
    make('base_w_s4', 'wall', cx + 2, cy + 1, 1),
    // Estaciones de supervivencia iniciales (sin solapar)
    make('base_st_chest', 'storage_chest', cx - 1, cy - 1, 1),
    make('base_st_bench', 'workbench', cx + 1, cy - 1, 1),
    make('base_st_bed', 'bed', cx - 1, cy, 1),
    make('base_st_table', 'table', cx + 1, cy, 1),
    // Patio exterior: Hoguera, antorchas, estandarte y defensas
    make('base_st_fire', 'campfire', cx, cy + 3, 1),
    make('base_torch_1', 'torch', cx - 1, cy + 2, 1),
    make('base_torch_2', 'torch', cx + 1, cy + 2, 1),
    make('base_banner_1', 'banner', cx + 3, cy + 1, 1),
    make('base_def_1', 'defense_spike', cx - 3, cy + 2, 1),
    make('base_def_2', 'defense_spike', cx + 3, cy + 2, 1),
  ];
}

/**
 * Migra guardados anteriores (donde la base estaba cerca de 24,26) al centro de la parcela 30x30 (15,15).
 */
export function normalizeBaseStructuresToPlot(structures?: BaseStructure[]): BaseStructure[] {
  if (!structures || structures.length === 0) return createDefaultBaseStructures();
  const anyOutside = structures.some((s) => !isInsideBasePlot(s.gx, s.gy));
  if (!anyOutside) return structures;
  const xs = structures.map((s) => s.gx);
  const ys = structures.map((s) => s.gy);
  const avgX = Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
  const avgY = Math.round(ys.reduce((a, b) => a + b, 0) / ys.length);
  const dx = BASE_PLOT_CENTER_GX - avgX;
  const dy = BASE_PLOT_CENTER_GY - avgY;
  const shifted = structures.map((s) => {
    const gx = Math.max(BASE_PLOT_MIN, Math.min(BASE_PLOT_MAX, s.gx + dx));
    const gy = Math.max(BASE_PLOT_MIN, Math.min(BASE_PLOT_MAX, s.gy + dy));
    return { ...s, gx, gy, x: gx * BASE_GRID_SIZE, y: gy * BASE_GRID_SIZE };
  });
  return shifted;
}

export const DOOR_OPEN_RADIUS = 78;
export const DOOR_CLOSE_RADIUS = 92;

export function isDoorOpenForPosition(
  door: Pick<BaseStructure, 'x' | 'y'>,
  px: number,
  py: number,
  wasOpen = false
): boolean {
  const dist = Math.hypot(px - door.x, py - door.y);
  return wasOpen ? dist <= DOOR_CLOSE_RADIUS : dist <= DOOR_OPEN_RADIUS;
}

export function getStructureCollisionHalfExtents(
  s: Pick<BaseStructure, 'kind' | 'rotation'>
): { halfW: number; halfH: number } {
  const rotated = Math.abs(Math.sin(s.rotation || 0)) > 0.5;
  if (s.kind === 'wall' || s.kind === 'window' || s.kind === 'door') {
    // 48px wide tile, 14px thick wall matching 3D geometry
    return rotated ? { halfW: 9, halfH: 25 } : { halfW: 25, halfH: 9 };
  }
  if (s.kind === 'defense_spike') {
    return { halfW: 18, halfH: 18 };
  }
  return { halfW: 16, halfH: 16 };
}

function pushOutOfBox(
  px: number,
  py: number,
  bx: number,
  by: number,
  halfW: number,
  halfH: number
): { x: number; y: number } {
  const dx = px - bx;
  const dy = py - by;
  if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
    const ox = halfW - Math.abs(dx);
    const oy = halfH - Math.abs(dy);
    if (ox < oy) return { x: px + (dx >= 0 ? ox : -ox), y: py };
    return { x: px, y: py + (dy >= 0 ? oy : -oy) };
  }
  return { x: px, y: py };
}

export function resolveBaseStructureCollisions(
  x: number,
  y: number,
  entityRadius: number,
  structures: BaseStructure[],
  openDoorIds: Set<string> = new Set()
): { x: number; y: number } {
  let px = x;
  let py = y;
  const r = Math.max(8, entityRadius);

  // Two passes prevent corner tunneling between perpendicular walls
  for (let pass = 0; pass < 2; pass++) {
    for (const s of structures) {
      if (s.kind === 'door') {
        const rotated = Math.abs(Math.sin(s.rotation || 0)) > 0.5;
        if (!openDoorIds.has(s.id)) {
          const ext = getStructureCollisionHalfExtents(s);
          const next = pushOutOfBox(px, py, s.x, s.y, ext.halfW + r, ext.halfH + r);
          px = next.x;
          py = next.y;
        } else {
          // Even while open, solid side door jambs prevent clipping through edges
          const jambOffset = 20;
          for (const side of [-1, 1]) {
            const jx = rotated ? s.x : s.x + side * jambOffset;
            const jy = rotated ? s.y + side * jambOffset : s.y;
            const next = pushOutOfBox(px, py, jx, jy, 5 + r * 0.55, 5 + r * 0.55);
            px = next.x;
            py = next.y;
          }
        }
        continue;
      }

      if (!BASE_STRUCTURE_DEFS[s.kind]?.blocksMovement) continue;
      const ext = getStructureCollisionHalfExtents(s);
      const next = pushOutOfBox(px, py, s.x, s.y, ext.halfW + r, ext.halfH + r);
      px = next.x;
      py = next.y;
    }
  }

  return { x: px, y: py };
}


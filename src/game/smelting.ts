/**
 * Sistema de Recetas Esenciales, Mochilas Expandibles y Cadena de Horno + Fundición.
 * Ejemplo: Mineral de Hierro -> Horno + Carbón/Madera -> Lingote de Hierro -> Espada de Hierro.
 */

import { FurnaceJob } from './types';

export interface EssentialRecipeCost {
  wood?: number;
  stone?: number;
  coal?: number;
  ironOre?: number;
  iron?: number;
  goldOre?: number;
  gold?: number;
  diamonds?: number;
}

export interface EssentialRecipe {
  id: string;
  name: string;
  icon: string;
  category: 'herramientas' | 'armas' | 'armaduras' | 'mochila' | 'estaciones' | 'defensas' | 'muebles';
  description: string;
  chainHint: string;
  requiresFurnace?: boolean;
  cost: EssentialRecipeCost;
  /** Efecto ejecutado por el motor de juego según actionKind. */
  actionKind:
    | 'upgrade_axe'
    | 'upgrade_pickaxe'
    | 'craft_basic_armor'
    | 'upgrade_backpack'
    | 'craft_sword'
    | 'craft_structure';
  targetId?: string;
}

export const ESSENTIAL_RECIPES: EssentialRecipe[] = [
  {
    id: 'rec_axe_basic',
    name: 'Hacha de Leñador',
    icon: '🪓',
    category: 'herramientas',
    description: 'Mejora tu hacha para talar pinos y robles más rápido.',
    chainHint: 'Madera → Hacha → Más madera para tu Base',
    cost: { wood: 14, stone: 6 },
    actionKind: 'upgrade_axe',
  },
  {
    id: 'rec_pickaxe_basic',
    name: 'Pico de Minero',
    icon: '⛏️',
    category: 'herramientas',
    description: 'Extrae piedra, carbón y mineral de hierro en Acantilados.',
    chainHint: 'Madera + Piedra → Pico → Mineral de Hierro y Carbón',
    cost: { wood: 12, stone: 10 },
    actionKind: 'upgrade_pickaxe',
  },
  {
    id: 'rec_basic_armor',
    name: 'Ropa de Superviviente',
    icon: '🧥',
    category: 'armaduras',
    description: 'Armadura básica acolchada (+35 HP y reduce el daño recibido).',
    chainHint: 'Madera + Piedra → Defensa inicial en Bosques',
    cost: { wood: 16, stone: 8 },
    actionKind: 'craft_basic_armor',
    targetId: 'armor_leather',
  },
  {
    id: 'rec_backpack_1',
    name: 'Mochila de Explorador (26 ranuras)',
    icon: '🎒',
    category: 'mochila',
    description: 'Amplía la mochila de 20 a 26 espacios para saqueos.',
    chainHint: 'Madera + Hierro fundido → +6 espacios',
    cost: { wood: 24, iron: 4, gold: 40 },
    actionKind: 'upgrade_backpack',
    targetId: '1',
  },
  {
    id: 'rec_backpack_2',
    name: 'Mochila Táctica (32 ranuras)',
    icon: '🎒',
    category: 'mochila',
    description: 'Amplía la mochila de 26 a 32 espacios.',
    chainHint: 'Hierro + Oro + Diamantes → +6 espacios',
    cost: { wood: 35, iron: 10, gold: 120, diamonds: 2 },
    actionKind: 'upgrade_backpack',
    targetId: '2',
  },
  {
    id: 'rec_backpack_3',
    name: 'Mochila de Expedición (40 ranuras)',
    icon: '🎒',
    category: 'mochila',
    description: 'Capacidad máxima para incursiones a la Mansión y Bandidos.',
    chainHint: 'Hierro + Oro + Diamantes → Capacidad Máxima',
    cost: { wood: 50, iron: 18, gold: 260, diamonds: 5 },
    actionKind: 'upgrade_backpack',
    targetId: '3',
  },
  {
    id: 'rec_sword_wood',
    name: 'Espada de Madera',
    icon: '🗡️',
    category: 'armas',
    description: 'Arma ligera inicial para defenderte de lobos y slimes.',
    chainHint: 'Talar árboles → Espada de Madera',
    cost: { wood: 8 },
    actionKind: 'craft_sword',
    targetId: 'sword_wood',
  },
  {
    id: 'rec_sword_stone',
    name: 'Espada de Piedra',
    icon: '⚔️',
    category: 'armas',
    description: 'Buen filo temprano antes de fundir hierro.',
    chainHint: 'Madera + Piedra → Espada de Piedra',
    cost: { wood: 14, stone: 12 },
    actionKind: 'craft_sword',
    targetId: 'sword_stone',
  },
  {
    id: 'rec_sword_iron',
    name: 'Espada de Hierro Forjado',
    icon: '⚔️',
    category: 'armas',
    description: 'Hoja resistente forjada con lingotes fundidos en tu Horno.',
    chainHint: 'Mineral Hierro → Horno + Carbón → Lingote → Espada',
    requiresFurnace: true,
    cost: { wood: 12, iron: 6, gold: 30 },
    actionKind: 'craft_sword',
    targetId: 'sword_iron',
  },
  {
    id: 'rec_furnace',
    name: 'Horno de Fundición',
    icon: '🔥',
    category: 'estaciones',
    description: 'Estación obligatoria para fundir hierro y oro en bruto.',
    chainHint: 'Piedra + Madera → Horno → Fundir Lingotes',
    cost: { stone: 14, wood: 8 },
    actionKind: 'craft_structure',
    targetId: 'furnace',
  },
  {
    id: 'rec_storage_chest',
    name: 'Cofre Pequeño (20 ranuras)',
    icon: '📦',
    category: 'estaciones',
    description: 'Cofre arqueado de madera en tu Base Zar Du para guardar botín.',
    chainHint: 'Madera + Hierro → Cofre Pequeño (20 huecos)',
    cost: { wood: 12, iron: 2 },
    actionKind: 'craft_structure',
    targetId: 'storage_chest',
  },
  {
    id: 'rec_large_chest',
    name: 'Cofre Grande Reforzado (30 ranuras)',
    icon: '🧰',
    category: 'estaciones',
    description: 'Arcón reforzado con placas de hierro para expediciones largas.',
    chainHint: 'Madera + Piedra + Hierro → Cofre Grande (30 huecos)',
    cost: { wood: 20, iron: 6, stone: 4 },
    actionKind: 'craft_structure',
    targetId: 'large_chest',
  },
  {
    id: 'rec_royal_chest',
    name: 'Cofre Real Imperial (40 ranuras)',
    icon: '👑',
    category: 'estaciones',
    description: 'Laca carmesí con dragones dorados y 40 huecos blindados.',
    chainHint: 'Madera + Hierro + Oro → Cofre Real (40 huecos)',
    cost: { wood: 28, iron: 10, gold: 85 },
    actionKind: 'craft_structure',
    targetId: 'royal_chest',
  },
  {
    id: 'rec_storage_shelf',
    name: 'Estante Alto (50 ranuras)',
    icon: '🗄️',
    category: 'estaciones',
    description: 'Estantería triple de almacén imperial con capacidad máxima.',
    chainHint: 'Madera + Hierro + Piedra + Oro → Estante (50 huecos)',
    cost: { wood: 34, iron: 12, stone: 10, gold: 90 },
    actionKind: 'craft_structure',
    targetId: 'storage_shelf',
  },
  {
    id: 'rec_campfire',
    name: 'Hoguera de Base',
    icon: '🏕️',
    category: 'estaciones',
    description: 'Ilumina tu refugio y recupera vida estando cerca.',
    chainHint: 'Madera + Piedra → Hoguera de descanso',
    cost: { wood: 8, stone: 6 },
    actionKind: 'craft_structure',
    targetId: 'campfire',
  },
  {
    id: 'rec_workbench',
    name: 'Mesa de Trabajo',
    icon: '🛠️',
    category: 'estaciones',
    description: 'Estación física de crafteo rápido dentro de tu parcela 30×30.',
    chainHint: 'Madera + Piedra → Mesa de Trabajo en Base',
    cost: { wood: 14, stone: 4 },
    actionKind: 'craft_structure',
    targetId: 'workbench',
  },
  {
    id: 'rec_window',
    name: 'Muro con Ventana',
    icon: '🪟',
    category: 'defensas',
    description: 'Protege tus salas dejando entrar luz solar y visibilidad.',
    chainHint: 'Madera + Piedra → Ventana (Nv.1→2→3)',
    cost: { wood: 6, stone: 2 },
    actionKind: 'craft_structure',
    targetId: 'window',
  },
  {
    id: 'rec_defense_spike',
    name: 'Defensa de Estacas',
    icon: '🛡️',
    category: 'defensas',
    description: 'Empalizada con púas para frenar bandidos y bestias nocturnas.',
    chainHint: 'Madera + Piedra → Perímetro defensivo',
    cost: { wood: 10, stone: 2 },
    actionKind: 'craft_structure',
    targetId: 'defense_spike',
  },
  {
    id: 'rec_bed',
    name: 'Cama de Supervivencia',
    icon: '🛏️',
    category: 'muebles',
    description: 'Descansa en tu base 30×30 para recuperar vitalidad rápidamente.',
    chainHint: 'Madera + Oro → Mueble de descanso',
    cost: { wood: 10, gold: 10 },
    actionKind: 'craft_structure',
    targetId: 'bed',
  },
  {
    id: 'rec_table',
    name: 'Mesa de Comedor',
    icon: '🪑',
    category: 'muebles',
    description: 'Mesa artesanal robusta para equipar el interior de tu refugio.',
    chainHint: 'Madera → Mueble interior',
    cost: { wood: 8 },
    actionKind: 'craft_structure',
    targetId: 'table',
  },
  {
    id: 'rec_chair',
    name: 'Silla Tallada',
    icon: '🪑',
    category: 'muebles',
    description: 'Asiento de madera ideal junto a tu mesa u hoguera.',
    chainHint: 'Madera → Asiento decorativo',
    cost: { wood: 4 },
    actionKind: 'craft_structure',
    targetId: 'chair',
  },
  {
    id: 'rec_torch',
    name: 'Antorcha de Pie',
    icon: '🕯️',
    category: 'muebles',
    description: 'Iluminación cálida para las noches dentro de tu parcela 30×30.',
    chainHint: 'Madera + Carbón → Antorcha luminosa',
    cost: { wood: 3, coal: 1 },
    actionKind: 'craft_structure',
    targetId: 'torch',
  },
  {
    id: 'rec_rug',
    name: 'Alfombra Tejida',
    icon: '🧶',
    category: 'muebles',
    description: 'Viste los suelos de madera, roble o piedra con calidez medieval.',
    chainHint: 'Madera + Oro → Tapete decorativo',
    cost: { wood: 4, gold: 8 },
    actionKind: 'craft_structure',
    targetId: 'rug',
  },
  {
    id: 'rec_banner',
    name: 'Estandarte de Zar Du',
    icon: '🚩',
    category: 'muebles',
    description: 'Estandarte real que corona la entrada de tu base.',
    chainHint: 'Madera + Oro → Insignia de fortaleza',
    cost: { wood: 5, gold: 12 },
    actionKind: 'craft_structure',
    targetId: 'banner',
  },
];

export const BACKPACK_SLOTS_BY_LEVEL: Record<number, number> = {
  0: 20,
  1: 26,
  2: 32,
  3: 40,
};

export function getBackpackCapacity(level = 0): number {
  const clamped = Math.max(0, Math.min(3, Math.floor(level)));
  return BACKPACK_SLOTS_BY_LEVEL[clamped] || 20;
}

export interface SmeltingRecipe {
  id: 'iron_ingot' | 'gold_bar' | 'charcoal';
  name: string;
  icon: string;
  description: string;
  inputKey: 'ironOre' | 'goldOre' | 'wood';
  inputLabel: string;
  inputCount: number;
  fuelOptions: Array<{ key: 'coal' | 'wood'; label: string; count: number; icon: string }>;
  outputKey: 'iron' | 'gold' | 'coal';
  outputLabel: string;
  outputCount: number;
  durationMs: number;
}

export const SMELTING_RECIPES: SmeltingRecipe[] = [
  {
    id: 'iron_ingot',
    name: 'Lingote de Hierro',
    icon: '🔩',
    description: 'Funde mineral de hierro extraído en los Acantilados.',
    inputKey: 'ironOre',
    inputLabel: 'Mineral de Hierro',
    inputCount: 2,
    fuelOptions: [
      { key: 'coal', label: 'Carbón', count: 1, icon: '⚫' },
      { key: 'wood', label: 'Madera', count: 3, icon: '🪵' },
    ],
    outputKey: 'iron',
    outputLabel: 'Lingote de Hierro',
    outputCount: 1,
    durationMs: 6000,
  },
  {
    id: 'gold_bar',
    name: 'Oro Refinado',
    icon: '🪙',
    description: 'Convierte mineral de oro en lingotes y monedas de valor.',
    inputKey: 'goldOre',
    inputLabel: 'Mineral de Oro',
    inputCount: 1,
    fuelOptions: [
      { key: 'coal', label: 'Carbón', count: 1, icon: '⚫' },
      { key: 'wood', label: 'Madera', count: 4, icon: '🪵' },
    ],
    outputKey: 'gold',
    outputLabel: 'Oro',
    outputCount: 25,
    durationMs: 8000,
  },
  {
    id: 'charcoal',
    name: 'Carbón Vegetal',
    icon: '⚫',
    description: 'Quema troncos en el horno para obtener combustible eficiente.',
    inputKey: 'wood',
    inputLabel: 'Madera',
    inputCount: 4,
    fuelOptions: [
      { key: 'wood', label: 'Leña extra', count: 1, icon: '🪵' },
    ],
    outputKey: 'coal',
    outputLabel: 'Carbón',
    outputCount: 2,
    durationMs: 4000,
  },
];

export interface SmeltResourceSnapshot {
  wood: number;
  coal: number;
  ironOre: number;
  goldOre: number;
}

export function canStartSmelt(
  resources: SmeltResourceSnapshot,
  recipe: SmeltingRecipe,
  fuelKey: 'coal' | 'wood'
): { ok: boolean; reason?: string } {
  const fuel = recipe.fuelOptions.find((f) => f.key === fuelKey);
  if (!fuel) return { ok: false, reason: 'Combustible inválido.' };
  const ownedInput = resources[recipe.inputKey] ?? 0;
  if (ownedInput < recipe.inputCount) {
    return { ok: false, reason: `Falta ${recipe.inputLabel} (${recipe.inputCount}).` };
  }
  const requiredFuel = recipe.inputKey === fuelKey ? recipe.inputCount + fuel.count : fuel.count;
  const ownedFuel = resources[fuelKey] ?? 0;
  if (ownedFuel < requiredFuel) {
    return { ok: false, reason: `Falta ${fuel.label} (${fuel.count}).` };
  }
  return { ok: true };
}

export function createFurnaceJob(
  recipe: SmeltingRecipe,
  fuelKey: 'coal' | 'wood',
  nowMs = Date.now()
): FurnaceJob {
  return {
    id: `smelt_${recipe.id}_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    recipeId: recipe.id,
    outputKey: recipe.outputKey,
    outputCount: recipe.outputCount,
    fuelUsed: fuelKey,
    startedAt: nowMs,
    endsAt: nowMs + recipe.durationMs,
  };
}

export function getSmeltProgress(job: FurnaceJob, nowMs = Date.now()): number {
  const total = Math.max(1, job.endsAt - job.startedAt);
  const elapsed = Math.max(0, nowMs - job.startedAt);
  return Math.min(1, elapsed / total);
}

export function collectCompletedSmeltJobs(
  queue: FurnaceJob[],
  nowMs = Date.now()
): {
  remaining: FurnaceJob[];
  completed: FurnaceJob[];
  totals: { iron: number; gold: number; coal: number };
} {
  const remaining: FurnaceJob[] = [];
  const completed: FurnaceJob[] = [];
  const totals = { iron: 0, gold: 0, coal: 0 };

  for (const job of queue) {
    if (nowMs >= job.endsAt) {
      completed.push(job);
      totals[job.outputKey] = (totals[job.outputKey] || 0) + job.outputCount;
    } else {
      remaining.push(job);
    }
  }
  return { remaining, completed, totals };
}

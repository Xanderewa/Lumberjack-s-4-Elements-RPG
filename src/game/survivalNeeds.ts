import { DungeonId, PlayerStats } from './types';

export type FoodDishId =
  | 'roasted_fish'
  | 'roasted_meat'
  | 'imperial_stew'
  | 'water_canteen'
  | 'berry_tea';

export interface CookingRecipe {
  id: FoodDishId;
  name: string;
  icon: string;
  artUrl: string;
  description: string;
  hungerGain: number;
  thirstGain: number;
  healHp: number;
  restoreMp: number;
  tempDelta: number;
  wellFedSeconds?: number;
  cost: {
    fish?: number;
    rawMeat?: number;
    wildBerries?: number;
    wood?: number;
    coal?: number;
    water?: number;
  };
}

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'roasted_fish',
    name: 'Trucha Asada con Hierbas',
    icon: '🐟',
    artUrl: '/assets/ai/roasted_fish.jpg',
    description: 'Pescado dorado a las brasas. Restaura hambre y salud.',
    hungerGain: 40,
    thirstGain: 5,
    healHp: 22,
    restoreMp: 5,
    tempDelta: 2,
    cost: { fish: 1, wood: 1 },
  },
  {
    id: 'roasted_meat',
    name: 'Brocheta Imperial',
    icon: '🍖',
    artUrl: '/assets/ai/roasted_meat.jpg',
    description: 'Carne salvaje asada al romero. Ideal antes de combatir jefes.',
    hungerGain: 48,
    thirstGain: 0,
    healHp: 30,
    restoreMp: 0,
    tempDelta: 3,
    wellFedSeconds: 30,
    cost: { rawMeat: 1, wood: 1 },
  },
  {
    id: 'imperial_stew',
    name: 'Estofado Imperial',
    icon: '🍲',
    artUrl: '/assets/ai/imperial_stew.jpg',
    description: 'Guiso caliente que llena hambre, sed y otorga +15% ATQ (60s).',
    hungerGain: 65,
    thirstGain: 32,
    healHp: 65,
    restoreMp: 25,
    tempDelta: 6,
    wellFedSeconds: 60,
    cost: { rawMeat: 1, fish: 1, wildBerries: 1, wood: 2 },
  },
  {
    id: 'water_canteen',
    name: 'Cantimplora Purificada',
    icon: '💧',
    artUrl: '/assets/ai/water_canteen.jpg',
    description: 'Agua hervida y fresca. Hidrata y calma el calor volcánico.',
    hungerGain: 0,
    thirstGain: 60,
    healHp: 8,
    restoreMp: 18,
    tempDelta: -7,
    cost: { wood: 1 },
  },
  {
    id: 'berry_tea',
    name: 'Infusión del Bosque',
    icon: '🫐',
    artUrl: '/assets/ai/berry_tea.jpg',
    description: 'Té tibio de bayas silvestres. Regenera maná y da calidez.',
    hungerGain: 22,
    thirstGain: 38,
    healHp: 18,
    restoreMp: 35,
    tempDelta: 5,
    cost: { wildBerries: 2, wood: 1 },
  },
];

export type SurvivalTempState = 'freezing' | 'cold' | 'comfortable' | 'hot' | 'overheating';

export interface SurvivalTickResult {
  hunger: number;
  thirst: number;
  temperature: number;
  wellFedTimer: number;
  tempState: SurvivalTempState;
  isStarving: boolean;
  isDehydrated: boolean;
  hpDelta: number;
  speedMult: number;
  attackMult: number;
  isNightDanger: boolean;
}

export function getAmbientTemperature(dungeonId: DungeonId, dayTime: number, nearFire: boolean): number {
  const isNight = dayTime < 0.2 || dayTime > 0.78;
  let base = 22;
  if (dungeonId === 'ice') base = -4;
  else if (dungeonId === 'lava' || dungeonId === 'infernal_lands') base = 44;
  else if (dungeonId === 'fire' || dungeonId === 'infernal') base = 39;
  else if (dungeonId === 'cosmic_void') base = 4;
  else if (dungeonId === 'survival_base' || dungeonId === 'overworld' || dungeonId === 'regional_zone') {
    base = isNight ? 11 : 23;
  } else if (dungeonId === 'subterranean') base = 15;
  else if (dungeonId === 'house_interior' || dungeonId === 'castle_interior') base = 22;

  if (nearFire) {
    if (base < 24) return Math.min(25, base + 14);
    return base;
  }
  return base;
}

export function getTempState(temp: number): SurvivalTempState {
  if (temp <= 4) return 'freezing';
  if (temp <= 11) return 'cold';
  if (temp >= 40) return 'overheating';
  if (temp >= 34) return 'hot';
  return 'comfortable';
}

export function tickSurvivalNeeds(params: {
  hunger: number;
  thirst: number;
  temperature: number;
  wellFedTimer: number;
  dungeonId: DungeonId;
  dayTime: number;
  nearFire: boolean;
  dtSec: number;
  isAnarchic?: boolean;
}): SurvivalTickResult {
  const {
    dungeonId,
    dayTime,
    nearFire,
    dtSec,
    isAnarchic = false,
  } = params;
  const safeDt = Math.max(0, Math.min(10, dtSec));
  const drainMult = isAnarchic ? 1.35 : 1.0;

  // Calm survival drain rates (~15-20 min full cycle so gameplay stays fun, not tedious)
  const isSafeInterior = dungeonId === 'house_interior' || dungeonId === 'castle_interior';
  const hungerDrain = isSafeInterior ? 0.025 : 0.075;
  const thirstDrain = (isSafeInterior ? 0.035 : 0.11) * (params.temperature >= 34 ? 1.45 : 1.0);

  const hunger = Math.max(0, Math.min(100, params.hunger - hungerDrain * drainMult * safeDt));
  const thirst = Math.max(0, Math.min(100, params.thirst - thirstDrain * drainMult * safeDt));
  const targetTemp = getAmbientTemperature(dungeonId, dayTime, nearFire);
  const lerpRate = Math.min(1, safeDt * 0.22);
  const temperature = Math.max(-12, Math.min(52, params.temperature + (targetTemp - params.temperature) * lerpRate));
  const wellFedTimer = Math.max(0, params.wellFedTimer - safeDt);

  const tempState = getTempState(temperature);
  const isStarving = hunger <= 10;
  const isDehydrated = thirst <= 10;
  const isNightDanger = (dayTime < 0.2 || dayTime > 0.78) && !nearFire &&
    (dungeonId === 'overworld' || dungeonId === 'regional_zone' || dungeonId === 'survival_base');

  let hpDelta = 0;
  let speedMult = 1.0;
  let attackMult = wellFedTimer > 0 ? 1.15 : 1.0;

  if (wellFedTimer > 0) {
    hpDelta += 0.65 * safeDt;
    speedMult += 0.06;
  }
  if (isStarving) {
    hpDelta -= 1.2 * safeDt;
    speedMult -= 0.15;
  }
  if (isDehydrated) {
    hpDelta -= 1.5 * safeDt;
    speedMult -= 0.18;
  }
  if (tempState === 'freezing') {
    hpDelta -= 1.6 * safeDt;
    speedMult -= 0.2;
  } else if (tempState === 'overheating') {
    hpDelta -= 1.4 * safeDt;
  }

  return {
    hunger,
    thirst,
    temperature,
    wellFedTimer,
    tempState,
    isStarving,
    isDehydrated,
    hpDelta,
    speedMult: Math.max(0.55, speedMult),
    attackMult,
    isNightDanger,
  };
}

export function canCookRecipe(stats: PlayerStats, recipe: CookingRecipe): boolean {
  if (recipe.cost.fish && (stats.fish || 0) < recipe.cost.fish) return false;
  if (recipe.cost.rawMeat && (stats.rawMeat || 0) < recipe.cost.rawMeat) return false;
  if (recipe.cost.wildBerries && (stats.wildBerries || 0) < recipe.cost.wildBerries) return false;
  if (recipe.cost.wood && (stats.wood || 0) < recipe.cost.wood) return false;
  if (recipe.cost.coal && (stats.coal || 0) < recipe.cost.coal) return false;
  return true;
}

export function consumeFoodDish(stats: PlayerStats, dishId: FoodDishId): {
  stats: PlayerStats;
  consumed: boolean;
  label: string;
} {
  const recipe = COOKING_RECIPES.find((r) => r.id === dishId);
  if (!recipe) return { stats, consumed: false, label: '' };

  const countField: Record<FoodDishId, keyof PlayerStats> = {
    roasted_fish: 'roastedFish',
    roasted_meat: 'roastedMeat',
    imperial_stew: 'imperialStew',
    water_canteen: 'waterCanteen',
    berry_tea: 'berryTea',
  };
  const field = countField[dishId];
  const currentCount = Number(stats[field] || 0);
  if (currentCount <= 0) return { stats, consumed: false, label: '' };

  const next: PlayerStats = {
    ...stats,
    [field]: currentCount - 1,
    hunger: Math.min(100, (stats.hunger ?? 100) + recipe.hungerGain),
    thirst: Math.min(100, (stats.thirst ?? 100) + recipe.thirstGain),
    hp: Math.min(stats.maxHp, stats.hp + recipe.healHp),
    mp: Math.min(stats.maxMp, stats.mp + recipe.restoreMp),
    temperature: Math.max(-10, Math.min(50, (stats.temperature ?? 22) + recipe.tempDelta)),
    wellFedTimer: recipe.wellFedSeconds
      ? Math.max(stats.wellFedTimer || 0, recipe.wellFedSeconds)
      : (stats.wellFedTimer || 0),
  };

  return {
    stats: next,
    consumed: true,
    label: recipe.name,
  };
}

export function computeBedRest(stats: PlayerStats, dayTime: number): {
  stats: PlayerStats;
  nextDayTime: number;
} {
  const nextStats: PlayerStats = {
    ...stats,
    hp: stats.maxHp,
    mp: stats.maxMp,
    energy: Math.min(stats.maxEnergy ?? 500, (stats.energy ?? 500) + 35),
    hunger: Math.max(25, (stats.hunger ?? 100) - 8),
    thirst: Math.max(25, (stats.thirst ?? 100) - 10),
    temperature: 22,
    poisonTimer: 0,
    curseTimer: 0,
  };
  // Advance night/sunset cleanly to crisp dawn
  const nextDayTime = dayTime < 0.2 || dayTime > 0.68 ? 0.24 : Math.min(0.85, dayTime + 0.08);
  return { stats: nextStats, nextDayTime };
}

import { DungeonId } from './types';

export type WeatherKind = 'clear' | 'rain' | 'storm' | 'snow' | 'ember_ash';

export interface WeatherState {
  kind: WeatherKind;
  label: string;
  icon: string;
  color: string;
  tempDelta: number;
  fishingLuckMult: number;
  fogBoost: number;
  durationSec: number;
  elapsedSec: number;
  lightningFlash: number;
}

export const WEATHER_META: Record<
  WeatherKind,
  { label: string; icon: string; color: string; tempDelta: number; fishingLuckMult: number; fogBoost: number }
> = {
  clear: {
    label: 'Despejado',
    icon: '☀️',
    color: '#fde047',
    tempDelta: 0,
    fishingLuckMult: 1.0,
    fogBoost: 0,
  },
  rain: {
    label: 'Lluvia Imperial',
    icon: '🌧️',
    color: '#7dd3fc',
    tempDelta: -4,
    fishingLuckMult: 1.25,
    fogBoost: 0.004,
  },
  storm: {
    label: 'Tormenta Eléctrica',
    icon: '⛈️',
    color: '#c084fc',
    tempDelta: -6,
    fishingLuckMult: 1.38,
    fogBoost: 0.007,
  },
  snow: {
    label: 'Ventisca Glacial',
    icon: '❄️',
    color: '#bae6fd',
    tempDelta: -8,
    fishingLuckMult: 1.1,
    fogBoost: 0.006,
  },
  ember_ash: {
    label: 'Ceniza Volcánica',
    icon: '🔥',
    color: '#fb923c',
    tempDelta: 5,
    fishingLuckMult: 0.9,
    fogBoost: 0.004,
  },
};

export function createWeatherState(kind: WeatherKind = 'clear', durationSec = 55): WeatherState {
  const m = WEATHER_META[kind];
  return {
    kind,
    label: m.label,
    icon: m.icon,
    color: m.color,
    tempDelta: m.tempDelta,
    fishingLuckMult: m.fishingLuckMult,
    fogBoost: m.fogBoost,
    durationSec,
    elapsedSec: 0,
    lightningFlash: 0,
  };
}

export function pickNextWeatherForDungeon(dungeonId: DungeonId, roll = Math.random()): WeatherKind {
  if (dungeonId === 'ice') return roll < 0.72 ? 'snow' : 'clear';
  if (dungeonId === 'lava' || dungeonId === 'fire' || dungeonId === 'infernal_lands') {
    return roll < 0.68 ? 'ember_ash' : 'clear';
  }
  if (dungeonId === 'house_interior' || dungeonId === 'castle_interior' || dungeonId === 'subterranean') {
    return 'clear';
  }
  if (dungeonId === 'cosmic_void' || dungeonId === 'imagination') return 'clear';

  // Overworld / survival_base / regional_zone
  if (roll < 0.45) return 'clear';
  if (roll < 0.75) return 'rain';
  if (roll < 0.92) return 'storm';
  return 'snow';
}

export function stepWeather(
  state: WeatherState,
  dungeonId: DungeonId,
  dtSec: number,
  rollFn: () => number = Math.random
): WeatherState {
  const safeDt = Math.max(0, Math.min(5, dtSec));
  const allowedForced = getForcedWeatherForDungeon(dungeonId);
  if (allowedForced && state.kind !== allowedForced) {
    return createWeatherState(allowedForced, 48);
  }

  const elapsedSec = state.elapsedSec + safeDt;
  let lightningFlash = Math.max(0, state.lightningFlash - safeDt * 2.8);
  if (state.kind === 'storm' && lightningFlash <= 0 && rollFn() < safeDt * 0.16) {
    lightningFlash = 1.0;
  }

  if (elapsedSec >= state.durationSec) {
    const nextKind = pickNextWeatherForDungeon(dungeonId, rollFn());
    return createWeatherState(nextKind, 42 + rollFn() * 38);
  }

  return {
    ...state,
    elapsedSec,
    lightningFlash,
  };
}

function getForcedWeatherForDungeon(dungeonId: DungeonId): WeatherKind | null {
  if (dungeonId === 'house_interior' || dungeonId === 'castle_interior' || dungeonId === 'subterranean' || dungeonId === 'cosmic_void' || dungeonId === 'imagination') {
    return 'clear';
  }
  if (dungeonId === 'ice') return 'snow';
  if (dungeonId === 'lava' || dungeonId === 'fire' || dungeonId === 'infernal_lands') return 'ember_ash';
  return null;
}

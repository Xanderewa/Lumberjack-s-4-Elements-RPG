import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COOKING_RECIPES,
  canCookRecipe,
  computeBedRest,
  consumeFoodDish,
  getAmbientTemperature,
  getTempState,
  tickSurvivalNeeds,
} from './survivalNeeds';
import { createInitialStats } from './storage';

test('getAmbientTemperature reacts to biome, night, and campfire warmth', () => {
  assert.equal(getAmbientTemperature('ice', 0.5, false), -4);
  assert.ok(getAmbientTemperature('ice', 0.5, true) > getAmbientTemperature('ice', 0.5, false));
  assert.equal(getAmbientTemperature('lava', 0.5, false), 44);
  assert.equal(getAmbientTemperature('survival_base', 0.1, false), 11);
  assert.equal(getAmbientTemperature('survival_base', 0.5, false), 23);
  assert.equal(getTempState(-4), 'freezing');
  assert.equal(getTempState(22), 'comfortable');
  assert.equal(getTempState(44), 'overheating');
});

test('tickSurvivalNeeds drains hunger/thirst, buffs wellFed, and penalizes starving/freezing', () => {
  const calm = tickSurvivalNeeds({
    hunger: 80,
    thirst: 80,
    temperature: 22,
    wellFedTimer: 30,
    dungeonId: 'survival_base',
    dayTime: 0.45,
    nearFire: true,
    dtSec: 2,
  });
  assert.ok(calm.hunger < 80);
  assert.ok(calm.thirst < 80);
  assert.equal(calm.attackMult, 1.15);
  assert.ok(calm.hpDelta > 0);
  assert.equal(calm.isStarving, false);

  const freezing = tickSurvivalNeeds({
    hunger: 5,
    thirst: 5,
    temperature: -5,
    wellFedTimer: 0,
    dungeonId: 'ice',
    dayTime: 0.1,
    nearFire: false,
    dtSec: 2,
    isAnarchic: true,
  });
  assert.equal(freezing.isStarving, true);
  assert.equal(freezing.isDehydrated, true);
  assert.equal(freezing.tempState, 'freezing');
  assert.ok(freezing.hpDelta < 0);
  assert.ok(freezing.speedMult < 0.7);
});

test('canCookRecipe, consumeFoodDish, and computeBedRest work deterministically', () => {
  const stats = createInitialStats();
  stats.rawMeat = 2;
  stats.fish = 2;
  stats.wildBerries = 2;
  stats.wood = 5;
  stats.imperialStew = 1;
  stats.hunger = 30;
  stats.thirst = 40;
  stats.hp = 50;
  stats.mp = 20;

  const stew = COOKING_RECIPES.find((r) => r.id === 'imperial_stew')!;
  assert.equal(canCookRecipe(stats, stew), true);

  const noWood = { ...stats, wood: 0 };
  assert.equal(canCookRecipe(noWood, stew), false);

  const ate = consumeFoodDish(stats, 'imperial_stew');
  assert.equal(ate.consumed, true);
  assert.equal(ate.stats.imperialStew, 0);
  assert.ok((ate.stats.hunger ?? 0) > 80);
  assert.ok((ate.stats.wellFedTimer ?? 0) >= 60);

  const rested = computeBedRest({ ...stats, hp: 20, mp: 10, temperature: 2 }, 0.88);
  assert.equal(rested.stats.hp, rested.stats.maxHp);
  assert.equal(rested.stats.mp, rested.stats.maxMp);
  assert.equal(rested.stats.temperature, 22);
  assert.equal(rested.nextDayTime, 0.24);
});

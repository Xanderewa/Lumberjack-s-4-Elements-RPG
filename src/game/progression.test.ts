import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DURABILITY,
  applyRepairToStats,
  canUnlockSkill,
  canUpgradeSkill,
  drainArmorDurabilityInStats,
  drainToolDurabilityInStats,
  drainWeaponDurabilityInStats,
  getArmorDurability,
  getArmorRarity,
  getDurabilityMultiplier,
  getRepairCost,
  getSkillCooldownMult,
  getSkillLevel,
  getSkillPowerMult,
  getSwordRarity,
  getToolDurability,
  getToolRarity,
  getWeaponDurability,
  isSkillUnlockedInStats,
  unlockSkillInStats,
  upgradeSkillInStats,
} from './progression';
import { ARMORS_DATABASE, SWORDS_DATABASE } from './rules';
import { createInitialStats } from './storage';

test('rarity classification maps weapons, armor and tools across all 5 tiers', () => {
  const rarities = new Set(SWORDS_DATABASE.map((s) => getSwordRarity(s)));
  assert.ok(rarities.has('comun'));
  assert.ok(rarities.has('raro'));
  assert.ok(rarities.has('epico'));
  assert.ok(rarities.has('legendario'));
  assert.ok(rarities.has('supremo'));

  const armorRarities = new Set(ARMORS_DATABASE.map((a) => getArmorRarity(a)));
  assert.ok(armorRarities.has('comun'));
  assert.ok(armorRarities.has('legendario'));
  assert.ok(armorRarities.has('supremo'));

  assert.equal(getToolRarity(0), 'comun');
  assert.equal(getToolRarity(1), 'raro');
  assert.equal(getToolRarity(3), 'epico');
  assert.equal(getToolRarity(4), 'legendario');
  assert.equal(getToolRarity(6), 'supremo');
});

test('durability drains, floors safely at 0 without soft-lock, and repairs properly', () => {
  const stats = createInitialStats();
  stats.gold = 500;
  stats.iron = 20;
  stats.wood = 20;

  assert.equal(getWeaponDurability(stats, 'sword_wood'), MAX_DURABILITY);
  const d1 = drainWeaponDurabilityInStats(stats, 'sword_wood', 80);
  assert.equal(d1, 20);
  assert.equal(getDurabilityMultiplier(d1), 0.85);

  const d0 = drainWeaponDurabilityInStats(stats, 'sword_wood', 50);
  assert.equal(d0, 0);
  assert.ok(getDurabilityMultiplier(d0) > 0.4, 'broken weapon still deals reduced damage');

  const repairCost = getRepairCost(d0, 'comun');
  assert.ok(repairCost.gold > 0);
  const repaired = applyRepairToStats(stats, 'weapon', 'sword_wood', 'comun');
  assert.equal(repaired.ok, true);
  assert.equal(getWeaponDurability(repaired.nextStats, 'sword_wood'), MAX_DURABILITY);
  assert.equal(repaired.nextStats.gold, 500 - repairCost.gold);

  drainToolDurabilityInStats(stats, 'axe', 33);
  assert.equal(getToolDurability(stats, 'axe'), 67);
  drainArmorDurabilityInStats(stats, 'armor_iron', 15);
  assert.equal(getArmorDurability(stats, 'armor_iron'), 85);
});

test('skill tree locks advanced skills initially, unlocks with requirements, and scales on upgrade', () => {
  const stats = createInitialStats();
  assert.equal(isSkillUnlockedInStats(stats, 'dash'), true);
  assert.equal(isSkillUnlockedInStats(stats, 'whirlwind'), false);
  assert.equal(isSkillUnlockedInStats(stats, 'magic'), false);
  assert.equal(isSkillUnlockedInStats(stats, 'ice_shield'), false);
  assert.equal(isSkillUnlockedInStats(stats, 'ultimate'), false);

  assert.equal(canUnlockSkill(stats, 'whirlwind').ok, false);
  stats.level = 10;
  stats.gold = 1000;
  stats.magicEssence = 30;
  stats.dreamEssence = 10;

  assert.equal(canUnlockSkill(stats, 'whirlwind').ok, true);
  const unlocked = unlockSkillInStats(stats, 'whirlwind');
  assert.equal(unlocked.ok, true);
  assert.equal(getSkillLevel(unlocked.nextStats, 'whirlwind'), 1);

  assert.equal(canUpgradeSkill(unlocked.nextStats, 'whirlwind').ok, true);
  const upgraded = upgradeSkillInStats(unlocked.nextStats, 'whirlwind');
  assert.equal(upgraded.ok, true);
  assert.equal(getSkillLevel(upgraded.nextStats, 'whirlwind'), 2);
  assert.ok(getSkillPowerMult(upgraded.nextStats, 'whirlwind') > 1);
  assert.ok(getSkillCooldownMult(upgraded.nextStats, 'whirlwind') < 1);
});

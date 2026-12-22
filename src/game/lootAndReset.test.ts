import test from 'node:test';
import assert from 'node:assert/strict';
import { getTreeDrops, getOreDrops } from './rules';
import {
  MAX_HARVEST_YIELD,
  OPEN_CHEST_DURATION_SEC,
  CHEST_LOOT_CAPACITY,
  clampHarvestYield,
  rollMonsterMaterialDrops,
  rollWorldChestLoot,
} from './lootSystem';
import {
  WORLD_ZONE_RESET_MS,
  checkWorldZoneReset,
  formatResetCountdown,
} from './regionalMap';

test('clampHarvestYield enforces strict 0..3 bounds', () => {
  assert.equal(clampHarvestYield(12), MAX_HARVEST_YIELD);
  assert.equal(clampHarvestYield(4), 3);
  assert.equal(clampHarvestYield(2), 2);
  assert.equal(clampHarvestYield(0, 1), 1);
  assert.equal(clampHarvestYield(-5, 0), 0);
});

test('getTreeDrops never yields more than 3 wood across tiers and classes', () => {
  const treeTypes = ['pine', 'oak', 'ancient', 'autumn', 'mystic'] as const;
  const classes = ['lumberjack', 'dwarf', 'mage'] as const;
  for (const t of treeTypes) {
    for (const c of classes) {
      for (let axeTier = 0; axeTier <= 6; axeTier += 3) {
        const drops = getTreeDrops(t, axeTier, c);
        assert.ok(drops.wood <= 3, `Expected wood <= 3 for ${t}/${c}/${axeTier}, got ${drops.wood}`);
        assert.ok(drops.wood >= 1, `Expected wood >= 1 for ${t}/${c}/${axeTier}`);
      }
    }
  }
});

test('getOreDrops never yields more than 3 stone/coal/iron/goldOre', () => {
  const oreTypes = ['rock', 'coal', 'iron', 'gold', 'ruby', 'sapphire', 'emerald', 'diamond', 'dream_crystal'] as const;
  const classes = ['lumberjack', 'dwarf', 'mage'] as const;
  for (const o of oreTypes) {
    for (const c of classes) {
      const drops = getOreDrops(o, c);
      assert.ok(drops.stone <= 3, `Expected stone <= 3 for ${o}/${c}, got ${drops.stone}`);
      assert.ok((drops.coal ?? 0) <= 3, `Expected coal <= 3 for ${o}/${c}, got ${drops.coal}`);
      assert.ok((drops.iron ?? 0) <= 3, `Expected iron <= 3 for ${o}/${c}, got ${drops.iron}`);
      assert.ok((drops.goldOre ?? 0) <= 3, `Expected goldOre <= 3 for ${o}/${c}, got ${drops.goldOre}`);
    }
  }
});

test('rollMonsterMaterialDrops yields restrained amounts and Anarchic rarity tag', () => {
  const seq = [0.01, 0.02, 0.03, 0.04, 0.05, 0.1, 0.2, 0.3];
  let idx = 0;
  const deterministicRng = () => seq[idx++ % seq.length];

  const normalGoblin = rollMonsterMaterialDrops('goblin', false, false, 'normal', deterministicRng);
  assert.ok(normalGoblin.goldDrop <= 12);
  assert.equal(normalGoblin.rarityTag, undefined);
  for (const qty of Object.values(normalGoblin.resourceBundle)) {
    assert.ok((qty ?? 0) <= 3, `Expected normal drop qty <= 3, got ${qty}`);
  }

  idx = 0;
  const anarchicBoss = rollMonsterMaterialDrops('ash_empress', true, false, 'extreme', deterministicRng);
  assert.equal(anarchicBoss.rarityTag, 'supremo');
  assert.ok(anarchicBoss.goldDrop > normalGoblin.goldDrop);
  assert.ok(Object.keys(anarchicBoss.resourceBundle).length >= 3);
});

test('rollWorldChestLoot creates a 20-slot weighted container with gold and items', () => {
  assert.equal(OPEN_CHEST_DURATION_SEC, 4.0);
  let seed = 0.123456;
  const rng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const rolled = rollWorldChestLoot({ gold: 220, wood: 10, swordId: 'sword_iron' }, 'regional_zone', 'normal', rng);
  assert.equal(rolled.slots.length, CHEST_LOOT_CAPACITY);
  assert.ok(rolled.gold >= 0);
  const nonEmpty = rolled.slots.filter(Boolean);
  assert.ok(nonEmpty.length >= 2, 'Expected chest to contain at least 2 loot items');
  assert.ok(nonEmpty.some((s) => s?.itemId === 'sword_iron'), 'Expected guaranteed blueprint sword');
});

test('checkWorldZoneReset and formatResetCountdown enforce 30-minute zone resets', () => {
  const start = 1_700_000_000_000;
  const raided = { iron_bastion: start + 1000, old_mansion: start + 2000 };

  const init = checkWorldZoneReset(undefined, start, raided);
  assert.equal(init.didReset, false);
  assert.equal(init.nextResetAt, start + WORLD_ZONE_RESET_MS);

  const before = checkWorldZoneReset(init.nextResetAt, start + 10 * 60 * 1000, raided);
  assert.equal(before.didReset, false);
  assert.equal(before.remainingMs, 20 * 60 * 1000);
  assert.equal(formatResetCountdown(before.remainingMs), '20:00');
  assert.equal(before.clearedRaidedZones, 0);

  const after = checkWorldZoneReset(init.nextResetAt, start + WORLD_ZONE_RESET_MS, raided);
  assert.equal(after.didReset, true);
  assert.equal(after.nextResetAt, start + WORLD_ZONE_RESET_MS * 2);
  assert.equal(after.clearedRaidedZones, 2);
  assert.equal(formatResetCountdown(0), '00:00');
});

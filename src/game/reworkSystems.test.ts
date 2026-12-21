import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addResourceToInventory,
  consumeResourceFromInventory,
  countOccupiedSlots,
  countResourceInSlots,
  getSalvageYieldForSlot,
  getStationAllowedTabs,
  migrateLegacyResourcesToInventory,
  rollAnarchicBonusLoot,
  spendResourceBundle,
  syncStatsResourcesFromInventory,
  transferSlotWithStackMerge,
} from './resourceInventory';
import { createInitialInventory, createInitialStats } from './storage';

test('Stackable resource inventory enforces maxStack=20/50 and reports overflow when backpack is full', () => {
  const emptyInv = new Array(2).fill(null);
  // 2 slots * 20 wood = 40 max capacity
  const first = addResourceToInventory(emptyInv, 'wood', 35, 2);
  assert.equal(first.added, 35);
  assert.equal(first.overflow, 0);
  assert.equal(first.inventory[0]?.count, 20);
  assert.equal(first.inventory[1]?.count, 15);

  const second = addResourceToInventory(first.inventory, 'wood', 12, 2);
  assert.equal(second.added, 5);
  assert.equal(second.overflow, 7, 'Excess over 2 full slots should report overflow');
  assert.equal(countOccupiedSlots(second.inventory, 2).used, 2);
  assert.equal(countResourceInSlots(second.inventory, 'wood'), 40);
});

test('Consuming resources updates stack quantities cleanly and frees empty slots', () => {
  const inv = new Array(4).fill(null);
  const seeded = addResourceToInventory(inv, 'stone', 25, 4).inventory;
  assert.equal(seeded[0]?.count, 20);
  assert.equal(seeded[1]?.count, 5);

  const spent = consumeResourceFromInventory(seeded, 'stone', 10);
  assert.equal(spent.success, true);
  assert.equal(countResourceInSlots(spent.inventory, 'stone'), 15);
  assert.equal(countOccupiedSlots(spent.inventory, 4).used, 1);

  const insufficient = consumeResourceFromInventory(spent.inventory, 'stone', 50);
  assert.equal(insufficient.success, false);
  assert.equal(countResourceInSlots(insufficient.inventory, 'stone'), 15);
});

test('Chest transfer merges stacks seamlessly between backpack and Base chest', () => {
  const backpack = addResourceToInventory(new Array(4).fill(null), 'iron', 12, 4).inventory;
  const chest = addResourceToInventory(new Array(8).fill(null), 'iron', 15, 8).inventory;

  const moved = transferSlotWithStackMerge(backpack, chest, 0, 8);
  assert.equal(moved.transferred, 12);
  assert.equal(moved.overflow, 0);
  assert.equal(moved.source[0], null);
  assert.equal(countResourceInSlots(moved.target, 'iron'), 27);
  assert.equal(moved.target[0]?.count, 20);
  assert.equal(moved.target[1]?.count, 7);
});

test('Legacy/initial stats migrate into stackable inventory items and sync bidirectionally', () => {
  const stats = createInitialStats();
  const inv = createInitialInventory();
  const migrated = migrateLegacyResourcesToInventory(stats, inv, 20);

  assert.equal(countResourceInSlots(migrated.inventory, 'wood'), stats.wood);
  assert.equal(countResourceInSlots(migrated.inventory, 'stone'), stats.stone);
  assert.equal(countResourceInSlots(migrated.inventory, 'coal'), stats.coal);

  const spend = spendResourceBundle(migrated.stats, migrated.inventory, { wood: 10, stone: 5 }, 20);
  assert.equal(spend.success, true);
  assert.equal(spend.stats.wood, stats.wood - 10);
  assert.equal(spend.stats.stone, stats.stone - 5);

  const reSynced = syncStatsResourcesFromInventory(spend.stats, spend.inventory);
  assert.equal(reSynced.wood, spend.stats.wood);
});

test('Strict station tab isolation separates Pocket Forge from Base processing stations', () => {
  const pocket = getStationAllowedTabs('pocket');
  assert.deepEqual(pocket, ['swords', 'gear', 'tools', 'alchemy', 'recipes']);
  assert.ok(!pocket.includes('furnace'));
  assert.ok(!pocket.includes('carpentry'));
  assert.ok(!pocket.includes('recycler'));
  assert.ok(!pocket.includes('repair'));

  assert.deepEqual(getStationAllowedTabs('furnace'), ['furnace']);
  assert.deepEqual(getStationAllowedTabs('carpentry'), ['carpentry']);
  assert.deepEqual(getStationAllowedTabs('recycler'), ['recycler']);
  assert.deepEqual(getStationAllowedTabs('repair'), ['repair']);
  assert.deepEqual(getStationAllowedTabs('storage'), ['storage']);
});

test('Recycler salvage yields scrap, ingots, leather and essence scaled by equipment tier', () => {
  const salvage = getSalvageYieldForSlot({
    id: 'test_sword',
    itemId: 'sword_obsidian',
    name: 'Espada de Obsidiana',
    type: 'sword',
    icon: '⚔️',
    count: 1,
    maxStack: 1,
    description: 'test',
    rarity: 'epico',
    swordData: {
      id: 'sword_obsidian',
      name: 'Espada de Obsidiana',
      tier: 7,
      damage: 45,
      attackSpeed: 420,
      critChance: 0.25,
      color: '#000',
      bladeColor: '#000',
      glowColor: '#000',
      description: '',
      sellPrice: 100,
    },
  });
  assert.ok(salvage.scrap >= 10);
  assert.ok(salvage.iron >= 5);
  assert.ok(salvage.magicEssence >= 2);
});

test('Anarchic mode boss loot rolls guaranteed high-tier Epic/Legendary/Supreme rewards', () => {
  const normal = rollAnarchicBonusLoot('normal', true, () => 0.1);
  assert.equal(normal.rarityTier, null);
  assert.equal(normal.goldBonus, 0);

  const supremeRoll = rollAnarchicBonusLoot('extreme', true, () => 0.15);
  assert.equal(supremeRoll.rarityTier, 'supremo');
  assert.ok((supremeRoll.bundle.stars || 0) >= 1);
  assert.ok(supremeRoll.goldBonus >= 200);
});

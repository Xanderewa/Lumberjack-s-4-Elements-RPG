import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARMOR_PIECES_DATABASE,
  ARMOR_SLOTS,
  CARPENTRY_RECIPES,
  POTIONS_DATABASE,
  RECYCLING_RECIPES,
  REPAIR_BENCH_DISCOUNT,
  calculateFullArmorSetBonuses,
  craftArmorPieceInStats,
  equipArmorPieceInStats,
  unequipArmorPieceInStats,
} from './equipmentData';
import { createInitialInventory, createInitialStats } from './storage';
import { applySupremeTestCode, isSupremeTestCode } from './supremeCode';
import { BASE_STRUCTURE_DEFS, BASE_STRUCTURE_ORDER, hasBaseStation } from './survivalBase';
import { SWORDS_DATABASE, ARMORS_DATABASE } from './rules';
import { MAX_DURABILITY, SKILL_TREE_DEFS } from './progression';
import { BaseStructure, PlayerStats } from './types';

test('starter resources are balanced and supreme code starts locked', () => {
  const s = createInitialStats();
  assert.equal(s.wood, 18);
  assert.equal(s.stone, 12);
  assert.equal(s.iron, 2);
  assert.equal(s.gold, 35);
  assert.equal(s.planks, 4);
  assert.equal(s.scrap, 2);
  assert.ok(!s.supremeCodeUnlocked);
  assert.deepEqual(s.equippedArmorSet, {});
  assert.deepEqual(s.unlockedArmorPieces, []);
});

test('armor database has 25 unique pieces across 5 slots and 5 rarities', () => {
  assert.equal(ARMOR_PIECES_DATABASE.length, 25);
  const ids = new Set(ARMOR_PIECES_DATABASE.map((p) => p.id));
  assert.equal(ids.size, 25);
  const rarities = new Set(ARMOR_PIECES_DATABASE.map((p) => p.rarity));
  assert.deepEqual(
    Array.from(rarities).sort(),
    ['comun', 'epico', 'legendario', 'raro', 'supremo']
  );
  for (const slot of ARMOR_SLOTS) {
    assert.equal(ARMOR_PIECES_DATABASE.filter((p) => p.slot === slot).length, 5);
  }
});

test('crafting, equipping, unequipping 5-piece armor and +12% harmony bonus', () => {
  const base = {
    ...createInitialStats(),
    wood: 500,
    stone: 500,
    iron: 500,
    gold: 5000,
    planks: 500,
    scrap: 500,
    coal: 500,
    diamonds: 50,
    stars: 50,
    magicEssence: 500,
    dreamEssence: 50,
    gems: { ruby: 100, sapphire: 100, emerald: 100 },
  };

  let current: PlayerStats = base;
  const ironPieces = ARMOR_PIECES_DATABASE.filter((p) => p.rarity === 'comun');
  assert.equal(ironPieces.length, 5);

  for (const piece of ironPieces) {
    const res = craftArmorPieceInStats(current, piece.id);
    assert.equal(res.ok, true, `should craft ${piece.id}`);
    current = res.nextStats;
    assert.equal(current.equippedArmorSet?.[piece.slot], piece.id);
  }

  const fullBonus = calculateFullArmorSetBonuses(current);
  assert.equal(fullBonus.fullSetRarity, 'comun');
  assert.equal(fullBonus.equippedCount, 5);
  assert.ok(fullBonus.defense > 0);
  assert.ok(fullBonus.bonusHp > 0);

  // Removing 1 piece disables full-set harmony bonus
  const partial = unequipArmorPieceInStats(current, 'helmet');
  const partialBonus = calculateFullArmorSetBonuses(partial);
  assert.equal(partialBonus.fullSetRarity, null);
  assert.equal(partialBonus.equippedCount, 4);

  // Re-equipping restores it
  const reEquip = equipArmorPieceInStats(partial, ironPieces.find((p) => p.slot === 'helmet')!.id);
  assert.equal(reEquip.ok, true);
  const reBonus = calculateFullArmorSetBonuses(reEquip.nextStats);
  assert.equal(reBonus.fullSetRarity, 'comun');
  assert.ok(Math.abs(reBonus.defense - fullBonus.defense) < 1e-6);

  // Lowering durability reduces effective defense proportionally
  const worn = {
    ...reEquip.nextStats,
    armorPieceDurability: {
      ...(reEquip.nextStats.armorPieceDurability || {}),
      [ironPieces[0].id]: 10,
      [ironPieces[1].id]: 10,
      [ironPieces[2].id]: 10,
      [ironPieces[3].id]: 10,
      [ironPieces[4].id]: 10,
    },
  };
  const wornBonus = calculateFullArmorSetBonuses(worn);
  assert.ok(wornBonus.defense < reBonus.defense);
});

test('potions database has 16 recipes across all 5 rarities with valid shapes', () => {
  assert.equal(POTIONS_DATABASE.length, 16);
  const rarities = new Set(POTIONS_DATABASE.map((p) => p.rarity));
  assert.deepEqual(
    Array.from(rarities).sort(),
    ['comun', 'epico', 'legendario', 'raro', 'supremo']
  );
  const validShapes = new Set([
    'round',
    'diamond',
    'spiked_fire',
    'curved',
    'tall_vial',
    'horned',
    'supreme_orb',
    'triangle',
  ]);
  for (const pot of POTIONS_DATABASE) {
    assert.ok(validShapes.has(pot.flaskShape), `invalid shape ${pot.flaskShape}`);
    assert.ok(pot.liquidColor.startsWith('#'));
    assert.ok(
      pot.healHp || pot.restoreMp || pot.restoreEnergy || pot.shieldGain || pot.atkBuffSec || pot.speedBuffSec || pot.cleanse,
      `potion ${pot.id} should have an effect`
    );
  }
});

test('workstation definitions, carpentry, recycling and repair bench discount', () => {
  assert.ok(BASE_STRUCTURE_DEFS.carpentry_bench);
  assert.ok(BASE_STRUCTURE_DEFS.recycler);
  assert.ok(BASE_STRUCTURE_DEFS.repair_bench);
  assert.ok(BASE_STRUCTURE_ORDER.includes('carpentry_bench'));
  assert.ok(BASE_STRUCTURE_ORDER.includes('recycler'));
  assert.ok(BASE_STRUCTURE_ORDER.includes('repair_bench'));
  assert.equal(REPAIR_BENCH_DISCOUNT, 0.4);
  assert.equal(CARPENTRY_RECIPES.length, 5);
  assert.equal(RECYCLING_RECIPES.length, 6);

  const mockBase: BaseStructure[] = [
    {
      id: 'st_1',
      kind: 'carpentry_bench',
      tier: 1,
      gx: 5,
      gy: 5,
      x: 0,
      y: 0,
      rotation: 0,
      hp: 100,
      maxHp: 100,
    },
    {
      id: 'st_2',
      kind: 'repair_bench',
      tier: 1,
      gx: 7,
      gy: 5,
      x: 0,
      y: 0,
      rotation: 0,
      hp: 100,
      maxHp: 100,
    },
  ];
  assert.equal(hasBaseStation(mockBase, 'carpentry_bench'), true);
  assert.equal(hasBaseStation(mockBase, 'repair_bench'), true);
  assert.equal(hasBaseStation(mockBase, 'recycler'), false);
});

test('supreme secret code is case-insensitive and unlocks everything cleanly', () => {
  assert.equal(isSupremeTestCode('ZANDUR-SUPREMO'), true);
  assert.equal(isSupremeTestCode(' zandur-supremo '), true);
  assert.equal(isSupremeTestCode('4elements-max'), true);
  assert.equal(isSupremeTestCode('INVALID-CODE'), false);

  const baseStats = createInitialStats();
  const baseInv = createInitialInventory();
  const res = applySupremeTestCode(baseStats, baseInv);

  assert.equal(res.ok, true);
  assert.equal(res.nextStats.supremeCodeUnlocked, true);
  assert.equal(res.nextStats.level, 100);
  assert.equal(res.nextStats.wood, 99999);
  assert.equal(res.nextStats.gold, 99999);
  assert.equal(res.nextStats.unlockedWeapons.length, SWORDS_DATABASE.length);
  assert.equal(res.nextStats.unlockedArmors.length, ARMORS_DATABASE.length);
  assert.equal(res.nextStats.unlockedArmorPieces?.length, 25);
  assert.equal(res.nextStats.equippedArmorSet?.helmet, 'armor_celestial_helmet');
  assert.equal(res.nextStats.equippedArmorSet?.boots, 'armor_celestial_boots');
  assert.equal(res.nextStats.toolDurability?.axe, MAX_DURABILITY);
  for (const sk of SKILL_TREE_DEFS) {
    assert.equal(res.nextStats.unlockedSkills?.[sk.id], sk.maxLevel);
  }
  const supremeFull = calculateFullArmorSetBonuses(res.nextStats);
  assert.equal(supremeFull.equippedCount, 5);
  assert.equal(supremeFull.fullSetRarity, 'supremo');
  assert.ok(res.nextInventory.some((slot) => slot?.type === 'potion' && slot.count >= 10));
});

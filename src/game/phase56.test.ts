import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ARMOR_PIECES_DATABASE,
  equipArmorPieceInStats,
  unequipArmorPieceToBackpack,
  unlockEquipmentFromSlots,
} from './equipmentData';
import { createInitialStats } from './storage';
import {
  DOOR_CLOSE_RADIUS,
  DOOR_OPEN_RADIUS,
  createDefaultBaseStructures,
  getStructureCollisionHalfExtents,
  isDoorOpenForPosition,
  resolveBaseStructureCollisions,
} from './survivalBase';
import type { InventorySlot } from './types';

test('unlockEquipmentFromSlots auto-unlocks chest armor and initializes durability', () => {
  const sampleArmor = ARMOR_PIECES_DATABASE.find((p) => p.slot === 'chest')!;
  const stats = {
    ...createInitialStats(),
    unlockedArmorPieces: [],
    armorPieceDurability: {},
  };
  const slots: (InventorySlot | null)[] = [
    {
      id: 'slot_test_1',
      itemId: sampleArmor.id,
      type: 'armor',
      count: 1,
      maxStack: 1,
      name: sampleArmor.name,
      icon: '🛡️',
      description: 'Test chest armor',
    },
  ];

  const next = unlockEquipmentFromSlots(stats, slots);
  assert.ok(next.unlockedArmorPieces?.includes(sampleArmor.id));
  assert.equal(typeof next.armorPieceDurability?.[sampleArmor.id], 'number');
  assert.ok((next.armorPieceDurability?.[sampleArmor.id] ?? 0) > 0);
});

test('equipArmorPieceInStats equips armor physically in backpack without prior unlock', () => {
  const sampleArmor = ARMOR_PIECES_DATABASE.find((p) => p.slot === 'helmet')!;
  const stats = {
    ...createInitialStats(),
    unlockedArmorPieces: [],
    equippedArmorSet: {},
  };
  const bag: (InventorySlot | null)[] = [
    {
      id: 'slot_test_2',
      itemId: sampleArmor.id,
      type: 'armor',
      count: 1,
      maxStack: 1,
      name: sampleArmor.name,
      icon: '⛑️',
      description: 'Test helmet',
    },
  ];

  // Without bag reference, locked item fails
  const failed = equipArmorPieceInStats(stats, sampleArmor.id);
  assert.equal(failed.ok, false);

  // With bag reference, auto-unlocks and equips cleanly
  const ok = equipArmorPieceInStats(stats, sampleArmor.id, bag);
  assert.equal(ok.ok, true);
  assert.equal(ok.nextStats.equippedArmorSet?.helmet, sampleArmor.id);
  assert.ok(ok.nextStats.unlockedArmorPieces?.includes(sampleArmor.id));
});

test('unequipArmorPieceToBackpack returns armor to backpack without disappearing or duplicating', () => {
  const sampleArmor = ARMOR_PIECES_DATABASE.find((p) => p.slot === 'boots')!;
  const stats = {
    ...createInitialStats(),
    unlockedArmorPieces: [],
    equippedArmorSet: { boots: sampleArmor.id },
  };
  const emptyBag: (InventorySlot | null)[] = new Array(20).fill(null);

  const res = unequipArmorPieceToBackpack(stats, emptyBag, 'boots', 20);
  assert.equal(res.ok, true);
  assert.equal(res.stats.equippedArmorSet?.boots, undefined);
  assert.ok(res.stats.unlockedArmorPieces?.includes(sampleArmor.id));
  assert.equal(res.targetSlotIdx, 5, 'Should prefer main backpack grid (index >= 5)');
  assert.equal(res.inventory[5]?.itemId, sampleArmor.id);

  // Re-equip and unequip when already in backpack -> must not duplicate
  const reEquipped = equipArmorPieceInStats(res.stats, sampleArmor.id, res.inventory);
  assert.equal(reEquipped.ok, true);
  const res2 = unequipArmorPieceToBackpack(reEquipped.nextStats, res.inventory, 'boots', 20);
  const copies = res2.inventory.filter((s) => s && s.type === 'armor' && s.itemId === sampleArmor.id);
  assert.equal(copies.length, 1);
  assert.equal(res2.targetSlotIdx, 5);
});

test('isDoorOpenForPosition enforces approach/leave hysteresis radii', () => {
  const door = { x: 720, y: 720 };
  assert.equal(DOOR_OPEN_RADIUS, 78);
  assert.equal(DOOR_CLOSE_RADIUS, 92);

  // Closed door opens only within DOOR_OPEN_RADIUS
  assert.equal(isDoorOpenForPosition(door, 720 + 78, 720, false), true);
  assert.equal(isDoorOpenForPosition(door, 720 + 80, 720, false), false);

  // Open door stays open until beyond DOOR_CLOSE_RADIUS
  assert.equal(isDoorOpenForPosition(door, 720 + 88, 720, true), true);
  assert.equal(isDoorOpenForPosition(door, 720 + 93, 720, true), false);
});

test('getStructureCollisionHalfExtents rotates properly for side walls', () => {
  const horiz = getStructureCollisionHalfExtents({ kind: 'wall', rotation: 0 });
  const vert = getStructureCollisionHalfExtents({ kind: 'wall', rotation: Math.PI / 2 });
  assert.ok(horiz.halfW > horiz.halfH);
  assert.ok(vert.halfH > vert.halfW);
  assert.equal(horiz.halfW, vert.halfH);
  assert.equal(horiz.halfH, vert.halfW);
});

test('resolveBaseStructureCollisions blocks walls and closed door, lets player pass open door center', () => {
  const structs = createDefaultBaseStructures();
  const mainDoor = structs.find((s) => s.kind === 'door')!;
  const southWall = structs.find((s) => s.id === 'base_w_s1')!;
  const sideWall = structs.find((s) => s.id === 'base_w_l1')!;
  const radius = 14;

  // Trying to stand directly inside horizontal south wall -> pushed out along Y
  const pushedWall = resolveBaseStructureCollisions(southWall.x, southWall.y + 4, radius, structs, new Set());
  assert.ok(Math.abs(pushedWall.y - southWall.y) >= 9 + radius - 0.1);

  // Trying to stand directly inside vertical side wall from exterior -> pushed out along X
  const pushedSide = resolveBaseStructureCollisions(sideWall.x - 4, sideWall.y, radius, structs, new Set());
  assert.ok(Math.abs(pushedSide.x - sideWall.x) >= 9 + radius - 0.1);

  // Closed door blocks passage
  const blockedDoor = resolveBaseStructureCollisions(mainDoor.x, mainDoor.y + 4, radius, structs, new Set());
  assert.ok(Math.abs(blockedDoor.y - mainDoor.y) >= 9 + radius - 0.1);

  // Open door lets player walk freely through center
  const openSet = new Set([mainDoor.id]);
  const throughDoor = resolveBaseStructureCollisions(mainDoor.x, mainDoor.y, radius, structs, openSet);
  assert.equal(throughDoor.x, mainDoor.x);
  assert.equal(throughDoor.y, mainDoor.y);

  // Open door side jamb still blocks clipping at the edge
  const jambTest = resolveBaseStructureCollisions(mainDoor.x + 20, mainDoor.y, radius, structs, openSet);
  assert.ok(jambTest.x !== mainDoor.x + 20 || jambTest.y !== mainDoor.y, 'Should push player out of open-door jamb');
});

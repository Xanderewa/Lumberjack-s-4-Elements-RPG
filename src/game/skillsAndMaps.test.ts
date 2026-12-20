import test from 'node:test';
import assert from 'node:assert/strict';
import { Player } from './entities';
import { createInitialStats } from './storage';
import { WorldManager, TILE_SIZE } from './world';
import { Projectile } from './types';
import { createDefaultSettings } from './settings';

test('4 elemental dungeons expand to 30x30 tiles with aligned spawns and exits', () => {
  const world = new WorldManager();
  for (const id of ['lava', 'fire', 'ice', 'infernal'] as const) {
    const portal = world.portals.find((p) => p.id === id);
    assert.ok(portal, `Portal ${id} should exist`);
    assert.equal(portal.targetX, 15 * TILE_SIZE);
    assert.equal(portal.targetY, 25.8 * TILE_SIZE);

    const room = world.enterDungeon(id, [], 1, 'normal');
    assert.ok(room, `Room ${id} should be built`);
    assert.equal(room.width, 30 * TILE_SIZE);
    assert.equal(room.height, 30 * TILE_SIZE);
    assert.equal(room.exitPortal.x, 15 * TILE_SIZE);
    assert.equal(room.exitPortal.y, 27.6 * TILE_SIZE);
    assert.ok(world.oreVeins.length >= 6, `Room ${id} should have spread ore veins`);
    assert.ok(room.enemySpawns.length >= 4, `Room ${id} should have populated enemies`);

    const finalRoom = world.enterDungeon(id, [], 5, 'normal');
    assert.ok(finalRoom?.bossSpawn, `Final floor ${id} should have bossSpawn`);
    assert.equal(finalRoom.bossSpawn.x, 15 * TILE_SIZE);
  }
});

test('Whirlwind resets second hit pulse flag and enters cooldown', () => {
  const stats = createInitialStats();
  const player = new Player(600, 600, stats);
  player.whirlwindSecondHitDone = true;

  assert.equal(player.startWhirlwind(), true);
  assert.equal(player.isWhirlwind, true);
  assert.equal(player.whirlwindSecondHitDone, false);
  assert.equal(player.stats.whirlwindCooldown, player.stats.whirlwindMaxCooldown);
  assert.equal(player.startWhirlwind(), false);
});

test('Elemental castMagic adapts projectile color, splash radius, and chill flag to equipped sword', () => {
  const projectiles: Projectile[] = [];
  const stats = createInitialStats();
  stats.mp = 120;
  stats.equippedSwordId = 'sword_sapphire';
  const player = new Player(600, 600, stats);

  assert.equal(player.castMagic((p) => projectiles.push(p)), true);
  assert.equal(projectiles.length, 1);
  assert.equal(projectiles[0].color, '#38bdf8');
  assert.equal(projectiles[0].isIce, true);
  assert.equal(projectiles[0].isChill, true);
  assert.ok((projectiles[0].splashRadius ?? 0) >= 60);

  player.stats.magicCooldown = 0;
  player.stats.equippedSwordId = 'sword_ruby';
  assert.equal(player.castMagic((p) => projectiles.push(p)), true);
  assert.equal(projectiles[1].color, '#ef4444');
  assert.equal(projectiles[1].isFire, true);
});

test('Dash grants movement burst and i-frames blocking incoming damage', () => {
  const stats = createInitialStats();
  stats.mp = 50;
  const player = new Player(600, 600, stats);
  const startHp = player.stats.hp;

  assert.equal(player.startDash(1, 0), true);
  assert.equal(player.stats.mp, 40);
  assert.ok((player.stats.dashTimer ?? 0) > 0);
  assert.ok((player.stats.dashCooldown ?? 0) > 0);

  // Incoming hit during Dash i-frames should do zero damage
  assert.equal(player.takeDamage(999), false);
  assert.equal(player.stats.hp, startHp);

  player.update(0.1, 1, 0, false);
  assert.ok(player.x > 630, 'Player should dash forward rapidly');
});

test('Ultimate and Ice Shield consume mana and enforce cooldowns cleanly', () => {
  const stats = createInitialStats();
  stats.mp = 60;
  const player = new Player(600, 600, stats);

  assert.equal(player.castIceShield(), true);
  assert.equal(player.stats.mp, 35);
  assert.equal(player.stats.iceShieldTimer, 6);
  assert.ok(player.stats.shield >= 40);

  assert.equal(player.startUltimate(), true);
  assert.equal(player.stats.mp, 0);
  assert.equal(player.stats.ultimateCooldown, 12000);
  assert.equal(player.startUltimate(), false);
});

test('Default settings include drag-layout offsets for Dash and Ultimate', () => {
  const s = createDefaultSettings();
  assert.deepEqual(s.controlsLayout.dash, { x: 0, y: 0 });
  assert.deepEqual(s.controlsLayout.ultimate, { x: 0, y: 0 });
});

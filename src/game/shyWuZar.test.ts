import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COSMIC_VOID_REQUIRED_LEVEL,
  SHY_CHUNK_SIZE,
  SHY_CONTINENT_POIS,
  SHY_HALF_CHUNKS,
  SHY_WORLD_KM,
  generateShyChunk,
  getCosmicVoidStatus,
  getWaypointGuidance,
  kmToWorldPx,
  worldPxToKm,
} from './shyWuZar';
import { applyLevelUp, getAscensionTier, getXpThreshold } from './rules';
import { createInitialStats } from './storage';

test('Shy Wu Zar continent spans at least 50x50 km with reversible km/px conversion', () => {
  assert.ok(SHY_WORLD_KM >= 50);
  assert.equal(SHY_HALF_CHUNKS * 2, 100);
  const worldCenter = kmToWorldPx(25, 25);
  assert.equal(worldCenter.x, 0);
  assert.equal(worldCenter.y, 0);
  const roundtrip = worldPxToKm(3.5 * SHY_CHUNK_SIZE, -2.5 * SHY_CHUNK_SIZE);
  assert.ok(Math.abs(roundtrip.kmX - 26.75) < 0.01);
  assert.ok(Math.abs(roundtrip.kmY - 23.75) < 0.01);
});

test('Spawn village chunk (0,0) includes altar, houses, garden, market, potion stall, and villagers', () => {
  const spawn = generateShyChunk(0, 0, 'normal');
  assert.equal(spawn.biome, 'emerald_village');
  assert.equal(spawn.isSafeZone, true);
  assert.equal(spawn.enemySpawns.length, 0);
  const kinds = new Set(spawn.props.map((p) => p.kind));
  assert.ok(kinds.has('altar'));
  assert.ok(kinds.has('house'));
  assert.ok(kinds.has('garden'));
  assert.ok(kinds.has('market_stall'));
  assert.ok(kinds.has('potion_stall'));
  assert.ok(kinds.has('villager'));
});

test('Shy Wu Zar chunk generation is deterministic and includes Imperial Palace & Cosmic Void POI', () => {
  const a = generateShyChunk(12, -14, 'normal');
  const b = generateShyChunk(12, -14, 'normal');
  assert.deepEqual(a.props.map((p) => p.id), b.props.map((p) => p.id));
  assert.equal(a.biome, b.biome);
  assert.ok(SHY_CONTINENT_POIS.some((p) => p.isEnterableCastle));
  assert.ok(SHY_CONTINENT_POIS.some((p) => p.kind === 'cosmic_void' && p.recommendedLevel === 100));
});

test('Cosmic Void stays strictly locked below Level 100 and unlocks at Level 100', () => {
  assert.equal(COSMIC_VOID_REQUIRED_LEVEL, 100);
  const locked = getCosmicVoidStatus(42);
  assert.equal(locked.unlocked, false);
  assert.equal(locked.remaining, 58);
  const unlocked = getCosmicVoidStatus(100);
  assert.equal(unlocked.unlocked, true);
  assert.equal(unlocked.remaining, 0);
});

test('Waypoint guidance computes accurate distance in meters/km and cardinal direction', () => {
  const north = getWaypointGuidance(0, 0, 0, -SHY_CHUNK_SIZE * 2);
  assert.equal(north.cardinal, 'N');
  assert.equal(north.distMeters, 1000);
  assert.equal(north.distKm, 1);

  const east = getWaypointGuidance(0, 0, SHY_CHUNK_SIZE, 0);
  assert.equal(east.cardinal, 'E');
  assert.equal(east.distMeters, 500);
});

test('Gacha RPG leveling curve reaches Level 100 smoothly with Ascension breakthroughs', () => {
  const lv1Xp = getXpThreshold(1);
  const lv100Xp = getXpThreshold(100);
  assert.ok(lv1Xp > 0 && lv1Xp < 200);
  assert.ok(lv100Xp > lv1Xp && lv100Xp < 20000);

  let stats = createInitialStats();
  stats.level = 9;
  stats.xp = getXpThreshold(9);
  stats = applyLevelUp(stats);
  assert.equal(stats.level, 10);
  assert.equal(getAscensionTier(stats.level).id, 'wanderer');
  assert.ok(stats.gold >= 210);
  assert.equal(getAscensionTier(100).id, 'cosmic');
});

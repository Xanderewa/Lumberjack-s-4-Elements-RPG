import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INFERNAL_CHUNK_SIZE,
  generateInfernalChunk,
  pickInfernalBiome,
  worldToChunkCoords,
} from './infernalChunks';

test('worldToChunkCoords maps world positions across positive and negative chunks', () => {
  assert.deepEqual(worldToChunkCoords(10, 10), { cx: 0, cy: 0 });
  assert.deepEqual(worldToChunkCoords(INFERNAL_CHUNK_SIZE + 5, 12), { cx: 1, cy: 0 });
  assert.deepEqual(worldToChunkCoords(-5, -INFERNAL_CHUNK_SIZE - 5), { cx: -1, cy: -2 });
});

test('pickInfernalBiome guarantees key landmarks near origin', () => {
  assert.equal(pickInfernalBiome(0, 0), 'sanctuary');
  assert.equal(pickInfernalBiome(1, 0), 'abandoned_village');
  assert.equal(pickInfernalBiome(0, -1), 'magma_river');
  assert.equal(pickInfernalBiome(-1, 0), 'obsidian_wastes');
  assert.equal(pickInfernalBiome(1, -1), 'infernal_castle');
  assert.equal(pickInfernalBiome(0, -2), 'dragon_nest');
});

test('generateInfernalChunk is deterministic for identical coordinates', () => {
  const a = generateInfernalChunk(1, -1, [], 'normal');
  const b = generateInfernalChunk(1, -1, [], 'normal');
  assert.equal(a.key, b.key);
  assert.equal(a.biome, b.biome);
  assert.equal(a.landmarkName, b.landmarkName);
  assert.equal(a.structures.length, b.structures.length);
  assert.equal(a.hazards.length, b.hazards.length);
  assert.equal(a.lavaGlowPoints.length, b.lavaGlowPoints.length);
  assert.equal(a.enemySpawns.length, b.enemySpawns.length);
  assert.deepEqual(a.structures[0], b.structures[0]);
});

test('dragon_nest chunk spawns an Infernal Dragon boss', () => {
  const nest = generateInfernalChunk(0, -2, [], 'normal');
  assert.equal(nest.biome, 'dragon_nest');
  const boss = nest.enemySpawns.find((e) => e.config.isBoss);
  assert.ok(boss, 'Expected dragon_nest to include a boss spawn');
  assert.equal(boss.config.type, 'infernal_dragon');
});

test('abandoned_village and infernal_castle populate thematic structures and chests', () => {
  const village = generateInfernalChunk(1, 0, [], 'normal');
  assert.ok(village.hasLandmark);
  assert.ok(village.structures.some((s) => s.kind === 'ruined_house'));
  assert.ok(village.chests.length > 0);

  const castle = generateInfernalChunk(1, -1, [], 'normal');
  assert.ok(castle.hasLandmark);
  assert.ok(castle.structures.some((s) => s.kind === 'castle_keep'));
  assert.ok(castle.chests.length > 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRegionalWorld } from './regionalWorld';

test('regionalWorld: pine_forest genera escenario boscoso real con árboles, vetas y salida', () => {
  const bp = generateRegionalWorld('pine_forest', 'Bosque de Pinos');
  assert.equal(bp.theme, 'forest');
  assert.equal(bp.isRaidZone, false);
  assert.ok(bp.trees.length >= 20);
  assert.ok(bp.ores.length >= 6);
  assert.ok(bp.chests.length >= 2);
  assert.ok(bp.enemies.length >= 3);
  assert.equal(bp.raiderWalls.length, 0);
  assert.equal(bp.hasReturnGate, true);
  assert.ok(bp.audioTrackUrl.endsWith('.wav'));
  assert.ok(bp.groundTextureUrl.startsWith('/textures/packs/'));
});

test('regionalWorld: coal_cliffs genera abundantes vetas de carbón e hierro', () => {
  const bp = generateRegionalWorld('coal_cliffs', 'Acantilados de Carbón');
  assert.equal(bp.theme, 'cliffs');
  assert.ok(bp.ores.some((o) => o.kind === 'coal'));
  assert.ok(bp.ores.length >= 20);
  assert.equal(bp.groundTextureUrl, '/textures/packs/tex_cliff_slate.jpg');
});

test('regionalWorld: iron_bastion y old_mansion generan muros rompibles y bóvedas de saqueo', () => {
  const bastion = generateRegionalWorld('iron_bastion', 'Bastión del Hierro Negro');
  assert.equal(bastion.isRaidZone, true);
  assert.ok(bastion.raiderWalls.length >= 20);
  assert.ok(bastion.raiderWalls.some((w) => w.kind === 'door'));
  assert.ok(bastion.raiderWalls.some((w) => w.tier === 3));
  assert.ok(bastion.chests.some((c) => c.tier === 'vault'));
  assert.ok(bastion.enemies.some((e) => e.isGuard));

  const mansion = generateRegionalWorld('old_mansion', 'Mansión Vieja');
  assert.equal(mansion.theme, 'mansion');
  assert.equal(mansion.isRaidZone, true);
  assert.ok(mansion.raiderWalls.length >= 20);
  assert.ok(mansion.enemies.some((e) => e.kind === 'skeleton' || e.kind === 'witch'));
});

test('regionalWorld: merchant_camp es zona segura comercial y twilight_dimension incluye diamantes', () => {
  const merchant = generateRegionalWorld('merchant_camp', 'El Mercader');
  assert.equal(merchant.isMerchantZone, true);
  assert.equal(merchant.enemies.length, 0);

  const twilight = generateRegionalWorld('twilight_dimension', 'Dimensión del Crepúsculo');
  assert.equal(twilight.theme, 'twilight');
  assert.ok(twilight.ores.some((o) => o.kind === 'diamond'));
  assert.ok(twilight.trees.some((t) => t.kind === 'mystic'));
});

test('regionalWorld: territorio ampliado 42x42 incluye puntos de interés, hoguera y senderos dentro de límites', () => {
  const forest = generateRegionalWorld('pine_forest', 'Bosque de Pinos');
  assert.equal(forest.widthTiles, 42);
  assert.equal(forest.heightTiles, 42);
  assert.ok(forest.landmarks.length >= 4);
  assert.ok(forest.landmarks.some((l) => l.kind === 'campfire'));
  assert.ok(forest.trailSegments.length >= 2);
  const maxPx = forest.widthTiles * forest.tileSize;
  assert.ok(forest.spawnX > 0 && forest.spawnX < maxPx);
  assert.ok(forest.spawnY > 0 && forest.spawnY < maxPx);
  assert.ok(forest.returnGateY > forest.spawnY && forest.returnGateY < maxPx);
});

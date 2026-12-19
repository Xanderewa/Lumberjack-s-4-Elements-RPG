import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GACHA_COMPANIONS,
  GACHA_PITY_MAX,
  SHARD_EXCHANGE_GOLD_COST,
  exchangeGoldForShards,
  getCompanionBonuses,
  performGachaPull,
} from './gacha';
import { INTELLECTUAL_NPCS, spawnRandomWorldEvent } from './events';
import { generateShyChunk } from './shyWuZar';
import { createInitialStats } from './storage';

test('Gacha 10-pull guarantees at least one 4★+ item and resets pity at 40 pulls', () => {
  let stats = createInitialStats();
  stats.astralShards = 15;
  stats.gachaPity = 0;

  // Worst-case rng returning 0.999 every call should still trigger the 10-pull 4★ guarantee
  const tenPull = performGachaPull(stats, 10, () => 0.999);
  assert.equal(tenPull.ok, true);
  assert.equal(tenPull.results.length, 10);
  assert.equal(tenPull.nextStats.astralShards, 5);
  assert.ok(tenPull.results.some((r) => r.rarity >= 4));

  // At pity 39, the 40th pull MUST yield a 5★ and reset pity to 0
  let pityStats = createInitialStats();
  pityStats.astralShards = 2;
  pityStats.gachaPity = GACHA_PITY_MAX - 1;
  const pityPull = performGachaPull(pityStats, 1, () => 0.999);
  assert.equal(pityPull.ok, true);
  assert.equal(pityPull.results[0].rarity, 5);
  assert.equal(pityPull.nextStats.gachaPity, 0);
});

test('Guardian Companion Constellations C0..C6 scale passive combat bonuses', () => {
  const stats = createInitialStats();
  const phoenix = GACHA_COMPANIONS[0];
  stats.unlockedCompanions = [phoenix.id];
  stats.equippedCompanionId = phoenix.id;
  stats.companionStars = { [phoenix.id]: 0 };

  const c0 = getCompanionBonuses(stats);
  assert.ok(Math.abs(c0.atkPct - phoenix.atkPct) < 1e-6);

  stats.companionStars[phoenix.id] = 4; // C4 = 1 + 4 * 0.15 = 1.6x
  const c4 = getCompanionBonuses(stats);
  assert.ok(c4.atkPct > c0.atkPct * 1.59);
  assert.ok(c4.hpRegen > c0.hpRegen);
});

test('Gold-to-Astral-Shard exchange deducts exact gold and grants shards', () => {
  const stats = createInitialStats();
  stats.gold = 500;
  stats.astralShards = 1;

  const fail = exchangeGoldForShards(stats, 10);
  assert.equal(fail.ok, false);
  assert.equal(fail.nextStats.gold, 500);

  const ok = exchangeGoldForShards(stats, 2);
  assert.equal(ok.ok, true);
  assert.equal(ok.nextStats.gold, 500 - SHARD_EXCHANGE_GOLD_COST * 2);
  assert.equal(ok.nextStats.astralShards, 3);
});

test('Random world events spawn valid rescue/meteor/caravan/duel objectives with enemies', () => {
  const seenKinds = new Set<string>();
  const sampleRolls = [0.05, 0.45, 0.65, 0.9];
  for (const r of sampleRolls) {
    let idx = 0;
    const { event, enemies } = spawnRandomWorldEvent(600, 600, 12, 'normal', () => {
      const val = idx === 0 ? r : 0.25;
      idx++;
      return val;
    });
    seenKinds.add(event.kind);
    assert.ok(event.enemiesRemaining >= 1);
    assert.equal(enemies.length, event.enemiesRemaining);
    assert.ok(event.kmX >= 0 && event.kmX <= 50);
    assert.ok(event.kmY >= 0 && event.kmY <= 50);
    assert.ok(event.rewardShards >= 2);
  }
  assert.equal(seenKinds.size, 4);
});

test('Spawn village houses have solid bounding boxes and enterable interiors', () => {
  const spawn = generateShyChunk(0, 0, 'normal');
  const houses = spawn.props.filter((p) => p.kind === 'house');
  assert.ok(houses.length >= 2);
  for (const house of houses) {
    assert.ok(house.collisionRadius >= 56, `Expected solid radius >= 56 on ${house.id}`);
    assert.ok((house.halfW || 0) > 0 && (house.halfD || 0) > 0, `Expected halfW/halfD on ${house.id}`);
    assert.ok(Boolean(house.houseStyle), `Expected houseStyle on ${house.id}`);
  }
});

test('Intellectual NPCs have well-formed riddles with valid answers and rewards', () => {
  assert.ok(INTELLECTUAL_NPCS.length >= 4);
  for (const npc of INTELLECTUAL_NPCS) {
    assert.equal(npc.isIntellectual, true);
    assert.ok(npc.riddle, `Missing riddle on ${npc.id}`);
    const r = npc.riddle!;
    assert.ok(r.options.length >= 3);
    assert.ok(r.correctIndex >= 0 && r.correctIndex < r.options.length);
    assert.ok(r.rewardShards >= 1 && r.rewardGold > 0 && r.rewardXp > 0);
  }
});

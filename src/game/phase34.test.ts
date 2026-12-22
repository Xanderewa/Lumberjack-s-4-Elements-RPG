import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialStats } from './storage';
import {
  WEATHER_META,
  createWeatherState,
  pickNextWeatherForDungeon,
  stepWeather,
} from './weatherSystem';
import {
  BESTIARY_ENTRIES,
  claimBestiaryTierReward,
  getBestiaryProgress,
  matchBestiaryEntryId,
} from './bestiarySystem';
import {
  MAX_RUNE_RANK,
  RUNE_DEFS,
  canUpgradeRune,
  getActiveRuneBonuses,
  getRuneUpgradeCost,
  upgradeRuneInStats,
} from './runeSystem';
import {
  DAILY_BOUNTIES,
  IMPERIAL_ACHIEVEMENTS,
  claimAchievementReward,
  claimBountyReward,
  ensureGuildDailyReset,
  getTodayKey,
} from './guildSystem';

test('weatherSystem: biome forcing, transitions, storm lightning & fishing luck', () => {
  const clear = createWeatherState('clear', 10);
  // Forced indoors -> clear
  const interior = stepWeather(createWeatherState('rain', 40), 'house_interior', 1.5, () => 0.1);
  assert.equal(interior.kind, 'clear');

  // Forced ice -> snow
  const ice = stepWeather(clear, 'ice', 1.5, () => 0.9);
  assert.equal(ice.kind, 'snow');
  assert.ok(ice.tempDelta < 0);

  // Forced volcanic -> ember_ash
  const lava = stepWeather(clear, 'lava', 1.5, () => 0.9);
  assert.equal(lava.kind, 'ember_ash');
  assert.ok(lava.tempDelta > 0);

  // Storm lightning triggers with low roll and boosts fishing luck
  const storm = stepWeather(createWeatherState('storm', 50), 'overworld', 1.5, () => 0.01);
  assert.equal(storm.kind, 'storm');
  assert.equal(storm.lightningFlash, 1.0);
  assert.ok(WEATHER_META.storm.fishingLuckMult > WEATHER_META.clear.fishingLuckMult);

  // Transition after duration expires
  const expired = stepWeather(createWeatherState('clear', 2), 'overworld', 3, () => 0.55);
  assert.equal(expired.kind, pickNextWeatherForDungeon('overworld', 0.55));
  assert.equal(expired.kind, 'rain');
});

test('bestiarySystem: matches 10 creatures/bosses and claims tier rewards once', () => {
  assert.equal(BESTIARY_ENTRIES.length, 10);
  assert.equal(matchBestiaryEntryId('alpha_wolf'), 'wolf');
  assert.equal(matchBestiaryEntryId('mansion_specter'), 'specter');
  assert.equal(matchBestiaryEntryId('lich_king'), 'lich_king');
  assert.equal(matchBestiaryEntryId('cosmic_boss'), 'cosmic_void');
  assert.equal(matchBestiaryEntryId('completely_unknown_xyz'), null);

  const stats = createInitialStats();
  stats.bestiaryKills = { wolf: 6 };
  const wolfEntry = BESTIARY_ENTRIES.find((e) => e.id === 'wolf')!;
  const p = getBestiaryProgress(stats.bestiaryKills, stats.bestiaryClaimed, wolfEntry);
  assert.equal(p.unlockedTiers, 2); // tiers [1, 5, 15]
  assert.equal(p.claimedTiers, 0);
  assert.equal(p.canClaim, true);

  const first = claimBestiaryTierReward(stats, 'wolf');
  assert.equal(first.claimed, true);
  assert.equal(first.gold, wolfEntry.rewardPerTier.gold);
  assert.equal(first.stats.bestiaryClaimed?.wolf, 1);

  const second = claimBestiaryTierReward(first.stats, 'wolf');
  assert.equal(second.claimed, true);
  assert.equal(second.stats.bestiaryClaimed?.wolf, 2);

  const third = claimBestiaryTierReward(second.stats, 'wolf');
  assert.equal(third.claimed, false);
});

test('runeSystem: upgrades rank up to cap, auto-equips, and applies bonuses', () => {
  assert.equal(RUNE_DEFS.length, 4);
  const stats = createInitialStats();
  stats.gold = 10000;
  stats.magicEssence = 200;
  stats.diamonds = 50;
  stats.stars = 20;

  assert.equal(canUpgradeRune(stats, 'void'), true);
  const cost0 = getRuneUpgradeCost(RUNE_DEFS[3], 0);
  let cur = stats;
  for (let i = 0; i < MAX_RUNE_RANK; i++) {
    const res = upgradeRuneInStats(cur, 'void');
    assert.equal(res.ok, true);
    assert.equal(res.newRank, i + 1);
    cur = res.stats;
  }
  assert.equal(cur.equippedRuneId, 'void');
  assert.equal(cur.gold < stats.gold - cost0.gold, true);
  assert.equal(canUpgradeRune(cur, 'void'), false);
  const overflow = upgradeRuneInStats(cur, 'void');
  assert.equal(overflow.ok, false);

  const bonuses = getActiveRuneBonuses(cur);
  assert.equal(bonuses.rank, MAX_RUNE_RANK);
  assert.equal(bonuses.element, 'poison');
  assert.ok(bonuses.atqMult > 1.1);
  assert.ok(bonuses.bossDmgMult > 1.25);
  assert.ok(bonuses.lifestealPct > 0.05);
});

test('guildSystem: daily reset, bounty claim, and Record dungeonsCleared achievement', () => {
  assert.equal(DAILY_BOUNTIES.length, 3);
  assert.equal(IMPERIAL_ACHIEVEMENTS.length, 8);

  const stats = createInitialStats();
  const oldKey = '2020-01-01';
  const stale = {
    ...stats,
    guildDayKey: oldKey,
    guildProgress: { daily_kills: 8, daily_gather: 6, daily_cook: 2 },
    guildClaimed: { daily_kills: true },
  };
  const reset = ensureGuildDailyReset(stale, Date.UTC(2026, 11, 22));
  assert.equal(reset.guildDayKey, getTodayKey(Date.UTC(2026, 11, 22)));
  assert.equal(reset.guildProgress?.daily_kills, 0);
  assert.deepEqual(reset.guildClaimed, {});

  const ready = {
    ...reset,
    guildProgress: { daily_kills: 8, daily_gather: 0, daily_cook: 0 },
  };
  const claimed = claimBountyReward(ready, 'daily_kills');
  assert.equal(claimed.claimed, true);
  assert.equal(claimed.xp, 140);
  assert.equal(claimBountyReward(claimed.stats, 'daily_kills').claimed, false);

  const bossStats = {
    ...claimed.stats,
    dungeonsCleared: {
      ...claimed.stats.dungeonsCleared,
      lava: true,
      fire: true,
      ice: true,
    },
  };
  const ach = claimAchievementReward(bossStats, 'ach_boss_slayer');
  assert.equal(ach.claimed, true);
  assert.equal(claimAchievementReward(ach.stats, 'ach_boss_slayer').claimed, false);
});

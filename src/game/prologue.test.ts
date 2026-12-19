import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_GEAR_UPGRADE_LEVEL,
  PORTAL_LOADING_THEMES,
  PORTAL_MIN_LEVELS,
  PROLOGUE_STEPS,
  STARTUP_ASSET_LAYERS,
  STARTUP_LOADING_TIPS,
  calculateArmorUpgradeBonus,
  calculateWeaponUpgradeBonus,
  checkPortalAccess,
  createInitialPrologueState,
  getActiveTutorialStep,
  getGearUpgradeCost,
  updatePrologueProgress,
} from './prologue.ts';
import {
  HERO_SKINS,
  DEFAULT_STARTER_SKINS,
  getHeroSkinById,
} from './skins.ts';
import {
  SWORDS_DATABASE,
  ARMORS_DATABASE,
  canAffordForgeCost,
  calculateDefenseReduction,
  calculatePlayerDamage,
  deductForgeCostFromStats,
} from './rules.ts';
import { createInitialStats } from './storage.ts';
import { DungeonId } from './types.ts';

describe('Prologue, 10-Step Tutorial & Minimum Level Portal Locks', () => {
  it('enforces mandatory minimum levels across elemental rooms and cosmic void', () => {
    const cases: Array<[DungeonId, number, boolean]> = [
      ['overworld', 1, true],
      ['subterranean', 1, false],
      ['subterranean', 2, true],
      ['lava', 2, false],
      ['lava', 3, true],
      ['fire', 5, false],
      ['fire', 6, true],
      ['imagination', 7, false],
      ['imagination', 8, true],
      ['ice', 9, false],
      ['ice', 10, true],
      ['infernal_lands', 9, false],
      ['infernal_lands', 10, true],
      ['infernal', 14, false],
      ['infernal', 15, true],
      ['cosmic_void', 99, false],
      ['cosmic_void', 100, true],
    ];

    for (const [id, level, expected] of cases) {
      const res = checkPortalAccess(id, level);
      assert.equal(res.allowed, expected, `${id} at level ${level} should be ${expected}`);
      assert.equal(res.minLevel, PORTAL_MIN_LEVELS[id]);
      if (!expected) {
        assert.match(res.reason, new RegExp(`Nivel ${PORTAL_MIN_LEVELS[id]}`));
      }
    }
  });

  it('advances expanded 10-step tutorial from basic to advanced and rewards completion once', () => {
    assert.equal(PROLOGUE_STEPS.length, 10);

    let state = createInitialPrologueState();
    assert.equal(getActiveTutorialStep(state)?.id, 'gather');

    state = updatePrologueProgress(state, { type: 'gather', amount: 2 }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'open_forge');
    assert.equal(getActiveTutorialStep(state)?.spotlightTarget, 'forge-btn');

    state = updatePrologueProgress(state, { type: 'open_forge' }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'forge');

    state = updatePrologueProgress(state, { type: 'forge' }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'open_inventory');

    state = updatePrologueProgress(state, { type: 'open_inventory' }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'equip_sword');
    assert.equal(getActiveTutorialStep(state)?.spotlightTarget, 'equip-sword-btn');

    state = updatePrologueProgress(state, { type: 'equip_sword' }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'combat');
    assert.equal(getActiveTutorialStep(state)?.worldTargetKind, 'enemy');

    state = updatePrologueProgress(state, { type: 'combat', amount: 2 }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'use_skill');

    state = updatePrologueProgress(state, { type: 'use_skill' }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'guide');

    state = updatePrologueProgress(state, { type: 'guide' }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'open_map');

    state = updatePrologueProgress(state, { type: 'open_map' }).next;
    assert.equal(getActiveTutorialStep(state)?.id, 'inspect_portal');

    const finalRes = updatePrologueProgress(state, { type: 'inspect_portal' });
    state = finalRes.next;
    assert.equal(state.completed, true);
    assert.equal(finalRes.justCompleted, true);
    assert.equal(getActiveTutorialStep(state), null);
    assert.equal(state.stepIndex, PROLOGUE_STEPS.length);

    // Idempotent after completion
    const after = updatePrologueProgress(state, { type: 'gather', amount: 5 });
    assert.equal(after.justCompleted, false);
    assert.equal(after.advanced, false);
  });

  it('supports skipping and restarting the tutorial cleanly', () => {
    let state = createInitialPrologueState();
    state = updatePrologueProgress(state, { type: 'skip' }).next;
    assert.equal(state.skipped, true);
    assert.equal(getActiveTutorialStep(state), null);

    // Restart clears skipped and resets progress
    state = updatePrologueProgress(state, { type: 'restart' }).next;
    assert.equal(state.skipped, false);
    assert.equal(state.completed, false);
    assert.equal(state.storySeen, true);
    assert.equal(getActiveTutorialStep(state)?.id, 'gather');
  });

  it('provides layered startup assets, Spanish tips, and portal themes', () => {
    assert.ok(STARTUP_ASSET_LAYERS.length >= 5);
    assert.ok(STARTUP_LOADING_TIPS.length >= 6);
    const realms = Object.keys(PORTAL_MIN_LEVELS) as DungeonId[];
    for (const r of realms) {
      const theme = PORTAL_LOADING_THEMES[r];
      assert.ok(theme, `missing theme for ${r}`);
      assert.ok(theme.title.length > 0);
      assert.ok(theme.tip.length > 0);
    }
  });
});

describe('10 AI Hero Skins Catalog', () => {
  it('defines 10 unique skins with portrait URLs, starter unlocks, and legacy alias', () => {
    assert.equal(HERO_SKINS.length, 10);
    const ids = new Set(HERO_SKINS.map((s) => s.id));
    assert.equal(ids.size, 10);
    for (const s of HERO_SKINS) {
      assert.ok(s.portraitUrl.startsWith('/art/skins/'), `bad portrait for ${s.id}`);
      assert.ok(s.name.length > 0);
      assert.ok(s.role.length > 0);
    }
    assert.ok(DEFAULT_STARTER_SKINS.includes('classic'));
    assert.ok(DEFAULT_STARTER_SKINS.includes('mage_arcane'));
    assert.ok(DEFAULT_STARTER_SKINS.includes('dwarf_miner'));
    assert.equal(getHeroSkinById('viking').id, 'dragon_knight');

    const freshStats = createInitialStats();
    for (const starter of DEFAULT_STARTER_SKINS) {
      assert.ok(freshStats.unlockedSkins.includes(starter));
    }
  });
});

describe('Expanded Forging, Boss Drops & +Nv Upgrades', () => {
  it('scales upgrade costs cleanly and introduces boss drops starting at +4', () => {
    const lv0 = getGearUpgradeCost(3, 0, 'weapon');
    assert.equal(lv0.diamonds, 0);
    assert.ok(lv0.stars >= 1);
    assert.equal(lv0.bossDrop, undefined);

    const lv3 = getGearUpgradeCost(5, 3, 'weapon');
    assert.ok(lv3.diamonds >= 1);
    assert.ok(lv3.stars >= 2);
    assert.ok(lv3.bossDrop, '+4 upgrade should require a boss drop');

    const lv9 = getGearUpgradeCost(10, 9, 'weapon');
    assert.equal(lv9.bossDrop?.key, 'voidCrystal');
    assert.ok(lv9.gold > lv3.gold);
  });

  it('applies +Nv weapon and armor upgrade bonuses in damage/defense calculations', () => {
    const sword = SWORDS_DATABASE[0];
    const armor = ARMORS_DATABASE[0];
    const baseStats = createInitialStats();
    baseStats.equippedSwordId = sword.id;
    baseStats.unlockedWeapons = [sword.id];
    baseStats.equippedArmorId = armor.id;
    baseStats.unlockedArmors = [armor.id];
    baseStats.weaponUpgrades = {};
    baseStats.armorUpgrades = {};
    baseStats.fuerza = 0;

    const origRandom = Math.random;
    Math.random = () => 0.99;
    try {
      const baseDmg = calculatePlayerDamage(sword.id, baseStats, false, false).damage;
      baseStats.weaponUpgrades = { [sword.id]: 5 };
      const plus5Dmg = calculatePlayerDamage(sword.id, baseStats, false, false).damage;
      assert.ok(plus5Dmg > baseDmg, `expected ${plus5Dmg} > ${baseDmg}`);
      assert.equal(calculateWeaponUpgradeBonus(MAX_GEAR_UPGRADE_LEVEL).damageMult, 2.2);
    } finally {
      Math.random = origRandom;
    }

    const baseDef = calculateDefenseReduction(baseStats);
    baseStats.armorUpgrades = { [armor.id]: 4 };
    const plus4Def = calculateDefenseReduction(baseStats);
    assert.ok(plus4Def > baseDef, `expected ${plus4Def} > ${baseDef}`);
    assert.equal(calculateArmorUpgradeBonus(4).bonusDefense, 0.1);
  });

  it('checks and deducts extended forge costs including diamonds, stars, and bossDrops', () => {
    const stats = createInitialStats();
    stats.wood = 20;
    stats.stone = 20;
    stats.gold = 200;
    stats.diamonds = 1;
    stats.stars = 3;
    stats.bossDrops = {
      magmaCore: 1,
      emberScale: 0,
      frostHeart: 0,
      soulShard: 0,
      voidCrystal: 0,
    };

    const expensive = {
      wood: 10,
      stone: 5,
      gold: 50,
      diamonds: 2,
      stars: 2,
      bossDrop: { key: 'magmaCore' as const, count: 1 },
    };

    assert.equal(canAffordForgeCost(stats, expensive), false);
    assert.equal(deductForgeCostFromStats(stats, expensive), false);
    assert.equal(stats.gold, 200);

    stats.diamonds = 3;
    assert.equal(canAffordForgeCost(stats, expensive), true);
    assert.equal(deductForgeCostFromStats(stats, expensive), true);
    assert.equal(stats.wood, 10);
    assert.equal(stats.stone, 15);
    assert.equal(stats.gold, 150);
    assert.equal(stats.diamonds, 1);
    assert.equal(stats.stars, 1);
    assert.equal(stats.bossDrops.magmaCore, 0);
  });
});

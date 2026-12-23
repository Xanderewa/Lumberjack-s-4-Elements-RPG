import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 
  SWORDS_DATABASE, 
  AXE_TIERS, 
  PICKAXE_TIERS,
  FISHING_ROD_TIERS,
  ARMORS_DATABASE,
  CLASS_PROFILES,
  calculatePlayerDamage, 
  calculateMagicDamage, 
  calculateMiningPower,
  calculateDefenseReduction,
  calculateHazardDamage,
  getTreeDrops,
  getOreDrops,
  calculateDeathPenalty,
  applyDifficultyToEnemy,
  getXpThreshold, 
  applyLevelUp, 
  allocateStat,
  PROMO_CODES, 
  DAILY_REWARDS, 
  getDistance 
} from './rules';
import { PlayerStats } from './types';

function createMockStats(overrides: Partial<PlayerStats> = {}): PlayerStats {
  return {
    hp: 120,
    maxHp: 120,
    mp: 60,
    maxMp: 60,
    level: 1,
    xp: 0,
    nextXp: 65,
    statPoints: 0,
    fuerza: 0,
    vida: 0,
    agilidad: 0,
    wood: 20,
    stone: 15,
    iron: 5,
    goldOre: 0,
    gold: 100,
    gems: { ruby: 0, sapphire: 0, emerald: 0 },
    magicEssence: 0,
    dreamEssence: 0,
    diamonds: 0,
    stars: 0,
    bossDrops: {
      magmaCore: 0,
      emberScale: 0,
      frostHeart: 0,
      soulShard: 0,
      voidCrystal: 0,
    },
    weaponUpgrades: {},
    armorUpgrades: {},
    prologue: {
      storySeen: true,
      completed: false,
      stepIndex: 0,
      gatherCount: 0,
      forgeCount: 0,
      combatCount: 0,
      spokeGuide: false,
    },
    fish: 0,
    difficulty: 'normal',
    playerClass: 'lumberjack',
    unlockedClasses: ['lumberjack', 'dwarf', 'mage'],
    unlockedSkins: ['classic'],
    unlockedWeapons: ['sword_wood'],
    unlockedArmors: [],
    unlockedAchievements: [],
    axeTierIndex: 0,
    pickaxeTierIndex: 0,
    fishingRodTierIndex: 0,
    hasFishingRod: true,
    equippedSwordId: 'sword_wood',
    equippedArmorId: null,
    equippedArtifactId: null,
    activePet: null,
    activeElementFocus: 'lava',
    whirlwindCooldown: 0,
    whirlwindMaxCooldown: 4000,
    magicCooldown: 0,
    magicMaxCooldown: 1200,
    iceShieldCooldown: 0,
    iceShieldMaxCooldown: 8000,
    iceShieldTimer: 0,
    speedBuffTimer: 0,
    attackBuffTimer: 0,
    shield: 0,
    maxShield: 40,
    poisonTimer: 0,
    curseTimer: 0,
    treesFelled: 0,
    treesFelledSinceLastBoss: 0,
    rocksMined: 0,
    fishCaught: 0,
    enemiesDefeated: 0,
    bossesDefeated: 0,
    totalGoldEarned: 100,
    chestsOpened: 0,
    floorsCleared: 0,
    itemsCrafted: 0,
    infernalChunksExplored: 0,
    infernalLandmarksFound: 0,
    infernalDragonsSlain: 0,
    discoveredChunkKeys: [],
    discoveredLandmarks: [],
    npcsTalked: [],
    imaginationVisited: false,
    deathCount: 0,
    astralShards: 3,
    gachaPity: 0,
    gachaPulls: 0,
    unlockedCompanions: [],
    equippedCompanionId: null,
    companionStars: {},
    rescuesCompleted: 0,
    eventsCompleted: 0,
    riddlesSolved: [],
    visitedHouseIds: [],
    dungeonsCleared: {
      overworld: false,
      survival_base: false,
      regional_zone: false,
      subterranean: false,
      lava: false,
      fire: false,
      ice: false,
      infernal: false,
      imagination: false,
      infernal_lands: false,
      castle_interior: false,
      house_interior: false,
      cosmic_void: false
    },
    appearance: {
      skinColor: '#fbcfe8',
      hairColor: '#78350f',
      hairStyle: 'lumber',
      shirtColor: '#dc2626',
      pantsColor: '#1e3a8a',
      skinId: 'classic'
    },
    ...overrides
  };
}

test('Database contains 15 swords (10 base + 4 elemental legendaries + imagination blade)', () => {
  assert.equal(SWORDS_DATABASE.length, 15);
  const baseSwords = SWORDS_DATABASE.slice(0, 10);
  for (let i = 0; i < baseSwords.length - 1; i++) {
    assert.ok(baseSwords[i + 1].damage > baseSwords[i].damage);
    assert.equal(baseSwords[i + 1].tier, baseSwords[i].tier + 1);
  }
  const legendaries = SWORDS_DATABASE.filter(s => s.isLegendary);
  assert.equal(legendaries.length, 5);
});

test('Expanded tools & armor tiers are configured properly', () => {
  assert.equal(PICKAXE_TIERS.length, 7);
  assert.equal(AXE_TIERS.length, 7);
  assert.equal(FISHING_ROD_TIERS.length, 4);
  assert.equal(ARMORS_DATABASE.length, 6);
  assert.equal(PICKAXE_TIERS[0].name, 'Pico Rústico de Madera');
  assert.equal(PICKAXE_TIERS[6].name, 'Pico Celestial Prismático');
  assert.ok(PICKAXE_TIERS[6].miningPower > PICKAXE_TIERS[0].miningPower);
});

test('Difficulty scaling applies Modo Normal (1x) and Modo Anárquico (5x HP & 5x damage)', () => {
  const base = {
    type: 'lich_king', name: 'El Rey Liche', level: 30, hp: 1000, maxHp: 1000, damage: 40, speed: 100,
    color: '#9333ea', size: 28, xpValue: 500, goldDrop: 400, woodDrop: 0, isBoss: true,
    behavior: 'boss' as const, attackRange: 40, attackCooldown: 2
  };
  const normal = applyDifficultyToEnemy(base, 'normal');
  const extreme = applyDifficultyToEnemy(base, 'extreme');
  assert.equal(normal.maxHp, 1000);
  assert.equal(normal.damage, 40);
  assert.equal(extreme.maxHp, 5000);
  assert.equal(extreme.damage, 200);
  assert.ok(extreme.speed > normal.speed);
  assert.ok(extreme.attackCooldown < normal.attackCooldown);
  assert.ok(extreme.goldDrop > normal.goldDrop);
});

test('Defense reduction accounts for equipped armor', () => {
  const bare = createMockStats({ equippedArmorId: null });
  const armored = createMockStats({ equippedArmorId: 'armor_infernal' });
  assert.ok(calculateDefenseReduction(armored) > calculateDefenseReduction(bare));
});

test('Roguelite Death Penalty deducts 20% gold and 10% XP, respawns with 50% HP without losing level', () => {
  const stats = createMockStats({
    level: 5,
    gold: 250,
    xp: 80,
    maxHp: 200,
    hp: 0,
    poisonTimer: 5,
    curseTimer: 4
  });

  const penalty = calculateDeathPenalty(stats);
  assert.equal(penalty.lostGold, 50, '20% of 250 gold is 50');
  assert.equal(penalty.lostXp, 8, '10% of 80 xp is 8');
  assert.equal(penalty.respawnHp, 100, '50% of 200 maxHp is 100');
  assert.equal(penalty.newStats.gold, 200);
  assert.equal(penalty.newStats.xp, 72);
  assert.equal(penalty.newStats.level, 5, 'Level must be preserved');
  assert.equal(penalty.newStats.hp, 100);
  assert.equal(penalty.newStats.poisonTimer, 0, 'Debuffs must be cured upon revival');
  assert.equal(penalty.newStats.deathCount, 1);
});

test('Class profiles apply distinct multipliers', () => {
  const lumberjackStats = createMockStats({ playerClass: 'lumberjack' });
  const dwarfStats = createMockStats({ playerClass: 'dwarf' });
  const mageStats = createMockStats({ playerClass: 'mage' });

  assert.equal(CLASS_PROFILES.lumberjack.woodChopMod, 1.5, 'Lumberjack gets +50% wood bonus');
  assert.equal(CLASS_PROFILES.dwarf.miningMod, 2.0, 'Dwarf gets 2x mining yield');
  assert.equal(CLASS_PROFILES.dwarf.hpMod, 1.5, 'Dwarf gets +50% HP scaling');
  assert.equal(CLASS_PROFILES.mage.mpMod, 2.0, 'Mage gets 2x mana scaling');

  const dwarfMining = calculateMiningPower(dwarfStats);
  const lumberMining = calculateMiningPower(lumberjackStats);
  assert.ok(dwarfMining > lumberMining, 'Dwarf mining power must exceed Lumberjack');

  const mageMagic = calculateMagicDamage(mageStats);
  const lumberMagic = calculateMagicDamage(lumberjackStats);
  assert.ok(mageMagic > lumberMagic, 'Mage magic damage must exceed Lumberjack');
});

test('All promo codes exist and grant valid rewards', () => {
  const codes = ['MADERA100', 'DIAMANTE', 'INMORTAL', 'LUMBERJACK2024', 'TERRARIA', 'DEMONSLAYER'];
  for (let c of codes) {
    const promo = PROMO_CODES[c];
    assert.ok(promo, `Promo code ${c} must exist`);
    assert.ok(promo.gold > 0, `Promo code ${c} must give gold`);
  }
  assert.ok(PROMO_CODES['DIAMANTE'].gems?.ruby, 'DIAMANTE must grant gems');
  assert.ok(PROMO_CODES['INMORTAL'].potions, 'INMORTAL must grant potions');
});

test('Level-up grants exactly 3 stat points', () => {
  const base = createMockStats({ level: 1, xp: 65, nextXp: 65, statPoints: 0 });
  const leveled = applyLevelUp(base);
  assert.equal(leveled.level, 2);
  assert.equal(leveled.statPoints, 3);
});

test('Distance and clamp helper functions calculate accurately', () => {
  const dist = getDistance(0, 0, 30, 40);
  assert.equal(dist, 50);
});

test('Ascension tier bonus increases melee and magic damage at milestone levels', () => {
  const lv1 = createMockStats({ level: 1, fuerza: 5, playerClass: 'mage' });
  const lv35 = createMockStats({ level: 35, fuerza: 5, playerClass: 'mage' });
  const lv100 = createMockStats({ level: 100, fuerza: 5, playerClass: 'mage' });

  const origRandom = Math.random;
  Math.random = () => 0.99;
  try {
    assert.ok(calculatePlayerDamage('sword_wood', lv35).damage > calculatePlayerDamage('sword_wood', lv1).damage);
    assert.ok(calculatePlayerDamage('sword_wood', lv100).damage > calculatePlayerDamage('sword_wood', lv35).damage);
  } finally {
    Math.random = origRandom;
  }
  assert.ok(calculateMagicDamage(lv35) > calculateMagicDamage(lv1));
  assert.ok(calculateMagicDamage(lv100) > calculateMagicDamage(lv35));
});

test('Hazard damage respects 5-piece dragon and celestial equippedArmorSet', () => {
  const bare = createMockStats({ equippedArmorId: null, equippedArmorSet: {} });
  const oneDragon = createMockStats({
    equippedArmorId: null,
    equippedArmorSet: { helmet: 'dragon_helmet' },
  });
  const threeDragon = createMockStats({
    equippedArmorId: null,
    equippedArmorSet: {
      helmet: 'dragon_helmet',
      chest: 'dragon_chest',
      boots: 'dragon_boots',
    },
  });

  assert.equal(calculateHazardDamage('lava', bare), 12);
  assert.equal(calculateHazardDamage('lava', oneDragon), 6);
  assert.equal(calculateHazardDamage('lava', threeDragon), 0);
  assert.ok(calculateHazardDamage('fire_vent', threeDragon) < calculateHazardDamage('fire_vent', bare));
  assert.equal(calculateHazardDamage('darkness', createMockStats({ equippedArmorSet: { chest: 'celestial_chest' } })), 2);
});

test('Tree and ore drops keep core yields <= 3 while rewarding tool tier and class specialization', () => {
  const pineLow = getTreeDrops('pine', 0, 'mage');
  const pineHighLumber = getTreeDrops('pine', 6, 'lumberjack');
  assert.ok(pineLow.wood <= 3 && pineHighLumber.wood <= 3);
  assert.ok(pineHighLumber.xp > pineLow.xp);
  assert.ok(pineHighLumber.gold > pineLow.gold);

  const ironMage = getOreDrops('iron', 'mage');
  const ironDwarf = getOreDrops('iron', 'dwarf');
  assert.ok((ironMage.stone ?? 0) <= 3 && (ironMage.iron ?? 0) <= 3);
  assert.ok((ironDwarf.stone ?? 0) <= 3 && (ironDwarf.iron ?? 0) <= 3);
  assert.ok(ironDwarf.xp > ironMage.xp);
  assert.ok(ironDwarf.gold > ironMage.gold);
});

test('applyDifficultyToEnemy scales extreme boss XP by 3x without double multiplying', () => {
  const boss = {
    type: 'spider_queen', name: 'Reina Araña', level: 8, hp: 780, maxHp: 780, damage: 32, speed: 95,
    color: '#7c3aed', size: 28, xpValue: 520, goldDrop: 340, woodDrop: 0, isBoss: true,
    behavior: 'boss' as const, attackRange: 44, attackCooldown: 1.8
  };
  const normal = applyDifficultyToEnemy(boss, 'normal');
  const extreme = applyDifficultyToEnemy(boss, 'extreme');
  assert.equal(normal.xpValue, 520);
  assert.equal(extreme.xpValue, 520 * 3);
});


import { 
  PlayerStats, 
  InventorySlot, 
  SaveData, 
  SystemMail, 
} from './types';
import { SWORDS_DATABASE } from './rules';
import { createInitialQuestsState, ensureQuestResets } from './quests';
import { createInitialPrologueState } from './prologue';
import { DEFAULT_STARTER_SKINS } from './skins';
import { createDefaultBaseStructures, normalizeBaseStructuresToPlot } from './survivalBase';
import { MAX_ENERGY, WORLD_ZONE_RESET_MS, computeEnergyRegen } from './regionalMap';
import { getBackpackCapacity } from './smelting';
import { DEFAULT_UNLOCKED_SKILLS, MAX_DURABILITY } from './progression';
import {
  ensureSlotLength,
  migrateLegacyResourcesToInventory,
} from './resourceInventory';

const SAVE_KEY = 'lumberjacks_quest_save_v4';

export const INITIAL_MAILS: SystemMail[] = [
  {
    id: 'mail_welcome',
    sender: 'Senescal de Zan Dur',
    title: 'Mandato del Imperio de Zan Dur',
    date: 'Hoy',
    body: 'Guerrero imperial: las cuatro ciudadelas elementales custodian 5 niveles descendentes hasta el Subterráneo Final. El Portal Onírico también ha sido abierto.',
    claimed: false,
    reward: {
      gold: 180,
      wood: 30,
      stone: 20,
      potions: 2
    }
  },
  {
    id: 'mail_guild',
    sender: 'Archimago Aurelio',
    title: 'Órdenes de los 4 Elementos',
    date: 'Hoy',
    body: 'Consulta el registro de Misiones [J] para revisar tus encargos Diarios, Semanales, Desafíos, Mensuales y las 20 campañas de cada elemento. Al completar 20/20 recibirás un Reliquia Suprema.',
    claimed: false,
    reward: {
      gold: 120,
      iron: 6,
      potions: 1
    }
  },
  {
    id: 'mail_blacksmith',
    sender: 'Maestro Herrero Duncan',
    title: 'La Forja Imperial · Nivel III',
    date: 'Hoy',
    body: 'La Forja Imperial cuenta ahora con clasificación por rareza (Común a Supremo), reparación de durabilidad y 15 hojas sagradas.',
    claimed: false,
    reward: {
      potions: 3,
      gold: 100
    }
  }
];

export function createInitialStats(): PlayerStats {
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
    wood: 18,
    stone: 12,
    iron: 2,
    goldOre: 0,
    gold: 35,
    gems: {
      ruby: 0,
      sapphire: 0,
      emerald: 0
    },
    magicEssence: 0,
    dreamEssence: 0,
    fish: 0,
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
    prologue: createInitialPrologueState(),
    difficulty: 'normal',
    playerClass: 'lumberjack',
    unlockedClasses: ['lumberjack', 'dwarf', 'mage'],
    unlockedSkins: [...DEFAULT_STARTER_SKINS],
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
    dashCooldown: 0,
    dashMaxCooldown: 3200,
    dashTimer: 0,
    ultimateCooldown: 0,
    ultimateMaxCooldown: 12000,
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
    totalGoldEarned: 50,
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
    astralShards: 12,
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
      subterranean: false,
      lava: false,
      fire: false,
      ice: false,
      infernal: false,
      imagination: false,
      infernal_lands: false,
      castle_interior: false,
      house_interior: false,
      cosmic_void: false,
      survival_base: false,
      regional_zone: false
    },
    appearance: {
      skinColor: '#fbcfe8',
      hairColor: '#78350f',
      hairStyle: 'lumber',
      shirtColor: '#dc2626',
      pantsColor: '#1e3a8a',
      skinId: 'classic'
    },
    coal: 4,
    ironOre: 4,
    backpackLevel: 0,
    energy: MAX_ENERGY,
    maxEnergy: MAX_ENERGY,
    energyUpdatedAt: Date.now(),
    baseStructures: createDefaultBaseStructures(),
    furnaceQueue: [],
    storageChest: new Array(24).fill(null),
    chestInventories: {},
    raidedBases: {},
    worldZonesResetAt: Date.now() + WORLD_ZONE_RESET_MS,
    weaponDurability: { sword_wood: MAX_DURABILITY },
    armorDurability: {},
    toolDurability: { axe: MAX_DURABILITY, pickaxe: MAX_DURABILITY, fishing_rod: MAX_DURABILITY },
    unlockedSkills: { ...DEFAULT_UNLOCKED_SKILLS },
    equippedArmorSet: {},
    unlockedArmorPieces: [],
    armorPieceDurability: {},
    planks: 4,
    scrap: 2,
    leather: 4,
    fiber: 4,
    dyeRed: 0,
    dyeGreen: 0,
    dyeBlue: 0,
    dyeGold: 0,
    dyePurple: 0,
    hunger: 100,
    thirst: 100,
    temperature: 22,
    wellFedTimer: 0,
    rawMeat: 2,
    wildBerries: 3,
    roastedFish: 1,
    roastedMeat: 1,
    imperialStew: 1,
    waterCanteen: 2,
    berryTea: 1,
    bestiaryKills: {},
    bestiaryClaimed: {},
    equippedRuneId: null,
    runeRanks: {},
    guildDayKey: '',
    guildProgress: { daily_kills: 0, daily_gather: 0, daily_cook: 0 },
    guildClaimed: {},
    achievementsClaimed: {},
    dishesCooked: 0,
  };
}

export function createInitialInventory(seedStats?: PlayerStats): (InventorySlot | null)[] {
  const stats = seedStats || createInitialStats();
  const inv: (InventorySlot | null)[] = new Array(20).fill(null);

  inv[0] = {
    id: 'slot_sword_wood',
    itemId: 'sword_wood',
    name: 'Espada de Madera',
    type: 'sword',
    icon: '🗡️',
    count: 1,
    maxStack: 1,
    description: 'Espada básica de combate.',
    swordData: SWORDS_DATABASE[0],
    rarity: 'comun',
  };
  inv[1] = {
    id: 'slot_potion_hp',
    itemId: 'potion_hp',
    name: 'Poción de Vida',
    type: 'potion',
    icon: '🧪❤️',
    count: 3,
    maxStack: 10,
    description: 'Restaura +45 HP instantáneamente.',
    healHp: 45,
    rarity: 'comun',
  };
  inv[2] = {
    id: 'slot_potion_mp',
    itemId: 'potion_mp',
    name: 'Poción de Maná',
    type: 'potion',
    icon: '🧪💙',
    count: 2,
    maxStack: 10,
    description: 'Restaura +35 MP para conjurar magia.',
    restoreMp: 35,
    rarity: 'comun',
  };
  inv[3] = {
    id: 'slot_pickaxe_rustic',
    itemId: 'pickaxe_rustic',
    name: 'Pico Rústico de Madera',
    type: 'pickaxe',
    icon: '⛏️',
    count: 1,
    maxStack: 1,
    description: 'Herramienta esencial para extraer piedra y minerales en el subterráneo.',
    rarity: 'comun',
  };
  inv[4] = {
    id: 'slot_fishing_rod',
    itemId: 'fishing_rod',
    name: 'Caña de Pescar de Roble',
    type: 'fishing_rod',
    icon: '🎣',
    count: 1,
    maxStack: 1,
    description: 'Permite pescar en las charcas y lagos de agua del mapa principal.',
    rarity: 'comun',
  };

  return migrateLegacyResourcesToInventory(stats, inv, getBackpackCapacity(stats.backpackLevel ?? 0)).inventory;
}

export function loadGame(): SaveData {
  try {
    const raw =
      localStorage.getItem(SAVE_KEY) ||
      localStorage.getItem('lumberjacks_quest_save_v3') ||
      localStorage.getItem('lumberjacks_quest_save_v2');
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.stats) {
        const initial = createInitialStats();
        const mergedStats: PlayerStats = {
          ...initial,
          ...data.stats,
          gems: {
            ruby: data.stats.gems?.ruby ?? 0,
            sapphire: data.stats.gems?.sapphire ?? 0,
            emerald: data.stats.gems?.emerald ?? 0
          },
          dreamEssence: data.stats.dreamEssence ?? 0,
          diamonds: data.stats.diamonds ?? 0,
          stars: data.stats.stars ?? 0,
          bossDrops: {
            magmaCore: data.stats.bossDrops?.magmaCore ?? 0,
            emberScale: data.stats.bossDrops?.emberScale ?? 0,
            frostHeart: data.stats.bossDrops?.frostHeart ?? 0,
            soulShard: data.stats.bossDrops?.soulShard ?? 0,
            voidCrystal: data.stats.bossDrops?.voidCrystal ?? 0,
          },
          weaponUpgrades: data.stats.weaponUpgrades || {},
          armorUpgrades: data.stats.armorUpgrades || {},
          prologue: {
            ...createInitialPrologueState(),
            ...(data.stats.prologue || {}),
            storySeen:
              data.stats.prologue?.storySeen ??
              ((data.stats.level ?? 1) > 1 || (data.stats.enemiesDefeated ?? 0) >= 2),
          },
          difficulty:
            data.stats.difficulty === 'extreme' ? 'extreme' : 'normal',
          unlockedClasses: data.stats.unlockedClasses || ['lumberjack', 'dwarf', 'mage'],
          unlockedSkins: Array.from(
            new Set([
              ...DEFAULT_STARTER_SKINS,
              ...(Array.isArray(data.stats.unlockedSkins) ? data.stats.unlockedSkins : []),
            ])
          ),
          unlockedWeapons: data.stats.unlockedWeapons || ['sword_wood'],
          unlockedArmors: data.stats.unlockedArmors || [],
          unlockedAchievements: data.stats.unlockedAchievements || [],
          fishingRodTierIndex: data.stats.fishingRodTierIndex ?? 0,
          activeElementFocus: data.stats.activeElementFocus || 'lava',
          npcsTalked: Array.isArray(data.stats.npcsTalked) ? data.stats.npcsTalked : [],
          bossesDefeated: data.stats.bossesDefeated ?? 0,
          totalGoldEarned: data.stats.totalGoldEarned ?? (data.stats.gold ?? 50),
          infernalChunksExplored: data.stats.infernalChunksExplored ?? 0,
          infernalLandmarksFound: data.stats.infernalLandmarksFound ?? 0,
          infernalDragonsSlain: data.stats.infernalDragonsSlain ?? 0,
          discoveredChunkKeys: Array.isArray(data.stats.discoveredChunkKeys) ? data.stats.discoveredChunkKeys : [],
          discoveredLandmarks: Array.isArray(data.stats.discoveredLandmarks) ? data.stats.discoveredLandmarks : [],
          playerClass: data.stats.playerClass || 'lumberjack',
          astralShards: data.stats.astralShards ?? 12,
          gachaPity: data.stats.gachaPity ?? 0,
          gachaPulls: data.stats.gachaPulls ?? 0,
          unlockedCompanions: Array.isArray(data.stats.unlockedCompanions) ? data.stats.unlockedCompanions : [],
          equippedCompanionId: data.stats.equippedCompanionId ?? null,
          companionStars: data.stats.companionStars || {},
          rescuesCompleted: data.stats.rescuesCompleted ?? 0,
          eventsCompleted: data.stats.eventsCompleted ?? 0,
          riddlesSolved: Array.isArray(data.stats.riddlesSolved) ? data.stats.riddlesSolved : [],
          visitedHouseIds: Array.isArray(data.stats.visitedHouseIds) ? data.stats.visitedHouseIds : [],
          appearance: {
            ...initial.appearance,
            ...(data.stats.appearance || {})
          },
          dungeonsCleared: {
            ...initial.dungeonsCleared,
            ...(data.stats.dungeonsCleared || {})
          },
          coal: data.stats.coal ?? 4,
          ironOre: data.stats.ironOre ?? 4,
          leather: data.stats.leather ?? 4,
          fiber: data.stats.fiber ?? 4,
          backpackLevel: data.stats.backpackLevel ?? 0,
          baseStructures: Array.isArray(data.stats.baseStructures) && data.stats.baseStructures.length > 0
            ? normalizeBaseStructuresToPlot(data.stats.baseStructures)
            : createDefaultBaseStructures(),
          furnaceQueue: Array.isArray(data.stats.furnaceQueue) ? data.stats.furnaceQueue : [],
          storageChest: ensureSlotLength(
            Array.isArray(data.stats.storageChest) ? data.stats.storageChest : [],
            24
          ),
          chestInventories:
            data.stats.chestInventories && typeof data.stats.chestInventories === 'object'
              ? { ...data.stats.chestInventories }
              : {},
          dyeRed: data.stats.dyeRed ?? 0,
          dyeGreen: data.stats.dyeGreen ?? 0,
          dyeBlue: data.stats.dyeBlue ?? 0,
          dyeGold: data.stats.dyeGold ?? 0,
          dyePurple: data.stats.dyePurple ?? 0,
          raidedBases: data.stats.raidedBases && typeof data.stats.raidedBases === 'object' ? data.stats.raidedBases : {},
          worldZonesResetAt:
            typeof data.stats.worldZonesResetAt === 'number' && Number.isFinite(data.stats.worldZonesResetAt)
              ? data.stats.worldZonesResetAt
              : Date.now() + WORLD_ZONE_RESET_MS,
          hunger: typeof data.stats.hunger === 'number' ? data.stats.hunger : 100,
          thirst: typeof data.stats.thirst === 'number' ? data.stats.thirst : 100,
          temperature: typeof data.stats.temperature === 'number' ? data.stats.temperature : 22,
          wellFedTimer: typeof data.stats.wellFedTimer === 'number' ? data.stats.wellFedTimer : 0,
          rawMeat: data.stats.rawMeat ?? 2,
          wildBerries: data.stats.wildBerries ?? 3,
          roastedFish: data.stats.roastedFish ?? 1,
          roastedMeat: data.stats.roastedMeat ?? 1,
          imperialStew: data.stats.imperialStew ?? 1,
          waterCanteen: data.stats.waterCanteen ?? 2,
          berryTea: data.stats.berryTea ?? 1,
          bestiaryKills: data.stats.bestiaryKills && typeof data.stats.bestiaryKills === 'object' ? { ...data.stats.bestiaryKills } : {},
          bestiaryClaimed: data.stats.bestiaryClaimed && typeof data.stats.bestiaryClaimed === 'object' ? { ...data.stats.bestiaryClaimed } : {},
          equippedRuneId: data.stats.equippedRuneId ?? null,
          runeRanks: data.stats.runeRanks && typeof data.stats.runeRanks === 'object' ? { ...data.stats.runeRanks } : {},
          guildDayKey: typeof data.stats.guildDayKey === 'string' ? data.stats.guildDayKey : '',
          guildProgress: data.stats.guildProgress && typeof data.stats.guildProgress === 'object' ? { ...data.stats.guildProgress } : { daily_kills: 0, daily_gather: 0, daily_cook: 0 },
          guildClaimed: data.stats.guildClaimed && typeof data.stats.guildClaimed === 'object' ? { ...data.stats.guildClaimed } : {},
          achievementsClaimed: data.stats.achievementsClaimed && typeof data.stats.achievementsClaimed === 'object' ? { ...data.stats.achievementsClaimed } : {},
          dishesCooked: data.stats.dishesCooked ?? 0,
          dashCooldown: data.stats.dashCooldown ?? 0,
          dashMaxCooldown: data.stats.dashMaxCooldown ?? 3200,
          dashTimer: 0,
          ultimateCooldown: data.stats.ultimateCooldown ?? 0,
          ultimateMaxCooldown: data.stats.ultimateMaxCooldown ?? 12000,
          weaponDurability: data.stats.weaponDurability && typeof data.stats.weaponDurability === 'object'
            ? { ...data.stats.weaponDurability }
            : { [data.stats.equippedSwordId || 'sword_wood']: MAX_DURABILITY },
          armorDurability: data.stats.armorDurability && typeof data.stats.armorDurability === 'object'
            ? { ...data.stats.armorDurability }
            : {},
          toolDurability: {
            axe: data.stats.toolDurability?.axe ?? MAX_DURABILITY,
            pickaxe: data.stats.toolDurability?.pickaxe ?? MAX_DURABILITY,
            fishing_rod: data.stats.toolDurability?.fishing_rod ?? MAX_DURABILITY,
          },
          unlockedSkills: data.stats.unlockedSkills && typeof data.stats.unlockedSkills === 'object'
            ? { ...DEFAULT_UNLOCKED_SKILLS, ...data.stats.unlockedSkills }
            : { ...DEFAULT_UNLOCKED_SKILLS },
        };

        // Aplicar regeneración de Energía (+10/min) por el tiempo transcurrido offline
        const energyRes = computeEnergyRegen(
          data.stats.energy ?? MAX_ENERGY,
          data.stats.maxEnergy ?? MAX_ENERGY,
          data.stats.energyUpdatedAt ?? data.savedAt ?? Date.now(),
          Date.now()
        );
        mergedStats.energy = energyRes.energy;
        mergedStats.maxEnergy = energyRes.maxEnergy;
        mergedStats.energyUpdatedAt = energyRes.energyUpdatedAt;

        const targetSlots = getBackpackCapacity(mergedStats.backpackLevel ?? 0);
        const rawInv: (InventorySlot | null)[] = Array.isArray(data.inventory)
          ? [...data.inventory]
          : createInitialInventory(mergedStats);
        const migrated = migrateLegacyResourcesToInventory(
          mergedStats,
          ensureSlotLength(rawInv, targetSlots),
          targetSlots
        );

        const loadedQuests = data.quests
          ? ensureQuestResets({
              ...createInitialQuestsState(),
              ...data.quests,
              progressMap: data.quests.progressMap || {},
              claimedMilestones: data.quests.claimedMilestones || {},
              achievements: Array.isArray(data.quests.achievements) ? data.quests.achievements : [],
            })
          : createInitialQuestsState();

        return {
          stats: migrated.stats,
          inventory: migrated.inventory,
          openedChestIds: data.openedChestIds || [],
          clearedDungeons: migrated.stats.dungeonsCleared,
          redeemedCodes: data.redeemedCodes || [],
          lastDailyClaimTime: data.lastDailyClaimTime || 0,
          dailyStreak: data.dailyStreak || 1,
          mails: data.mails && data.mails.length > 0 ? data.mails : INITIAL_MAILS,
          quests: loadedQuests,
          savedAt: Date.now()
        };
      }
    }
  } catch (err) {
    console.warn('Could not read save from localStorage, creating fresh save:', err);
  }

  const freshStats = createInitialStats();
  const freshInv = createInitialInventory(freshStats);
  return {
    stats: freshStats,
    inventory: freshInv,
    openedChestIds: [],
    clearedDungeons: { ...freshStats.dungeonsCleared },
    redeemedCodes: [],
    lastDailyClaimTime: 0,
    dailyStreak: 1,
    mails: INITIAL_MAILS,
    quests: createInitialQuestsState(),
    savedAt: Date.now()
  };
}

export function saveGame(data: SaveData): boolean {
  try {
    data.savedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error('Error saving game to localStorage:', err);
    return false;
  }
}

export function resetGameSave(): SaveData {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem('lumberjacks_quest_save_v3');
    localStorage.removeItem('lumberjacks_quest_save_v2');
  } catch {
    // ignore
  }
  return loadGame();
}

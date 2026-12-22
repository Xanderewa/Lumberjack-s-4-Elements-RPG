export type GameMode = 'title' | 'playing' | 'paused' | 'fallen' | 'victory';

export type DungeonId =
  | 'overworld'
  | 'subterranean'
  | 'lava'
  | 'fire'
  | 'ice'
  | 'infernal'
  | 'imagination'
  | 'infernal_lands'
  | 'castle_interior'
  | 'house_interior'
  | 'cosmic_void'
  | 'survival_base'
  | 'regional_zone';

export interface WaypointTarget {
  id: string;
  label: string;
  x: number; // world px in Shy Wu Zar / overworld scale
  y: number;
  icon: string;
  color: string;
  kind: 'poi' | 'quest' | 'custom' | 'event';
}

export type ElementType = 'lava' | 'fire' | 'ice' | 'infernal';

export type DifficultyMode = 'weak' | 'normal' | 'extreme';

export type PlayerClass = 'lumberjack' | 'dwarf' | 'mage';

// Extended Swords System (10 Base + 4 Legendary Elemental Swords)
export interface SwordItem {
  id: string;
  name: string;
  tier: number;
  damage: number;
  attackSpeed: number; // ms cooldown
  critChance: number; // 0.05 to 0.55
  color: string;
  bladeColor: string;
  glowColor: string;
  description: string;
  sellPrice: number;
  element?: ElementType | 'imagination';
  isLegendary?: boolean;
  passiveEffect?: 'burn' | 'frost_slow' | 'magma_burst' | 'soul_drain' | 'prism_echo';
  passiveDesc?: string;
  bonusBossDmg?: number; // extra % multiplier (e.g. 0.25 = +25%)
  lifeSteal?: number; // fraction healed on hit (e.g. 0.08 = 8%)
  craftCost?: {
    wood?: number;
    stone?: number;
    iron?: number;
    gold?: number;
    gems?: number;
    essence?: number;
    dreamEssence?: number;
    diamonds?: number;
    stars?: number;
    bossDrop?: { key: BossDropKey; count: number };
  };
  unlockAchievementId?: string;
}

// Axe Tiers for Woodcutting (7 tiers)
export interface AxeTier {
  id: number;
  name: string;
  material: string;
  damage: number;
  chopSpeed: number;
  woodCost: number;
  extraCost?: { stone?: number; iron?: number; gems?: number; essence?: number; dreamEssence?: number };
  color: string;
  bladeColor: string;
  description: string;
}

// Pickaxe Tiers for Mining (7 tiers)
export interface PickaxeTier {
  id: number;
  name: string;
  material: string;
  miningPower: number; // damage to rocks / ore veins
  mineSpeed: number; // ms cooldown
  cost: { wood: number; stone?: number; iron?: number; gold?: number; gems?: number; essence?: number; dreamEssence?: number };
  color: string;
  description: string;
}

// Fishing Rod Tiers (4 tiers)
export interface FishingRodTier {
  id: number;
  name: string;
  fishBonus: number;
  speedBonus: number;
  cost: { wood: number; iron?: number; gold?: number; gems?: number; dreamEssence?: number };
  color: string;
  description: string;
}

// Craftable Armor System
export interface ArmorItem {
  id: string;
  name: string;
  tier: number;
  defense: number; // flat dmg reduction %
  bonusHp: number;
  color: string;
  icon: string;
  element?: ElementType | 'imagination';
  description: string;
  craftCost: {
    wood?: number;
    stone?: number;
    iron?: number;
    gold?: number;
    gems?: number;
    essence?: number;
    dreamEssence?: number;
    diamonds?: number;
    stars?: number;
    bossDrop?: { key: BossDropKey; count: number };
  };
}

// Artifact Items (Passives)
export type ArtifactId = 
  | 'hermes_boots' 
  | 'life_amulet' 
  | 'fire_ring' 
  | 'mana_necklace' 
  | 'lava_guard' 
  | 'frost_cleats'
  | 'magma_core'
  | 'ice_heart'
  | 'soul_lantern'
  | 'dream_crown';

export interface ArtifactItem {
  id: ArtifactId;
  name: string;
  icon: string;
  description: string;
  bonusSpeed?: number;
  hpRegen?: number;
  manaRegen?: number;
  burnEffect?: boolean;
  lavaImmunity?: boolean;
  iceTraction?: boolean;
  bonusDamagePct?: number;
  bonusCrit?: number;
  damageReduction?: number;
  craftCost?: {
    wood?: number;
    stone?: number;
    iron?: number;
    gold?: number;
    gems?: number;
    essence?: number;
    dreamEssence?: number;
    diamonds?: number;
    stars?: number;
    bossDrop?: { key: BossDropKey; count: number };
  };
}

export type BossDropKey =
  | 'magmaCore'
  | 'emberScale'
  | 'frostHeart'
  | 'soulShard'
  | 'voidCrystal';

export interface BossDropsMap {
  magmaCore: number;
  emberScale: number;
  frostHeart: number;
  soulShard: number;
  voidCrystal: number;
}

export type BaseStructureKind =
  | 'floor'
  | 'wall'
  | 'door'
  | 'window'
  | 'defense_spike'
  | 'furnace'
  | 'carpentry_bench'
  | 'recycler'
  | 'repair_bench'
  | 'storage_chest'
  | 'large_chest'
  | 'royal_chest'
  | 'storage_shelf'
  | 'campfire'
  | 'workbench'
  | 'bed'
  | 'table'
  | 'chair'
  | 'torch'
  | 'rug'
  | 'banner';

export type BaseStructureTier = 1 | 2 | 3; // 1: Madera, 2: Madera de Roble, 3: Salón de Piedra

export interface BaseStructure {
  id: string;
  kind: BaseStructureKind;
  tier: BaseStructureTier;
  gx: number;
  gy: number;
  x: number;
  y: number;
  rotation: number;
  hp: number;
  maxHp: number;
  dyeColor?: string;
}

export type CraftingStationMode =
  | 'pocket'
  | 'furnace'
  | 'carpentry'
  | 'recycler'
  | 'repair'
  | 'storage';

export interface FurnaceJob {
  id: string;
  recipeId: 'iron_ingot' | 'gold_bar' | 'charcoal';
  outputKey: 'iron' | 'gold' | 'coal';
  outputCount: number;
  fuelUsed: 'coal' | 'wood';
  startedAt: number;
  endsAt: number;
}

export type RegionalZoneId =
  | 'zar_du_base'
  | 'pine_forest'
  | 'echo_valley'
  | 'emerald_valley'
  | 'merchant_camp'
  | 'coal_cliffs'
  | 'iron_cliffs'
  | 'quartz_canyon'
  | 'abandoned_base'
  | 'ancient_forest'
  | 'old_mansion'
  | 'bandit_fortress'
  | 'iron_bastion'
  | 'twilight_dimension'
  | 'portal_lava'
  | 'portal_fire'
  | 'portal_ice'
  | 'portal_imagination'
  | 'portal_infernal';

export interface PrologueState {
  storySeen: boolean;
  completed: boolean;
  stepIndex: number;
  gatherCount: number;
  forgeCount: number;
  combatCount: number;
  spokeGuide: boolean;
  openedForge?: boolean;
  openedInventory?: boolean;
  equippedSword?: boolean;
  usedSkill?: boolean;
  openedMap?: boolean;
  inspectedPortal?: boolean;
  skipped?: boolean;
}

export interface PortalTransitionState {
  dungeonId: DungeonId;
  floor: number;
  progress: number;
  stageLabel: string;
  bannerArt?: string;
  titleOverride?: string;
  subtitleOverride?: string;
}

// Consumable & Material Items in Inventory
export type ItemType = 'sword' | 'axe' | 'pickaxe' | 'fishing_rod' | 'artifact' | 'armor' | 'potion' | 'material' | 'pet';

export interface InventorySlot {
  id: string;
  itemId: string;
  name: string;
  type: ItemType;
  icon: string;
  count: number;
  maxStack: number;
  description: string;
  swordData?: SwordItem;
  artifactData?: ArtifactItem;
  armorData?: ArmorItem;
  healHp?: number;
  restoreMp?: number;
  restoreEnergy?: number;
  shieldGain?: number;
  atkBuffSec?: number;
  speedBuffSec?: number;
  cleanse?: boolean;
  rarity?: 'comun' | 'raro' | 'epico' | 'legendario' | 'supremo';
  flaskShape?: string;
  liquidColor?: string;
  petId?: 'wolf' | 'fairy';
}

// Quest & Achievement System
export type QuestCategory = 'daily' | 'weekly' | 'challenge' | 'monthly' | 'elemental';

export type QuestEventType =
  | 'tree_felled'
  | 'ore_mined'
  | 'fish_caught'
  | 'enemy_killed'
  | 'boss_killed'
  | 'chest_opened'
  | 'floor_cleared'
  | 'item_crafted'
  | 'magic_cast'
  | 'whirlwind_used'
  | 'ice_shield_used'
  | 'potion_used'
  | 'npc_talked'
  | 'imagination_visited'
  | 'imagination_killed'
  | 'gold_earned'
  | 'level_reached'
  | 'element_lava'
  | 'element_fire'
  | 'element_ice'
  | 'element_infernal'
  | 'boss_lava'
  | 'boss_fire'
  | 'boss_ice'
  | 'boss_infernal'
  | 'floor_lava'
  | 'floor_fire'
  | 'floor_ice'
  | 'floor_infernal';

export interface QuestReward {
  gold: number;
  xp: number;
  wood?: number;
  stone?: number;
  iron?: number;
  gems?: number;
  essence?: number;
  dreamEssence?: number;
  statPoints?: number;
  swordId?: string;
  artifactId?: ArtifactId;
  title?: string;
  achievementId?: string;
}

export interface QuestDefinition {
  id: string;
  category: QuestCategory;
  element?: ElementType;
  order?: number; // 1..20 for elemental chains
  title: string;
  description: string;
  eventType: QuestEventType;
  target: number;
  reward: QuestReward;
  recommendedLevel?: number;
}

export interface QuestProgress {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface QuestsState {
  progressMap: Record<string, QuestProgress>;
  dailyResetKey: string;
  weeklyResetKey: string;
  monthlyResetKey: string;
  claimedMilestones: Record<string, boolean>; // e.g. 'lava_5', 'lava_10', 'lava_15', 'lava_20'
  achievements: string[];
}

export interface DifficultyProfile {
  id: DifficultyMode;
  name: string;
  badge: string;
  description: string;
  hpMult: number;
  dmgMult: number;
  speedMult: number;
  rewardMult: number;
  bonusGemsOnBoss: number;
  color: string;
}

export interface IntellectualRiddle {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  rewardShards: number;
  rewardGold: number;
  rewardXp: number;
}

export interface NpcEntity {
  id: string;
  name: string;
  title: string;
  kind: 'old_wizard' | 'fallen_hero' | 'scholar' | 'philosopher' | 'astronomer';
  isIntellectual?: boolean;
  riddle?: IntellectualRiddle;
  realm: DungeonId;
  x: number;
  y: number;
  color: string;
  accentColor: string;
  icon: string;
  greeting: string;
  lore: string[];
  advice: string;
  blessingLabel: string;
  blessingReward: {
    gold?: number;
    xp?: number;
    essence?: number;
    dreamEssence?: number;
    astralShards?: number;
    healFull?: boolean;
  };
}

export type GachaRarity = 3 | 4 | 5;

export interface GachaCompanion {
  id: string;
  name: string;
  title: string;
  rarity: GachaRarity;
  element: ElementType | 'astral';
  icon: string;
  color: string;
  description: string;
  atkPct: number;
  critPct: number;
  hpRegen: number;
  mpRegen: number;
  goldMult: number;
  xpMult: number;
  speedBonus: number;
}

export interface GachaPullResult {
  id: string;
  rarity: GachaRarity;
  kind: 'companion' | 'weapon' | 'resources';
  name: string;
  icon: string;
  color: string;
  description: string;
  companionId?: string;
  isDuplicate?: boolean;
  newStarLevel?: number;
  swordId?: string;
}

export type WorldEventKind = 'rescue' | 'meteor' | 'caravan' | 'duel';

export interface WorldEventState {
  id: string;
  kind: WorldEventKind;
  title: string;
  description: string;
  x: number;
  y: number;
  kmX: number;
  kmY: number;
  icon: string;
  color: string;
  expiresAt: number;
  completed: boolean;
  enemiesRemaining: number;
  rewardShards: number;
  rewardGold: number;
  rewardXp: number;
  captiveName?: string;
  rescued?: boolean;
}

export interface NearbyInteractable {
  id: string;
  kind:
    | 'npc'
    | 'house_door'
    | 'house_exit'
    | 'castle_gate'
    | 'base_gate'
    | 'regional_exit'
    | 'furnace'
    | 'carpentry_bench'
    | 'recycler'
    | 'repair_bench'
    | 'storage_chest'
    | 'large_chest'
    | 'royal_chest'
    | 'storage_shelf'
    | 'workbench'
    | 'merchant_stall'
    | 'altar'
    | 'gacha_altar'
    | 'shop_stall'
    | 'rescue'
    | 'meteor'
    | 'world_chest'
    | 'campfire'
    | 'bed';
  label: string;
  sublabel?: string;
  icon: string;
  color: string;
  x?: number;
  y?: number;
  npc?: NpcEntity;
  prop?: {
    id: string;
    x: number;
    y: number;
    kind: string;
    rotation: number;
    scale: number;
    collisionRadius: number;
    halfW?: number;
    halfD?: number;
    houseStyle?: 'oak' | 'brick' | 'sakura' | 'stone' | 'bamboo';
    color?: string;
    label?: string;
  };
}

// Character Customization & Stats
export interface CharacterAppearance {
  skinColor: string;
  hairColor: string;
  hairStyle: 'lumber' | 'wild' | 'short' | 'warrior';
  shirtColor: string;
  pantsColor: string;
  skinId: string; // 'classic', 'viking', 'elf', 'dwarf_miner', 'shadow_ninja', 'necromancer'
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  level: number;
  xp: number;
  nextXp: number;
  statPoints: number;
  fuerza: number; // +Damage
  vida: number; // +HP
  agilidad: number; // +Speed & +Crit

  // Resources
  wood: number;
  stone: number;
  iron: number;
  goldOre: number;
  gold: number;
  gems: {
    ruby: number;
    sapphire: number;
    emerald: number;
  };
  magicEssence: number;
  dreamEssence: number; // From Imagination Realm!
  fish: number;
  diamonds: number;
  stars: number;
  bossDrops: BossDropsMap;
  weaponUpgrades: Record<string, number>;
  armorUpgrades: Record<string, number>;
  prologue: PrologueState;

  // Equipment, Class & Difficulty
  difficulty: DifficultyMode;
  playerClass: PlayerClass;
  unlockedClasses: PlayerClass[];
  unlockedSkins: string[];
  unlockedWeapons: string[];
  unlockedArmors: string[];
  unlockedAchievements: string[];
  axeTierIndex: number;
  pickaxeTierIndex: number;
  fishingRodTierIndex: number;
  hasFishingRod: boolean;
  equippedSwordId: string;
  equippedArmorId: string | null;
  equippedArtifactId: ArtifactId | null;
  activePet: 'wolf' | 'fairy' | null;
  activeElementFocus: ElementType;

  // Active Spells & Abilities
  whirlwindCooldown: number;
  whirlwindMaxCooldown: number;
  magicCooldown: number;
  magicMaxCooldown: number;
  iceShieldCooldown: number;
  iceShieldMaxCooldown: number;
  iceShieldTimer: number;
  dashCooldown?: number;
  dashMaxCooldown?: number;
  dashTimer?: number;
  ultimateCooldown?: number;
  ultimateMaxCooldown?: number;

  // Buffs & Debuffs
  speedBuffTimer: number;
  attackBuffTimer: number;
  shield: number;
  maxShield: number;
  poisonTimer: number;
  curseTimer: number;

  // Stats Counters
  treesFelled: number;
  treesFelledSinceLastBoss: number;
  rocksMined: number;
  fishCaught: number;
  enemiesDefeated: number;
  bossesDefeated: number;
  totalGoldEarned: number;
  chestsOpened: number;
  floorsCleared: number;
  itemsCrafted: number;
  infernalChunksExplored: number;
  infernalLandmarksFound: number;
  infernalDragonsSlain: number;
  discoveredChunkKeys: string[];
  discoveredLandmarks: string[];
  npcsTalked: string[];
  imaginationVisited: boolean;
  deathCount: number;
  // Gacha RPG, World Events & Intellectual NPCs
  astralShards: number;
  gachaPity: number;
  gachaPulls: number;
  unlockedCompanions: string[];
  equippedCompanionId: string | null;
  companionStars: Record<string, number>;
  rescuesCompleted: number;
  eventsCompleted: number;
  riddlesSolved: string[];
  visitedHouseIds: string[];
  dungeonsCleared: Record<DungeonId, boolean>;
  appearance: CharacterAppearance;

  // Survival Base, Smelting Chain, Backpack & Energy (LDoE Update)
  coal?: number;
  ironOre?: number;
  backpackLevel?: number; // 0..3 -> 20/26/32/40 slots
  energy?: number; // max 500
  maxEnergy?: number;
  energyUpdatedAt?: number;
  baseStructures?: BaseStructure[];
  furnaceQueue?: FurnaceJob[];
  storageChest?: (InventorySlot | null)[];
  chestInventories?: Record<string, (InventorySlot | null)[]>;
  raidedBases?: Record<string, number>;
  activeRegionalZoneId?: RegionalZoneId;
  raidNoise?: number;
  worldZonesResetAt?: number;

  // Durability & Progressive Skill Tree
  weaponDurability?: Record<string, number>;
  armorDurability?: Record<string, number>;
  toolDurability?: { axe: number; pickaxe: number; fishing_rod: number };
  unlockedSkills?: Record<string, number>;

  // 5-Piece Visible Armor System (Helmet, Chest, Gloves, Legs, Boots)
  equippedArmorSet?: Partial<Record<'helmet' | 'chest' | 'gloves' | 'legs' | 'boots', string>>;
  unlockedArmorPieces?: string[];
  armorPieceDurability?: Record<string, number>;

  // Workstation Processed Materials, Dyes & Secret Test Code Flag
  planks?: number;
  scrap?: number;
  leather?: number;
  fiber?: number;
  dyeRed?: number;
  dyeGreen?: number;
  dyeBlue?: number;
  dyeGold?: number;
  dyePurple?: number;
  supremeCodeUnlocked?: boolean;

  // Phase 1 Survival Needs & Cooking Rations
  hunger?: number; // 0..100
  thirst?: number; // 0..100
  temperature?: number; // -12..52 °C (comfortable ~16..30)
  wellFedTimer?: number;
  rawMeat?: number;
  wildBerries?: number;
  roastedFish?: number;
  roastedMeat?: number;
  imperialStew?: number;
  waterCanteen?: number;
  berryTea?: number;

  // Phase 3 & 4 Bestiary, Runes, Guild Bounties & Achievements
  bestiaryKills?: Record<string, number>;
  bestiaryClaimed?: Record<string, number>;
  equippedRuneId?: 'fire' | 'ice' | 'storm' | 'void' | null;
  runeRanks?: Record<string, number>;
  guildDayKey?: string;
  guildProgress?: Record<string, number>;
  guildClaimed?: Record<string, boolean>;
  achievementsClaimed?: Record<string, boolean>;
  dishesCooked?: number;
}

export interface OreVeinEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  type: 'rock' | 'coal' | 'iron' | 'gold' | 'diamond' | 'ruby' | 'sapphire' | 'emerald' | 'dream_crystal';
  hp: number;
  maxHp: number;
  color: string;
  sparkleTimer: number;
}

export interface WaterPondEntity {
  id: number;
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  fishCount: number;
  rippleTimer: number;
}

export interface ChestEntity {
  id: number;
  x: number;
  y: number;
  dungeonId: DungeonId;
  isOpen: boolean;
  openAnimTimer: number;
  lootTable: {
    gold: number;
    wood: number;
    stone?: number;
    coal?: number;
    ironOre?: number;
    iron?: number;
    goldOre?: number;
    diamonds?: number;
    stars?: number;
    magicEssence?: number;
    gems?: number;
    dreamEssence?: number;
    swordId?: string;
    artifactId?: ArtifactId;
  };
}

export interface EnemyConfig {
  type: string;
  name: string;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  color: string;
  size: number;
  xpValue: number;
  goldDrop: number;
  woodDrop: number;
  stoneDrop?: number;
  ironDrop?: number;
  gemDrop?: 'ruby' | 'sapphire' | 'emerald';
  essenceDrop?: number;
  dreamEssenceDrop?: number;
  isBoss?: boolean;
  isMiniBoss?: boolean;
  isPassiveAnimal?: boolean;
  bossTitle?: string;
  elementTag?: ElementType | 'imagination';
  level?: number;
  behavior: 'chase' | 'kite' | 'dash' | 'boss' | 'spider' | 'witch' | 'treant' | 'wander';
  attackRange: number;
  attackCooldown: number;
}

export interface TreeEntity {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  woodYield: number;
  type: 'pine' | 'oak' | 'ancient' | 'autumn' | 'mystic';
  respawnTimer: number;
  maxRespawnTimer: number;
  shakeTime: number;
}

export interface RockEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
}

export type PowerUpType = 
  | 'wood_drop'
  | 'stone_drop'
  | 'iron_drop'
  | 'gold_ore_drop'
  | 'gem_ruby'
  | 'gem_sapphire'
  | 'gem_emerald'
  | 'magic_essence'
  | 'dream_essence'
  | 'diamond_drop'
  | 'star_drop'
  | 'boss_drop'
  | 'fish_drop'
  | 'gold_coin'
  | 'health_potion'
  | 'mana_potion'
  | 'wind_boots'
  | 'bark_shield'
  | 'attack_speed';

export interface PickupItem {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: PowerUpType;
  value: number;
  duration: number;
  floatOffset: number;
  bossDropKey?: BossDropKey;
}

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  color: string;
  fromPlayer: boolean;
  life: number;
  isIce?: boolean;
  isFire?: boolean;
  isMagicBall?: boolean;
  isArrow?: boolean;
  isWeb?: boolean;
  isMeteor?: boolean;
  splashRadius?: number;
  elementTag?: ElementType | 'imagination';
  isChill?: boolean;
}

export interface DungeonPortal {
  id: DungeonId;
  name: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  color: string;
  theme: string;
  difficulty: string;
  icon: string;
  bossName: string;
  recommendedLevel?: number;
}

export interface HazardZone {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'lava' | 'fire_vent' | 'slippery_ice' | 'spike_trap' | 'darkness';
  active: boolean;
}

export interface SystemMail {
  id: string;
  sender: string;
  title: string;
  date: string;
  body: string;
  claimed: boolean;
  reward: {
    gold?: number;
    wood?: number;
    stone?: number;
    iron?: number;
    swordId?: string;
    artifactId?: ArtifactId;
    potions?: number;
  };
}

export interface BossStatusInfo {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: number;
  floor?: number;
  level?: number;
  difficulty?: DifficultyMode;
}

export interface SaveData {
  stats: PlayerStats;
  inventory: (InventorySlot | null)[];
  openedChestIds: number[];
  clearedDungeons: Record<DungeonId, boolean>;
  redeemedCodes: string[];
  lastDailyClaimTime: number;
  dailyStreak: number;
  mails: SystemMail[];
  quests?: QuestsState;
  savedAt: number;
}

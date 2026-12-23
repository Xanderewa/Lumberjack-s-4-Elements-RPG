import { 
  GameMode, 
  DungeonId, 
  PlayerStats, 
  PickupItem, 
  FloatingText, 
  Projectile, 
  PowerUpType,
  InventorySlot,
  SaveData,
  BossStatusInfo,
  DifficultyMode,
  EnemyConfig,
  NpcEntity,
  QuestEventType,
  QuestReward,
  QuestsState,
  WorldEventState,
  NearbyInteractable,
  BaseStructureKind,
} from './types';
import { checkWorldZoneReset, computeEnergyRegen, MAX_ENERGY, RegionalZone, WORLD_ZONE_RESET_MS } from './regionalMap';
import {
  BASE_STRUCTURE_DEFS,
  BASE_WORLD_WIDTH,
  isDoorOpenForPosition,
  normalizeBaseStructuresToPlot,
  resolveBaseStructureCollisions,
} from './survivalBase';
import { generateRegionalWorld, RegionalEnemySpawn } from './regionalWorld';
import {
  OPEN_CHEST_DURATION_SEC,
  rollMonsterMaterialDrops,
  rollWorldChestLoot,
  inferChestTier,
} from './lootSystem';
import {
  COOKING_RECIPES,
  CookingRecipe,
  FoodDishId,
  canCookRecipe,
  computeBedRest,
  consumeFoodDish as consumeFoodDishPure,
  tickSurvivalNeeds,
} from './survivalNeeds';
import {
  BossTelegraph,
  ComboState,
  ElementalStatus,
  advanceComboStep,
  decideCompanionAction,
  isPointInsideTelegraph,
  resolveElementalReaction,
  stepBossTelegraphs,
} from './combatSystem';
import {
  WeatherState,
  createWeatherState,
  stepWeather,
} from './weatherSystem';
import {
  claimBestiaryTierReward,
  matchBestiaryEntryId,
} from './bestiarySystem';
import {
  RuneId,
  getActiveRuneBonuses,
  upgradeRuneInStats,
} from './runeSystem';
import {
  claimAchievementReward,
  claimBountyReward,
  ensureGuildDailyReset,
} from './guildSystem';
import { Player, Enemy, Tree, Chest, OreVein } from './entities';
import { WorldManager, WORLD_SIZE, TILE_SIZE, DungeonRoom } from './world';
import { ParticlePool } from './particles';
import { sound } from './sound';
import { Scene3D } from './three/scene3d';
import { 
  calculatePlayerDamage, 
  calculateMagicDamage,
  calculateHazardDamage, 
  applyLevelUp, 
  canLevelUp, 
  getDistance, 
  clamp, 
  getTreeDrops,
  getOreDrops,
  calculateMiningPower,
  calculateDeathPenalty,
  getDifficultyRewardMult,
  applyDifficultyToEnemy,
  FISHING_ROD_TIERS,
  SWORDS_DATABASE,
  ARTIFACTS_DATABASE,
  getAscensionTier,
  getLevelMilestoneBonus,
} from './rules';
import {
  ALL_QUESTS,
  DIFFICULTY_PROFILES,
  createInitialQuestsState,
  ensureQuestResets,
  recordQuestEvent,
} from './quests';
import { saveGame, loadGame, createInitialStats, createInitialInventory } from './storage';
import { GameSettings, createDefaultSettings } from './settings';
import { INFERNAL_CHUNK_SIZE, InfernalBiome, worldToChunkCoords } from './infernalChunks';
import { COSMIC_VOID_REQUIRED_LEVEL, SHY_CHUNK_SIZE, ShyProp, getCosmicVoidStatus, worldToShyChunk } from './shyWuZar';
import {
  BossDropKey,
  PortalTransitionState,
} from './types';
import { getCompanionBonuses } from './gacha';
import { spawnRandomWorldEvent } from './events';
import {
  BOSS_DROP_META,
  PROLOGUE_COMPLETION_REWARD,
  PortalAccessResult,
  PrologueEvent,
  checkPortalAccess,
  getActiveTutorialStep,
  updatePrologueProgress,
} from './prologue';
import {
  drainArmorDurabilityInStats,
  drainToolDurabilityInStats,
  drainWeaponDurabilityInStats,
  getSkillCooldownMult,
  getSkillDef,
  getSkillPowerMult,
  isSkillUnlockedInStats,
} from './progression';
import { getBackpackCapacity } from './smelting';
import {
  ResourceBundle,
  consumeResourceFromInventory,
  ensureSlotLength,
  grantResourceBundle,
  syncStatsResourcesFromInventory,
} from './resourceInventory';

export interface GameEngineCallbacks {
  onStatsUpdate: (stats: PlayerStats, dungeonId: DungeonId, dayTime: number) => void;
  onGameStateChange: (state: GameMode) => void;
  onOpenInventory: () => void;
  onOpenCrafting: () => void;
  onOpenShop: () => void;
  onOpenCharacter: () => void;
  onOpenMailbox: () => void;
  onChestLoot: (loot: { gold: number; wood: number; swordName?: string; artifactName?: string }) => void;
  onInventoryUpdate: (inventory: (InventorySlot | null)[]) => void;
  onBossStatusUpdate: (boss: BossStatusInfo | null) => void;
  onPlayerFallen: (info: { lostGold: number; lostXp: number; respawnHp: number }) => void;
  onCameraPresetChange?: (preset: 'iso' | 'close') => void;
  onQuestsUpdate?: (quests: QuestsState) => void;
  onOpenQuests?: () => void;
  onNpcInteract?: (npc: NpcEntity) => void;
  onNearbyNpcChange?: (npc: NpcEntity | null) => void;
  onFloorChange?: (dungeonId: DungeonId, floor: number) => void;
  onQuestCompleteToast?: (title: string) => void;
  onDifficultyChange?: (mode: DifficultyMode) => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onOpenMap?: () => void;
  onOpenExchange?: () => void;
  onOpenGacha?: () => void;
  onSecretMissionToast?: (msg: string) => void;
  onInfernalStatusChange?: (info: { biome: InfernalBiome; loadedChunks: number; cx: number; cy: number } | null) => void;
  onFpsUpdate?: (fps: number) => void;
  onNearbyInteractableChange?: (item: NearbyInteractable | null) => void;
  onWorldEventChange?: (evt: WorldEventState | null) => void;
  onPortalLocked?: (info: PortalAccessResult) => void;
  onPortalTransition?: (state: PortalTransitionState | null) => void;
  onPrologueUpdate?: (prologue: PlayerStats['prologue'], justCompleted?: boolean) => void;
  onOpenFurnace?: () => void;
  onOpenStorage?: (chestId?: string, chestKind?: BaseStructureKind) => void;
  onOpenRecipes?: () => void;
  onOpenCarpentry?: () => void;
  onOpenRecycler?: () => void;
  onOpenRepair?: () => void;
  onChestOpenProgress?: (state: { chestId: number; progress: number; remainingSec: number } | null) => void;
  onOpenLootChest?: (payload: { chestKey: string; title: string; slots: (InventorySlot | null)[]; gold: number }) => void;
  onOpenCooking?: (mode: 'campfire' | 'bed') => void;
  onComboUpdate?: (label: string | null) => void;
  onWeatherChange?: (info: { kind: string; icon: string; label: string; color: string }) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private scene3d: Scene3D;
  private callbacks: GameEngineCallbacks;

  public state: GameMode = 'title';
  public world: WorldManager;
  public player: Player;
  public inventory: (InventorySlot | null)[] = [];
  public openedChestIds: number[] = [];
  public quests: QuestsState;
  public enemies: Enemy[] = [];
  public pickups: PickupItem[] = [];
  public projectiles: Projectile[] = [];
  public floatingTexts: FloatingText[] = [];
  public particles: ParticlePool;
  private lastNearbyNpcId: string | null = null;
  private portalCooldown: number = 0;
  private isPortalTransitioning: boolean = false;
  private portalWarnCooldown: number = 0;
  private discoveredLandmarkIds = new Set<string>();
  private openBaseDoorIds = new Set<string>();

  // Active Boss Info
  public activeBoss: Enemy | null = null;

  // Camera
  public cameraX: number = 0;
  public cameraY: number = 0;
  private cameraTrauma: number = 0;

  // Sim timing & Hitstop
  private lastTime: number = 0;
  private lastRenderTime: number = 0;
  private fpsAccumTime: number = 0;
  private fpsFrames: number = 0;
  private hitstopTimer: number = 0;
  private isRunning: boolean = false;
  private lastDt: number = 0.016;
  public settings: GameSettings = createDefaultSettings();
  private lastInfernalChunkKey: string = '';
  private lastShyChunkKey: string = '';
  public castleSecretFound: boolean = false;
  public activeWorldEvent: WorldEventState | null = null;
  private eventEnemyIds = new Set<number>();
  private eventSpawnTimer: number = 10;
  private lastInteractKey: string = '';
  private houseHealTimer: number = 0;

  // Input state
  public heldKeys = new Set<string>();
  public joystickX: number = 0;
  public joystickY: number = 0;

  // Timers
  private overworldSpawnTimer: number = 0;
  private uiUpdateTimer: number = 0;
  private autoSaveTimer: number = 0;
  private footstepTimer: number = 0;
  private survivalTickTimer: number = 0;
  private notifiedSmeltIds = new Set<string>();
  private lastMusicTheme: string = '';
  private lastTrackUrl: string = '';
  private lastBackpackFullToastMs: number = 0;
  private openingChest: Chest | null = null;
  private openingChestTimer: number = 0;
  private worldChestLootMap = new Map<string, (InventorySlot | null)[]>();
  private comboState: ComboState = { step: 0, lastHitAtMs: 0 };
  private comboClearTimer: number = 0;
  public bossTelegraphs: BossTelegraph[] = [];
  private nextTelegraphId: number = 1;
  private bossTelegraphTimer: number = 3.2;
  private petAttackCooldown: number = 0;
  private survivalSpeedMult: number = 1.0;
  private survivalAttackMult: number = 1.0;
  public weatherState: WeatherState = createWeatherState('clear', 55);
  private lastWeatherKind: string = 'clear';
  public isModalOpen: boolean = false;
  public isBuildMode: boolean = false;
  public onBuildHover?: (worldPx: { x: number; y: number }) => void;
  public onBuildTap?: (worldPx: { x: number; y: number }) => void;

  private boundKeyDown?: (e: KeyboardEvent) => void;
  private boundKeyUp?: (e: KeyboardEvent) => void;
  private boundPointerDown?: (e: PointerEvent) => void;
  private boundPointerMove?: (e: PointerEvent) => void;
  private boundContextMenu?: (e: MouseEvent) => void;
  private boundBlur?: () => void;
  private boundVisibility?: () => void;

  constructor(container: HTMLElement, callbacks: GameEngineCallbacks, initialSave?: SaveData) {
    this.container = container;
    this.callbacks = callbacks;

    const save = initialSave || loadGame();
    this.openedChestIds = save.openedChestIds || [];
    const cap = getBackpackCapacity(save.stats.backpackLevel ?? 0);
    this.inventory = ensureSlotLength(save.inventory || createInitialInventory(save.stats), cap);
    this.quests = ensureQuestResets(save.quests || createInitialQuestsState());

    this.world = new WorldManager(this.openedChestIds);
    // Spawn slightly south of the central campfire facing the forge vista
    const normalizedStats = ensureGuildDailyReset(save.stats);
    this.player = new Player(12.5 * TILE_SIZE, 13.7 * TILE_SIZE, normalizedStats);
    this.player.facingAngle = -Math.PI / 2;
    this.particles = new ParticlePool(650);
    this.scene3d = new Scene3D(container);
    this.callbacks.onWeatherChange?.({
      kind: this.weatherState.kind,
      icon: this.weatherState.icon,
      label: this.weatherState.label,
      color: this.weatherState.color,
    });

    this.setupInputs();
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  private grantResources(
    bundle: ResourceBundle,
    overflowToChest = false
  ): { addedTotal: number; overflowTotal: number; sentToChestTotal: number } {
    const cap = getBackpackCapacity(this.player.stats.backpackLevel ?? 0);
    const res = grantResourceBundle(this.player.stats, this.inventory, bundle, cap, overflowToChest);
    this.player.stats = res.stats;
    this.inventory = res.inventory;
    this.callbacks.onInventoryUpdate([...this.inventory]);
    if (res.overflowTotal > 0 && !overflowToChest) {
      const now = performance.now();
      if (now - this.lastBackpackFullToastMs > 3000) {
        this.lastBackpackFullToastMs = now;
        this.addFloatingText('¡Mochila llena! Guarda en Cofre de Base', this.player.x, this.player.y - 44, '#f87171', true);
        this.callbacks.onSecretMissionToast?.('⚠️ Mochila llena: algunos recursos no cupieron. Vacía ranuras en el Cofre de Base.');
      }
    }
    return {
      addedTotal: res.addedTotal,
      overflowTotal: res.overflowTotal,
      sentToChestTotal: res.sentToChestTotal,
    };
  }

  public setDifficulty(mode: DifficultyMode) {
    this.player.stats.difficulty = mode;
    const profile = DIFFICULTY_PROFILES[mode];
    this.addFloatingText(`Dificultad: ${profile.name}`, this.player.x, this.player.y - 34, profile.color);
    this.callbacks.onDifficultyChange?.(mode);
    this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public emitQuestEvent(eventType: QuestEventType, amount = 1, isAbsolute = false) {
    const res = recordQuestEvent(this.quests, eventType, amount, isAbsolute);
    this.quests = res.nextState;
    if (res.newlyCompleted.length > 0) {
      sound.playLevelUp();
      for (const def of res.newlyCompleted) {
        this.callbacks.onQuestCompleteToast?.(def.title);
        this.addFloatingText(`¡Misión lista: ${def.title}!`, this.player.x, this.player.y - 44, '#facc15');
      }
    }
    this.callbacks.onQuestsUpdate?.(this.quests);
  }

  public applyQuestReward(reward: QuestReward) {
    if (reward.gold) {
      this.player.stats.gold += reward.gold;
      this.player.stats.totalGoldEarned = (this.player.stats.totalGoldEarned || 0) + reward.gold;
      this.emitQuestEvent('gold_earned', reward.gold);
    }
    const resBundle: ResourceBundle = {
      wood: reward.wood || 0,
      stone: reward.stone || 0,
      iron: reward.iron || 0,
      magicEssence: reward.essence || 0,
      dreamEssence: reward.dreamEssence || 0,
    };
    if (reward.gems) {
      resBundle.ruby = reward.gems;
      resBundle.sapphire = Math.max(1, Math.floor(reward.gems / 2));
      resBundle.emerald = Math.max(1, Math.floor(reward.gems / 2));
    }
    this.grantResources(resBundle, true);
    if (reward.statPoints) this.player.stats.statPoints += reward.statPoints;
    if (reward.achievementId && !this.player.stats.unlockedAchievements.includes(reward.achievementId)) {
      this.player.stats.unlockedAchievements.push(reward.achievementId);
    }
    if (reward.swordId) {
      const sw = SWORDS_DATABASE.find((s) => s.id === reward.swordId);
      if (sw) {
        if (!this.player.stats.unlockedWeapons.includes(sw.id)) {
          this.player.stats.unlockedWeapons.push(sw.id);
        }
        this.player.stats.equippedSwordId = sw.id;
        this.addItemToInventory({
          id: `quest_sw_${sw.id}_${Date.now()}`,
          itemId: sw.id,
          name: sw.name,
          type: 'sword',
          icon: sw.isLegendary ? '🌟' : '🗡️',
          count: 1,
          maxStack: 1,
          description: sw.description,
          swordData: sw,
        });
        this.addFloatingText(`¡${sw.name} Desbloqueada!`, this.player.x, this.player.y - 52, sw.bladeColor, true);
      }
    }
    if (reward.artifactId) {
      const art = ARTIFACTS_DATABASE[reward.artifactId];
      if (art) {
        this.addItemToInventory({
          id: `quest_art_${art.id}_${Date.now()}`,
          itemId: art.id,
          name: art.name,
          type: 'artifact',
          icon: art.icon,
          count: 1,
          maxStack: 1,
          description: art.description,
          artifactData: art,
        });
      }
    }
    if (reward.xp) this.addXp(reward.xp);
    this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public getNearbyNpc(): NpcEntity | null {
    for (const npc of this.world.npcs) {
      if (getDistance(this.player.x, this.player.y, npc.x, npc.y) <= 78) {
        return npc;
      }
    }
    return null;
  }

  public talkToNearestNpc() {
    const npc = this.getNearbyNpc();
    if (!npc) return;
    if (!this.player.stats.npcsTalked.includes(npc.id)) {
      this.player.stats.npcsTalked.push(npc.id);
      this.emitQuestEvent('npc_talked', 1);
    }
    if (npc.id === 'npc_aurelio') {
      this.emitPrologueEvent({ type: 'guide' });
    }
    this.callbacks.onNpcInteract?.(npc);
    this.saveCurrentGame();
  }

  public emitPrologueEvent(event: PrologueEvent) {
    if (!this.player.stats.prologue) return;
    const { next, justCompleted, advanced } = updatePrologueProgress(this.player.stats.prologue, event);
    this.player.stats.prologue = next;
    if (justCompleted) {
      const r = PROLOGUE_COMPLETION_REWARD;
      this.player.stats.gold += r.gold;
      this.player.stats.totalGoldEarned = (this.player.stats.totalGoldEarned || 0) + r.gold;
      this.grantResources({
        wood: r.wood,
        stone: r.stone,
        diamonds: r.diamonds,
        stars: r.stars,
      }, true);
      this.addXp(r.xp);
      sound.playVictory();
      this.addFloatingText('¡Prólogo de Zar Du Completado!', this.player.x, this.player.y - 52, '#facc15', true);
      this.callbacks.onSecretMissionToast?.(
        `¡Prólogo completado! +${r.gold} Oro, +${r.diamonds} Diamantes, +${r.stars} Estrellas, +${r.xp} XP`
      );
      this.saveCurrentGame();
    } else if (advanced) {
      sound.playTutorialStep();
      this.saveCurrentGame();
    }
    this.callbacks.onPrologueUpdate?.({ ...next }, justCompleted);
  }

  public markPrologueStorySeen() {
    if (!this.player.stats.prologue) return;
    this.player.stats.prologue = { ...this.player.stats.prologue, storySeen: true };
    this.callbacks.onPrologueUpdate?.({ ...this.player.stats.prologue }, false);
    this.saveCurrentGame();
  }

  private enforcePortalAccess(dungeonId: DungeonId, portalX: number, portalY: number): boolean {
    const access = checkPortalAccess(dungeonId, this.player.stats.level);
    if (access.allowed) return true;
    const dx = this.player.x - portalX;
    const dy = this.player.y - portalY;
    const dist = Math.hypot(dx, dy) || 1;
    this.player.x = portalX + (dx / dist) * 54;
    this.player.y = portalY + (dy / dist) * 54;
    this.portalCooldown = 0.65;
    if (this.portalWarnCooldown <= 0) {
      this.portalWarnCooldown = 2.0;
      sound.playEnemyHit();
      this.addFloatingText(`🔒 Nivel ${access.minLevel} requerido`, this.player.x, this.player.y - 36, '#f87171', true);
      this.callbacks.onPortalLocked?.(access);
      this.callbacks.onSecretMissionToast?.(access.reason);
    }
    return false;
  }

  private transitionTimerIds: number[] = [];

  private clearTransitionTimers() {
    for (const id of this.transitionTimerIds) {
      window.clearTimeout(id);
    }
    this.transitionTimerIds = [];
  }

  private transitionToRealm(
    dungeonId: DungeonId,
    floor: number,
    buildFn: () => void,
    overlay?: { bannerArt?: string; titleOverride?: string; subtitleOverride?: string }
  ) {
    this.clearTransitionTimers();
    if (this.isPortalTransitioning) {
      this.isPortalTransitioning = false;
    }
    this.isPortalTransitioning = true;
    this.portalCooldown = 1.4;
    if (dungeonId !== 'survival_base') {
      (this.player as any).buildGhost = null;
    }

    const emit = (progress: number, stageLabel: string) =>
      this.callbacks.onPortalTransition?.({ dungeonId, floor, progress, stageLabel, ...overlay });

    const finishTransition = () => {
      this.clearTransitionTimers();
      this.isPortalTransitioning = false;
      this.callbacks.onPortalTransition?.(null);
      if (!Number.isFinite(this.player.x) || !Number.isFinite(this.player.y)) {
        this.player.x = 720;
        this.player.y = 720;
      }
    };

    // Failsafe watchdog so the loading overlay can never stick permanently
    const watchdogId = window.setTimeout(finishTransition, 4200);
    this.transitionTimerIds.push(watchdogId);

    emit(18, 'Preparando sello dimensional...');
    this.transitionTimerIds.push(
      window.setTimeout(() => {
        try {
          emit(50, 'Cargando texturas y entorno...');
          buildFn();
          this.scene3d.forceResetView();
        } catch (err) {
          console.error('[GameEngine] transition buildFn failed', err);
          finishTransition();
          this.callbacks.onSecretMissionToast?.('No se pudo cargar la zona. Escena restaurada.');
          return;
        }
        this.transitionTimerIds.push(
          window.setTimeout(() => {
            try {
              emit(84, 'Invocando guardianes y recursos...');
              this.scene3d.prepareRealmAssets(this.world, this.player.stats.level);
            } catch (err) {
              console.error('[GameEngine] prepareRealmAssets failed', err);
            }
            this.transitionTimerIds.push(
              window.setTimeout(() => {
                emit(100, '¡Zona lista!');
                this.transitionTimerIds.push(window.setTimeout(finishTransition, 120));
              }, 90)
            );
          }, 110)
        );
      }, 70)
    );
  }

  public getNearbyInteractable(): NearbyInteractable | null {
    // 1. Active Rescue / Meteor World Event ready to claim
    if (
      this.world.currentDungeonId === 'overworld' &&
      this.activeWorldEvent &&
      !this.activeWorldEvent.completed &&
      (this.activeWorldEvent.kind === 'rescue' || this.activeWorldEvent.kind === 'meteor') &&
      getDistance(this.player.x, this.player.y, this.activeWorldEvent.x, this.activeWorldEvent.y) <= 76
    ) {
      const ready = this.activeWorldEvent.enemiesRemaining <= 0;
      return {
        kind: this.activeWorldEvent.kind,
        id: this.activeWorldEvent.id,
        label: ready
          ? this.activeWorldEvent.kind === 'rescue'
            ? `Liberar a ${this.activeWorldEvent.captiveName || 'Prisionero'}`
            : 'Extraer Meteorito Astral'
          : `${this.activeWorldEvent.title} (Faltan ${this.activeWorldEvent.enemiesRemaining} enemigos)`,
        icon: this.activeWorldEvent.icon,
        color: this.activeWorldEvent.color,
      };
    }

    // 2. Named NPC (Old Wizards, Fallen Heroes, Scholars, Astronomers)
    const npc = this.getNearbyNpc();
    if (npc) {
      return {
        kind: 'npc',
        id: npc.id,
        label: `Hablar con ${npc.name}`,
        icon: npc.icon,
        color: npc.accentColor,
        npc,
      };
    }

    // 3. House exit rug when indoors
    if (this.world.currentDungeonId === 'house_interior' && this.world.currentDungeonRoom) {
      const exit = this.world.currentDungeonRoom.exitPortal;
      if (getDistance(this.player.x, this.player.y, exit.x, exit.y) <= 68) {
        return {
          kind: 'house_exit',
          id: 'house_exit',
          label: 'Salir al Exterior',
          icon: '🚪',
          color: '#4ade80',
        };
      }
      return null;
    }

    // 3b. Physical Base Stations in Survival Base or Overworld (Furnace, Storage Chest, Workbench)
    if (this.world.currentDungeonId === 'survival_base') {
      const structs = this.player.stats.baseStructures || [];
      let bestStation: { item: NearbyInteractable; dist: number } | null = null;
      for (const s of structs) {
        if (
          s.kind !== 'furnace' &&
          s.kind !== 'carpentry_bench' &&
          s.kind !== 'recycler' &&
          s.kind !== 'repair_bench' &&
          s.kind !== 'storage_chest' &&
          s.kind !== 'large_chest' &&
          s.kind !== 'royal_chest' &&
          s.kind !== 'storage_shelf' &&
          s.kind !== 'workbench' &&
          s.kind !== 'campfire' &&
          s.kind !== 'bed'
        ) {
          continue;
        }
        const d = getDistance(this.player.x, this.player.y, s.x, s.y);
        if (d <= 78 && (!bestStation || d < bestStation.dist)) {
          const item: NearbyInteractable =
            s.kind === 'campfire'
              ? { kind: 'campfire', id: s.id, label: 'Cocinar en Hoguera', icon: '🍲', color: '#f97316' }
              : s.kind === 'bed'
                ? { kind: 'bed', id: s.id, label: 'Descansar en Cama', icon: '🛏️', color: '#a78bfa' }
                : s.kind === 'furnace'
                  ? { kind: 'furnace', id: s.id, label: 'Abrir Horno de Fundición', icon: '🔥', color: '#fb923c' }
                  : s.kind === 'carpentry_bench'
                    ? { kind: 'carpentry_bench', id: s.id, label: 'Abrir Mesa de Carpintería', icon: '🪚', color: '#d97706' }
                    : s.kind === 'recycler'
                      ? { kind: 'recycler', id: s.id, label: 'Abrir Reciclador', icon: '⚙️', color: '#94a3b8' }
                      : s.kind === 'repair_bench'
                        ? { kind: 'repair_bench', id: s.id, label: 'Abrir Mesa de Compostura', icon: '🛠️', color: '#38bdf8' }
                        : s.kind === 'storage_chest'
                          ? { kind: 'storage_chest', id: s.id, label: 'Abrir Cofre Pequeño (20)', icon: '📦', color: '#fbbf24' }
                          : s.kind === 'large_chest'
                            ? { kind: 'large_chest', id: s.id, label: 'Abrir Cofre Grande (30)', icon: '🧰', color: '#cbd5e1' }
                            : s.kind === 'royal_chest'
                              ? { kind: 'royal_chest', id: s.id, label: 'Abrir Cofre Real (40)', icon: '👑', color: '#f59e0b' }
                              : s.kind === 'storage_shelf'
                                ? { kind: 'storage_shelf', id: s.id, label: 'Abrir Estante Alto (50)', icon: '🗄️', color: '#fbbf24' }
                                : { kind: 'workbench', id: s.id, label: 'Abrir Mesa de Recetas', icon: '🔨', color: '#38bdf8' };
          bestStation = { item, dist: d };
        }
      }
      if (bestStation) return bestStation.item;
    }

    // 3c. Survival Base 30x30 Return Gate to Aldea Zar Du
    if (this.world.currentDungeonId === 'survival_base') {
      const g = this.world.baseExitGate;
      if (getDistance(this.player.x, this.player.y, g.x, g.y) <= 68) {
        return {
          kind: 'base_gate',
          id: 'base_gate',
          label: 'Regresar a Aldea Zar Du',
          icon: '🏡',
          color: '#4ade80',
        };
      }
      return null;
    }

    // 3d. Regional Zone Return Gate & Merchant Caravan Booth
    if (this.world.currentDungeonId === 'regional_zone' && this.world.currentRegionalBlueprint) {
      const bp = this.world.currentRegionalBlueprint;
      if (bp.isMerchantZone && getDistance(this.player.x, this.player.y, 15 * TILE_SIZE, 10.6 * TILE_SIZE) <= 74) {
        return {
          kind: 'merchant_stall',
          id: 'merchant_stall',
          label: 'Negociar con el Mercader',
          icon: '🛒',
          color: '#fbbf24',
        };
      }
      if (getDistance(this.player.x, this.player.y, bp.returnGateX, bp.returnGateY) <= 68) {
        return {
          kind: 'regional_exit',
          id: 'regional_exit',
          label: 'Regresar a Base 30×30',
          icon: '🏡',
          color: '#4ade80',
        };
      }
      const nearRegionalChest = this.findNearbyWorldChest();
      if (nearRegionalChest) return nearRegionalChest;
      return null;
    }

    // 4. Overworld Chunk Structures (Houses, Castle Gates, Gacha Altar, Shrines, Stalls, Villagers)
    if (this.world.currentDungeonId === 'overworld') {
      let best: { item: NearbyInteractable; dist: number } | null = null;
      const consider = (dist: number, item: NearbyInteractable) => {
        if (!best || dist < best.dist) {
          best = { item, dist };
        }
      };

      for (const ch of this.world.loadedShyChunks.values()) {
        for (const prop of ch.props) {
          if (prop.kind === 'house') {
            const doorX = prop.x;
            const doorY = prop.y + (prop.halfD || 48) + 18;
            const dDoor = getDistance(this.player.x, this.player.y, doorX, doorY);
            const dCenter = getDistance(this.player.x, this.player.y, prop.x, prop.y);
            if (dDoor <= 56 || dCenter <= 88) {
              consider(Math.min(dDoor, dCenter * 0.7), {
                kind: 'house_door',
                id: prop.id,
                label: `Entrar: ${prop.label || 'Casa'}`,
                icon: '🚪',
                color: '#fbbf24',
                prop,
              });
            }
          } else if (prop.kind === 'castle_gate') {
            const gateY = prop.y + (prop.halfD || 48) + 20;
            const d = getDistance(this.player.x, this.player.y, prop.x, gateY);
            if (d <= 72) {
              consider(d, {
                kind: 'castle_gate',
                id: prop.id,
                label: `Entrar: ${prop.label || 'Palacio'}`,
                icon: '🏯',
                color: '#f59e0b',
                prop,
              });
            }
          } else if (prop.kind === 'gacha_altar') {
            const d = getDistance(this.player.x, this.player.y, prop.x, prop.y);
            if (d <= 66) {
              consider(d, {
                kind: 'gacha_altar',
                id: prop.id,
                label: prop.label || 'Altar de Invocación Astral',
                icon: '🌟',
                color: '#c084fc',
                prop,
              });
            }
          } else if (prop.kind === 'altar' || prop.kind === 'shrine') {
            const d = getDistance(this.player.x, this.player.y, prop.x, prop.y);
            if (d <= 64) {
              consider(d, {
                kind: 'altar',
                id: prop.id,
                label: prop.label || 'Activar Altar Sagrado',
                icon: '⛩️',
                color: '#38bdf8',
                prop,
              });
            }
          } else if (prop.kind === 'market_stall' || prop.kind === 'potion_stall') {
            const d = getDistance(this.player.x, this.player.y, prop.x, prop.y);
            if (d <= 66) {
              consider(d, {
                kind: 'shop_stall',
                id: prop.id,
                label: prop.label || 'Abrir Mercado / Tienda',
                icon: '🏪',
                color: '#f59e0b',
                prop,
              });
            }
          }
        }
      }
      if (best) return (best as { item: NearbyInteractable; dist: number }).item;
    }

    const nearWorldChest = this.findNearbyWorldChest();
    if (nearWorldChest) return nearWorldChest;

    return null;
  }

  private getChestLootKey(chest: Chest): string {
    return `${this.world.currentDungeonId}_${this.world.currentFloor}_${chest.data.id}`;
  }

  private hasUnclaimedChestLoot(chest: Chest): boolean {
    const key = this.getChestLootKey(chest);
    const slots = this.worldChestLootMap.get(key);
    return Boolean(slots && slots.some((s) => s !== null));
  }

  private findNearbyWorldChest(): NearbyInteractable | null {
    let best: { chest: Chest; dist: number } | null = null;
    for (const c of this.world.chests) {
      if (c.isOpen && !this.hasUnclaimedChestLoot(c)) continue;
      const d = getDistance(this.player.x, this.player.y, c.x, c.y);
      if (d <= 66 && (!best || d < best.dist)) {
        best = { chest: c, dist: d };
      }
    }
    if (!best) return null;
    const isReopen = best.chest.isOpen;
    return {
      kind: 'world_chest',
      id: String(best.chest.data.id),
      label: isReopen ? 'Revisar cofre' : 'Abrir cofre (4s)',
      icon: '🧰',
      color: '#fbbf24',
    };
  }

  public startOpeningChest(chest: Chest) {
    if (chest.isOpen) {
      const key = this.getChestLootKey(chest);
      const cached = this.worldChestLootMap.get(key);
      if (cached && cached.some((s) => s !== null)) {
        const tier = inferChestTier(chest.data.lootTable || {});
        const title = tier === 'vault' || tier === 'boss' ? 'Cofre Imperial' : tier === 'rare' ? 'Cofre Reforzado' : 'Cofre de Botín';
        sound.playChestOpen();
        this.callbacks.onOpenLootChest?.({ chestKey: key, title, slots: [...cached], gold: 0 });
      }
      return;
    }
    if (this.openingChest && this.openingChest.data.id === chest.data.id) return;
    this.openingChest = chest;
    this.openingChestTimer = 0;
    sound.playUiClick();
    this.callbacks.onChestOpenProgress?.({
      chestId: chest.data.id,
      progress: 0,
      remainingSec: OPEN_CHEST_DURATION_SEC,
    });
  }

  public cancelOpeningChest() {
    if (!this.openingChest && this.openingChestTimer === 0) return;
    this.openingChest = null;
    this.openingChestTimer = 0;
    this.callbacks.onChestOpenProgress?.(null);
  }

  public updateWorldChestLootSlots(chestKey: string, slots: (InventorySlot | null)[]) {
    const hasAny = slots.some((s) => s !== null);
    if (hasAny) {
      this.worldChestLootMap.set(chestKey, [...slots]);
    } else {
      this.worldChestLootMap.delete(chestKey);
    }
  }

  public interactWithNearby() {
    if (this.state !== 'playing' || this.isModalOpen) return;
    const item = this.getNearbyInteractable();
    if (!item) {
      // Check if standing near a decorative villager prop in a village
      if (this.world.currentDungeonId === 'overworld') {
        for (const ch of this.world.loadedShyChunks.values()) {
          for (const prop of ch.props) {
            if (prop.kind === 'villager' && prop.villager && getDistance(this.player.x, this.player.y, prop.x, prop.y) <= 58) {
              this.addFloatingText(`${prop.villager.name}: "${prop.villager.dialogue}"`, prop.x, prop.y - 36, '#fde68a');
              sound.playPickup();
              return;
            }
          }
        }
      }
      return;
    }

    if (item.kind === 'npc') {
      this.talkToNearestNpc();
    } else if (item.kind === 'world_chest') {
      const chest = this.world.chests.find((c) => String(c.data.id) === item.id);
      if (chest) this.startOpeningChest(chest);
    } else if (item.kind === 'furnace') {
      sound.playUiClick();
      if (this.callbacks.onOpenFurnace) this.callbacks.onOpenFurnace();
      else this.callbacks.onOpenCrafting();
    } else if (
      item.kind === 'storage_chest' ||
      item.kind === 'large_chest' ||
      item.kind === 'royal_chest' ||
      item.kind === 'storage_shelf'
    ) {
      sound.playChestOpen();
      if (this.callbacks.onOpenStorage) this.callbacks.onOpenStorage(item.id, item.kind);
      else this.callbacks.onOpenCrafting();
    } else if (item.kind === 'workbench') {
      sound.playUiClick();
      if (this.callbacks.onOpenRecipes) this.callbacks.onOpenRecipes();
      else this.callbacks.onOpenCrafting();
    } else if (item.kind === 'carpentry_bench') {
      sound.playUiClick();
      if (this.callbacks.onOpenCarpentry) this.callbacks.onOpenCarpentry();
      else this.callbacks.onOpenCrafting();
    } else if (item.kind === 'recycler') {
      sound.playUiClick();
      if (this.callbacks.onOpenRecycler) this.callbacks.onOpenRecycler();
      else this.callbacks.onOpenCrafting();
    } else if (item.kind === 'repair_bench') {
      sound.playUiClick();
      if (this.callbacks.onOpenRepair) this.callbacks.onOpenRepair();
      else this.callbacks.onOpenCrafting();
    } else if (item.kind === 'campfire') {
      sound.playUiClick();
      this.callbacks.onOpenCooking?.('campfire');
    } else if (item.kind === 'bed') {
      sound.playUiClick();
      this.callbacks.onOpenCooking?.('bed');
    } else if (item.kind === 'base_gate') {
      this.enterDungeonFromMap('overworld', 1);
    } else if (item.kind === 'regional_exit') {
      this.enterSurvivalBase();
    } else if (item.kind === 'merchant_stall') {
      sound.playPickup();
      this.callbacks.onOpenShop();
    } else if (item.kind === 'house_door' && item.prop) {
      this.enterHouseInteriorNow(item.prop as ShyProp);
    } else if (item.kind === 'house_exit') {
      this.exitHouseInteriorNow();
    } else if (item.kind === 'castle_gate' && item.prop) {
      this.enterCastleInteriorNow(item.prop.label || 'Palacio Imperial Shy Wu Zar');
    } else if (item.kind === 'gacha_altar') {
      sound.playPortalEnter();
      this.callbacks.onOpenGacha?.();
    } else if (item.kind === 'altar') {
      sound.playLevelUp();
      this.player.stats.hp = this.player.stats.maxHp;
      this.player.stats.mp = this.player.stats.maxMp;
      this.player.stats.speedBuffTimer = Math.max(this.player.stats.speedBuffTimer, 18);
      this.player.stats.attackBuffTimer = Math.max(this.player.stats.attackBuffTimer, 18);
      this.particles.emitHeal(this.player.x, this.player.y);
      this.addFloatingText('¡Bendición del Altar! HP/MP 100% + Poder', this.player.x, this.player.y - 34, '#38bdf8', true);
      this.saveCurrentGame();
    } else if (item.kind === 'shop_stall') {
      sound.playPickup();
      this.callbacks.onOpenShop();
    } else if (item.kind === 'rescue' || item.kind === 'meteor') {
      if (this.activeWorldEvent && this.activeWorldEvent.enemiesRemaining > 0) {
        this.addFloatingText(
          `Derrota primero a los ${this.activeWorldEvent.enemiesRemaining} enemigos`,
          this.player.x,
          this.player.y - 32,
          '#fb7185'
        );
        return;
      }
      this.completeActiveWorldEvent();
    }
  }

  public triggerRandomEventNow(): WorldEventState | null {
    if (this.world.currentDungeonId !== 'overworld') return null;
    const spawned = spawnRandomWorldEvent(
      this.player.x,
      this.player.y,
      this.player.stats.level,
      this.player.stats.difficulty
    );
    this.activeWorldEvent = spawned.event;
    this.eventEnemyIds.clear();
    for (const sp of spawned.enemies) {
      const id = Math.random();
      this.eventEnemyIds.add(id);
      this.enemies.push(new Enemy(id, sp.x, sp.y, sp.config));
    }
    this.callbacks.onWorldEventChange?.({ ...spawned.event });
    this.callbacks.onSecretMissionToast?.(`${spawned.event.icon} ¡Evento en Shy Wu Zar: ${spawned.event.title}!`);
    this.addFloatingText(`${spawned.event.icon} ${spawned.event.title}`, this.player.x, this.player.y - 44, spawned.event.color, true);
    return spawned.event;
  }

  public completeActiveWorldEvent() {
    if (!this.activeWorldEvent || this.activeWorldEvent.completed) return;
    const evt = this.activeWorldEvent;
    evt.completed = true;
    this.eventEnemyIds.clear();

    this.player.stats.gold += evt.rewardGold;
    this.player.stats.totalGoldEarned = (this.player.stats.totalGoldEarned || 0) + evt.rewardGold;
    this.player.stats.astralShards = (this.player.stats.astralShards || 0) + evt.rewardShards;
    this.player.stats.eventsCompleted = (this.player.stats.eventsCompleted || 0) + 1;
    if (evt.kind === 'rescue') {
      this.player.stats.rescuesCompleted = (this.player.stats.rescuesCompleted || 0) + 1;
    }
    this.addXp(evt.rewardXp);
    sound.playVictory();
    this.particles.emitLevelUp(this.player.x, this.player.y);

    const summary = `${evt.icon} ¡${evt.title} completado! +${evt.rewardShards} Cristales Astrales, +${evt.rewardGold} Oro`;
    this.callbacks.onSecretMissionToast?.(summary);
    this.addFloatingText(`+${evt.rewardShards} 🌟 +${evt.rewardGold} 🪙`, this.player.x, this.player.y - 44, '#facc15', true);

    this.activeWorldEvent = null;
    this.eventSpawnTimer = 40;
    this.callbacks.onWorldEventChange?.(null);
    this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public resize = () => {
    this.scene3d.resize();
    if (this.isRunning) {
      this.render();
    }
  };

  public toggleCameraPreset(): 'iso' | 'close' {
    const next = this.scene3d.toggleCameraPreset();
    this.callbacks.onCameraPresetChange?.(next);
    return next;
  }

  private setupInputs() {
    this.boundKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      this.heldKeys.add(e.code);

      if (e.code === 'KeyE') {
        this.triggerWhirlwind();
      }
      if (e.code === 'KeyF') {
        this.triggerMagic();
      }
      if (e.code === 'KeyG') {
        this.triggerIceShield();
      }
      if (e.code === 'KeyQ' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.triggerDash();
      }
      if (e.code === 'KeyR') {
        this.triggerUltimate();
      }
      if (e.code === 'KeyV') {
        const preset = this.toggleCameraPreset();
        this.addFloatingText(
          preset === 'close' ? 'Cámara: Cerca' : 'Cámara: Isométrica',
          this.player.x,
          this.player.y - 12,
          '#38bdf8'
        );
      }
      if (e.code === 'Digit1') {
        this.setPlayerTool('sword');
      }
      if (e.code === 'Digit2') {
        this.setPlayerTool('axe');
      }
      if (e.code === 'Digit3') {
        this.setPlayerTool('pickaxe');
      }
      if (e.code === 'Digit4') {
        this.setPlayerTool('fishing_rod');
      }
      if (e.code === 'Space') {
        this.triggerAttack();
      }
      if (e.code === 'KeyI' || e.code === 'KeyB') {
        this.callbacks.onOpenInventory();
      }
      if (e.code === 'KeyT' || e.code === 'KeyC') {
        this.callbacks.onOpenCrafting();
      }
      if (e.code === 'KeyU') {
        this.callbacks.onOpenCharacter();
      }
      if (e.code === 'KeyP') {
        this.callbacks.onOpenProfile?.();
      }
      if (e.code === 'KeyJ') {
        this.callbacks.onOpenQuests?.();
      }
      if (e.code === 'KeyN') {
        this.interactWithNearby();
      }
      if (e.code === 'KeyH') {
        this.quickHeal();
      }
      if (e.code === 'KeyK') {
        this.quickRestoreMp();
      }
      if (e.code === 'KeyM') {
        this.callbacks.onOpenMap?.();
      }
      if (e.code === 'Escape') {
        if (this.state === 'playing') {
          this.setGameState('paused');
        } else if (this.state === 'paused') {
          this.setGameState('playing');
        }
      }
    };

    this.boundKeyUp = (e: KeyboardEvent) => {
      this.heldKeys.delete(e.code);
    };

    this.boundPointerDown = (e: PointerEvent) => {
      if (this.state !== 'playing' || this.isModalOpen) return;
      if (this.isBuildMode && this.world.currentDungeonId === 'survival_base') {
        if (e.button === 0) {
          const hit = this.scene3d.screenToWorldPx(e.clientX, e.clientY);
          if (hit && this.onBuildTap) this.onBuildTap(hit);
        }
        return;
      }
      if (e.button === 0) {
        this.triggerAttack();
      } else if (e.button === 2) {
        this.triggerWhirlwind();
      }
    };

    this.boundPointerMove = (e: PointerEvent) => {
      if (!this.isBuildMode || this.state !== 'playing' || this.isModalOpen) return;
      if (this.world.currentDungeonId !== 'survival_base') return;
      const hit = this.scene3d.screenToWorldPx(e.clientX, e.clientY);
      if (hit && this.onBuildHover) this.onBuildHover(hit);
    };

    this.boundContextMenu = (e: MouseEvent) => e.preventDefault();
    this.boundBlur = () => this.heldKeys.clear();
    this.boundVisibility = () => {
      if (document.hidden) this.heldKeys.clear();
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibility);
    this.scene3d.domElement.addEventListener('pointerdown', this.boundPointerDown);
    this.scene3d.domElement.addEventListener('pointermove', this.boundPointerMove);
    this.scene3d.domElement.addEventListener('contextmenu', this.boundContextMenu);
  }

  public setGameState(newState: GameMode) {
    this.state = newState;
    document.body.dataset.state = newState;
    this.callbacks.onGameStateChange(newState);
  }

  public setPlayerTool(tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod') {
    this.player.activeTool = tool;
    const names = {
      sword: 'Espada 🗡️',
      axe: 'Hacha 🪓',
      pickaxe: 'Pico de Minero ⛏️',
      fishing_rod: 'Caña de Pescar 🎣'
    };
    this.addFloatingText(names[tool], this.player.x, this.player.y - 28, '#facc15');
  }

  public triggerAttack() {
    if (this.state !== 'playing' || this.isModalOpen) return;
    const success = this.player.startAttack();
    if (success) {
      if (this.player.activeTool === 'fishing_rod') {
        this.checkFishing();
      } else if (this.player.activeTool === 'pickaxe') {
        this.checkMining();
      } else {
        this.checkMeleeHits(false);
      }
    }
  }

  private lastSkillErrorMs = 0;

  private notifySkillFailure(message: string) {
    const now = performance.now();
    if (now - this.lastSkillErrorMs < 650) return;
    this.lastSkillErrorMs = now;
    sound.playSkillError();
    this.addFloatingText(message, this.player.x, this.player.y - 34, '#fca5a5');
  }

  public triggerWhirlwind() {
    if (this.state !== 'playing' || this.isModalOpen) return;
    if (!isSkillUnlockedInStats(this.player.stats, 'whirlwind')) {
      const def = getSkillDef('whirlwind');
      this.notifySkillFailure(`🔒 ${def.name} · Árbol (Nv.${def.unlockCost.minLevel})`);
      return;
    }
    const success = this.player.startWhirlwind();
    if (success) {
      const cdMult = getSkillCooldownMult(this.player.stats, 'whirlwind');
      this.player.stats.whirlwindCooldown = Math.round(this.player.stats.whirlwindCooldown * cdMult);
      this.emitQuestEvent('whirlwind_used', 1);
      this.emitPrologueEvent({ type: 'use_skill' });
      this.checkMeleeHits(true);
      this.particles.emitHitSparks(this.player.x, this.player.y, 16, '#facc15');
      this.scene3d.triggerSkillVfx('whirlwind', this.player.x, this.player.y, '#facc15', 105);
      this.addCameraTrauma(0.35);
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    } else if (this.player.stats.whirlwindCooldown > 0) {
      this.notifySkillFailure(`Giro: ${(this.player.stats.whirlwindCooldown / 1000).toFixed(1)}s`);
    }
  }

  public triggerMagic() {
    if (this.state !== 'playing' || this.isModalOpen) return;
    if (!isSkillUnlockedInStats(this.player.stats, 'magic')) {
      const def = getSkillDef('magic');
      this.notifySkillFailure(`🔒 ${def.name} · Árbol (Nv.${def.unlockCost.minLevel})`);
      return;
    }
    const manaCost = this.player.getMagicManaCost();
    const powerMult = getSkillPowerMult(this.player.stats, 'magic');
    const success = this.player.castMagic((p) => {
      p.damage = Math.round(p.damage * powerMult);
      this.projectiles.push(p);
      this.particles.emitHitSparks(this.player.x, this.player.y, 10, p.color);
      this.scene3d.triggerSkillVfx('magic', this.player.x, this.player.y, p.color, 65);
    });
    if (success) {
      const cdMult = getSkillCooldownMult(this.player.stats, 'magic');
      this.player.stats.magicCooldown = Math.round(this.player.stats.magicCooldown * cdMult);
      this.emitQuestEvent('magic_cast', 1);
      this.emitPrologueEvent({ type: 'use_skill' });
      this.addCameraTrauma(0.22);
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    } else if (this.player.stats.mp < manaCost) {
      this.notifySkillFailure(`Sin Maná (${manaCost} MP)`);
    } else if (this.player.stats.magicCooldown > 0) {
      this.notifySkillFailure(`Magia: ${(this.player.stats.magicCooldown / 1000).toFixed(1)}s`);
    }
  }

  public triggerIceShield() {
    if (this.state !== 'playing' || this.isModalOpen) return;
    if (!isSkillUnlockedInStats(this.player.stats, 'ice_shield')) {
      const def = getSkillDef('ice_shield');
      this.notifySkillFailure(`🔒 ${def.name} · Árbol (Nv.${def.unlockCost.minLevel})`);
      return;
    }
    const success = this.player.castIceShield();
    if (success) {
      const pwrMult = getSkillPowerMult(this.player.stats, 'ice_shield');
      const cdMult = getSkillCooldownMult(this.player.stats, 'ice_shield');
      this.player.stats.iceShieldCooldown = Math.round(this.player.stats.iceShieldCooldown * cdMult);
      this.player.stats.shield = Math.min(Math.round(this.player.stats.maxShield * pwrMult), Math.round(this.player.stats.shield * pwrMult));
      this.emitQuestEvent('ice_shield_used', 1);
      this.emitPrologueEvent({ type: 'use_skill' });
      this.particles.emitFrost(this.player.x, this.player.y, 24);
      this.scene3d.triggerSkillVfx('frost', this.player.x, this.player.y, '#38bdf8', 135);
      // Frost Nova AoE: damages & pushes back nearby enemies
      const novaRadius = 135;
      const novaDmg = Math.max(14, Math.round(calculateMagicDamage(this.player.stats) * 0.65 * pwrMult));
      for (const enemy of this.enemies) {
        if (enemy.isDead) continue;
        const d = getDistance(this.player.x, this.player.y, enemy.x, enemy.y);
        if (d <= novaRadius + enemy.config.size) {
          const ang = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
          enemy.vx = Math.cos(ang) * 260;
          enemy.vy = Math.sin(ang) * 260;
          const died = enemy.takeDamage(novaDmg, this.particles);
          this.addFloatingText(`❄️ -${novaDmg}`, enemy.x, enemy.y - 24, '#67e8f9');
          if (died) this.handleEnemyKilled(enemy);
        }
      }
      this.addFloatingText('¡Escudo + Nova Glacial!', this.player.x, this.player.y - 34, '#38bdf8', true);
      this.addCameraTrauma(0.24);
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    } else if (this.player.stats.mp < 25) {
      this.notifySkillFailure('Sin Maná (25 MP)');
    } else if (this.player.stats.iceShieldCooldown > 0) {
      this.notifySkillFailure(`Escudo: ${(this.player.stats.iceShieldCooldown / 1000).toFixed(1)}s`);
    }
  }

  public triggerDash() {
    if (this.state !== 'playing' || this.isModalOpen) return;
    if (!isSkillUnlockedInStats(this.player.stats, 'dash')) {
      this.notifySkillFailure('🔒 Evasión bloqueada');
      return;
    }
    let moveX = this.joystickX;
    let moveY = this.joystickY;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) moveX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) moveX += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) moveY -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) moveY += 1;

    const success = this.player.startDash(moveX, moveY);
    if (success) {
      const cdMult = getSkillCooldownMult(this.player.stats, 'dash');
      this.player.stats.dashCooldown = Math.round((this.player.stats.dashCooldown ?? 0) * cdMult);
      this.emitPrologueEvent({ type: 'use_skill' });
      this.particles.emitHitSparks(this.player.x, this.player.y, 12, '#34d399');
      this.scene3d.triggerSkillVfx('dash', this.player.x, this.player.y, '#34d399', 80);
      this.addFloatingText('💨 Dash', this.player.x, this.player.y - 28, '#6ee7b7');
      this.addCameraTrauma(0.14);
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    } else if (this.player.stats.mp < 10) {
      this.notifySkillFailure('Sin Maná (10 MP)');
    } else if ((this.player.stats.dashCooldown ?? 0) > 0) {
      this.notifySkillFailure(`Dash: ${((this.player.stats.dashCooldown ?? 0) / 1000).toFixed(1)}s`);
    }
  }

  public triggerUltimate() {
    if (this.state !== 'playing' || this.isModalOpen) return;
    if (!isSkillUnlockedInStats(this.player.stats, 'ultimate')) {
      const def = getSkillDef('ultimate');
      this.notifySkillFailure(`🔒 ${def.name} · Árbol (Nv.${def.unlockCost.minLevel})`);
      return;
    }
    const success = this.player.startUltimate();
    if (!success) {
      if (this.player.stats.mp < 35) {
        this.notifySkillFailure('Sin Maná (35 MP)');
      } else if ((this.player.stats.ultimateCooldown ?? 0) > 0) {
        this.notifySkillFailure(`Definitiva: ${((this.player.stats.ultimateCooldown ?? 0) / 1000).toFixed(1)}s`);
      }
      return;
    }

    const ultCdMult = getSkillCooldownMult(this.player.stats, 'ultimate');
    const ultPwrMult = getSkillPowerMult(this.player.stats, 'ultimate');
    this.player.stats.ultimateCooldown = Math.round((this.player.stats.ultimateCooldown ?? 0) * ultCdMult);

    this.emitPrologueEvent({ type: 'use_skill' });
    this.emitQuestEvent('whirlwind_used', 1);
    const pClass = this.player.stats.playerClass;
    const baseHit = calculatePlayerDamage(this.player.stats.equippedSwordId, this.player.stats, true, true);
    const ultDmg = Math.round(Math.max(baseHit.damage * 2.1, calculateMagicDamage(this.player.stats) * 1.9) * ultPwrMult);

    if (pClass === 'mage') {
      this.scene3d.triggerSkillVfx('ultimate', this.player.x, this.player.y, '#c084fc', 165);
      this.addFloatingText('✨ ¡Nova Elemental!', this.player.x, this.player.y - 44, '#e879f9', true);
      const colors = ['#ef4444', '#f97316', '#38bdf8', '#a855f7', '#ec4899'];
      for (let i = 0; i < 5; i++) {
        const spread = (i - 2) * 0.24;
        const a = this.player.facingAngle + spread;
        this.projectiles.push({
          id: Math.random(),
          x: this.player.x + Math.cos(a) * 18,
          y: this.player.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 370,
          vy: Math.sin(a) * 370,
          damage: Math.round(ultDmg * 0.65),
          radius: 12,
          color: colors[i],
          fromPlayer: true,
          life: 2.2,
          isMagicBall: true,
          splashRadius: 72,
          isChill: i === 2,
          elementTag: 'imagination',
        });
      }
      // Restore mana per nearby enemy
      const nearbyCount = this.enemies.filter((e) => !e.isDead && getDistance(this.player.x, this.player.y, e.x, e.y) < 180).length;
      if (nearbyCount > 0) {
        const mpGain = nearbyCount * 6;
        this.player.stats.mp = Math.min(this.player.stats.maxMp, this.player.stats.mp + mpGain);
        this.addFloatingText(`+${mpGain} MP`, this.player.x, this.player.y - 60, '#60a5fa');
      }
    } else if (pClass === 'dwarf') {
      this.scene3d.triggerSkillVfx('ultimate', this.player.x, this.player.y, '#fbbf24', 175);
      this.addFloatingText('🔨 ¡Martillo Telúrico!', this.player.x, this.player.y - 44, '#fde047', true);
      this.player.stats.shield = Math.min(this.player.stats.maxShield + 30, this.player.stats.shield + 30);
      this.particles.emitHitSparks(this.player.x, this.player.y, 28, '#fbbf24');
      for (const enemy of this.enemies) {
        if (enemy.isDead) continue;
        if (getDistance(this.player.x, this.player.y, enemy.x, enemy.y) <= 175 + enemy.config.size) {
          const ang = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
          enemy.vx = Math.cos(ang) * 320;
          enemy.vy = Math.sin(ang) * 320;
          const died = enemy.takeDamage(ultDmg, this.particles);
          this.addFloatingText(`¡TELÚRICO! -${ultDmg}`, enemy.x, enemy.y - 26, '#fbbf24', true);
          if (died) this.handleEnemyKilled(enemy);
        }
      }
      // Shatter nearby ores
      const minePower = calculateMiningPower(this.player.stats) * 2.2;
      for (const vein of this.world.oreVeins) {
        if (vein.isMined) continue;
        if (getDistance(this.player.x, this.player.y, vein.x, vein.y) <= 160 + vein.data.radius) {
          const res = vein.takeHit(minePower, this.particles);
          if (res.mined) {
            this.player.stats.rocksMined++;
            this.emitQuestEvent('ore_mined', 1);
            this.emitPrologueEvent({ type: 'gather', amount: 1 });
            const drops = getOreDrops(vein.data.type, this.player.stats.playerClass);
            this.grantResources(
              {
                stone: drops.stone || 0,
                coal: (drops as { coal?: number }).coal || 0,
                ironOre: drops.iron || 0,
                goldOre: drops.goldOre || 0,
                dreamEssence: drops.dreamEssence || 0,
                diamonds: (drops as { diamonds?: number }).diamonds || 0,
                stars: (drops as { stars?: number }).stars || 0,
                ruby: drops.ruby ? 1 : 0,
                sapphire: drops.sapphire ? 1 : 0,
                emerald: drops.emerald ? 1 : 0,
              },
              false
            );
            if (drops.gold > 0) this.spawnPickup(vein.x, vein.y, 'gold_coin', drops.gold);
            this.addXp(drops.xp);
          }
        }
      }
    } else {
      // Lumberjack: Tajo Sísmico (massive AoE + chops nearby trees)
      this.scene3d.triggerSkillVfx('ultimate', this.player.x, this.player.y, '#f97316', 180);
      this.addFloatingText('🪓 ¡Tajo Sísmico!', this.player.x, this.player.y - 44, '#fb923c', true);
      this.particles.emitFire(this.player.x, this.player.y, 26);
      for (const enemy of this.enemies) {
        if (enemy.isDead) continue;
        if (getDistance(this.player.x, this.player.y, enemy.x, enemy.y) <= 180 + enemy.config.size) {
          const ang = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
          enemy.vx = Math.cos(ang) * 340;
          enemy.vy = Math.sin(ang) * 340;
          const died = enemy.takeDamage(ultDmg, this.particles);
          this.addFloatingText(`¡SÍSMICO! -${ultDmg}`, enemy.x, enemy.y - 26, '#fb923c', true);
          if (died) this.handleEnemyKilled(enemy);
        }
      }
      for (const tree of this.world.trees) {
        if (tree.isFelled) continue;
        if (getDistance(this.player.x, this.player.y, tree.x, tree.y) <= 155) {
          const res = tree.takeHit(baseHit.damage * 2, this.particles);
          if (res.felled) {
            this.player.stats.treesFelled++;
            this.emitQuestEvent('tree_felled', 1);
            this.emitPrologueEvent({ type: 'gather', amount: 1 });
            const drops = getTreeDrops(tree.data.type, this.player.stats.axeTierIndex, this.player.stats.playerClass);
            this.spawnPickup(tree.x, tree.y, 'wood_drop', drops.wood);
            this.spawnPickup(tree.x + 12, tree.y, 'gold_coin', drops.gold);
            this.addXp(drops.xp);
          }
        }
      }
    }
    this.addCameraTrauma(0.55);
    this.hitstopTimer = 0.06;
    this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
  }

  private checkFishing() {
    if (this.world.currentDungeonId !== 'overworld' || !this.world.waterPond) return;
    const pond = this.world.waterPond;
    const distToPond = getDistance(this.player.x, this.player.y, pond.x, pond.y);

    if (distToPond <= pond.radiusX + 48) {
      this.particles.emitWaterSplash(pond.x, pond.y, 12);
      sound.playPickup();
      const rod = FISHING_ROD_TIERS[Math.min(this.player.stats.fishingRodTierIndex || 0, FISHING_ROD_TIERS.length - 1)];
      let fishReward = (1 + Math.floor(Math.random() * 2)) + (rod?.fishBonus || 0);
      const weatherBonus = this.weatherState.fishingLuckMult > 1.05 && Math.random() < (this.weatherState.fishingLuckMult - 1);
      if (weatherBonus) {
        fishReward += 1;
        this.addFloatingText(`${this.weatherState.icon} ¡Suerte climática! +1 pez`, this.player.x, this.player.y - 48, '#7dd3fc');
      }
      this.player.stats.fishCaught += fishReward;
      this.emitQuestEvent('fish_caught', fishReward);
      this.spawnPickup(this.player.x, this.player.y - 20, 'fish_drop', fishReward);
      this.addFloatingText(`¡Pez Capturado! +${fishReward} 🐟`, this.player.x, this.player.y - 30, '#38bdf8');
      this.addXp(18);
    } else {
      this.addFloatingText('¡Acércate al Estanque de Agua para pescar!', this.player.x, this.player.y - 25, '#94a3b8');
    }
  }

  private checkMining() {
    const power = calculateMiningPower(this.player.stats);
    let hitAny = false;

    for (let i = 0; i < this.world.oreVeins.length; i++) {
      const vein = this.world.oreVeins[i];
      if (vein.isMined) continue;

      const dist = getDistance(this.player.x, this.player.y, vein.x, vein.y);
      if (dist <= 65 + vein.data.radius) {
        hitAny = true;
        const res = vein.takeHit(power, this.particles);
        drainToolDurabilityInStats(this.player.stats, 'pickaxe', 1);
        sound.playOreMine();
        this.addFloatingText(`-${power}`, vein.x, vein.y - 20, '#cbd5e1');
        this.addCameraTrauma(0.18);

        if (res.mined) {
          this.player.stats.rocksMined++;
          this.incrementGuildProgress('daily_gather', 1);
          this.emitQuestEvent('ore_mined', 1);
          this.emitPrologueEvent({ type: 'gather', amount: 1 });
          const drops = getOreDrops(vein.data.type, this.player.stats.playerClass);
          const rawCoalGain =
            ((drops as any).coal || 0) +
            (vein.data.type === 'coal' ? 0 : vein.data.type === 'rock' ? (Math.random() < 0.45 ? 1 : 0) : Math.random() < 0.5 ? 1 : 0);
          const coalGain = Math.min(3, Math.max(0, rawCoalGain));

          const minedBundle: ResourceBundle = {
            stone: drops.stone || 0,
            coal: coalGain,
            ironOre: drops.iron || 0,
            goldOre: drops.goldOre || 0,
            dreamEssence: drops.dreamEssence || 0,
            diamonds: (drops as any).diamonds || 0,
            stars: (drops as any).stars || 0,
            ruby: drops.ruby ? 1 : 0,
            sapphire: drops.sapphire ? 1 : 0,
            emerald: drops.emerald ? 1 : 0,
          };
          this.grantResources(minedBundle, false);

          if (drops.stone > 0) {
            this.addFloatingText(`+${drops.stone} Piedra 🪨`, vein.x, vein.y - 28, '#94a3b8');
          }
          if (coalGain > 0) {
            this.addFloatingText(`+${coalGain} Carbón ⚫`, vein.x, vein.y - 38, '#cbd5e1');
          }
          if (drops.iron && drops.iron > 0) {
            this.addFloatingText(`+${drops.iron} Mena de Hierro ⛏️`, vein.x + 8, vein.y - 48, '#fb923c');
          }
          if (drops.goldOre && drops.goldOre > 0) {
            this.addFloatingText(`+${drops.goldOre} Mena de Oro 🪙`, vein.x - 10, vein.y - 44, '#facc15');
          }
          if (drops.dreamEssence && drops.dreamEssence > 0) {
            this.addFloatingText(`+${drops.dreamEssence} Esencia Onírica 🌸`, vein.x + 12, vein.y - 52, '#f472b6');
          }
          if ((drops as any).diamonds) {
            this.addFloatingText(`+${(drops as any).diamonds} Diamante 💎`, vein.x + 14, vein.y - 56, '#38bdf8', true);
          }
          if ((drops as any).stars) {
            this.addFloatingText(`+${(drops as any).stars} Estrella 🌟`, vein.x - 14, vein.y - 56, '#fde047', true);
          }
          if (drops.ruby) this.addFloatingText('+1 Rubí ♦️', vein.x + 12, vein.y - 32, '#fb7185');
          if (drops.sapphire) this.addFloatingText('+1 Zafiro 🔷', vein.x - 12, vein.y - 32, '#60a5fa');
          if (drops.emerald) this.addFloatingText('+1 Esmeralda 💚', vein.x, vein.y - 34, '#4ade80');
          if (drops.gold > 0) {
            this.spawnPickup(vein.x, vein.y + 10, 'gold_coin', drops.gold);
          }
          this.addXp(drops.xp);
        }
        break;
      }
    }

    if (!hitAny) {
      // Fallback check hitting enemies with pickaxe
      this.checkMeleeHits(false);
    }
  }

  private checkMeleeHits(isWhirlwind: boolean) {
    // 1. Check hitting trees
    const baseHit = calculatePlayerDamage(
      this.player.stats.equippedSwordId,
      this.player.stats,
      isWhirlwind,
      false
    );

    for (let i = 0; i < this.world.trees.length; i++) {
      const tree = this.world.trees[i];
      if (tree.isFelled) continue;

      const dist = getDistance(this.player.x, this.player.y, tree.x, tree.y);
      const reach = isWhirlwind ? 78 : 64;

      if (dist <= reach) {
        if (!isWhirlwind) {
          const angleToTree = Math.atan2(tree.y - this.player.y, tree.x - this.player.x);
          const diff = Math.abs(angleToTree - this.player.facingAngle);
          if (diff > 1.3 && Math.abs(diff - Math.PI * 2) > 1.3) continue;
        }

        const res = tree.takeHit(baseHit.damage, this.particles);
        drainToolDurabilityInStats(this.player.stats, 'axe', 1);
        this.addFloatingText(`-${baseHit.damage}`, tree.x, tree.y - 30, baseHit.isCrit ? '#f97316' : '#fde047', baseHit.isCrit);

        if (res.felled) {
          this.player.stats.treesFelled++;
          this.player.stats.treesFelledSinceLastBoss++;
          this.incrementGuildProgress('daily_gather', 1);
          this.emitQuestEvent('tree_felled', 1);
          this.emitPrologueEvent({ type: 'gather', amount: 1 });

          const drops = getTreeDrops(tree.data.type, this.player.stats.axeTierIndex, this.player.stats.playerClass);
          this.spawnPickup(tree.x, tree.y, 'wood_drop', drops.wood);
          this.spawnPickup(tree.x + 12, tree.y, 'gold_coin', drops.gold);
          this.addXp(drops.xp);

          if (this.player.stats.treesFelledSinceLastBoss >= 50 && this.world.currentDungeonId === 'overworld') {
            this.player.stats.treesFelledSinceLastBoss = 0;
            this.spawnCursedTreantBoss(tree.x, tree.y);
          }

          if (Math.random() < 0.2) {
            this.spawnPickup(tree.x - 12, tree.y, 'health_potion', 40);
          }
          if (Math.random() < 0.45) {
            this.player.stats.wildBerries = (this.player.stats.wildBerries || 0) + 1;
            this.addFloatingText('+1 Baya Silvestre 🫐', tree.x, tree.y - 44, '#c084fc');
          }
        }
      }
    }

    // 2. Check hitting enemies (with 3-hit tactical combo & elemental reactions)
    let hitEnemy = false;
    const nowComboMs = Date.now();
    const combo = isWhirlwind ? null : advanceComboStep(this.comboState, nowComboMs);
    const swordElement = this.getActiveWeaponElement();
    const runeBonus = getActiveRuneBonuses(this.player.stats);

    for (let i = 0; i < this.enemies.length; i++) {
      const enemy = this.enemies[i];
      if (enemy.isDead) continue;

      const dist = getDistance(this.player.x, this.player.y, enemy.x, enemy.y);
      const reach = (isWhirlwind ? 82 : 68) + enemy.config.size;

      if (dist <= reach) {
        if (!isWhirlwind) {
          const angleToEnemy = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
          const diff = Math.abs(angleToEnemy - this.player.facingAngle);
          if (diff > 1.3 && Math.abs(diff - Math.PI * 2) > 1.3) continue;
        }

        hitEnemy = true;
        const isBossTarget = Boolean(enemy.config.isBoss || enemy.config.isMiniBoss);
        const hit = calculatePlayerDamage(
          this.player.stats.equippedSwordId,
          this.player.stats,
          isWhirlwind,
          isBossTarget
        );
        const comboMult = combo ? combo.damageMult : 1.0;
        const runeDmgMult = runeBonus.atqMult * (isBossTarget ? runeBonus.bossDmgMult : 1.0);
        const pDmg = Math.max(1, Math.round(hit.damage * comboMult * this.survivalAttackMult * runeDmgMult));
        const isCrit = hit.isCrit || Boolean(combo?.isFinisher);

        this.hitstopTimer = combo ? combo.hitstopSec : 0.05;
        this.addCameraTrauma(isCrit ? 0.35 : 0.2);

        const kbMult = combo ? combo.knockbackMult : 1.0;
        const kbAngle = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
        enemy.vx = Math.cos(kbAngle) * (isWhirlwind ? 290 : 200) * kbMult;
        enemy.vy = Math.sin(kbAngle) * (isWhirlwind ? 290 : 200) * kbMult;

        const died = enemy.takeDamage(pDmg, this.particles);
        drainWeaponDurabilityInStats(this.player.stats, this.player.stats.equippedSwordId, isWhirlwind ? 1.5 : 1);
        this.addFloatingText(
          combo?.isFinisher
            ? `¡REMATE ×3! -${pDmg}`
            : isCrit
              ? `¡CRÍTICO! -${pDmg}`
              : `-${pDmg}`,
          enemy.x,
          enemy.y - 20,
          combo?.isFinisher ? '#f97316' : isCrit ? '#fbbf24' : '#ffffff',
          isCrit
        );

        // Legendary weapon lifesteal & elemental passives + reactions
        if (hit.lifeStealHeal > 0) {
          this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + hit.lifeStealHeal);
          this.addFloatingText(`+${hit.lifeStealHeal} HP`, this.player.x, this.player.y - 18, '#4ade80');
        }
        if (runeBonus.lifestealPct > 0) {
          const runeHeal = Math.max(1, Math.round(pDmg * runeBonus.lifestealPct));
          this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + runeHeal);
        }
        if (hit.passiveEffect === 'magma_burst') {
          this.particles.emitFire(enemy.x, enemy.y, 10);
          this.applyElementToEnemy(enemy, 'burn', pDmg);
        } else if (hit.passiveEffect === 'frost_slow') {
          this.particles.emitFrost(enemy.x, enemy.y, 8);
          this.applyElementToEnemy(enemy, 'freeze', pDmg);
        } else if (hit.passiveEffect === 'prism_echo') {
          const echoDmg = Math.max(4, Math.round(pDmg * 0.25));
          enemy.takeDamage(echoDmg, this.particles);
          this.addFloatingText(`✦ -${echoDmg}`, enemy.x + 12, enemy.y - 32, '#f472b6');
          this.applyElementToEnemy(enemy, 'shock', pDmg);
        } else if (swordElement) {
          this.applyElementToEnemy(enemy, swordElement, pDmg);
        }
        if (runeBonus.element && runeBonus.element !== swordElement) {
          this.applyElementToEnemy(enemy, runeBonus.element, pDmg);
        }

        if (died) {
          this.handleEnemyKilled(enemy);
        }
      }
    }

    if (hitEnemy && combo) {
      this.comboState = combo.nextState;
      this.comboClearTimer = 1.2;
      this.callbacks.onComboUpdate?.(combo.label);
    }

    // 3. Check smashing breakable raider compound walls/doors in regional_zone
    if (this.world.currentDungeonId === 'regional_zone' && this.world.activeRaiderWalls.length > 0) {
      const reach = isWhirlwind ? 82 : 68;
      for (const w of this.world.activeRaiderWalls) {
        if (w.hp <= 0) continue;
        const dist = getDistance(this.player.x, this.player.y, w.x, w.y);
        if (dist <= reach) {
          w.hp = Math.max(0, w.hp - baseHit.damage);
          this.hitstopTimer = 0.04;
          this.addCameraTrauma(w.hp <= 0 ? 0.36 : 0.16);
          sound.playTreeChop();
          this.particles.emitStoneDust(w.x, w.y, 10, '#f97316');
          this.addFloatingText(`-${baseHit.damage}`, w.x, w.y - 26, '#fb923c');
          if (w.hp <= 0) {
            sound.playWallBreak();
            this.particles.emitStoneDust(w.x, w.y, 20, '#f59e0b');
            const prevNoise = this.player.stats.raidNoise || 0;
            const nextNoise = Math.min(100, prevNoise + w.noiseOnBreak);
            this.player.stats.raidNoise = nextNoise;
            this.addFloatingText(`💥 Muro derribado (+${w.noiseOnBreak} Ruido)`, w.x, w.y - 40, '#f87171', true);
            if (nextNoise >= 100 && prevNoise < 100) {
              sound.playNoiseAlert();
              this.callbacks.onSecretMissionToast?.('🚨 ¡RUIDO AL 100%! Los guardias del recinto te están buscando.');
            }
          }
          break;
        }
      }
    }
  }

  public quickHeal(): boolean {
    if (this.player.stats.hp >= this.player.stats.maxHp) {
      this.addFloatingText('Salud al máximo', this.player.x, this.player.y - 26, '#4ade80');
      return false;
    }

    const potIdx = this.inventory.findIndex((s) => s && s.type === 'potion' && (s.healHp || 0) > 0);
    if (potIdx >= 0) {
      const slot = this.inventory[potIdx]!;
      const heal = slot.healHp || 45;
      this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + heal);
      slot.count -= 1;
      if (slot.count <= 0) this.inventory[potIdx] = null;
      this.particles.emitHeal(this.player.x, this.player.y);
      sound.playPickup();
      this.addFloatingText(`+${heal} HP`, this.player.x, this.player.y - 28, '#4ade80', true);
      this.callbacks.onInventoryUpdate([...this.inventory]);
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
      return true;
    }

    if ((this.player.stats.fish || 0) >= 1) {
      const res = consumeResourceFromInventory(this.inventory, 'fish', 1);
      if (res.success) {
        this.inventory = res.inventory;
        this.player.stats = syncStatsResourcesFromInventory(this.player.stats, this.inventory);
        this.callbacks.onInventoryUpdate([...this.inventory]);
      } else {
        this.player.stats.fish = Math.max(0, this.player.stats.fish - 1);
      }
      const heal = 28;
      this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + heal);
      this.particles.emitHeal(this.player.x, this.player.y);
      sound.playPickup();
      this.addFloatingText(`🐟 +${heal} HP`, this.player.x, this.player.y - 28, '#4ade80', true);
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
      return true;
    }

    this.addFloatingText('Sin pociones ni pescado', this.player.x, this.player.y - 26, '#fca5a5');
    return false;
  }

  public quickRestoreMp(): boolean {
    const potIdx = this.inventory.findIndex(
      (s) => s && s.type === 'potion' && ((s.restoreMp || 0) > 0 || (s.restoreEnergy || 0) > 0)
    );
    if (potIdx >= 0) {
      const slot = this.inventory[potIdx]!;
      const mpGain = slot.restoreMp || 0;
      const enGain = slot.restoreEnergy || 0;
      if (mpGain > 0 && this.player.stats.mp >= this.player.stats.maxMp && enGain === 0) {
        this.addFloatingText('Maná al máximo', this.player.x, this.player.y - 26, '#60a5fa');
        return false;
      }
      if (mpGain > 0) {
        this.player.stats.mp = Math.min(this.player.stats.maxMp, this.player.stats.mp + mpGain);
      }
      if (enGain > 0) {
        const maxEn = this.player.stats.maxEnergy ?? MAX_ENERGY;
        this.player.stats.energy = Math.min(maxEn, (this.player.stats.energy ?? maxEn) + enGain);
      }
      if (slot.healHp) {
        this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + slot.healHp);
      }
      slot.count -= 1;
      if (slot.count <= 0) this.inventory[potIdx] = null;
      this.particles.emitFrost(this.player.x, this.player.y, 8);
      sound.playPickup();
      const label = mpGain > 0 ? `+${mpGain} MP` : `+${enGain} EN`;
      this.addFloatingText(label, this.player.x, this.player.y - 28, '#38bdf8', true);
      this.callbacks.onInventoryUpdate([...this.inventory]);
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
      return true;
    }

    this.addFloatingText('Sin viales de Maná o Vigor', this.player.x, this.player.y - 26, '#93c5fd');
    return false;
  }

  private handleEnemyKilled(enemy: Enemy) {
    this.player.stats.enemiesDefeated++;
    this.incrementGuildProgress('daily_kills', 1);
    const bestiaryId = matchBestiaryEntryId(enemy.config.type);
    if (bestiaryId) {
      this.player.stats.bestiaryKills = {
        ...(this.player.stats.bestiaryKills || {}),
        [bestiaryId]: (this.player.stats.bestiaryKills?.[bestiaryId] || 0) + 1,
      };
    }
    this.emitQuestEvent('enemy_killed', 1);
    this.emitPrologueEvent({ type: 'combat', amount: 1 });

    const el = enemy.config.elementTag;
    if (el === 'lava') this.emitQuestEvent('element_lava', 1);
    else if (el === 'fire') this.emitQuestEvent('element_fire', 1);
    else if (el === 'ice') this.emitQuestEvent('element_ice', 1);
    else if (el === 'infernal') this.emitQuestEvent('element_infernal', 1);
    else if (el === 'imagination') this.emitQuestEvent('imagination_killed', 1);

    const compBonus = getCompanionBonuses(this.player.stats);
    const rewardMult = getDifficultyRewardMult(this.player.stats.difficulty);
    // enemy.config.xpValue is already scaled by applyDifficultyToEnemy(); avoid double-multiplying XP
    this.addXp(Math.max(1, Math.round(enemy.config.xpValue)));
    this.spawnEnemyLoot(enemy, rewardMult * (1 + compBonus.goldMult));

    // Track active World Event enemy clear
    if (this.eventEnemyIds.has(enemy.id) && this.activeWorldEvent && !this.activeWorldEvent.completed) {
      this.eventEnemyIds.delete(enemy.id);
      this.activeWorldEvent.enemiesRemaining = Math.max(0, this.activeWorldEvent.enemiesRemaining - 1);
      if (this.activeWorldEvent.enemiesRemaining === 0) {
        if (this.activeWorldEvent.kind === 'caravan' || this.activeWorldEvent.kind === 'duel') {
          this.completeActiveWorldEvent();
        } else {
          this.callbacks.onWorldEventChange?.({ ...this.activeWorldEvent });
          this.callbacks.onSecretMissionToast?.(`${this.activeWorldEvent.icon} ¡Zona despejada! Acércate y pulsa [N] para completar.`);
        }
      } else {
        this.callbacks.onWorldEventChange?.({ ...this.activeWorldEvent });
      }
    }

    if (enemy.config.isBoss || enemy.config.isMiniBoss) {
      this.player.stats.bossesDefeated = (this.player.stats.bossesDefeated || 0) + 1;
      const bossShards = enemy.config.isBoss ? 2 : 1;
      this.player.stats.astralShards = (this.player.stats.astralShards || 0) + bossShards;
      this.addFloatingText(`+${bossShards} Cristal Astral 🌟`, this.player.x, this.player.y - 72, '#e879f9', true);
      this.emitQuestEvent('boss_killed', 1);
      if (enemy.config.type === 'infernal_dragon') {
        this.player.stats.infernalDragonsSlain = (this.player.stats.infernalDragonsSlain || 0) + 1;
        this.addFloatingText('¡DRAGÓN INFERNAL ABATIDO!', this.player.x, this.player.y - 60, '#f97316', true);
      }
      if (this.world.currentDungeonId === 'lava') this.emitQuestEvent('boss_lava', 1);
      else if (this.world.currentDungeonId === 'fire') this.emitQuestEvent('boss_fire', 1);
      else if (this.world.currentDungeonId === 'ice') this.emitQuestEvent('boss_ice', 1);
      else if (this.world.currentDungeonId === 'infernal') this.emitQuestEvent('boss_infernal', 1);

      if (enemy.config.isBoss) {
        if (this.world.currentDungeonId !== 'overworld') {
          this.player.stats.dungeonsCleared[this.world.currentDungeonId] = true;
        }
        const profile = DIFFICULTY_PROFILES[this.player.stats.difficulty];
        if (profile.bonusGemsOnBoss > 0) {
          this.player.stats.gems.ruby += profile.bonusGemsOnBoss;
          this.player.stats.gems.sapphire += profile.bonusGemsOnBoss;
        }
        if (enemy.config.type === 'lich_king') {
          this.player.stats.dungeonsCleared.infernal = true;
          sound.playVictory();
          this.setGameState('victory');
        } else {
          this.addFloatingText(`¡${enemy.config.name} DERROTADO!`, this.player.x, this.player.y - 50, '#facc15');
        }
        this.activeBoss = null;
        this.callbacks.onBossStatusUpdate(null);
        this.saveCurrentGame();
      }
    }
  }

  private spawnCursedTreantBoss(x: number, y: number) {
    sound.playBossRoar();
    this.addFloatingText('¡EL BOSQUE VIVO HA DESPERTADO!', x, y - 50, '#ef4444');
    const bossLv = Math.max(8, this.player.stats.level + 2);
    const scaledHp = Math.round(680 + bossLv * 45);
    const cfg = applyDifficultyToEnemy(
      {
        type: 'cursed_treant',
        name: 'Árbol Maldito del Bosque Vivo',
        hp: scaledHp,
        maxHp: scaledHp,
        damage: Math.round(24 + bossLv * 1.4),
        speed: 66,
        color: '#3b1d11',
        size: 28,
        level: bossLv,
        xpValue: Math.round(380 + bossLv * 18),
        goldDrop: Math.round(240 + bossLv * 12),
        woodDrop: 40,
        gemDrop: 'emerald',
        essenceDrop: 6,
        isBoss: true,
        bossTitle: 'Venganza Ancestral de los Robles',
        behavior: 'treant',
        attackRange: 36,
        attackCooldown: 2.35,
      },
      this.player.stats.difficulty
    );
    const boss = new Enemy(Math.random(), x, y, cfg);
    this.enemies.push(boss);
    this.activeBoss = boss;
  }

  private spawnEnemyLoot(enemy: Enemy, rewardMult = 1) {
    const isBoss = Boolean(enemy.config.isBoss);
    const isMiniBoss = Boolean(enemy.config.isMiniBoss);
    const rolled = rollMonsterMaterialDrops(
      enemy.config.type,
      isBoss,
      isMiniBoss,
      this.player.stats.difficulty
    );

    // Restrained gold coin drop scaled mildly by difficulty/area multiplier
    const goldAmount = Math.max(1, Math.round(rolled.goldDrop * Math.min(2.2, rewardMult)));
    this.spawnPickup(enemy.x, enemy.y, 'gold_coin', goldAmount);

    // Weighted crafting materials, dyes, gems & rare drops (quantities reduced)
    const bundle: ResourceBundle = { ...rolled.resourceBundle };
    if (enemy.config.gemDrop === 'ruby') bundle.ruby = Math.max(bundle.ruby || 0, 1);
    else if (enemy.config.gemDrop === 'sapphire') bundle.sapphire = Math.max(bundle.sapphire || 0, 1);
    else if (enemy.config.gemDrop === 'emerald') bundle.emerald = Math.max(bundle.emerald || 0, 1);
    if (Object.keys(bundle).length > 0) {
      this.grantResources(bundle, false);
    }

    // Survival ingredients (rawMeat & wildBerries)
    const eType = enemy.config.type;
    if (
      eType === 'wolf' ||
      eType === 'spider' ||
      eType === 'bear' ||
      eType === 'boar' ||
      eType === 'deer' ||
      eType === 'rabbit' ||
      isBoss ||
      Math.random() < 0.28
    ) {
      this.player.stats.rawMeat = (this.player.stats.rawMeat || 0) + (isBoss ? 2 : 1);
    }
    if ((eType === 'goblin' || eType === 'slime' || eType === 'treant') && Math.random() < 0.25) {
      this.player.stats.wildBerries = (this.player.stats.wildBerries || 0) + 1;
    }

    // Grant rolled potion/item slots directly into backpack when space permits
    for (const extra of rolled.extraItems) {
      this.addItemToInventory(extra);
    }

    // Boss & Mini-Boss elemental cores (capped at 1-2 per defeat)
    if (isBoss || isMiniBoss) {
      const dId = this.world.currentDungeonId;
      let coreKey: BossDropKey = 'soulShard';
      if (dId === 'lava' || enemy.config.type === 'magma_golem') coreKey = 'magmaCore';
      else if (dId === 'fire' || dId === 'infernal_lands' || enemy.config.type === 'fire_wyrm' || enemy.config.type === 'infernal_dragon' || enemy.config.type === 'ash_empress') coreKey = 'emberScale';
      else if (dId === 'ice' || enemy.config.type === 'ice_boss') coreKey = 'frostHeart';
      else if (dId === 'imagination' || dId === 'cosmic_void' || enemy.config.type === 'prism_chimera') coreKey = 'voidCrystal';
      else if (enemy.config.type === 'cursed_treant') coreKey = 'magmaCore';
      this.spawnPickup(enemy.x, enemy.y - 16, 'boss_drop', isBoss ? 2 : 1, coreKey);
    }

    if (rolled.rarityTag) {
      const tierLabel =
        rolled.rarityTag === 'supremo' ? 'SUPREMO' : rolled.rarityTag === 'legendario' ? 'LEGENDARIO' : 'ÉPICO';
      this.addFloatingText(`🔥 Botín Anárquico (${tierLabel})`, enemy.x, enemy.y - 42, '#ef4444', true);
    }

    // Lowered combat orb pickup odds so potions remain meaningful craftables
    const rand = Math.random();
    if (rand < 0.14) {
      this.spawnPickup(enemy.x - 10, enemy.y, 'health_potion', 40);
    } else if (rand < 0.24) {
      this.spawnPickup(enemy.x, enemy.y + 10, 'mana_potion', 30);
    } else if (rand < 0.30) {
      this.spawnPickup(enemy.x + 8, enemy.y - 8, 'bark_shield', 25);
    }
  }

  public cookRecipe(recipe: CookingRecipe): { ok: boolean; msg: string } {
    if (!canCookRecipe(this.player.stats, recipe)) {
      return { ok: false, msg: 'Faltan ingredientes para cocinar este plato.' };
    }
    if (recipe.cost.fish) this.player.stats.fish = Math.max(0, (this.player.stats.fish || 0) - recipe.cost.fish);
    if (recipe.cost.rawMeat) this.player.stats.rawMeat = Math.max(0, (this.player.stats.rawMeat || 0) - recipe.cost.rawMeat);
    if (recipe.cost.wildBerries) this.player.stats.wildBerries = Math.max(0, (this.player.stats.wildBerries || 0) - recipe.cost.wildBerries);
    if (recipe.cost.wood) this.player.stats.wood = Math.max(0, (this.player.stats.wood || 0) - recipe.cost.wood);
    if (recipe.cost.coal) this.player.stats.coal = Math.max(0, (this.player.stats.coal || 0) - recipe.cost.coal);

    const fieldMap: Record<FoodDishId, 'roastedFish' | 'roastedMeat' | 'imperialStew' | 'waterCanteen' | 'berryTea'> = {
      roasted_fish: 'roastedFish',
      roasted_meat: 'roastedMeat',
      imperial_stew: 'imperialStew',
      water_canteen: 'waterCanteen',
      berry_tea: 'berryTea',
    };
    const key = fieldMap[recipe.id];
    this.player.stats[key] = (this.player.stats[key] || 0) + 1;
    this.player.stats.dishesCooked = (this.player.stats.dishesCooked || 0) + 1;
    this.incrementGuildProgress('daily_cook', 1);
    sound.playPickup();
    this.particles.emitFire(this.player.x, this.player.y, 10);
    this.addFloatingText(`${recipe.icon} ¡+1 ${recipe.name}!`, this.player.x, this.player.y - 38, '#fbbf24', true);
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
    return { ok: true, msg: `Cocinaste ${recipe.name}` };
  }

  public consumeFoodDish(dishId: FoodDishId): { ok: boolean; msg: string } {
    const res = consumeFoodDishPure(this.player.stats, dishId);
    if (!res.consumed) {
      return { ok: false, msg: 'No tienes unidades preparadas.' };
    }
    this.player.stats = res.stats;
    sound.playPickup();
    this.particles.emitHeal(this.player.x, this.player.y);
    this.addFloatingText(`🍲 ${res.label}`, this.player.x, this.player.y - 36, '#4ade80');
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
    return { ok: true, msg: `Consumiste ${res.label}` };
  }

  public restInBed(): void {
    const res = computeBedRest(this.player.stats, this.world.dayTime);
    this.player.stats = res.stats;
    this.world.dayTime = res.nextDayTime;
    sound.playPickup();
    this.particles.emitHeal(this.player.x, this.player.y);
    this.addFloatingText('🌅 Descansaste hasta el amanecer (+HP/MP)', this.player.x, this.player.y - 42, '#fde68a', true);
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public setActivePet(pet: 'wolf' | 'fairy' | null): void {
    this.player.stats.activePet = pet;
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  private incrementGuildProgress(id: 'daily_kills' | 'daily_gather' | 'daily_cook', amount: number): void {
    this.player.stats = ensureGuildDailyReset(this.player.stats);
    this.player.stats.guildProgress = {
      ...(this.player.stats.guildProgress || {}),
      [id]: (this.player.stats.guildProgress?.[id] || 0) + amount,
    };
  }

  public claimBestiaryReward(entryId: string): void {
    const res = claimBestiaryTierReward(this.player.stats, entryId);
    if (!res.claimed) return;
    this.player.stats = res.stats;
    sound.playPickup();
    this.addFloatingText(`📖 +${res.gold}🪙 +${res.diamonds}💎`, this.player.x, this.player.y - 44, '#fde047', true);
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public upgradeRune(runeId: RuneId): void {
    const res = upgradeRuneInStats(this.player.stats, runeId);
    if (!res.ok) return;
    this.player.stats = res.stats;
    sound.playPickup();
    this.particles.emitLevelUp(this.player.x, this.player.y);
    this.addFloatingText(`🔮 ¡Runa Rango ${res.newRank}!`, this.player.x, this.player.y - 44, '#c084fc', true);
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public equipRune(runeId: RuneId | null): void {
    this.player.stats = { ...this.player.stats, equippedRuneId: runeId };
    sound.playUiClick();
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public claimGuildBounty(bountyId: 'daily_kills' | 'daily_gather' | 'daily_cook'): void {
    const res = claimBountyReward(this.player.stats, bountyId);
    if (!res.claimed) return;
    this.player.stats = res.stats;
    if (res.xp > 0) this.addXp(res.xp);
    sound.playPickup();
    this.addFloatingText('🏛️ ¡Contrato reclamado!', this.player.x, this.player.y - 44, '#4ade80', true);
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  public claimGuildAchievement(achId: string): void {
    const res = claimAchievementReward(this.player.stats, achId);
    if (!res.claimed) return;
    this.player.stats = res.stats;
    sound.playPickup();
    this.addFloatingText('🏆 ¡Logro imperial reclamado!', this.player.x, this.player.y - 44, '#fbbf24', true);
    this.callbacks.onStatsUpdate({ ...this.player.stats }, this.world.currentDungeonId, this.world.dayTime);
    this.saveCurrentGame();
  }

  private applyIncomingDamage(rawDmg: number): number {
    const defMult = getActiveRuneBonuses(this.player.stats).defMult;
    const reduced = Math.max(1, Math.round(rawDmg / Math.max(1, defMult)));
    this.player.takeDamage(reduced);
    return reduced;
  }

  private getActiveWeaponElement(): ElementalStatus | null {
    const id = (this.player.stats.equippedSwordId || '').toLowerCase();
    if (id.includes('fire') || id.includes('lava') || id.includes('magma') || id.includes('ember') || id.includes('flame')) return 'burn';
    if (id.includes('ice') || id.includes('frost') || id.includes('glacial')) return 'freeze';
    if (id.includes('infernal') || id.includes('poison') || id.includes('venom') || id.includes('toxic')) return 'poison';
    if (id.includes('imagination') || id.includes('prism') || id.includes('void') || id.includes('storm') || id.includes('cosmic')) return 'shock';
    return null;
  }

  private applyElementToEnemy(enemy: Enemy, element: ElementalStatus, baseDamage: number): void {
    if (enemy.isDead) return;
    const res = resolveElementalReaction(enemy.elementalStatuses || {}, element, 4.0);
    enemy.elementalStatuses = res.nextStatuses;
    if (!res.reaction) return;

    const r = res.reaction;
    const burstDmg = Math.max(8, Math.round(baseDamage * r.damageMult));
    this.scene3d.triggerSkillVfx('magic', enemy.x, enemy.y, r.color, r.aoeRadius);
    this.addCameraTrauma(0.28);
    this.addFloatingText(`${r.icon} ${r.label} -${burstDmg}`, enemy.x, enemy.y - 42, r.color, true);
    enemy.stunTimer = Math.max(enemy.stunTimer || 0, r.stunSec);

    for (const other of this.enemies) {
      if (other.isDead) continue;
      if (getDistance(enemy.x, enemy.y, other.x, other.y) <= r.aoeRadius + other.config.size) {
        const died = other.takeDamage(other === enemy ? burstDmg : Math.round(burstDmg * 0.65), this.particles);
        other.stunTimer = Math.max(other.stunTimer || 0, r.stunSec * 0.7);
        if (died) this.handleEnemyKilled(other);
      }
    }
  }

  public spawnPickup(x: number, y: number, type: PowerUpType, value: number, bossDropKey?: BossDropKey) {
    this.pickups.push({
      id: Math.random(),
      x,
      y,
      vx: (Math.random() - 0.5) * 60,
      vy: (Math.random() - 0.5) * 60,
      type,
      value,
      duration: 35,
      floatOffset: Math.random() * Math.PI * 2,
      bossDropKey,
    });
  }

  public addFloatingText(text: string, x: number, y: number, color: string, isCrit?: boolean) {
    let targetY = y;
    for (let attempt = 0; attempt < 4; attempt++) {
      const collides = this.floatingTexts.some(
        (ft) => ft.life > 0.25 && Math.abs(ft.x - x) < 110 && Math.abs(ft.y - targetY) < 22
      );
      if (!collides) break;
      targetY -= 24;
    }
    this.floatingTexts.push({
      id: Math.random(),
      text,
      x,
      y: targetY,
      color,
      size: isCrit ? 16 : 13,
      life: 0.85,
      maxLife: 0.85,
      isCrit
    });
  }

  public addXp(amount: number) {
    const comp = getCompanionBonuses(this.player.stats);
    const boosted = Math.max(1, Math.round(amount * (1 + comp.xpMult)));
    this.player.stats.xp += boosted;
    this.addFloatingText(`+${boosted} XP`, this.player.x, this.player.y - 25, '#38bdf8');

    let leveledUpCount = 0;
    while (canLevelUp(this.player.stats.xp, this.player.stats.level)) {
      const nextLv = this.player.stats.level + 1;
      const milestone = getLevelMilestoneBonus(nextLv);
      this.player.stats = applyLevelUp(this.player.stats);
      leveledUpCount++;
      this.emitQuestEvent('level_reached', this.player.stats.level, true);
      if (milestone.isAscension) {
        const tier = getAscensionTier(this.player.stats.level);
        this.addFloatingText(`¡ASCENSIÓN: ${tier.name} (Nv.${this.player.stats.level})!`, this.player.x, this.player.y - 68, tier.color, true);
        this.callbacks.onSecretMissionToast?.(`¡Ascensión alcanzada: ${tier.name}! +${milestone.gold} Oro, +${milestone.essence} Esencia`);
      }
    }
    if (leveledUpCount > 0) {
      sound.playLevelUp();
      this.particles.emitLevelUp(this.player.x, this.player.y);
      this.addFloatingText(
        `¡NIVEL ${this.player.stats.level}! ${leveledUpCount > 1 ? `(+${leveledUpCount})` : ''}`,
        this.player.x,
        this.player.y - 46,
        '#facc15'
      );
      this.saveCurrentGame();
    }
  }

  public addCameraTrauma(amount: number) {
    this.cameraTrauma = Math.min(1.0, this.cameraTrauma + amount);
  }

  public handlePlayerDeath() {
    sound.playGameOver();
    const penalty = calculateDeathPenalty(this.player.stats);
    this.player.stats = penalty.newStats;

    // Reset dungeon to overworld & restore overworld NPCs/props
    const savedTime = this.world.dayTime;
    this.world.initOverworld(this.openedChestIds);
    this.world.dayTime = savedTime;
    this.enemies = [];
    this.activeBoss = null;
    this.callbacks.onBossStatusUpdate(null);
    this.callbacks.onFloorChange?.('overworld', 1);
    this.callbacks.onInfernalStatusChange?.(null);

    // Save game immediately before showing death modal
    this.saveCurrentGame();

    // Trigger Roguelite Fallen modal with penalty info
    this.setGameState('fallen');
    this.callbacks.onPlayerFallen({
      lostGold: penalty.lostGold,
      lostXp: penalty.lostXp,
      respawnHp: penalty.respawnHp
    });
  }

  public respawnAtForge() {
    this.player.x = 12.5 * TILE_SIZE;
    this.player.y = 13.7 * TILE_SIZE;
    this.player.facingAngle = -Math.PI / 2;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hurtTimer = 0;
    this.setGameState('playing');
    this.saveCurrentGame();
  }

  public start() {
    this.setGameState('playing');
    if (!this.isRunning) {
      this.isRunning = true;
      this.lastTime = performance.now();
      this.loop();
    }
  }

  public stop() {
    this.isRunning = false;
    window.removeEventListener('resize', this.resize);
    if (this.boundKeyDown) window.removeEventListener('keydown', this.boundKeyDown);
    if (this.boundKeyUp) window.removeEventListener('keyup', this.boundKeyUp);
    if (this.boundBlur) window.removeEventListener('blur', this.boundBlur);
    if (this.boundVisibility) document.removeEventListener('visibilitychange', this.boundVisibility);
    if (this.boundPointerDown) this.scene3d.domElement.removeEventListener('pointerdown', this.boundPointerDown);
    if (this.boundPointerMove) this.scene3d.domElement.removeEventListener('pointermove', this.boundPointerMove);
    if (this.boundContextMenu) this.scene3d.domElement.removeEventListener('contextmenu', this.boundContextMenu);
    this.scene3d.dispose();
  }

  public applySettings(next: GameSettings) {
    this.settings = next;
    this.scene3d.applyGraphicsQuality(next.graphicsQuality);
    sound.setVolumes({
      master: next.soundVolume,
      music: next.musicVolume ?? 0.85,
      sfx: next.sfxVolume ?? 0.92,
    });
    if (this.world.currentDungeonId === 'infernal_lands') {
      this.refreshInfernalChunks(true);
    }
  }

  public setBuildGhost(ghost: { kind: BaseStructureKind; x: number; y: number; valid: boolean; rotation?: number } | null) {
    (this.player as any).buildGhost = ghost;
  }

  public setBuildMode(active: boolean) {
    this.isBuildMode = active;
    if (!active) {
      this.setBuildGhost(null);
    }
  }

  public getPlayerFacingAngle(): number {
    return this.player.facingAngle;
  }

  public getPlayerPlacementPoint(): { x: number; y: number; facingAngle: number } {
    const dist = 56;
    return {
      x: this.player.x + Math.cos(this.player.facingAngle) * dist,
      y: this.player.y + Math.sin(this.player.facingAngle) * dist,
      facingAngle: this.player.facingAngle,
    };
  }

  private createRegionalEnemyConfig(spec: RegionalEnemySpawn): EnemyConfig {
    const baseMap: Record<RegionalEnemySpawn['kind'], EnemyConfig> = {
      slime: { type: 'forest_slime', name: 'Slime del Claro', hp: 50, maxHp: 50, damage: 7, speed: 62, color: '#22c55e', size: 15, xpValue: 24, goldDrop: 14, woodDrop: 4, behavior: 'chase', attackRange: 24, attackCooldown: 1.7 },
      goblin: { type: 'goblin', name: 'Saqueador Goblin', hp: 72, maxHp: 72, damage: 11, speed: 88, color: '#65a30d', size: 15, xpValue: 38, goldDrop: 24, woodDrop: 6, behavior: 'dash', attackRange: 26, attackCooldown: 1.5 },
      wolf: { type: 'wolf', name: 'Lobo Salvaje', hp: 82, maxHp: 82, damage: 13, speed: 108, color: '#64748b', size: 16, xpValue: 44, goldDrop: 18, woodDrop: 2, behavior: 'dash', attackRange: 26, attackCooldown: 1.6 },
      skeleton: { type: 'skeleton', name: 'Centinela Óseo', hp: 105, maxHp: 105, damage: 16, speed: 78, color: '#cbd5e1', size: 16, xpValue: 55, goldDrop: 32, stoneDrop: 3, woodDrop: 0, behavior: 'chase', attackRange: 26, attackCooldown: 1.55 },
      bandit: { type: 'bandit', name: 'Bandido del Camino', hp: 135, maxHp: 135, damage: 20, speed: 94, color: '#991b1b', size: 17, xpValue: 78, goldDrop: 46, ironDrop: 2, woodDrop: 4, behavior: 'dash', attackRange: 28, attackCooldown: 1.45 },
      golem: { type: 'golem', name: 'Gólem de Risco', hp: 195, maxHp: 195, damage: 24, speed: 58, color: '#475569', size: 22, xpValue: 110, goldDrop: 64, stoneDrop: 6, ironDrop: 3, woodDrop: 0, behavior: 'chase', attackRange: 30, attackCooldown: 2.0 },
      witch: { type: 'witch', name: 'Bruja de la Mansión', hp: 165, maxHp: 165, damage: 22, speed: 76, color: '#7e22ce', size: 17, xpValue: 120, goldDrop: 75, essenceDrop: 2, woodDrop: 0, behavior: 'witch', attackRange: 170, attackCooldown: 2.2 },
      knight: { type: 'knight', name: 'Caballero Custodio', hp: 250, maxHp: 250, damage: 28, speed: 88, color: '#94a3b8', size: 20, xpValue: 160, goldDrop: 26, ironDrop: 1, woodDrop: 0, isMiniBoss: true, behavior: 'chase', attackRange: 30, attackCooldown: 1.4 },
      obsidian_spider: { type: 'obsidian_spider', name: 'Araña de Obsidiana', hp: 140, maxHp: 140, damage: 19, speed: 104, color: '#3b0764', size: 17, xpValue: 88, goldDrop: 14, woodDrop: 0, behavior: 'dash', attackRange: 28, attackCooldown: 1.35 },
      shadow_wraith: { type: 'shadow_wraith', name: 'Espectro Umbrío', hp: 175, maxHp: 175, damage: 23, speed: 92, color: '#0f172a', size: 18, xpValue: 112, goldDrop: 18, essenceDrop: 1, woodDrop: 0, behavior: 'witch', attackRange: 145, attackCooldown: 1.9 },
      iron_warden: { type: 'iron_warden', name: 'Celador de Hierro', hp: 280, maxHp: 280, damage: 30, speed: 68, color: '#64748b', size: 22, xpValue: 185, goldDrop: 30, ironDrop: 2, woodDrop: 0, isMiniBoss: true, behavior: 'chase', attackRange: 32, attackCooldown: 1.65 },
      elemental_shaman: { type: 'elemental_shaman', name: 'Chamán Elemental', hp: 185, maxHp: 185, damage: 25, speed: 78, color: '#0ea5e9', size: 18, xpValue: 132, goldDrop: 22, essenceDrop: 1, woodDrop: 0, behavior: 'witch', attackRange: 175, attackCooldown: 2.0 },
      ash_empress: { type: 'ash_empress', name: 'Emperatriz de Ceniza', hp: 560, maxHp: 560, damage: 42, speed: 84, color: '#dc2626', size: 27, xpValue: 420, goldDrop: 95, essenceDrop: 2, isBoss: true, woodDrop: 0, behavior: 'witch', attackRange: 190, attackCooldown: 1.75 },
    };
    const tpl = baseMap[spec.kind] || baseMap.bandit;
    const scaledHp = Math.max(25, Math.round(tpl.hp * spec.hpMult));
    const scaledDamage = Math.max(4, Math.round(tpl.damage * spec.dmgMult));
    return applyDifficultyToEnemy(
      {
        ...tpl,
        hp: scaledHp,
        maxHp: scaledHp,
        damage: scaledDamage,
      },
      this.player.stats.difficulty
    );
  }

  public enterSurvivalBase() {
    this.transitionToRealm(
      'survival_base',
      1,
      () => {
        sound.playPortalEnter();
        this.enemies = [];
        this.activeBoss = null;
        this.player.stats.baseStructures = normalizeBaseStructuresToPlot(this.player.stats.baseStructures || []);
        this.player.stats.activeRegionalZoneId = undefined;
        this.player.stats.raidNoise = 0;
        this.callbacks.onBossStatusUpdate(null);
        this.callbacks.onInfernalStatusChange?.(null);
        this.world.enterSurvivalBase();
        this.player.x = 15 * TILE_SIZE;
        this.player.y = 16.9 * TILE_SIZE;
        this.player.facingAngle = -Math.PI / 2;
        this.callbacks.onFloorChange?.('survival_base', 1);
        this.addFloatingText('Base de Supervivencia 30×30', this.player.x, this.player.y - 36, '#4ade80', true);
        this.saveCurrentGame();
      },
      {
        bannerArt: '/art/furnace_base_art.jpg',
        titleOverride: 'Base Zar Du · Terreno 30×30',
        subtitleOverride: 'Refugio propio con construcción libre, horno y almacén',
      }
    );
  }

  public enterRegionalZone(zone: RegionalZone) {
    const blueprint = generateRegionalWorld(zone.id, zone.name);
    this.transitionToRealm(
      'regional_zone',
      1,
      () => {
        sound.playTravelHorn();
        this.enemies = [];
        this.activeBoss = null;
        this.callbacks.onBossStatusUpdate(null);
        this.callbacks.onInfernalStatusChange?.(null);
        this.world.enterRegionalZone(blueprint, this.player.stats.difficulty);
        this.discoveredLandmarkIds.clear();
        this.player.stats.activeRegionalZoneId = zone.id;
        this.player.stats.raidNoise = zone.raidCooldownMs ? 10 : 0;
        this.player.x = blueprint.spawnX;
        this.player.y = blueprint.spawnY;
        this.player.facingAngle = -Math.PI / 2;
        for (const sp of blueprint.enemies) {
          this.enemies.push(new Enemy(Math.random(), sp.x, sp.y, this.createRegionalEnemyConfig(sp)));
        }
        this.callbacks.onFloorChange?.('regional_zone', 1);
        this.addFloatingText(`${zone.icon} ${zone.name}`, this.player.x, this.player.y - 38, zone.color, true);
        this.saveCurrentGame();
      },
      {
        bannerArt: zone.bannerArt,
        titleOverride: zone.name,
        subtitleOverride: zone.description,
      }
    );
  }

  public enterInfernalLandsNow() {
    const access = checkPortalAccess('infernal_lands', this.player.stats.level);
    if (!access.allowed) {
      sound.playEnemyHit();
      this.callbacks.onPortalLocked?.(access);
      this.callbacks.onSecretMissionToast?.(access.reason);
      return;
    }
    this.transitionToRealm('infernal_lands', 1, () => {
      sound.playPortalEnter();
      this.enemies = [];
      this.activeBoss = null;
      this.callbacks.onBossStatusUpdate(null);
      this.world.enterInfernalLands(this.openedChestIds, this.player.stats.difficulty, this.settings.chunkRenderDistance);
      this.player.x = INFERNAL_CHUNK_SIZE / 2;
      this.player.y = INFERNAL_CHUNK_SIZE / 2;
      this.lastInfernalChunkKey = '';
      this.refreshInfernalChunks(true);
      this.callbacks.onFloorChange?.('infernal_lands', 1);
      this.addFloatingText('Tierra de Lava Infernal', this.player.x, this.player.y - 36, '#fb923c');
      this.saveCurrentGame();
    });
  }

  public enterCastleInteriorNow(castleName = 'Palacio Imperial Shy Wu Zar') {
    this.transitionToRealm('castle_interior', 1, () => {
      sound.playPortalEnter();
      this.enemies = [];
      this.activeBoss = null;
      this.callbacks.onBossStatusUpdate(null);
      this.callbacks.onInfernalStatusChange?.(null);
      this.world.enterCastleInterior(castleName, this.openedChestIds);
      this.player.x = 12.5 * TILE_SIZE;
      this.player.y = 18.8 * TILE_SIZE;
      this.callbacks.onFloorChange?.('castle_interior', 1);
      this.addFloatingText(`Entrando a ${castleName}`, this.player.x, this.player.y - 36, '#facc15');
      this.callbacks.onSecretMissionToast?.(`¡Misión Secreta activada en ${castleName}! Busca el pasillo este y la Cripta (Nv. 100).`);
      this.saveCurrentGame();
    });
  }

  public enterHouseInteriorNow(houseProp: ShyProp) {
    sound.playPortalEnter();
    this.enemies = [];
    this.activeBoss = null;
    this.callbacks.onBossStatusUpdate(null);
    this.callbacks.onInfernalStatusChange?.(null);
    this.world.enterHouseInterior(houseProp, this.openedChestIds);
    if (!this.player.stats.visitedHouseIds.includes(houseProp.id)) {
      this.player.stats.visitedHouseIds.push(houseProp.id);
    }
    this.player.x = 8 * TILE_SIZE;
    this.player.y = 12.2 * TILE_SIZE;
    this.player.facingAngle = -Math.PI / 2;
    this.portalCooldown = 1.1;
    this.callbacks.onFloorChange?.('house_interior', 1);
    this.addFloatingText(`Entrando: ${houseProp.label || 'Casa'}`, this.player.x, this.player.y - 34, '#fbbf24');
    this.saveCurrentGame();
  }

  public exitHouseInteriorNow() {
    sound.playPortalEnter();
    const savedTime = this.world.dayTime;
    const ret = this.world.savedOverworldReturnPos || { x: 600, y: 600 };
    this.world.initOverworld(this.openedChestIds);
    this.world.dayTime = savedTime;
    this.enemies = [];
    this.activeBoss = null;
    this.portalCooldown = 1.1;
    this.player.x = ret.x;
    this.player.y = ret.y;
    this.player.facingAngle = Math.PI / 2;
    this.lastShyChunkKey = '';
    this.world.ensureShyChunksAround(ret.x, ret.y, this.player.stats.difficulty, 1);
    this.callbacks.onBossStatusUpdate(null);
    this.callbacks.onFloorChange?.('overworld', 1);
    this.callbacks.onInfernalStatusChange?.(null);
    this.addFloatingText('Saliendo al Exterior', this.player.x, this.player.y - 30, '#4ade80');
    this.saveCurrentGame();
  }

  public enterCosmicVoidNow(): boolean {
    const status = getCosmicVoidStatus(this.player.stats.level);
    if (!status.unlocked) {
      this.addFloatingText(`Vacío Cósmico sellado · Requiere Nivel ${COSMIC_VOID_REQUIRED_LEVEL}`, this.player.x, this.player.y - 42, '#c084fc');
      const access = checkPortalAccess('cosmic_void', this.player.stats.level);
      this.callbacks.onPortalLocked?.(access);
      this.callbacks.onSecretMissionToast?.(access.reason);
      return false;
    }
    this.transitionToRealm('cosmic_void', 1, () => {
      sound.playPortalEnter();
      const room = this.world.enterCosmicVoid(this.player.stats.difficulty, this.openedChestIds);
      this.player.x = 12.5 * TILE_SIZE;
      this.player.y = 18.5 * TILE_SIZE;
      this.spawnDungeonEnemies(room);
      this.callbacks.onFloorChange?.('cosmic_void', 1);
      this.addFloatingText('¡Entrando al Vacío Cósmico!', this.player.x, this.player.y - 42, '#e879f9', true);
      this.saveCurrentGame();
    });
    return true;
  }

  public teleportToContinentLocation(x: number, y: number, label: string, realm?: DungeonId) {
    if (realm === 'castle_interior') {
      this.enterCastleInteriorNow(label);
      return;
    }
    if (realm === 'cosmic_void') {
      this.enterCosmicVoidNow();
      return;
    }
    if (realm === 'infernal_lands') {
      this.enterInfernalLandsNow();
      return;
    }
    if (this.world.currentDungeonId !== 'overworld') {
      this.world.initOverworld(this.openedChestIds);
      this.enemies = [];
      this.activeBoss = null;
      this.callbacks.onBossStatusUpdate(null);
      this.callbacks.onInfernalStatusChange?.(null);
      this.callbacks.onFloorChange?.('overworld', 1);
    }
    this.player.x = x;
    this.player.y = y;
    this.lastShyChunkKey = '';
    this.world.ensureShyChunksAround(x, y, this.player.stats.difficulty, 1);
    this.addFloatingText(`Viaje rápido: ${label}`, x, y - 36, '#4ade80');
    this.saveCurrentGame();
  }

  public enterDungeonFromMap(dungeonId: DungeonId, floor = 1): boolean {
    if (dungeonId === 'overworld') {
      this.transitionToRealm('overworld', 1, () => {
        this.world.initOverworld(this.openedChestIds);
        this.enemies = [];
        this.activeBoss = null;
        this.player.x = 12.5 * TILE_SIZE;
        this.player.y = 14 * TILE_SIZE;
        this.callbacks.onBossStatusUpdate(null);
        this.callbacks.onInfernalStatusChange?.(null);
        this.callbacks.onFloorChange?.('overworld', 1);
        this.saveCurrentGame();
      });
      return true;
    }
    if (dungeonId === 'infernal_lands') {
      this.enterInfernalLandsNow();
      return true;
    }
    if (dungeonId === 'castle_interior') {
      this.enterCastleInteriorNow();
      return true;
    }
    if (dungeonId === 'cosmic_void') {
      return this.enterCosmicVoidNow();
    }
    const portal = this.world.portals.find((p) => p.id === dungeonId);
    const targetX = portal?.targetX ?? 6 * TILE_SIZE;
    const targetY = portal?.targetY ?? 6 * TILE_SIZE;
    const displayName = portal?.name ?? dungeonId;
    const displayColor = portal?.color ?? '#38bdf8';

    this.transitionToRealm(dungeonId, floor, () => {
      sound.playPortalEnter();
      const room = this.world.enterDungeon(dungeonId, this.openedChestIds, floor, this.player.stats.difficulty);
      if (room) {
        this.player.x = room.exitPortal ? room.exitPortal.x : targetX;
        this.player.y = room.exitPortal ? room.exitPortal.y - 56 : targetY;
        this.spawnDungeonEnemies(room);
        if (dungeonId === 'imagination') {
          this.player.stats.imaginationVisited = true;
          this.emitQuestEvent('imagination_visited', 1);
        }
        this.callbacks.onFloorChange?.(dungeonId, floor);
        this.callbacks.onInfernalStatusChange?.(null);
        this.addFloatingText(`Entrando a ${displayName}`, this.player.x, this.player.y - 30, displayColor);
        this.saveCurrentGame();
      }
    });
    return true;
  }

  private refreshInfernalChunks(force = false) {
    if (this.world.currentDungeonId !== 'infernal_lands') return;
    const { cx, cy } = worldToChunkCoords(this.player.x, this.player.y);
    const key = `${cx},${cy}`;
    if (!force && key === this.lastInfernalChunkKey) return;
    this.lastInfernalChunkKey = key;

    const newlyLoaded = this.world.ensureInfernalChunksAround(
      this.player.x,
      this.player.y,
      this.openedChestIds,
      this.player.stats.difficulty,
      this.settings.chunkRenderDistance
    );

    // Spawn chunk monsters/dragons once per chunk while keeping entity count healthy
    for (const ch of newlyLoaded) {
      if (!this.world.infernalSpawnedEnemyChunks.has(ch.key)) {
        this.world.infernalSpawnedEnemyChunks.add(ch.key);
        for (const sp of ch.enemySpawns) {
          if (this.enemies.length >= 28 && !sp.config.isBoss) continue;
          const enemy = new Enemy(Math.random(), sp.x, sp.y, sp.config);
          this.enemies.push(enemy);
          if (sp.config.isBoss && !this.activeBoss) {
            this.activeBoss = enemy;
          }
        }
      }
    }

    // Track discovery stats for Profile & objectives
    const curr = this.world.getInfernalChunkAt(this.player.x, this.player.y);
    if (curr) {
      if (!this.player.stats.discoveredChunkKeys.includes(curr.key)) {
        this.player.stats.discoveredChunkKeys.push(curr.key);
        this.player.stats.infernalChunksExplored = this.player.stats.discoveredChunkKeys.length;
        this.addXp(20);
      }
      if (curr.hasLandmark && curr.landmarkName && !this.player.stats.discoveredLandmarks.includes(curr.key)) {
        this.player.stats.discoveredLandmarks.push(curr.key);
        this.player.stats.infernalLandmarksFound = this.player.stats.discoveredLandmarks.length;
        this.addFloatingText(`¡Descubierto: ${curr.landmarkName}!`, this.player.x, this.player.y - 68, '#facc15', true);
        this.callbacks.onQuestCompleteToast?.(`Descubierto: ${curr.landmarkName}`);
        this.addXp(65);
      }
      this.callbacks.onInfernalStatusChange?.({
        biome: curr.biome,
        loadedChunks: this.world.loadedInfernalChunks.size,
        cx,
        cy,
      });
    }
  }

  private loop = () => {
    if (!this.isRunning) return;
    const now = performance.now();
    const minFrameMs = this.settings.fpsLimit > 0 ? 1000 / this.settings.fpsLimit : 0;

    if (minFrameMs > 0 && now - this.lastRenderTime < minFrameMs - 1.5 && !this.scene3d.isSoftware) {
      this.scene3d.scheduleNextFrame(this.loop);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.lastRenderTime = now;
    this.lastDt = dt;

    // Optional live FPS counter telemetry
    this.fpsAccumTime += dt;
    this.fpsFrames++;
    if (this.fpsAccumTime >= 0.5) {
      const fps = Math.round(this.fpsFrames / this.fpsAccumTime);
      this.callbacks.onFpsUpdate?.(fps);
      this.fpsAccumTime = 0;
      this.fpsFrames = 0;
    }

    if (this.state === 'playing' && !this.isModalOpen) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateSimulation(dt);
      }
    }

    this.render();
    this.scene3d.scheduleNextFrame(this.loop);
  };

  private updateSimulation(dt: number) {
    // 1. Calculate Player Movement Inputs (WASD + Virtual Joystick)
    let moveX = this.joystickX;
    let moveY = this.joystickY;

    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) moveX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) moveX += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) moveY -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) moveY += 1;

    const isSlippery = this.world.currentDungeonRoom?.isSlippery ?? false;
    const prevPx = this.player.x;
    const prevPy = this.player.y;
    this.player.update(dt, moveX, moveY, isSlippery);
    // Apply survival temperature/hunger/well-fed speed modifier gently
    if (Math.abs(this.survivalSpeedMult - 1.0) > 0.01 && (this.player.stats.dashTimer ?? 0) <= 0) {
      this.player.x = prevPx + (this.player.x - prevPx) * this.survivalSpeedMult;
      this.player.y = prevPy + (this.player.y - prevPy) * this.survivalSpeedMult;
    }
    if (this.comboClearTimer > 0) {
      this.comboClearTimer -= dt;
      if (this.comboClearTimer <= 0) {
        this.comboState = { step: 0, lastHitAtMs: 0 };
        this.callbacks.onComboUpdate?.(null);
      }
    }
    if (this.weatherState.lightningFlash > 0) {
      this.weatherState = {
        ...this.weatherState,
        lightningFlash: Math.max(0, this.weatherState.lightningFlash - dt * 2.8),
      };
    }

    // Active AI Companion Pet combat & healing support
    if (!this.player.stats.activePet && this.player.stats.equippedCompanionId) {
      this.player.stats.activePet = 'wolf';
    }
    if (this.player.stats.activePet) {
      this.petAttackCooldown = Math.max(0, this.petAttackCooldown - dt);
      const petType = this.player.stats.activePet;
      const decision = decideCompanionAction({
        petX: this.player.petX,
        petY: this.player.petY,
        playerX: this.player.x,
        playerY: this.player.y,
        enemies: this.enemies.map((e) => ({ x: e.x, y: e.y, hp: e.isDead ? 0 : e.hp })),
        attackRange: petType === 'fairy' ? 140 : 48,
        aggroRange: 250,
        cooldownReady: this.petAttackCooldown <= 0,
      });
      const moveLerp = Math.min(1, dt * (decision.targetEnemyIndex >= 0 ? 5.2 : 3.4));
      this.player.petX += (decision.moveX - this.player.petX) * moveLerp;
      this.player.petY += (decision.moveY - this.player.petY) * moveLerp;

      if (decision.shouldAttack && decision.targetEnemyIndex >= 0) {
        const target = this.enemies[decision.targetEnemyIndex];
        if (target && !target.isDead) {
          this.petAttackCooldown = petType === 'fairy' ? 2.6 : 1.75;
          if (petType === 'fairy') {
            const healAmt = Math.max(6, Math.round(this.player.stats.maxHp * 0.04));
            if (this.player.stats.hp < this.player.stats.maxHp) {
              this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + healAmt);
              this.particles.emitHeal(this.player.x, this.player.y);
              this.addFloatingText(`🧚 +${healAmt}`, this.player.x, this.player.y - 34, '#c084fc');
            }
          } else {
            const petDmg = Math.max(8, Math.round(10 + this.player.stats.level * 1.8));
            const died = target.takeDamage(petDmg, this.particles);
            this.particles.emitHitSparks(target.x, target.y, 6, '#fbbf24');
            this.addFloatingText(`🐺 -${petDmg}`, target.x, target.y - 28, '#fbbf24');
            if (died) this.handleEnemyKilled(target);
          }
        }
      }
    }

    // Flush buffered attack immediately on ready frame for zero-latency combat!
    if (this.player.attackBufferTimer > 0 && this.player.attackCooldownTimer <= 0) {
      this.triggerAttack();
    }

    // Second-pulse Whirlwind strike halfway through the 360° spin!
    if (this.player.isWhirlwind && !this.player.whirlwindSecondHitDone && this.player.whirlwindProgress >= 0.52) {
      this.player.whirlwindSecondHitDone = true;
      this.checkMeleeHits(true);
      this.particles.emitHitSparks(this.player.x, this.player.y, 14, '#fde047');
      this.scene3d.triggerSkillVfx('whirlwind', this.player.x, this.player.y, '#fbbf24', 96);
    }

    // Collision with world boundaries (overworld Shy Wu Zar 50x50km & infernal_lands are open-world chunk-streamed!)
    if (this.world.currentDungeonId === 'overworld') {
      const shyLimit = 50 * SHY_CHUNK_SIZE - 120;
      this.player.x = clamp(this.player.x, -shyLimit, shyLimit);
      this.player.y = clamp(this.player.y, -shyLimit, shyLimit);
      const sc = worldToShyChunk(this.player.x, this.player.y);
      const sKey = `${sc.cx},${sc.cy}`;
      if (sKey !== this.lastShyChunkKey) {
        this.lastShyChunkKey = sKey;
        this.world.ensureShyChunksAround(this.player.x, this.player.y, this.player.stats.difficulty, 1);
      }
    } else if (this.world.currentDungeonId === 'survival_base') {
      this.player.x = clamp(this.player.x, 30, BASE_WORLD_WIDTH - 30);
      this.player.y = clamp(this.player.y, 30, BASE_WORLD_WIDTH - 30);
    } else if (this.world.currentDungeonId === 'regional_zone' && this.world.currentRegionalBlueprint) {
      const bp = this.world.currentRegionalBlueprint;
      this.player.x = clamp(this.player.x, 32, bp.widthTiles * bp.tileSize - 32);
      this.player.y = clamp(this.player.y, 32, bp.heightTiles * bp.tileSize - 32);
    } else if (this.world.currentDungeonId !== 'infernal_lands') {
      const boundW = this.world.currentDungeonRoom?.width ?? 800;
      const boundH = this.world.currentDungeonRoom?.height ?? 800;
      this.player.x = clamp(this.player.x, 42, boundW - 42);
      this.player.y = clamp(this.player.y, 42, boundH - 42);
    }

    // Solid push-out collisions with 3D trees, houses, stalls, castle gates, ore veins, and central campfire
    if (this.world.currentDungeonId === 'overworld') {
      const fx = 12.5 * TILE_SIZE;
      const fy = 12.5 * TILE_SIZE;
      const fdx = this.player.x - fx;
      const fdy = this.player.y - fy;
      const fDist = Math.hypot(fdx, fdy);
      if (fDist > 0.001 && fDist < 28) {
        this.player.x = fx + (fdx / fDist) * 28;
        this.player.y = fy + (fdy / fDist) * 28;
      }

      for (const tree of this.world.trees) {
        if (tree.isFelled) continue;
        const dx = this.player.x - tree.x;
        const dy = this.player.y - tree.y;
        const d = Math.hypot(dx, dy);
        const minD = 24;
        if (d > 0.001 && d < minD) {
          this.player.x = tree.x + (dx / d) * minD;
          this.player.y = tree.y + (dy / d) * minD;
        }
      }

      // Solid Chunk Prop Collisions (Houses, Castles, Market Stalls, Altars, Wells, Trees, Rocks)
      for (const ch of this.world.loadedShyChunks.values()) {
        for (const prop of ch.props) {
          if (prop.halfW && prop.halfD) {
            const hw = prop.halfW + 12;
            const hd = prop.halfD + 12;
            const dx = this.player.x - prop.x;
            const dy = this.player.y - prop.y;
            if (Math.abs(dx) < hw && Math.abs(dy) < hd) {
              const overlapX = hw - Math.abs(dx);
              const overlapY = hd - Math.abs(dy);
              if (overlapX < overlapY) {
                this.player.x += dx >= 0 ? overlapX : -overlapX;
              } else {
                this.player.y += dy >= 0 ? overlapY : -overlapY;
              }
            }
          } else if (prop.collisionRadius > 0) {
            const dx = this.player.x - prop.x;
            const dy = this.player.y - prop.y;
            const d = Math.hypot(dx, dy);
            const minD = prop.collisionRadius + 12;
            if (d > 0.001 && d < minD) {
              this.player.x = prop.x + (dx / d) * minD;
              this.player.y = prop.y + (dy / d) * minD;
            }
          }
        }
      }
    } else if (this.world.currentDungeonId === 'survival_base') {
      for (const tree of this.world.trees) {
        if (tree.isFelled) continue;
        const dx = this.player.x - tree.x;
        const dy = this.player.y - tree.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.001 && d < 24) {
          this.player.x = tree.x + (dx / d) * 24;
          this.player.y = tree.y + (dy / d) * 24;
        }
      }
      const structs = this.player.stats.baseStructures || [];
      let activeDoorIds: Set<string> | null = null;
      for (const s of structs) {
        if (s.kind !== 'door') continue;
        if (!activeDoorIds) activeDoorIds = new Set<string>();
        activeDoorIds.add(s.id);
        const wasOpen = this.openBaseDoorIds.has(s.id);
        const shouldOpen = isDoorOpenForPosition(s, this.player.x, this.player.y, wasOpen);
        if (shouldOpen !== wasOpen) {
          if (shouldOpen) this.openBaseDoorIds.add(s.id);
          else this.openBaseDoorIds.delete(s.id);
          sound.playUiClick();
        }
      }
      if (activeDoorIds) {
        for (const id of this.openBaseDoorIds) {
          if (!activeDoorIds.has(id)) this.openBaseDoorIds.delete(id);
        }
      } else if (this.openBaseDoorIds.size > 0) {
        this.openBaseDoorIds.clear();
      }
      const resolved = resolveBaseStructureCollisions(
        this.player.x,
        this.player.y,
        Math.max(12, this.player.radius),
        structs,
        this.openBaseDoorIds
      );
      this.player.x = resolved.x;
      this.player.y = resolved.y;
    } else if (this.world.currentDungeonId === 'regional_zone') {
      for (const tree of this.world.trees) {
        if (tree.isFelled) continue;
        const dx = this.player.x - tree.x;
        const dy = this.player.y - tree.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.001 && d < 24) {
          this.player.x = tree.x + (dx / d) * 24;
          this.player.y = tree.y + (dy / d) * 24;
        }
      }
      for (const w of this.world.activeRaiderWalls) {
        if (w.hp <= 0) continue;
        const dx = this.player.x - w.x;
        const dy = this.player.y - w.y;
        const minD = 25;
        if (Math.abs(dx) < minD && Math.abs(dy) < minD) {
          const ox = minD - Math.abs(dx);
          const oy = minD - Math.abs(dy);
          if (ox < oy) this.player.x += dx >= 0 ? ox : -ox;
          else this.player.y += dy >= 0 ? oy : -oy;
        }
      }
    }

    // Tick de Energía (+10/min), regeneración por Hoguera/Cama en la Base y aviso del Horno
    this.survivalTickTimer += dt;
    if (this.survivalTickTimer >= 1.5) {
      this.survivalTickTimer = 0;
      const nowMs = Date.now();
      const energyRes = computeEnergyRegen(
        this.player.stats.energy ?? MAX_ENERGY,
        this.player.stats.maxEnergy ?? MAX_ENERGY,
        this.player.stats.energyUpdatedAt ?? nowMs,
        nowMs
      );
      this.player.stats.energy = energyRes.energy;
      this.player.stats.maxEnergy = energyRes.maxEnergy;
      this.player.stats.energyUpdatedAt = energyRes.energyUpdatedAt;

      // Reinicio automático cada 30 min de zonas peligrosas, cofres y jefes
      const resetCheck = checkWorldZoneReset(
        this.player.stats.worldZonesResetAt,
        nowMs,
        this.player.stats.raidedBases || {}
      );
      if (!this.player.stats.worldZonesResetAt) {
        this.player.stats.worldZonesResetAt = resetCheck.nextResetAt || nowMs + WORLD_ZONE_RESET_MS;
      } else if (resetCheck.didReset) {
        this.player.stats.worldZonesResetAt = resetCheck.nextResetAt;
        this.player.stats.raidedBases = {};
        this.openedChestIds = [];
        this.worldChestLootMap.clear();
        sound.playPortalEnter();
        this.callbacks.onQuestCompleteToast?.('⏳ ¡Las zonas peligrosas, cofres y jefes han sido reiniciados!');
        this.addFloatingText('⏳ ¡Zonas peligrosas reiniciadas!', this.player.x, this.player.y - 52, '#38bdf8', true);
        this.saveCurrentGame();
      }

      const nearFire = (this.player.stats.baseStructures || []).some(
        (s) => (s.kind === 'campfire' || s.kind === 'torch' || s.kind === 'furnace') && getDistance(this.player.x, this.player.y, s.x, s.y) < 130
      );
      this.weatherState = stepWeather(this.weatherState, this.world.currentDungeonId, 1.5);
      if (this.weatherState.kind !== this.lastWeatherKind) {
        this.lastWeatherKind = this.weatherState.kind;
        this.callbacks.onWeatherChange?.({
          kind: this.weatherState.kind,
          icon: this.weatherState.icon,
          label: this.weatherState.label,
          color: this.weatherState.color,
        });
      }

      const survRes = tickSurvivalNeeds({
        hunger: this.player.stats.hunger ?? 100,
        thirst: this.player.stats.thirst ?? 100,
        temperature: clamp((this.player.stats.temperature ?? 22) + this.weatherState.tempDelta * 0.08, -12, 52),
        wellFedTimer: this.player.stats.wellFedTimer ?? 0,
        dungeonId: this.world.currentDungeonId,
        dayTime: this.world.dayTime,
        nearFire,
        dtSec: 1.5,
        isAnarchic: this.player.stats.difficulty === 'extreme',
      });
      this.player.stats.hunger = survRes.hunger;
      this.player.stats.thirst = survRes.thirst;
      this.player.stats.temperature = survRes.temperature;
      this.player.stats.wellFedTimer = survRes.wellFedTimer;
      this.survivalSpeedMult = survRes.speedMult;
      this.survivalAttackMult = survRes.attackMult;
      if (survRes.hpDelta > 0) {
        this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + survRes.hpDelta);
      } else if (survRes.hpDelta < 0 && this.player.stats.hp > 1) {
        this.player.stats.hp = Math.max(1, this.player.stats.hp + survRes.hpDelta);
      }

      if ((this.world.currentDungeonId === 'overworld' || this.world.currentDungeonId === 'survival_base') && this.player.stats.hp < this.player.stats.maxHp) {
        const nearRest = (this.player.stats.baseStructures || []).some(
          (s) => (s.kind === 'campfire' || s.kind === 'bed') && getDistance(this.player.x, this.player.y, s.x, s.y) < 115
        );
        if (nearRest) {
          this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + 4);
        }
      }

      if (this.world.currentDungeonId === 'regional_zone' && this.world.currentRegionalBlueprint) {
        for (const lm of this.world.currentRegionalBlueprint.landmarks || []) {
          const dist = getDistance(this.player.x, this.player.y, lm.x, lm.y);
          if (dist < lm.radius && !this.discoveredLandmarkIds.has(lm.id)) {
            this.discoveredLandmarkIds.add(lm.id);
            this.addXp(lm.xpReward);
            sound.playPickup();
            this.addFloatingText(`🧭 ${lm.name} (+${lm.xpReward} XP)`, this.player.x, this.player.y - 44, '#fde047', true);
            this.callbacks.onQuestCompleteToast?.(`¡Lugar descubierto: ${lm.name}! (+${lm.xpReward} XP)`);
          }
          if (lm.kind === 'campfire' && dist < 120) {
            let healed = false;
            if (this.player.stats.hp < this.player.stats.maxHp) {
              this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + 5);
              healed = true;
            }
            if (this.player.stats.mp < this.player.stats.maxMp) {
              this.player.stats.mp = Math.min(this.player.stats.maxMp, this.player.stats.mp + 3);
            }
            if (healed) {
              this.particles.emitHeal(this.player.x, this.player.y);
              this.addFloatingText('+5 HP Hoguera', this.player.x, this.player.y - 26, '#fb923c');
            }
          }
        }
      }

      const readyJobs = (this.player.stats.furnaceQueue || []).filter((j) => nowMs >= j.endsAt);
      for (const job of readyJobs) {
        if (!this.notifiedSmeltIds.has(job.id)) {
          this.notifiedSmeltIds.add(job.id);
          sound.playFurnaceSmelt();
          this.callbacks.onQuestCompleteToast?.('¡Fundición lista en el Horno!');
          this.addFloatingText('🔥 ¡Lingote listo en el Horno!', this.player.x, this.player.y - 46, '#fb923c');
        }
      }
    }

    for (const vein of this.world.oreVeins) {
      if (vein.isMined) continue;
      const dx = this.player.x - vein.x;
      const dy = this.player.y - vein.y;
      const d = Math.hypot(dx, dy);
      const minD = vein.data.radius + 14;
      if (d > 0.001 && d < minD) {
        this.player.x = vein.x + (dx / d) * minD;
        this.player.y = vein.y + (dy / d) * minD;
      }
    }

    this.world.update(dt);
    if (this.portalCooldown > 0) this.portalCooldown -= dt;
    if (this.portalWarnCooldown > 0) this.portalWarnCooldown -= dt;

    // Track nearby NPC & universal contextual interactable prompt for HUD
    const nearbyNpc = this.getNearbyNpc();
    const nextNpcId = nearbyNpc?.id ?? null;
    if (nextNpcId !== this.lastNearbyNpcId) {
      this.lastNearbyNpcId = nextNpcId;
      this.callbacks.onNearbyNpcChange?.(nearbyNpc);
    }

    const interactable = this.getNearbyInteractable();
    const interactKey = interactable ? `${interactable.kind}:${interactable.id}:${interactable.label}` : '';
    if (interactKey !== this.lastInteractKey) {
      this.lastInteractKey = interactKey;
      this.callbacks.onNearbyInteractableChange?.(interactable);
    }

    // Check Portals, Mine Entrance & Random World Events
    if (this.world.currentDungeonId === 'overworld') {
      // Check Mine Entrance -> Subterranean Floor 1
      if (this.portalCooldown <= 0 && !this.isPortalTransitioning) {
        const distToMine = getDistance(this.player.x, this.player.y, this.world.mineEntrance.x, this.world.mineEntrance.y);
        if (distToMine < 34) {
          if (!this.enforcePortalAccess('subterranean', this.world.mineEntrance.x, this.world.mineEntrance.y)) {
            return;
          }
          this.transitionToRealm('subterranean', 1, () => {
            sound.playPortalEnter();
            const room = this.world.enterDungeon('subterranean', this.openedChestIds, 1, this.player.stats.difficulty);
            if (room) {
              this.player.x = 11 * TILE_SIZE;
              this.player.y = 18.5 * TILE_SIZE;
              this.spawnDungeonEnemies(room);
              this.callbacks.onFloorChange?.('subterranean', 1);
              this.addFloatingText('Mina Subterránea · Escalón 1/5', this.player.x, this.player.y - 30, '#38bdf8');
            }
          });
          return;
        }

        // Check Corner Dungeons + Imagination Realm + Infernal Lands (Open Chunk World)
        for (let i = 0; i < this.world.portals.length; i++) {
          const portal = this.world.portals[i];
          const pDist = getDistance(this.player.x, this.player.y, portal.x, portal.y);
          if (pDist < 95 && this.player.stats.prologue && !this.player.stats.prologue.completed && !this.player.stats.prologue.skipped) {
            const active = getActiveTutorialStep(this.player.stats.prologue);
            if (active?.id === 'inspect_portal') {
              this.emitPrologueEvent({ type: 'inspect_portal' });
              this.addFloatingText(`Portal inspeccionado: ${portal.name}`, portal.x, portal.y - 42, portal.color, true);
            }
          }
          if (pDist < 34) {
            if (!this.enforcePortalAccess(portal.id, portal.x, portal.y)) {
              return;
            }
            if (portal.id === 'infernal_lands') {
              this.enterInfernalLandsNow();
              return;
            }
            this.transitionToRealm(portal.id, 1, () => {
              sound.playPortalEnter();
              const room = this.world.enterDungeon(portal.id, this.openedChestIds, 1, this.player.stats.difficulty);
              if (room) {
                this.player.x = room.exitPortal ? room.exitPortal.x : portal.targetX;
                this.player.y = room.exitPortal ? room.exitPortal.y - 56 : portal.targetY;
                this.spawnDungeonEnemies(room);
                if (portal.id === 'imagination') {
                  this.player.stats.imaginationVisited = true;
                  this.emitQuestEvent('imagination_visited', 1);
                }
                this.callbacks.onFloorChange?.(portal.id, 1);
                this.callbacks.onInfernalStatusChange?.(null);
                this.addFloatingText(`Entrando a ${portal.name}`, this.player.x, this.player.y - 30, portal.color);
              }
            });
            return;
          }
        }
      }

      // World Event Lifecycle (Rescues, Astral Meteors, Caravans, Master Duels)
      if (this.activeWorldEvent) {
        if (Date.now() > this.activeWorldEvent.expiresAt) {
          this.activeWorldEvent = null;
          this.eventEnemyIds.clear();
          this.eventSpawnTimer = 28;
          this.callbacks.onWorldEventChange?.(null);
        }
      } else {
        this.eventSpawnTimer -= dt;
        if (this.eventSpawnTimer <= 0) {
          this.triggerRandomEventNow();
        }
      }

      this.overworldSpawnTimer += dt;
      const spawnInterval = this.world.isNight ? 5 : 12;
      if (this.overworldSpawnTimer >= spawnInterval && this.enemies.length < 9) {
        this.overworldSpawnTimer = 0;
        this.spawnOverworldEnemy();
      }
    } else if (this.world.currentDungeonId === 'infernal_lands') {
      // Stream Minecraft-style chunks around player
      this.refreshInfernalChunks(false);

      // Return portal to Emerald Forest
      const ex = this.world.infernalExitPortal;
      if (this.portalCooldown <= 0 && getDistance(this.player.x, this.player.y, ex.x, ex.y) < 38) {
        sound.playPortalEnter();
        const savedTime = this.world.dayTime;
        this.world.initOverworld(this.openedChestIds);
        this.world.dayTime = savedTime;
        this.enemies = [];
        this.activeBoss = null;
        this.portalCooldown = 1.3;
        this.callbacks.onBossStatusUpdate(null);
        this.callbacks.onInfernalStatusChange?.(null);
        this.callbacks.onFloorChange?.('overworld', 1);
        const pInfo = this.world.portals.find((p) => p.id === 'infernal_lands');
        this.player.x = (pInfo?.x ?? 600);
        this.player.y = (pInfo?.y ?? 900) - 52;
        this.addFloatingText('Regresando al Bosque Esmeralda', this.player.x, this.player.y - 30, '#4ade80');
        this.saveCurrentGame();
        return;
      }

      // Check chunk structure collisions & magma hazards
      const currChunk = this.world.getInfernalChunkAt(this.player.x, this.player.y);
      if (currChunk) {
        for (const st of currChunk.structures) {
          const dx = this.player.x - st.x;
          const dy = this.player.y - st.y;
          const d = Math.hypot(dx, dy);
          const minD = st.collisionRadius + 14;
          if (d > 0.001 && d < minD) {
            this.player.x = st.x + (dx / d) * minD;
            this.player.y = st.y + (dy / d) * minD;
          }
        }
        for (const h of currChunk.hazards) {
          if (
            this.player.x >= h.x &&
            this.player.x <= h.x + h.width &&
            this.player.y >= h.y &&
            this.player.y <= h.y + h.height
          ) {
            const dmg = calculateHazardDamage(h.type, this.player.stats);
            if (dmg > 0 && this.player.hurtTimer <= 0) {
              this.player.takeDamage(dmg);
              this.addFloatingText(`-${dmg}`, this.player.x, this.player.y - 20, '#ef4444');
              this.addCameraTrauma(0.2);
            }
          }
        }
      }
      // Track closest dragon boss if alive
      const dragon = this.enemies.find((e) => !e.isDead && e.config.isBoss && getDistance(this.player.x, this.player.y, e.x, e.y) < 520) || null;
      this.activeBoss = dragon;
    } else if (this.world.currentDungeonId === 'survival_base') {
      const g = this.world.baseExitGate;
      if (this.portalCooldown <= 0 && !this.isPortalTransitioning && getDistance(this.player.x, this.player.y, g.x, g.y) < 34) {
        this.enterDungeonFromMap('overworld', 1);
        return;
      }
    } else if (this.world.currentDungeonId === 'regional_zone' && this.world.currentRegionalBlueprint) {
      const bp = this.world.currentRegionalBlueprint;
      if (this.portalCooldown <= 0 && !this.isPortalTransitioning && getDistance(this.player.x, this.player.y, bp.returnGateX, bp.returnGateY) < 36) {
        this.enterSurvivalBase();
        return;
      }
      // If raid noise reaches 100%, remaining raid guards aggro from anywhere in the zone
      if ((this.player.stats.raidNoise || 0) >= 100) {
        for (const e of this.enemies) {
          if (!e.isDead) {
            e.isAggro = true;
          }
        }
      }
    } else if (this.world.currentDungeonRoom) {
      const room = this.world.currentDungeonRoom;
      const exit = room.exitPortal;
      if (this.portalCooldown <= 0 && exit && getDistance(this.player.x, this.player.y, exit.x, exit.y) < 34) {
        if (this.world.currentDungeonId === 'house_interior') {
          this.exitHouseInteriorNow();
          return;
        }
        sound.playPortalEnter();
        const prevDungeon = this.world.currentDungeonId;
        const savedTime = this.world.dayTime;
        this.world.initOverworld(this.openedChestIds);
        this.world.dayTime = savedTime;
        this.enemies = [];
        this.activeBoss = null;
        this.portalCooldown = 1.2;
        this.callbacks.onBossStatusUpdate(null);
        this.callbacks.onFloorChange?.('overworld', 1);
        this.callbacks.onInfernalStatusChange?.(null);

        if (prevDungeon === 'subterranean') {
          this.player.x = this.world.mineEntrance.x;
          this.player.y = this.world.mineEntrance.y + 44;
        } else {
          const pInfo = this.world.portals.find((p) => p.id === prevDungeon);
          this.player.x = (pInfo?.x ?? 600) + 42;
          this.player.y = (pInfo?.y ?? 600) + 42;
        }
        this.addFloatingText('Regresando al Bosque', this.player.x, this.player.y - 30, '#4ade80');
        this.saveCurrentGame();
        return;
      }

      // Cozy hearth gentle warmth heal inside house interiors
      if (this.world.currentDungeonId === 'house_interior') {
        this.houseHealTimer += dt;
        if (this.houseHealTimer >= 0.85 && this.player.y < 5.5 * TILE_SIZE) {
          this.houseHealTimer = 0;
          if (this.player.stats.hp < this.player.stats.maxHp || this.player.stats.mp < this.player.stats.maxMp) {
            this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + 8);
            this.player.stats.mp = Math.min(this.player.stats.maxMp, this.player.stats.mp + 6);
            this.particles.emitHeal(this.player.x, this.player.y);
          }
        }
      }

      // Secret room detection inside Castle Interior
      if (this.world.currentDungeonId === 'castle_interior' && !this.castleSecretFound && this.player.x > 18 * TILE_SIZE) {
        this.castleSecretFound = true;
        this.addFloatingText('¡Escondite Secreto Descubierto!', this.player.x, this.player.y - 44, '#facc15', true);
        this.callbacks.onSecretMissionToast?.('¡Has descubierto el Tesoro Secreto del Palacio Imperial!');
        this.addXp(160);
      }

      // Check Descending Staircase (Castle crypt -> Cosmic Void Lv.100 OR 5-floor dungeon descent!)
      const stairs = room.staircaseDown;
      if (this.portalCooldown <= 0 && stairs && getDistance(this.player.x, this.player.y, stairs.x, stairs.y) < 42) {
        if (this.world.currentDungeonId === 'castle_interior') {
          this.portalCooldown = 1.6;
          this.enterCosmicVoidNow();
          return;
        }
        sound.playPortalEnter();
        const prevId = this.world.currentDungeonId;
        const prevFloor = this.world.currentFloor;
        this.player.stats.floorsCleared++;
        this.emitQuestEvent('floor_cleared', 1);
        if (prevId === 'lava') this.emitQuestEvent('floor_lava', 1);
        else if (prevId === 'fire') this.emitQuestEvent('floor_fire', 1);
        else if (prevId === 'ice') this.emitQuestEvent('floor_ice', 1);
        else if (prevId === 'infernal') this.emitQuestEvent('floor_infernal', 1);

        const nextId: DungeonId = stairs.leadsToSubterraneanBoss ? 'infernal' : prevId;
        const nextFloor = stairs.leadsToSubterraneanBoss ? 5 : Math.min(5, prevFloor + 1);
        const nextRoom = this.world.enterDungeon(nextId, this.openedChestIds, nextFloor, this.player.stats.difficulty);
        if (nextRoom) {
          this.portalCooldown = 1.4;
          this.player.x = nextRoom.exitPortal ? nextRoom.exitPortal.x : 11 * TILE_SIZE;
          this.player.y = nextRoom.exitPortal ? nextRoom.exitPortal.y - 56 : 18.5 * TILE_SIZE;
          this.spawnDungeonEnemies(nextRoom);
          this.callbacks.onFloorChange?.(nextId, nextFloor);
          this.addFloatingText(
            stairs.leadsToSubterraneanBoss ? '¡Cámara del Jefe Final: Rey Liche!' : `Escalón ${nextFloor}/5`,
            this.player.x,
            this.player.y - 34,
            nextRoom.accentColor
          );
          this.saveCurrentGame();
          return;
        }
      }

      // Check Hazards
      const hazards = room.hazards || [];
      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i];
        if (
          this.player.x >= h.x &&
          this.player.x <= h.x + h.width &&
          this.player.y >= h.y &&
          this.player.y <= h.y + h.height
        ) {
          const dmg = calculateHazardDamage(h.type, this.player.stats);
          if (dmg > 0 && this.player.hurtTimer <= 0) {
            this.player.takeDamage(dmg);
            this.addFloatingText(`-${dmg}`, this.player.x, this.player.y - 20, '#ef4444');
            this.addCameraTrauma(0.2);
          }
        }
      }
    }

    // Update Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      enemy.update(
        dt, 
        this.player.x, 
        this.player.y, 
        this.particles, 
        (p) => this.projectiles.push(p),
        (minionConfig, mx, my) => {
          this.enemies.push(new Enemy(Math.random(), mx, my, minionConfig));
        }
      );

      if (!enemy.isDead && !enemy.config.isPassiveAnimal) {
        const inCamp = this.world.currentDungeonId === 'overworld' && getDistance(this.player.x, this.player.y, 600, 600) < 85;
        const distToPlayer = getDistance(this.player.x, this.player.y, enemy.x, enemy.y);
        if (distToPlayer < this.player.radius + enemy.config.size && !inCamp) {
          if (this.player.hurtTimer <= 0) {
            const nightBoost = this.world.isNight && (this.world.currentDungeonId === 'overworld' || this.world.currentDungeonId === 'regional_zone') ? 1.2 : 1.0;
            const enemyDmg = this.applyIncomingDamage(Math.max(1, Math.round(enemy.config.damage * nightBoost)));
            if (this.player.stats.equippedArmorId) {
              drainArmorDurabilityInStats(this.player.stats, this.player.stats.equippedArmorId, 1.5);
            }
            this.addFloatingText(`-${enemyDmg}`, this.player.x, this.player.y - 20, '#ef4444');
            this.addCameraTrauma(0.25);
            const kbAngle = Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x);
            this.player.vx = Math.cos(kbAngle) * 200;
            this.player.vy = Math.sin(kbAngle) * 200;

            if (enemy.config.type === 'zombie') {
              this.player.stats.poisonTimer = 4.0;
              this.addFloatingText('¡Envenenado! ☠️', this.player.x, this.player.y - 35, '#22c55e');
            }
            if (enemy.config.type === 'witch') {
              this.player.stats.curseTimer = 5.0;
              this.addFloatingText('¡Maldición de Bruja! 🔮', this.player.x, this.player.y - 35, '#a855f7');
            }
          }
        }
      }

      // Push enemies out of solid houses/castle gates in overworld
      if (!enemy.isDead && this.world.currentDungeonId === 'overworld') {
        for (const ch of this.world.loadedShyChunks.values()) {
          for (const prop of ch.props) {
            if (prop.halfW && prop.halfD) {
              const hw = prop.halfW + enemy.config.size;
              const hd = prop.halfD + enemy.config.size;
              const dx = enemy.x - prop.x;
              const dy = enemy.y - prop.y;
              if (Math.abs(dx) < hw && Math.abs(dy) < hd) {
                const ox = hw - Math.abs(dx);
                const oy = hd - Math.abs(dy);
                if (ox < oy) enemy.x += dx >= 0 ? ox : -ox;
                else enemy.y += dy >= 0 ? oy : -oy;
              }
            }
          }
        }
      }

      if (enemy.isDead && enemy.deathTimer > 0.45) {
        this.enemies.splice(i, 1);
      }
    }

    // 3D Boss Ground Telegraphs (expanding circles/rings dodgeable via Dash [Q])
    if (this.activeBoss && !this.activeBoss.isDead) {
      const distBoss = getDistance(this.player.x, this.player.y, this.activeBoss.x, this.activeBoss.y);
      this.bossTelegraphTimer -= dt;
      if (this.bossTelegraphTimer <= 0 && distBoss < 460 && this.bossTelegraphs.length < 4) {
        const isRing = Math.random() < 0.45;
        this.bossTelegraphTimer = this.activeBoss.phase >= 2 ? 2.8 : 4.1;
        const rawTgDamage = Math.round(this.activeBoss.config.damage * (isRing ? 1.25 : 1.35));
        const tgDamage = Math.max(18, Math.min(Math.round(this.player.stats.maxHp * 0.72), rawTgDamage));
        this.bossTelegraphs.push({
          id: this.nextTelegraphId++,
          kind: isRing ? 'ring' : 'circle',
          x: isRing ? this.activeBoss.x : this.player.x,
          y: isRing ? this.activeBoss.y : this.player.y,
          radius: isRing ? 145 : 78,
          innerRadius: isRing ? 58 : undefined,
          elapsed: 0,
          duration: 1.45,
          damage: tgDamage,
          color: isRing ? '#f97316' : '#ef4444',
          label: isRing ? '¡Onda del Jefe!' : '¡Impacto!',
        });
      }
    } else if (this.bossTelegraphs.length > 0 && this.enemies.every((e) => e.isDead || (!e.config.isBoss && !e.config.isMiniBoss))) {
      this.bossTelegraphs = [];
    }

    if (this.bossTelegraphs.length > 0) {
      const stepped = stepBossTelegraphs(this.bossTelegraphs, dt);
      this.bossTelegraphs = stepped.remaining;
      for (const tg of stepped.triggered) {
        this.scene3d.triggerSkillVfx('magic', tg.x, tg.y, tg.color, tg.radius);
        this.addCameraTrauma(0.32);
        const inside = isPointInsideTelegraph(this.player.x, this.player.y, tg);
        const dodging = (this.player.stats.dashTimer ?? 0) > 0;
        if (inside && !dodging) {
          const dealt = this.applyIncomingDamage(tg.damage);
          this.addFloatingText(`${tg.label} -${dealt}`, this.player.x, this.player.y - 28, '#ef4444', true);
        } else if (inside && dodging) {
          this.addFloatingText('¡ESQUIVADO!', this.player.x, this.player.y - 32, '#38bdf8', true);
        }
      }
    }

    // Update Boss Status Bar (auto-detect living boss or nearby mini-boss across all zones)
    if (!this.activeBoss || this.activeBoss.isDead) {
      const candidate =
        this.enemies
          .filter((e) => !e.isDead && (e.config.isBoss || e.config.isMiniBoss))
          .sort(
            (a, b) =>
              getDistance(this.player.x, this.player.y, a.x, a.y) -
              getDistance(this.player.x, this.player.y, b.x, b.y)
          )[0] || null;
      if (
        candidate &&
        (this.world.currentDungeonId !== 'overworld' ||
          getDistance(this.player.x, this.player.y, candidate.x, candidate.y) < 680)
      ) {
        this.activeBoss = candidate;
      } else {
        this.activeBoss = null;
      }
    }

    if (this.activeBoss && !this.activeBoss.isDead) {
      this.callbacks.onBossStatusUpdate({
        name: this.activeBoss.config.name,
        title:
          this.activeBoss.config.bossTitle ||
          (this.activeBoss.config.isMiniBoss ? 'Mini-Jefe Guardián' : 'Jefe de Mazmorra'),
        hp: this.activeBoss.hp,
        maxHp: this.activeBoss.config.maxHp,
        phase: this.activeBoss.phase,
        floor: this.world.currentFloor,
        difficulty: this.player.stats.difficulty,
        level:
          this.activeBoss.config.level ||
          this.world.currentFloor * 5 + (this.activeBoss.config.isBoss ? 10 : 4),
      });
    } else {
      this.activeBoss = null;
      this.callbacks.onBossStatusUpdate(null);
    }

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (p.fromPlayer) {
        for (let eIdx = 0; eIdx < this.enemies.length; eIdx++) {
          const enemy = this.enemies[eIdx];
          if (!enemy.isDead && getDistance(p.x, p.y, enemy.x, enemy.y) < enemy.config.size + p.radius) {
            const splashR = p.splashRadius ?? 0;
            const impactColor = p.color || '#38bdf8';
            this.scene3d.triggerSkillVfx('magic', enemy.x, enemy.y, impactColor, Math.max(58, splashR));
            if (p.isIce || p.isChill) {
              this.particles.emitFrost(enemy.x, enemy.y, 14);
              this.applyElementToEnemy(enemy, 'freeze', p.damage);
            } else if (p.isFire) {
              this.particles.emitFire(enemy.x, enemy.y, 14);
              this.applyElementToEnemy(enemy, 'burn', p.damage);
            } else {
              this.particles.emitHitSparks(enemy.x, enemy.y, 14, impactColor);
              this.applyElementToEnemy(enemy, 'shock', p.damage);
            }
            const died = enemy.takeDamage(p.damage, this.particles);
            if (p.isChill) {
              const ang = Math.atan2(enemy.y - p.y, enemy.x - p.x);
              enemy.vx = Math.cos(ang) * 140;
              enemy.vy = Math.sin(ang) * 140;
            }
            this.addFloatingText(`¡MAGIA! -${p.damage}`, enemy.x, enemy.y - 25, impactColor, true);
            if (died) this.handleEnemyKilled(enemy);

            // Elemental splash AoE on secondary nearby targets
            if (splashR > 0) {
              const splashDmg = Math.max(6, Math.round(p.damage * 0.55));
              for (const other of this.enemies) {
                if (other === enemy || other.isDead) continue;
                if (getDistance(enemy.x, enemy.y, other.x, other.y) <= splashR + other.config.size) {
                  const otherDied = other.takeDamage(splashDmg, this.particles);
                  this.addFloatingText(`-${splashDmg}`, other.x, other.y - 20, impactColor);
                  if (otherDied) this.handleEnemyKilled(other);
                }
              }
            }
            p.life = 0;
            break;
          }
        }
      } else {
        // Enemy projectile hitting player
        if (getDistance(p.x, p.y, this.player.x, this.player.y) < this.player.radius + p.radius) {
          const dealt = this.applyIncomingDamage(p.damage);
          this.addFloatingText(`-${dealt}`, this.player.x, this.player.y - 20, p.color);
          this.addCameraTrauma(0.2);

          // Web projectile slows player
          if (p.isWeb) {
            this.player.stats.speedBuffTimer = -2.5; // slow
            this.addFloatingText('¡Telaraña Ralentizadora! 🕸️', this.player.x, this.player.y - 35, '#ffffff');
          }
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    // Pickups and Pet Vacuum attraction
    const petActive = this.player.stats.activePet !== null;
    const vacuumRadius = petActive ? 160 : 42;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vx *= 0.92;
      item.vy *= 0.92;
      item.duration -= dt;
      item.floatOffset += dt * 3;

      const distToPlayer = getDistance(this.player.x, this.player.y, item.x, item.y);
      if (distToPlayer < vacuumRadius) {
        // Magnetic pull towards player/pet
        const pullAngle = Math.atan2(this.player.y - item.y, this.player.x - item.x);
        item.vx += Math.cos(pullAngle) * 380 * dt;
        item.vy += Math.sin(pullAngle) * 380 * dt;
      }

      if (distToPlayer < 28) {
        sound.playPickup();
        this.applyPickup(item);
        this.pickups.splice(i, 1);
        continue;
      }

      if (item.duration <= 0) {
        this.pickups.splice(i, 1);
      }
    }

    // 4-second interactive "Abrir cofre" channel -> opens dual-panel loot modal
    if (this.openingChest) {
      const c = this.openingChest;
      const dist = getDistance(this.player.x, this.player.y, c.x, c.y);
      if (c.isOpen || dist > 72 || this.isModalOpen || this.state !== 'playing') {
        this.cancelOpeningChest();
      } else {
        this.openingChestTimer += dt;
        const progress = Math.min(1, this.openingChestTimer / OPEN_CHEST_DURATION_SEC);
        const remainingSec = Math.max(0, OPEN_CHEST_DURATION_SEC - this.openingChestTimer);
        this.callbacks.onChestOpenProgress?.({
          chestId: c.data.id,
          progress,
          remainingSec,
        });
        if (this.openingChestTimer >= OPEN_CHEST_DURATION_SEC) {
          this.openingChest = null;
          this.openingChestTimer = 0;
          this.callbacks.onChestOpenProgress?.(null);

          const opened = c.open();
          if (opened) {
            if (this.world.currentDungeonId !== 'regional_zone') {
              if (!this.openedChestIds.includes(c.data.id)) {
                this.openedChestIds.push(c.data.id);
              }
            }
            this.player.stats.chestsOpened++;
            this.emitQuestEvent('chest_opened', 1);
            this.particles.emitLevelUp(c.x, c.y);
            sound.playChestOpen();

            const lootRoll = rollWorldChestLoot(
              c.data.lootTable || {},
              this.world.currentDungeonId,
              this.player.stats.difficulty
            );
            if (lootRoll.gold > 0) {
              this.player.stats.gold += lootRoll.gold;
              this.player.stats.totalGoldEarned = (this.player.stats.totalGoldEarned || 0) + lootRoll.gold;
              this.emitQuestEvent('gold_earned', lootRoll.gold);
            }
            const chestKey = this.getChestLootKey(c);
            this.worldChestLootMap.set(chestKey, lootRoll.slots);
            const title =
              lootRoll.tier === 'vault' || lootRoll.tier === 'boss'
                ? 'Cofre Imperial'
                : lootRoll.tier === 'rare'
                  ? 'Cofre Reforzado'
                  : 'Cofre de Botín';

            this.callbacks.onChestLoot({ gold: lootRoll.gold, wood: 0 });
            this.callbacks.onOpenLootChest?.({
              chestKey,
              title,
              slots: [...lootRoll.slots],
              gold: lootRoll.gold,
            });
            this.saveCurrentGame();
          }
        }
      }
    }

    // Floating text update
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= dt * 35;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    // Particle pool update
    this.particles.update(dt);

    // Camera follow with trauma shake
    this.updateCamera(dt);

    // Roguelite Death check
    if (this.player.stats.hp <= 0) {
      this.handlePlayerDeath();
    }

    // Periodic UI and Autosave updates
    this.uiUpdateTimer += dt;
    if (this.uiUpdateTimer >= 0.1) {
      this.uiUpdateTimer = 0;
      this.callbacks.onStatsUpdate(this.player.stats, this.world.currentDungeonId, this.world.dayTime);
    }

    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 20) {
      this.autoSaveTimer = 0;
      this.saveCurrentGame();
    }
  }

  private applyPickup(item: PickupItem) {
    switch (item.type) {
      case 'gold_coin':
        this.player.stats.gold += item.value;
        this.player.stats.totalGoldEarned = (this.player.stats.totalGoldEarned || 0) + item.value;
        this.emitQuestEvent('gold_earned', item.value);
        this.addFloatingText(`+${item.value} Oro 🪙`, this.player.x, this.player.y - 25, '#facc15');
        break;
      case 'wood_drop':
        this.grantResources({ wood: item.value }, false);
        this.addFloatingText(`+${item.value} Madera 🪵`, this.player.x, this.player.y - 25, '#d97706');
        break;
      case 'stone_drop':
        this.grantResources({ stone: item.value }, false);
        this.addFloatingText(`+${item.value} Piedra 🪨`, this.player.x, this.player.y - 25, '#94a3b8');
        break;
      case 'iron_drop':
        this.grantResources({ iron: item.value }, false);
        this.addFloatingText(`+${item.value} Hierro 🔩`, this.player.x, this.player.y - 25, '#cbd5e1');
        break;
      case 'gold_ore_drop':
        this.grantResources({ goldOre: item.value }, false);
        this.addFloatingText(`+${item.value} Mineral de Oro 🌟`, this.player.x, this.player.y - 25, '#facc15');
        break;
      case 'gem_ruby':
        this.grantResources({ ruby: item.value }, false);
        this.addFloatingText(`+${item.value} Rubí 💎`, this.player.x, this.player.y - 25, '#fb7185');
        break;
      case 'gem_sapphire':
        this.grantResources({ sapphire: item.value }, false);
        this.addFloatingText(`+${item.value} Zafiro 💎`, this.player.x, this.player.y - 25, '#60a5fa');
        break;
      case 'gem_emerald':
        this.grantResources({ emerald: item.value }, false);
        this.addFloatingText(`+${item.value} Esmeralda 💎`, this.player.x, this.player.y - 25, '#4ade80');
        break;
      case 'magic_essence':
        this.grantResources({ magicEssence: item.value }, false);
        this.addFloatingText(`+${item.value} Esencia Mágica ✨`, this.player.x, this.player.y - 25, '#c084fc');
        break;
      case 'dream_essence':
        this.grantResources({ dreamEssence: item.value }, false);
        this.addFloatingText(`+${item.value} Esencia de Sueños 🌸`, this.player.x, this.player.y - 25, '#f472b6');
        break;
      case 'diamond_drop':
        this.grantResources({ diamonds: item.value }, false);
        this.addFloatingText(`+${item.value} Diamante 💠`, this.player.x, this.player.y - 28, '#38bdf8', true);
        break;
      case 'star_drop':
        this.grantResources({ stars: item.value }, false);
        this.addFloatingText(`+${item.value} Estrella ⭐`, this.player.x, this.player.y - 28, '#fde047', true);
        break;
      case 'boss_drop': {
        const key: BossDropKey = item.bossDropKey || 'soulShard';
        const meta = BOSS_DROP_META[key];
        this.grantResources({ [key]: item.value }, false);
        this.addFloatingText(`+${item.value} ${meta.name} ${meta.icon}`, this.player.x, this.player.y - 34, meta.color, true);
        break;
      }
      case 'fish_drop':
        this.grantResources({ fish: item.value }, false);
        this.addFloatingText(`+${item.value} Pez 🐟`, this.player.x, this.player.y - 25, '#38bdf8');
        break;
      case 'health_potion':
        this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + item.value);
        this.particles.emitHeal(this.player.x, this.player.y);
        this.addFloatingText(`+${item.value} HP ❤️`, this.player.x, this.player.y - 25, '#4ade80');
        break;
      case 'mana_potion':
        this.player.stats.mp = Math.min(this.player.stats.maxMp, this.player.stats.mp + item.value);
        this.particles.emitFrost(this.player.x, this.player.y, 8);
        this.addFloatingText(`+${item.value} MP 💙`, this.player.x, this.player.y - 25, '#38bdf8');
        break;
      case 'wind_boots':
        this.player.stats.speedBuffTimer = item.value;
        this.addFloatingText(`¡Botas de Viento! 🥾⚡`, this.player.x, this.player.y - 25, '#38bdf8');
        break;
      case 'bark_shield':
        this.player.stats.shield = Math.min(this.player.stats.maxShield, this.player.stats.shield + item.value);
        this.addFloatingText(`+${item.value} Escudo 🛡️`, this.player.x, this.player.y - 25, '#60a5fa');
        break;
      case 'attack_speed':
        this.player.stats.attackBuffTimer = item.value;
        this.addFloatingText(`¡Afilador Rápido! ⚔️`, this.player.x, this.player.y - 25, '#fbbf24');
        break;
    }
  }

  private applyChestLoot(loot: any) {
    this.player.stats.gold += loot.gold;
    this.player.stats.totalGoldEarned = (this.player.stats.totalGoldEarned || 0) + loot.gold;
    const bonusDiamonds = loot.diamonds !== undefined ? loot.diamonds : loot.gems ? Math.max(1, Math.floor(loot.gems / 2)) : 1;
    const bonusStars = loot.stars !== undefined ? loot.stars : loot.gold >= 150 ? 2 : 1;
    const chestBundle: ResourceBundle = {
      wood: loot.wood || 0,
      stone: loot.stone || 0,
      coal: loot.coal || 0,
      ironOre: loot.ironOre || 0,
      iron: loot.iron || 0,
      goldOre: loot.goldOre || 0,
      magicEssence: loot.magicEssence || 0,
      dreamEssence: loot.dreamEssence || 0,
      leather: loot.leather || 0,
      fiber: loot.fiber || 0,
      scrap: loot.scrap || 0,
      ruby: loot.gems || 0,
      sapphire: loot.gems ? Math.max(1, Math.floor(loot.gems / 2)) : 0,
      diamonds: bonusDiamonds,
      stars: bonusStars,
    };
    this.grantResources(chestBundle, false);
    if (loot.gold > 0) this.emitQuestEvent('gold_earned', loot.gold);

    let swordName = '';
    let artifactName = '';

    if (loot.swordId) {
      const sw = SWORDS_DATABASE.find(s => s.id === loot.swordId);
      if (sw) {
        swordName = sw.name;
        this.addItemToInventory({
          id: `loot_${Date.now()}`,
          itemId: sw.id,
          name: sw.name,
          type: 'sword',
          icon: '🗡️',
          count: 1,
          maxStack: 1,
          description: sw.description,
          swordData: sw
        });
      }
    }

    if (loot.artifactId) {
      const art = ARTIFACTS_DATABASE[loot.artifactId as keyof typeof ARTIFACTS_DATABASE];
      if (art) {
        artifactName = art.name;
        this.addItemToInventory({
          id: `loot_art_${Date.now()}`,
          itemId: art.id,
          name: art.name,
          type: 'artifact',
          icon: art.icon,
          count: 1,
          maxStack: 1,
          description: art.description,
          artifactData: art
        });
      }
    }

    this.callbacks.onChestLoot({
      gold: loot.gold,
      wood: loot.wood,
      swordName,
      artifactName
    });
    this.saveCurrentGame();
  }

  public addItemToInventory(item: InventorySlot): boolean {
    const cap = getBackpackCapacity(this.player.stats.backpackLevel ?? 0);
    this.inventory = ensureSlotLength(this.inventory, cap);

    if (item.maxStack > 1) {
      for (let i = 0; i < cap; i++) {
        const slot = this.inventory[i];
        if (slot && slot.itemId === item.itemId && slot.count < slot.maxStack) {
          slot.count = Math.min(slot.maxStack, slot.count + item.count);
          this.callbacks.onInventoryUpdate([...this.inventory]);
          return true;
        }
      }
    }

    for (let i = 0; i < cap; i++) {
      if (this.inventory[i] === null) {
        this.inventory[i] = item;
        this.callbacks.onInventoryUpdate([...this.inventory]);
        return true;
      }
    }

    this.addFloatingText('¡Mochila llena! Guarda en Cofre de Base', this.player.x, this.player.y - 44, '#f87171', true);
    return false;
  }

  private spawnOverworldEnemy() {
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = 420 + Math.random() * 180;
    const sx = this.player.x + Math.cos(angle) * spawnDist;
    const sy = this.player.y + Math.sin(angle) * spawnDist;

    // Expanded safe zone around Aldea Esmeralda spawn village so new players never get overwhelmed!
    if (getDistance(sx, sy, 600, 600) < 420) return;

    const diff = this.player.stats.difficulty;
    if (this.world.isNight) {
      const rand = Math.random();
      if (rand < 0.5) {
        this.enemies.push(new Enemy(Math.random(), sx, sy, applyDifficultyToEnemy({
          type: 'zombie',
          name: 'Zombi Nocturno',
          hp: 58,
          maxHp: 58,
          damage: 8,
          speed: 58,
          color: '#15803d',
          size: 16,
          level: 3,
          xpValue: 44,
          goldDrop: 24,
          woodDrop: 0,
          behavior: 'chase',
          attackRange: 24,
          attackCooldown: 1.8
        }, diff)));
      } else {
        this.enemies.push(new Enemy(Math.random(), sx, sy, applyDifficultyToEnemy({
          type: 'skeleton',
          name: 'Esqueleto Errante',
          hp: 52,
          maxHp: 52,
          damage: 9,
          speed: 70,
          color: '#cbd5e1',
          size: 15,
          level: 3,
          xpValue: 40,
          goldDrop: 20,
          woodDrop: 0,
          behavior: 'chase',
          attackRange: 24,
          attackCooldown: 1.7
        }, diff)));
      }
    } else {
      const isWolf = Math.random() > 0.65;
      if (isWolf) {
        this.enemies.push(new Enemy(Math.random(), sx, sy, applyDifficultyToEnemy({
          type: 'forest_wolf',
          name: 'Lobo de Bosque',
          hp: 46,
          maxHp: 46,
          damage: 6,
          speed: 96,
          color: '#71717a',
          size: 15,
          level: 2,
          xpValue: 34,
          goldDrop: 16,
          woodDrop: 0,
          behavior: 'dash',
          attackRange: 25,
          attackCooldown: 1.9
        }, diff)));
      } else {
        this.enemies.push(new Enemy(Math.random(), sx, sy, applyDifficultyToEnemy({
          type: 'forest_slime',
          name: 'Slime de Bosque',
          hp: 34,
          maxHp: 34,
          damage: 4,
          speed: 58,
          color: '#22c55e',
          size: 14,
          level: 1,
          xpValue: 26,
          goldDrop: 14,
          woodDrop: 0,
          behavior: 'chase',
          attackRange: 22,
          attackCooldown: 1.6
        }, diff)));
      }
    }
  }

  private spawnDungeonEnemies(room: any) {
    this.enemies = [];
    if (!room) return;
    for (let i = 0; i < room.enemySpawns.length; i++) {
      const sp = room.enemySpawns[i];
      this.enemies.push(new Enemy(Math.random(), sp.x, sp.y, sp.type));
    }
    if (room.bossSpawn) {
      const boss = new Enemy(Math.random(), room.bossSpawn.x, room.bossSpawn.y, room.bossSpawn.config);
      this.enemies.push(boss);
      this.activeBoss = boss;
    }
  }

  private updateCamera(dt: number) {
    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.8);
    }
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;
  }

  public saveCurrentGame() {
    if (!this.settings.autoSaveEnabled) return;
    const existing = loadGame();
    saveGame({
      stats: this.player.stats,
      inventory: this.inventory,
      openedChestIds: this.openedChestIds,
      clearedDungeons: this.player.stats.dungeonsCleared,
      redeemedCodes: existing.redeemedCodes || [],
      lastDailyClaimTime: existing.lastDailyClaimTime || 0,
      dailyStreak: existing.dailyStreak || 1,
      mails: existing.mails || [],
      quests: this.quests,
      savedAt: Date.now()
    });
  }

  public forceSaveNow(): boolean {
    const existing = loadGame();
    return saveGame({
      stats: this.player.stats,
      inventory: this.inventory,
      openedChestIds: this.openedChestIds,
      clearedDungeons: this.player.stats.dungeonsCleared,
      redeemedCodes: existing.redeemedCodes || [],
      lastDailyClaimTime: existing.lastDailyClaimTime || 0,
      dailyStreak: existing.dailyStreak || 1,
      mails: existing.mails || [],
      quests: this.quests,
      savedAt: Date.now()
    });
  }

  private getTutorialWorldTarget(): { x: number; y: number } | null {
    const prologue = this.player.stats.prologue;
    if (!prologue || prologue.completed || prologue.skipped) return null;
    const step = getActiveTutorialStep(prologue);
    if (!step || !step.worldTargetKind) return null;

    if (step.worldTargetKind === 'resource') {
      let best: { x: number; y: number } | null = null;
      let bestD = Infinity;
      for (const tree of this.world.trees) {
        if (tree.isFelled) continue;
        const d = getDistance(this.player.x, this.player.y, tree.x, tree.y);
        if (d < bestD) {
          bestD = d;
          best = { x: tree.x, y: tree.y };
        }
      }
      for (const vein of this.world.oreVeins) {
        if (vein.isMined) continue;
        const d = getDistance(this.player.x, this.player.y, vein.x, vein.y);
        if (d < bestD) {
          bestD = d;
          best = { x: vein.x, y: vein.y };
        }
      }
      return best;
    }

    if (step.worldTargetKind === 'enemy') {
      let best: { x: number; y: number } | null = null;
      let bestD = Infinity;
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.config.isPassiveAnimal) continue;
        const d = getDistance(this.player.x, this.player.y, e.x, e.y);
        if (d < bestD) {
          bestD = d;
          best = { x: e.x, y: e.y };
        }
      }
      return best;
    }

    if (step.worldTargetKind === 'guide') {
      const aurelio = this.world.npcs.find((n) => n.id === 'npc_aurelio');
      return aurelio ? { x: aurelio.x, y: aurelio.y } : null;
    }

    if (step.worldTargetKind === 'portal') {
      const lava = this.world.portals.find((p) => p.id === 'lava') || this.world.portals[0];
      return lava ? { x: lava.x, y: lava.y } : null;
    }

    return null;
  }

  private updateAdaptiveAudio(dt: number) {
    const hasBoss = this.enemies.some((e) => e.hp > 0 && e.config.isBoss);
    const theme = hasBoss
      ? 'boss'
      : this.world.currentDungeonId === 'overworld' || this.world.currentDungeonId === 'house_interior' || this.world.currentDungeonId === 'survival_base'
        ? 'village'
        : this.world.currentDungeonId === 'regional_zone'
          ? 'forest'
          : 'dungeon';
    if (theme !== this.lastMusicTheme) {
      this.lastMusicTheme = theme;
      sound.setMusicTheme(theme);
    }
    const desiredTrack =
      this.world.currentDungeonId === 'regional_zone' && this.world.currentRegionalBlueprint
        ? this.world.currentRegionalBlueprint.audioTrackUrl
        : hasBoss
          ? '/audio/packs/theme_raid_combat.wav'
          : this.world.currentDungeonId === 'survival_base'
            ? '/audio/packs/theme_base_hearth.wav'
            : this.world.currentDungeonId === 'overworld' || this.world.currentDungeonId === 'house_interior'
              ? '/audio/packs/theme_forest_valley.wav'
              : '/audio/packs/theme_cliffs_mine.wav';
    if (desiredTrack !== this.lastTrackUrl) {
      this.lastTrackUrl = desiredTrack;
      sound.playTrackUrl(desiredTrack);
    }
    sound.setMusicVolumeScale(this.state === 'playing' && !this.isModalOpen ? 1 : 0.35);

    if (this.state === 'playing' && !this.isModalOpen) {
      const speed = Math.hypot(this.player.vx, this.player.vy);
      if (speed > 28) {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = 0.34;
          sound.playFootstep();
        }
      }
    }
  }

  private render() {
    this.updateAdaptiveAudio(this.lastDt);
    this.scene3d.syncAndRender(
      this.lastDt,
      this.state,
      this.world,
      this.player,
      this.enemies,
      this.pickups,
      this.projectiles,
      this.particles,
      this.floatingTexts,
      this.cameraTrauma,
      this.activeWorldEvent,
      this.getTutorialWorldTarget(),
      this.bossTelegraphs,
      this.weatherState,
      this.openBaseDoorIds
    );
  }
}

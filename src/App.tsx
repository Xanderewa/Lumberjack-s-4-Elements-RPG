import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/engine';
import { 
  GameMode, 
  DungeonId, 
  PlayerStats, 
  InventorySlot, 
  SystemMail, 
  CharacterAppearance, 
  BossStatusInfo,
  PlayerClass,
  SwordItem,
  AxeTier,
  PickaxeTier,
  FishingRodTier,
  ArmorItem,
  ArtifactItem,
  DifficultyMode,
  ElementType,
  NpcEntity,
  QuestsState,
  SaveData,
  WaypointTarget,
  WorldEventState,
  NearbyInteractable,
  BossDropKey,
  CraftingStationMode,
  GachaPullResult,
  PortalTransitionState,
  BaseStructure,
  BaseStructureKind,
} from './game/types';
import { HUD } from './components/HUD';
import { VirtualControls } from './components/VirtualControls';
import { InventoryModal } from './components/InventoryModal';
import { CraftingModal } from './components/CraftingModal';
import { ShopModal } from './components/ShopModal';
import { CharacterModal } from './components/CharacterModal';
import { MailboxModal } from './components/MailboxModal';
import { QuestsModal } from './components/QuestsModal';
import { NpcModal } from './components/NpcModal';
import { ProfileModal } from './components/ProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { ContinentMapModal } from './components/ContinentMapModal';
import { GachaModal } from './components/GachaModal';
import { GameModals } from './components/GameModals';
import { StartupLoadingScreen, PortalLoadingOverlay } from './components/LoadingScreen';
import { PrologueStoryModal, PrologueTracker } from './components/PrologueOverlay';
import { GuideModal } from './components/GuideModal';
import { TutorialSpotlight } from './components/TutorialSpotlight';
import { BaseBuilderBar } from './components/BaseBuilderBar';
import { RegionalMapModal } from './components/RegionalMapModal';
import { StorageChestModal } from './components/StorageChestModal';
import { CookingModal } from './components/CookingModal';
import { BestiaryModal } from './components/BestiaryModal';
import { EnchantModal } from './components/EnchantModal';
import { GuildModal } from './components/GuildModal';
import { sound } from './game/sound';
import {
  BASE_STRUCTURE_DEFS,
  canAffordStructureCost,
  canPlaceStructure,
  getDemolishRefund,
  getStructureMaxHp,
  getStructureUpgradeCost,
  hasBaseStation,
  moveStructureInBase,
  snapToBaseGrid,
} from './game/survivalBase';
import {
  EssentialRecipe,
  SmeltingRecipe,
  canStartSmelt,
  collectCompletedSmeltJobs,
  createFurnaceJob,
  getBackpackCapacity,
} from './game/smelting';
import {
  MAX_ENERGY,
  RegionalZone,
  canTravelToZone,
  computeEnergyRegen,
} from './game/regionalMap';
import { 
  SWORDS_DATABASE, 
  ARMORS_DATABASE,
  AXE_TIERS, 
  PICKAXE_TIERS,
  ARTIFACTS_DATABASE, 
  PROMO_CODES, 
  DAILY_REWARDS, 
  allocateStat,
  deductForgeCostFromStats,
} from './game/rules';
import {
  MAX_GEAR_UPGRADE_LEVEL,
  PortalAccessResult,
  calculateArmorUpgradeBonus,
  checkPortalAccess,
  getGearUpgradeCost,
} from './game/prologue';
import {
  loadGame,
  saveGame,
  resetGameSave,
  createInitialStats,
  createInitialInventory,
  INITIAL_MAILS
} from './game/storage';
import {
  claimElementMilestone,
  claimQuestReward,
  createInitialQuestsState,
  ensureQuestResets,
} from './game/quests';
import {
  ControlsLayout,
  DEFAULT_CONTROLS_LAYOUT,
  GameSettings,
  loadSettings,
  saveSettings,
} from './game/settings';
import { InfernalBiome } from './game/infernalChunks';
import { performGachaPull, exchangeGoldForShards } from './game/gacha';
import {
  ItemRarity,
  MAX_DURABILITY,
  SkillId,
  ToolKey,
  canAffordRepair,
  getArmorDurability,
  getRepairCost,
  getSkillDef,
  getToolDurability,
  getWeaponDurability,
  unlockSkillInStats,
  upgradeSkillInStats,
} from './game/progression';
import {
  ArmorSlot,
  CarpentryRecipe,
  DyeCraftRecipe,
  PotionRecipe,
  REPAIR_BENCH_DISCOUNT,
  RecyclingRecipe,
  craftArmorPieceInStats,
  equipArmorPieceInStats,
  getArmorPieceById,
  getArmorPieceDurability,
  unequipArmorPieceInStats,
  unequipArmorPieceToBackpack,
  unlockEquipmentFromSlots,
} from './game/equipmentData';
import {
  DYE_OPTIONS,
  DyeOption,
  ResourceBundle,
  consumeResourceFromInventory,
  countOccupiedSlots,
  depositAllToChest,
  getChestCapacityForKind,
  getSalvageYieldForSlot,
  grantResourceBundle,
  isStorageStructureKind,
  resolveChestSlots,
  sortAndMergeSlots,
  spendResourceBundle,
  splitInventorySlotStack,
  syncStatsResourcesFromInventory,
  takeAllFromChest,
  transferSlotWithStackMerge,
  updateChestSlotsInStats,
} from './game/resourceInventory';
import { applySupremeTestCode, isSupremeTestCode } from './game/supremeCode';
import { setupAndroidLifecycle } from './utils/androidBridge';

interface UnifiedCostInput {
  wood?: number;
  stone?: number;
  coal?: number;
  ironOre?: number;
  goldOre?: number;
  iron?: number;
  planks?: number;
  scrap?: number;
  leather?: number;
  fiber?: number;
  gold?: number;
  gems?: number;
  essence?: number;
  magicEssence?: number;
  dreamEssence?: number;
  diamonds?: number;
  stars?: number;
  fish?: number;
  bossDrop?: { key: BossDropKey; count: number };
}

function spendUnifiedCost(
  baseStats: PlayerStats,
  baseInv: (InventorySlot | null)[],
  cost?: UnifiedCostInput
): { ok: boolean; stats: PlayerStats; inventory: (InventorySlot | null)[] } {
  if (!cost) return { ok: true, stats: baseStats, inventory: baseInv };
  const goldNeed = Math.max(0, Math.floor(cost.gold || 0));
  if ((baseStats.gold || 0) < goldNeed) {
    return { ok: false, stats: baseStats, inventory: baseInv };
  }
  if (cost.bossDrop) {
    const ownedDrop = baseStats.bossDrops?.[cost.bossDrop.key] || 0;
    if (ownedDrop < cost.bossDrop.count) {
      return { ok: false, stats: baseStats, inventory: baseInv };
    }
  }
  const bundle: ResourceBundle = {
    wood: cost.wood,
    stone: cost.stone,
    coal: cost.coal,
    ironOre: cost.ironOre,
    goldOre: cost.goldOre,
    iron: cost.iron,
    planks: cost.planks,
    scrap: cost.scrap,
    leather: cost.leather,
    fiber: cost.fiber,
    gems: cost.gems,
    magicEssence: (cost.essence || 0) + (cost.magicEssence || 0),
    dreamEssence: cost.dreamEssence,
    diamonds: cost.diamonds,
    stars: cost.stars,
    fish: cost.fish,
  };
  const cap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
  const res = spendResourceBundle(baseStats, baseInv, bundle, cap);
  if (!res.success) {
    return { ok: false, stats: baseStats, inventory: baseInv };
  }
  const nextDrops = { ...(res.stats.bossDrops || baseStats.bossDrops) };
  if (cost.bossDrop) {
    nextDrops[cost.bossDrop.key] = Math.max(0, (nextDrops[cost.bossDrop.key] || 0) - cost.bossDrop.count);
  }
  const nextStats: PlayerStats = {
    ...res.stats,
    gold: Math.max(0, res.stats.gold - goldNeed),
    bossDrops: nextDrops,
  };
  return { ok: true, stats: nextStats, inventory: res.inventory };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // Load initial persistent data
  const initialSave = loadGame();

  const [gameState, setGameState] = useState<GameMode>('title');
  const [currentDungeon, setCurrentDungeon] = useState<DungeonId>('overworld');
  const [currentFloor, setCurrentFloor] = useState<number>(1);
  const [dayTime, setDayTime] = useState<number>(0.2);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isMusicMuted, setIsMusicMuted] = useState<boolean>(() => sound.isMusicMuted);
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number }>({ x: 600, y: 600 });
  const [playerFacing, setPlayerFacing] = useState<number>(-Math.PI / 2);

  // Settings & Performance State
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [liveFps, setLiveFps] = useState<number | null>(null);
  const [isEditingControls, setIsEditingControls] = useState<boolean>(false);
  const [infernalStatus, setInfernalStatus] = useState<{
    biome: InfernalBiome;
    loadedChunks: number;
    cx: number;
    cy: number;
  } | null>(null);
  const [showRotateHint, setShowRotateHint] = useState<boolean>(false);
  const [dismissRotateHint, setDismissRotateHint] = useState<boolean>(false);

  // RPG Systems State
  const [stats, setStats] = useState<PlayerStats>(initialSave.stats || createInitialStats());
  const [inventory, setInventory] = useState<(InventorySlot | null)[]>(initialSave.inventory || createInitialInventory());
  const [quests, setQuests] = useState<QuestsState>(ensureQuestResets(initialSave.quests || createInitialQuestsState()));
  const [mails, setMails] = useState<SystemMail[]>(initialSave.mails && initialSave.mails.length > 0 ? initialSave.mails : INITIAL_MAILS);
  const [redeemedCodes, setRedeemedCodes] = useState<string[]>(initialSave.redeemedCodes || []);
  const [dailyStreak, setDailyStreak] = useState<number>(initialSave.dailyStreak || 1);
  const [lastDailyClaimTime, setLastDailyClaimTime] = useState<number>(initialSave.lastDailyClaimTime || 0);

  // Roguelite, Boss, World Event & NPC State
  const [activeBoss, setActiveBoss] = useState<BossStatusInfo | null>(null);
  const [nearbyNpc, setNearbyNpc] = useState<NpcEntity | null>(null);
  const [nearbyInteractable, setNearbyInteractable] = useState<NearbyInteractable | null>(null);
  const [activeEvent, setActiveEvent] = useState<WorldEventState | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcEntity | null>(null);
  const [claimedBlessings, setClaimedBlessings] = useState<string[]>([]);
  const [fallenInfo, setFallenInfo] = useState<{ lostGold: number; lostXp: number; respawnHp: number } | null>(null);
  const [activeTool, setActiveTool] = useState<'sword' | 'axe' | 'pickaxe' | 'fishing_rod'>('sword');
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'close'>('iso');

  // Modals state
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isCraftingOpen, setIsCraftingOpen] = useState(false);
  const [stationMode, setStationMode] = useState<CraftingStationMode>('pocket');
  const [craftingInitialTab, setCraftingInitialTab] = useState<
    | 'recipes'
    | 'furnace'
    | 'carpentry'
    | 'recycler'
    | 'repair'
    | 'storage'
    | 'swords'
    | 'tools'
    | 'gear'
    | 'alchemy'
    | undefined
  >(undefined);
  const [craftingOpenKey, setCraftingOpenKey] = useState(0);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isCharacterOpen, setIsCharacterOpen] = useState(false);
  const [isMailboxOpen, setIsMailboxOpen] = useState(false);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isRegionalMapOpen, setIsRegionalMapOpen] = useState(false);
  const [isBuildMode, setIsBuildMode] = useState(false);
  const [buildKind, setBuildKind] = useState<BaseStructureKind>('wall');
  const [buildRotation, setBuildRotation] = useState(0);
  const [movingStructureId, setMovingStructureId] = useState<string | null>(null);
  const [buildTargetPx, setBuildTargetPx] = useState<{ x: number; y: number } | null>(null);
  const [buildTargetValid, setBuildTargetValid] = useState<boolean>(true);
  const buildTargetRef = useRef<{ x: number; y: number } | null>(null);
  const [isGachaOpen, setIsGachaOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isStorageOpen, setIsStorageOpen] = useState(false);
  const [isCookingOpen, setIsCookingOpen] = useState(false);
  const [cookingMode, setCookingMode] = useState<'campfire' | 'bed'>('campfire');
  const [isBestiaryOpen, setIsBestiaryOpen] = useState(false);
  const [isEnchantOpen, setIsEnchantOpen] = useState(false);
  const [isGuildOpen, setIsGuildOpen] = useState(false);
  const [weatherInfo, setWeatherInfo] = useState<{ kind: string; icon: string; label: string; color: string } | null>(null);
  const [comboLabel, setComboLabel] = useState<string | null>(null);
  const [activeChestId, setActiveChestId] = useState<string>('base_st_chest');
  const [activeChestKind, setActiveChestKind] = useState<BaseStructureKind>('storage_chest');
  const [chestOpenProgress, setChestOpenProgress] = useState<{
    chestId: number;
    progress: number;
    remainingSec: number;
  } | null>(null);
  const [lootChest, setLootChest] = useState<{
    chestKey: string;
    title: string;
    slots: (InventorySlot | null)[];
    gold: number;
  } | null>(null);
  const [waypoint, setWaypoint] = useState<WaypointTarget | null>(null);

  // Toast banner & Loading / Prologue / Portal Lock state
  const [lootToast, setLootToast] = useState<{ text: string } | null>(null);
  const [bootDone, setBootDone] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });
  const [bootProgress, setBootProgress] = useState<number>(12);
  const [bootStage, setBootStage] = useState<string>('Inicializando motor 3D...');
  const [portalTransition, setPortalTransition] = useState<PortalTransitionState | null>(null);
  const [portalLockWarning, setPortalLockWarning] = useState<PortalAccessResult | null>(null);
  const [isPrologueStoryOpen, setIsPrologueStoryOpen] = useState<boolean>(false);
  const portalLockTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setLootToast({ text });
    setTimeout(() => setLootToast(null), 3800);
  }, []);

  const showPortalLockBanner = useCallback((access: PortalAccessResult) => {
    setPortalLockWarning(access);
    if (portalLockTimerRef.current !== null) {
      window.clearTimeout(portalLockTimerRef.current);
    }
    portalLockTimerRef.current = window.setTimeout(() => {
      setPortalLockWarning(null);
      portalLockTimerRef.current = null;
    }, 4500);
  }, []);

  // Startup loading sequence with progress and survival/forging tips
  useEffect(() => {
    if (bootDone) return;
    const t1 = window.setTimeout(() => {
      setBootProgress(28);
      setBootStage('Cargando arte del campamento y portales...');
    }, 180);
    const t2 = window.setTimeout(() => {
      setBootProgress(52);
      setBootStage('Preparando las 10 skins ilustradas de héroes...');
    }, 420);
    const t3 = window.setTimeout(() => {
      setBootProgress(74);
      setBootStage('Construyendo texturas PBR y entorno 3D de Zan Dur...');
    }, 680);
    const t4 = window.setTimeout(() => {
      setBootProgress(92);
      setBootStage('Afinando música imperial, forja y árbol de habilidades...');
    }, 920);
    const t5 = window.setTimeout(() => {
      setBootProgress(100);
      setBootStage('¡Listo para entrar en Zan Dur!');
      setBootDone(true);
    }, 1160);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [bootDone]);

  // Subtle non-blocking portrait-mode rotate suggestion on narrow vertical phones
  useEffect(() => {
    const checkOrientation = () => {
      setShowRotateHint(window.innerWidth < 680 && window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Auto-save helper
  const persistState = useCallback((
    currentStats: PlayerStats,
    currInv: (InventorySlot | null)[],
    currMails: SystemMail[],
    currCodes: string[],
    streak: number,
    lastDaily: number,
    currQuests?: QuestsState
  ) => {
    saveGame({
      stats: currentStats,
      inventory: currInv,
      openedChestIds: engineRef.current ? engineRef.current.openedChestIds : [],
      clearedDungeons: currentStats.dungeonsCleared,
      redeemedCodes: currCodes,
      lastDailyClaimTime: lastDaily,
      dailyStreak: streak,
      mails: currMails,
      quests: currQuests || engineRef.current?.quests || quests,
      savedAt: Date.now()
    });
  }, [quests]);

  // Sync engine modal state so sim pauses when any modal or control editor is open
  const anyModalOpen =
    isInventoryOpen ||
    isCraftingOpen ||
    isShopOpen ||
    isCharacterOpen ||
    isMailboxOpen ||
    isQuestsOpen ||
    isProfileOpen ||
    isSettingsOpen ||
    isMapOpen ||
    isRegionalMapOpen ||
    isGachaOpen ||
    isGuideOpen ||
    isStorageOpen ||
    isCookingOpen ||
    isBestiaryOpen ||
    isEnchantOpen ||
    isGuildOpen ||
    lootChest !== null ||
    isPrologueStoryOpen ||
    isEditingControls ||
    activeNpc !== null;

  const closeAllModals = useCallback(() => {
    setIsInventoryOpen(false);
    setIsCraftingOpen(false);
    setIsShopOpen(false);
    setIsCharacterOpen(false);
    setIsMailboxOpen(false);
    setIsQuestsOpen(false);
    setIsProfileOpen(false);
    setIsSettingsOpen(false);
    setIsMapOpen(false);
    setIsRegionalMapOpen(false);
    setIsGachaOpen(false);
    setIsGuideOpen(false);
    setIsStorageOpen(false);
    setIsCookingOpen(false);
    setIsBestiaryOpen(false);
    setIsEnchantOpen(false);
    setIsGuildOpen(false);
    setLootChest(null);
    setIsPrologueStoryOpen(false);
    setIsEditingControls(false);
    setActiveNpc(null);
  }, []);

  const androidContextRef = useRef({ anyModalOpen, gameState });
  androidContextRef.current = { anyModalOpen, gameState };

  useEffect(() => {
    const cleanupAndroid = setupAndroidLifecycle({
      getContext: () => androidContextRef.current,
      onCloseModals: closeAllModals,
      onPauseGame: () => {
        if (engineRef.current && androidContextRef.current.gameState === 'playing') {
          engineRef.current.setGameState('paused');
        }
      },
      onResumeGame: () => {
        if (engineRef.current && androidContextRef.current.gameState === 'paused') {
          engineRef.current.setGameState('playing');
        }
      },
      onBackgroundSave: () => {
        if (engineRef.current) {
          engineRef.current.forceSaveNow();
        }
      },
    });

    const unlockAudio = () => {
      sound.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
    window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });

    return () => {
      cleanupAndroid();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, [closeAllModals]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.isModalOpen = anyModalOpen;
      if (anyModalOpen && settings.autoSaveEnabled) {
        persistState(stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
      }
    }
  }, [anyModalOpen, persistState, stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, settings.autoSaveEnabled]);

  // Settings Handlers
  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    if (engineRef.current) {
      engineRef.current.applySettings(next);
    }
  }, []);

  const handleControlsLayoutChange = useCallback((nextLayout: ControlsLayout) => {
    setSettings((prev) => {
      const updated = { ...prev, controlsLayout: nextLayout };
      saveSettings(updated);
      return updated;
    });
  }, []);

  // Sync audio volume sliders immediately on boot
  useEffect(() => {
    sound.setVolumes({
      master: settings.soundVolume,
      music: settings.musicVolume ?? 0.85,
      sfx: settings.sfxVolume ?? 0.92,
    });
  }, [settings.soundVolume, settings.musicVolume, settings.sfxVolume]);

  // Keep 3D build placement ghost & tactical tap-to-place raycasting synced while Build Mode is active in 30x30 Survival Base
  useEffect(() => {
    const active = isBuildMode && currentDungeon === 'survival_base' && gameState === 'playing';
    const eng = engineRef.current;
    if (!active) {
      if (eng) {
        eng.setBuildMode(false);
        eng.onBuildHover = undefined;
        eng.onBuildTap = undefined;
        eng.setBuildGhost(null);
      }
      buildTargetRef.current = null;
      setBuildTargetPx(null);
      setBuildTargetValid(true);
      if (currentDungeon !== 'survival_base' || !isBuildMode) setMovingStructureId(null);
      return;
    }

    const syncGhostAt = (pt: { x: number; y: number }) => {
      const e = engineRef.current;
      if (!e) return { ok: false, snap: snapToBaseGrid(pt.x, pt.y) };
      const snap = snapToBaseGrid(pt.x, pt.y);
      const list = e.player.stats.baseStructures || [];
      const movingTarget = movingStructureId ? list.find((s) => s.id === movingStructureId) : null;
      const ghostKind = movingTarget ? movingTarget.kind : buildKind;
      const check = canPlaceStructure(list, snap.gx, snap.gy, ghostKind, {
        enforcePlotBounds: true,
        ignoreStructureId: movingTarget?.id,
      });
      setBuildTargetValid(check.ok);
      e.setBuildGhost({ kind: ghostKind, x: snap.x, y: snap.y, valid: check.ok, rotation: buildRotation });
      return { ok: check.ok, snap };
    };

    const updateGhost = () => {
      const e = engineRef.current;
      if (!e) return;
      const pt = buildTargetRef.current || e.getPlayerPlacementPoint();
      syncGhostAt(pt);
    };

    if (eng) {
      eng.setBuildMode(true);
      eng.onBuildHover = (px) => {
        buildTargetRef.current = px;
        setBuildTargetPx(px);
        syncGhostAt(px);
      };
      eng.onBuildTap = (px) => {
        const prev = buildTargetRef.current;
        const prevSnap = prev ? snapToBaseGrid(prev.x, prev.y) : null;
        const nextSnap = snapToBaseGrid(px.x, px.y);
        buildTargetRef.current = px;
        setBuildTargetPx(px);
        const res = syncGhostAt(px);
        // Second tap on the same targeted cell places/confirms immediately without moving the hero
        if (prevSnap && prevSnap.gx === nextSnap.gx && prevSnap.gy === nextSnap.gy && res.ok) {
          if (movingStructureId) {
            window.dispatchEvent(new CustomEvent('zandur_build_confirm'));
          } else {
            window.dispatchEvent(new CustomEvent('zandur_build_confirm'));
          }
        }
      };
    }

    updateGhost();
    const id = window.setInterval(updateGhost, 120);
    return () => {
      window.clearInterval(id);
      const e = engineRef.current;
      if (e) {
        e.setBuildMode(false);
        e.onBuildHover = undefined;
        e.onBuildTap = undefined;
        e.setBuildGhost(null);
      }
    };
  }, [isBuildMode, buildKind, buildRotation, movingStructureId, currentDungeon, gameState]);

  const applyStatsSync = useCallback((next: PlayerStats, nextInv?: (InventorySlot | null)[]) => {
    if (engineRef.current) {
      engineRef.current.player.stats = next;
      if (nextInv) engineRef.current.inventory = nextInv;
      engineRef.current.forceSaveNow();
    } else {
      persistState(next, nextInv || inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, quests);
    }
    setStats({ ...next });
    if (nextInv) setInventory([...nextInv]);
  }, [persistState, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, quests]);

  const handlePlaceStructure = useCallback((kindOverride?: BaseStructureKind, ptOverride?: { x: number; y: number }) => {
    const eng = engineRef.current;
    const baseStats = eng ? eng.player.stats : stats;
    const baseInv = eng ? eng.inventory : inventory;
    const kind = kindOverride || buildKind;
    const def = BASE_STRUCTURE_DEFS[kind];
    const pool = {
      wood: baseStats.wood,
      stone: baseStats.stone,
      iron: baseStats.iron,
      coal: baseStats.coal ?? 0,
      gold: baseStats.gold,
    };
    if (!canAffordStructureCost(pool, def.buildCost)) {
      sound.playEnergyError();
      showToast(`Faltan recursos para construir ${def.name}.`);
      return false;
    }
    const pt = ptOverride || buildTargetRef.current || (eng ? eng.getPlayerPlacementPoint() : { x: playerPos.x + 48, y: playerPos.y });
    const snap = snapToBaseGrid(pt.x, pt.y);
    const list = [...(baseStats.baseStructures || [])];
    const check = canPlaceStructure(list, snap.gx, snap.gy, kind, { enforcePlotBounds: true });
    if (!check.ok) {
      sound.playEnergyError();
      showToast(check.reason || 'Casilla ocupada.');
      return false;
    }
    const spent = spendUnifiedCost(baseStats, baseInv, def.buildCost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast(`Faltan recursos para construir ${def.name}.`);
      return false;
    }
    const maxHp = getStructureMaxHp(kind, 1);
    const newStruct: BaseStructure = {
      id: `bs_${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind,
      tier: 1,
      gx: snap.gx,
      gy: snap.gy,
      x: snap.x,
      y: snap.y,
      rotation: buildRotation,
      hp: maxHp,
      maxHp,
    };
    const nextStats: PlayerStats = {
      ...spent.stats,
      itemsCrafted: (spent.stats.itemsCrafted || 0) + 1,
      baseStructures: [...list, newStruct],
    };
    sound.playBuildPlace();
    applyStatsSync(nextStats, spent.inventory);
    showToast(`¡${def.name} construido en tu Base (Nv.1 Madera)!`);
    return true;
  }, [stats, inventory, buildKind, buildRotation, playerPos.x, playerPos.y, applyStatsSync, showToast]);

  const handleConfirmMoveStructure = useCallback((ptOverride?: { x: number; y: number }) => {
    if (!movingStructureId) return false;
    const eng = engineRef.current;
    const baseStats = eng ? eng.player.stats : stats;
    const pt = ptOverride || buildTargetRef.current || (eng ? eng.getPlayerPlacementPoint() : { x: playerPos.x + 48, y: playerPos.y });
    const snap = snapToBaseGrid(pt.x, pt.y);
    const moved = moveStructureInBase(
      baseStats.baseStructures || [],
      movingStructureId,
      snap.gx,
      snap.gy,
      buildRotation
    );
    if (!moved.ok) {
      sound.playEnergyError();
      showToast(moved.reason || 'No puedes mover la estructura aquí.');
      return false;
    }
    const target = (baseStats.baseStructures || []).find((s) => s.id === movingStructureId);
    const defName = target ? BASE_STRUCTURE_DEFS[target.kind].name : 'Estructura';
    sound.playBuildPlace();
    setMovingStructureId(null);
    applyStatsSync({ ...baseStats, baseStructures: moved.list });
    showToast(`↔️ ${defName} movido sin perder su contenido.`);
    return true;
  }, [movingStructureId, stats, playerPos.x, playerPos.y, buildRotation, applyStatsSync, showToast]);

  // Tactical Build Mode keyboard shortcuts (E confirm, R rotate 90°, X/Escape cancel) and double-tap confirm event
  useEffect(() => {
    if (!isBuildMode || currentDungeon !== 'survival_base' || gameState !== 'playing') return;
    const onConfirmEvent = () => {
      if (movingStructureId) handleConfirmMoveStructure();
      else handlePlaceStructure();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if (e.code === 'KeyE') {
        e.preventDefault();
        if (movingStructureId) handleConfirmMoveStructure();
        else handlePlaceStructure();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        sound.playUiClick();
        setBuildRotation((r) => (r + Math.PI / 2) % (Math.PI * 2));
      } else if (e.code === 'KeyX' || e.code === 'Escape') {
        e.preventDefault();
        sound.playUiClick();
        if (movingStructureId) {
          setMovingStructureId(null);
        } else {
          setIsBuildMode(false);
        }
      }
    };
    window.addEventListener('zandur_build_confirm', onConfirmEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('zandur_build_confirm', onConfirmEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isBuildMode, currentDungeon, gameState, movingStructureId, handleConfirmMoveStructure, handlePlaceStructure]);

  const handleUpgradeStructure = useCallback((target: BaseStructure) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const cost = getStructureUpgradeCost(target);
    if (!cost || target.tier >= 3) return;
    const spent = spendUnifiedCost(baseStats, baseInv, cost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Faltan materiales para mejorar la estructura.');
      return;
    }
    const nextTier = (target.tier + 1) as 2 | 3;
    const maxHp = getStructureMaxHp(target.kind, nextTier);
    const updatedList = (spent.stats.baseStructures || []).map((s) =>
      s.id === target.id ? { ...s, tier: nextTier, maxHp, hp: maxHp } : s
    );
    const nextStats: PlayerStats = {
      ...spent.stats,
      baseStructures: updatedList,
    };
    sound.playBuildUpgrade();
    applyStatsSync(nextStats, spent.inventory);
    showToast(`¡Mejorado a Nv.${nextTier} (${nextTier === 2 ? 'Madera de Roble' : 'Salón de Piedra'})!`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleDemolishStructure = useCallback((target: BaseStructure) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    let workingInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    let workingStats: PlayerStats = { ...baseStats };

    if (isStorageStructureKind(target.kind)) {
      const cap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
      const chestCap = getChestCapacityForKind(target.kind);
      const existingSlots = resolveChestSlots(baseStats, target.id, target.kind);
      if (existingSlots.some(Boolean)) {
        const moved = takeAllFromChest(existingSlots, workingInv, cap, chestCap);
        if (moved.leftoverStacks > 0) {
          sound.playEnergyError();
          showToast('Vacía o libera espacio en tu Mochila antes de demoler este almacén.');
          return;
        }
        workingInv = moved.backpackSlots;
        workingStats = syncStatsResourcesFromInventory(workingStats, workingInv);
      }
      if (workingStats.chestInventories) {
        const nextMap = { ...workingStats.chestInventories };
        delete nextMap[target.id];
        workingStats.chestInventories = nextMap;
      }
    }

    const refund = getDemolishRefund(target);
    const nextList = (workingStats.baseStructures || []).filter((s) => s.id !== target.id);
    const cap = getBackpackCapacity(workingStats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      { ...workingStats, baseStructures: nextList },
      workingInv,
      { wood: refund.wood || 0, stone: refund.stone || 0, iron: refund.iron || 0 },
      cap,
      true
    );
    sound.playTreeChop();
    applyStatsSync(granted.stats, granted.inventory);
    showToast(`Estructura demolida (+recursos recuperados).`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleStartSmelt = useCallback((recipe: SmeltingRecipe, fuelKey: 'coal' | 'wood') => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const snap = {
      wood: baseStats.wood,
      coal: baseStats.coal ?? 0,
      ironOre: baseStats.ironOre ?? 0,
      goldOre: baseStats.goldOre ?? 0,
    };
    const check = canStartSmelt(snap, recipe, fuelKey);
    if (!check.ok) {
      sound.playEnergyError();
      showToast(check.reason || 'No puedes iniciar la fundición.');
      return;
    }
    const fuel = recipe.fuelOptions.find((f) => f.key === fuelKey)!;
    const spent = spendUnifiedCost(baseStats, baseInv, {
      wood: (recipe.inputKey === 'wood' ? recipe.inputCount : 0) + (fuelKey === 'wood' ? fuel.count : 0),
      coal: fuelKey === 'coal' ? fuel.count : 0,
      ironOre: recipe.inputKey === 'ironOre' ? recipe.inputCount : 0,
      goldOre: recipe.inputKey === 'goldOre' ? recipe.inputCount : 0,
    });
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Faltan materiales para iniciar la fundición.');
      return;
    }
    const nextStats: PlayerStats = {
      ...spent.stats,
      furnaceQueue: [...(spent.stats.furnaceQueue || []), createFurnaceJob(recipe, fuelKey)],
    };
    sound.playFurnaceSmelt();
    applyStatsSync(nextStats, spent.inventory);
    showToast(`🔥 Fundiendo ${recipe.name} (${recipe.durationMs / 1000}s)...`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleCollectSmelt = useCallback(() => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const res = collectCompletedSmeltJobs(baseStats.furnaceQueue || [], Date.now());
    if (res.completed.length === 0) return;
    const cap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      {
        ...baseStats,
        gold: baseStats.gold + res.totals.gold,
        totalGoldEarned: (baseStats.totalGoldEarned || 0) + res.totals.gold,
        furnaceQueue: res.remaining,
      },
      baseInv,
      {
        iron: res.totals.iron,
        coal: res.totals.coal,
      },
      cap,
      true
    );
    sound.playPickup();
    applyStatsSync(granted.stats, granted.inventory);
    const parts = [
      res.totals.iron > 0 ? `+${res.totals.iron} Lingotes Hierro` : '',
      res.totals.gold > 0 ? `+${res.totals.gold} Oro` : '',
      res.totals.coal > 0 ? `+${res.totals.coal} Carbón` : '',
    ].filter(Boolean);
    showToast(`🔥 Recogido del Horno: ${parts.join(' · ')}`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const resolveTargetChestKind = useCallback(
    (baseStats: PlayerStats, chestId: string): BaseStructureKind => {
      const match = (baseStats.baseStructures || []).find((s) => s.id === chestId);
      if (match && isStorageStructureKind(match.kind)) return match.kind;
      return activeChestId === chestId ? activeChestKind : 'storage_chest';
    },
    [activeChestId, activeChestKind]
  );

  const handleDepositChestItem = useCallback((chestIdOrIdx: string | number, maybeInvIdx?: number) => {
    const chestId = typeof chestIdOrIdx === 'string' ? chestIdOrIdx : activeChestId;
    const invIdx = typeof chestIdOrIdx === 'string' ? (maybeInvIdx ?? 0) : chestIdOrIdx;
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const kind = resolveTargetChestKind(baseStats, chestId);
    const chestCap = getChestCapacityForKind(kind);
    const chestSlots = resolveChestSlots(baseStats, chestId, kind);
    const res = transferSlotWithStackMerge(currInv, chestSlots, invIdx, chestCap);
    if (res.transferred <= 0) {
      sound.playEnergyError();
      showToast('El almacén está lleno.');
      return;
    }
    sound.playEquip();
    const withChest = updateChestSlotsInStats(baseStats, chestId, res.target, kind);
    const synced = syncStatsResourcesFromInventory(withChest, res.source);
    applyStatsSync(synced, res.source);
  }, [stats, inventory, activeChestId, resolveTargetChestKind, applyStatsSync, showToast]);

  const handleWithdrawChestItem = useCallback((chestIdOrIdx: string | number, maybeChestIdx?: number) => {
    const chestId = typeof chestIdOrIdx === 'string' ? chestIdOrIdx : activeChestId;
    const chestIdx = typeof chestIdOrIdx === 'string' ? (maybeChestIdx ?? 0) : chestIdOrIdx;
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const kind = resolveTargetChestKind(baseStats, chestId);
    const chestSlots = resolveChestSlots(baseStats, chestId, kind);
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const res = transferSlotWithStackMerge(chestSlots, currInv, chestIdx, backpackCap);
    if (res.transferred <= 0) {
      sound.playEnergyError();
      showToast('Tu mochila está llena.');
      return;
    }
    sound.playEquip();
    const withChest = updateChestSlotsInStats(baseStats, chestId, res.source, kind);
    const synced = unlockEquipmentFromSlots(syncStatsResourcesFromInventory(withChest, res.target), res.target);
    applyStatsSync(synced, res.target);
  }, [stats, inventory, activeChestId, resolveTargetChestKind, applyStatsSync, showToast]);

  const handleTakeAllChest = useCallback((chestId: string) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const kind = resolveTargetChestKind(baseStats, chestId);
    const chestCap = getChestCapacityForKind(kind);
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const chestSlots = resolveChestSlots(baseStats, chestId, kind);
    const res = takeAllFromChest(chestSlots, currInv, backpackCap, chestCap);
    if (res.movedStacks === 0) {
      sound.playEnergyError();
      showToast(res.leftoverStacks > 0 ? 'Tu mochila está llena.' : 'El cofre ya está vacío.');
      return;
    }
    const withChest = updateChestSlotsInStats(baseStats, chestId, res.chestSlots, kind);
    const synced = unlockEquipmentFromSlots(syncStatsResourcesFromInventory(withChest, res.backpackSlots), res.backpackSlots);
    applyStatsSync(synced, res.backpackSlots);
    showToast(
      res.leftoverStacks > 0
        ? `Recogidos ${res.movedStacks} lotes (quedan ${res.leftoverStacks} por espacio).`
        : `📦 ¡Recogidos todos los objetos (${res.movedStacks} lotes)!`
    );
  }, [stats, inventory, resolveTargetChestKind, applyStatsSync, showToast]);

  const handleDepositAllChest = useCallback((chestId: string) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const kind = resolveTargetChestKind(baseStats, chestId);
    const chestCap = getChestCapacityForKind(kind);
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const chestSlots = resolveChestSlots(baseStats, chestId, kind);
    const res = depositAllToChest(currInv, chestSlots, backpackCap, chestCap, 5);
    if (res.movedStacks === 0) {
      sound.playEnergyError();
      showToast(res.leftoverStacks > 0 ? 'El almacén está lleno.' : 'No hay objetos en la Mochila para guardar.');
      return;
    }
    const withChest = updateChestSlotsInStats(baseStats, chestId, res.chestSlots, kind);
    const synced = syncStatsResourcesFromInventory(withChest, res.backpackSlots);
    applyStatsSync(synced, res.backpackSlots);
    showToast(`📦 ¡Depositados ${res.movedStacks} lotes en el almacén!`);
  }, [stats, inventory, resolveTargetChestKind, applyStatsSync, showToast]);

  const handleSortChest = useCallback((chestId: string) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const kind = resolveTargetChestKind(baseStats, chestId);
    const chestCap = getChestCapacityForKind(kind);
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const sortedChest = sortAndMergeSlots(resolveChestSlots(baseStats, chestId, kind), chestCap);
    // Preserve quick pockets (0..4) while sorting backpack slots (5..backpackCap-1)
    const pockets = currInv.slice(0, 5);
    const sortedBag = sortAndMergeSlots(currInv.slice(5, backpackCap), Math.max(0, backpackCap - 5));
    const mergedInv = [...pockets, ...sortedBag];
    const withChest = updateChestSlotsInStats(baseStats, chestId, sortedChest, kind);
    const synced = syncStatsResourcesFromInventory(withChest, mergedInv);
    applyStatsSync(synced, mergedInv);
    showToast('⊞ Objetos ordenados y apilados.');
  }, [stats, inventory, resolveTargetChestKind, applyStatsSync, showToast]);

  const handleDepositLootChestItem = useCallback((_chestId: string, invIdx: number) => {
    if (!lootChest) return;
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const cap = Math.max(20, lootChest.slots.length);
    const res = transferSlotWithStackMerge(currInv, [...lootChest.slots], invIdx, cap);
    if (res.transferred <= 0) {
      sound.playEnergyError();
      showToast('El cofre está lleno.');
      return;
    }
    sound.playEquip();
    engineRef.current?.updateWorldChestLootSlots(lootChest.chestKey, res.target);
    setLootChest((prev) => (prev ? { ...prev, slots: res.target } : null));
    const synced = syncStatsResourcesFromInventory(baseStats, res.source);
    applyStatsSync(synced, res.source);
  }, [lootChest, stats, inventory, applyStatsSync, showToast]);

  const handleWithdrawLootChestItem = useCallback((_chestId: string, chestIdx: number) => {
    if (!lootChest) return;
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const res = transferSlotWithStackMerge([...lootChest.slots], currInv, chestIdx, backpackCap);
    if (res.transferred <= 0) {
      sound.playEnergyError();
      showToast('Tu mochila está llena.');
      return;
    }
    sound.playEquip();
    engineRef.current?.updateWorldChestLootSlots(lootChest.chestKey, res.source);
    setLootChest((prev) => (prev ? { ...prev, slots: res.source } : null));
    const synced = unlockEquipmentFromSlots(syncStatsResourcesFromInventory(baseStats, res.target), res.target);
    applyStatsSync(synced, res.target);
  }, [lootChest, stats, inventory, applyStatsSync, showToast]);

  const handleTakeAllLootChest = useCallback(() => {
    if (!lootChest) return;
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const chestCap = Math.max(20, lootChest.slots.length);
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const res = takeAllFromChest([...lootChest.slots], currInv, backpackCap, chestCap);
    if (res.movedStacks === 0) {
      sound.playEnergyError();
      showToast(res.leftoverStacks > 0 ? 'Tu mochila está llena.' : 'El cofre ya está vacío.');
      return;
    }
    sound.playEquip();
    engineRef.current?.updateWorldChestLootSlots(lootChest.chestKey, res.chestSlots);
    setLootChest((prev) => (prev ? { ...prev, slots: res.chestSlots } : null));
    const synced = unlockEquipmentFromSlots(syncStatsResourcesFromInventory(baseStats, res.backpackSlots), res.backpackSlots);
    applyStatsSync(synced, res.backpackSlots);
    showToast(
      res.leftoverStacks > 0
        ? `Recogidos ${res.movedStacks} lotes (quedan ${res.leftoverStacks} por espacio).`
        : `📦 ¡Todo el botín recogido (${res.movedStacks} lotes)!`
    );
  }, [lootChest, stats, inventory, applyStatsSync, showToast]);

  const handleDepositAllLootChest = useCallback(() => {
    if (!lootChest) return;
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const chestCap = Math.max(20, lootChest.slots.length);
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const res = depositAllToChest(currInv, [...lootChest.slots], backpackCap, chestCap, 5);
    if (res.movedStacks === 0) {
      sound.playEnergyError();
      showToast(res.leftoverStacks > 0 ? 'El cofre está lleno.' : 'No hay objetos en la Mochila.');
      return;
    }
    sound.playEquip();
    engineRef.current?.updateWorldChestLootSlots(lootChest.chestKey, res.chestSlots);
    setLootChest((prev) => (prev ? { ...prev, slots: res.chestSlots } : null));
    const synced = syncStatsResourcesFromInventory(baseStats, res.backpackSlots);
    applyStatsSync(synced, res.backpackSlots);
  }, [lootChest, stats, inventory, applyStatsSync, showToast]);

  const handleSortLootChest = useCallback(() => {
    if (!lootChest) return;
    const chestCap = Math.max(20, lootChest.slots.length);
    const sorted = sortAndMergeSlots([...lootChest.slots], chestCap);
    engineRef.current?.updateWorldChestLootSlots(lootChest.chestKey, sorted);
    setLootChest((prev) => (prev ? { ...prev, slots: sorted } : null));
    showToast('⊞ Botín ordenado.');
  }, [lootChest, showToast]);

  const handleSplitInventoryItem = useCallback((invIdx: number) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const cap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const res = splitInventorySlotStack(currInv, invIdx, cap);
    if (!res.split) {
      sound.playEnergyError();
      showToast(res.reason || 'No se pudo dividir la pila.');
      return;
    }
    const synced = syncStatsResourcesFromInventory(baseStats, res.slots);
    applyStatsSync(synced, res.slots);
    showToast('Pila dividida en dos.');
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleApplyChestDye = useCallback((chestId: string, option: DyeOption) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    let workingInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    let workingStats: PlayerStats = { ...baseStats };

    if (option.dyeKey) {
      const consumed = consumeResourceFromInventory(workingInv, option.dyeKey, 1);
      if (consumed.success) {
        workingInv = consumed.inventory;
        workingStats = syncStatsResourcesFromInventory(workingStats, workingInv);
      } else if ((workingStats[option.dyeKey] || 0) >= 1) {
        workingStats[option.dyeKey] = Math.max(0, (workingStats[option.dyeKey] || 0) - 1);
      } else {
        sound.playEnergyError();
        showToast(`Necesitas 1 ${option.name} (destílalo en Alquimia).`);
        return;
      }
    }

    const updatedStructures = (workingStats.baseStructures || []).map((s) =>
      s.id === chestId ? { ...s, dyeColor: option.hex || undefined } : s
    );
    workingStats.baseStructures = updatedStructures;
    sound.playPickup();
    applyStatsSync(workingStats, workingInv);
    showToast(`🖌️ Almacén teñido de ${option.name}.`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleSalvageInventorySlot = useCallback((invIdx: number) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const slot = currInv[invIdx];
    if (!slot || slot.type === 'material') return;
    if (slot.type === 'sword' && slot.itemId === baseStats.equippedSwordId) return;
    if (slot.type === 'armor' && slot.itemId === baseStats.equippedArmorId) return;
    if (slot.type === 'artifact' && slot.itemId === baseStats.equippedArtifactId) return;

    const salvage = getSalvageYieldForSlot(slot);
    if (slot.count > 1) {
      currInv[invIdx] = { ...slot, count: slot.count - 1 };
    } else {
      currInv[invIdx] = null;
    }
    const cap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      { ...baseStats, itemsCrafted: (baseStats.itemsCrafted || 0) + 1 },
      currInv,
      {
        scrap: salvage.scrap,
        iron: salvage.iron,
        wood: salvage.wood,
        leather: salvage.leather,
        fiber: salvage.fiber,
        magicEssence: salvage.magicEssence,
      },
      cap,
      true
    );
    sound.playBuildUpgrade();
    applyStatsSync(granted.stats, granted.inventory);
    showToast(`⚙️ ${slot.name} reciclado (+${salvage.scrap} Chatarra)`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleCraftEssentialRecipe = useCallback((rec: EssentialRecipe) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const cost = rec.cost;
    if (rec.actionKind === 'craft_structure' && rec.targetId) {
      const ok = handlePlaceStructure(rec.targetId as BaseStructureKind);
      if (ok) {
        setIsCraftingOpen(false);
        if (currentDungeon !== 'survival_base') {
          engineRef.current?.enterSurvivalBase();
        }
        setIsBuildMode(true);
      }
      return;
    }
    const spent = spendUnifiedCost(baseStats, baseInv, cost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('No tienes suficientes materiales para esta receta.');
      return;
    }
    const nextStats: PlayerStats = {
      ...spent.stats,
      itemsCrafted: (spent.stats.itemsCrafted || 0) + 1,
    };
    const currInv = [...spent.inventory];

    if (rec.actionKind === 'upgrade_axe') {
      nextStats.axeTierIndex = Math.min(AXE_TIERS.length - 1, baseStats.axeTierIndex + 1);
      showToast(`🪓 ¡Hacha mejorada a ${AXE_TIERS[nextStats.axeTierIndex].name}!`);
    } else if (rec.actionKind === 'upgrade_pickaxe') {
      nextStats.pickaxeTierIndex = Math.min(PICKAXE_TIERS.length - 1, baseStats.pickaxeTierIndex + 1);
      showToast(`⛏️ ¡Pico mejorado a ${PICKAXE_TIERS[nextStats.pickaxeTierIndex].name}!`);
    } else if (rec.actionKind === 'craft_basic_armor') {
      const armor = ARMORS_DATABASE[0];
      if (!nextStats.unlockedArmors.includes(armor.id)) {
        nextStats.unlockedArmors = [...nextStats.unlockedArmors, armor.id];
      }
      nextStats.equippedArmorId = armor.id;
      showToast(`🧥 ¡${armor.name} creada y equipada!`);
    } else if (rec.actionKind === 'upgrade_backpack') {
      const nextLv = Math.max(nextStats.backpackLevel ?? 0, Number(rec.targetId || 1));
      nextStats.backpackLevel = nextLv;
      const cap = getBackpackCapacity(nextLv);
      while (currInv.length < cap) currInv.push(null);
      showToast(`🎒 ¡Mochila ampliada a ${cap} ranuras!`);
    } else if (rec.actionKind === 'craft_sword' && rec.targetId) {
      const resolvedSwordId = rec.targetId === 'sword_stone' ? 'sword_copper' : rec.targetId;
      const sw = SWORDS_DATABASE.find((s) => s.id === resolvedSwordId);
      if (sw) {
        if (!nextStats.unlockedWeapons.includes(sw.id)) {
          nextStats.unlockedWeapons = [...nextStats.unlockedWeapons, sw.id];
        }
        nextStats.equippedSwordId = sw.id;
        showToast(`⚔️ ¡${sw.name} forjada y equipada!`);
      }
    }
    sound.playCraftHammer();
    applyStatsSync(nextStats, currInv);
  }, [stats, inventory, currentDungeon, handlePlaceStructure, applyStatsSync, showToast]);

  const handleRepairGear = useCallback((
    category: 'weapon' | 'armor' | 'armor_piece' | 'tool',
    id: string,
    rarity: ItemRarity
  ) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const current =
      category === 'weapon'
        ? getWeaponDurability(baseStats, id)
        : category === 'armor'
          ? getArmorDurability(baseStats, id)
          : category === 'armor_piece'
            ? getArmorPieceDurability(baseStats, id)
            : getToolDurability(baseStats, id as ToolKey);
    if (current >= MAX_DURABILITY) {
      sound.playEnergyError();
      showToast('El equipo ya está al 100/100.');
      return;
    }
    const hasBench = hasBaseStation(baseStats.baseStructures, 'repair_bench');
    const discountMult = hasBench ? 1 - REPAIR_BENCH_DISCOUNT : 1;
    const rawCost = getRepairCost(current, rarity);
    const cost = {
      gold: Math.ceil(rawCost.gold * discountMult),
      ...(rawCost.iron ? { iron: Math.max(1, Math.ceil(rawCost.iron * discountMult)) } : {}),
      ...(rawCost.wood ? { wood: Math.max(1, Math.ceil(rawCost.wood * discountMult)) } : {}),
    };
    if (!canAffordRepair(baseStats, cost)) {
      sound.playEnergyError();
      showToast('Faltan materiales para reparar este equipo.');
      return;
    }
    const spent = spendUnifiedCost(baseStats, baseInv, cost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Faltan materiales para reparar este equipo.');
      return;
    }
    const nextStats: PlayerStats = {
      ...spent.stats,
      weaponDurability: { ...(spent.stats.weaponDurability ?? {}) },
      armorDurability: { ...(spent.stats.armorDurability ?? {}) },
      armorPieceDurability: { ...(spent.stats.armorPieceDurability ?? {}) },
      toolDurability: {
        axe: spent.stats.toolDurability?.axe ?? MAX_DURABILITY,
        pickaxe: spent.stats.toolDurability?.pickaxe ?? MAX_DURABILITY,
        fishing_rod: spent.stats.toolDurability?.fishing_rod ?? MAX_DURABILITY,
      },
    };
    if (category === 'weapon') nextStats.weaponDurability![id] = MAX_DURABILITY;
    else if (category === 'armor') nextStats.armorDurability![id] = MAX_DURABILITY;
    else if (category === 'armor_piece') nextStats.armorPieceDurability![id] = MAX_DURABILITY;
    else nextStats.toolDurability![id as ToolKey] = MAX_DURABILITY;
    sound.playBuildUpgrade();
    applyStatsSync(nextStats, spent.inventory);
    showToast(
      hasBench
        ? 'Equipo reparado al 100/100 (-40% Mesa de Compostura).'
        : 'Equipo reparado al 100/100 en Base.'
    );
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleUnlockSkill = useCallback((skillId: SkillId) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const res = unlockSkillInStats(baseStats, skillId);
    if (!res.ok) {
      sound.playEnergyError();
      showToast(res.reason || 'Requisitos insuficientes.');
      return;
    }
    const def = getSkillDef(skillId);
    sound.playLevelUp();
    applyStatsSync(res.nextStats);
    showToast(`Habilidad desbloqueada: ${def.name} (Nv.1)`);
  }, [stats, applyStatsSync, showToast]);

  const handleUpgradeSkill = useCallback((skillId: SkillId) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const res = upgradeSkillInStats(baseStats, skillId);
    if (!res.ok) {
      sound.playEnergyError();
      showToast(res.reason || 'No se pudo mejorar la habilidad.');
      return;
    }
    const def = getSkillDef(skillId);
    const nextLv = res.nextStats.unlockedSkills?.[skillId] ?? 1;
    sound.playLevelUp();
    applyStatsSync(res.nextStats);
    showToast(`${def.name} mejorada a Nv.${nextLv}`);
  }, [stats, applyStatsSync, showToast]);

  const handleEnterSurvivalBase = useCallback(() => {
    setIsRegionalMapOpen(false);
    setIsMapOpen(false);
    engineRef.current?.enterSurvivalBase();
  }, []);

  const handleTravelToRegionalZone = useCallback((zone: RegionalZone): { ok: boolean; message: string } => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const nowMs = Date.now();
    const energyRes = computeEnergyRegen(
      baseStats.energy ?? MAX_ENERGY,
      baseStats.maxEnergy ?? MAX_ENERGY,
      baseStats.energyUpdatedAt ?? nowMs,
      nowMs
    );
    const check = canTravelToZone(energyRes.energy, zone, baseStats.level, baseStats.raidedBases || {}, nowMs);
    if (!check.ok) {
      sound.playEnergyError();
      return { ok: false, message: check.reason || 'No puedes viajar todavía.' };
    }

    if (zone.kind === 'portal' && zone.targetDungeon) {
      const access = checkPortalAccess(zone.targetDungeon, baseStats.level);
      if (!access.allowed) {
        sound.playEnergyError();
        showPortalLockBanner(access);
        return { ok: false, message: access.reason };
      }
    }

    const nextEnergy = Math.max(0, energyRes.energy - zone.energyCost);
    const nextStats: PlayerStats = {
      ...baseStats,
      energy: nextEnergy,
      maxEnergy: energyRes.maxEnergy,
      energyUpdatedAt: nowMs,
    };

    if (zone.id === 'zar_du_base') {
      sound.playTravelHorn();
      applyStatsSync(nextStats);
      setIsRegionalMapOpen(false);
      engineRef.current?.enterSurvivalBase();
      return { ok: true, message: 'Viajando a tu Base Zar Du (30×30)...' };
    }

    if (zone.kind === 'portal' && zone.targetDungeon) {
      sound.playTravelHorn();
      applyStatsSync(nextStats);
      setIsRegionalMapOpen(false);
      engineRef.current?.enterDungeonFromMap(zone.targetDungeon, 1);
      showToast(`🌀 Cruzando hacia ${zone.name} (-${zone.energyCost} ⚡).`);
      return { ok: true, message: `Viajando a ${zone.name}...` };
    }

    if (zone.raidCooldownMs) {
      nextStats.raidedBases = {
        ...(nextStats.raidedBases || {}),
        [zone.id]: nowMs + zone.raidCooldownMs,
      };
    }

    sound.playTravelHorn();
    applyStatsSync(nextStats);
    setIsRegionalMapOpen(false);
    engineRef.current?.enterRegionalZone(zone);
    const msg = `${zone.icon} Viajando a ${zone.name} (-${zone.energyCost} ⚡)...`;
    showToast(msg);
    return { ok: true, message: msg };
  }, [stats, applyStatsSync, showToast, showPortalLockBanner]);

  const handleResetControlsLayout = useCallback(() => {
    const clean: ControlsLayout = {
      joystick: { ...DEFAULT_CONTROLS_LAYOUT.joystick },
      quickActions: { ...DEFAULT_CONTROLS_LAYOUT.quickActions },
      attack: { ...DEFAULT_CONTROLS_LAYOUT.attack },
      whirlwind: { ...DEFAULT_CONTROLS_LAYOUT.whirlwind },
      magic: { ...DEFAULT_CONTROLS_LAYOUT.magic },
      iceShield: { ...DEFAULT_CONTROLS_LAYOUT.iceShield },
      dash: { ...DEFAULT_CONTROLS_LAYOUT.dash },
      ultimate: { ...DEFAULT_CONTROLS_LAYOUT.ultimate },
    };
    handleControlsLayoutChange(clean);
  }, [handleControlsLayoutChange]);

  const handleSaveNow = useCallback((): boolean => {
    if (engineRef.current) {
      return engineRef.current.forceSaveNow();
    }
    persistState(stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, quests);
    return true;
  }, [persistState, stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, quests]);

  const handleExportSave = useCallback(() => {
    const current: SaveData = {
      stats: engineRef.current?.player.stats || stats,
      inventory: engineRef.current?.inventory || inventory,
      openedChestIds: engineRef.current?.openedChestIds || [],
      clearedDungeons: (engineRef.current?.player.stats || stats).dungeonsCleared,
      redeemedCodes,
      lastDailyClaimTime,
      dailyStreak,
      mails,
      quests: engineRef.current?.quests || quests,
      savedAt: Date.now(),
    };
    const blob = new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumberjacks-quest-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [stats, inventory, redeemedCodes, lastDailyClaimTime, dailyStreak, mails, quests]);

  const handleImportSave = useCallback((jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as SaveData;
      if (!parsed || !parsed.stats || !Array.isArray(parsed.inventory)) {
        return { ok: false, message: 'Archivo no válido: faltan datos de partida.' };
      }
      saveGame({ ...parsed, savedAt: Date.now() });
      const reloaded = loadGame();
      setStats({ ...reloaded.stats });
      setInventory([...reloaded.inventory]);
      if (reloaded.quests) setQuests({ ...reloaded.quests });
      if (reloaded.mails) setMails([...reloaded.mails]);
      if (reloaded.redeemedCodes) setRedeemedCodes([...reloaded.redeemedCodes]);
      if (engineRef.current) {
        engineRef.current.player.stats = reloaded.stats;
        engineRef.current.inventory = reloaded.inventory;
        engineRef.current.openedChestIds = reloaded.openedChestIds || [];
        if (reloaded.quests) engineRef.current.quests = reloaded.quests;
      }
      return { ok: true, message: 'Partida importada y aplicada correctamente.' };
    } catch {
      return { ok: false, message: 'No se pudo leer el archivo JSON.' };
    }
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = resetGameSave();
    setStats({ ...fresh.stats });
    setInventory([...fresh.inventory]);
    setQuests({ ...(fresh.quests || createInitialQuestsState()) });
    setMails([...(fresh.mails || INITIAL_MAILS)]);
    setRedeemedCodes([]);
    setDailyStreak(1);
    setLastDailyClaimTime(0);
    setInfernalStatus(null);
    if (engineRef.current) {
      engineRef.current.player.stats = fresh.stats;
      engineRef.current.inventory = fresh.inventory;
      engineRef.current.openedChestIds = [];
      engineRef.current.quests = fresh.quests || createInitialQuestsState();
      engineRef.current.respawnAtForge();
    }
  }, []);

  const handleEnterInfernalLands = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.enterInfernalLandsNow();
      showToast('¡Bienvenido a Tierra de Lava Infernal! Explora los chunks.');
    }
  }, [showToast]);

  const handleEnterCastle = useCallback((castleName = 'Palacio Imperial Shy Wu Zar') => {
    if (engineRef.current) {
      engineRef.current.enterCastleInteriorNow(castleName);
    }
  }, []);

  const handleEnterCosmicVoid = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.enterCosmicVoidNow();
    }
  }, []);

  const handleTeleportContinent = useCallback((x: number, y: number, label: string, realm?: DungeonId) => {
    if (engineRef.current) {
      engineRef.current.teleportToContinentLocation(x, y, label, realm);
    }
  }, []);

  // Mount WebGL 3D scene and engine once
  useEffect(() => {
    if (!canvasMountRef.current) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const save = loadGame();

    const engine = new GameEngine(
      canvasMountRef.current,
      {
        onStatsUpdate: (newStats, dungeonId, newDayTime) => {
          setStats({ ...newStats });
          setCurrentDungeon(dungeonId);
          setDayTime(newDayTime);
          if (engineRef.current) {
            setPlayerPos({ x: engineRef.current.player.x, y: engineRef.current.player.y });
            setPlayerFacing(engineRef.current.getPlayerFacingAngle());
          }
        },
        onGameStateChange: (state) => {
          setGameState(state);
        },
        onOpenInventory: () => {
          setIsInventoryOpen(true);
          engineRef.current?.emitPrologueEvent({ type: 'open_inventory' });
        },
        onOpenCrafting: () => {
          setStationMode('pocket');
          setCraftingInitialTab('swords');
          setCraftingOpenKey((k) => k + 1);
          setIsCraftingOpen(true);
          engineRef.current?.emitPrologueEvent({ type: 'open_forge' });
        },
        onOpenFurnace: () => {
          setStationMode('furnace');
          setCraftingInitialTab('furnace');
          setCraftingOpenKey((k) => k + 1);
          setIsCraftingOpen(true);
        },
        onOpenStorage: (chestId?: string, chestKind?: BaseStructureKind) => {
          setActiveChestId(chestId || 'base_st_chest');
          setActiveChestKind(chestKind || 'storage_chest');
          setIsStorageOpen(true);
        },
        onOpenRecipes: () => {
          setStationMode('pocket');
          setCraftingInitialTab('recipes');
          setCraftingOpenKey((k) => k + 1);
          setIsCraftingOpen(true);
        },
        onOpenCarpentry: () => {
          setStationMode('carpentry');
          setCraftingInitialTab('carpentry');
          setCraftingOpenKey((k) => k + 1);
          setIsCraftingOpen(true);
        },
        onOpenRecycler: () => {
          setStationMode('recycler');
          setCraftingInitialTab('recycler');
          setCraftingOpenKey((k) => k + 1);
          setIsCraftingOpen(true);
        },
        onOpenRepair: () => {
          setStationMode('repair');
          setCraftingInitialTab('repair');
          setCraftingOpenKey((k) => k + 1);
          setIsCraftingOpen(true);
        },
        onOpenShop: () => setIsShopOpen(true),
        onOpenCharacter: () => setIsCharacterOpen(true),
        onOpenMailbox: () => setIsMailboxOpen(true),
        onOpenQuests: () => setIsQuestsOpen(true),
        onOpenProfile: () => setIsProfileOpen(true),
        onOpenSettings: () => setIsSettingsOpen(true),
        onOpenMap: () => {
          setIsMapOpen((prev) => {
            const next = !prev;
            if (next) engineRef.current?.emitPrologueEvent({ type: 'open_map' });
            return next;
          });
        },
        onOpenExchange: () => setIsShopOpen(true),
        onOpenGacha: () => setIsGachaOpen(true),
        onSecretMissionToast: (msg) => showToast(msg),
        onInfernalStatusChange: (info) => setInfernalStatus(info),
        onFpsUpdate: (fpsVal) => setLiveFps(fpsVal),
        onQuestsUpdate: (nextQ) => setQuests({ ...nextQ }),
        onNearbyNpcChange: (npc) => setNearbyNpc(npc),
        onNearbyInteractableChange: (item) => setNearbyInteractable(item),
        onWorldEventChange: (evt) => setActiveEvent(evt),
        onNpcInteract: (npc) => setActiveNpc(npc),
        onFloorChange: (dId, floor) => {
          setCurrentDungeon(dId);
          setCurrentFloor(floor);
          if (dId !== 'survival_base') setIsBuildMode(false);
        },
        onQuestCompleteToast: (title) => showToast(`¡${title}!`),
        onDifficultyChange: () => {
          if (engineRef.current) setStats({ ...engineRef.current.player.stats });
        },
        onBossStatusUpdate: (boss) => setActiveBoss(boss),
        onPlayerFallen: (info) => {
          setFallenInfo(info);
          persistState(engine.player.stats, engine.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engine.quests);
        },
        onChestLoot: (loot) => {
          let msg = loot.wood > 0
            ? `¡Cofre abierto! +${loot.gold} 🪙 Oro, +${loot.wood} 🪵 Madera`
            : `¡Cofre abierto! +${loot.gold} 🪙 Oro`;
          if (loot.swordName) msg += ` y ${loot.swordName}`;
          if (loot.artifactName) msg += ` y ${loot.artifactName}`;
          showToast(msg);
        },
        onChestOpenProgress: (progressState) => {
          setChestOpenProgress(progressState);
        },
        onOpenLootChest: (payload) => {
          setChestOpenProgress(null);
          setLootChest(payload);
        },
        onInventoryUpdate: (updatedInv) => {
          setInventory([...updatedInv]);
        },
        onCameraPresetChange: (preset) => {
          setCameraPreset(preset);
        },
        onPortalLocked: (access) => {
          showPortalLockBanner(access);
        },
        onPortalTransition: (transition) => {
          setPortalTransition(transition);
        },
        onPrologueUpdate: (nextPrologue) => {
          setStats((prev) => ({ ...prev, prologue: { ...nextPrologue } }));
        },
        onOpenCooking: (mode) => {
          setCookingMode(mode);
          setIsCookingOpen(true);
        },
        onComboUpdate: (label) => {
          setComboLabel(label);
        },
        onWeatherChange: (info) => {
          setWeatherInfo(info);
        },
      },
      save
    );

    engineRef.current = engine;
    engine.applySettings(loadSettings());

    if (autostart) {
      engine.start();
    } else {
      document.body.dataset.state = 'title';
      engine.start();
      engine.setGameState('title');
    }

    return () => {
      engine.stop();
    };
  }, []);

  // Keyboard shortcut listener to close active modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && anyModalOpen) {
        e.stopPropagation();
        e.preventDefault();
        closeAllModals();
        return;
      }
      if (e.code === 'KeyO' && !anyModalOpen && gameState === 'playing') {
        sound.playUiClick();
        setCookingMode('campfire');
        setIsCookingOpen(true);
      } else if (e.code === 'KeyY' && !anyModalOpen && gameState === 'playing') {
        sound.playUiClick();
        setIsBestiaryOpen(true);
      } else if (e.code === 'KeyL' && !anyModalOpen && gameState === 'playing') {
        sound.playUiClick();
        setIsEnchantOpen(true);
      } else if (e.code === 'KeyZ' && !anyModalOpen && gameState === 'playing') {
        sound.playUiClick();
        setIsGuildOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [anyModalOpen, closeAllModals, gameState]);

  // Game Control Handlers
  const handleStart = useCallback((chosenClass?: PlayerClass, chosenDiff?: DifficultyMode) => {
    if (engineRef.current) {
      if (chosenClass) {
        engineRef.current.player.stats.playerClass = chosenClass;
      }
      if (chosenDiff) {
        engineRef.current.setDifficulty(chosenDiff);
      }
      setStats({ ...engineRef.current.player.stats });
      engineRef.current.start();
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') !== '1' && !engineRef.current.player.stats.prologue?.storySeen) {
        setIsPrologueStoryOpen(true);
      }
    }
  }, []);

  const handleCompletePrologueStory = useCallback(() => {
    setIsPrologueStoryOpen(false);
    if (engineRef.current) {
      engineRef.current.markPrologueStorySeen();
      setStats({ ...engineRef.current.player.stats });
    }
  }, []);

  const handleChangeDifficulty = useCallback((mode: DifficultyMode) => {
    if (engineRef.current) {
      engineRef.current.setDifficulty(mode);
      setStats({ ...engineRef.current.player.stats });
    }
  }, []);

  // Quests, Milestones & NPC handlers
  const handleClaimQuest = useCallback((questId: string) => {
    if (!engineRef.current) return;
    const res = claimQuestReward(engineRef.current.quests, questId);
    if (!res.reward || !res.quest) return;
    engineRef.current.quests = res.nextState;
    engineRef.current.applyQuestReward(res.reward);
    setQuests({ ...res.nextState });
    setStats({ ...engineRef.current.player.stats });
    setInventory([...engineRef.current.inventory]);
    showToast(`¡Recompensa reclamada: ${res.quest.title}!`);
    sound.playLevelUp();
  }, [showToast]);

  const handleClaimMilestone = useCallback((element: ElementType, milestone: 5 | 10 | 15 | 20) => {
    if (!engineRef.current) return;
    const res = claimElementMilestone(engineRef.current.quests, element, milestone);
    if (!res.reward) return;
    engineRef.current.quests = res.nextState;
    engineRef.current.applyQuestReward(res.reward);
    setQuests({ ...res.nextState });
    setStats({ ...engineRef.current.player.stats });
    setInventory([...engineRef.current.inventory]);
    showToast(milestone === 20 ? `¡Logro MAX y Arma Legendaria desbloqueados!` : `¡Hito ${milestone}/20 reclamado!`);
    sound.playVictory();
  }, [showToast]);

  const handleFocusElement = useCallback((element: ElementType) => {
    if (!engineRef.current) return;
    engineRef.current.player.stats.activeElementFocus = element;
    setStats({ ...engineRef.current.player.stats });
    persistState(engineRef.current.player.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleClaimNpcBlessing = useCallback((npc: NpcEntity) => {
    if (!engineRef.current || claimedBlessings.includes(npc.id)) return;
    const p = engineRef.current.player;
    const b = npc.blessingReward;
    if (b.gold) {
      p.stats.gold += b.gold;
      p.stats.totalGoldEarned = (p.stats.totalGoldEarned || 0) + b.gold;
    }
    if (b.essence) p.stats.magicEssence += b.essence;
    if (b.dreamEssence) p.stats.dreamEssence += b.dreamEssence;
    if (b.astralShards) p.stats.astralShards = (p.stats.astralShards || 0) + b.astralShards;
    if (b.healFull) {
      p.stats.hp = p.stats.maxHp;
      p.stats.mp = p.stats.maxMp;
    }
    if (b.xp) engineRef.current.addXp(b.xp);
    setClaimedBlessings((prev) => [...prev, npc.id]);
    setStats({ ...p.stats });
    showToast(`¡Bendición recibida de ${npc.name}!`);
    sound.playLevelUp();
    engineRef.current.saveCurrentGame();
  }, [claimedBlessings, showToast]);

  const handleAnswerRiddle = useCallback((npc: NpcEntity, optionIndex: number): { correct: boolean; message: string } => {
    if (!engineRef.current || !npc.riddle) return { correct: false, message: 'No disponible.' };
    const p = engineRef.current.player;
    const riddle = npc.riddle;
    if ((p.stats.riddlesSolved || []).includes(riddle.id)) {
      return { correct: true, message: riddle.explanation };
    }
    if (optionIndex !== riddle.correctIndex) {
      return { correct: false, message: 'Respuesta incorrecta. ¡Reflexiona e inténtalo de nuevo!' };
    }
    p.stats.riddlesSolved = [...(p.stats.riddlesSolved || []), riddle.id];
    p.stats.astralShards = (p.stats.astralShards || 0) + riddle.rewardShards;
    p.stats.gold += riddle.rewardGold;
    p.stats.totalGoldEarned = (p.stats.totalGoldEarned || 0) + riddle.rewardGold;
    engineRef.current.addXp(riddle.rewardXp);
    setStats({ ...p.stats });
    sound.playVictory();
    showToast(`¡Acertijo resuelto! +${riddle.rewardShards} 🌟 Cristales, +${riddle.rewardGold} 🪙 Oro`);
    engineRef.current.saveCurrentGame();
    return { correct: true, message: riddle.explanation };
  }, [showToast]);

  const handlePullGacha = useCallback((count: 1 | 10): GachaPullResult[] | null => {
    if (!engineRef.current) return null;
    const res = performGachaPull(engineRef.current.player.stats, count);
    if (!res.ok) {
      showToast(res.reason || 'Faltan Cristales Astrales.');
      return null;
    }
    engineRef.current.player.stats = res.nextStats;
    for (const r of res.results) {
      if (r.kind === 'weapon' && r.swordId && !r.isDuplicate) {
        const sw = SWORDS_DATABASE.find((s) => s.id === r.swordId);
        if (sw) {
          engineRef.current.addItemToInventory({
            id: `gacha_sw_${sw.id}_${Date.now()}`,
            itemId: sw.id,
            name: sw.name,
            type: 'sword',
            icon: '⚔️',
            count: 1,
            maxStack: 1,
            description: sw.description,
            swordData: sw,
          });
        }
      }
    }
    setStats({ ...res.nextStats });
    setInventory([...engineRef.current.inventory]);
    if (res.results.some((r) => r.rarity === 5)) {
      sound.playVictory();
    } else {
      sound.playLevelUp();
    }
    engineRef.current.saveCurrentGame();
    return res.results;
  }, [showToast]);

  const handleEquipCompanion = useCallback((companionId: string | null) => {
    if (!engineRef.current) return;
    engineRef.current.player.stats.equippedCompanionId = companionId;
    setStats({ ...engineRef.current.player.stats });
    sound.playPickup();
    engineRef.current.saveCurrentGame();
  }, []);

  const handleExchangeShards = useCallback((count: number) => {
    if (!engineRef.current) return;
    const res = exchangeGoldForShards(engineRef.current.player.stats, count);
    if (!res.ok) {
      showToast('Oro insuficiente para forjar Cristales Astrales.');
      return;
    }
    engineRef.current.player.stats = res.nextStats;
    setStats({ ...res.nextStats });
    sound.playPickup();
    showToast(`+${count} Cristales Astrales forjados 🌟`);
    engineRef.current.saveCurrentGame();
  }, [showToast]);

  const handleRespawn = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.respawnAtForge();
      setGameState('playing');
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    if (engineRef.current) {
      if (gameState === 'playing') {
        engineRef.current.setGameState('paused');
      } else if (gameState === 'paused') {
        engineRef.current.setGameState('playing');
      }
    }
  }, [gameState]);

  const handleRestart = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.respawnAtForge();
    }
  }, []);

  const handleGoTitle = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.setGameState('title');
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  }, []);

  const handleToggleMusic = useCallback(() => {
    sound.unlock();
    const muted = sound.toggleMusic();
    setIsMusicMuted(muted);
  }, []);

  const openCraftingModal = useCallback(() => {
    sound.playUiClick();
    setStationMode('pocket');
    setCraftingInitialTab('swords');
    setCraftingOpenKey((k) => k + 1);
    setIsCraftingOpen(true);
    engineRef.current?.emitPrologueEvent({ type: 'open_forge' });
  }, []);

  const openRecipesModal = useCallback(() => {
    sound.playUiClick();
    setStationMode('pocket');
    setCraftingInitialTab('recipes');
    setCraftingOpenKey((k) => k + 1);
    setIsCraftingOpen(true);
  }, []);

  const openInventoryModal = useCallback(() => {
    sound.playUiClick();
    setIsInventoryOpen(true);
    engineRef.current?.emitPrologueEvent({ type: 'open_inventory' });
  }, []);

  const openMapModal = useCallback(() => {
    sound.playUiClick();
    setIsMapOpen(true);
    engineRef.current?.emitPrologueEvent({ type: 'open_map' });
  }, []);

  const handleSkipTutorial = useCallback(() => {
    engineRef.current?.emitPrologueEvent({ type: 'skip' });
    showToast('Tutorial omitido. Puedes repetirlo desde 📘 Guía.');
  }, [showToast]);

  const handleRestartTutorial = useCallback(() => {
    engineRef.current?.emitPrologueEvent({ type: 'restart' });
    setIsGuideOpen(false);
    showToast('Tutorial reiniciado desde el Paso 1.');
  }, [showToast]);

  // Tool Selection
  const handleSelectTool = useCallback((tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod') => {
    setActiveTool(tool);
    if (engineRef.current) {
      engineRef.current.setPlayerTool(tool);
    }
  }, []);

  const handleToggleCamera = useCallback(() => {
    if (engineRef.current) {
      const next = engineRef.current.toggleCameraPreset();
      setCameraPreset(next);
    }
  }, []);

  // Virtual Controls
  const handleJoystickMove = useCallback((x: number, y: number) => {
    if (engineRef.current) {
      engineRef.current.joystickX = x;
      engineRef.current.joystickY = y;
    }
  }, []);

  const handleAttack = useCallback(() => {
    if (engineRef.current) engineRef.current.triggerAttack();
  }, []);

  const handleWhirlwind = useCallback(() => {
    if (engineRef.current) engineRef.current.triggerWhirlwind();
  }, []);

  const handleCastMagic = useCallback(() => {
    if (engineRef.current) engineRef.current.triggerMagic();
  }, []);

  const handleIceShield = useCallback(() => {
    if (engineRef.current) engineRef.current.triggerIceShield();
  }, []);

  const handleDash = useCallback(() => {
    if (engineRef.current) engineRef.current.triggerDash();
  }, []);

  const handleUltimate = useCallback(() => {
    if (engineRef.current) engineRef.current.triggerUltimate();
  }, []);

  // Inventory Handlers
  const handleEquipSword = useCallback((swordInput: string | SwordItem) => {
    if (!engineRef.current) return;
    const swordId = typeof swordInput === 'string' ? swordInput : swordInput.id;
    engineRef.current.player.stats.equippedSwordId = swordId;
    engineRef.current.emitPrologueEvent({ type: 'equip_sword' });
    sound.playEquip();
    setStats({ ...engineRef.current.player.stats });
    persistState(engineRef.current.player.stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleEquipArtifact = useCallback((artId: any) => {
    if (!engineRef.current) return;
    engineRef.current.player.stats.equippedArtifactId = artId;
    sound.playEquip();
    setStats({ ...engineRef.current.player.stats });
    persistState(engineRef.current.player.stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUseItem = useCallback((slotIndex: number) => {
    if (!engineRef.current) return;
    const slot = engineRef.current.inventory[slotIndex];
    if (!slot) return;

    const pStats = engineRef.current.player.stats;
    if (slot.type === 'potion') {
      if (slot.healHp) {
        pStats.hp = Math.min(pStats.maxHp, pStats.hp + slot.healHp);
        engineRef.current.particles.emitHeal(engineRef.current.player.x, engineRef.current.player.y);
      }
      if (slot.restoreMp) {
        pStats.mp = Math.min(pStats.maxMp, pStats.mp + slot.restoreMp);
        engineRef.current.particles.emitFrost(engineRef.current.player.x, engineRef.current.player.y, 10);
      }
      if (slot.restoreEnergy) {
        const cap = pStats.maxEnergy || MAX_ENERGY;
        pStats.energy = Math.min(cap, (pStats.energy ?? cap) + slot.restoreEnergy);
        pStats.energyUpdatedAt = Date.now();
      }
      if (slot.shieldGain) {
        pStats.shield = Math.min(Math.max(pStats.maxShield || 0, 600), (pStats.shield || 0) + slot.shieldGain);
        engineRef.current.particles.emitFrost(engineRef.current.player.x, engineRef.current.player.y, 12);
      }
      if (slot.atkBuffSec) {
        pStats.attackBuffTimer = Math.max(pStats.attackBuffTimer || 0, slot.atkBuffSec);
      }
      if (slot.speedBuffSec) {
        pStats.speedBuffTimer = Math.max(pStats.speedBuffTimer || 0, slot.speedBuffSec);
      }
      if (slot.cleanse) {
        pStats.poisonTimer = 0;
        pStats.curseTimer = 0;
      }
    } else if (slot.itemId === 'mat_fish') {
      pStats.hp = Math.min(pStats.maxHp, pStats.hp + 30);
      engineRef.current.particles.emitHeal(engineRef.current.player.x, engineRef.current.player.y);
    } else {
      return;
    }

    sound.playPickup();
    slot.count -= 1;
    if (slot.count <= 0) {
      engineRef.current.inventory[slotIndex] = null;
    }
    const syncedStats = syncStatsResourcesFromInventory(pStats, engineRef.current.inventory);
    engineRef.current.player.stats = syncedStats;
    setInventory([...engineRef.current.inventory]);
    setStats({ ...syncedStats });
    persistState(syncedStats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleDropItem = useCallback((slotIndex: number) => {
    if (!engineRef.current) return;
    engineRef.current.inventory[slotIndex] = null;
    const syncedStats = syncStatsResourcesFromInventory(engineRef.current.player.stats, engineRef.current.inventory);
    engineRef.current.player.stats = syncedStats;
    setInventory([...engineRef.current.inventory]);
    setStats({ ...syncedStats });
    persistState(syncedStats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  // Crafting & +Nv Upgrade Handlers
  const handleCraftSword = useCallback((sword: SwordItem) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const owned = p.stats.unlockedWeapons.includes(sword.id);
    if (owned) {
      p.stats.equippedSwordId = sword.id;
      engineRef.current.emitPrologueEvent({ type: 'equip_sword' });
      sound.playEquip();
      applyStatsSync({ ...p.stats });
      showToast(`⚔️ ¡${sword.name} equipada!`);
      return;
    }
    const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, sword.craftCost);
    if (!spent.ok) {
      sound.playEnergyError();
      return;
    }

    spent.stats.equippedSwordId = sword.id;
    spent.stats.unlockedWeapons = [...spent.stats.unlockedWeapons, sword.id];
    spent.stats.itemsCrafted++;
    p.stats = spent.stats;
    engineRef.current.inventory = spent.inventory;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    engineRef.current.emitPrologueEvent({ type: 'forge' });
    sound.playCraftHammer();
    engineRef.current.particles.emitHitSparks(p.x, p.y, 16, sword.bladeColor);
    engineRef.current.addItemToInventory({
      id: `craft_${Date.now()}`,
      itemId: sword.id,
      name: sword.name,
      type: 'sword',
      icon: sword.isLegendary ? '🌟' : '🗡️',
      count: 1,
      maxStack: 1,
      description: sword.description,
      swordData: sword,
    });

    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [applyStatsSync, showToast, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUpgradeAxe = useCallback((nextTier: AxeTier) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, {
      wood: nextTier.woodCost,
      ...nextTier.extraCost,
    });
    if (!spent.ok) {
      sound.playEnergyError();
      return;
    }
    spent.stats.axeTierIndex = nextTier.id;
    spent.stats.itemsCrafted++;
    p.stats = spent.stats;
    engineRef.current.inventory = spent.inventory;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    engineRef.current.emitPrologueEvent({ type: 'forge' });
    sound.playLevelUp();
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUpgradePickaxe = useCallback((nextTier: PickaxeTier) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, nextTier.cost);
    if (!spent.ok) {
      sound.playEnergyError();
      return;
    }
    spent.stats.pickaxeTierIndex = nextTier.id;
    spent.stats.itemsCrafted++;
    p.stats = spent.stats;
    engineRef.current.inventory = spent.inventory;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    engineRef.current.emitPrologueEvent({ type: 'forge' });
    sound.playLevelUp();
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUpgradeFishingRod = useCallback((nextTier: FishingRodTier) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, nextTier.cost);
    if (!spent.ok) {
      sound.playEnergyError();
      return;
    }
    spent.stats.hasFishingRod = true;
    spent.stats.fishingRodTierIndex = nextTier.id;
    spent.stats.itemsCrafted++;
    p.stats = spent.stats;
    engineRef.current.inventory = spent.inventory;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    engineRef.current.emitPrologueEvent({ type: 'forge' });
    sound.playLevelUp();
    showToast(`¡${nextTier.name} equipada!`);
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState, showToast]);

  const handleCraftArmor = useCallback((armor: ArmorItem) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const owned = p.stats.unlockedArmors.includes(armor.id);
    if (!owned) {
      const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, armor.craftCost);
      if (!spent.ok) {
        sound.playEnergyError();
        return;
      }
      spent.stats.unlockedArmors = [...spent.stats.unlockedArmors, armor.id];
      spent.stats.itemsCrafted++;
      spent.stats.maxHp += armor.bonusHp;
      spent.stats.hp = Math.min(spent.stats.maxHp, spent.stats.hp + armor.bonusHp);
      p.stats = spent.stats;
      engineRef.current.inventory = spent.inventory;
      engineRef.current.emitQuestEvent('item_crafted', 1);
      engineRef.current.emitPrologueEvent({ type: 'forge' });
    }
    p.stats.equippedArmorId = armor.id;
    sound.playLevelUp();
    showToast(`¡${armor.name} equipada!`);
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState, showToast]);

  const handleCraftArtifact = useCallback((artifact: ArtifactItem) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, artifact.craftCost);
    if (!spent.ok) {
      sound.playEnergyError();
      return;
    }
    spent.stats.equippedArtifactId = artifact.id;
    spent.stats.itemsCrafted++;
    p.stats = spent.stats;
    engineRef.current.inventory = spent.inventory;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    engineRef.current.emitPrologueEvent({ type: 'forge' });
    sound.playLevelUp();
    engineRef.current.addItemToInventory({
      id: `craft_art_${Date.now()}`,
      itemId: artifact.id,
      name: artifact.name,
      type: 'artifact',
      icon: artifact.icon,
      count: 1,
      maxStack: 1,
      description: artifact.description,
      artifactData: artifact,
    });
    showToast(`¡${artifact.name} forjada y equipada!`);
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState, showToast]);

  const handleUpgradeGear = useCallback((kind: 'weapon' | 'armor', id: string) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    if (kind === 'weapon') {
      const sword = SWORDS_DATABASE.find((s) => s.id === id);
      if (!sword || !p.stats.unlockedWeapons.includes(id)) return;
      const curLv = p.stats.weaponUpgrades?.[id] || 0;
      if (curLv >= MAX_GEAR_UPGRADE_LEVEL) return;
      const cost = getGearUpgradeCost(sword.tier, curLv, 'weapon');
      const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, cost);
      if (!spent.ok) {
        sound.playEnergyError();
        return;
      }
      spent.stats.weaponUpgrades = { ...(spent.stats.weaponUpgrades || {}), [id]: curLv + 1 };
      spent.stats.itemsCrafted++;
      p.stats = spent.stats;
      engineRef.current.inventory = spent.inventory;
      engineRef.current.emitQuestEvent('item_crafted', 1);
      engineRef.current.emitPrologueEvent({ type: 'forge' });
      sound.playLevelUp();
      engineRef.current.particles.emitHitSparks(p.x, p.y, 18, '#22d3ee');
      showToast(`¡${sword.name} mejorada a +${curLv + 1}!`);
    } else {
      const armorIdx = ARMORS_DATABASE.findIndex((a) => a.id === id);
      const armor = armorIdx >= 0 ? ARMORS_DATABASE[armorIdx] : null;
      if (!armor || !p.stats.unlockedArmors.includes(id)) return;
      const curLv = p.stats.armorUpgrades?.[id] || 0;
      if (curLv >= MAX_GEAR_UPGRADE_LEVEL) return;
      const cost = getGearUpgradeCost(Math.max(2, armorIdx * 2 + 2), curLv, 'armor');
      const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, cost);
      if (!spent.ok) {
        sound.playEnergyError();
        return;
      }
      const prevBonus = calculateArmorUpgradeBonus(curLv);
      const nextBonus = calculateArmorUpgradeBonus(curLv + 1);
      const hpGain = Math.round(armor.bonusHp * nextBonus.hpMult) - Math.round(armor.bonusHp * prevBonus.hpMult);
      spent.stats.armorUpgrades = { ...(spent.stats.armorUpgrades || {}), [id]: curLv + 1 };
      if (hpGain > 0) {
        spent.stats.maxHp += hpGain;
        spent.stats.hp = Math.min(spent.stats.maxHp, spent.stats.hp + hpGain);
      }
      spent.stats.itemsCrafted++;
      p.stats = spent.stats;
      engineRef.current.inventory = spent.inventory;
      engineRef.current.emitQuestEvent('item_crafted', 1);
      engineRef.current.emitPrologueEvent({ type: 'forge' });
      sound.playLevelUp();
      engineRef.current.particles.emitHitSparks(p.x, p.y, 18, '#38bdf8');
      showToast(`¡${armor.name} mejorada a +${curLv + 1}!`);
    }
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState, showToast]);

  const handleCraftPotion = useCallback((type: 'hp' | 'mp' | 'shield') => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;

    if (type === 'hp') {
      const spent =
        p.stats.fish >= 2
          ? spendUnifiedCost(p.stats, engineRef.current.inventory, { fish: 2 })
          : spendUnifiedCost(p.stats, engineRef.current.inventory, { stone: 5, magicEssence: 1 });
      if (!spent.ok) return;
      p.stats = spent.stats;
      engineRef.current.inventory = spent.inventory;
      engineRef.current.addItemToInventory({
        id: `pot_hp_${Date.now()}`,
        itemId: 'potion_hp',
        name: 'Poción de Vida',
        type: 'potion',
        icon: '🧪❤️',
        count: 1,
        maxStack: 20,
        description: 'Restaura +95 HP',
        healHp: 95,
      });
    } else if (type === 'mp') {
      const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, { wood: 10, magicEssence: 2 });
      if (!spent.ok) return;
      p.stats = spent.stats;
      engineRef.current.inventory = spent.inventory;
      engineRef.current.addItemToInventory({
        id: `pot_mp_${Date.now()}`,
        itemId: 'potion_mp',
        name: 'Poción de Maná',
        type: 'potion',
        icon: '🧪💙',
        count: 1,
        maxStack: 20,
        description: 'Restaura +65 MP',
        restoreMp: 65,
      });
    }

    p.stats.itemsCrafted++;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    engineRef.current.emitPrologueEvent({ type: 'forge' });
    sound.playPickup();
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleCraftArmorPiece = useCallback((pieceId: string) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const piece = getArmorPieceById(pieceId);
    if (!piece) return;
    if ((baseStats.unlockedArmorPieces || []).includes(pieceId)) {
      const eq = equipArmorPieceInStats(baseStats, pieceId);
      if (eq.ok) {
        sound.playEquip();
        applyStatsSync(eq.nextStats, baseInv);
        showToast(`Equipada: ${piece.name}`);
      }
      return;
    }
    const spent = spendUnifiedCost(baseStats, baseInv, piece.craftCost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Materiales insuficientes.');
      return;
    }
    // craftArmorPieceInStats normally re-deducts from stats, so grant back or update flags cleanly:
    const forged = craftArmorPieceInStats(baseStats, pieceId);
    if (!forged.ok) {
      sound.playEnergyError();
      showToast(forged.reason || 'No se pudo forjar esta pieza.');
      return;
    }
    const finalStats: PlayerStats = {
      ...spent.stats,
      unlockedArmorPieces: forged.nextStats.unlockedArmorPieces,
      equippedArmorSet: forged.nextStats.equippedArmorSet,
      armorPieceDurability: forged.nextStats.armorPieceDurability,
      itemsCrafted: (spent.stats.itemsCrafted || 0) + 1,
    };
    if (engineRef.current) {
      engineRef.current.emitQuestEvent('item_crafted', 1);
      engineRef.current.emitPrologueEvent({ type: 'forge' });
      engineRef.current.particles.emitHitSparks(
        engineRef.current.player.x,
        engineRef.current.player.y,
        16,
        piece.primaryColor || '#f59e0b'
      );
    }
    sound.playCraftHammer();
    applyStatsSync(finalStats, spent.inventory);
    showToast(`🛡️ ¡${piece.name} forjada y equipada!`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleEquipArmorPiece = useCallback((pieceId: string) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = engineRef.current ? engineRef.current.inventory : inventory;
    const res = equipArmorPieceInStats(baseStats, pieceId, currInv);
    if (!res.ok) {
      sound.playEnergyError();
      showToast('No se pudo equipar esta pieza de armadura.');
      return;
    }
    const piece = getArmorPieceById(pieceId);
    sound.playEquip();
    applyStatsSync(res.nextStats);
    showToast(`🛡️ Equipada: ${piece?.name || pieceId}`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleUnequipArmorPiece = useCallback((slot: ArmorSlot): number | null => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const currInv = [...(engineRef.current ? engineRef.current.inventory : inventory)];
    const backpackCap = getBackpackCapacity(baseStats.backpackLevel ?? 0);
    const res = unequipArmorPieceToBackpack(baseStats, currInv, slot, backpackCap);
    if (!res.ok) return null;
    sound.playUiClick();
    applyStatsSync(res.stats, res.inventory);
    showToast(`🎒 ${res.pieceName || 'Armadura'} guardada en tu mochila`);
    return res.targetSlotIdx;
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleCraftPotionRecipe = useCallback((pot: PotionRecipe) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const spent = spendUnifiedCost(p.stats, engineRef.current.inventory, pot.craftCost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Materiales insuficientes para destilar esta poción.');
      return;
    }
    const nextStats: PlayerStats = {
      ...spent.stats,
      itemsCrafted: (spent.stats.itemsCrafted || 0) + 1,
    };
    p.stats = nextStats;
    engineRef.current.inventory = spent.inventory;
    engineRef.current.addItemToInventory({
      id: `pot_${pot.id}_${Date.now()}`,
      itemId: pot.id,
      name: pot.name,
      type: 'potion',
      icon: '🧪',
      count: 1,
      maxStack: 20,
      description: pot.description,
      healHp: pot.healHp,
      restoreMp: pot.restoreMp,
      restoreEnergy: pot.restoreEnergy,
      shieldGain: pot.shieldGain,
      atkBuffSec: pot.atkBuffSec,
      speedBuffSec: pot.speedBuffSec,
      cleanse: pot.cleanse,
      rarity: pot.rarity,
      flaskShape: pot.flaskShape,
      liquidColor: pot.liquidColor,
    });
    engineRef.current.emitQuestEvent('item_crafted', 1);
    engineRef.current.emitPrologueEvent({ type: 'forge' });
    sound.playPickup();
    showToast(`🧪 ¡${pot.name} destilada!`);
    applyStatsSync(nextStats, [...engineRef.current.inventory]);
  }, [applyStatsSync, showToast]);

  const handleCraftDyeRecipe = useCallback((rec: DyeCraftRecipe) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const spent = spendUnifiedCost(baseStats, baseInv, rec.cost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Materiales insuficientes para destilar este tinte.');
      return;
    }
    const cap = getBackpackCapacity(spent.stats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      {
        ...spent.stats,
        itemsCrafted: (spent.stats.itemsCrafted || 0) + 1,
      },
      spent.inventory,
      { [rec.dyeKey]: 1 },
      cap,
      true
    );
    if (engineRef.current) {
      engineRef.current.emitQuestEvent('item_crafted', 1);
    }
    sound.playPickup();
    applyStatsSync(granted.stats, granted.inventory);
    showToast(`🖌️ ¡${rec.name} destilado! Úsalo en cualquier cofre o estante.`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleCraftCarpentryRecipe = useCallback((rec: CarpentryRecipe) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const spent = spendUnifiedCost(baseStats, baseInv, rec.cost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Materiales insuficientes en Carpintería.');
      return;
    }
    const cap = getBackpackCapacity(spent.stats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      {
        ...spent.stats,
        gold: spent.stats.gold + (rec.output.gold || 0),
        totalGoldEarned: (spent.stats.totalGoldEarned || 0) + (rec.output.gold || 0),
        shield: rec.output.shieldGain
          ? Math.min(Math.max(spent.stats.maxShield || 0, 500), (spent.stats.shield || 0) + rec.output.shieldGain)
          : spent.stats.shield,
        itemsCrafted: (spent.stats.itemsCrafted || 0) + 1,
      },
      spent.inventory,
      {
        wood: rec.output.wood || 0,
        iron: rec.output.iron || 0,
        planks: rec.output.planks || 0,
        coal: rec.output.coal || 0,
        scrap: rec.output.scrap || 0,
      },
      cap,
      true
    );
    sound.playCraftHammer();
    applyStatsSync(granted.stats, granted.inventory);
    showToast(`${rec.icon} ¡${rec.name} completado!`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleRecycleRecipe = useCallback((rec: RecyclingRecipe) => {
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const spent = spendUnifiedCost(baseStats, baseInv, rec.cost);
    if (!spent.ok) {
      sound.playEnergyError();
      showToast('Faltan materiales para reciclar.');
      return;
    }
    const cap = getBackpackCapacity(spent.stats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      {
        ...spent.stats,
        gold: spent.stats.gold + (rec.output.gold || 0),
        totalGoldEarned: (spent.stats.totalGoldEarned || 0) + (rec.output.gold || 0),
        itemsCrafted: (spent.stats.itemsCrafted || 0) + 1,
      },
      spent.inventory,
      {
        scrap: rec.output.scrap || 0,
        coal: rec.output.coal || 0,
        iron: rec.output.iron || 0,
        magicEssence: rec.output.essence || 0,
        diamonds: rec.output.diamonds || 0,
      },
      cap,
      true
    );
    sound.playBuildUpgrade();
    applyStatsSync(granted.stats, granted.inventory);
    showToast(`${rec.icon} ¡${rec.name} procesado!`);
  }, [stats, inventory, applyStatsSync, showToast]);

  const handleActivateSupremeCode = useCallback((code: string): { ok: boolean; message: string } => {
    if (!isSupremeTestCode(code)) {
      sound.playEnergyError();
      return { ok: false, message: 'Código inválido.' };
    }
    const baseStats = engineRef.current ? engineRef.current.player.stats : stats;
    const baseInv = engineRef.current ? engineRef.current.inventory : inventory;
    const res = applySupremeTestCode(baseStats, baseInv);
    sound.playLevelUp();
    applyStatsSync(res.nextStats, res.nextInventory);
    showToast(res.message);
    return { ok: true, message: res.message };
  }, [stats, inventory, applyStatsSync, showToast]);

  // Shop & Promo Codes
  const handleRedeemCode = useCallback((code: string) => {
    const upper = code.trim().toUpperCase();
    if (isSupremeTestCode(upper)) {
      const res = handleActivateSupremeCode(upper);
      return { success: res.ok, message: res.message };
    }
    if (redeemedCodes.includes(upper)) {
      return { success: false, message: '¡Este código promocional ya ha sido canjeado!' };
    }
    const reward = PROMO_CODES[upper];
    if (!reward) {
      return { success: false, message: 'Código no válido. Prueba con MADERA100, DIAMANTE o INMORTAL.' };
    }

    if (!engineRef.current) return { success: false, message: 'Error de simulación' };

    const p = engineRef.current.player;
    const cap = getBackpackCapacity(p.stats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      {
        ...p.stats,
        gold: p.stats.gold + reward.gold,
        totalGoldEarned: (p.stats.totalGoldEarned || 0) + reward.gold,
      },
      engineRef.current.inventory,
      {
        wood: reward.wood || 0,
        stone: reward.stone || 0,
        iron: reward.iron || 0,
        ruby: reward.gems?.ruby || 0,
        sapphire: reward.gems?.sapphire || 0,
        emerald: reward.gems?.emerald || 0,
      },
      cap,
      true
    );
    p.stats = granted.stats;
    engineRef.current.inventory = granted.inventory;
    if (reward.potions) {
      engineRef.current.addItemToInventory({
        id: `promo_pot_${Date.now()}`,
        itemId: 'potion_hp',
        name: 'Poción de Vida',
        type: 'potion',
        icon: '🧪❤️',
        count: reward.potions,
        maxStack: 20,
        description: 'Restaura +95 HP',
        healHp: 95
      });
      engineRef.current.addItemToInventory({
        id: `promo_mp_${Date.now()}`,
        itemId: 'potion_mp',
        name: 'Poción de Maná',
        type: 'potion',
        icon: '🧪💙',
        count: reward.potions,
        maxStack: 20,
        description: 'Restaura +65 MP',
        restoreMp: 65
      });
    }

    const nextCodes = [...redeemedCodes, upper];
    setRedeemedCodes(nextCodes);
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, nextCodes, dailyStreak, lastDailyClaimTime);

    sound.playLevelUp();
    return { success: true, message: reward.message };
  }, [redeemedCodes, mails, dailyStreak, lastDailyClaimTime, persistState, handleActivateSupremeCode]);

  const handleClaimDaily = useCallback(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    if (now - lastDailyClaimTime < dayMs) return;

    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const reward = DAILY_REWARDS[(dailyStreak - 1) % DAILY_REWARDS.length];
    const cap = getBackpackCapacity(p.stats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      {
        ...p.stats,
        gold: p.stats.gold + reward.gold,
        totalGoldEarned: (p.stats.totalGoldEarned || 0) + reward.gold,
      },
      engineRef.current.inventory,
      {
        wood: reward.wood || 0,
        stone: reward.stone || 0,
        iron: reward.iron || 0,
      },
      cap,
      true
    );
    p.stats = granted.stats;
    engineRef.current.inventory = granted.inventory;

    const nextStreak = dailyStreak + 1;
    setDailyStreak(nextStreak);
    setLastDailyClaimTime(now);
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, nextStreak, now);

    sound.playLevelUp();
  }, [lastDailyClaimTime, dailyStreak, mails, redeemedCodes, persistState]);

  const handleBuyItem = useCallback((item: any) => {
    if (!engineRef.current) return false;
    const p = engineRef.current.player;
    if (p.stats.gold < item.cost) return false;

    p.stats.gold -= item.cost;

    if (item.type === 'potion') {
      engineRef.current.addItemToInventory({
        id: `shop_pot_${Date.now()}`,
        itemId: item.value.type === 'hp' ? 'potion_hp' : 'potion_mp',
        name: item.value.type === 'hp' ? 'Poción de Vida' : 'Poción de Maná',
        type: 'potion',
        icon: item.value.type === 'hp' ? '🧪❤️' : '🧪💙',
        count: item.value.count,
        maxStack: 20,
        description: 'Poción comprada en tienda.',
        healHp: item.value.type === 'hp' ? 95 : undefined,
        restoreMp: item.value.type === 'mp' ? 65 : undefined
      });
    } else if (item.type === 'skin') {
      if (!p.stats.unlockedSkins.includes(item.value)) {
        p.stats.unlockedSkins.push(item.value);
      }
      p.stats.appearance.skinId = item.value;
    } else if (item.type === 'pet') {
      p.stats.activePet = item.value;
      sound.playLevelUp();
      engineRef.current.addFloatingText('¡Mascota Activada! 🐾', p.x, p.y - 30, '#facc15');
    } else if (item.type === 'material') {
      if (item.value.iron) {
        const cap = getBackpackCapacity(p.stats.backpackLevel ?? 0);
        const granted = grantResourceBundle(p.stats, engineRef.current.inventory, { iron: item.value.iron }, cap, true);
        p.stats = granted.stats;
        engineRef.current.inventory = granted.inventory;
      }
    }

    sound.playPickup();
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
    return true;
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  // Character Customization & Stats
  const handleAllocateStat = useCallback((statType: 'fuerza' | 'vida' | 'agilidad') => {
    if (!engineRef.current) return;
    const updated = allocateStat(engineRef.current.player.stats, statType);
    engineRef.current.player.stats = updated;
    setStats({ ...updated });
    persistState(updated, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUpdateAppearance = useCallback((app: CharacterAppearance) => {
    if (!engineRef.current) return;
    engineRef.current.player.stats.appearance = app;
    setStats({ ...engineRef.current.player.stats });
    persistState(engineRef.current.player.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleSwitchClass = useCallback((newClass: PlayerClass) => {
    if (!engineRef.current) return;
    engineRef.current.player.stats.playerClass = newClass;
    setStats({ ...engineRef.current.player.stats });
    persistState(engineRef.current.player.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  // Mailbox Handlers
  const handleClaimMail = useCallback((mailId: string) => {
    if (!engineRef.current) return;
    const target = mails.find(m => m.id === mailId);
    if (!target || target.claimed) return;

    target.claimed = true;
    const p = engineRef.current.player;
    const cap = getBackpackCapacity(p.stats.backpackLevel ?? 0);
    const granted = grantResourceBundle(
      {
        ...p.stats,
        gold: p.stats.gold + (target.reward.gold || 0),
        totalGoldEarned: (p.stats.totalGoldEarned || 0) + (target.reward.gold || 0),
      },
      engineRef.current.inventory,
      {
        wood: target.reward.wood || 0,
        stone: target.reward.stone || 0,
        iron: target.reward.iron || 0,
      },
      cap,
      true
    );
    p.stats = granted.stats;
    engineRef.current.inventory = granted.inventory;
    if (target.reward.potions) {
      engineRef.current.addItemToInventory({
        id: `mail_potion_${Date.now()}`,
        itemId: 'potion_hp',
        name: 'Poción de Vida',
        type: 'potion',
        icon: '🧪❤️',
        count: target.reward.potions,
        maxStack: 20,
        description: 'Restaura +95 HP',
        healHp: 95
      });
    }

    const nextMails = [...mails];
    const nextStats = { ...p.stats };
    const nextInv = [...engineRef.current.inventory];

    setMails(nextMails);
    setStats(nextStats);
    setInventory(nextInv);
    persistState(nextStats, nextInv, nextMails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleClaimAllMails = useCallback(() => {
    mails.forEach(m => {
      if (!m.claimed) handleClaimMail(m.id);
    });
  }, [mails, handleClaimMail]);

  const whirlwindCooldownPercent = stats.whirlwindCooldown / stats.whirlwindMaxCooldown;
  const magicCooldownPercent = stats.magicCooldown / stats.magicMaxCooldown;
  const iceShieldCooldownPercent = stats.iceShieldCooldown / stats.iceShieldMaxCooldown;
  const dashCooldownPercent = (stats.dashCooldown ?? 0) / (stats.dashMaxCooldown ?? 3200);
  const ultimateCooldownPercent = (stats.ultimateCooldown ?? 0) / (stats.ultimateMaxCooldown ?? 12000);
  const unclaimedMailCount = mails.filter(m => !m.claimed).length;

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-neutral-950 font-sans select-none">
      {/* Isolated WebGL 3D Scene Container */}
      <div
        ref={canvasMountRef}
        data-testid="game-3d-mount"
        className="absolute inset-0 w-full h-full block cursor-crosshair touch-none"
      />

      {/* Non-blocking portrait rotate hint for narrow vertical phones */}
      {showRotateHint && !dismissRotateHint && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 bg-neutral-950 border border-amber-400 rounded-xl px-3 py-2 shadow-2xl text-[11px] text-amber-100 max-w-[92vw]">
          <span>📱</span>
          <span className="font-semibold">Gira tu dispositivo en horizontal para jugar mejor.</span>
          <button
            onClick={() => setDismissRotateHint(true)}
            className="text-amber-300 font-black px-1 cursor-pointer"
            aria-label="Ocultar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Loot / Discovery Toast Notification */}
      {lootToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 bg-neutral-950/95 border-2 border-yellow-500 rounded-2xl px-4 py-2 shadow-2xl text-yellow-300 font-bold text-xs sm:text-sm flex items-center gap-2">
          <span>🎁</span>
          <span>{lootToast.text}</span>
        </div>
      )}

      {/* Locked Portal Minimum-Level Warning Banner */}
      {portalLockWarning && (
        <div
          data-testid="portal-lock-warning"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[65] w-[92vw] max-w-md bg-neutral-950 border-2 border-red-500 rounded-2xl p-3 shadow-2xl flex items-start gap-2.5 text-neutral-100"
        >
          <span className="text-xl shrink-0">🔒</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs sm:text-sm font-black text-red-400">
              {portalLockWarning.realmName} · Nivel {portalLockWarning.minLevel} requerido
            </div>
            <p className="text-[11px] text-neutral-200 mt-0.5 leading-snug">
              Tu nivel actual es <strong>Nv.{portalLockWarning.currentLevel}</strong>. {portalLockWarning.recommendedTip}
            </p>
          </div>
          <button
            onClick={() => setPortalLockWarning(null)}
            className="text-neutral-400 hover:text-white font-black text-xs px-1 cursor-pointer shrink-0"
            aria-label="Cerrar aviso de portal"
          >
            ✕
          </button>
        </div>
      )}

      {/* Landscape Low-Occlusion HUD */}
      {gameState === 'playing' && (
        <>
          <HUD
            stats={stats}
            quests={quests}
            currentDungeon={currentDungeon}
            currentFloor={currentFloor}
            dayTime={dayTime}
            isMuted={isMuted}
            unclaimedMailCount={unclaimedMailCount}
            activeBoss={activeBoss}
            nearbyNpc={nearbyNpc}
            nearbyInteractable={nearbyInteractable}
            activeEvent={activeEvent}
            activeTool={activeTool}
            cameraPreset={cameraPreset}
            quickHealCount={inventory.reduce((sum, s) => sum + (s && s.type === 'potion' && (s.healHp || 0) > 0 ? s.count : 0), 0)}
            onQuickHeal={() => engineRef.current?.quickHeal()}
            quickMpCount={inventory.reduce((sum, s) => sum + (s && s.type === 'potion' && ((s.restoreMp || 0) > 0 || (s.restoreEnergy || 0) > 0) ? s.count : 0), 0)}
            onQuickRestoreMp={() => engineRef.current?.quickRestoreMp()}
            showTouchControls={settings.showTouchControls}
            backpackUsed={countOccupiedSlots(inventory, getBackpackCapacity(stats.backpackLevel ?? 0)).used}
            backpackCap={getBackpackCapacity(stats.backpackLevel ?? 0)}
            fps={liveFps}
            showFpsCounter={settings.showFpsCounter}
            infernalStatus={infernalStatus}
            onSelectTool={handleSelectTool}
            onToggleCamera={handleToggleCamera}
            onToggleMute={handleToggleMute}
            onTogglePause={handleTogglePause}
            onOpenProfile={() => setIsProfileOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenInventory={openInventoryModal}
            onOpenCrafting={openCraftingModal}
            onOpenRecipes={openRecipesModal}
            onOpenCooking={() => {
              sound.playUiClick();
              setCookingMode('campfire');
              setIsCookingOpen(true);
            }}
            onOpenBestiary={() => {
              sound.playUiClick();
              setIsBestiaryOpen(true);
            }}
            onOpenEnchant={() => {
              sound.playUiClick();
              setIsEnchantOpen(true);
            }}
            onOpenGuild={() => {
              sound.playUiClick();
              setIsGuildOpen(true);
            }}
            weatherInfo={weatherInfo}
            comboLabel={comboLabel}
            onOpenSkills={() => {
              sound.playUiClick();
              setIsCharacterOpen(true);
            }}
            onOpenShop={() => setIsShopOpen(true)}
            onOpenGacha={() => setIsGachaOpen(true)}
            onOpenCharacter={() => setIsCharacterOpen(true)}
            onOpenMailbox={() => setIsMailboxOpen(true)}
            onOpenQuests={() => setIsQuestsOpen(true)}
            onOpenMap={openMapModal}
            onOpenRegionalMap={() => {
              sound.playUiClick();
              setIsRegionalMapOpen(true);
            }}
            onToggleBuildMode={() => {
              sound.playUiClick();
              if (currentDungeon !== 'survival_base') {
                engineRef.current?.enterSurvivalBase();
                setIsBuildMode(true);
              } else {
                setIsBuildMode((v) => !v);
              }
            }}
            isBuildMode={isBuildMode}
            onOpenGuide={() => {
              sound.playUiClick();
              setIsGuideOpen(true);
            }}
            isMusicMuted={isMusicMuted}
            onToggleMusic={handleToggleMusic}
            onClearWaypoint={() => setWaypoint(null)}
            onTrackEventWaypoint={(evt) =>
              setWaypoint({
                id: evt.id,
                label: evt.title,
                x: evt.x,
                y: evt.y,
                icon: evt.icon,
                color: evt.color,
                kind: 'event',
              })
            }
            onEnterInfernalLands={handleEnterInfernalLands}
            onEnterCastle={() => handleEnterCastle('Palacio Imperial Shy Wu Zar')}
            onEnterSurvivalBase={handleEnterSurvivalBase}
            onTalkNpc={() => engineRef.current?.talkToNearestNpc()}
            onInteractNearby={() => engineRef.current?.interactWithNearby()}
            waypoint={waypoint}
            playerPos={playerPos}
            playerFacing={playerFacing}
          />

          {!(isBuildMode && currentDungeon === 'survival_base') && (
            <VirtualControls
              onMove={handleJoystickMove}
              onAttack={handleAttack}
              onWhirlwind={handleWhirlwind}
              onCastMagic={handleCastMagic}
              onIceShield={handleIceShield}
              onDash={handleDash}
              onUltimate={handleUltimate}
              whirlwindCooldownPercent={whirlwindCooldownPercent}
              magicCooldownPercent={magicCooldownPercent}
              iceShieldCooldownPercent={iceShieldCooldownPercent}
              dashCooldownPercent={dashCooldownPercent}
              ultimateCooldownPercent={ultimateCooldownPercent}
              onOpenInventory={openInventoryModal}
              onOpenCrafting={openCraftingModal}
              quickHealCount={inventory.reduce((sum, s) => sum + (s && s.type === 'potion' && (s.healHp || 0) > 0 ? s.count : 0), 0)}
              fishCount={stats.fish}
              quickMpCount={inventory.reduce((sum, s) => sum + (s && s.type === 'potion' && ((s.restoreMp || 0) > 0 || (s.restoreEnergy || 0) > 0) ? s.count : 0), 0)}
              hpPercent={(stats.hp / Math.max(1, stats.maxHp)) * 100}
              mpPercent={(stats.mp / Math.max(1, stats.maxMp)) * 100}
              onQuickHeal={() => engineRef.current?.quickHeal()}
              onQuickRestoreMp={() => engineRef.current?.quickRestoreMp()}
              layout={settings.controlsLayout}
              scale={settings.controlsScale}
              visible={settings.showTouchControls}
              isEditing={isEditingControls}
              onLayoutChange={handleControlsLayoutChange}
              onFinishEdit={() => {
                setIsEditingControls(false);
                showToast('Diseño de controles guardado.');
              }}
              onResetLayout={handleResetControlsLayout}
              unlockedSkills={stats.unlockedSkills}
            />
          )}

          {stats.prologue && !stats.prologue.completed && !stats.prologue.skipped && (
            <PrologueTracker
              prologue={stats.prologue}
              onOpenStory={() => setIsPrologueStoryOpen(true)}
              onOpenGuide={() => {
                sound.playUiClick();
                setIsGuideOpen(true);
              }}
              onOpenCrafting={openCraftingModal}
              onOpenInventory={openInventoryModal}
              onOpenMap={openMapModal}
              onSkip={handleSkipTutorial}
            />
          )}
        </>
      )}

      {/* Base Survival Builder Bar (3 Tiers: Madera / Roble / Salón de Piedra) */}
      {gameState === 'playing' && currentDungeon === 'survival_base' && isBuildMode && !anyModalOpen && (
        <BaseBuilderBar
          stats={stats}
          selectedKind={buildKind}
          rotation={buildRotation}
          nearbyStructure={(() => {
            const list = stats.baseStructures || [];
            let best: BaseStructure | null = null;
            let bestDist = 78;
            for (const s of list) {
              const d = Math.hypot(playerPos.x - s.x, playerPos.y - s.y);
              if (d < bestDist) {
                bestDist = d;
                best = s;
              }
            }
            return best;
          })()}
          movingStructure={movingStructureId ? (stats.baseStructures || []).find((s) => s.id === movingStructureId) || null : null}
          targetValid={buildTargetValid}
          hasTappedCell={Boolean(buildTargetPx)}
          onSelectKind={setBuildKind}
          onRotate={() => setBuildRotation((r) => (r + Math.PI / 2) % (Math.PI * 2))}
          onPlace={() => (movingStructureId ? handleConfirmMoveStructure() : handlePlaceStructure())}
          onUpgradeNearby={handleUpgradeStructure}
          onDemolishNearby={handleDemolishStructure}
          onStartMove={(s) => {
            setMovingStructureId(s.id);
            setBuildRotation(s.rotation || 0);
          }}
          onConfirmMove={handleConfirmMoveStructure}
          onCancelMove={() => setMovingStructureId(null)}
          onClose={() => {
            setMovingStructureId(null);
            setIsBuildMode(false);
          }}
        />
      )}

      {/* 4-second interactive "Abrir cofre" progress bar */}
      {gameState === 'playing' && chestOpenProgress && !anyModalOpen && (
        <div
          data-testid="chest-open-progress"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[65] w-[260px] max-w-[88vw] rounded-xl border border-[#b68947] bg-[#1a130e]/95 px-3 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#f7e7c1]">
            <span className="flex items-center gap-1.5">
              <span>🧰</span>
              <span>Abriendo cofre...</span>
            </span>
            <span className="font-mono text-[#fbbf24]">
              {chestOpenProgress.remainingSec.toFixed(1)}s
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#7c5c33] bg-[#0e0a07]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#fde047] transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.round(chestOpenProgress.progress * 100))}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => engineRef.current?.cancelOpeningChest()}
            className="mt-1.5 w-full rounded border border-[#5f492e] bg-[#2a1f16] py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d6be93] hover:bg-[#3a2a1e]"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* 4-second interactive "Abrir cofre" progress bar */}
      {gameState === 'playing' && chestOpenProgress && !anyModalOpen && (
        <div
          data-testid="chest-open-progress"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[65] w-[260px] max-w-[88vw] rounded-xl border border-[#b68947] bg-[#1a130e]/95 px-3 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#f7e7c1]">
            <span className="flex items-center gap-1.5">
              <span>🧰</span>
              <span>Abriendo cofre...</span>
            </span>
            <span className="font-mono text-[#fbbf24]">
              {chestOpenProgress.remainingSec.toFixed(1)}s
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#7c5c33] bg-[#0e0a07]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#fde047] transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.round(chestOpenProgress.progress * 100))}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => engineRef.current?.cancelOpeningChest()}
            className="mt-1.5 w-full rounded border border-[#5f492e] bg-[#2a1f16] py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d6be93] hover:bg-[#3a2a1e]"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Last Day on Earth Style 30km Regional Map + Energy (500 max, +10/min) */}
      <RegionalMapModal
        isOpen={isRegionalMapOpen}
        stats={stats}
        currentDungeon={currentDungeon}
        playerFacing={playerFacing}
        onClose={() => setIsRegionalMapOpen(false)}
        onTravelToZone={handleTravelToRegionalZone}
        onOpenContinentMap={() => {
          setIsRegionalMapOpen(false);
          setIsMapOpen(true);
        }}
        onReturnToMenu={() => {
          setIsRegionalMapOpen(false);
          handleGoTitle();
        }}
      />

      {/* Interactive GTA V-Style 50x50 km Shy Wu Zar Continent Map */}
      <ContinentMapModal
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        stats={stats}
        quests={quests}
        currentDungeon={currentDungeon}
        playerPos={playerPos}
        waypoint={waypoint}
        activeEvent={activeEvent}
        onSetWaypoint={setWaypoint}
        onTeleport={handleTeleportContinent}
        onOpenShop={() => setIsShopOpen(true)}
        onEnterCastle={handleEnterCastle}
        onEnterCosmicVoid={handleEnterCosmicVoid}
      />

      {/* Gacha Summon Altar Modal */}
      <GachaModal
        isOpen={isGachaOpen}
        onClose={() => setIsGachaOpen(false)}
        stats={stats}
        onPull={handlePullGacha}
        onEquipCompanion={handleEquipCompanion}
        onExchangeShards={handleExchangeShards}
      />

      {/* Gacha-Style Player Profile Modal with 3D Equipped Character & Stats */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        stats={stats}
        quests={quests}
        onOpenCharacterEdit={() => setIsCharacterOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenQuests={() => setIsQuestsOpen(true)}
      />

      {/* Settings Modal (FPS, Graphics, Chunk Distance, Movable Controls, Browser Save) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onStartEditControls={() => setIsEditingControls(true)}
        onResetControlsLayout={handleResetControlsLayout}
        onSaveNow={handleSaveNow}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onResetProgress={handleResetProgress}
        onActivateSupremeCode={handleActivateSupremeCode}
      />

      {/* Imperial RPG Backpack + Hero Center Modal */}
      <InventoryModal
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        inventory={inventory}
        stats={stats}
        onEquipSword={handleEquipSword}
        onEquipArtifact={handleEquipArtifact}
        onEquipArmorPiece={handleEquipArmorPiece}
        onUnequipArmorPiece={handleUnequipArmorPiece}
        onAllocateStat={handleAllocateStat}
        onUnlockSkill={handleUnlockSkill}
        onUpgradeSkill={handleUpgradeSkill}
        onUseItem={handleUseItem}
        onSplitItem={handleSplitInventoryItem}
        onDropItem={handleDropItem}
      />

      {/* Dual-Panel Storage Chest / Shelf + Dye Customization Modal */}
      <StorageChestModal
        isOpen={isStorageOpen}
        onClose={() => setIsStorageOpen(false)}
        stats={stats}
        inventory={inventory}
        chestStructure={
          (stats.baseStructures || []).find((s) => s.id === activeChestId) || {
            id: activeChestId,
            kind: activeChestKind,
            tier: 1,
            gx: 0,
            gy: 0,
            x: 0,
            y: 0,
            rotation: 0,
            hp: 100,
            maxHp: 100,
          }
        }
        onDepositItem={(cId, invIdx) => handleDepositChestItem(cId, invIdx)}
        onWithdrawItem={(cId, cIdx) => handleWithdrawChestItem(cId, cIdx)}
        onTakeAll={handleTakeAllChest}
        onDepositAll={handleDepositAllChest}
        onSortChest={handleSortChest}
        onUseInventoryItem={handleUseItem}
        onSplitInventoryItem={handleSplitInventoryItem}
        onDropInventoryItem={handleDropItem}
        onApplyChestDye={handleApplyChestDye}
      />

      {/* World / Dungeon Chest Dual-Panel Loot Modal */}
      {lootChest && (
        <StorageChestModal
          isOpen={true}
          lootMode={true}
          lootTitle={`${lootChest.title}${lootChest.gold > 0 ? ` · +${lootChest.gold} Oro` : ''}`}
          externalSlots={lootChest.slots}
          onClose={() => setLootChest(null)}
          stats={stats}
          inventory={inventory}
          chestStructure={{
            id: lootChest.chestKey,
            kind: 'storage_chest',
            tier: 1,
            gx: 0,
            gy: 0,
            x: 0,
            y: 0,
            rotation: 0,
            hp: 100,
            maxHp: 100,
          }}
          onDepositItem={handleDepositLootChestItem}
          onWithdrawItem={handleWithdrawLootChestItem}
          onTakeAll={handleTakeAllLootChest}
          onDepositAll={handleDepositAllLootChest}
          onSortChest={handleSortLootChest}
          onUseInventoryItem={handleUseItem}
          onSplitInventoryItem={handleSplitInventoryItem}
          onDropInventoryItem={handleDropItem}
          onApplyChestDye={() => {}}
        />
      )}

      {/* World / Dungeon Chest Dual-Panel Loot Modal */}
      {lootChest && (
        <StorageChestModal
          isOpen={true}
          lootMode={true}
          lootTitle={`${lootChest.title}${lootChest.gold > 0 ? ` · +${lootChest.gold} Oro` : ''}`}
          externalSlots={lootChest.slots}
          onClose={() => setLootChest(null)}
          stats={stats}
          inventory={inventory}
          chestStructure={{
            id: lootChest.chestKey,
            kind: 'storage_chest',
            tier: 1,
            gx: 0,
            gy: 0,
            x: 0,
            y: 0,
            rotation: 0,
            hp: 100,
            maxHp: 100,
          }}
          onDepositItem={handleDepositLootChestItem}
          onWithdrawItem={handleWithdrawLootChestItem}
          onTakeAll={handleTakeAllLootChest}
          onDepositAll={handleDepositAllLootChest}
          onSortChest={handleSortLootChest}
          onUseInventoryItem={handleUseItem}
          onSplitInventoryItem={handleSplitInventoryItem}
          onDropInventoryItem={handleDropItem}
          onApplyChestDye={() => {}}
        />
      )}

      {/* Crafting / Forge Modal (Strict Pocket vs Base Station Isolation) */}
      <CraftingModal
        stationMode={stationMode}
        stats={stats}
        inventory={inventory}
        isOpen={isCraftingOpen}
        onClose={() => setIsCraftingOpen(false)}
        onCraftSword={handleCraftSword}
        onUpgradeAxe={handleUpgradeAxe}
        onUpgradePickaxe={handleUpgradePickaxe}
        onUpgradeFishingRod={handleUpgradeFishingRod}
        onCraftArmor={handleCraftArmor}
        onCraftArmorPiece={handleCraftArmorPiece}
        onEquipArmorPiece={handleEquipArmorPiece}
        onCraftArtifact={handleCraftArtifact}
        onCraftPotion={handleCraftPotion}
        onCraftPotionRecipe={handleCraftPotionRecipe}
        onCraftDyeRecipe={handleCraftDyeRecipe}
        onCraftCarpentryRecipe={handleCraftCarpentryRecipe}
        onRecycleRecipe={handleRecycleRecipe}
        onSalvageInventorySlot={handleSalvageInventorySlot}
        onUpgradeGear={handleUpgradeGear}
        onRepairGear={handleRepairGear}
        onCraftEssentialRecipe={handleCraftEssentialRecipe}
        onStartSmelt={handleStartSmelt}
        onCollectSmelt={handleCollectSmelt}
        onDepositChestItem={(invIdx) => handleDepositChestItem(invIdx)}
        onWithdrawChestItem={(chestIdx) => handleWithdrawChestItem(chestIdx)}
        onOpenBuildMode={() => {
          if (currentDungeon !== 'survival_base') {
            engineRef.current?.enterSurvivalBase();
          }
          setIsBuildMode(true);
        }}
        initialTab={craftingInitialTab}
        openKey={craftingOpenKey}
      />

      {/* Quests, Daily/Weekly/Monthly, 4x20 Elemental Chains & Rank Modal */}
      <QuestsModal
        isOpen={isQuestsOpen}
        onClose={() => setIsQuestsOpen(false)}
        stats={stats}
        quests={quests}
        onClaimQuest={handleClaimQuest}
        onClaimMilestone={handleClaimMilestone}
        onFocusElement={handleFocusElement}
      />

      {/* NPC Dialog Modal (Old Wizards, Fallen Heroes & Intellectual Scholars) */}
      <NpcModal
        npc={activeNpc}
        blessingClaimed={activeNpc ? claimedBlessings.includes(activeNpc.id) : false}
        riddleSolved={Boolean(activeNpc?.riddle && (stats.riddlesSolved || []).includes(activeNpc.riddle.id))}
        onClose={() => setActiveNpc(null)}
        onClaimBlessing={handleClaimNpcBlessing}
        onAnswerRiddle={handleAnswerRiddle}
      />

      {/* Merchant Shop, Promo Codes & Daily Rewards Modal */}
      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        stats={stats}
        redeemedCodes={redeemedCodes}
        lastDailyClaimTime={lastDailyClaimTime}
        dailyStreak={dailyStreak}
        onRedeemCode={handleRedeemCode}
        onClaimDaily={handleClaimDaily}
        onBuyItem={handleBuyItem}
      />

      {/* Character Customization & Stat Points Modal */}
      <CharacterModal
        isOpen={isCharacterOpen}
        onClose={() => setIsCharacterOpen(false)}
        stats={stats}
        onAllocateStat={handleAllocateStat}
        onUpdateAppearance={handleUpdateAppearance}
        onSwitchClass={handleSwitchClass}
        onUnlockSkill={handleUnlockSkill}
        onUpgradeSkill={handleUpgradeSkill}
        onUnequipArmorPiece={handleUnequipArmorPiece}
      />

      {/* System Mailbox Modal */}
      <MailboxModal
        isOpen={isMailboxOpen}
        onClose={() => setIsMailboxOpen(false)}
        mails={mails}
        onClaimMail={handleClaimMail}
        onClaimAll={handleClaimAllMails}
      />

      {/* Game State Modals (Title with Class & Difficulty, Paused, Has Caído Roguelite, Victory) */}
      <GameModals
        state={gameState}
        stats={stats}
        fallenInfo={fallenInfo}
        isMusicMuted={isMusicMuted}
        onToggleMusic={handleToggleMusic}
        onOpenGuide={() => {
          sound.playUiClick();
          setIsGuideOpen(true);
        }}
        onStart={handleStart}
        onChangeDifficulty={handleChangeDifficulty}
        onResume={handleTogglePause}
        onRespawn={handleRespawn}
        onRestart={handleRestart}
        onGoTitle={handleGoTitle}
      />

      {/* Guide & Instructions Manual Modal */}
      <GuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        stats={stats}
        onOpenStory={() => {
          setIsGuideOpen(false);
          setIsPrologueStoryOpen(true);
        }}
        onRestartTutorial={handleRestartTutorial}
        onSkipTutorial={handleSkipTutorial}
      />

      {/* Cooking, Survival & Rest Modal */}
      <CookingModal
        isOpen={isCookingOpen}
        stats={stats}
        mode={cookingMode}
        dayTime={dayTime}
        onClose={() => setIsCookingOpen(false)}
        onCookRecipe={(recipe) => {
          engineRef.current?.cookRecipe(recipe);
        }}
        onConsumeDish={(dishId) => {
          engineRef.current?.consumeFoodDish(dishId);
        }}
        onRestInBed={() => {
          engineRef.current?.restInBed();
        }}
      />

      {/* Phase 3: Imperial Bestiary Codex */}
      <BestiaryModal
        isOpen={isBestiaryOpen}
        stats={stats}
        onClose={() => setIsBestiaryOpen(false)}
        onClaimReward={(entryId) => engineRef.current?.claimBestiaryReward(entryId)}
      />

      {/* Phase 4: Elemental Rune & Enchanting Altar */}
      <EnchantModal
        isOpen={isEnchantOpen}
        stats={stats}
        onClose={() => setIsEnchantOpen(false)}
        onUpgradeRune={(runeId) => engineRef.current?.upgradeRune(runeId)}
        onEquipRune={(runeId) => engineRef.current?.equipRune(runeId)}
      />

      {/* Phase 4: Imperial Guild (Bounties, Achievements & AI Companions) */}
      <GuildModal
        isOpen={isGuildOpen}
        stats={stats}
        onClose={() => setIsGuildOpen(false)}
        onClaimBounty={(bountyId) => engineRef.current?.claimGuildBounty(bountyId)}
        onClaimAchievement={(achId) => engineRef.current?.claimGuildAchievement(achId)}
        onSelectPet={(pet) => engineRef.current?.setActivePet(pet)}
      />

      {/* Non-blocking Tutorial Spotlight (ONLY active during tutorial) */}
      {gameState === 'playing' && stats.prologue && !isPrologueStoryOpen && !isGuideOpen && !isEditingControls && bootDone && !portalTransition && (
        <TutorialSpotlight prologue={stats.prologue} enabled={true} />
      )}

      {/* Prologue Story Modal (Zar Du & 4 Elemental Rooms) */}
      <PrologueStoryModal
        isOpen={isPrologueStoryOpen}
        onComplete={handleCompletePrologueStory}
      />

      {/* Thematic Portal Loading Screen */}
      {portalTransition && (
        <PortalLoadingOverlay transition={portalTransition} />
      )}

      {/* Startup Loading Screen */}
      {!bootDone && (
        <StartupLoadingScreen progress={bootProgress} stageLabel={bootStage} />
      )}
    </main>
  );
}

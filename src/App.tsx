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
  GachaPullResult,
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
import { sound } from './game/sound';
import { 
  SWORDS_DATABASE, 
  AXE_TIERS, 
  PICKAXE_TIERS,
  ARTIFACTS_DATABASE, 
  PROMO_CODES, 
  DAILY_REWARDS, 
  allocateStat 
} from './game/rules';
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
import { setupAndroidLifecycle } from './utils/androidBridge';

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
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number }>({ x: 600, y: 600 });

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
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isCharacterOpen, setIsCharacterOpen] = useState(false);
  const [isMailboxOpen, setIsMailboxOpen] = useState(false);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isGachaOpen, setIsGachaOpen] = useState(false);
  const [waypoint, setWaypoint] = useState<WaypointTarget | null>(null);

  // Toast banner
  const [lootToast, setLootToast] = useState<{ text: string } | null>(null);

  const showToast = useCallback((text: string) => {
    setLootToast({ text });
    setTimeout(() => setLootToast(null), 3800);
  }, []);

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
    isGachaOpen ||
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
    setIsGachaOpen(false);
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

  const handleResetControlsLayout = useCallback(() => {
    const clean: ControlsLayout = {
      joystick: { ...DEFAULT_CONTROLS_LAYOUT.joystick },
      quickActions: { ...DEFAULT_CONTROLS_LAYOUT.quickActions },
      attack: { ...DEFAULT_CONTROLS_LAYOUT.attack },
      whirlwind: { ...DEFAULT_CONTROLS_LAYOUT.whirlwind },
      magic: { ...DEFAULT_CONTROLS_LAYOUT.magic },
      iceShield: { ...DEFAULT_CONTROLS_LAYOUT.iceShield },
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
          }
        },
        onGameStateChange: (state) => {
          setGameState(state);
        },
        onOpenInventory: () => setIsInventoryOpen(true),
        onOpenCrafting: () => setIsCraftingOpen(true),
        onOpenShop: () => setIsShopOpen(true),
        onOpenCharacter: () => setIsCharacterOpen(true),
        onOpenMailbox: () => setIsMailboxOpen(true),
        onOpenQuests: () => setIsQuestsOpen(true),
        onOpenProfile: () => setIsProfileOpen(true),
        onOpenSettings: () => setIsSettingsOpen(true),
        onOpenMap: () => setIsMapOpen((prev) => !prev),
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
          let msg = `¡Cofre abierto! +${loot.gold} 🪙 Oro, +${loot.wood} 🪵 Madera`;
          if (loot.swordName) msg += ` y ${loot.swordName}`;
          if (loot.artifactName) msg += ` y ${loot.artifactName}`;
          showToast(msg);
        },
        onInventoryUpdate: (updatedInv) => {
          setInventory([...updatedInv]);
        },
        onCameraPresetChange: (preset) => {
          setCameraPreset(preset);
        }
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
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [anyModalOpen, closeAllModals]);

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

  // Inventory Handlers
  const handleEquipSword = useCallback((swordInput: string | SwordItem) => {
    if (!engineRef.current) return;
    const swordId = typeof swordInput === 'string' ? swordInput : swordInput.id;
    engineRef.current.player.stats.equippedSwordId = swordId;
    sound.playLevelUp();
    setStats({ ...engineRef.current.player.stats });
    persistState(engineRef.current.player.stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleEquipArtifact = useCallback((artId: any) => {
    if (!engineRef.current) return;
    engineRef.current.player.stats.equippedArtifactId = artId;
    sound.playLevelUp();
    setStats({ ...engineRef.current.player.stats });
    persistState(engineRef.current.player.stats, inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUseItem = useCallback((slotIndex: number) => {
    if (!engineRef.current) return;
    const slot = engineRef.current.inventory[slotIndex];
    if (!slot) return;

    if (slot.type === 'potion') {
      if (slot.healHp) {
        engineRef.current.player.stats.hp = Math.min(
          engineRef.current.player.stats.maxHp,
          engineRef.current.player.stats.hp + slot.healHp
        );
        engineRef.current.particles.emitHeal(engineRef.current.player.x, engineRef.current.player.y);
      }
      if (slot.restoreMp) {
        engineRef.current.player.stats.mp = Math.min(
          engineRef.current.player.stats.maxMp,
          engineRef.current.player.stats.mp + slot.restoreMp
        );
        engineRef.current.particles.emitFrost(engineRef.current.player.x, engineRef.current.player.y, 10);
      }
      sound.playPickup();

      slot.count -= 1;
      if (slot.count <= 0) {
        engineRef.current.inventory[slotIndex] = null;
      }
      setInventory([...engineRef.current.inventory]);
      setStats({ ...engineRef.current.player.stats });
      persistState(engineRef.current.player.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
    }
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleDropItem = useCallback((slotIndex: number) => {
    if (!engineRef.current) return;
    engineRef.current.inventory[slotIndex] = null;
    setInventory([...engineRef.current.inventory]);
    persistState(engineRef.current.player.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  // Helper to deduct extended crafting costs (incl. dreamEssence & gems)
  const deductCraftCost = (
    p: GameEngine['player'],
    cost?: { wood?: number; stone?: number; iron?: number; gold?: number; gems?: number; essence?: number; dreamEssence?: number }
  ): boolean => {
    if (!cost) return false;
    const totalGems = p.stats.gems.ruby + p.stats.gems.sapphire + p.stats.gems.emerald;
    if (
      p.stats.wood < (cost.wood || 0) ||
      p.stats.stone < (cost.stone || 0) ||
      p.stats.iron < (cost.iron || 0) ||
      p.stats.gold < (cost.gold || 0) ||
      totalGems < (cost.gems || 0) ||
      p.stats.magicEssence < (cost.essence || 0) ||
      (p.stats.dreamEssence || 0) < (cost.dreamEssence || 0)
    ) {
      return false;
    }
    p.stats.wood -= cost.wood || 0;
    p.stats.stone -= cost.stone || 0;
    p.stats.iron -= cost.iron || 0;
    p.stats.gold -= cost.gold || 0;
    p.stats.magicEssence -= cost.essence || 0;
    p.stats.dreamEssence = (p.stats.dreamEssence || 0) - (cost.dreamEssence || 0);
    let rem = cost.gems || 0;
    for (const key of ['ruby', 'sapphire', 'emerald'] as const) {
      if (rem <= 0) break;
      const take = Math.min(p.stats.gems[key], rem);
      p.stats.gems[key] -= take;
      rem -= take;
    }
    return true;
  };

  // Crafting Handlers
  const handleCraftSword = useCallback((sword: SwordItem) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    if (!deductCraftCost(p, sword.craftCost)) return;

    p.stats.equippedSwordId = sword.id;
    if (!p.stats.unlockedWeapons.includes(sword.id)) p.stats.unlockedWeapons.push(sword.id);
    p.stats.itemsCrafted++;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    sound.playLevelUp();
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
      swordData: sword
    });

    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUpgradeAxe = useCallback((nextTier: AxeTier) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    if (!deductCraftCost(p, { wood: nextTier.woodCost, ...nextTier.extraCost })) return;
    p.stats.axeTierIndex = nextTier.id;
    p.stats.itemsCrafted++;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    sound.playLevelUp();
    setStats({ ...p.stats });
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUpgradePickaxe = useCallback((nextTier: PickaxeTier) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    if (!deductCraftCost(p, nextTier.cost)) return;
    p.stats.pickaxeTierIndex = nextTier.id;
    p.stats.itemsCrafted++;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    sound.playLevelUp();
    setStats({ ...p.stats });
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  const handleUpgradeFishingRod = useCallback((nextTier: FishingRodTier) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    if (!deductCraftCost(p, nextTier.cost)) return;
    p.stats.hasFishingRod = true;
    p.stats.fishingRodTierIndex = nextTier.id;
    p.stats.itemsCrafted++;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    sound.playLevelUp();
    showToast(`¡${nextTier.name} equipada!`);
    setStats({ ...p.stats });
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState, showToast]);

  const handleCraftArmor = useCallback((armor: ArmorItem) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const owned = p.stats.unlockedArmors.includes(armor.id);
    if (!owned) {
      if (!deductCraftCost(p, armor.craftCost)) return;
      p.stats.unlockedArmors.push(armor.id);
      p.stats.itemsCrafted++;
      engineRef.current.emitQuestEvent('item_crafted', 1);
      p.stats.maxHp += armor.bonusHp;
      p.stats.hp = Math.min(p.stats.maxHp, p.stats.hp + armor.bonusHp);
    }
    p.stats.equippedArmorId = armor.id;
    sound.playLevelUp();
    showToast(`¡${armor.name} equipada!`);
    setStats({ ...p.stats });
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState, showToast]);

  const handleCraftArtifact = useCallback((artifact: ArtifactItem) => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;
    if (!deductCraftCost(p, artifact.craftCost)) return;
    p.stats.equippedArtifactId = artifact.id;
    p.stats.itemsCrafted++;
    engineRef.current.emitQuestEvent('item_crafted', 1);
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
      artifactData: artifact
    });
    showToast(`¡${artifact.name} forjada y equipada!`);
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState, showToast]);

  const handleCraftPotion = useCallback((type: 'hp' | 'mp' | 'shield') => {
    if (!engineRef.current) return;
    const p = engineRef.current.player;

    if (type === 'hp') {
      const byFish = p.stats.fish >= 2;
      const byStone = p.stats.stone >= 5 && p.stats.magicEssence >= 1;
      if (byFish) {
        p.stats.fish -= 2;
      } else if (byStone) {
        p.stats.stone -= 5;
        p.stats.magicEssence -= 1;
      } else {
        return;
      }
      engineRef.current.addItemToInventory({
        id: `pot_hp_${Date.now()}`,
        itemId: 'potion_hp',
        name: 'Poción de Vida',
        type: 'potion',
        icon: '🧪❤️',
        count: 1,
        maxStack: 10,
        description: 'Restaura +45 HP',
        healHp: 45
      });
    } else if (type === 'mp') {
      if (p.stats.wood < 10 || p.stats.magicEssence < 2) return;
      p.stats.wood -= 10;
      p.stats.magicEssence -= 2;
      engineRef.current.addItemToInventory({
        id: `pot_mp_${Date.now()}`,
        itemId: 'potion_mp',
        name: 'Poción de Maná',
        type: 'potion',
        icon: '🧪💙',
        count: 1,
        maxStack: 10,
        description: 'Restaura +35 MP',
        restoreMp: 35
      });
    }

    p.stats.itemsCrafted++;
    engineRef.current.emitQuestEvent('item_crafted', 1);
    sound.playPickup();
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, redeemedCodes, dailyStreak, lastDailyClaimTime, engineRef.current.quests);
  }, [mails, redeemedCodes, dailyStreak, lastDailyClaimTime, persistState]);

  // Shop & Promo Codes
  const handleRedeemCode = useCallback((code: string) => {
    const upper = code.trim().toUpperCase();
    if (redeemedCodes.includes(upper)) {
      return { success: false, message: '¡Este código promocional ya ha sido canjeado!' };
    }
    const reward = PROMO_CODES[upper];
    if (!reward) {
      return { success: false, message: 'Código no válido. Prueba con MADERA100, DIAMANTE o INMORTAL.' };
    }

    if (!engineRef.current) return { success: false, message: 'Error de simulación' };

    const p = engineRef.current.player;
    p.stats.gold += reward.gold;
    p.stats.totalGoldEarned = (p.stats.totalGoldEarned || 0) + reward.gold;
    p.stats.wood += reward.wood;
    if (reward.stone) p.stats.stone += reward.stone;
    if (reward.iron) p.stats.iron += reward.iron;
    if (reward.gems) {
      p.stats.gems.ruby += reward.gems.ruby || 0;
      p.stats.gems.sapphire += reward.gems.sapphire || 0;
      p.stats.gems.emerald += reward.gems.emerald || 0;
    }
    if (reward.potions) {
      engineRef.current.addItemToInventory({
        id: `promo_pot_${Date.now()}`,
        itemId: 'potion_hp',
        name: 'Poción de Vida',
        type: 'potion',
        icon: '🧪❤️',
        count: reward.potions,
        maxStack: 10,
        description: 'Restaura +45 HP',
        healHp: 45
      });
      engineRef.current.addItemToInventory({
        id: `promo_mp_${Date.now()}`,
        itemId: 'potion_mp',
        name: 'Poción de Maná',
        type: 'potion',
        icon: '🧪💙',
        count: reward.potions,
        maxStack: 10,
        description: 'Restaura +35 MP',
        restoreMp: 35
      });
    }

    const nextCodes = [...redeemedCodes, upper];
    setRedeemedCodes(nextCodes);
    setStats({ ...p.stats });
    setInventory([...engineRef.current.inventory]);
    persistState(p.stats, engineRef.current.inventory, mails, nextCodes, dailyStreak, lastDailyClaimTime);

    sound.playLevelUp();
    return { success: true, message: reward.message };
  }, [redeemedCodes, mails, dailyStreak, lastDailyClaimTime, persistState]);

  const handleClaimDaily = useCallback(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    if (now - lastDailyClaimTime < dayMs) return;

    if (!engineRef.current) return;
    const p = engineRef.current.player;
    const reward = DAILY_REWARDS[(dailyStreak - 1) % DAILY_REWARDS.length];

    p.stats.gold += reward.gold;
    p.stats.totalGoldEarned = (p.stats.totalGoldEarned || 0) + reward.gold;
    p.stats.wood += reward.wood;
    if (reward.stone) p.stats.stone += reward.stone;
    if (reward.iron) p.stats.iron += reward.iron;

    const nextStreak = dailyStreak + 1;
    setDailyStreak(nextStreak);
    setLastDailyClaimTime(now);
    setStats({ ...p.stats });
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
        maxStack: 10,
        description: 'Poción comprada en tienda.',
        healHp: item.value.type === 'hp' ? 45 : undefined,
        restoreMp: item.value.type === 'mp' ? 35 : undefined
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
      if (item.value.iron) p.stats.iron += item.value.iron;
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
    if (target.reward.gold) {
      p.stats.gold += target.reward.gold;
      p.stats.totalGoldEarned = (p.stats.totalGoldEarned || 0) + target.reward.gold;
    }
    if (target.reward.wood) p.stats.wood += target.reward.wood;
    if (target.reward.stone) p.stats.stone += target.reward.stone;
    if (target.reward.iron) p.stats.iron += target.reward.iron;
    if (target.reward.potions) {
      engineRef.current.addItemToInventory({
        id: `mail_potion_${Date.now()}`,
        itemId: 'potion_hp',
        name: 'Poción de Vida',
        type: 'potion',
        icon: '🧪❤️',
        count: target.reward.potions,
        maxStack: 10,
        description: 'Restaura +45 HP',
        healHp: 45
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
            fps={liveFps}
            showFpsCounter={settings.showFpsCounter}
            infernalStatus={infernalStatus}
            onSelectTool={handleSelectTool}
            onToggleCamera={handleToggleCamera}
            onToggleMute={handleToggleMute}
            onTogglePause={handleTogglePause}
            onOpenProfile={() => setIsProfileOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenInventory={() => setIsInventoryOpen(true)}
            onOpenCrafting={() => setIsCraftingOpen(true)}
            onOpenShop={() => setIsShopOpen(true)}
            onOpenGacha={() => setIsGachaOpen(true)}
            onOpenCharacter={() => setIsCharacterOpen(true)}
            onOpenMailbox={() => setIsMailboxOpen(true)}
            onOpenQuests={() => setIsQuestsOpen(true)}
            onOpenMap={() => setIsMapOpen(true)}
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
            onTalkNpc={() => engineRef.current?.talkToNearestNpc()}
            onInteractNearby={() => engineRef.current?.interactWithNearby()}
            waypoint={waypoint}
            playerPos={playerPos}
          />

          <VirtualControls
            onMove={handleJoystickMove}
            onAttack={handleAttack}
            onWhirlwind={handleWhirlwind}
            onCastMagic={handleCastMagic}
            onIceShield={handleIceShield}
            whirlwindCooldownPercent={whirlwindCooldownPercent}
            magicCooldownPercent={magicCooldownPercent}
            onOpenInventory={() => setIsInventoryOpen(true)}
            onOpenCrafting={() => setIsCraftingOpen(true)}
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
          />
        </>
      )}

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
      />

      {/* 20-Slot Inventory Grid Modal */}
      <InventoryModal
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        inventory={inventory}
        stats={stats}
        onEquipSword={handleEquipSword}
        onEquipArtifact={handleEquipArtifact}
        onUseItem={handleUseItem}
        onDropItem={handleDropItem}
      />

      {/* Crafting / Forge Modal */}
      <CraftingModal
        stats={stats}
        isOpen={isCraftingOpen}
        onClose={() => setIsCraftingOpen(false)}
        onCraftSword={handleCraftSword}
        onUpgradeAxe={handleUpgradeAxe}
        onUpgradePickaxe={handleUpgradePickaxe}
        onUpgradeFishingRod={handleUpgradeFishingRod}
        onCraftArmor={handleCraftArmor}
        onCraftArtifact={handleCraftArtifact}
        onCraftPotion={handleCraftPotion}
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
        onStart={handleStart}
        onChangeDifficulty={handleChangeDifficulty}
        onResume={handleTogglePause}
        onRespawn={handleRespawn}
        onRestart={handleRestart}
        onGoTitle={handleGoTitle}
      />
    </main>
  );
}

import React from 'react';
import {
  BossStatusInfo,
  DungeonId,
  NearbyInteractable,
  NpcEntity,
  PlayerStats,
  QuestsState,
  WaypointTarget,
  WorldEventState,
} from '../game/types';
import { SWORDS_DATABASE, ARMORS_DATABASE, CLASS_PROFILES, getAscensionTier } from '../game/rules';
import {
  DIFFICULTY_PROFILES,
  ELEMENT_META,
  getNextGuidedMission,
  getPlayerRankInfo,
  getUnclaimedQuestCount,
} from '../game/quests';
import { INFERNAL_BIOME_LABELS, InfernalBiome } from '../game/infernalChunks';
import { getWaypointGuidance } from '../game/shyWuZar';
import { getCompanionById } from '../game/gacha';
import { getRegionalZoneById } from '../game/regionalMap';
import { Minimap } from './Minimap';

interface InfernalStatusInfo {
  biome: InfernalBiome;
  loadedChunks: number;
  cx: number;
  cy: number;
}

interface HUDProps {
  stats: PlayerStats;
  quests: QuestsState;
  currentDungeon: DungeonId;
  currentFloor: number;
  dayTime: number;
  isMuted: boolean;
  unclaimedMailCount: number;
  activeBoss: BossStatusInfo | null;
  nearbyNpc: NpcEntity | null;
  nearbyInteractable?: NearbyInteractable | null;
  activeEvent?: WorldEventState | null;
  activeTool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod';
  cameraPreset: 'iso' | 'close';
  fps?: number | null;
  showFpsCounter?: boolean;
  infernalStatus?: InfernalStatusInfo | null;
  onSelectTool: (tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod') => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenInventory: () => void;
  onOpenCrafting: () => void;
  onOpenShop: () => void;
  onOpenGacha?: () => void;
  onOpenCharacter: () => void;
  onOpenMailbox: () => void;
  onOpenQuests: () => void;
  onOpenMap: () => void;
  onOpenRegionalMap?: () => void;
  onToggleBuildMode?: () => void;
  isBuildMode?: boolean;
  onOpenGuide?: () => void;
  isMusicMuted?: boolean;
  onToggleMusic?: () => void;
  onClearWaypoint?: () => void;
  onTrackEventWaypoint?: (evt: WorldEventState) => void;
  onEnterInfernalLands?: () => void;
  onEnterCastle?: () => void;
  onEnterSurvivalBase?: () => void;
  onTalkNpc: () => void;
  onInteractNearby?: () => void;
  quickHealCount?: number;
  onQuickHeal?: () => void;
  waypoint?: WaypointTarget | null;
  playerPos: { x: number; y: number };
}

function getRarityBorder(tier: number, isLegendary?: boolean): string {
  if (isLegendary || tier >= 10) return 'border-amber-400';
  if (tier >= 7) return 'border-purple-400';
  if (tier >= 5) return 'border-sky-400';
  if (tier >= 3) return 'border-emerald-400';
  return 'border-neutral-500';
}

export const HUD: React.FC<HUDProps> = ({
  stats,
  quests,
  currentDungeon,
  currentFloor,
  dayTime,
  unclaimedMailCount,
  activeBoss,
  nearbyNpc,
  nearbyInteractable,
  activeEvent,
  activeTool,
  cameraPreset,
  fps,
  showFpsCounter,
  infernalStatus,
  onSelectTool,
  onToggleCamera,
  onTogglePause,
  onOpenProfile,
  onOpenSettings,
  onOpenInventory,
  onOpenShop,
  onOpenGacha,
  onOpenMailbox,
  onOpenQuests,
  onOpenMap,
  onOpenRegionalMap,
  onToggleBuildMode,
  isBuildMode = false,
  onOpenGuide,
  isMusicMuted = false,
  onToggleMusic,
  quickHealCount = 0,
  onQuickHeal,
  onClearWaypoint,
  onTrackEventWaypoint,
  onEnterInfernalLands,
  onEnterCastle,
  onEnterSurvivalBase,
  onTalkNpc,
  onInteractNearby,
  waypoint,
  playerPos,
}) => {
  const currentSword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const equippedArmor = stats.equippedArmorId ? ARMORS_DATABASE.find((a) => a.id === stats.equippedArmorId) : null;
  const equippedCompanion = getCompanionById(stats.equippedCompanionId);
  const classProf = CLASS_PROFILES[stats.playerClass];
  const diffProfile = DIFFICULTY_PROFILES[stats.difficulty || 'normal'];
  const rank = getPlayerRankInfo(stats.level, quests);
  const ascension = getAscensionTier(stats.level);
  const guidance = waypoint
    ? getWaypointGuidance(playerPos.x, playerPos.y, waypoint.x, waypoint.y)
    : null;
  const eventGuidance = activeEvent && !activeEvent.completed
    ? getWaypointGuidance(playerPos.x, playerPos.y, activeEvent.x, activeEvent.y)
    : null;
  const guided = getNextGuidedMission(quests, stats.activeElementFocus || 'lava');
  const guidedProgress = guided ? quests.progressMap[guided.id]?.progress || 0 : 0;
  const unclaimedQuests = getUnclaimedQuestCount(quests);

  const getDayPhase = (t: number) => {
    if (t >= 0.2 && t < 0.6) return { name: 'Día', icon: '☀️', color: 'text-amber-300' };
    if (t >= 0.6 && t < 0.72) return { name: 'Tarde', icon: '🌅', color: 'text-orange-400' };
    if (t >= 0.72 || t < 0.12) return { name: 'Noche', icon: '🌙', color: 'text-indigo-400' };
    return { name: 'Alba', icon: '🌄', color: 'text-yellow-200' };
  };

  const dayInfo = getDayPhase(dayTime);

  const getDungeonLabel = (id: DungeonId) => {
    switch (id) {
      case 'survival_base': return { name: 'Base Zar Du · Parcela 30×30', icon: '🏡', color: 'text-emerald-300' };
      case 'regional_zone': {
        const z = stats.activeRegionalZoneId ? getRegionalZoneById(stats.activeRegionalZoneId) : null;
        return { name: z ? z.name : 'Zona Regional', icon: z ? z.icon : '🧭', color: 'text-amber-300' };
      }
      case 'subterranean': return { name: `Mina · E${currentFloor}/5`, icon: '⛏️', color: 'text-sky-400' };
      case 'lava': return { name: `Lava · E${currentFloor}/5`, icon: '🌋', color: 'text-orange-400' };
      case 'fire': return { name: `Fuego · E${currentFloor}/5`, icon: '🔥', color: 'text-red-400' };
      case 'ice': return { name: `Hielo · E${currentFloor}/5`, icon: '❄️', color: 'text-cyan-400' };
      case 'infernal': return { name: `Infernal · E${currentFloor}/5`, icon: '😈', color: 'text-purple-400' };
      case 'imagination': return { name: 'Imaginación', icon: '✨', color: 'text-fuchsia-300' };
      case 'infernal_lands': return { name: 'Tierra de Lava Infernal', icon: '🔥', color: 'text-orange-400' };
      case 'castle_interior': return { name: 'Palacio Imperial Shy Wu Zar', icon: '🏯', color: 'text-amber-300' };
      case 'house_interior': return { name: 'Interior de Casa', icon: '🏠', color: 'text-amber-200' };
      case 'cosmic_void': return { name: 'Vacío Cósmico', icon: '🌌', color: 'text-fuchsia-300' };
      default: return { name: 'Zar Du · Aldea Esmeralda', icon: '🏡', color: 'text-emerald-400' };
    }
  };

  const dungeonInfo = getDungeonLabel(currentDungeon);
  const hpPercent = Math.max(0, Math.min(100, (stats.hp / stats.maxHp) * 100));
  const mpPercent = Math.max(0, Math.min(100, (stats.mp / stats.maxMp) * 100));
  const xpPercent = Math.max(0, Math.min(100, (stats.xp / stats.nextXp) * 100));
  const profileRing = getRarityBorder(currentSword.tier, currentSword.isLegendary);

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-20 flex flex-col justify-between pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pt-[max(6px,env(safe-area-inset-top))] pb-[max(6px,env(safe-area-inset-bottom))] sm:pl-[max(12px,env(safe-area-inset-left))] sm:pr-[max(12px,env(safe-area-inset-right))] sm:pt-[max(10px,env(safe-area-inset-top))] sm:pb-[max(10px,env(safe-area-inset-bottom))]">
      {/* Top Landscape Bar */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          {/* TOP-LEFT: Player Profile Avatar Button + Compact HP / MP / XP */}
          <div className="flex items-start gap-2 pointer-events-auto">
            <button
              onClick={onOpenProfile}
              className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-neutral-950/95 border-2 ${profileRing} shadow-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-neutral-900 active:scale-95 transition-transform shrink-0`}
              title="Perfil del Jugador (P)"
              aria-label="Abrir Perfil del Jugador"
            >
              <span className="text-xl sm:text-2xl leading-none">{classProf.icon}</span>
              <span className="text-[9px] font-black font-mono text-amber-300 leading-none mt-0.5">
                Nv.{stats.level} <span style={{ color: ascension.color }}>{ascension.badge}</span>
              </span>
              {stats.statPoints > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1 h-4 min-w-[16px] rounded-full bg-amber-400 text-neutral-950 text-[8px] font-black flex items-center justify-center border border-neutral-950">
                  +{stats.statPoints}
                </span>
              )}
              {equippedArmor && (
                <span
                  className="absolute -bottom-1 -left-1 w-3.5 h-3.5 rounded-full border border-neutral-950 flex items-center justify-center text-[8px]"
                  style={{ backgroundColor: equippedArmor.color }}
                  title={equippedArmor.name}
                >
                  🛡️
                </span>
              )}
            </button>

            <div className="flex flex-col gap-1 bg-neutral-950/90 border border-neutral-800 rounded-xl px-2 py-1.5 shadow-xl min-w-[126px] sm:min-w-[154px] lg:min-w-[186px] shrink-0">
              {/* HP */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono font-bold text-red-400 w-5">HP</span>
                <div className="flex-1 h-2 bg-neutral-900 rounded-full overflow-hidden border border-neutral-800">
                  <div className="h-full bg-gradient-to-r from-red-600 to-rose-400 rounded-full" style={{ width: `${hpPercent}%` }} />
                </div>
                <span className="text-[9px] sm:text-[10px] font-mono tabular-nums text-neutral-200 w-12 text-right">
                  {Math.round(stats.hp)}/{stats.maxHp}
                </span>
              </div>

              {/* MP */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono font-bold text-sky-400 w-5">MP</span>
                <div className="flex-1 h-1.5 bg-neutral-900 rounded-full overflow-hidden border border-neutral-800">
                  <div className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 rounded-full" style={{ width: `${mpPercent}%` }} />
                </div>
                <span className="text-[9px] sm:text-[10px] font-mono tabular-nums text-neutral-300 w-12 text-right">
                  {Math.round(stats.mp)}/{stats.maxMp}
                </span>
              </div>

              {/* XP */}
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono font-bold truncate max-w-[44px]" style={{ color: rank.color }}>
                  {rank.badge}
                </span>
                <div className="flex-1 h-1 bg-neutral-900 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-sky-400 rounded-full" style={{ width: `${xpPercent}%` }} />
                </div>
                <span className="text-[8px] sm:text-[9px] font-mono tabular-nums text-neutral-400 w-12 text-right">
                  {Math.round(stats.xp)}/{stats.nextXp}
                </span>
              </div>

              {/* Energía (500 máx., +10/min) */}
              <div className="flex items-center gap-1.5" title="Energía para viajar por el Mapa Regional (+10/min)">
                <span className="text-[9px] font-mono font-bold text-amber-300 w-5">⚡</span>
                <div className="flex-1 h-1 bg-neutral-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 rounded-full"
                    style={{ width: `${Math.max(0, Math.min(100, ((stats.energy ?? 500) / (stats.maxEnergy ?? 500)) * 100))}%` }}
                  />
                </div>
                <span className="text-[8px] sm:text-[9px] font-mono tabular-nums text-amber-200 w-12 text-right">
                  {Math.floor(stats.energy ?? 500)}/{stats.maxEnergy ?? 500}
                </span>
              </div>

              {/* Status effects */}
              {(stats.poisonTimer > 0 || stats.curseTimer > 0 || stats.iceShieldTimer > 0 || stats.shield > 0) && (
                <div className="flex items-center gap-1 flex-wrap pt-0.5">
                  {stats.shield > 0 && (
                    <span className="bg-sky-950 border border-sky-500 text-sky-300 text-[9px] font-bold px-1.5 rounded">
                      +{stats.shield}🛡️
                    </span>
                  )}
                  {stats.poisonTimer > 0 && (
                    <span className="bg-emerald-950 border border-emerald-500 text-emerald-300 text-[9px] font-bold px-1.5 rounded">
                      ☠️{Math.ceil(stats.poisonTimer)}s
                    </span>
                  )}
                  {stats.curseTimer > 0 && (
                    <span className="bg-purple-950 border border-purple-500 text-purple-300 text-[9px] font-bold px-1.5 rounded">
                      🔮{Math.ceil(stats.curseTimer)}s
                    </span>
                  )}
                  {stats.iceShieldTimer > 0 && (
                    <span className="bg-cyan-950 border border-cyan-400 text-cyan-300 text-[9px] font-bold px-1.5 rounded">
                      ❄️{Math.ceil(stats.iceShieldTimer)}s
                    </span>
                  )}
                </div>
              )}
            </div>

            {equippedCompanion && (
              <button
                onClick={onOpenGacha}
                className="hidden sm:flex items-center gap-1 bg-purple-950/90 hover:bg-purple-900 border border-purple-500/80 rounded-xl px-2 py-1 text-[10px] font-bold text-purple-100 shadow cursor-pointer"
                title={`Guardián Activo: ${equippedCompanion.name} (C${stats.companionStars?.[equippedCompanion.id] || 0})`}
              >
                <span>{equippedCompanion.icon}</span>
                <span className="font-mono text-amber-300">C{stats.companionStars?.[equippedCompanion.id] || 0}</span>
              </button>
            )}

            {showFpsCounter && typeof fps === 'number' && (
              <div className="bg-neutral-950/90 border border-neutral-700 rounded-lg px-2 py-1 text-[10px] font-mono font-bold tabular-nums text-emerald-300 shadow">
                {fps} FPS
              </div>
            )}
          </div>

          {/* TOP-CENTER: Realm / Infernal Chunks Status + Guided Mission + Boss Bar */}
          <div className="hidden lg:flex flex-col items-center gap-1 pointer-events-auto flex-1 min-w-0 overflow-hidden px-1">
            <div className="flex items-center gap-1.5 bg-neutral-950/90 border border-neutral-800 rounded-xl px-2.5 py-1 shadow-xl text-[10px] lg:text-[11px] max-w-full overflow-hidden whitespace-nowrap">
              <span className="shrink-0">{dungeonInfo.icon}</span>
              <span className={`font-bold truncate ${dungeonInfo.color}`}>{dungeonInfo.name}</span>
              <span className="hidden lg:inline text-neutral-700">|</span>
              <span className="hidden lg:inline font-bold shrink-0" style={{ color: diffProfile.color }}>{diffProfile.badge}</span>
              {currentDungeon === 'overworld' && (
                <>
                  <span className="hidden lg:inline text-neutral-700">|</span>
                  <span className={`hidden lg:inline font-semibold shrink-0 ${dayInfo.color}`}>
                    {dayInfo.icon} {dayInfo.name}
                  </span>
                </>
              )}
              {currentDungeon === 'infernal_lands' && infernalStatus && (
                <>
                  <span className="text-neutral-700">|</span>
                  <span className="font-semibold truncate" style={{ color: INFERNAL_BIOME_LABELS[infernalStatus.biome].color }}>
                    {INFERNAL_BIOME_LABELS[infernalStatus.biome].icon} {INFERNAL_BIOME_LABELS[infernalStatus.biome].name}
                  </span>
                  <span className="hidden lg:inline text-neutral-500 font-mono tabular-nums text-[10px] shrink-0">
                    ({infernalStatus.cx},{infernalStatus.cy}) · {infernalStatus.loadedChunks}ch
                  </span>
                </>
              )}
              {currentDungeon === 'regional_zone' && (stats.raidNoise || 0) > 0 && (
                <>
                  <span className="text-neutral-700">|</span>
                  <span className={`font-black font-mono shrink-0 ${(stats.raidNoise || 0) >= 80 ? 'text-red-400' : 'text-amber-300'}`}>
                    🔊 Ruido {Math.min(100, Math.round(stats.raidNoise || 0))}%
                  </span>
                </>
              )}
            </div>

            {activeBoss ? (
              <div className="w-full max-w-xs lg:max-w-md bg-neutral-950/95 border-2 border-red-600 rounded-xl px-2.5 py-1 shadow-2xl">
                <div className="flex justify-between items-center text-[10px] font-black gap-2">
                  <span className="text-red-400 uppercase truncate">💀 {activeBoss.name}</span>
                  <span className="text-yellow-300 font-mono tabular-nums shrink-0">
                    F{activeBoss.phase} · {Math.max(0, Math.round(activeBoss.hp))}/{activeBoss.maxHp}
                  </span>
                </div>
                <div className="w-full h-2 bg-neutral-900 rounded-full overflow-hidden border border-red-900/60 mt-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-yellow-400 rounded-full transition-all duration-200"
                    style={{ width: `${Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100))}%` }}
                  />
                </div>
              </div>
            ) : currentDungeon === 'infernal_lands' ? (
              <div className="flex items-center gap-1.5 bg-orange-950/85 border border-orange-600/70 rounded-xl px-2.5 py-0.5 text-[10px] text-orange-100 font-semibold whitespace-nowrap">
                <span>🗺️ {stats.infernalChunksExplored || 0}</span>
                <span>·</span>
                <span>🏰 {stats.infernalLandmarksFound || 0}</span>
                <span>·</span>
                <span>🐉 {stats.infernalDragonsSlain || 0}</span>
              </div>
            ) : guided ? (
              <button
                onClick={onOpenQuests}
                className="flex items-center gap-1.5 bg-neutral-950/90 hover:bg-neutral-900 border border-indigo-600/70 rounded-xl px-2.5 py-0.5 text-[10px] shadow-lg cursor-pointer max-w-full overflow-hidden"
                title="Abrir Tablero de Misiones (J)"
              >
                <span className="shrink-0">{guided.element ? ELEMENT_META[guided.element].icon : '📜'}</span>
                <span className="text-neutral-200 font-semibold truncate">{guided.title}</span>
                <span className="font-mono tabular-nums text-amber-300 font-bold shrink-0">
                  {guidedProgress}/{guided.target}
                </span>
              </button>
            ) : null}

            {waypoint && guidance && (
              <div className="flex items-center gap-1.5 bg-neutral-950/92 border border-yellow-400/80 rounded-xl px-2.5 py-0.5 text-[10px] shadow-xl max-w-full whitespace-nowrap">
                <span>🧭</span>
                <span className="text-yellow-300 font-bold truncate max-w-[140px]">{waypoint.label}</span>
                <span className="text-neutral-200 font-mono tabular-nums">
                  {guidance.distMeters >= 1000 ? `${guidance.distKm.toFixed(1)} km` : `${guidance.distMeters} m`} {guidance.cardinal}
                </span>
                {onClearWaypoint && (
                  <button
                    onClick={onClearWaypoint}
                    className="text-neutral-400 hover:text-white font-black ml-0.5 cursor-pointer"
                    aria-label="Quitar objetivo"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            {activeEvent && !activeEvent.completed && eventGuidance && currentDungeon === 'overworld' && (
              <button
                onClick={() => onTrackEventWaypoint?.(activeEvent)}
                className="flex items-center gap-1.5 bg-neutral-950/95 hover:bg-neutral-900 border rounded-xl px-2.5 py-0.5 text-[10px] shadow-xl max-w-full whitespace-nowrap cursor-pointer"
                style={{ borderColor: activeEvent.color }}
                title={activeEvent.description}
              >
                <span>{activeEvent.icon}</span>
                <span className="font-black text-white truncate max-w-[140px]">{activeEvent.title}</span>
                <span className="text-amber-300 font-mono tabular-nums">
                  {eventGuidance.distMeters} m {eventGuidance.cardinal}
                </span>
                <span className="text-[9px] text-neutral-300 font-bold">
                  {activeEvent.enemiesRemaining > 0 ? `(${activeEvent.enemiesRemaining}⚔️)` : '¡Listo!'}
                </span>
              </button>
            )}
          </div>

          {/* TOP-RIGHT: Horizontal Action Buttons + Compact Resources */}
          <div className="flex flex-col items-end gap-1 pointer-events-auto">
            <div className="flex items-center gap-1">
              {onOpenRegionalMap && (
                <button
                  onClick={onOpenRegionalMap}
                  className="px-2.5 h-8 rounded-xl bg-amber-600 hover:bg-amber-500 border border-amber-300 text-neutral-950 text-[10px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-lg"
                  title="Mapa Regional de Zar Du (30 km) y Energía"
                  aria-label="Abrir Mapa Regional"
                >
                  <span>🗺️</span>
                  <span>Mapa</span>
                </button>
              )}
              {currentDungeon !== 'survival_base' && onEnterSurvivalBase && (
                <button
                  onClick={onEnterSurvivalBase}
                  className="px-2 h-8 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/80 text-emerald-200 text-[10px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                  title="Entrar a tu Base de Supervivencia dedicada 30×30"
                >
                  <span>🏡</span>
                  <span className="hidden lg:inline">Base 30×30</span>
                </button>
              )}
              {(currentDungeon === 'overworld' || currentDungeon === 'survival_base') && onToggleBuildMode && (
                <button
                  onClick={onToggleBuildMode}
                  className={`px-2 h-8 rounded-xl border text-[10px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shadow ${
                    isBuildMode
                      ? 'bg-emerald-600 border-emerald-300 text-white'
                      : 'bg-stone-900 hover:bg-stone-800 border-amber-500/70 text-amber-200'
                  }`}
                  title="Construir y mejorar tu Base (Nv.1 Madera / Nv.2 Roble / Nv.3 Piedra)"
                  aria-label="Modo Construcción de Base"
                >
                  <span>🏗️</span>
                  <span className="hidden lg:inline">Construir</span>
                </button>
              )}
              {currentDungeon === 'overworld' && onEnterCastle && (
                <button
                  onClick={onEnterCastle}
                  className="px-2 h-8 rounded-xl bg-amber-950 hover:bg-amber-900 border border-amber-500/80 text-amber-200 text-[10px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                  title="Entrar al Palacio Imperial Shy Wu Zar"
                >
                  <span>🏯</span>
                  <span className="hidden lg:inline">Palacio</span>
                </button>
              )}
              {currentDungeon === 'overworld' && onEnterInfernalLands && (
                <button
                  onClick={onEnterInfernalLands}
                  className="px-2 h-8 rounded-xl bg-orange-950 hover:bg-orange-900 border border-orange-500/80 text-orange-200 text-[10px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                  title="Viajar a Tierra de Lava Infernal (Mapa Extenso por Chunks)"
                >
                  <span>🌋</span>
                  <span className="hidden lg:inline">Lava</span>
                </button>
              )}
              {onOpenGacha && (
                <button
                  onClick={onOpenGacha}
                  className="px-2 h-8 rounded-xl bg-purple-950 hover:bg-purple-900 border border-purple-400 text-purple-100 text-[10px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                  title="Altar de Invocación Astral (Gacha)"
                  aria-label="Abrir Altar de Invocación"
                >
                  <span>🌟</span>
                  <span className="hidden lg:inline">Invocar</span>
                  <span className="font-mono text-amber-300 tabular-nums">{stats.astralShards || 0}</span>
                </button>
              )}
              <button
                onClick={onOpenQuests}
                className="relative w-8 h-8 rounded-xl bg-indigo-950 border border-indigo-500 flex items-center justify-center text-white hover:bg-indigo-900 cursor-pointer text-sm shadow"
                title="Misiones y Logros (J)"
                aria-label="Abrir Misiones"
              >
                📜
                {unclaimedQuests > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[15px] h-3.5 px-0.5 rounded-full bg-amber-400 text-neutral-950 font-black text-[8px] flex items-center justify-center">
                    {unclaimedQuests}
                  </span>
                )}
              </button>
              <button
                onClick={onOpenInventory}
                className="w-8 h-8 rounded-xl bg-neutral-900 border border-neutral-700 flex items-center justify-center text-neutral-200 hover:text-white cursor-pointer text-sm shadow"
                title="Mochila (I)"
                aria-label="Abrir Mochila"
              >
                🎒
              </button>
              <button
                onClick={onOpenMailbox}
                className="relative w-8 h-8 rounded-xl bg-neutral-900 border border-neutral-700 flex items-center justify-center text-neutral-200 hover:text-white cursor-pointer text-sm shadow"
                title="Buzón de Correo"
                aria-label="Buzón de Correo"
              >
                📬
                {unclaimedMailCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 text-white font-bold text-[8px] flex items-center justify-center">
                    {unclaimedMailCount}
                  </span>
                )}
              </button>
              <button
                onClick={onOpenShop}
                className="w-8 h-8 rounded-xl bg-neutral-900 border border-neutral-700 flex items-center justify-center text-neutral-200 hover:text-white cursor-pointer text-sm shadow"
                title="Tienda & Códigos"
                aria-label="Abrir Tienda"
              >
                🏪
              </button>
              {onOpenGuide && (
                <button
                  onClick={onOpenGuide}
                  className="w-8 h-8 rounded-xl bg-sky-950 border border-sky-500/80 flex items-center justify-center text-sky-200 hover:bg-sky-900 cursor-pointer text-sm shadow"
                  title="Guía e Instrucciones"
                  aria-label="Abrir Guía e Instrucciones"
                >
                  📘
                </button>
              )}
              {onToggleMusic && (
                <button
                  onClick={onToggleMusic}
                  className="w-8 h-8 rounded-xl bg-neutral-900 border border-emerald-600/70 flex items-center justify-center text-emerald-200 hover:bg-neutral-800 cursor-pointer text-sm shadow"
                  title={isMusicMuted ? 'Activar música' : 'Silenciar música'}
                  aria-label={isMusicMuted ? 'Activar música' : 'Silenciar música'}
                >
                  {isMusicMuted ? '🔇' : '🎵'}
                </button>
              )}
              <button
                onClick={onOpenSettings}
                className="w-8 h-8 rounded-xl bg-neutral-900 border border-amber-500/60 flex items-center justify-center text-amber-200 hover:bg-neutral-800 cursor-pointer text-sm shadow"
                title="Ajustes (FPS, Gráficos, Controles, Guardado)"
                aria-label="Abrir Ajustes"
              >
                ⚙️
              </button>
              <button
                onClick={onTogglePause}
                className="w-8 h-8 rounded-xl bg-neutral-900 border border-neutral-700 flex items-center justify-center text-neutral-300 hover:text-white cursor-pointer text-xs shadow"
                title="Pausar (Esc)"
                aria-label="Pausar"
              >
                ⏸️
              </button>
            </div>

            <div className="flex items-center gap-1 flex-wrap justify-end">
              <span className="bg-yellow-950/90 border border-yellow-700/60 rounded-lg px-1.5 py-0.5 text-yellow-300 font-mono font-bold text-[10px] tabular-nums">
                🪙{stats.gold}
              </span>
              <span className="bg-amber-950/90 border border-amber-700/60 rounded-lg px-1.5 py-0.5 text-amber-200 font-mono font-bold text-[10px] tabular-nums">
                🪵{stats.wood}
              </span>
              <span className="bg-slate-900/90 border border-slate-700/60 rounded-lg px-1.5 py-0.5 text-slate-200 font-mono font-bold text-[10px] tabular-nums">
                🪨{stats.stone}
              </span>
              <span className="bg-zinc-900/90 border border-zinc-700/60 rounded-lg px-1.5 py-0.5 text-zinc-300 font-mono font-bold text-[10px] tabular-nums">
                🔩{stats.iron}
              </span>
              <span className="hidden md:inline-block bg-neutral-900 border border-neutral-700 px-1.5 py-0.5 rounded-lg text-pink-400 font-mono text-[10px] tabular-nums">
                💎{stats.gems.ruby + stats.gems.sapphire + stats.gems.emerald}
              </span>
              <span className="bg-cyan-950/90 border border-cyan-700/60 px-1.5 py-0.5 rounded-lg text-cyan-300 font-mono font-bold text-[10px] tabular-nums">
                💠{stats.diamonds || 0}
              </span>
              <span className="bg-amber-950/90 border border-amber-600/60 px-1.5 py-0.5 rounded-lg text-amber-200 font-mono font-bold text-[10px] tabular-nums">
                ⭐{stats.stars || 0}
              </span>
              <span className="hidden md:inline-block bg-neutral-900 border border-neutral-700 px-1.5 py-0.5 rounded-lg text-purple-300 font-mono text-[10px] tabular-nums">
                ✨{stats.magicEssence}
              </span>
            </div>

            <div className="mt-0.5" data-tutorial-target="minimap-btn">
              <Minimap
                playerPos={playerPos}
                currentDungeon={currentDungeon}
                waypoint={waypoint || null}
                activeEvent={activeEvent || null}
                onOpenMap={onOpenMap}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Unified Nearby Structure / NPC / Event Interaction Prompt */}
      {(nearbyInteractable || nearbyNpc) && (
        <div className="self-center pointer-events-auto mb-1">
          <button
            onClick={() => (onInteractNearby ? onInteractNearby() : onTalkNpc())}
            className="flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-neutral-950 border-2 text-xs font-black text-white shadow-2xl cursor-pointer hover:bg-neutral-900"
            style={{ borderColor: nearbyInteractable?.color || nearbyNpc?.accentColor || '#fbbf24' }}
          >
            <span>{nearbyInteractable?.icon || nearbyNpc?.icon}</span>
            <span>
              {nearbyInteractable ? `${nearbyInteractable.label} [N]` : `Hablar con ${nearbyNpc?.name} [N]`}
            </span>
          </button>
        </div>
      )}

      {/* Bottom Compact Horizontal Tool Dock */}
      <div className="self-center pointer-events-auto flex items-center gap-1 bg-neutral-950/92 border border-neutral-800 rounded-2xl p-1 shadow-2xl">
        <button
          onClick={() => onSelectTool('sword')}
          className={`px-2 py-1 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 ${
            activeTool === 'sword' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🗡️</span><span className="hidden lg:inline">Espada</span>
        </button>
        <button
          onClick={() => onSelectTool('axe')}
          className={`px-2 py-1 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 ${
            activeTool === 'axe' ? 'bg-emerald-600 text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🪓</span><span className="hidden lg:inline">Hacha</span>
        </button>
        <button
          onClick={() => onSelectTool('pickaxe')}
          className={`px-2 py-1 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 ${
            activeTool === 'pickaxe' ? 'bg-sky-600 text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>⛏️</span><span className="hidden lg:inline">Pico</span>
        </button>
        <button
          onClick={() => onSelectTool('fishing_rod')}
          className={`px-2 py-1 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 ${
            activeTool === 'fishing_rod' ? 'bg-cyan-600 text-white' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🎣</span><span className="hidden lg:inline">Pesca</span>
        </button>
        <div className="w-px h-4 bg-neutral-800 mx-0.5" />
        {onQuickHeal && (
          <button
            onClick={(e) => {
              onQuickHeal();
              e.currentTarget.blur();
            }}
            className={`px-2 py-1 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 border ${
              hpPercent < 80 && (quickHealCount > 0 || stats.fish > 0)
                ? 'bg-rose-900 hover:bg-rose-800 text-rose-100 border-rose-400'
                : 'bg-neutral-900 hover:bg-neutral-800 text-rose-300 border-neutral-700'
            }`}
            title="Curación rápida (H): usa Poción de Vida o Pescado"
            aria-label="Curación rápida"
          >
            <span>{quickHealCount > 0 ? '🧪' : '🐟'}</span>
            <span className="font-mono text-[10px] tabular-nums">{quickHealCount > 0 ? quickHealCount : stats.fish}</span>
            <span className="hidden lg:inline text-[9px] text-neutral-400">[H]</span>
          </button>
        )}
        <button
          onClick={(e) => {
            onToggleCamera();
            e.currentTarget.blur();
          }}
          className="px-2 py-1 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 bg-neutral-900 hover:bg-neutral-800 text-sky-300 border border-neutral-700"
          title="Cambiar vista 3D (V)"
        >
          <span>🎥</span><span className="hidden lg:inline">{cameraPreset === 'close' ? 'Cerca' : 'Iso'}</span>
        </button>
      </div>
    </div>
  );
};

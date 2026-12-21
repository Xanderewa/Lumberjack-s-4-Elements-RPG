import React, { useState } from 'react';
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
  backpackUsed?: number;
  backpackCap?: number;
  waypoint?: WaypointTarget | null;
  playerPos: { x: number; y: number };
  playerFacing?: number;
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
  backpackUsed,
  backpackCap,
  onClearWaypoint,
  onTrackEventWaypoint,
  onEnterInfernalLands,
  onEnterCastle,
  onEnterSurvivalBase,
  onTalkNpc,
  onInteractNearby,
  waypoint,
  playerPos,
  playerFacing = -Math.PI / 2,
}) => {
  const [isHudMinimized, setIsHudMinimized] = useState(false);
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
      case 'survival_base': return { name: 'Base Zan Dur · 30×30', icon: '🏡', color: 'text-emerald-300' };
      case 'regional_zone': {
        const z = stats.activeRegionalZoneId ? getRegionalZoneById(stats.activeRegionalZoneId) : null;
        return { name: z ? z.name : 'Zona Regional', icon: z ? z.icon : '🧭', color: 'text-amber-300' };
      }
      case 'subterranean': return { name: `Mina · E${currentFloor}/5`, icon: '⛏️', color: 'text-sky-400' };
      case 'lava': return { name: `Lava · E${currentFloor}/5`, icon: '🌋', color: 'text-orange-400' };
      case 'fire': return { name: `Fuego · E${currentFloor}/5`, icon: '🔥', color: 'text-red-400' };
      case 'ice': return { name: `Hielo · E${currentFloor}/5`, icon: '❄️', color: 'text-cyan-400' };
      case 'infernal': return { name: `Infernal · E${currentFloor}/5`, icon: '😈', color: 'text-purple-400' };
      case 'imagination': return { name: 'Reino Onírico', icon: '✨', color: 'text-fuchsia-300' };
      case 'infernal_lands': return { name: 'Tierra de Lava Infernal', icon: '🔥', color: 'text-orange-400' };
      case 'castle_interior': return { name: 'Palacio Imperial Zan Dur', icon: '🏯', color: 'text-amber-300' };
      case 'house_interior': return { name: 'Interior Residencial', icon: '🏠', color: 'text-amber-200' };
      case 'cosmic_void': return { name: 'Vacío Cósmico', icon: '🌌', color: 'text-fuchsia-300' };
      default: return { name: 'Ciudadela de Zan Dur', icon: '🏡', color: 'text-emerald-400' };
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
          {/* TOP-LEFT: Compact Medieval Emblem Avatar + Slim HP / MP / XP / Energía Bars */}
          <div className="flex items-start gap-1.5 pointer-events-auto">
            <button
              onClick={onOpenProfile}
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-stone-950/95 border ${profileRing} shadow-lg flex flex-col items-center justify-center cursor-pointer hover:bg-stone-900 active:scale-95 transition-transform shrink-0`}
              title="Perfil del Jugador (P)"
              aria-label="Abrir Perfil del Jugador"
            >
              <span className="text-sm sm:text-base leading-none">{classProf.icon}</span>
              <span className="text-[7px] font-bold font-mono text-amber-300 leading-none">
                {stats.level}
              </span>
              {stats.statPoints > 0 && (
                <span className="absolute -top-1 -right-1 px-0.5 h-3 min-w-[12px] rounded-sm bg-amber-500 text-stone-950 text-[7px] font-black flex items-center justify-center border border-stone-950">
                  +{stats.statPoints}
                </span>
              )}
              {equippedArmor && (
                <span
                  className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-sm border border-stone-950 flex items-center justify-center text-[6px]"
                  style={{ backgroundColor: equippedArmor.color }}
                  title={equippedArmor.name}
                >
                  🛡️
                </span>
              )}
            </button>

            <div className="flex flex-col gap-[2px] bg-stone-950/88 border border-amber-900/50 rounded px-1.5 py-[3px] shadow-lg w-[108px] sm:w-[122px] shrink-0">
              {/* HP */}
              <div className="flex items-center gap-1">
                <span className="text-[7px] font-mono font-bold text-rose-400 w-3">HP</span>
                <div className="flex-1 h-[3px] bg-stone-900 rounded-[1px] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-red-800 via-red-600 to-rose-400" style={{ width: `${hpPercent}%` }} />
                </div>
                <span className="text-[7px] font-mono tabular-nums text-stone-200 w-8 text-right leading-none">
                  {Math.round(stats.hp)}
                </span>
              </div>

              {/* MP */}
              <div className="flex items-center gap-1">
                <span className="text-[7px] font-mono font-bold text-sky-400 w-3">MP</span>
                <div className="flex-1 h-[3px] bg-stone-900 rounded-[1px] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-sky-800 to-cyan-400" style={{ width: `${mpPercent}%` }} />
                </div>
                <span className="text-[7px] font-mono tabular-nums text-stone-300 w-8 text-right leading-none">
                  {Math.round(stats.mp)}
                </span>
              </div>

              {/* XP */}
              <div className="flex items-center gap-1">
                <span className="text-[7px] font-mono font-bold w-3" style={{ color: rank.color }}>
                  XP
                </span>
                <div className="flex-1 h-[2px] bg-stone-900 rounded-[1px] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-600 to-sky-400" style={{ width: `${xpPercent}%` }} />
                </div>
                <span className="text-[6px] font-mono tabular-nums text-stone-400 w-8 text-right leading-none">
                  {Math.round(xpPercent)}%
                </span>
              </div>

              {/* Energía */}
              <div className="flex items-center gap-1" title="Energía para viajar (+10/min)">
                <span className="text-[7px] font-mono font-bold text-amber-400 w-3">EN</span>
                <div className="flex-1 h-[2px] bg-stone-900 rounded-[1px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-600 to-yellow-300"
                    style={{ width: `${Math.max(0, Math.min(100, ((stats.energy ?? 500) / (stats.maxEnergy ?? 500)) * 100))}%` }}
                  />
                </div>
                <span className="text-[6px] font-mono tabular-nums text-amber-200/90 w-8 text-right leading-none">
                  {Math.floor(stats.energy ?? 500)}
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

          {/* TOP-CENTER: Always-visible Boss HP Bar + Desktop Realm / Guided Mission */}
          {!(isBuildMode && currentDungeon === 'survival_base') ? (
          <div className="flex flex-col items-center gap-1 pointer-events-auto flex-1 min-w-0 overflow-hidden px-1">
            {activeBoss && (
              <div
                data-testid="boss-hp-bar"
                className="w-full max-w-[240px] sm:max-w-xs lg:max-w-md bg-stone-950/95 border-2 rounded-lg px-2.5 py-1 shadow-2xl"
                style={{
                  borderColor:
                    (activeBoss.difficulty || stats.difficulty) === 'extreme' ? '#DC2626' : '#b45309',
                  boxShadow:
                    (activeBoss.difficulty || stats.difficulty) === 'extreme'
                      ? '0 0 18px rgba(220,38,38,0.45)'
                      : '0 8px 24px rgba(0,0,0,0.85)',
                }}
              >
                <div className="flex justify-between items-center text-[10px] font-black gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-red-400 uppercase truncate">💀 {activeBoss.name}</span>
                    {activeBoss.level && (
                      <span className="px-1 rounded bg-stone-900 border border-stone-700 text-amber-300 font-mono text-[9px] shrink-0">
                        Nv.{activeBoss.level}
                      </span>
                    )}
                    <span
                      className="px-1 rounded text-[8px] font-bold uppercase shrink-0"
                      style={{
                        backgroundColor:
                          (activeBoss.difficulty || stats.difficulty) === 'extreme' ? '#7f1d1d' : '#292524',
                        color:
                          (activeBoss.difficulty || stats.difficulty) === 'extreme' ? '#fecaca' : '#fcd34d',
                        border:
                          (activeBoss.difficulty || stats.difficulty) === 'extreme'
                            ? '1px solid #DC2626'
                            : '1px solid #78553a',
                      }}
                    >
                      {(activeBoss.difficulty || stats.difficulty) === 'extreme' ? 'ANÁRQUICO ×5' : 'NORMAL'}
                    </span>
                  </div>
                  <span className="text-yellow-300 font-mono tabular-nums shrink-0">
                    F{activeBoss.phase} · {Math.max(0, Math.round(activeBoss.hp))}/{Math.round(activeBoss.maxHp)}
                  </span>
                </div>
                <div className="w-full h-2 bg-stone-900 rounded-full overflow-hidden border border-red-900/60 mt-0.5">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, (activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100))}%`,
                      background:
                        (activeBoss.difficulty || stats.difficulty) === 'extreme'
                          ? 'linear-gradient(90deg, #991b1b 0%, #DC2626 55%, #f97316 100%)'
                          : 'linear-gradient(90deg, #dc2626 0%, #f97316 55%, #facc15 100%)',
                    }}
                  />
                </div>
              </div>
            )}

            <div className="hidden lg:flex flex-col items-center gap-1 max-w-full overflow-hidden">
              <div className="flex items-center gap-1.5 bg-neutral-950/90 border border-neutral-800 rounded-xl px-2.5 py-1 shadow-xl text-[10px] lg:text-[11px] max-w-full overflow-hidden whitespace-nowrap">
                <span className="shrink-0">{dungeonInfo.icon}</span>
                <span className={`font-bold truncate ${dungeonInfo.color}`}>{dungeonInfo.name}</span>
                <span className="text-neutral-700">|</span>
                <span className="font-bold shrink-0" style={{ color: diffProfile.color }}>{diffProfile.badge}</span>
                {currentDungeon === 'overworld' && (
                  <>
                    <span className="text-neutral-700">|</span>
                    <span className={`font-semibold shrink-0 ${dayInfo.color}`}>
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
                    <span className="text-neutral-500 font-mono tabular-nums text-[10px] shrink-0">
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

              {!activeBoss && (currentDungeon === 'infernal_lands' ? (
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
              ) : null)}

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
          </div>
          ) : (
            <div className="flex-1" />
          )}

          {/* TOP-RIGHT: Collapsible Action Buttons + Compact Resources + Minimap */}
          <div className="flex flex-col items-end gap-1 pointer-events-auto">
            <div className="flex items-center gap-1">
              {onOpenRegionalMap && (
                <button
                  onClick={onOpenRegionalMap}
                  className="px-2 h-7 rounded-md bg-amber-700/90 hover:bg-amber-600 border border-amber-400/70 text-stone-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-md"
                  title="Mapa Regional de Zan Dur (30 km) y Energía"
                  aria-label="Abrir Mapa Regional"
                >
                  <span>🗺️</span>
                  <span>Mapa</span>
                </button>
              )}
              {!isHudMinimized && (
                <>
                  {currentDungeon !== 'survival_base' && onEnterSurvivalBase && (
                    <button
                      onClick={onEnterSurvivalBase}
                      className="px-2 h-7 rounded-md bg-stone-950/92 hover:bg-stone-900 border border-emerald-700/70 text-emerald-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                      title="Entrar a tu Base de Supervivencia dedicada 30×30"
                    >
                      <span>🏡</span>
                      <span className="hidden lg:inline">Base</span>
                    </button>
                  )}
                  {(currentDungeon === 'overworld' || currentDungeon === 'survival_base') && onToggleBuildMode && (
                    <button
                      onClick={onToggleBuildMode}
                      className={`px-2 h-7 rounded-md border text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow ${
                        isBuildMode
                          ? 'bg-emerald-700 border-emerald-400 text-white'
                          : 'bg-stone-950/92 hover:bg-stone-900 border-amber-700/60 text-amber-200'
                      }`}
                      title="Construir y mejorar tu Base (Nv.1 Madera / Nv.2 Roble / Nv.3 Piedra)"
                      aria-label="Modo Construcción de Base"
                    >
                      <span>🏗️</span>
                      <span className="hidden lg:inline">Obra</span>
                    </button>
                  )}
                  {currentDungeon === 'overworld' && onEnterCastle && (
                    <button
                      onClick={onEnterCastle}
                      className="px-2 h-7 rounded-md bg-stone-950/92 hover:bg-stone-900 border border-amber-700/60 text-amber-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                      title="Entrar al Palacio Imperial Shy Wu Zar"
                    >
                      <span>🏯</span>
                      <span className="hidden lg:inline">Palacio</span>
                    </button>
                  )}
                  {currentDungeon === 'overworld' && onEnterInfernalLands && (
                    <button
                      onClick={onEnterInfernalLands}
                      className="px-2 h-7 rounded-md bg-stone-950/92 hover:bg-stone-900 border border-orange-700/70 text-orange-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                      title="Viajar a Tierra de Lava Infernal (Mapa Extenso por Chunks)"
                    >
                      <span>🌋</span>
                      <span className="hidden lg:inline">Lava</span>
                    </button>
                  )}
                  {onOpenGacha && (
                    <button
                      onClick={onOpenGacha}
                      className="px-1.5 h-7 rounded-md bg-stone-950/92 hover:bg-stone-900 border border-purple-700/70 text-purple-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                      title="Altar de Invocación Astral (Gacha)"
                      aria-label="Abrir Altar de Invocación"
                    >
                      <span>🌟</span>
                      <span className="font-mono text-amber-300 tabular-nums">{stats.astralShards || 0}</span>
                    </button>
                  )}
                  <button
                    onClick={onOpenQuests}
                    className="relative w-7 h-7 rounded-md bg-stone-950/92 border border-indigo-700/70 flex items-center justify-center text-stone-100 hover:bg-stone-900 cursor-pointer text-xs shadow"
                    title="Misiones y Logros (J)"
                    aria-label="Abrir Misiones"
                  >
                    📜
                    {unclaimedQuests > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-0.5 rounded-sm bg-amber-500 text-stone-950 font-black text-[8px] flex items-center justify-center">
                        {unclaimedQuests}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={onOpenInventory}
                    className="relative px-1.5 h-7 rounded-md bg-stone-950/92 border border-amber-800/70 flex items-center justify-center gap-1 text-stone-200 hover:text-white cursor-pointer text-xs shadow"
                    title="Mochila (I)"
                    aria-label="Abrir Mochila"
                  >
                    <span>🎒</span>
                    {typeof backpackUsed === 'number' && typeof backpackCap === 'number' && (
                      <span className={`font-mono text-[9px] font-bold tabular-nums ${backpackUsed >= backpackCap ? 'text-red-400' : 'text-amber-200'}`}>
                        {backpackUsed}/{backpackCap}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={onOpenMailbox}
                    className="relative w-7 h-7 rounded-md bg-stone-950/92 border border-stone-700 flex items-center justify-center text-stone-200 hover:text-white cursor-pointer text-xs shadow"
                    title="Buzón de Correo"
                    aria-label="Buzón de Correo"
                  >
                    📬
                    {unclaimedMailCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-sm bg-red-600 text-white font-bold text-[8px] flex items-center justify-center">
                        {unclaimedMailCount}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={onOpenShop}
                    className="w-7 h-7 rounded-md bg-stone-950/92 border border-stone-700 flex items-center justify-center text-stone-200 hover:text-white cursor-pointer text-xs shadow"
                    title="Tienda & Códigos"
                    aria-label="Abrir Tienda"
                  >
                    🏪
                  </button>
                  {onOpenGuide && (
                    <button
                      onClick={onOpenGuide}
                      className="w-7 h-7 rounded-md bg-stone-950/92 border border-sky-700/70 flex items-center justify-center text-sky-200 hover:bg-stone-900 cursor-pointer text-xs shadow"
                      title="Guía e Instrucciones"
                      aria-label="Abrir Guía e Instrucciones"
                    >
                      📘
                    </button>
                  )}
                  {onToggleMusic && (
                    <button
                      onClick={onToggleMusic}
                      className="w-7 h-7 rounded-md bg-stone-950/92 border border-emerald-700/60 flex items-center justify-center text-emerald-200 hover:bg-stone-900 cursor-pointer text-xs shadow"
                      title={isMusicMuted ? 'Activar música' : 'Silenciar música'}
                      aria-label={isMusicMuted ? 'Activar música' : 'Silenciar música'}
                    >
                      {isMusicMuted ? '🔇' : '♪'}
                    </button>
                  )}
                </>
              )}
              <button
                onClick={onOpenSettings}
                className="w-7 h-7 rounded-md bg-stone-950/92 border border-amber-700/55 flex items-center justify-center text-amber-200 hover:bg-stone-900 cursor-pointer text-xs shadow"
                title="Ajustes (FPS, Gráficos, Controles, Guardado)"
                aria-label="Abrir Ajustes"
              >
                ⚙️
              </button>
              <button
                onClick={onTogglePause}
                className="w-7 h-7 rounded-md bg-stone-950/92 border border-stone-700 flex items-center justify-center text-stone-300 hover:text-white cursor-pointer text-[11px] shadow"
                title="Pausar (Esc)"
                aria-label="Pausar"
              >
                ⏸
              </button>
              <button
                onClick={() => setIsHudMinimized((v) => !v)}
                className="w-7 h-7 rounded-md bg-stone-950/92 hover:bg-stone-800 border border-amber-600/65 flex items-center justify-center text-amber-300 cursor-pointer text-xs font-black shadow"
                title={isHudMinimized ? 'Expandir HUD' : 'Minimizar HUD para despejar la vista'}
                aria-label={isHudMinimized ? 'Expandir HUD' : 'Minimizar HUD'}
              >
                {isHudMinimized ? '▾' : '▴'}
              </button>
            </div>

            {!isHudMinimized && (
              <>
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  <span className="bg-stone-950/90 border border-yellow-700/50 rounded px-1.5 py-[1px] text-yellow-300 font-mono font-semibold text-[9px] tabular-nums">
                    🪙{stats.gold}
                  </span>
                  <span className="bg-stone-950/90 border border-amber-800/50 rounded px-1.5 py-[1px] text-amber-200 font-mono font-semibold text-[9px] tabular-nums">
                    🪵{stats.wood}
                  </span>
                  <span className="bg-stone-950/90 border border-stone-700/70 rounded px-1.5 py-[1px] text-stone-200 font-mono font-semibold text-[9px] tabular-nums">
                    🪨{stats.stone}
                  </span>
                  <span className="bg-stone-950/90 border border-zinc-700/70 rounded px-1.5 py-[1px] text-zinc-300 font-mono font-semibold text-[9px] tabular-nums">
                    🔩{stats.iron}
                  </span>
                  <span className="hidden md:inline-block bg-stone-950/90 border border-stone-700/70 px-1.5 py-[1px] rounded text-pink-400 font-mono text-[9px] tabular-nums">
                    💎{stats.gems.ruby + stats.gems.sapphire + stats.gems.emerald}
                  </span>
                  <span className="bg-stone-950/90 border border-cyan-800/60 px-1.5 py-[1px] rounded text-cyan-300 font-mono font-semibold text-[9px] tabular-nums">
                    💠{stats.diamonds || 0}
                  </span>
                  <span className="bg-stone-950/90 border border-amber-700/50 px-1.5 py-[1px] rounded text-amber-200 font-mono font-semibold text-[9px] tabular-nums">
                    ⭐{stats.stars || 0}
                  </span>
                  <span className="hidden md:inline-block bg-stone-950/90 border border-purple-900/70 px-1.5 py-[1px] rounded text-purple-300 font-mono text-[9px] tabular-nums">
                    ✨{stats.magicEssence}
                  </span>
                </div>

                <div className="mt-0.5" data-tutorial-target="minimap-btn">
                  <Minimap
                    playerPos={playerPos}
                    playerFacing={playerFacing}
                    currentDungeon={currentDungeon}
                    waypoint={waypoint || null}
                    activeEvent={activeEvent || null}
                    onOpenMap={onOpenMap}
                  />
                </div>
              </>
            )}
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

      {/* Bottom Compact Dark-Iron Tool Dock */}
      {!(isBuildMode && currentDungeon === 'survival_base') && (
      <div className="self-center pointer-events-auto flex items-center gap-0.5 bg-stone-950/92 border border-amber-900/50 rounded-md p-0.5 shadow-2xl">
        <button
          onClick={() => onSelectTool('sword')}
          className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer flex items-center gap-1 ${
            activeTool === 'sword' ? 'bg-amber-700/90 text-stone-950' : 'text-stone-400 hover:text-stone-100'
          }`}
        >
          <span>🗡️</span><span className="hidden lg:inline">Espada</span>
        </button>
        <button
          onClick={() => onSelectTool('axe')}
          className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer flex items-center gap-1 ${
            activeTool === 'axe' ? 'bg-emerald-700 text-white' : 'text-stone-400 hover:text-stone-100'
          }`}
        >
          <span>🪓</span><span className="hidden lg:inline">Hacha</span>
        </button>
        <button
          onClick={() => onSelectTool('pickaxe')}
          className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer flex items-center gap-1 ${
            activeTool === 'pickaxe' ? 'bg-sky-700 text-white' : 'text-stone-400 hover:text-stone-100'
          }`}
        >
          <span>⛏️</span><span className="hidden lg:inline">Pico</span>
        </button>
        <button
          onClick={() => onSelectTool('fishing_rod')}
          className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer flex items-center gap-1 ${
            activeTool === 'fishing_rod' ? 'bg-cyan-700 text-white' : 'text-stone-400 hover:text-stone-100'
          }`}
        >
          <span>🎣</span><span className="hidden lg:inline">Pesca</span>
        </button>
        <div className="w-px h-4 bg-stone-800 mx-0.5" />
        {onQuickHeal && (
          <button
            onClick={(e) => {
              onQuickHeal();
              e.currentTarget.blur();
            }}
            className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer flex items-center gap-1 border ${
              hpPercent < 80 && (quickHealCount > 0 || stats.fish > 0)
                ? 'bg-rose-950 hover:bg-rose-900 text-rose-100 border-rose-500/80'
                : 'bg-stone-900 hover:bg-stone-800 text-rose-300 border-stone-700'
            }`}
            title="Curación rápida (H): usa Poción de Vida o Pescado"
            aria-label="Curación rápida"
          >
            <span>{quickHealCount > 0 ? '🧪' : '🐟'}</span>
            <span className="font-mono text-[10px] tabular-nums">{quickHealCount > 0 ? quickHealCount : stats.fish}</span>
            <span className="hidden lg:inline text-[9px] text-stone-400">[H]</span>
          </button>
        )}
        <button
          onClick={(e) => {
            onToggleCamera();
            e.currentTarget.blur();
          }}
          className="px-2 py-1 rounded text-[10px] font-semibold cursor-pointer flex items-center gap-1 bg-stone-900 hover:bg-stone-800 text-sky-300 border border-stone-700"
          title="Cambiar vista 3D (V)"
        >
          <span>🎥</span><span className="hidden lg:inline">{cameraPreset === 'close' ? 'Cerca' : 'Iso'}</span>
        </button>
      </div>
      )}
    </div>
  );
};

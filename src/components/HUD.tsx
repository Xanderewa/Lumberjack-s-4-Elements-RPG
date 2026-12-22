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
import { SWORDS_DATABASE, ARMORS_DATABASE, CLASS_PROFILES } from '../game/rules';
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
import { getHeroSkinById } from '../game/skins';
import { BESTIARY_ENTRIES } from '../game/bestiarySystem';
import { Minimap } from './Minimap';

function resolveBossPortrait(boss: BossStatusInfo): string | null {
  const hay = `${boss.name} ${boss.title}`.toLowerCase();
  if (hay.includes('magma') || hay.includes('gólem') || hay.includes('golem')) return '/assets/ai/boss_magma.jpg';
  if (hay.includes('wyrm') || hay.includes('dragón') || hay.includes('dragon') || hay.includes('fuego')) return '/assets/ai/boss_wyrm.jpg';
  if (hay.includes('hielo') || hay.includes('glacial') || hay.includes('ice') || hay.includes('escarcha')) return '/assets/ai/boss_ice.jpg';
  if (hay.includes('quimera') || hay.includes('chimera') || hay.includes('prism')) return '/assets/ai/boss_chimera.jpg';
  if (hay.includes('liche') || hay.includes('lich')) return '/assets/ai/boss_lich.jpg';
  if (hay.includes('vacío') || hay.includes('vacio') || hay.includes('cósmic') || hay.includes('cosmic') || hay.includes('void')) return '/assets/ai/boss_void.jpg';
  const found = BESTIARY_ENTRIES.find((e) => e.isBoss && hay.includes(e.name.toLowerCase()));
  return found ? found.artUrl : '/assets/ai/boss_magma.jpg';
}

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
  showTouchControls?: boolean;
  infernalStatus?: InfernalStatusInfo | null;
  onSelectTool: (tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod') => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenInventory: () => void;
  onOpenCrafting: () => void;
  onOpenRecipes?: () => void;
  onOpenSkills?: () => void;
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
  quickMpCount?: number;
  onQuickRestoreMp?: () => void;
  backpackUsed?: number;
  backpackCap?: number;
  onOpenCooking?: () => void;
  onOpenBestiary?: () => void;
  onOpenEnchant?: () => void;
  onOpenGuild?: () => void;
  weatherInfo?: { kind: string; icon: string; label: string; color: string } | null;
  comboLabel?: string | null;
  waypoint?: WaypointTarget | null;
  playerPos: { x: number; y: number };
  playerFacing?: number;
}

function getRarityBorder(tier: number, isLegendary?: boolean): string {
  if (isLegendary || tier >= 10) return 'border-amber-400';
  if (tier >= 7) return 'border-purple-400';
  if (tier >= 5) return 'border-sky-400';
  if (tier >= 3) return 'border-emerald-400';
  return 'border-amber-700/80';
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
  showTouchControls = true,
  infernalStatus,
  onSelectTool,
  onToggleCamera,
  onTogglePause,
  onOpenProfile,
  onOpenSettings,
  onOpenInventory,
  onOpenCrafting,
  onOpenRecipes,
  onOpenSkills,
  onOpenShop,
  onOpenGacha,
  onOpenCharacter,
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
  quickMpCount = 0,
  onQuickRestoreMp,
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
  onOpenCooking,
  onOpenBestiary,
  onOpenEnchant,
  onOpenGuild,
  weatherInfo,
  comboLabel,
}) => {
  const [isHudMinimized, setIsHudMinimized] = useState(false);
  const [isMissionCollapsed, setIsMissionCollapsed] = useState(false);
  const [profileImgError, setProfileImgError] = useState(false);

  const currentSword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const equippedArmor = stats.equippedArmorId ? ARMORS_DATABASE.find((a) => a.id === stats.equippedArmorId) : null;
  const equippedCompanion = getCompanionById(stats.equippedCompanionId);
  const classProf = CLASS_PROFILES[stats.playerClass];
  const activeSkin = getHeroSkinById(stats.appearance?.skinId || 'classic');
  const diffProfile = DIFFICULTY_PROFILES[stats.difficulty || 'normal'];
  const rank = getPlayerRankInfo(stats.level, quests);

  React.useEffect(() => {
    setProfileImgError(false);
  }, [activeSkin.portraitUrl]);

  const guidance = waypoint
    ? getWaypointGuidance(playerPos.x, playerPos.y, waypoint.x, waypoint.y)
    : null;
  const eventGuidance =
    activeEvent && !activeEvent.completed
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
      case 'survival_base':
        return { name: 'Base Zan Dur · 30×30', icon: '🏡', color: 'text-emerald-300' };
      case 'regional_zone': {
        const z = stats.activeRegionalZoneId ? getRegionalZoneById(stats.activeRegionalZoneId) : null;
        return { name: z ? z.name : 'Zona Regional', icon: z ? z.icon : '🧭', color: 'text-amber-300' };
      }
      case 'subterranean':
        return { name: `Mina · E${currentFloor}/5`, icon: '⛏️', color: 'text-sky-400' };
      case 'lava':
        return { name: `Lava · E${currentFloor}/5`, icon: '🌋', color: 'text-orange-400' };
      case 'fire':
        return { name: `Fuego · E${currentFloor}/5`, icon: '🔥', color: 'text-red-400' };
      case 'ice':
        return { name: `Hielo · E${currentFloor}/5`, icon: '❄️', color: 'text-cyan-400' };
      case 'infernal':
        return { name: `Infernal · E${currentFloor}/5`, icon: '😈', color: 'text-purple-400' };
      case 'imagination':
        return { name: 'Reino Onírico', icon: '✨', color: 'text-fuchsia-300' };
      case 'infernal_lands':
        return { name: 'Tierra de Lava Infernal', icon: '🔥', color: 'text-orange-400' };
      case 'castle_interior':
        return { name: 'Palacio Imperial Zan Dur', icon: '🏯', color: 'text-amber-300' };
      case 'house_interior':
        return { name: 'Interior Residencial', icon: '🏠', color: 'text-amber-200' };
      case 'cosmic_void':
        return { name: 'Vacío Cósmico', icon: '🌌', color: 'text-fuchsia-300' };
      default:
        return { name: 'Ciudadela de Zan Dur', icon: '🏡', color: 'text-emerald-400' };
    }
  };

  const dungeonInfo = getDungeonLabel(currentDungeon);
  const hpPercent = Math.max(0, Math.min(100, (stats.hp / Math.max(1, stats.maxHp)) * 100));
  const mpPercent = Math.max(0, Math.min(100, (stats.mp / Math.max(1, stats.maxMp)) * 100));
  const xpPercent = Math.max(0, Math.min(100, (stats.xp / Math.max(1, stats.nextXp)) * 100));
  const enVal = Math.floor(stats.energy ?? 500);
  const enMax = Math.max(1, stats.maxEnergy ?? 500);
  const enPercent = Math.max(0, Math.min(100, (enVal / enMax) * 100));
  const profileRing = getRarityBorder(currentSword.tier, currentSword.isLegendary);
  const isBuildOverlayActive = isBuildMode && currentDungeon === 'survival_base';
  const totalGems = stats.gems.ruby + stats.gems.sapphire + stats.gems.emerald;

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-20 flex flex-col justify-between pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pt-[max(6px,env(safe-area-inset-top))] pb-[max(6px,env(safe-area-inset-bottom))] sm:pl-[max(12px,env(safe-area-inset-left))] sm:pr-[max(12px,env(safe-area-inset-right))] sm:pt-[max(10px,env(safe-area-inset-top))] sm:pb-[max(10px,env(safe-area-inset-bottom))]">
      {/* TOP LDoE ROW */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP-LEFT: Avatar Medallion + Compact HP/MP/XP/EN Bars + Collapsible Misión Box */}
        <div className="flex flex-col items-start gap-1.5 pointer-events-auto max-w-[210px] sm:max-w-[245px]">
          <div className="flex items-start gap-1.5">
            <button
              onClick={onOpenProfile}
              className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#1a130e] border-2 ${profileRing} shadow-[0_6px_18px_rgba(0,0,0,0.85)] flex flex-col items-center justify-center cursor-pointer hover:brightness-110 active:scale-95 transition-transform shrink-0`}
              title={`Perfil del Jugador · ${activeSkin.name} (P)`}
              aria-label="Abrir Perfil del Jugador"
            >
              {!profileImgError ? (
                <img
                  src={activeSkin.portraitUrl}
                  alt={activeSkin.name}
                  draggable={false}
                  onError={() => setProfileImgError(true)}
                  className="w-full h-full object-cover object-top rounded-full select-none"
                />
              ) : (
                <span className="text-base sm:text-lg leading-none">{classProf.icon}</span>
              )}
              <span className="absolute -bottom-1 -left-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#140f0b] border border-amber-500/80 text-[8px] font-black font-mono text-amber-200 flex items-center justify-center leading-none">
                {stats.level}
              </span>
              {stats.statPoints > 0 && (
                <span className="absolute -top-1 -right-1 px-1 h-3.5 min-w-[14px] rounded-full bg-amber-500 text-stone-950 text-[8px] font-black flex items-center justify-center border border-stone-950">
                  +{stats.statPoints}
                </span>
              )}
              {equippedArmor && (
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border border-stone-950 flex items-center justify-center text-[6px]"
                  style={{ backgroundColor: equippedArmor.color }}
                  title={equippedArmor.name}
                >
                  🛡️
                </span>
              )}
            </button>

            <div className="flex flex-col gap-[2px] bg-[#16110d]/95 border border-[#7c5c36] rounded-lg px-2 py-1 shadow-[0_8px_20px_rgba(0,0,0,0.8)] w-[138px] sm:w-[162px] shrink-0">
              {/* HP */}
              <div className="flex items-center gap-1">
                <span className="text-[7px] font-mono font-black text-rose-400 w-3.5">HP</span>
                <div className="flex-1 h-[5px] bg-[#0c0907] border border-stone-800 rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-800 via-red-600 to-rose-400"
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>
                <span className="text-[7.5px] font-mono tabular-nums text-stone-100 w-[44px] text-right leading-none">
                  {Math.round(stats.hp)}/{Math.round(stats.maxHp)}
                </span>
              </div>

              {/* MP */}
              <div className="flex items-center gap-1">
                <span className="text-[7px] font-mono font-black text-sky-400 w-3.5">MP</span>
                <div className="flex-1 h-[5px] bg-[#0c0907] border border-stone-800 rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-800 to-cyan-400"
                    style={{ width: `${mpPercent}%` }}
                  />
                </div>
                <span className="text-[7.5px] font-mono tabular-nums text-stone-200 w-[44px] text-right leading-none">
                  {Math.round(stats.mp)}/{Math.round(stats.maxMp)}
                </span>
              </div>

              {/* XP */}
              <div className="flex items-center gap-1">
                <span className="text-[7px] font-mono font-black w-3.5" style={{ color: rank.color }}>
                  XP
                </span>
                <div className="flex-1 h-[4px] bg-[#0c0907] border border-stone-800 rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-600 to-emerald-400"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
                <span className="text-[7px] font-mono tabular-nums text-emerald-200/90 w-[44px] text-right leading-none">
                  {Math.round(xpPercent)}%
                </span>
              </div>

              {/* Energía */}
              <div className="flex items-center gap-1" title="Energía para viajar (+10/min)">
                <span className="text-[7px] font-mono font-black text-amber-400 w-3.5">EN</span>
                <div className="flex-1 h-[4px] bg-[#0c0907] border border-stone-800 rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-600 to-yellow-300"
                    style={{ width: `${enPercent}%` }}
                  />
                </div>
                <span className="text-[7px] font-mono tabular-nums text-amber-200/90 w-[44px] text-right leading-none">
                  {enVal}/{enMax}
                </span>
              </div>

              {/* Phase 1 Survival Needs: Hambre, Sed, Temperatura */}
              <div className="flex items-center justify-between gap-1 pt-0.5 border-t border-stone-800/80 text-[7.5px] font-mono font-bold leading-none">
                <button
                  type="button"
                  onClick={onOpenCooking}
                  className={`flex items-center gap-0.5 cursor-pointer ${
                    (stats.hunger ?? 100) <= 20 ? 'text-red-400 animate-pulse' : 'text-amber-300'
                  }`}
                  title="Hambre (toca para abrir Cocina)"
                >
                  <span>🍖</span>
                  <span className="tabular-nums">{Math.round(stats.hunger ?? 100)}%</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCooking}
                  className={`flex items-center gap-0.5 cursor-pointer ${
                    (stats.thirst ?? 100) <= 20 ? 'text-red-400 animate-pulse' : 'text-sky-300'
                  }`}
                  title="Sed (toca para beber/cocinar)"
                >
                  <span>💧</span>
                  <span className="tabular-nums">{Math.round(stats.thirst ?? 100)}%</span>
                </button>
                <span
                  className={`flex items-center gap-0.5 tabular-nums ${
                    (stats.temperature ?? 22) <= 4
                      ? 'text-cyan-300'
                      : (stats.temperature ?? 22) >= 40
                        ? 'text-red-400'
                        : 'text-emerald-300'
                  }`}
                  title="Temperatura corporal"
                >
                  <span>🌡️</span>
                  <span>{Math.round(stats.temperature ?? 22)}°</span>
                </span>
                {weatherInfo && (
                  <span
                    className="inline-flex items-center gap-0.5 font-bold"
                    style={{ color: weatherInfo.color }}
                    title={`Clima: ${weatherInfo.label}`}
                  >
                    <span>{weatherInfo.icon}</span>
                  </span>
                )}
              </div>

              {/* Active Buffs / Debuffs */}
              {(stats.poisonTimer > 0 || stats.curseTimer > 0 || stats.iceShieldTimer > 0 || stats.shield > 0 || (stats.wellFedTimer || 0) > 0) && (
                <div className="flex items-center gap-1 flex-wrap pt-0.5">
                  {stats.shield > 0 && (
                    <span className="bg-sky-950 border border-sky-500 text-sky-300 text-[8px] font-bold px-1 rounded">
                      +{stats.shield}🛡️
                    </span>
                  )}
                  {stats.poisonTimer > 0 && (
                    <span className="bg-emerald-950 border border-emerald-500 text-emerald-300 text-[8px] font-bold px-1 rounded">
                      ☠️{Math.ceil(stats.poisonTimer)}s
                    </span>
                  )}
                  {stats.curseTimer > 0 && (
                    <span className="bg-purple-950 border border-purple-500 text-purple-300 text-[8px] font-bold px-1 rounded">
                      🔮{Math.ceil(stats.curseTimer)}s
                    </span>
                  )}
                  {stats.iceShieldTimer > 0 && (
                    <span className="bg-cyan-950 border border-cyan-400 text-cyan-300 text-[8px] font-bold px-1 rounded">
                      ❄️{Math.ceil(stats.iceShieldTimer)}s
                    </span>
                  )}
                </div>
              )}
            </div>

            {showFpsCounter && typeof fps === 'number' && (
              <div className="bg-stone-950/90 border border-stone-700 rounded px-1.5 py-0.5 text-[9px] font-mono font-bold tabular-nums text-emerald-300 shadow shrink-0">
                {fps} FPS
              </div>
            )}
          </div>

          {/* Collapsible Misión Panel Directly Below Top-Left Bars */}
          {!isHudMinimized && !isBuildOverlayActive && (
            <div className="flex flex-col items-start gap-1 w-full">
              {guided ? (
                <div className="bg-[#18120d]/95 border border-[#7c5c36] rounded-lg shadow-[0_8px_20px_rgba(0,0,0,0.8)] overflow-hidden max-w-[215px]">
                  <div className="flex items-center justify-between gap-1.5 px-2 py-1">
                    <button
                      type="button"
                      onClick={onOpenQuests}
                      className="flex items-center gap-1.5 text-left min-w-0 cursor-pointer hover:brightness-110"
                      title="Abrir Tablero de Misiones (J)"
                    >
                      <span className="text-xs shrink-0">
                        {guided.element ? ELEMENT_META[guided.element].icon : '📜'}
                      </span>
                      <div className="min-w-0 leading-tight">
                        <div className="text-[9px] font-serif font-black text-amber-300 uppercase tracking-wide flex items-center gap-1">
                          <span>Misión:</span>
                          {unclaimedQuests > 0 && (
                            <span className="px-1 rounded bg-amber-500 text-stone-950 font-mono text-[8px]">
                              {unclaimedQuests}
                            </span>
                          )}
                        </div>
                        {!isMissionCollapsed && (
                          <div className="text-[10px] text-stone-200 font-semibold truncate">
                            {guided.title}{' '}
                            <span className="font-mono text-amber-300">
                              ({guidedProgress}/{guided.target})
                            </span>
                          </div>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsMissionCollapsed((v) => !v)}
                      aria-label={isMissionCollapsed ? 'Expandir Misión' : 'Contraer Misión'}
                      aria-expanded={!isMissionCollapsed}
                      className="w-5 h-5 rounded bg-[#281d14] hover:bg-[#3a2a1d] border border-[#6e5130] text-amber-200 text-[9px] font-black flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {isMissionCollapsed ? '▸' : '▾'}
                    </button>
                  </div>
                </div>
              ) : null}

              {waypoint && guidance && (
                <div className="flex items-center gap-1.5 bg-stone-950/95 border border-yellow-500/80 rounded-lg px-2 py-0.5 text-[9.5px] shadow-xl max-w-full whitespace-nowrap">
                  <span>🧭</span>
                  <span className="text-yellow-300 font-bold truncate max-w-[110px]">{waypoint.label}</span>
                  <span className="text-stone-200 font-mono tabular-nums">
                    {guidance.distMeters >= 1000 ? `${guidance.distKm.toFixed(1)} km` : `${guidance.distMeters} m`} {guidance.cardinal}
                  </span>
                  {onClearWaypoint && (
                    <button
                      onClick={onClearWaypoint}
                      className="text-stone-400 hover:text-white font-black ml-0.5 cursor-pointer"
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
                  className="flex items-center gap-1.5 bg-stone-950/95 hover:bg-stone-900 border rounded-lg px-2 py-0.5 text-[9.5px] shadow-xl max-w-full whitespace-nowrap cursor-pointer"
                  style={{ borderColor: activeEvent.color }}
                  title={activeEvent.description}
                >
                  <span>{activeEvent.icon}</span>
                  <span className="font-black text-white truncate max-w-[100px]">{activeEvent.title}</span>
                  <span className="text-amber-300 font-mono tabular-nums">
                    {eventGuidance.distMeters}m {eventGuidance.cardinal}
                  </span>
                </button>
              )}

              {(equippedCompanion || stats.activePet) && (
                <button
                  onClick={onOpenGacha}
                  className="hidden sm:flex items-center gap-1.5 bg-purple-950/90 hover:bg-purple-900 border border-amber-500/70 rounded-lg px-1.5 py-0.5 text-[9px] font-bold text-amber-100 shadow cursor-pointer"
                  title={equippedCompanion ? `Guardián Activo: ${equippedCompanion.name}` : 'Compañero IA Activo'}
                >
                  <img
                    src={stats.activePet === 'fairy' ? '/assets/ai/companion_fairy.jpg' : '/assets/ai/companion_wolf.jpg'}
                    alt="Compañero"
                    className="w-5 h-5 rounded object-cover border border-cyan-400/70 shrink-0"
                  />
                  <span className="truncate max-w-[90px]">
                    {equippedCompanion ? equippedCompanion.name : stats.activePet === 'fairy' ? 'Hada IA' : 'Lobo IA'}
                  </span>
                  {equippedCompanion && (
                    <span className="font-mono text-amber-300">C{stats.companionStars?.[equippedCompanion.id] || 0}</span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Bronze Resource Strip + Zone/Anarchic Badge + Boss Bar */}
        {!isBuildOverlayActive ? (
          <div className="flex flex-col items-center gap-1 pointer-events-auto flex-1 min-w-0 overflow-hidden px-1">
            {!isHudMinimized && (
              <>
                {/* Compact Bronze Resource Pill */}
                <div className="flex items-center gap-2 lg:gap-3 bg-[#17110d]/95 border border-[#8b683e] rounded-lg px-2 lg:px-3.5 py-1 shadow-[0_8px_22px_rgba(0,0,0,0.85)] text-[10px] sm:text-xs font-mono font-bold whitespace-nowrap max-w-full overflow-hidden">
                  <span className="text-yellow-300 tabular-nums" title="Oro">
                    🪙 {stats.gold}
                  </span>
                  <span className="text-slate-200 tabular-nums" title="Lingotes de Hierro">
                    🔩 {stats.iron}
                  </span>
                  <span className="hidden lg:inline text-amber-300 tabular-nums" title="Madera">
                    🪵 {stats.wood}
                  </span>
                  <span className="hidden lg:inline text-emerald-300 tabular-nums" title="Gemas">
                    💎 {totalGems}
                  </span>
                  <span className="hidden xl:inline text-cyan-300 tabular-nums" title="Diamantes">
                    💠 {stats.diamonds || 0}
                  </span>
                  <span className="hidden xl:inline text-amber-200 tabular-nums" title="Estrellas Astrales">
                    ⭐ {stats.stars || 0}
                  </span>
                  <span className="hidden xl:inline text-purple-300 tabular-nums" title="Cristal Elemental">
                    ✨ {stats.magicEssence}
                  </span>
                </div>

                {/* Difficulty Badge (MODO ANÁRQUICO x5 or Zone/Normal Pill) */}
                <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-full">
                  {stats.difficulty === 'extreme' ? (
                    <span
                      className="px-2.5 py-0.5 rounded bg-gradient-to-r from-[#5a0d0d] via-[#8b1515] to-[#5a0d0d] border border-[#DC2626] text-red-100 text-[9px] sm:text-[10px] font-serif font-black uppercase tracking-wider shadow-[0_0_16px_rgba(220,38,38,0.45)] whitespace-nowrap"
                    >
                      MODO ANÁRQUICO (×5)
                    </span>
                  ) : (
                    <span
                      className="px-2 py-0.5 rounded bg-[#18120d]/95 border border-[#6e5130] text-[9px] font-bold uppercase tracking-wide whitespace-nowrap"
                      style={{ color: diffProfile.color }}
                    >
                      {diffProfile.badge}
                    </span>
                  )}

                  <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#16110d]/92 border border-[#543e27] text-[9.5px] font-bold whitespace-nowrap">
                    <span>{dungeonInfo.icon}</span>
                    <span className={dungeonInfo.color}>{dungeonInfo.name}</span>
                    {currentDungeon === 'overworld' && (
                      <span className={`ml-1 ${dayInfo.color}`}>
                        · {dayInfo.icon} {dayInfo.name}
                      </span>
                    )}
                    {currentDungeon === 'infernal_lands' && infernalStatus && (
                      <span
                        className="ml-1"
                        style={{ color: INFERNAL_BIOME_LABELS[infernalStatus.biome].color }}
                      >
                        · {INFERNAL_BIOME_LABELS[infernalStatus.biome].icon}{' '}
                        {INFERNAL_BIOME_LABELS[infernalStatus.biome].name}
                      </span>
                    )}
                    {currentDungeon === 'regional_zone' && (stats.raidNoise || 0) > 0 && (
                      <span
                        className={`ml-1 font-mono ${
                          (stats.raidNoise || 0) >= 80 ? 'text-red-400' : 'text-amber-300'
                        }`}
                      >
                        · 🔊 {Math.min(100, Math.round(stats.raidNoise || 0))}%
                      </span>
                    )}
                  </span>
                </div>
              </>
            )}

            {activeBoss && (
              <div
                data-testid="boss-hp-bar"
                className="w-full max-w-[260px] sm:max-w-xs lg:max-w-md bg-stone-950/95 border-2 rounded-lg px-2 py-1 shadow-2xl flex items-center gap-2"
                style={{
                  borderColor:
                    (activeBoss.difficulty || stats.difficulty) === 'extreme' ? '#DC2626' : '#b45309',
                  boxShadow:
                    (activeBoss.difficulty || stats.difficulty) === 'extreme'
                      ? '0 0 18px rgba(220,38,38,0.45)'
                      : '0 8px 24px rgba(0,0,0,0.85)',
                }}
              >
                {(() => {
                  const bossArt = resolveBossPortrait(activeBoss);
                  return bossArt ? (
                    <img
                      src={bossArt}
                      alt={activeBoss.name}
                      draggable={false}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-md object-cover border border-amber-500/70 shrink-0 select-none"
                    />
                  ) : null;
                })()}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center text-[10px] font-black gap-1.5">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="text-red-400 uppercase truncate">{activeBoss.name}</span>
                      {activeBoss.level && (
                        <span className="px-1 rounded bg-stone-900 border border-stone-700 text-amber-300 font-mono text-[9px] shrink-0">
                          Nv.{activeBoss.level}
                        </span>
                      )}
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
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* TOP-RIGHT: Prominent CONSTRUIR + Compact Utilities + Circular Minimap */}
        <div className="flex items-start gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1">
              {(currentDungeon === 'overworld' || currentDungeon === 'survival_base') && onToggleBuildMode && (
                <button
                  onClick={onToggleBuildMode}
                  className={`px-2 sm:px-2.5 h-8 rounded-lg border text-[10px] font-serif font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-lg transition-all ${
                    isBuildMode
                      ? 'bg-emerald-700 border-emerald-400 text-white'
                      : 'bg-gradient-to-b from-[#694827] to-[#3f2916] hover:brightness-110 border-[#c99b63] text-amber-100'
                  }`}
                  title="Construir y mejorar tu Base (Nv.1 Madera / Nv.2 Roble / Nv.3 Piedra)"
                  aria-label="Modo Construcción de Base"
                >
                  <span>🔨</span>
                  <span className="hidden lg:inline">Construir</span>
                </button>
              )}

              {onOpenRegionalMap && (
                <button
                  onClick={onOpenRegionalMap}
                  className="px-2 h-8 rounded-lg bg-[#231912]/95 hover:bg-[#332419] border border-[#8b683e] text-amber-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-md"
                  title="Mapa Regional de Zan Dur (30 km) y Energía"
                  aria-label="Abrir Mapa Regional"
                >
                  <span>🗺️</span>
                  <span className="hidden md:inline">Mapa</span>
                </button>
              )}

              {onOpenCooking && (
                <button
                  onClick={onOpenCooking}
                  className="w-8 h-8 rounded-lg bg-[#2a190d]/95 hover:bg-[#3d2312] border border-orange-500/70 flex items-center justify-center text-orange-200 cursor-pointer text-xs shadow"
                  title="Cocina y Hoguera (O)"
                  aria-label="Abrir Cocina y Hoguera"
                >
                  🍲
                </button>
              )}

              <button
                data-testid="camera-toggle-btn"
                onClick={(e) => {
                  onToggleCamera();
                  e.currentTarget.blur();
                }}
                className="px-1.5 sm:px-2 h-8 rounded-lg bg-[#18120d]/95 hover:bg-stone-800 border border-sky-600/75 flex items-center justify-center gap-1 text-sky-300 cursor-pointer text-[10px] font-bold shadow shrink-0"
                title="Cambiar vista 3D (V)"
                aria-label="Cambiar vista 3D"
              >
                <span>🎥</span>
                <span className="hidden lg:inline">{cameraPreset === 'close' ? 'Cerca' : 'Iso'}</span>
              </button>

              <button
                onClick={onOpenSettings}
                className="w-8 h-8 rounded-lg bg-[#18120d]/95 border border-[#7c5c36] flex items-center justify-center text-amber-200 hover:bg-[#2a1e15] cursor-pointer text-xs shadow"
                title="Ajustes (FPS, Gráficos, Controles, Guardado)"
                aria-label="Abrir Ajustes"
              >
                ⚙️
              </button>

              <button
                onClick={onTogglePause}
                className="w-8 h-8 rounded-lg bg-[#18120d]/95 border border-stone-700 flex items-center justify-center text-stone-300 hover:text-white cursor-pointer text-[11px] shadow"
                title="Pausar (Esc)"
                aria-label="Pausar"
              >
                ⏸
              </button>

              <button
                onClick={() => setIsHudMinimized((v) => !v)}
                className="w-7 h-8 rounded-lg bg-[#18120d]/95 hover:bg-[#2a1e15] border border-amber-700/65 flex items-center justify-center text-amber-300 cursor-pointer text-xs font-black shadow"
                title={isHudMinimized ? 'Expandir HUD' : 'Minimizar HUD para despejar la vista'}
                aria-label={isHudMinimized ? 'Expandir HUD' : 'Minimizar HUD'}
              >
                {isHudMinimized ? '▾' : '▴'}
              </button>
            </div>

            {!isHudMinimized && (
              <div className="flex items-center gap-1">
                {currentDungeon !== 'survival_base' && onEnterSurvivalBase && (
                  <button
                    onClick={onEnterSurvivalBase}
                    className="px-2 h-6 rounded bg-[#18120d]/92 hover:bg-[#2a1e15] border border-emerald-700/70 text-emerald-200 text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                    title="Entrar a tu Base de Supervivencia dedicada 30×30"
                  >
                    <span>🏡</span>
                    <span className="hidden lg:inline">Base</span>
                  </button>
                )}
                {currentDungeon === 'overworld' && onEnterCastle && (
                  <button
                    onClick={onEnterCastle}
                    className="px-2 h-6 rounded bg-[#18120d]/92 hover:bg-[#2a1e15] border border-amber-700/60 text-amber-200 text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                    title="Entrar al Palacio Imperial Shy Wu Zar"
                  >
                    <span>🏯</span>
                    <span className="hidden lg:inline">Palacio</span>
                  </button>
                )}
                {currentDungeon === 'overworld' && onEnterInfernalLands && (
                  <button
                    onClick={onEnterInfernalLands}
                    className="px-2 h-6 rounded bg-[#18120d]/92 hover:bg-[#2a1e15] border border-orange-700/70 text-orange-200 text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                    title="Viajar a Tierra de Lava Infernal (Mapa Extenso por Chunks)"
                  >
                    <span>🌋</span>
                    <span className="hidden lg:inline">Lava</span>
                  </button>
                )}
                {onOpenBestiary && (
                  <button
                    onClick={onOpenBestiary}
                    data-testid="open-bestiary-btn"
                    className="w-6 h-6 rounded bg-[#18120d]/92 hover:bg-[#2a1e15] border border-amber-700/75 flex items-center justify-center text-amber-200 cursor-pointer text-[11px] shadow"
                    title="Bestiario Imperial (Y)"
                    aria-label="Abrir Bestiario"
                  >
                    📖
                  </button>
                )}
                {onOpenEnchant && (
                  <button
                    onClick={onOpenEnchant}
                    data-testid="open-enchant-btn"
                    className="w-6 h-6 rounded bg-[#18120d]/92 hover:bg-[#2a1e15] border border-violet-600/75 flex items-center justify-center text-violet-200 cursor-pointer text-[11px] shadow"
                    title="Altar de Runas (L)"
                    aria-label="Abrir Altar de Runas"
                  >
                    🔮
                  </button>
                )}
                {onOpenGuild && (
                  <button
                    onClick={onOpenGuild}
                    data-testid="open-guild-btn"
                    className="w-6 h-6 rounded bg-[#18120d]/92 hover:bg-[#2a1e15] border border-emerald-600/75 flex items-center justify-center text-emerald-200 cursor-pointer text-[11px] shadow"
                    title="Gremio Imperial, Contratos y Logros (Z)"
                    aria-label="Abrir Gremio Imperial"
                  >
                    🏛️
                  </button>
                )}
                {onOpenGacha && (
                  <button
                    onClick={onOpenGacha}
                    className="px-1.5 h-6 rounded bg-[#18120d]/92 hover:bg-[#2a1e15] border border-purple-700/70 text-purple-200 text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow"
                    title="Altar de Invocación Astral (Gacha)"
                    aria-label="Abrir Altar de Invocación"
                  >
                    <span>🌟</span>
                    <span className="font-mono text-amber-300 tabular-nums">{stats.astralShards || 0}</span>
                  </button>
                )}
                <button
                  onClick={onOpenMailbox}
                  className="relative w-6 h-6 rounded bg-[#18120d]/92 border border-stone-700 flex items-center justify-center text-stone-200 hover:text-white cursor-pointer text-[11px] shadow"
                  title="Buzón de Correo"
                  aria-label="Buzón de Correo"
                >
                  📬
                  {unclaimedMailCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-600 text-white font-bold text-[8px] flex items-center justify-center">
                      {unclaimedMailCount}
                    </span>
                  )}
                </button>
                {onOpenGuide && (
                  <button
                    onClick={onOpenGuide}
                    className="w-6 h-6 rounded bg-[#18120d]/92 border border-sky-700/70 flex items-center justify-center text-sky-200 hover:bg-[#2a1e15] cursor-pointer text-[11px] shadow"
                    title="Guía e Instrucciones"
                    aria-label="Abrir Guía e Instrucciones"
                  >
                    📘
                  </button>
                )}
                {onToggleMusic && (
                  <button
                    onClick={onToggleMusic}
                    className="w-6 h-6 rounded bg-[#18120d]/92 border border-emerald-700/60 flex items-center justify-center text-emerald-200 hover:bg-[#2a1e15] cursor-pointer text-[11px] shadow"
                    title={isMusicMuted ? 'Activar música' : 'Silenciar música'}
                    aria-label={isMusicMuted ? 'Activar música' : 'Silenciar música'}
                  >
                    {isMusicMuted ? '🔇' : '♪'}
                  </button>
                )}
              </div>
            )}
          </div>

          {!isHudMinimized && (
            <div data-tutorial-target="minimap-btn">
              <Minimap
                playerPos={playerPos}
                playerFacing={playerFacing}
                currentDungeon={currentDungeon}
                waypoint={waypoint || null}
                activeEvent={activeEvent || null}
                onOpenMap={onOpenMap}
              />
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM SECTION: Interaction Prompt + Bottom Center Nav & Tool Hotbar */}
      <div className="flex flex-col items-center gap-1.5 w-full">
        {/* Nearby Structure / Chest / Resource / NPC Prompt */}
        {(nearbyInteractable || nearbyNpc) && (
          <div className="pointer-events-auto">
            <button
              onClick={() => (onInteractNearby ? onInteractNearby() : onTalkNpc())}
              className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#19120d]/96 border-2 text-xs font-serif font-black text-amber-100 shadow-[0_8px_24px_rgba(0,0,0,0.9)] cursor-pointer hover:brightness-110 active:scale-95 transition-transform"
              style={{ borderColor: nearbyInteractable?.color || nearbyNpc?.accentColor || '#c99b63' }}
            >
              <span>{nearbyInteractable?.icon || nearbyNpc?.icon || '✋'}</span>
              <span>
                {nearbyInteractable ? `${nearbyInteractable.label} [N]` : `Hablar con ${nearbyNpc?.name} [N]`}
              </span>
            </button>
          </div>
        )}

        {/* Bottom Center LDoE Dock: Quick Menus + Tool Hotbar (+ fallback Bolsa/Forja/2 Quick Pots when touch controls off) */}
        {!isBuildOverlayActive && (
          <div className="pointer-events-auto flex items-center gap-0.5 sm:gap-1 bg-[#16100c]/95 border border-[#8b683e] rounded-xl px-1.5 py-1 shadow-[0_10px_28px_rgba(0,0,0,0.9)] max-lg:-translate-x-10">
            {!showTouchControls && (
              <>
                <button
                  data-tutorial-target="inventory-btn"
                  onClick={onOpenInventory}
                  className="px-2 py-1 rounded-lg bg-[#241a12] hover:bg-[#34261a] border border-[#6e5130] text-amber-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                  title="Mochila (I)"
                  aria-label="Abrir Mochila"
                >
                  <span>🎒</span>
                  <span className="hidden lg:inline">Bolsa</span>
                  {typeof backpackUsed === 'number' && typeof backpackCap === 'number' && (
                    <span className="font-mono text-[9px] text-amber-300">
                      {backpackUsed}/{backpackCap}
                    </span>
                  )}
                </button>
                <button
                  data-tutorial-target="forge-btn"
                  onClick={onOpenCrafting}
                  className="px-2 py-1 rounded-lg bg-[#241a12] hover:bg-[#34261a] border border-[#6e5130] text-amber-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                  title="Forja Imperial (T)"
                  aria-label="Abrir Forja"
                >
                  <span>⚒️</span>
                  <span className="hidden lg:inline">Forja</span>
                </button>
              </>
            )}

            <button
              onClick={onOpenShop}
              className="px-1.5 sm:px-2 py-1 rounded-lg bg-[#221811] hover:bg-[#322319] border border-[#5d4327] text-amber-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
              title="Tienda & Códigos"
              aria-label="Abrir Tienda"
            >
              <span>🏪</span>
              <span className="hidden lg:inline">Tienda</span>
            </button>

            <button
              onClick={onOpenRecipes || onOpenCrafting}
              className="px-1.5 sm:px-2 py-1 rounded-lg bg-[#221811] hover:bg-[#322319] border border-[#5d4327] text-amber-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
              title="Recetas y Planos"
              aria-label="Abrir Recetas"
            >
              <span>📋</span>
              <span className="hidden lg:inline">Recetas</span>
            </button>

            <button
              onClick={onOpenSkills || onOpenCharacter}
              className="px-1.5 sm:px-2 py-1 rounded-lg bg-[#221811] hover:bg-[#322319] border border-[#5d4327] text-amber-200 text-[10px] font-bold cursor-pointer flex items-center gap-1"
              title="Habilidades y Personaje (U)"
              aria-label="Abrir Habilidades"
            >
              <span>⚡</span>
              <span className="hidden lg:inline">Habilidades</span>
            </button>

            <div className="w-px h-5 bg-[#4f3924] mx-0.5" />

            {/* Quick Tool Hotbar */}
            <button
              onClick={() => onSelectTool('sword')}
              className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 border transition-colors ${
                activeTool === 'sword'
                  ? 'bg-amber-700/90 border-amber-300 text-stone-950'
                  : 'bg-[#120d0a] border-stone-800 text-stone-400 hover:text-stone-100'
              }`}
              title="Espada [1]"
              aria-label="Seleccionar Espada"
            >
              <span>🗡️</span>
              <span className="hidden xl:inline">Espada</span>
            </button>
            <button
              onClick={() => onSelectTool('pickaxe')}
              className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 border transition-colors ${
                activeTool === 'pickaxe'
                  ? 'bg-sky-700 border-sky-300 text-white'
                  : 'bg-[#120d0a] border-stone-800 text-stone-400 hover:text-stone-100'
              }`}
              title="Pico [3]"
              aria-label="Seleccionar Pico"
            >
              <span>⛏️</span>
              <span className="hidden xl:inline">Pico</span>
            </button>
            <button
              onClick={() => onSelectTool('axe')}
              className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 border transition-colors ${
                activeTool === 'axe'
                  ? 'bg-emerald-700 border-emerald-300 text-white'
                  : 'bg-[#120d0a] border-stone-800 text-stone-400 hover:text-stone-100'
              }`}
              title="Hacha [2]"
              aria-label="Seleccionar Hacha"
            >
              <span>🪓</span>
              <span className="hidden xl:inline">Hacha</span>
            </button>
            <button
              onClick={() => onSelectTool('fishing_rod')}
              className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 border transition-colors ${
                activeTool === 'fishing_rod'
                  ? 'bg-cyan-700 border-cyan-300 text-white'
                  : 'bg-[#120d0a] border-stone-800 text-stone-400 hover:text-stone-100'
              }`}
              title="Caña de Pesca [4]"
              aria-label="Seleccionar Caña de Pesca"
            >
              <span>🎣</span>
              <span className="hidden xl:inline">Pesca</span>
            </button>

            {comboLabel && (
              <span className="px-2 py-0.5 rounded bg-amber-950/90 border border-amber-400/80 text-[10px] font-black text-amber-200 whitespace-nowrap animate-pulse">
                {comboLabel}
              </span>
            )}

            {!showTouchControls && (onQuickHeal || onQuickRestoreMp) && (
              <>
                <div className="w-px h-5 bg-[#4f3924] mx-0.5" />
                {onQuickHeal && (
                  <button
                    onClick={(e) => {
                      onQuickHeal();
                      e.currentTarget.blur();
                    }}
                    className={`px-1.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 border ${
                      hpPercent < 80 && (quickHealCount > 0 || stats.fish > 0)
                        ? 'bg-rose-950 hover:bg-rose-900 text-rose-100 border-rose-500'
                        : 'bg-[#211314] hover:bg-rose-950 text-rose-300 border-rose-900/70'
                    }`}
                    title="Curación rápida [H]: usa Poción de Vida o Pescado"
                    aria-label="Curación rápida Vida"
                  >
                    <img
                      src={quickHealCount > 0 ? '/assets/ai/potion_hp.jpg' : '/assets/ai/roasted_fish.jpg'}
                      alt="Curar HP"
                      className="w-4 h-4 rounded object-cover border border-rose-500/70 shrink-0"
                    />
                    <span className="font-mono text-[10px] tabular-nums">
                      ×{quickHealCount > 0 ? quickHealCount : stats.fish}
                    </span>
                    <span className="hidden lg:inline text-[9px] text-rose-300/80">[H]</span>
                  </button>
                )}
                {onQuickRestoreMp && (
                  <button
                    onClick={(e) => {
                      onQuickRestoreMp();
                      e.currentTarget.blur();
                    }}
                    className={`px-1.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1 border ${
                      mpPercent < 70 && quickMpCount > 0
                        ? 'bg-sky-950 hover:bg-sky-900 text-sky-100 border-sky-400'
                        : 'bg-[#111924] hover:bg-sky-950 text-sky-300 border-sky-900/70'
                    }`}
                    title="Restaurar Maná/Energía rápido [K]"
                    aria-label="Curación rápida Maná"
                  >
                    <img
                      src="/assets/ai/potion_mp.jpg"
                      alt="Restaurar MP"
                      className="w-4 h-4 rounded object-cover border border-sky-500/70 shrink-0"
                    />
                    <span className="font-mono text-[10px] tabular-nums">×{quickMpCount}</span>
                    <span className="hidden lg:inline text-[9px] text-sky-300/80">[K]</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

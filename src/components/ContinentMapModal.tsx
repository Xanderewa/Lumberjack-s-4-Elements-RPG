import React, { useMemo, useRef, useState } from 'react';
import { DungeonId, PlayerStats, QuestsState, WaypointTarget, WorldEventState } from '../game/types';
import {
  COSMIC_VOID_REQUIRED_LEVEL,
  ContinentPoi,
  SHY_CONTINENT_POIS,
  SHY_WORLD_KM,
  getCosmicVoidStatus,
  getWaypointGuidance,
  kmToWorldPx,
  worldPxToKm,
} from '../game/shyWuZar';
import { ELEMENT_META, getNextGuidedMission } from '../game/quests';

interface ContinentMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  quests: QuestsState;
  currentDungeon: DungeonId;
  playerPos: { x: number; y: number };
  waypoint: WaypointTarget | null;
  activeEvent?: WorldEventState | null;
  onSetWaypoint: (wp: WaypointTarget | null) => void;
  onTeleport: (x: number, y: number, label: string, realm?: DungeonId) => void;
  onOpenShop: () => void;
  onEnterCastle: (name: string) => void;
  onEnterCosmicVoid: () => void;
}

type PoiFilter = 'all' | 'village' | 'castle' | 'market' | 'dungeon';

const MAP_SVG_SIZE = 1000; // 1000 units = 50 km -> 20 units per km
const kmToSvg = (km: number) => (km / SHY_WORLD_KM) * MAP_SVG_SIZE;
const svgToKm = (u: number) => Math.max(0, Math.min(SHY_WORLD_KM, (u / MAP_SVG_SIZE) * SHY_WORLD_KM));

// Sculpted continent landmass contour (peninsulas, northern fjords, southern jade bay, eastern cape)
const CONTINENT_COAST_PATH = `
  M 155 110
  C 245 55, 360 72, 465 55
  C 570 38, 695 68, 815 98
  C 895 120, 932 210, 912 315
  C 890 420, 945 510, 905 635
  C 865 760, 770 865, 650 895
  C 540 925, 455 875, 360 910
  C 255 948, 130 875, 95 765
  C 62 660, 108 555, 76 445
  C 45 338, 72 175, 155 110 Z
`;

// Sculpted biome territory polygons for a rich illustrated topographic RPG atlas
const BIOME_TERRITORIES: Array<{
  id: string;
  label: string;
  lx: number;
  ly: number;
  points: string;
  fill: string;
  stroke: string;
}> = [
  {
    id: 'frost',
    label: 'Tundra Glacial del Norte',
    lx: 23,
    ly: 11,
    points: '155,110 380,68 625,75 615,295 450,335 280,295 160,245',
    fill: '#1e3a5f',
    stroke: '#38bdf8',
  },
  {
    id: 'demon',
    label: 'Frontera Demoníaca',
    lx: 40,
    ly: 12,
    points: '625,75 815,98 912,245 890,375 705,365 620,275',
    fill: '#4c141c',
    stroke: '#dc2626',
  },
  {
    id: 'west',
    label: 'Altiplano del Oeste',
    lx: 8,
    ly: 21,
    points: '95,230 280,295 315,495 215,575 76,445',
    fill: '#334155',
    stroke: '#64748b',
  },
  {
    id: 'desert',
    label: 'Desierto de Ámbar',
    lx: 14,
    ly: 34,
    points: '76,445 305,495 375,675 340,895 130,855 82,665',
    fill: '#66471a',
    stroke: '#d97706',
  },
  {
    id: 'sword',
    label: 'Bosque de las Espadas',
    lx: 35,
    ly: 35,
    points: '610,490 905,475 885,720 695,880 555,830 550,625',
    fill: '#183f23',
    stroke: '#22c55e',
  },
  {
    id: 'sakura',
    label: 'Tierras de Cerezos',
    lx: 31,
    ly: 24,
    points: '555,340 885,375 910,495 615,525 545,455',
    fill: '#4f2442',
    stroke: '#f472b6',
  },
  {
    id: 'bamboo',
    label: 'Valle del Bambú',
    lx: 19,
    ly: 25,
    points: '275,365 445,355 445,565 280,555',
    fill: '#164d36',
    stroke: '#10b981',
  },
  {
    id: 'jade',
    label: 'Costa y Puerto de Jade',
    lx: 25,
    ly: 36,
    points: '365,575 565,575 585,875 355,895',
    fill: '#124a47',
    stroke: '#14b8a6',
  },
  {
    id: 'emerald',
    label: 'Corazón Esmeralda',
    lx: 25,
    ly: 25,
    points: '420,420 580,415 585,575 415,575',
    fill: '#1f6134',
    stroke: '#4ade80',
  },
];

// Topographic mountain ranges along north ridges & west highlands
const MOUNTAIN_PEAKS: Array<[number, number, number]> = [
  [12, 9, 1.1],
  [16, 7.5, 1.3],
  [21, 8, 1.2],
  [26, 7, 1.4],
  [31, 8.5, 1.1],
  [7.5, 16, 1.2],
  [9, 19, 1.0],
  [6.5, 24, 1.15],
  [37, 8, 1.2],
  [41, 9.5, 1.3],
  [15, 39, 1.1],
  [20, 41, 1.0],
];

// Forest canopy clusters for rich visual texture
const FOREST_CLUSTERS: Array<[number, number, string]> = [
  [21, 22, '#22c55e'],
  [22, 27, '#16a34a'],
  [28, 22, '#f472b6'],
  [33, 25, '#f472b6'],
  [18, 27, '#10b981'],
  [33, 32, '#22c55e'],
  [37, 36, '#15803d'],
  [31, 38, '#16a34a'],
  [28, 30, '#22c55e'],
  [40, 32, '#166534'],
];

// Winding Imperial River from Frost Citadel mountains through Emerald Valley to Jade Port Bay
const RIVER_PATH =
  'M 420 110 C 445 215, 485 280, 475 410 C 468 495, 518 555, 502 675 C 488 770, 520 845, 495 920';

// Highway network (GTA V-style interconnected routes across Shy Wu Zar)
const HIGHWAY_ROUTES: Array<[number, number, number, number]> = [
  [6, 25, 44, 25],
  [25, 6, 25, 44],
  [24, 25, 25.5, 24.5],
  [25, 25, 26, 25],
  [25, 25, 25, 26.5],
  [25, 25, 25, 23],
  [25.5, 24.5, 28, 26],
  [25.5, 24.5, 22.5, 22],
  [28, 26, 34, 14],
  [34, 14, 40, 11],
  [22.5, 22, 18, 31],
  [18, 31, 13, 38],
  [24, 25, 18, 31],
  [24, 25, 5, 21],
  [25, 26.5, 28, 26],
  [22.5, 22, 34, 14],
];

export const ContinentMapModal: React.FC<ContinentMapModalProps> = ({
  isOpen,
  onClose,
  stats,
  quests,
  currentDungeon,
  playerPos,
  waypoint,
  activeEvent,
  onSetWaypoint,
  onTeleport,
  onOpenShop,
  onEnterCastle,
  onEnterCosmicVoid,
}) => {
  const [zoom, setZoom] = useState(1.1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [filter, setFilter] = useState<PoiFilter>('all');
  const [selectedPoiId, setSelectedPoiId] = useState<string>('poi_imperial_palace');
  const [customPin, setCustomPin] = useState<{ kmX: number; kmY: number } | null>(null);
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const svgRef = useRef<SVGSVGElement | null>(null);

  const cosmicStatus = getCosmicVoidStatus(stats.level);
  const guidedMission = getNextGuidedMission(quests, stats.activeElementFocus || 'lava');
  const playerKm = currentDungeon === 'overworld' ? worldPxToKm(playerPos.x, playerPos.y) : { kmX: 25.0, kmY: 25.0 };

  const visiblePois = useMemo(() => {
    return SHY_CONTINENT_POIS.filter((poi) => {
      if (filter === 'all') return true;
      if (filter === 'village') return poi.kind === 'village' || poi.kind === 'altar' || poi.kind === 'secret';
      if (filter === 'castle') return poi.kind === 'castle' || poi.kind === 'cosmic_void' || poi.kind === 'tower';
      if (filter === 'market') return Boolean(poi.hasMarket || poi.hasPotionStall);
      if (filter === 'dungeon') return poi.kind === 'dungeon' || poi.kind === 'cosmic_void';
      return true;
    });
  }, [filter]);

  if (!isOpen) return null;

  const selectedPoi: ContinentPoi | null = customPin
    ? null
    : SHY_CONTINENT_POIS.find((p) => p.id === selectedPoiId) || SHY_CONTINENT_POIS[0];

  const activeTargetX = customPin ? kmToWorldPx(customPin.kmX, customPin.kmY).x : selectedPoi ? selectedPoi.x : playerPos.x;
  const activeTargetY = customPin ? kmToWorldPx(customPin.kmX, customPin.kmY).y : selectedPoi ? selectedPoi.y : playerPos.y;
  const targetGuidance = getWaypointGuidance(playerPos.x, playerPos.y, activeTargetX, activeTargetY);

  const waypointKm = waypoint ? worldPxToKm(waypoint.x, waypoint.y) : null;
  const waypointGuidance = waypoint
    ? getWaypointGuidance(playerPos.x, playerPos.y, waypoint.x, waypoint.y)
    : null;

  const isSelectedWaypoint =
    Boolean(waypoint) &&
    ((selectedPoi && waypoint?.id === selectedPoi.id) || (customPin && waypoint?.kind === 'custom'));

  const handleSetSelectedWaypoint = () => {
    if (isSelectedWaypoint) {
      onSetWaypoint(null);
      return;
    }
    if (customPin) {
      const world = kmToWorldPx(customPin.kmX, customPin.kmY);
      onSetWaypoint({
        id: 'custom_pin',
        label: `Marca (${customPin.kmX.toFixed(1)}, ${customPin.kmY.toFixed(1)} km)`,
        x: world.x,
        y: world.y,
        icon: '📍',
        color: '#facc15',
        kind: 'custom',
      });
    } else if (selectedPoi) {
      onSetWaypoint({
        id: selectedPoi.id,
        label: selectedPoi.name,
        x: selectedPoi.x,
        y: selectedPoi.y,
        icon: selectedPoi.icon,
        color: selectedPoi.color,
        kind: 'poi',
      });
    }
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (dragRef.current.moved || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const viewSpan = MAP_SVG_SIZE / zoom;
    const vbX = MAP_SVG_SIZE / 2 - viewSpan / 2 - pan.x;
    const vbY = MAP_SVG_SIZE / 2 - viewSpan / 2 - pan.y;
    const sx = vbX + ((e.clientX - rect.left) / rect.width) * viewSpan;
    const sy = vbY + ((e.clientY - rect.top) / rect.height) * viewSpan;
    const kmX = svgToKm(sx);
    const kmY = svgToKm(sy);
    setCustomPin({ kmX, kmY });
    const world = kmToWorldPx(kmX, kmY);
    onSetWaypoint({
      id: 'custom_pin',
      label: `Marca (${kmX.toFixed(1)}, ${kmY.toFixed(1)} km)`,
      x: world.x,
      y: world.y,
      icon: '📍',
      color: '#facc15',
      kind: 'custom',
    });
  };

  const centerOnPlayer = () => {
    setPan({
      x: MAP_SVG_SIZE / 2 - kmToSvg(playerKm.kmX),
      y: MAP_SVG_SIZE / 2 - kmToSvg(playerKm.kmY),
    });
    setZoom(1.9);
  };

  const viewSpan = MAP_SVG_SIZE / zoom;
  const vbX = MAP_SVG_SIZE / 2 - viewSpan / 2 - pan.x;
  const vbY = MAP_SVG_SIZE / 2 - viewSpan / 2 - pan.y;

  const gridMarks = [10, 20, 25, 30, 40];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-3 bg-black/85 select-none">
      <div className="w-full max-w-6xl h-[92vh] bg-neutral-950 border-2 border-amber-500/75 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100">
        {/* Top Bar */}
        <div className="px-3 sm:px-4 py-2 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl">🗺️</span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-amber-300 tracking-wide truncate">
                  ATLAS DE SHY WU ZAR · 50×50 km
                </h2>
                <span className="hidden sm:inline text-[10px] font-mono tabular-nums bg-neutral-800 text-emerald-300 px-2 py-0.5 rounded border border-neutral-700">
                  Pos: {playerKm.kmX.toFixed(1)}, {playerKm.kmY.toFixed(1)} km
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-neutral-400 truncate">
                Reino marcial de espadas, aldeas y castillos · Arrastra para explorar · Clic para marcar GPS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {([
              { id: 'all', label: 'Todos' },
              { id: 'village', label: 'Aldeas' },
              { id: 'castle', label: 'Castillos' },
              { id: 'market', label: 'Mercados' },
              { id: 'dungeon', label: 'Peligro' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer border transition-colors ${
                  filter === tab.id
                    ? 'bg-amber-500 text-neutral-950 border-amber-400'
                    : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <button
              onClick={onClose}
              className="ml-1 px-2.5 h-8 rounded-lg bg-red-950/90 hover:bg-red-900 border border-amber-500/80 text-amber-100 font-mono font-bold text-xs flex items-center justify-center cursor-pointer"
              aria-label="Cerrar Mapa"
            >
              [X]
            </button>
          </div>
        </div>

        {/* Body: Interactive Topographic Atlas + Right Inspector Sidebar */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          <div className="relative flex-1 bg-[#071522] overflow-hidden min-h-[240px]">
            <svg
              ref={svgRef}
              viewBox={`${vbX} ${vbY} ${viewSpan} ${viewSpan}`}
              className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={(e) => {
                dragRef.current = {
                  active: true,
                  moved: false,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: pan.x,
                  origY: pan.y,
                };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active || !svgRef.current) return;
                const dxPx = e.clientX - dragRef.current.startX;
                const dyPx = e.clientY - dragRef.current.startY;
                if (Math.hypot(dxPx, dyPx) > 4) dragRef.current.moved = true;
                const rect = svgRef.current.getBoundingClientRect();
                const scale = viewSpan / Math.max(1, rect.width);
                setPan({
                  x: Math.max(-420, Math.min(420, dragRef.current.origX + dxPx * scale)),
                  y: Math.max(-420, Math.min(420, dragRef.current.origY + dyPx * scale)),
                });
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragRef.current.active = false;
              }}
              onWheel={(e) => {
                e.preventDefault();
                setZoom((z) => Math.max(0.95, Math.min(4.2, z + (e.deltaY < 0 ? 0.25 : -0.25))));
              }}
              onClick={handleSvgClick}
            >
              <defs>
                <radialGradient id="oceanGrad" cx="50%" cy="50%" r="70%">
                  <stop offset="0%" stopColor="#0f293e" />
                  <stop offset="100%" stopColor="#06111c" />
                </radialGradient>
                <linearGradient id="landBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1e3d2b" />
                  <stop offset="55%" stopColor="#183524" />
                  <stop offset="100%" stopColor="#12281c" />
                </linearGradient>
                <pattern id="atlasDots" width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle cx="12" cy="12" r="0.8" fill="rgba(255,255,255,0.06)" />
                </pattern>
                <clipPath id="continentClip">
                  <path d={CONTINENT_COAST_PATH} />
                </clipPath>
              </defs>

              {/* Deep Ocean & Wave Bathymetry */}
              <rect x={-500} y={-500} width={2000} height={2000} fill="url(#oceanGrad)" />
              <path d={CONTINENT_COAST_PATH} fill="none" stroke="#164e63" strokeWidth={28} opacity={0.45} />
              <path d={CONTINENT_COAST_PATH} fill="none" stroke="#0ea5e9" strokeWidth={12} opacity={0.25} />

              {/* Sculpted Continent Landmass */}
              <path d={CONTINENT_COAST_PATH} fill="url(#landBaseGrad)" stroke="#d9b26f" strokeWidth={4} />

              {/* Clipped Interior Topographic Details */}
              <g clipPath="url(#continentClip)">
                <rect x={0} y={0} width={1000} height={1000} fill="url(#atlasDots)" />

                {/* Sculpted Biome Territory Polygons */}
                {BIOME_TERRITORIES.map((b) => (
                  <g key={b.id}>
                    <polygon
                      points={b.points}
                      fill={b.fill}
                      stroke={b.stroke}
                      strokeWidth={1.6}
                      strokeOpacity={0.35}
                      opacity={0.76}
                    />
                    <text
                      x={kmToSvg(b.lx)}
                      y={kmToSvg(b.ly)}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.34)"
                      fontSize={Math.max(10, 15 / Math.sqrt(zoom))}
                      fontWeight="bold"
                      letterSpacing="1.6"
                      className="pointer-events-none"
                    >
                      {b.label.toUpperCase()}
                    </text>
                  </g>
                ))}

                {/* Winding Imperial River + Estuaries */}
                <path
                  d={RIVER_PATH}
                  fill="none"
                  stroke="#0369a1"
                  strokeWidth={14}
                  strokeLinecap="round"
                  opacity={0.65}
                />
                <path
                  d={RIVER_PATH}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={5.5}
                  strokeLinecap="round"
                  opacity={0.85}
                />

                {/* Topographic Mountain Ridges */}
                {MOUNTAIN_PEAKS.map(([mx, my, sc], idx) => {
                  const sx = kmToSvg(mx);
                  const sy = kmToSvg(my);
                  const w = 13 * sc;
                  const h = 16 * sc;
                  return (
                    <g key={`mtn-${idx}`} opacity={0.85} className="pointer-events-none">
                      <polygon
                        points={`${sx},${sy - h} ${sx - w},${sy + 6} ${sx + w},${sy + 6}`}
                        fill="#475569"
                        stroke="#1e293b"
                        strokeWidth={1.2}
                      />
                      <polygon
                        points={`${sx},${sy - h} ${sx - w * 0.4},${sy - h * 0.3} ${sx + w * 0.4},${sy - h * 0.3}`}
                        fill="#e2e8f0"
                      />
                    </g>
                  );
                })}

                {/* Forest Tree Stamps */}
                {FOREST_CLUSTERS.map(([fx, fy, col], idx) => {
                  const sx = kmToSvg(fx);
                  const sy = kmToSvg(fy);
                  return (
                    <g key={`for-${idx}`} opacity={0.72} className="pointer-events-none">
                      <circle cx={sx - 7} cy={sy + 3} r={5.5} fill={col} stroke="#052e16" strokeWidth={1} />
                      <circle cx={sx + 7} cy={sy + 4} r={5} fill={col} stroke="#052e16" strokeWidth={1} />
                      <circle cx={sx} cy={sy - 4} r={6.5} fill={col} stroke="#052e16" strokeWidth={1} />
                    </g>
                  );
                })}

                {/* Volcanic Crater Rings in Demon Wastes */}
                <g opacity={0.6} className="pointer-events-none">
                  <circle cx={kmToSvg(41.5)} cy={kmToSvg(14.5)} r={18} fill="#7f1d1d" stroke="#f97316" strokeWidth={2} />
                  <circle cx={kmToSvg(41.5)} cy={kmToSvg(14.5)} r={8} fill="#f97316" />
                </g>

                {/* Amber Desert Dune Arcs */}
                <g opacity={0.4} stroke="#fbbf24" strokeWidth={1.8} fill="none" className="pointer-events-none">
                  <path d="M 140 620 Q 175 600 210 620" />
                  <path d="M 185 695 Q 225 675 265 695" />
                  <path d="M 155 770 Q 195 752 235 770" />
                </g>

                {/* 10 km Atlas Grid */}
                {gridMarks.map((km) => (
                  <g key={`grid-${km}`} opacity={km === 25 ? 0.42 : 0.16}>
                    <line
                      x1={kmToSvg(km)}
                      y1={0}
                      x2={kmToSvg(km)}
                      y2={MAP_SVG_SIZE}
                      stroke={km === 25 ? '#eab308' : '#e2e8f0'}
                      strokeWidth={km === 25 ? 1.8 : 0.9}
                      strokeDasharray={km === 25 ? '7 5' : undefined}
                    />
                    <line
                      x1={0}
                      y1={kmToSvg(km)}
                      x2={MAP_SVG_SIZE}
                      y2={kmToSvg(km)}
                      stroke={km === 25 ? '#eab308' : '#e2e8f0'}
                      strokeWidth={km === 25 ? 1.8 : 0.9}
                      strokeDasharray={km === 25 ? '7 5' : undefined}
                    />
                  </g>
                ))}

                {/* Highway Road Network */}
                {HIGHWAY_ROUTES.map(([x1, y1, x2, y2], idx) => (
                  <g key={`road-${idx}`}>
                    <line
                      x1={kmToSvg(x1)}
                      y1={kmToSvg(y1)}
                      x2={kmToSvg(x2)}
                      y2={kmToSvg(y2)}
                      stroke="#1c1917"
                      strokeWidth={6.5}
                      strokeLinecap="round"
                      opacity={0.75}
                    />
                    <line
                      x1={kmToSvg(x1)}
                      y1={kmToSvg(y1)}
                      x2={kmToSvg(x2)}
                      y2={kmToSvg(y2)}
                      stroke="#e7c686"
                      strokeWidth={2.8}
                      strokeLinecap="round"
                      opacity={0.9}
                    />
                  </g>
                ))}
              </g>

              {/* Active GPS Route Line */}
              {waypointKm && (
                <line
                  x1={kmToSvg(playerKm.kmX)}
                  y1={kmToSvg(playerKm.kmY)}
                  x2={kmToSvg(waypointKm.kmX)}
                  y2={kmToSvg(waypointKm.kmY)}
                  stroke="#fde047"
                  strokeWidth={Math.max(3, 4.5 / zoom)}
                  strokeDasharray="10 7"
                  strokeLinecap="round"
                />
              )}

              {/* Active Random World Event Marker */}
              {activeEvent && !activeEvent.completed && (
                <g
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSetWaypoint({
                      id: activeEvent.id,
                      label: activeEvent.title,
                      x: activeEvent.x,
                      y: activeEvent.y,
                      icon: activeEvent.icon,
                      color: activeEvent.color,
                      kind: 'event',
                    });
                  }}
                >
                  <circle
                    cx={kmToSvg(activeEvent.kmX)}
                    cy={kmToSvg(activeEvent.kmY)}
                    r={22 / Math.sqrt(zoom)}
                    fill="none"
                    stroke={activeEvent.color}
                    strokeWidth={3}
                  />
                  <circle
                    cx={kmToSvg(activeEvent.kmX)}
                    cy={kmToSvg(activeEvent.kmY)}
                    r={14 / Math.sqrt(zoom)}
                    fill={activeEvent.color}
                    stroke="#09090b"
                    strokeWidth={2.2}
                  />
                  <text
                    x={kmToSvg(activeEvent.kmX)}
                    y={kmToSvg(activeEvent.kmY) + 4.5}
                    textAnchor="middle"
                    fontSize={13 / Math.sqrt(zoom)}
                    className="pointer-events-none"
                  >
                    {activeEvent.icon}
                  </text>
                </g>
              )}

              {/* Continent POIs */}
              {visiblePois.map((poi) => {
                const px = kmToSvg(poi.kmX);
                const py = kmToSvg(poi.kmY);
                const isSelected = !customPin && selectedPoi?.id === poi.id;
                const isWp = waypoint?.id === poi.id;
                const locked = poi.kind === 'cosmic_void' && !cosmicStatus.unlocked;
                const r = Math.max(10, (isSelected ? 19 : 15) / Math.sqrt(zoom));

                return (
                  <g
                    key={poi.id}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCustomPin(null);
                      setSelectedPoiId(poi.id);
                    }}
                  >
                    {(isSelected || isWp) && (
                      <circle
                        cx={px}
                        cy={py}
                        r={r + 7}
                        fill="none"
                        stroke={isWp ? '#fde047' : '#ffffff'}
                        strokeWidth={2.5}
                      />
                    )}
                    <circle
                      cx={px}
                      cy={py}
                      r={r}
                      fill={locked ? '#312e81' : poi.color}
                      stroke="#09090b"
                      strokeWidth={2.4}
                    />
                    <text
                      x={px}
                      y={py + r * 0.34}
                      textAnchor="middle"
                      fontSize={r * 1.02}
                      className="pointer-events-none"
                    >
                      {locked ? '🔒' : poi.icon}
                    </text>
                  </g>
                );
              })}

              {/* POI Label Chips */}
              {visiblePois.map((poi) => {
                const isSelected = !customPin && selectedPoi?.id === poi.id;
                const isWp = waypoint?.id === poi.id;
                if (!(isSelected || isWp || zoom >= 2.1 || Math.hypot(poi.kmX - 25, poi.kmY - 25) > 5.5)) {
                  return null;
                }
                const px = kmToSvg(poi.kmX);
                const py = kmToSvg(poi.kmY);
                const r = Math.max(10, (isSelected ? 19 : 15) / Math.sqrt(zoom));
                return (
                  <g key={`lbl-${poi.id}`} className="pointer-events-none">
                    <rect
                      x={px - 66}
                      y={py + r + 3}
                      width={132}
                      height={16}
                      rx={4}
                      fill="rgba(9,9,11,0.92)"
                      stroke={isWp ? '#fde047' : isSelected ? '#ffffff' : 'rgba(255,255,255,0.18)'}
                      strokeWidth={isSelected || isWp ? 1.2 : 0.6}
                    />
                    <text
                      x={px}
                      y={py + r + 14.5}
                      textAnchor="middle"
                      fill={isWp ? '#fde047' : isSelected ? '#ffffff' : '#e2e8f0'}
                      fontSize={9.5}
                      fontWeight="bold"
                    >
                      {poi.name.length > 22 ? `${poi.name.slice(0, 20)}…` : poi.name}
                    </text>
                  </g>
                );
              })}

              {/* Custom Pin Marker */}
              {customPin && (
                <g className="pointer-events-none">
                  <circle
                    cx={kmToSvg(customPin.kmX)}
                    cy={kmToSvg(customPin.kmY)}
                    r={11}
                    fill="#facc15"
                    stroke="#09090b"
                    strokeWidth={2.5}
                  />
                  <text
                    x={kmToSvg(customPin.kmX)}
                    y={kmToSvg(customPin.kmY) + 4}
                    textAnchor="middle"
                    fontSize={11}
                  >
                    📍
                  </text>
                </g>
              )}

              {/* Ornate Compass Rose in SW Ocean */}
              <g transform="translate(885, 880)" className="pointer-events-none" opacity={0.85}>
                <circle cx={0} cy={0} r={34} fill="rgba(9,9,11,0.72)" stroke="#d9b26f" strokeWidth={1.6} />
                <polygon points="0,-28 6,-6 0,-11 -6,-6" fill="#fde047" />
                <polygon points="0,28 6,6 0,11 -6,6" fill="#94a3b8" />
                <polygon points="28,0 6,6 11,0 6,-6" fill="#94a3b8" />
                <polygon points="-28,0 -6,6 -11,0 -6,-6" fill="#94a3b8" />
                <text x={0} y={-38} textAnchor="middle" fill="#fde047" fontSize={11} fontWeight="bold">
                  N
                </text>
              </g>

              {/* Live Player Marker */}
              <g className="pointer-events-none">
                <circle
                  cx={kmToSvg(playerKm.kmX)}
                  cy={kmToSvg(playerKm.kmY)}
                  r={18 / Math.sqrt(zoom)}
                  fill="rgba(74,222,128,0.28)"
                  stroke="#4ade80"
                  strokeWidth={2}
                />
                <circle
                  cx={kmToSvg(playerKm.kmX)}
                  cy={kmToSvg(playerKm.kmY)}
                  r={7.5 / Math.sqrt(zoom)}
                  fill="#4ade80"
                  stroke="#052e16"
                  strokeWidth={2}
                />
              </g>
            </svg>

            {/* Floating Map Zoom & Recenter Controls */}
            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-neutral-950/92 border border-neutral-700 rounded-xl p-1 shadow-xl">
              <button
                onClick={() => setZoom((z) => Math.min(4.2, z + 0.4))}
                className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-black text-base cursor-pointer"
                title="Acercar"
              >
                +
              </button>
              <button
                onClick={() => setZoom((z) => Math.max(0.95, z - 0.4))}
                className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-black text-base cursor-pointer"
                title="Alejar"
              >
                −
              </button>
              <button
                onClick={centerOnPlayer}
                className="px-2.5 h-8 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs cursor-pointer"
                title="Centrar en el jugador"
              >
                Centrar
              </button>
              <button
                onClick={() => {
                  setZoom(1.1);
                  setPan({ x: 0, y: 0 });
                }}
                className="px-2.5 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs cursor-pointer"
                title="Ver los 50×50 km completos"
              >
                50×50 km
              </button>
            </div>

            {/* Active GPS Route Banner */}
            {waypoint && waypointGuidance && (
              <div className="absolute top-3 left-3 flex items-center gap-2 bg-neutral-950/95 border border-yellow-400 rounded-xl px-3 py-1.5 shadow-2xl text-xs">
                <span>🧭</span>
                <span className="font-bold text-yellow-300 truncate max-w-[160px]">{waypoint.label}</span>
                <span className="font-mono text-neutral-200 tabular-nums">
                  {waypointGuidance.distMeters >= 1000
                    ? `${waypointGuidance.distKm.toFixed(2)} km`
                    : `${waypointGuidance.distMeters} m`}{' '}
                  {waypointGuidance.cardinal}
                </span>
                <button
                  onClick={() => onSetWaypoint(null)}
                  className="text-neutral-400 hover:text-white font-black ml-1 cursor-pointer"
                  aria-label="Quitar marca"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Right Inspector Sidebar */}
          <aside className="w-full md:w-72 lg:w-80 border-t md:border-t-0 md:border-l border-neutral-800 bg-neutral-950 flex flex-col overflow-y-auto p-3 gap-3 shrink-0">
            {/* Active World Event Card */}
            {activeEvent && !activeEvent.completed && (
              <div
                className="rounded-xl border-2 p-2.5 flex flex-col gap-1.5 bg-neutral-900"
                style={{ borderColor: activeEvent.color }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-black text-white truncate">
                    {activeEvent.icon} {activeEvent.title}
                  </span>
                  <span className="text-[10px] font-mono text-amber-300 shrink-0">
                    +{activeEvent.rewardShards}🌟
                  </span>
                </div>
                <p className="text-[11px] text-neutral-300 leading-snug">{activeEvent.description}</p>
                <button
                  onClick={() => {
                    onSetWaypoint({
                      id: activeEvent.id,
                      label: activeEvent.title,
                      x: activeEvent.x,
                      y: activeEvent.y,
                      icon: activeEvent.icon,
                      color: activeEvent.color,
                      kind: 'event',
                    });
                    setPan({
                      x: MAP_SVG_SIZE / 2 - kmToSvg(activeEvent.kmX),
                      y: MAP_SVG_SIZE / 2 - kmToSvg(activeEvent.kmY),
                    });
                  }}
                  className="w-full py-1.5 rounded-lg text-xs font-black bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                >
                  🧭 Marcar Evento en GPS
                </button>
              </div>
            )}

            {/* Selected Location Card */}
            <div className="rounded-xl bg-neutral-900 border border-neutral-700 p-3 flex flex-col gap-2.5">
              <div className="flex items-start gap-2.5">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl border border-neutral-700 shrink-0"
                  style={{ backgroundColor: customPin ? '#422006' : `${selectedPoi?.color || '#333'}33` }}
                >
                  {customPin ? '📍' : selectedPoi?.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-white leading-tight">
                    {customPin ? 'Marca Personalizada' : selectedPoi?.name}
                  </h3>
                  <p className="text-[11px] text-neutral-400 leading-snug mt-0.5">
                    {customPin
                      ? `Coordenadas: ${customPin.kmX.toFixed(1)} km, ${customPin.kmY.toFixed(1)} km`
                      : selectedPoi?.subtitle}
                  </p>
                </div>
              </div>

              {/* Meta tags */}
              <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-neutral-950 border border-neutral-700 text-amber-300 tabular-nums">
                  {targetGuidance.distMeters >= 1000
                    ? `${targetGuidance.distKm.toFixed(1)} km`
                    : `${targetGuidance.distMeters} m`}{' '}
                  {targetGuidance.cardinal}
                </span>
                {selectedPoi && (
                  <span className="px-2 py-0.5 rounded bg-neutral-950 border border-neutral-700 text-sky-300 tabular-nums">
                    Nv. rec. {selectedPoi.recommendedLevel}
                  </span>
                )}
                {selectedPoi?.hasMarket && (
                  <span className="px-2 py-0.5 rounded bg-amber-950 border border-amber-600/70 text-amber-200">
                    Mercado
                  </span>
                )}
                {selectedPoi?.hasPotionStall && (
                  <span className="px-2 py-0.5 rounded bg-purple-950 border border-purple-600/70 text-purple-200">
                    Pociones
                  </span>
                )}
              </div>

              {/* Cosmic Void Lock Status */}
              {selectedPoi?.kind === 'cosmic_void' && (
                <div
                  className={`rounded-lg border p-2 text-[11px] ${
                    cosmicStatus.unlocked
                      ? 'bg-purple-950/70 border-purple-400 text-purple-100'
                      : 'bg-neutral-950 border-purple-700/70 text-purple-200'
                  }`}
                >
                  <div className="flex justify-between font-bold mb-1">
                    <span>{cosmicStatus.unlocked ? '✨ Desbloqueado' : '🔒 Sellado hasta Nivel 100'}</span>
                    <span className="font-mono tabular-nums">{stats.level}/{COSMIC_VOID_REQUIRED_LEVEL}</span>
                  </div>
                  <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-fuchsia-400 rounded-full"
                      style={{ width: `${Math.min(100, (stats.level / COSMIC_VOID_REQUIRED_LEVEL) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={handleSetSelectedWaypoint}
                  className={`w-full py-2 rounded-xl text-xs font-black cursor-pointer transition-colors border ${
                    isSelectedWaypoint
                      ? 'bg-neutral-800 hover:bg-neutral-700 text-yellow-300 border-yellow-500'
                      : 'bg-amber-500 hover:bg-amber-400 text-neutral-950 border-amber-300'
                  }`}
                >
                  {isSelectedWaypoint ? '✕ Quitar Objetivo Marcado' : '🧭 Marcar Objetivo (Ruta GPS)'}
                </button>

                {selectedPoi?.isEnterableCastle && (
                  <button
                    onClick={() => {
                      onEnterCastle(selectedPoi.name);
                      onClose();
                    }}
                    className="w-full py-2 rounded-xl text-xs font-black bg-red-700 hover:bg-red-600 text-white border border-red-400 cursor-pointer"
                  >
                    🏯 Entrar al Palacio / Castillo
                  </button>
                )}

                {selectedPoi?.kind === 'cosmic_void' && (
                  <button
                    onClick={() => {
                      onEnterCosmicVoid();
                      if (cosmicStatus.unlocked) onClose();
                    }}
                    className={`w-full py-2 rounded-xl text-xs font-black border cursor-pointer ${
                      cosmicStatus.unlocked
                        ? 'bg-purple-700 hover:bg-purple-600 text-white border-purple-400'
                        : 'bg-neutral-800 text-purple-300 border-purple-800'
                    }`}
                  >
                    {cosmicStatus.unlocked
                      ? '🌌 Entrar al Vacío Cósmico'
                      : `🔒 Requiere Nivel 100 (te faltan ${cosmicStatus.remaining})`}
                  </button>
                )}

                <button
                  onClick={() => {
                    onTeleport(
                      activeTargetX,
                      activeTargetY,
                      customPin ? 'Marca' : selectedPoi?.name || 'Shy Wu Zar',
                      customPin ? undefined : selectedPoi?.targetRealm === 'infernal_lands' ? 'infernal_lands' : undefined
                    );
                    onClose();
                  }}
                  className="w-full py-1.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
                >
                  ⚡ Viajar Rápido
                </button>

                {selectedPoi && (selectedPoi.hasMarket || selectedPoi.hasPotionStall) && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenShop();
                    }}
                    className="w-full py-1.5 rounded-xl text-xs font-bold bg-neutral-800 hover:bg-neutral-700 text-amber-200 border border-neutral-600 cursor-pointer"
                  >
                    🏪 Abrir Mercado / Puesto de Pociones
                  </button>
                )}
              </div>
            </div>

            {/* Active Mission Summary */}
            {guidedMission && (
              <div className="rounded-xl bg-indigo-950/55 border border-indigo-600/60 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 mb-1">
                  Misión Activa
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white truncate">
                    {guidedMission.element ? ELEMENT_META[guidedMission.element].icon : '📜'} {guidedMission.title}
                  </span>
                  <span className="font-mono text-amber-300 font-bold shrink-0 tabular-nums">
                    {quests.progressMap[guidedMission.id]?.progress || 0}/{guidedMission.target}
                  </span>
                </div>
              </div>
            )}

            {/* Quick Landmark List */}
            <div className="flex flex-col gap-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Lugares de Shy Wu Zar ({visiblePois.length})
              </div>
              <div className="flex flex-col gap-1 max-h-48 md:max-h-none overflow-y-auto pr-0.5">
                {visiblePois.map((poi) => {
                  const active = !customPin && selectedPoi?.id === poi.id;
                  const locked = poi.kind === 'cosmic_void' && !cosmicStatus.unlocked;
                  return (
                    <button
                      key={`list-${poi.id}`}
                      onClick={() => {
                        setCustomPin(null);
                        setSelectedPoiId(poi.id);
                        setPan({
                          x: MAP_SVG_SIZE / 2 - kmToSvg(poi.kmX),
                          y: MAP_SVG_SIZE / 2 - kmToSvg(poi.kmY),
                        });
                      }}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs cursor-pointer border transition-colors ${
                        active
                          ? 'bg-neutral-800 border-amber-400 text-white'
                          : 'bg-neutral-900/70 border-neutral-800 text-neutral-300 hover:bg-neutral-800/80'
                      }`}
                    >
                      <span>{locked ? '🔒' : poi.icon}</span>
                      <span className="flex-1 font-semibold truncate">{poi.name}</span>
                      <span className="text-[10px] font-mono text-neutral-400 tabular-nums">Nv.{poi.recommendedLevel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

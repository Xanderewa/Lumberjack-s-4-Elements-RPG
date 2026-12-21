import React from 'react';
import { DungeonId, WaypointTarget, WorldEventState } from '../game/types';
import {
  SHY_CHUNK_KM,
  SHY_CONTINENT_POIS,
  SHY_WORLD_KM,
  getWaypointGuidance,
  worldPxToKm,
} from '../game/shyWuZar';

interface MinimapProps {
  playerPos: { x: number; y: number };
  playerFacing?: number;
  currentDungeon: DungeonId;
  waypoint: WaypointTarget | null;
  activeEvent?: WorldEventState | null;
  onOpenMap: () => void;
}

const RADAR_RADIUS_KM = 4.5; // Visible span around player on minimap

export const Minimap: React.FC<MinimapProps> = ({
  playerPos,
  playerFacing = -Math.PI / 2,
  currentDungeon,
  waypoint,
  activeEvent,
  onOpenMap,
}) => {
  const isContinent = currentDungeon === 'overworld';
  const { kmX, kmY } = isContinent
    ? worldPxToKm(playerPos.x, playerPos.y)
    : { kmX: 25.0, kmY: 25.0 };

  const size = 100;
  const half = size / 2;
  const kmToPx = (dKm: number) => (dKm / RADAR_RADIUS_KM) * half;

  const roadSpacingKm = 8 * SHY_CHUNK_KM; // Every 4km matches SHY_ROAD grid
  const majorRoads: number[] = [];
  for (let k = 0; k <= SHY_WORLD_KM; k += roadSpacingKm) {
    majorRoads.push(k);
  }
  // Always include central axes at 25.0 km
  if (!majorRoads.includes(25)) majorRoads.push(25);

  const guidance = waypoint
    ? getWaypointGuidance(playerPos.x, playerPos.y, waypoint.x, waypoint.y)
    : null;

  let wpX = half;
  let wpY = half;
  let wpOffEdge = false;
  if (waypoint && isContinent) {
    const wpKm = worldPxToKm(waypoint.x, waypoint.y);
    const dx = kmToPx(wpKm.kmX - kmX);
    const dy = kmToPx(wpKm.kmY - kmY);
    const dist = Math.hypot(dx, dy);
    if (dist > half - 9) {
      wpOffEdge = true;
      const ratio = (half - 9) / dist;
      wpX = half + dx * ratio;
      wpY = half + dy * ratio;
    } else {
      wpX = half + dx;
      wpY = half + dy;
    }
  }

  return (
    <button
      onClick={onOpenMap}
      className="group relative w-[86px] h-[94px] sm:w-[104px] sm:h-[112px] rounded-md bg-stone-950/95 border border-amber-700/65 hover:border-amber-400 shadow-2xl overflow-hidden flex flex-col cursor-pointer transition-colors shrink-0 pointer-events-auto"
      title="Abrir Mapa del Continente Shy Wu Zar (M)"
      aria-label="Abrir Mapa de Shy Wu Zar"
    >
      <div className="relative flex-1 w-full bg-[#1a221c] overflow-hidden">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full block">
          {/* Radar Background */}
          <rect
            x={0}
            y={0}
            width={size}
            height={size}
            fill={
              isContinent
                ? '#1b261d'
                : currentDungeon === 'survival_base'
                  ? '#1d2b1f'
                  : currentDungeon === 'regional_zone'
                    ? '#23281e'
                    : currentDungeon === 'cosmic_void'
                      ? '#19102b'
                      : currentDungeon === 'castle_interior'
                        ? '#2f1f14'
                        : '#211c1f'
            }
          />

          {/* Topographic contour rings & compass crosshair */}
          <g opacity="0.24">
            <circle cx={half} cy={half} r={half * 0.42} fill="none" stroke="#d4a96a" strokeWidth="0.6" strokeDasharray="2 2" />
            <circle cx={half} cy={half} r={half * 0.8} fill="none" stroke="#d4a96a" strokeWidth="0.6" />
            <line x1={half} y1={0} x2={half} y2={size} stroke="#d4a96a" strokeWidth="0.35" strokeDasharray="2 3" />
            <line x1={0} y1={half} x2={size} y2={half} stroke="#d4a96a" strokeWidth="0.35" strokeDasharray="2 3" />
          </g>

          {/* Continental grid & roads */}
          {isContinent && (
            <>
              {majorRoads.map((rx) => {
                const px = half + kmToPx(rx - kmX);
                if (px < -2 || px > size + 2) return null;
                return (
                  <line
                    key={`ns-${rx}`}
                    x1={px}
                    y1={0}
                    x2={px}
                    y2={size}
                    stroke={rx === 25 ? '#eab308' : '#78716c'}
                    strokeWidth={rx === 25 ? 2.2 : 1.1}
                    opacity={rx === 25 ? 0.65 : 0.45}
                  />
                );
              })}
              {majorRoads.map((ry) => {
                const py = half + kmToPx(ry - kmY);
                if (py < -2 || py > size + 2) return null;
                return (
                  <line
                    key={`ew-${ry}`}
                    x1={0}
                    y1={py}
                    x2={size}
                    y2={py}
                    stroke={ry === 25 ? '#eab308' : '#78716c'}
                    strokeWidth={ry === 25 ? 2.2 : 1.1}
                    opacity={ry === 25 ? 0.65 : 0.45}
                  />
                );
              })}

              {/* Nearby POIs */}
              {SHY_CONTINENT_POIS.map((poi) => {
                const px = half + kmToPx(poi.kmX - kmX);
                const py = half + kmToPx(poi.kmY - kmY);
                if (px < -4 || px > size + 4 || py < -4 || py > size + 4) return null;
                return (
                  <g key={poi.id}>
                    <circle cx={px} cy={py} r={poi.kind === 'castle' ? 4.2 : 3} fill={poi.color} stroke="#0a0a0a" strokeWidth={1} />
                  </g>
                );
              })}

              {/* Active World Event Beacon */}
              {activeEvent && !activeEvent.completed && (
                <g>
                  <circle
                    cx={half + kmToPx(activeEvent.kmX - kmX)}
                    cy={half + kmToPx(activeEvent.kmY - kmY)}
                    r={5.2}
                    fill="none"
                    stroke={activeEvent.color}
                    strokeWidth={1.4}
                  />
                  <circle
                    cx={half + kmToPx(activeEvent.kmX - kmX)}
                    cy={half + kmToPx(activeEvent.kmY - kmY)}
                    r={2.8}
                    fill={activeEvent.color}
                  />
                </g>
              )}

              {/* Waypoint dashed route line */}
              {waypoint && (
                <>
                  <line
                    x1={half}
                    y1={half}
                    x2={wpX}
                    y2={wpY}
                    stroke="#fde047"
                    strokeWidth={1.8}
                    strokeDasharray="3 2"
                  />
                  <circle
                    cx={wpX}
                    cy={wpY}
                    r={wpOffEdge ? 4.2 : 4}
                    fill={wpOffEdge ? '#facc15' : waypoint.color}
                    stroke="#09090b"
                    strokeWidth={1.2}
                  />
                </>
              )}
            </>
          )}

          {/* Non-overworld stylized indicator */}
          {!isContinent && (
            <g>
              <rect x={12} y={12} width={76} height={76} rx={10} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth={1.2} strokeDasharray="4 3" />
              <text x={half} y={half - 10} textAnchor="middle" fill="#fde047" fontSize="9" fontWeight="bold">
                {currentDungeon === 'survival_base'
                  ? 'BASE 30×30'
                  : currentDungeon === 'castle_interior'
                    ? 'PALACIO'
                    : currentDungeon === 'house_interior'
                      ? 'CASA'
                      : currentDungeon === 'cosmic_void'
                        ? 'VACÍO'
                        : 'ZONA'}
              </text>
            </g>
          )}

          {/* GTA V-style live rotating GPS player marker */}
          <g transform={`translate(${half}, ${half}) rotate(${Math.round((playerFacing * 180) / Math.PI + 90)})`}>
            <circle cx={0} cy={0} r={6.5} fill="rgba(74,222,128,0.2)" />
            <polygon
              points="0,-5.8 4.2,4.2 0,1.6 -4.2,4.2"
              fill="#fef08a"
              stroke="#09090b"
              strokeWidth={1.1}
            />
          </g>
        </svg>

        {/* Cardinal Compass Badges */}
        <span className="absolute top-0.5 left-1/2 -translate-x-1/2 text-[7px] font-serif font-bold text-amber-300 leading-none drop-shadow">
          N
        </span>
        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[6px] font-serif text-stone-400/80 leading-none">
          S
        </span>
        <span className="absolute left-0.5 top-1/2 -translate-y-1/2 text-[6px] font-serif text-stone-400/80 leading-none">
          O
        </span>
        <span className="absolute right-0.5 top-1/2 -translate-y-1/2 text-[6px] font-serif text-stone-400/80 leading-none">
          E
        </span>
        {/* Distance badge if waypoint active */}
        {guidance && (
          <span className="absolute bottom-0.5 right-1 text-[7px] font-mono font-bold text-yellow-300 bg-stone-950/90 px-1 rounded leading-tight">
            {guidance.distMeters >= 1000 ? `${guidance.distKm.toFixed(1)}km` : `${guidance.distMeters}m`} {guidance.cardinal}
          </span>
        )}
      </div>

      {/* Footer caption */}
      <div className="w-full px-1.5 py-0.5 bg-stone-950 border-t border-amber-800/50 flex items-center justify-between text-[8px] font-serif leading-none">
        <span className="text-amber-300/95 font-semibold group-hover:text-amber-200 truncate">Zan Dur</span>
        <span className="text-stone-400 font-mono font-bold ml-1">[M]</span>
      </div>
    </button>
  );
};

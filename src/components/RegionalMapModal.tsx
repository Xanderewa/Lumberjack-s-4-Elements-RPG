import React, { useEffect, useState } from 'react';
import { DungeonId, PlayerStats, RegionalZoneId } from '../game/types';
import {
  ENERGY_REGEN_PER_MIN,
  MAX_ENERGY,
  REGIONAL_ZONES,
  RegionalZone,
  canTravelToZone,
  checkWorldZoneReset,
  computeEnergyRegen,
  formatResetCountdown,
} from '../game/regionalMap';
import { getActiveMapTheme } from '../game/mapThemes';

interface RegionalMapModalProps {
  isOpen: boolean;
  stats: PlayerStats;
  currentDungeon?: DungeonId;
  playerFacing?: number;
  onClose: () => void;
  onTravelToZone: (zone: RegionalZone) => { ok: boolean; message: string };
  onOpenContinentMap: () => void;
  onReturnToMenu: () => void;
}

export const RegionalMapModal: React.FC<RegionalMapModalProps> = ({
  isOpen,
  stats,
  currentDungeon = 'overworld',
  playerFacing = -Math.PI / 2,
  onClose,
  onTravelToZone,
  onOpenContinentMap,
  onReturnToMenu,
}) => {
  const [selectedId, setSelectedId] = useState<RegionalZoneId>('pine_forest');
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedZone = REGIONAL_ZONES.find((z) => z.id === selectedId) || REGIONAL_ZONES[0];
  const activePlayerZoneId: RegionalZoneId =
    currentDungeon === 'survival_base'
      ? 'zar_du_base'
      : currentDungeon === 'regional_zone' && stats.activeRegionalZoneId
        ? stats.activeRegionalZoneId
        : currentDungeon === 'lava'
          ? 'portal_lava'
          : currentDungeon === 'fire'
            ? 'portal_fire'
            : currentDungeon === 'ice'
              ? 'portal_ice'
              : currentDungeon === 'infernal'
                ? 'portal_infernal'
                : currentDungeon === 'imagination'
                  ? 'portal_imagination'
                  : 'zar_du_base';
  const activePlayerZone = REGIONAL_ZONES.find((z) => z.id === activePlayerZoneId) || REGIONAL_ZONES[0];
  const mapTheme = getActiveMapTheme(
    selectedZone.id !== 'zar_du_base' ? 'regional_zone' : currentDungeon,
    selectedZone.id
  );
  const energyInfo = computeEnergyRegen(
    stats.energy ?? MAX_ENERGY,
    stats.maxEnergy ?? MAX_ENERGY,
    stats.energyUpdatedAt ?? nowMs,
    nowMs
  );
  const energyPct = Math.max(0, Math.min(100, (energyInfo.energy / energyInfo.maxEnergy) * 100));
  const travelCheck = canTravelToZone(
    energyInfo.energy,
    selectedZone,
    stats.level,
    stats.raidedBases || {},
    nowMs
  );
  const resetInfo = checkWorldZoneReset(stats.worldZonesResetAt, nowMs, stats.raidedBases || {});
  const resetCountdownText = formatResetCountdown(resetInfo.remainingMs);

  const handleTravel = () => {
    const res = onTravelToZone(selectedZone);
    setFeedback({ text: res.message, ok: res.ok });
    if (res.ok) {
      setTimeout(() => onClose(), 180);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/88 select-none">
      <div className="w-full max-w-5xl max-h-[96vh] bg-stone-950 border border-amber-700/70 rounded-lg shadow-[0_24px_80px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col text-stone-100">
        {/* Top Bar: Title + Energy Bar + Continent / Menu / Close */}
        <div className="px-2.5 sm:px-3.5 py-2 border-b border-amber-900/45 bg-stone-900/95 flex items-center justify-between gap-2 shrink-0 overflow-hidden">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <span className="text-base sm:text-lg shrink-0">🧭</span>
            <div className="min-w-0">
              <h2 className="font-serif text-[11px] sm:text-sm lg:text-base font-bold text-amber-200 uppercase tracking-wide leading-tight truncate">
                Atlas de Zan Dur · {mapTheme.label}
              </h2>
              <p className="hidden lg:block text-[10px] text-stone-400 truncate">
                {mapTheme.subtitle}
              </p>
            </div>
          </div>

          {/* Energy Meter */}
          <div className="flex items-center gap-1.5 bg-stone-950 border border-amber-700/55 rounded-md px-1.5 sm:px-2 py-1 shrink-0">
            <span className="text-xs">⚡</span>
            <div className="w-16 sm:w-20 lg:w-24">
              <div className="flex justify-between text-[9px] font-mono font-bold leading-none">
                <span className="text-amber-300 tabular-nums">
                  {energyInfo.energy}/{energyInfo.maxEnergy}
                </span>
                <span className="text-emerald-400 hidden sm:inline">+{ENERGY_REGEN_PER_MIN}/m</span>
              </div>
              <div className="w-full h-1 bg-stone-800 rounded-[2px] overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-amber-600 to-yellow-300"
                  style={{ width: `${energyPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* 30-Minute Dangerous Zone & Boss Reset Countdown */}
          <div
            className="flex items-center gap-1 bg-stone-950 border border-rose-800/70 rounded-md px-1.5 sm:px-2 py-1 shrink-0"
            title="Reinicio automático de zonas peligrosas, cofres y jefes cada 30 minutos"
          >
            <span className="text-xs">⏳</span>
            <div className="leading-none">
              <div className="text-[7.5px] font-bold uppercase text-rose-300/90">Reinicio</div>
              <div className="text-[10px] font-mono font-black text-amber-200 tabular-nums">
                {resetCountdownText}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              onClick={onOpenContinentMap}
              className="px-2 py-1.5 rounded-md bg-stone-800 hover:bg-stone-700 border border-sky-700/70 text-sky-200 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
            >
              50 km
            </button>
            <button
              onClick={onReturnToMenu}
              className="px-2 py-1.5 rounded-md bg-red-950/85 hover:bg-red-900 border border-red-700/70 text-red-100 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Menú<span className="hidden lg:inline"> Principal</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Cerrar Mapa"
              className="px-2 sm:px-2.5 h-7 sm:h-8 rounded-md bg-red-950/90 hover:bg-red-900 text-amber-100 font-mono font-bold text-xs cursor-pointer shrink-0 border border-amber-500/80 flex items-center gap-1"
            >
              <span>[X]</span>
            </button>
          </div>
        </div>

        {/* Main Split Layout: Illustrated Cartographic Board + Zone Detail Card */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Interactive Map Board */}
          <div className="relative flex-1 min-h-[220px] sm:min-h-[300px] bg-stone-900 overflow-hidden">
            {!imgFailed ? (
              <img
                src={mapTheme.bgUrl}
                alt={`Mapa de ${mapTheme.label}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover opacity-90 contrast-[1.08] brightness-[0.82] transition-all duration-300"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#2b261d] via-[#1f261e] to-[#2e2017]" />
            )}
            {/* Dynamic biome color grading overlay */}
            <div
              className="absolute inset-0 pointer-events-none transition-colors duration-300"
              style={{
                background: `radial-gradient(ellipse at 50% 50%, ${mapTheme.overlayTint} 25%, rgba(10,8,7,0.82) 100%)`,
              }}
            />
            <div className="absolute top-2.5 left-3 pointer-events-none px-2 py-0.5 rounded bg-stone-950/88 border border-amber-700/60 text-[9px] font-serif uppercase tracking-wider text-amber-200">
              {mapTheme.biomeBadge} · {mapTheme.label}
            </div>

            {/* Illustrated Cartography SVG Overlay: Contours, Ridges, Trade Roads, Compass Rose */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {/* Fine parchment lat/lon grid */}
              <g stroke="rgba(217,178,108,0.12)" strokeWidth="0.18">
                <line x1="25" y1="0" x2="25" y2="100" />
                <line x1="50" y1="0" x2="50" y2="100" />
                <line x1="75" y1="0" x2="75" y2="100" />
                <line x1="0" y1="25" x2="100" y2="25" />
                <line x1="0" y1="50" x2="100" y2="50" />
                <line x1="0" y1="75" x2="100" y2="75" />
              </g>

              {/* Topographic contour rings & distance circles */}
              <g fill="none" stroke="rgba(245,208,132,0.25)">
                <ellipse cx="50" cy="50" rx="15" ry="13.5" strokeWidth="0.3" strokeDasharray="1.4 1.2" />
                <ellipse cx="50" cy="50" rx="29" ry="26" strokeWidth="0.3" strokeDasharray="2 1.6" />
                <ellipse cx="50" cy="50" rx="43" ry="39" strokeWidth="0.28" strokeDasharray="2.6 2" />
                {/* Subtle organic elevation hills */}
                <path d="M10,20 Q18,12 28,18 T42,14" strokeOpacity="0.32" strokeWidth="0.28" />
                <path d="M62,15 Q74,8 84,18 T94,26" strokeOpacity="0.32" strokeWidth="0.28" />
                <path d="M12,78 Q22,70 32,80 T46,88" strokeOpacity="0.28" strokeWidth="0.28" />
              </g>

              {/* Stylized mountain ridge chevrons (North & East) */}
              <g fill="none" stroke="rgba(229,199,145,0.42)" strokeWidth="0.45" strokeLinejoin="round">
                <polyline points="14,14 17,9 20,14" />
                <polyline points="18,16 22,9.5 26,16" />
                <polyline points="72,15 76,9.5 80,15" />
                <polyline points="78,17 81.5,11 85,17" />
                <polyline points="83,38 86.5,33 90,38" />
                <polyline points="85,43 89,37 93,43" />
              </g>

              {/* Curved ancient trade roads radiating from Base Zar Du (50,50) */}
              <g fill="none" stroke="rgba(214,173,108,0.4)" strokeWidth="0.42" strokeLinecap="round">
                <path d="M50,50 Q38,44 26,40" />
                <path d="M50,50 Q62,40 74,30" />
                <path d="M50,50 Q42,64 30,72" />
                <path d="M50,50 Q64,62 76,72" />
                <path d="M50,50 Q52,32 50,18" />
                <path d="M50,50 Q30,54 16,58" />
              </g>

              {/* Highlighted active route line from Base (50,50) to selected zone */}
              {selectedZone.id !== 'zar_du_base' && (
                <path
                  d={`M50,50 Q${(50 + selectedZone.mapX) / 2},${(50 + selectedZone.mapY) / 2 - 4} ${selectedZone.mapX},${selectedZone.mapY}`}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="0.72"
                  strokeDasharray="1.8 1.1"
                  strokeLinecap="round"
                />
              )}

              {/* Subtle Ring Labels */}
              <text x="50" y="34.5" fill="rgba(253,224,71,0.72)" fontSize="2.3" textAnchor="middle" fontFamily="serif">10 km</text>
              <text x="50" y="21.5" fill="rgba(253,224,71,0.62)" fontSize="2.3" textAnchor="middle" fontFamily="serif">20 km</text>
              <text x="50" y="8.8" fill="rgba(253,224,71,0.52)" fontSize="2.3" textAnchor="middle" fontFamily="serif">30 km</text>
            </svg>

            {/* Ornate Corner Compass Rose */}
            <div className="absolute bottom-2.5 left-2.5 pointer-events-none w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center opacity-90">
              <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                <circle cx="32" cy="32" r="24" fill="rgba(18,14,10,0.78)" stroke="#b45309" strokeWidth="1.5" />
                <circle cx="32" cy="32" r="19" fill="none" stroke="rgba(251,191,36,0.35)" strokeWidth="0.8" />
                <polygon points="32,8 36,30 32,26 28,30" fill="#fbbf24" />
                <polygon points="32,56 36,34 32,38 28,34" fill="#a8a29e" />
                <polygon points="56,32 34,28 38,32 34,36" fill="#d6d3d1" />
                <polygon points="8,32 30,28 26,32 30,36" fill="#d6d3d1" />
                <text x="32" y="6.5" fill="#fde047" fontSize="6" fontWeight="bold" textAnchor="middle" fontFamily="serif">N</text>
              </svg>
            </div>

            {/* Subtle Biome Region Typography */}
            <div className="hidden sm:block pointer-events-none absolute bottom-3 right-4 font-serif text-[10px] tracking-[0.26em] uppercase text-amber-200/50">
              Frontera de Ceniza
            </div>

            {/* Zone Pins */}
            {REGIONAL_ZONES.map((zone) => {
              const isSelected = zone.id === selectedId;
              const isBase = zone.id === 'zar_du_base';
              const readyAt = stats.raidedBases?.[zone.id] || 0;
              const onCooldown = readyAt > nowMs;
              const locked = stats.level < zone.minLevel;

              return (
                <button
                  key={zone.id}
                  onClick={() => {
                    setSelectedId(zone.id);
                    setFeedback(null);
                  }}
                  style={{
                    left: `${zone.mapX}%`,
                    top: `${zone.mapY}%`,
                    borderColor: isSelected ? '#fde047' : zone.color,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 cursor-pointer transition-transform ${
                    isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-105'
                  }`}
                  title={`${zone.name} (${zone.distanceKm} km · ⚡${zone.energyCost})`}
                >
                  <span
                    className={`w-7 h-7 sm:w-9 sm:h-9 rounded-md border-2 flex items-center justify-center text-sm sm:text-base shadow-xl ${
                      isBase ? 'bg-emerald-950' : locked ? 'bg-stone-900 opacity-70' : onCooldown ? 'bg-stone-800' : 'bg-stone-950/95'
                    }`}
                    style={{ borderColor: isSelected ? '#fde047' : zone.color }}
                  >
                    {locked ? '🔒' : zone.icon}
                  </span>
                  <span
                    className={`px-1.5 py-[1px] rounded-sm bg-stone-950/95 border border-amber-900/60 text-[9px] font-serif font-semibold text-stone-100 whitespace-nowrap shadow ${
                      isSelected || isBase ? 'block' : 'hidden lg:block'
                    }`}
                  >
                    {zone.name}
                    {zone.distanceKm > 0 && (
                      <span className="text-amber-300 font-mono ml-1 text-[8px]">{zone.distanceKm}km</span>
                    )}
                  </span>
                </button>
              );
            })}

            {/* GTA V-style live rotating GPS Player Indicator on the active zone */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
              style={{
                left: `${activePlayerZone.mapX}%`,
                top: `${Math.max(8, activePlayerZone.mapY - 5)}%`,
              }}
              title="Tu posición y orientación actual"
            >
              <svg
                viewBox="0 0 28 28"
                className="w-7 h-7 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                style={{ transform: `rotate(${Math.round((playerFacing * 180) / Math.PI + 90)}deg)` }}
              >
                <circle cx="14" cy="14" r="11" fill="rgba(250,204,21,0.2)" stroke="#fde047" strokeWidth="1" strokeDasharray="3 2" />
                <polygon points="14,3 22,22 14,17 6,22" fill="#fef08a" stroke="#09090b" strokeWidth="2" />
              </svg>
            </div>
          </div>

          {/* Right Panel: Selected Zone Details & Travel */}
          <div className="w-full md:w-64 lg:w-80 bg-neutral-950 border-t md:border-t-0 md:border-l border-neutral-800 flex flex-col overflow-y-auto shrink-0">
            <div className="relative h-20 lg:h-32 bg-neutral-900 shrink-0 overflow-hidden">
              <img
                src={selectedZone.bannerArt}
                alt={selectedZone.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/40 to-transparent" />
              <div className="absolute bottom-1.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm lg:text-base font-black text-white truncate">
                    {selectedZone.icon} {selectedZone.name}
                  </div>
                  <div className="text-[10px] font-bold" style={{ color: selectedZone.color }}>
                    {selectedZone.riskTag} · {selectedZone.dangerLabel} · {selectedZone.distanceKm} km
                  </div>
                </div>
              </div>
            </div>

            <div className="p-2.5 lg:p-3 flex flex-col gap-1.5 lg:gap-2.5 flex-1">
              <p className="text-[10px] lg:text-[11px] text-neutral-300 leading-snug line-clamp-3 lg:line-clamp-none">{selectedZone.description}</p>

              <div className="bg-neutral-900 border border-neutral-800 rounded-xl px-2.5 py-1.5 lg:p-2.5 flex items-center justify-between text-[11px] lg:text-xs">
                <span className="text-neutral-400">Costo de viaje</span>
                <span className={`font-mono font-black ${energyInfo.energy >= selectedZone.energyCost ? 'text-amber-300' : 'text-red-400'}`}>
                  ⚡ {selectedZone.energyCost} Energía
                </span>
              </div>

              <div>
                <div className="text-[10px] uppercase font-bold text-neutral-500 mb-1">Qué encontrarás al explorar</div>
                <div className="flex flex-wrap gap-1">
                  {selectedZone.lootPreview.map((item) => (
                    <span
                      key={item}
                      className="px-2 py-0.5 rounded-lg bg-neutral-900 border border-neutral-700 text-[10px] text-neutral-200 font-semibold"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-xl px-2.5 py-2 text-[11px] font-bold border ${
                    feedback.ok
                      ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                      : 'bg-red-950 border-red-600 text-red-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {!travelCheck.ok && !feedback && (
                <div className="rounded-xl px-2.5 py-1.5 text-[10px] font-semibold bg-amber-950/60 border border-amber-700/70 text-amber-200">
                  {travelCheck.reason}
                </div>
              )}

              <button
                onClick={handleTravel}
                disabled={!travelCheck.ok}
                className="mt-auto w-full py-2.5 rounded-xl font-black text-xs uppercase bg-amber-500 hover:bg-amber-400 disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 cursor-pointer shadow-lg"
              >
                {selectedZone.id === 'zar_du_base'
                  ? 'Entrar a Base 30×30'
                  : selectedZone.kind === 'raider_base' || selectedZone.kind === 'mansion'
                    ? `Infiltrar / Saquear Base (⚡${selectedZone.energyCost})`
                    : selectedZone.kind === 'merchant'
                      ? `Visitar Mercader (⚡${selectedZone.energyCost})`
                      : selectedZone.kind === 'portal'
                        ? `Cruzar Portal (⚡${selectedZone.energyCost})`
                        : `Viajar a Zona Jugable (⚡${selectedZone.energyCost})`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

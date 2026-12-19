import React, { useEffect, useState } from 'react';
import { PlayerStats, RegionalZoneId } from '../game/types';
import {
  ENERGY_REGEN_PER_MIN,
  MAX_ENERGY,
  REGIONAL_ZONES,
  RegionalZone,
  canTravelToZone,
  computeEnergyRegen,
} from '../game/regionalMap';

interface RegionalMapModalProps {
  isOpen: boolean;
  stats: PlayerStats;
  onClose: () => void;
  onTravelToZone: (zone: RegionalZone) => { ok: boolean; message: string };
  onOpenContinentMap: () => void;
  onReturnToMenu: () => void;
}

export const RegionalMapModal: React.FC<RegionalMapModalProps> = ({
  isOpen,
  stats,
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

  const handleTravel = () => {
    const res = onTravelToZone(selectedZone);
    setFeedback({ text: res.message, ok: res.ok });
    if (res.ok) {
      setTimeout(() => onClose(), 180);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/88 select-none">
      <div className="w-full max-w-5xl max-h-[96vh] bg-neutral-950 border-2 border-amber-600/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100">
        {/* Top Bar: Title + Energy Bar + Continent / Menu / Close */}
        <div className="px-2.5 sm:px-4 py-1.5 sm:py-2 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
            <span className="text-lg sm:text-xl">🗺️</span>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-base font-black text-amber-300 uppercase leading-tight truncate">
                Mapa Regional · 30 km
              </h2>
              <p className="hidden lg:block text-[10px] text-neutral-400">
                Base, Bosques, Acantilados, Mansión Vieja, Bases para Saquear, Mercader y Portales
              </p>
            </div>
          </div>

          {/* Energy Meter */}
          <div className="flex items-center gap-1.5 sm:gap-2 bg-neutral-950 border border-amber-500/60 rounded-xl px-2 py-1 shrink-0">
            <span className="text-xs sm:text-sm">⚡</span>
            <div className="w-20 sm:w-28">
              <div className="flex justify-between text-[9px] sm:text-[10px] font-mono font-bold">
                <span className="text-amber-300 tabular-nums">
                  {energyInfo.energy}/{energyInfo.maxEnergy}
                </span>
                <span className="text-emerald-300">+{ENERGY_REGEN_PER_MIN}/m</span>
              </div>
              <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 rounded-full"
                  style={{ width: `${energyPct}%` }}
                />
              </div>
            </div>
            {energyInfo.secondsToNextPoint > 0 && (
              <span className="text-[9px] font-mono text-neutral-400 tabular-nums hidden lg:inline">
                +1 en {energyInfo.secondsToNextPoint}s
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              onClick={onOpenContinentMap}
              className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-sky-900 hover:bg-sky-800 border border-sky-500/70 text-sky-100 text-[10px] font-bold cursor-pointer whitespace-nowrap"
            >
              50km
            </button>
            <button
              onClick={onReturnToMenu}
              className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-red-950 hover:bg-red-900 border border-red-600/80 text-red-100 text-[10px] font-bold cursor-pointer whitespace-nowrap"
            >
              Menú Principal
            </button>
            <button
              onClick={onClose}
              aria-label="Cerrar Mapa"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-sm cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Main Split Layout: Interactive Map Canvas + Zone Detail Card */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Interactive Map Board */}
          <div className="relative flex-1 min-h-[210px] sm:min-h-[280px] bg-stone-900 overflow-hidden">
            {!imgFailed ? (
              <img
                src="/art/regional_map_bg.jpg"
                alt="Mapa Regional de Zar Du"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover opacity-90"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-stone-900 to-amber-950" />
            )}

            {/* Concentric 10km / 20km / 30km range rings */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <circle cx="50" cy="50" r="16" fill="none" stroke="rgba(251,191,36,0.28)" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
              <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(251,191,36,0.22)" strokeWidth="0.35" strokeDasharray="2 2" />
              <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(251,191,36,0.18)" strokeWidth="0.35" strokeDasharray="2.5 2.5" />
              {/* Travel line from Base (50,50) to selected node */}
              {selectedZone.id !== 'zar_du_base' && (
                <line
                  x1="50"
                  y1="50"
                  x2={selectedZone.mapX}
                  y2={selectedZone.mapY}
                  stroke="#fbbf24"
                  strokeWidth="0.6"
                  strokeDasharray="1.8 1.2"
                />
              )}
            </svg>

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
                    className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center text-sm sm:text-base shadow-xl ${
                      isBase ? 'bg-emerald-950' : locked ? 'bg-neutral-900 opacity-70' : onCooldown ? 'bg-stone-800' : 'bg-neutral-950'
                    }`}
                    style={{ borderColor: isSelected ? '#fde047' : zone.color }}
                  >
                    {locked ? '🔒' : zone.icon}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded bg-neutral-950/92 border border-neutral-700 text-[9px] font-bold text-white whitespace-nowrap shadow ${
                      isSelected || isBase ? 'block' : 'hidden lg:block'
                    }`}
                  >
                    {zone.name}
                    {zone.distanceKm > 0 && (
                      <span className="text-amber-300 font-mono ml-1">{zone.distanceKm}km</span>
                    )}
                  </span>
                </button>
              );
            })}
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

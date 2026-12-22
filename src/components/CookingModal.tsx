import React, { useState } from 'react';
import { PlayerStats } from '../game/types';
import {
  COOKING_RECIPES,
  CookingRecipe,
  FoodDishId,
  canCookRecipe,
  getTempState,
} from '../game/survivalNeeds';

interface CookingModalProps {
  isOpen: boolean;
  stats: PlayerStats;
  mode?: 'campfire' | 'bed';
  dayTime: number;
  onClose: () => void;
  onCookRecipe: (recipe: CookingRecipe) => void;
  onConsumeDish: (dishId: FoodDishId) => void;
  onRestInBed: () => void;
}

const DISH_COUNT_KEY: Record<FoodDishId, keyof PlayerStats> = {
  roasted_fish: 'roastedFish',
  roasted_meat: 'roastedMeat',
  imperial_stew: 'imperialStew',
  water_canteen: 'waterCanteen',
  berry_tea: 'berryTea',
};

export const CookingModal: React.FC<CookingModalProps> = ({
  isOpen,
  stats,
  mode = 'campfire',
  dayTime,
  onClose,
  onCookRecipe,
  onConsumeDish,
  onRestInBed,
}) => {
  const [selectedId, setSelectedId] = useState<FoodDishId>('imperial_stew');
  if (!isOpen) return null;

  const hunger = Math.round(stats.hunger ?? 100);
  const thirst = Math.round(stats.thirst ?? 100);
  const temp = Math.round(stats.temperature ?? 22);
  const tempState = getTempState(temp);
  const isNight = dayTime < 0.2 || dayTime > 0.78;
  const selected = COOKING_RECIPES.find((r) => r.id === selectedId) || COOKING_RECIPES[0];
  const selectedOwned = Number(stats[DISH_COUNT_KEY[selected.id]] || 0);
  const canCookSelected = canCookRecipe(stats, selected);

  const tempLabel =
    tempState === 'freezing'
      ? 'Hipotermia'
      : tempState === 'cold'
        ? 'Frío'
        : tempState === 'overheating'
          ? 'Sofocado'
          : tempState === 'hot'
            ? 'Calor'
            : 'Templado';

  const tempColor =
    tempState === 'freezing'
      ? 'text-cyan-300'
      : tempState === 'cold'
        ? 'text-sky-300'
        : tempState === 'overheating'
          ? 'text-red-400'
          : tempState === 'hot'
            ? 'text-orange-300'
            : 'text-emerald-300';

  return (
    <div
      data-testid="cooking-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-3 bg-black/82 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[95dvh] rounded-xl border-2 border-[#a87e41] bg-[#16110d] text-[#f5e7c8] shadow-[0_24px_70px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col">
        {/* AI Art Header Banner */}
        <div className="relative h-20 sm:h-24 shrink-0 overflow-hidden border-b border-[#6e5130]">
          <img
            src="/assets/ai/cooking_banner.jpg"
            alt="Hoguera y Cocina Imperial"
            className="w-full h-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#120c08]/95 via-[#120c08]/55 to-[#120c08]/90" />
          <div className="absolute inset-0 px-3 sm:px-4 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.2em] text-amber-300/90 font-bold">
                {mode === 'bed' ? 'Refugio · Descanso Imperial' : 'Estación de Supervivencia'}
              </div>
              <h2 className="font-serif text-base sm:text-xl font-black text-amber-100 leading-tight truncate">
                {mode === 'bed' ? '🛏️ Cama y Hoguera de Zan Dur' : '🔥 Hoguera y Cocina Imperial'}
              </h2>
              <div className="flex items-center gap-2 mt-1 text-[10px] font-mono">
                <span className="px-1.5 py-0.5 rounded bg-black/70 border border-amber-700/60 text-amber-200">
                  🍖 {hunger}%
                </span>
                <span className="px-1.5 py-0.5 rounded bg-black/70 border border-sky-700/60 text-sky-200">
                  💧 {thirst}%
                </span>
                <span className={`px-1.5 py-0.5 rounded bg-black/70 border border-stone-700 ${tempColor}`}>
                  🌡️ {temp}°C ({tempLabel})
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onRestInBed}
                className="px-2.5 py-1.5 rounded-lg bg-gradient-to-b from-indigo-700 to-indigo-900 hover:brightness-110 border border-indigo-400/70 text-[10px] sm:text-xs font-bold text-indigo-50 cursor-pointer whitespace-nowrap"
                title="Recupera HP, MP, Energía y calma el frío nocturno"
              >
                {isNight ? '🌅 Dormir al alba' : '🛏️ Descansar'}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar Cocina"
                className="w-8 h-8 rounded-lg bg-[#2a1d14] hover:bg-[#3d291c] border border-[#b08647] text-amber-100 font-black text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        {/* Body: 2 compact horizontal columns on mobile landscape */}
        <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 grid grid-cols-12 gap-2.5">
          {/* Left: Recipe Cards */}
          <div className="col-span-7 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-amber-200/80 px-0.5">
              <span>RECETAS DE HOGUERA</span>
              <span>
                🐟{stats.fish || 0} · 🥩{stats.rawMeat || 0} · 🫐{stats.wildBerries || 0} · 🪵{stats.wood || 0}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {COOKING_RECIPES.map((rec) => {
                const owned = Number(stats[DISH_COUNT_KEY[rec.id]] || 0);
                const active = rec.id === selected.id;
                const craftable = canCookRecipe(stats, rec);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedId(rec.id)}
                    className={`flex items-center gap-2 p-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#2a1f16] border-[#d4a14f] shadow-[0_0_12px_rgba(212,161,79,0.25)]'
                        : 'bg-[#1c1510] border-[#493624] hover:border-[#8a6739]'
                    }`}
                  >
                    <img
                      src={rec.artUrl}
                      alt={rec.name}
                      className="w-11 h-11 rounded-md object-cover border border-[#6e5130] shrink-0"
                    />
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="text-[10.5px] font-bold text-amber-100 truncate">
                        {rec.name}
                      </div>
                      <div className="text-[9px] font-mono text-stone-300 mt-0.5 flex items-center gap-1.5">
                        {rec.hungerGain > 0 && <span className="text-amber-300">+{rec.hungerGain}🍖</span>}
                        {rec.thirstGain > 0 && <span className="text-sky-300">+{rec.thirstGain}💧</span>}
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-[8.5px] font-mono text-emerald-300">En bolsa: ×{owned}</span>
                        {craftable && (
                          <span className="text-[8px] font-bold text-amber-300">LISTO</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Dish Detail + Actions */}
          <div className="col-span-5 rounded-lg border border-[#5f462b] bg-[#1d1610] p-2.5 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center gap-2.5">
                <img
                  src={selected.artUrl}
                  alt={selected.name}
                  className="w-14 h-14 rounded-lg object-cover border-2 border-[#a87e41] shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-serif font-black text-amber-100 leading-tight">
                    {selected.name}
                  </div>
                  <div className="text-[9.5px] font-mono text-emerald-300 mt-0.5">
                    Raciones listas: ×{selectedOwned}
                  </div>
                </div>
              </div>

              <p className="mt-2 text-[10.5px] leading-snug text-stone-200">
                {selected.description}
              </p>

              <div className="mt-2 grid grid-cols-2 gap-1 text-[9.5px] font-mono">
                <div className="px-1.5 py-1 rounded bg-[#140f0b] border border-[#3d2d1f] text-amber-300">
                  🍖 +{selected.hungerGain} Hambre
                </div>
                <div className="px-1.5 py-1 rounded bg-[#140f0b] border border-[#3d2d1f] text-sky-300">
                  💧 +{selected.thirstGain} Sed
                </div>
                <div className="px-1.5 py-1 rounded bg-[#140f0b] border border-[#3d2d1f] text-rose-300">
                  ❤️ +{selected.healHp} HP
                </div>
                <div className="px-1.5 py-1 rounded bg-[#140f0b] border border-[#3d2d1f] text-cyan-200">
                  🌡️ {selected.tempDelta >= 0 ? `+${selected.tempDelta}` : selected.tempDelta}°C
                </div>
              </div>

              <div className="mt-2 text-[9px] font-mono text-stone-300 bg-[#140f0b] border border-[#3d2d1f] rounded px-2 py-1">
                Coste:{' '}
                {[
                  selected.cost.fish ? `🐟×${selected.cost.fish}` : '',
                  selected.cost.rawMeat ? `🥩×${selected.cost.rawMeat}` : '',
                  selected.cost.wildBerries ? `🫐×${selected.cost.wildBerries}` : '',
                  selected.cost.wood ? `🪵×${selected.cost.wood}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                disabled={!canCookSelected}
                onClick={() => onCookRecipe(selected)}
                className={`py-2 rounded-lg text-[10.5px] font-black uppercase tracking-wide border transition-colors ${
                  canCookSelected
                    ? 'bg-gradient-to-b from-[#d97706] to-[#92400e] border-amber-300 text-stone-950 cursor-pointer hover:brightness-110'
                    : 'bg-[#251d17] border-[#423224] text-stone-500 cursor-not-allowed'
                }`}
              >
                🔥 Cocinar
              </button>
              <button
                type="button"
                disabled={selectedOwned <= 0}
                onClick={() => onConsumeDish(selected.id)}
                className={`py-2 rounded-lg text-[10.5px] font-black uppercase tracking-wide border transition-colors ${
                  selectedOwned > 0
                    ? 'bg-gradient-to-b from-emerald-600 to-emerald-800 border-emerald-300 text-white cursor-pointer hover:brightness-110'
                    : 'bg-[#251d17] border-[#423224] text-stone-500 cursor-not-allowed'
                }`}
              >
                🍽️ Comer
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

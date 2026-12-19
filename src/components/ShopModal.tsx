import React, { useState } from 'react';
import { PlayerStats } from '../game/types';
import { PROMO_CODES, DAILY_REWARDS } from '../game/rules';

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  redeemedCodes: string[];
  lastDailyClaimTime: number;
  dailyStreak: number;
  onRedeemCode: (code: string) => { success: boolean; message: string };
  onClaimDaily: () => void;
  onBuyItem: (item: { id: string; name: string; cost: number; type: 'potion' | 'skin' | 'pet' | 'material'; value?: any }) => boolean;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  onClose,
  stats,
  redeemedCodes,
  lastDailyClaimTime,
  dailyStreak,
  onRedeemCode,
  onClaimDaily,
  onBuyItem
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ msg: string; isError: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<'supplies' | 'skins' | 'pets' | 'codes'>('supplies');

  if (!isOpen) return null;

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const canClaimDaily = now - lastDailyClaimTime >= dayMs;

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = onRedeemCode(promoInput.trim());
    setPromoFeedback({ msg: res.message, isError: !res.success });
    if (res.success) {
      setPromoInput('');
    }
  };

  const SKINS_SHOP = [
    { id: 'viking', name: 'Berserker Vikingo', cost: 200, desc: 'Armadura nórdica de cuero y pieles.', icon: '🛡️' },
    { id: 'elf', name: 'Guardabosques Élfico', cost: 350, desc: 'Túnica verde esmeralda y capa silenciosa.', icon: '🏹' },
    { id: 'dwarf_miner', name: 'Minero Real Enano', cost: 450, desc: 'Casco con linterna y coraza de cobre.', icon: '⛏️' },
    { id: 'shadow_ninja', name: 'Caballero de Obsidiana', cost: 600, desc: 'Telas oscuras forjadas en piedra volcánica.', icon: '🥷' },
    { id: 'necromancer', name: 'Nigromante del Vacío', cost: 800, desc: 'Ropaje sombrío que desafía a la muerte.', icon: '🧙' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 select-none">
      <div className="relative w-full max-w-xl bg-neutral-950 border-2 border-yellow-600/80 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-neutral-100 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-neutral-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏪</span>
            <div>
              <h2 className="text-lg font-black uppercase text-yellow-400">
                Puesto de Duncan
              </h2>
              <p className="text-[11px] text-neutral-400">
                Suministros, skins exclusivas, mascotas recolectoras y códigos de regalo.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Gold & Daily Claim Banner */}
        <div className="flex items-center justify-between bg-neutral-900/90 border border-neutral-800 rounded-2xl p-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🪙</span>
            <div>
              <span className="text-[10px] text-neutral-400 block uppercase font-mono">Tus Fondos</span>
              <strong className="text-base text-yellow-300 font-mono tabular-nums">{stats.gold} Oro</strong>
            </div>
          </div>

          <button
            disabled={!canClaimDaily}
            onClick={onClaimDaily}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
              canClaimDaily
                ? 'bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-neutral-950 shadow-lg animate-pulse'
                : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
            }`}
          >
            {canClaimDaily ? `🎁 Recompensa Día ${dailyStreak}` : 'Recompensa Reclamada'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-b border-neutral-800 pb-2">
          <button
            onClick={() => setActiveTab('supplies')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'supplies' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🧪 Suministros
          </button>
          <button
            onClick={() => setActiveTab('skins')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'skins' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            👕 5 Skins
          </button>
          <button
            onClick={() => setActiveTab('pets')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'pets' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🐾 Mascotas
          </button>
          <button
            onClick={() => setActiveTab('codes')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'codes' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🎟️ Códigos
          </button>
        </div>

        {/* Tab 1: Supplies */}
        {activeTab === 'supplies' && (
          <div className="overflow-y-auto space-y-2 pr-1 flex-1">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🧪❤️</span>
                <div>
                  <strong className="text-xs text-white">Lote de Pociones de Vida (x3)</strong>
                  <p className="text-[11px] text-neutral-400">Restaura 45 HP instantáneamente por uso.</p>
                </div>
              </div>
              <button
                disabled={stats.gold < 60}
                onClick={() => onBuyItem({ id: 'potion_hp_pack', name: 'Poción de Vida x3', cost: 60, type: 'potion', value: { type: 'hp', count: 3 } })}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
              >
                60 🪙
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🧪💙</span>
                <div>
                  <strong className="text-xs text-white">Lote de Pociones de Maná (x3)</strong>
                  <p className="text-[11px] text-neutral-400">Restaura 35 MP para conjurar magia.</p>
                </div>
              </div>
              <button
                disabled={stats.gold < 50}
                onClick={() => onBuyItem({ id: 'potion_mp_pack', name: 'Poción de Maná x3', cost: 50, type: 'potion', value: { type: 'mp', count: 3 } })}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
              >
                50 🪙
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🔩</span>
                <div>
                  <strong className="text-xs text-white">Lingotes de Hierro (x10)</strong>
                  <p className="text-[11px] text-neutral-400">Material de forja de espadas y picos.</p>
                </div>
              </div>
              <button
                disabled={stats.gold < 90}
                onClick={() => onBuyItem({ id: 'iron_pack', name: 'Hierro x10', cost: 90, type: 'material', value: { iron: 10 } })}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
              >
                90 🪙
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: 5 Unlockable Skins */}
        {activeTab === 'skins' && (
          <div className="overflow-y-auto space-y-2 pr-1 flex-1">
            {SKINS_SHOP.map(skin => {
              const isUnlocked = stats.unlockedSkins?.includes(skin.id);
              const isActive = stats.appearance.skinId === skin.id;

              return (
                <div key={skin.id} className="flex items-center justify-between p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{skin.icon}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-xs text-white">{skin.name}</strong>
                        {isActive && <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950 px-1.5 py-0.5 rounded">Equipada</span>}
                      </div>
                      <p className="text-[11px] text-neutral-400">{skin.desc}</p>
                    </div>
                  </div>

                  {isUnlocked ? (
                    <button
                      disabled={isActive}
                      onClick={() => onBuyItem({ id: skin.id, name: skin.name, cost: 0, type: 'skin', value: skin.id })}
                      className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                    >
                      {isActive ? 'Activa' : 'Equipar'}
                    </button>
                  ) : (
                    <button
                      disabled={stats.gold < skin.cost}
                      onClick={() => onBuyItem({ id: skin.id, name: skin.name, cost: skin.cost, type: 'skin', value: skin.id })}
                      className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
                    >
                      {skin.cost} 🪙
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Pets (Auto-collection Vacuum) */}
        {activeTab === 'pets' && (
          <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🐺</span>
                <div>
                  <strong className="text-xs text-white">Lobo Guardián</strong>
                  <p className="text-[11px] text-neutral-400">Compañero leal que corre contigo y recoge automáticamente el oro y madera cercanos.</p>
                </div>
              </div>
              <button
                onClick={() => onBuyItem({ id: 'pet_wolf', name: 'Lobo Guardián', cost: stats.activePet === 'wolf' ? 0 : 300, type: 'pet', value: 'wolf' })}
                disabled={stats.activePet === 'wolf' || stats.gold < 300}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
              >
                {stats.activePet === 'wolf' ? 'Activo' : '300 🪙'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🧚</span>
                <div>
                  <strong className="text-xs text-white">Hada Mágica de Luz</strong>
                  <p className="text-[11px] text-neutral-400">Flota sobre tu hombro, atrae gemas y recursos a gran distancia e ilumina tu camino.</p>
                </div>
              </div>
              <button
                onClick={() => onBuyItem({ id: 'pet_fairy', name: 'Hada Mágica', cost: stats.activePet === 'fairy' ? 0 : 450, type: 'pet', value: 'fairy' })}
                disabled={stats.activePet === 'fairy' || stats.gold < 450}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer"
              >
                {stats.activePet === 'fairy' ? 'Activa' : '450 🪙'}
              </button>
            </div>
          </div>
        )}

        {/* Tab 4: Promo Codes */}
        {activeTab === 'codes' && (
          <div className="flex flex-col gap-3 flex-1">
            <form onSubmit={handleRedeem} className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Ingresa código (ej: MADERA100, DIAMANTE)"
                className="flex-1 bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs font-mono uppercase text-yellow-300 placeholder-neutral-500 outline-none focus:border-yellow-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-neutral-950 font-black text-xs uppercase cursor-pointer"
              >
                Canjear
              </button>
            </form>

            {promoFeedback && (
              <div className={`p-2.5 rounded-xl text-xs font-bold ${promoFeedback.isError ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'}`}>
                {promoFeedback.msg}
              </div>
            )}

            <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-3 text-[11px] text-neutral-400 space-y-1">
              <span className="font-bold text-neutral-300 block mb-1">Códigos Especiales Disponibles:</span>
              <p>• <code className="text-yellow-400 font-bold">MADERA100</code>: 100 de Madera + 150 de Oro</p>
              <p>• <code className="text-yellow-400 font-bold">DIAMANTE</code>: Rubíes, Zafiros, Esmeraldas + 200 de Oro</p>
              <p>• <code className="text-yellow-400 font-bold">INMORTAL</code>: 5 Pociones de Vida + 5 de Maná</p>
              <p>• <code className="text-yellow-400 font-bold">TERRARIA</code>: 500 Oro + Botas de Hermes (+35% vel)</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

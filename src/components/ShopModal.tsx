import React, { useState } from 'react';
import { PlayerStats } from '../game/types';
import { HERO_SKINS } from '../game/skins';
import { sound } from '../game/sound';
import { ItemArtIcon } from './ItemArtIcon';

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  redeemedCodes: string[];
  lastDailyClaimTime: number;
  dailyStreak: number;
  onRedeemCode: (code: string) => { success: boolean; message: string };
  onClaimDaily: () => void;
  onBuyItem: (item: {
    id: string;
    name: string;
    cost: number;
    type: 'potion' | 'skin' | 'pet' | 'material';
    value?: any;
  }) => boolean;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  onClose,
  stats,
  lastDailyClaimTime,
  dailyStreak,
  onRedeemCode,
  onClaimDaily,
  onBuyItem,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ msg: string; isError: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<'supplies' | 'skins' | 'pets' | 'codes'>('supplies');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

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
      sound.playSparkle();
      setPromoInput('');
    }
  };

  const switchTab = (next: 'supplies' | 'skins' | 'pets' | 'codes') => {
    sound.playUiClick();
    setActiveTab(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none">
      <div className="relative w-full max-w-2xl bg-neutral-950 border-2 border-yellow-600/80 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-2xl flex flex-col gap-2.5 sm:gap-3 text-neutral-100 max-h-[95dvh] overflow-hidden">
        {/* Header with Chiaroscuro AI Key Art Scrim */}
        <div className="relative overflow-hidden rounded-xl border border-yellow-700/40 px-3 py-2 flex justify-between items-center shrink-0 bg-neutral-900">
          <img
            src="/art/title_key_art.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none select-none"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'linear-gradient(90deg, rgba(12,10,8,0.92) 0%, rgba(18,14,10,0.72) 65%, rgba(12,10,8,0.92) 100%)' }}
          />
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/ai/chest_imperial.jpg"
              alt="Puesto de Duncan"
              className="w-9 h-9 rounded-lg object-cover border border-yellow-500/70 shrink-0 shadow"
            />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black uppercase text-yellow-400 truncate">
                Puesto de Duncan
              </h2>
              <p className="hidden sm:block text-[11px] text-neutral-300">
                Suministros, las 10 skins ilustradas IA, mascotas y códigos de regalo.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar Tienda"
            className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-neutral-950/90 border border-neutral-600 flex items-center justify-center text-neutral-300 hover:text-white cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Gold & Daily Claim Banner */}
        <div className="flex items-center justify-between bg-neutral-900/90 border border-neutral-800 rounded-2xl px-3 py-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-lg">🪙</span>
            <div>
              <span className="text-[9px] text-neutral-400 block uppercase font-mono">Tus Fondos</span>
              <strong className="text-sm sm:text-base text-yellow-300 font-mono tabular-nums">
                {stats.gold} Oro
              </strong>
            </div>
          </div>

          <button
            disabled={!canClaimDaily}
            onClick={() => {
              onClaimDaily();
              sound.playSparkle();
            }}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase cursor-pointer ${
              canClaimDaily
                ? 'bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-neutral-950 shadow-lg'
                : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
            }`}
          >
            {canClaimDaily ? `🎁 Recompensa Día ${dailyStreak}` : 'Reclamada'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-neutral-800 pb-1.5 shrink-0 whitespace-nowrap">
          <button
            onClick={() => switchTab('supplies')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer ${
              activeTab === 'supplies' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🧪 Suministros
          </button>
          <button
            onClick={() => switchTab('skins')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer ${
              activeTab === 'skins' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            👕 10 Skins
          </button>
          <button
            onClick={() => switchTab('pets')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer ${
              activeTab === 'pets' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🐾 Mascotas
          </button>
          <button
            onClick={() => switchTab('codes')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer ${
              activeTab === 'codes' ? 'bg-yellow-600 text-white' : 'bg-neutral-900 text-neutral-400 hover:text-white'
            }`}
          >
            🎟️ Códigos
          </button>
        </div>

        {/* Tab 1: Supplies */}
        {activeTab === 'supplies' && (
          <div className="overflow-y-auto space-y-2 pr-1 flex-1">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800 gap-2">
              <div className="flex items-center gap-3">
                <ItemArtIcon kind="potion" rarity="comun" liquidColor="#dc2626" glowColor="#f87171" size={40} />
                <div>
                  <strong className="text-xs text-white">Pociones de Vida (x3)</strong>
                  <p className="text-[11px] text-neutral-400">Restaura 45 HP al instante.</p>
                </div>
              </div>
              <button
                disabled={stats.gold < 60}
                onClick={() => onBuyItem({ id: 'potion_hp_pack', name: 'Poción de Vida x3', cost: 60, type: 'potion', value: { type: 'hp', count: 3 } })}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer shrink-0"
              >
                60 🪙
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800 gap-2">
              <div className="flex items-center gap-3">
                <ItemArtIcon kind="potion" rarity="raro" liquidColor="#2563eb" glowColor="#60a5fa" size={40} />
                <div>
                  <strong className="text-xs text-white">Pociones de Maná (x3)</strong>
                  <p className="text-[11px] text-neutral-400">Restaura 35 MP para hechizos.</p>
                </div>
              </div>
              <button
                disabled={stats.gold < 50}
                onClick={() => onBuyItem({ id: 'potion_mp_pack', name: 'Poción de Maná x3', cost: 50, type: 'potion', value: { type: 'mp', count: 3 } })}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer shrink-0"
              >
                50 🪙
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800 gap-2">
              <div className="flex items-center gap-3">
                <ItemArtIcon kind="mat_iron_ingot" rarity="raro" size={40} />
                <div>
                  <strong className="text-xs text-white">Lingotes de Hierro (x10)</strong>
                  <p className="text-[11px] text-neutral-400">Material de forja para armas y picos.</p>
                </div>
              </div>
              <button
                disabled={stats.gold < 90}
                onClick={() => onBuyItem({ id: 'iron_pack', name: 'Hierro x10', cost: 90, type: 'material', value: { iron: 10 } })}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer shrink-0"
              >
                90 🪙
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: All 10 AI Hero Skins */}
        {activeTab === 'skins' && (
          <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1 flex-1">
            {HERO_SKINS.map((skin) => {
              const isUnlocked = Boolean(skin.starter || stats.unlockedSkins?.includes(skin.id));
              const isActive =
                stats.appearance.skinId === skin.id ||
                (stats.appearance.skinId === 'viking' && skin.id === 'dragon_knight');
              const failed = brokenImages[skin.id];

              return (
                <div
                  key={skin.id}
                  className="flex items-center justify-between gap-2.5 p-2 rounded-2xl bg-neutral-900/85 border"
                  style={{ borderColor: isActive ? skin.accentColor : '#27272a' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-neutral-700 shrink-0 bg-neutral-950">
                      {!failed ? (
                        <img
                          src={skin.portraitUrl}
                          alt={skin.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((p) => ({ ...p, [skin.id]: true }))
                          }
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-xl"
                          style={{
                            background: `linear-gradient(135deg, ${skin.shirtColor} 0%, #09090b 100%)`,
                          }}
                        >
                          {skin.icon}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <strong className="text-xs text-white block truncate">{skin.name}</strong>
                      <span
                        className="text-[9px] font-bold block"
                        style={{ color: skin.accentColor }}
                      >
                        {skin.role}
                      </span>
                      <p className="text-[10px] text-neutral-400 line-clamp-1">{skin.desc}</p>
                    </div>
                  </div>

                  {isUnlocked ? (
                    <button
                      disabled={isActive}
                      onClick={() => {
                        onBuyItem({ id: skin.id, name: skin.name, cost: 0, type: 'skin', value: skin.id });
                        sound.playEquip();
                      }}
                      className="px-2.5 py-1.5 rounded-xl font-bold text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer shrink-0"
                    >
                      {isActive ? 'Activa' : 'Equipar'}
                    </button>
                  ) : (
                    <button
                      disabled={stats.gold < skin.cost}
                      onClick={() => {
                        const ok = onBuyItem({
                          id: skin.id,
                          name: skin.name,
                          cost: skin.cost,
                          type: 'skin',
                          value: skin.id,
                        });
                        if (ok) sound.playEquip();
                      }}
                      className="px-2.5 py-1.5 rounded-xl font-black text-[10px] bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer shrink-0"
                    >
                      {skin.cost} 🪙
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Pets */}
        {activeTab === 'pets' && (
          <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800 gap-2">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/ai/companion_wolf.jpg"
                  alt="Lobo Guardián"
                  className="w-12 h-12 rounded-xl object-cover border border-amber-500/70 shrink-0"
                />
                <div>
                  <strong className="text-xs text-white">Lobo Guardián</strong>
                  <p className="text-[11px] text-neutral-400">Recoge automáticamente oro y madera cercanos.</p>
                </div>
              </div>
              <button
                onClick={() => onBuyItem({ id: 'pet_wolf', name: 'Lobo Guardián', cost: stats.activePet === 'wolf' ? 0 : 300, type: 'pet', value: 'wolf' })}
                disabled={stats.activePet === 'wolf' || stats.gold < 300}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer shrink-0"
              >
                {stats.activePet === 'wolf' ? 'Activo' : '300 🪙'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800 gap-2">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/ai/companion_fairy.jpg"
                  alt="Hada Mágica"
                  className="w-12 h-12 rounded-xl object-cover border border-cyan-400/70 shrink-0"
                />
                <div>
                  <strong className="text-xs text-white">Hada Mágica de Luz</strong>
                  <p className="text-[11px] text-neutral-400">Atrae gemas a gran distancia e ilumina tu camino.</p>
                </div>
              </div>
              <button
                onClick={() => onBuyItem({ id: 'pet_fairy', name: 'Hada Mágica', cost: stats.activePet === 'fairy' ? 0 : 450, type: 'pet', value: 'fairy' })}
                disabled={stats.activePet === 'fairy' || stats.gold < 450}
                className="px-3.5 py-1.5 rounded-xl font-bold text-xs bg-yellow-500 hover:bg-yellow-400 text-neutral-950 disabled:bg-neutral-800 disabled:text-neutral-500 cursor-pointer shrink-0"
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
              <div
                className={`p-2.5 rounded-xl text-xs font-bold ${
                  promoFeedback.isError
                    ? 'bg-red-950 text-red-400 border border-red-800'
                    : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                }`}
              >
                {promoFeedback.msg}
              </div>
            )}

            <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-3 text-[11px] text-neutral-400 space-y-1">
              <span className="font-bold text-neutral-300 block mb-1">Códigos Especiales:</span>
              <p>• <code className="text-yellow-400 font-bold">MADERA100</code>: 100 Madera + 150 Oro</p>
              <p>• <code className="text-yellow-400 font-bold">DIAMANTE</code>: Gemas + 200 Oro</p>
              <p>• <code className="text-yellow-400 font-bold">INMORTAL</code>: 5 Pociones HP + 5 MP</p>
              <p>• <code className="text-yellow-400 font-bold">TERRARIA</code>: 500 Oro + Botas de Hermes</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

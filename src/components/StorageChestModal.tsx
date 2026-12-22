import React, { useMemo, useState } from 'react';
import { BaseStructure, InventorySlot, PlayerStats } from '../game/types';
import { BASE_STRUCTURE_DEFS } from '../game/survivalBase';
import { RARITY_META } from '../game/progression';
import { getBackpackCapacity } from '../game/smelting';
import {
  DYE_OPTIONS,
  DyeOption,
  countOccupiedSlots,
  getChestCapacityForKind,
  getStatResourceAmount,
  resolveChestSlots,
} from '../game/resourceInventory';
import { InventorySlotArtIcon, ItemArtIcon, resolveInventorySlotVisual } from './ItemArtIcon';
import { sound } from '../game/sound';
import { ItemInspectTooltip, buildInspectFromSlot, useHoldToInspect } from './ItemInspectTooltip';

interface StorageChestModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  inventory: (InventorySlot | null)[];
  chestStructure: BaseStructure | null;
  lootMode?: boolean;
  lootTitle?: string;
  externalSlots?: (InventorySlot | null)[];
  onDepositItem: (chestId: string, invIndex: number) => void;
  onWithdrawItem: (chestId: string, chestIndex: number) => void;
  onTakeAll: (chestId: string) => void;
  onDepositAll: (chestId: string) => void;
  onSortChest: (chestId: string) => void;
  onUseInventoryItem: (invIndex: number) => void;
  onSplitInventoryItem: (invIndex: number) => void;
  onDropInventoryItem: (invIndex: number) => void;
  onApplyChestDye: (chestId: string, option: DyeOption) => void;
}

export const StorageChestModal: React.FC<StorageChestModalProps> = ({
  isOpen,
  onClose,
  stats,
  inventory,
  chestStructure,
  lootMode = false,
  lootTitle,
  externalSlots,
  onDepositItem,
  onWithdrawItem,
  onTakeAll,
  onDepositAll,
  onSortChest,
  onUseInventoryItem,
  onSplitInventoryItem,
  onDropInventoryItem,
  onApplyChestDye,
}) => {
  const [selectedSide, setSelectedSide] = useState<'bag' | 'chest' | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showDyePicker, setShowDyePicker] = useState(false);
  const { inspectedItem, bindInspect, dismissInspect, consumeHeldClick } = useHoldToInspect();

  const chestId = chestStructure?.id || 'base_st_chest';
  const chestKind = chestStructure?.kind || 'storage_chest';
  const chestDef = BASE_STRUCTURE_DEFS[chestKind];
  const chestCapacity = lootMode ? Math.max(20, externalSlots?.length || 20) : getChestCapacityForKind(chestKind);
  const backpackCapacity = getBackpackCapacity(stats.backpackLevel ?? 0);

  const chestSlots = useMemo(
    () => (lootMode ? (externalSlots || []) : resolveChestSlots(stats, chestId, chestKind)),
    [lootMode, externalSlots, stats, chestId, chestKind]
  );

  const bagUsed = useMemo(() => countOccupiedSlots(inventory, backpackCapacity), [inventory, backpackCapacity]);
  const chestUsed = useMemo(() => countOccupiedSlots(chestSlots, chestCapacity), [chestSlots, chestCapacity]);

  if (!isOpen) return null;

  const pocketIndices = [0, 1, 2, 3, 4];
  const bagIndices = Array.from({ length: Math.max(0, backpackCapacity - 5) }, (_, i) => i + 5);
  const selectedBagSlot = selectedSide === 'bag' && selectedIndex !== null ? inventory[selectedIndex] ?? null : null;
  const selectedChestSlot =
    selectedSide === 'chest' && selectedIndex !== null ? chestSlots[selectedIndex] ?? null : null;
  const activeSelectedSlot = selectedBagSlot || selectedChestSlot;

  const chestArtKind =
    chestKind === 'large_chest' || chestKind === 'royal_chest' || chestKind === 'storage_shelf'
      ? chestKind
      : 'storage_chest';

  const currentDyeOption = DYE_OPTIONS.find((d) => d.hex === (chestStructure?.dyeColor || '')) || DYE_OPTIONS[0];

  const renderBagSlot = (idx: number, isPocket: boolean) => {
    const slot = inventory[idx] ?? null;
    const isSel = selectedSide === 'bag' && selectedIndex === idx;
    const vis = slot ? resolveInventorySlotVisual(slot) : null;
    const rm = vis ? RARITY_META[vis.rarity] : null;
    return (
      <button
        key={idx}
        type="button"
        onClick={() => {
          if (consumeHeldClick()) return;
          if (!slot) {
            setSelectedSide(null);
            setSelectedIndex(null);
            return;
          }
          if (isSel) {
            onDepositItem(chestId, idx);
            setSelectedSide(null);
            setSelectedIndex(null);
          } else {
            sound.playUiClick();
            setSelectedSide('bag');
            setSelectedIndex(idx);
          }
        }}
        {...bindInspect(() => (slot ? buildInspectFromSlot(slot, stats) : null))}
        style={{
          borderColor: isSel ? '#facc15' : rm ? rm.borderColor : '#3a2b1e',
          backgroundColor: slot ? (isSel ? '#2e2216' : '#1f1711') : isPocket ? '#17110d' : '#120d0a',
        }}
        className={`relative h-[34px] sm:h-[38px] lg:h-[44px] w-full rounded-md border-[1.5px] flex items-center justify-center transition-colors ${
          slot ? 'cursor-pointer hover:brightness-110' : 'text-stone-700'
        } ${isSel ? 'ring-2 ring-amber-400/70' : ''}`}
      >
        {slot ? (
          <>
            <InventorySlotArtIcon slot={slot} size={24} />
            {(slot.count > 1 || slot.type === 'material') && (
              <span className="absolute bottom-[1px] right-[1px] text-[7.5px] lg:text-[8.5px] font-mono font-black bg-[#0d0907]/90 border border-stone-700/70 px-[3px] rounded text-amber-200 leading-none">
                ×{slot.count}
              </span>
            )}
          </>
        ) : (
          <span className="text-[8px] font-mono text-stone-700">{idx + 1}</span>
        )}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1 sm:p-2 bg-black/84 select-none">
      <div className="w-full max-w-[920px] max-h-[97dvh] bg-[#14100d] border-2 border-[#8b6b3f] rounded-xl shadow-[0_20px_70px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col text-stone-100">
        {/* Ultra-Compact Imperial Dual-Panel Header */}
        <div className="bg-gradient-to-r from-[#241911] via-[#1b130e] to-[#241911] px-2.5 py-1.5 border-b border-[#7a5b34]/75 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded bg-[#2e2116] border border-amber-600/60 flex items-center justify-center shrink-0">
              <ItemArtIcon kind={chestArtKind} rarity={lootMode ? 'epico' : chestKind === 'royal_chest' ? 'legendario' : 'raro'} size={18} />
            </div>
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <h2 className="text-[11px] sm:text-xs font-serif font-black tracking-wider text-amber-200 uppercase truncate">
                {lootMode ? lootTitle || 'Cofre de Botín' : `Almacén · ${chestDef.name}`}
              </h2>
              <span className="text-[9px] font-mono text-amber-300">
                {chestUsed.used}/{chestCapacity}
              </span>
              {!lootMode && (
                <span className="text-[8.5px] font-mono text-stone-400 hidden sm:inline">
                  🎨 {currentDyeOption.name}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline text-[9.5px] font-mono text-stone-300">
              🪙{stats.gold} · 💎{stats.diamonds || 0} · 🔩{stats.iron}
            </span>
            <button
              onClick={onClose}
              aria-label="Cerrar Almacén"
              className="w-6 h-6 rounded bg-[#261c15] hover:bg-[#3a2a1e] border border-[#7a5b34]/70 text-amber-200 hover:text-white flex items-center justify-center font-bold text-xs cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Single-Screen Compact Horizontal Dual Panels */}
        <div className="flex-1 min-h-0 overflow-y-auto min-[520px]:overflow-hidden grid grid-cols-1 min-[520px]:grid-cols-12 gap-1.5 sm:gap-2 p-1.5 sm:p-2 bg-[#120e0b]">
          {/* LEFT PANEL: INVENTARIO DEL JUGADOR */}
          <div className="min-[520px]:col-span-6 bg-[#19130e] border border-[#523c28] rounded-lg p-1.5 sm:p-2 flex flex-col gap-1 min-h-0">
            <div className="flex items-center justify-between border-b border-[#453322] pb-1 shrink-0">
              <div className="flex items-center gap-1">
                <span className="text-xs">🎒</span>
                <h3 className="text-[10px] font-serif font-black uppercase tracking-wider text-amber-200">
                  Mochila
                </h3>
              </div>
              <span className="text-[9px] font-mono text-stone-400">
                {bagUsed.used}/{backpackCapacity}
              </span>
            </div>

            <div className="shrink-0">
              <div className="text-[8.5px] font-serif font-bold text-amber-300/90 mb-0.5 leading-none">Bolsillos</div>
              <div className="grid grid-cols-5 gap-1">
                {pocketIndices.map((idx) => renderBagSlot(idx, true))}
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              <div className="text-[8.5px] font-serif font-bold text-amber-300/90 mb-0.5 leading-none shrink-0">Contenido</div>
              <div className="grid grid-cols-5 gap-1 overflow-y-auto pr-0.5 min-h-0">
                {bagIndices.map((idx) => renderBagSlot(idx, false))}
              </div>
            </div>

            {/* Selected quick hint / direct transfer */}
            <div className="bg-[#120d0a] border border-[#453322] rounded px-2 py-1 flex items-center justify-between gap-1.5 min-h-[26px] shrink-0">
              {activeSelectedSlot ? (
                <>
                  <span className="text-[10px] text-amber-100 truncate">
                    <strong>{activeSelectedSlot.name}</strong> (×{activeSelectedSlot.count})
                  </span>
                  {selectedSide === 'bag' && selectedIndex !== null ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDepositItem(chestId, selectedIndex);
                        setSelectedSide(null);
                        setSelectedIndex(null);
                      }}
                      className="px-2 py-0.5 rounded bg-amber-700 hover:bg-amber-600 text-[9px] font-black text-white uppercase shrink-0 cursor-pointer"
                    >
                      Guardar →
                    </button>
                  ) : selectedSide === 'chest' && selectedIndex !== null ? (
                    <button
                      type="button"
                      onClick={() => {
                        onWithdrawItem(chestId, selectedIndex);
                        setSelectedSide(null);
                        setSelectedIndex(null);
                      }}
                      className="px-2 py-0.5 rounded bg-teal-700 hover:bg-teal-600 text-[9px] font-black text-white uppercase shrink-0 cursor-pointer"
                    >
                      ← Retirar
                    </button>
                  ) : null}
                </>
              ) : (
                <span className="text-[8.5px] text-stone-500 truncate">
                  Toca 2× mover · Mantén pulsado info
                </span>
              )}
            </div>

            {/* Bottom Left Actions: USAR | DIVIDIR | DESCARTAR */}
            <div className="grid grid-cols-12 gap-1.5">
              <button
                type="button"
                disabled={
                  !selectedBagSlot ||
                  (selectedBagSlot.type !== 'potion' && selectedBagSlot.itemId !== 'mat_fish')
                }
                onClick={() => {
                  if (selectedSide === 'bag' && selectedIndex !== null) {
                    onUseInventoryItem(selectedIndex);
                  }
                }}
                className="col-span-5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-800 disabled:text-stone-500 border border-emerald-500/60 disabled:border-stone-700 text-white text-[11px] font-black uppercase cursor-pointer"
              >
                USAR
              </button>
              <button
                type="button"
                disabled={!selectedBagSlot || selectedBagSlot.count < 2}
                onClick={() => {
                  if (selectedSide === 'bag' && selectedIndex !== null) {
                    sound.playUiClick();
                    onSplitInventoryItem(selectedIndex);
                  }
                }}
                className="col-span-4 py-1.5 rounded-lg bg-[#523d28] hover:bg-[#6b4f34] disabled:bg-stone-800 disabled:text-stone-500 border border-amber-700/60 disabled:border-stone-700 text-amber-100 text-[11px] font-black uppercase cursor-pointer"
              >
                DIVIDIR
              </button>
              <button
                type="button"
                disabled={!selectedBagSlot}
                onClick={() => {
                  if (selectedSide === 'bag' && selectedIndex !== null) {
                    onDropInventoryItem(selectedIndex);
                    setSelectedSide(null);
                    setSelectedIndex(null);
                  }
                }}
                aria-label="Descartar objeto"
                className="col-span-3 py-1.5 rounded-lg bg-red-900/75 hover:bg-red-800 disabled:bg-stone-800 disabled:text-stone-500 border border-red-700/70 disabled:border-stone-700 text-red-100 text-[11px] font-black uppercase cursor-pointer"
              >
                🗑️
              </button>
            </div>
          </div>

          {/* RIGHT PANEL: COFRE / ESTANTE + TINTE + COGER TODO / ORDENAR / DEJAR TODO */}
          <div className="min-[520px]:col-span-6 bg-[#19130e] border border-[#523c28] rounded-lg p-1.5 sm:p-2 flex flex-col gap-1 min-h-0">
            <div className="flex items-center justify-between border-b border-[#453322] pb-1 gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <ItemArtIcon kind={chestArtKind} rarity={lootMode ? 'epico' : chestKind === 'royal_chest' ? 'legendario' : 'raro'} size={16} />
                <h3 className="text-[10px] font-serif font-black uppercase tracking-wider text-amber-200 truncate">
                  {lootMode ? `${lootTitle || 'Cofre de Botín'} (${chestUsed.used}/${chestCapacity})` : `${chestDef.name} · Nv.${chestStructure?.tier || 1}`}
                </h3>
              </div>

              {!lootMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setShowDyePicker((prev) => !prev);
                  }}
                  title="Teñir o cambiar color del almacén"
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                    showDyePicker
                      ? 'bg-amber-700/80 border-amber-400 text-white'
                      : 'bg-[#281d14] hover:bg-[#38281c] border-[#7a5b34] text-amber-200'
                  }`}
                >
                  <span>🖌️</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/60 inline-block"
                    style={{ backgroundColor: currentDyeOption.swatch }}
                  />
                </button>
              )}
            </div>

            {/* Inline Dye Selector Drawer */}
            {showDyePicker && (
              <div className="bg-[#120d0a] border border-amber-700/60 rounded-lg p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-serif font-bold text-amber-300 uppercase">
                    Teñir {chestDef.name} (consume 1 tinte)
                  </span>
                  <span className="text-stone-400 font-mono">Destila tintes en Alquimia</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {DYE_OPTIONS.map((opt) => {
                    const owned = opt.dyeKey ? getStatResourceAmount(stats, opt.dyeKey) : 1;
                    const isCurrent = (chestStructure?.dyeColor || '') === opt.hex;
                    const canApply = !isCurrent && (opt.dyeKey === null || owned >= 1);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!canApply}
                        onClick={() => onApplyChestDye(chestId, opt)}
                        className={`px-1.5 py-1 rounded border text-[9px] font-bold flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                          isCurrent
                            ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                            : canApply
                              ? 'border-stone-700 bg-[#1e1610] hover:border-amber-500 text-stone-200'
                              : 'border-stone-800 bg-stone-950 text-stone-600 opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white/50"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span className="truncate max-w-full">{opt.name}</span>
                        <span className="font-mono text-[8px] text-amber-300/90">
                          {opt.dyeKey ? `×${owned}` : 'Gratis'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="text-[10px] font-serif font-bold text-amber-300/90">Contenido del Almacén</div>

            {/* Dynamic Chest Grid (20 / 30 / 40 / 50 slots) */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
              <div className="grid grid-cols-5 gap-1">
                {Array.from({ length: chestCapacity }, (_, idx) => {
                  const slot = chestSlots[idx] ?? null;
                  const isSel = selectedSide === 'chest' && selectedIndex === idx;
                  const vis = slot ? resolveInventorySlotVisual(slot) : null;
                  const rm = vis ? RARITY_META[vis.rarity] : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (consumeHeldClick()) return;
                        if (!slot) {
                          setSelectedSide(null);
                          setSelectedIndex(null);
                          return;
                        }
                        if (isSel) {
                          onWithdrawItem(chestId, idx);
                          setSelectedSide(null);
                          setSelectedIndex(null);
                        } else {
                          sound.playUiClick();
                          setSelectedSide('chest');
                          setSelectedIndex(idx);
                        }
                      }}
                      {...bindInspect(() => (slot ? buildInspectFromSlot(slot, stats) : null))}
                      style={{
                        borderColor: isSel ? '#facc15' : rm ? rm.borderColor : '#3a2b1e',
                        backgroundColor: slot ? (isSel ? '#2e2216' : '#1f1711') : '#120d0a',
                      }}
                      className={`relative h-[34px] sm:h-[38px] lg:h-[44px] w-full rounded-md border-[1.5px] flex items-center justify-center transition-colors ${
                        slot ? 'cursor-pointer hover:brightness-110' : 'text-stone-700'
                      } ${isSel ? 'ring-2 ring-amber-400/70' : ''}`}
                    >
                      {slot ? (
                        <>
                          <InventorySlotArtIcon slot={slot} size={24} />
                          {(slot.count > 1 || slot.type === 'material') && (
                            <span className="absolute bottom-[1px] right-[1px] text-[7.5px] lg:text-[8.5px] font-mono font-black bg-[#0d0907]/90 border border-stone-700/70 px-[3px] rounded text-emerald-300 leading-none">
                              ×{slot.count}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[8px] font-mono text-stone-700">{idx + 1}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Right Actions: COGER TODO | ORDENAR [⊞] | DEJAR TODO */}
            <div className="grid grid-cols-12 gap-1 pt-0.5 shrink-0">
              <button
                type="button"
                disabled={chestUsed.used === 0}
                onClick={() => {
                  sound.playPickup();
                  onTakeAll(chestId);
                  setSelectedSide(null);
                  setSelectedIndex(null);
                }}
                className="col-span-5 py-1 rounded bg-teal-700 hover:bg-teal-600 disabled:bg-stone-800 disabled:text-stone-500 border border-teal-400/60 disabled:border-stone-700 text-white text-[9.5px] font-black uppercase cursor-pointer"
              >
                COGER TODO
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  onSortChest(chestId);
                }}
                title="Ordenar y apilar inventario y cofre"
                className="col-span-2 py-1 rounded bg-[#2e2116] hover:bg-[#3f2d1e] border border-[#7a5b34] text-amber-200 text-xs font-black flex items-center justify-center cursor-pointer"
              >
                ⊞
              </button>
              <button
                type="button"
                disabled={bagUsed.used === 0}
                onClick={() => {
                  sound.playChestOpen();
                  onDepositAll(chestId);
                  setSelectedSide(null);
                  setSelectedIndex(null);
                }}
                className="col-span-5 py-1 rounded bg-amber-700 hover:bg-amber-600 disabled:bg-stone-800 disabled:text-stone-500 border border-amber-400/60 disabled:border-stone-700 text-white text-[9.5px] font-black uppercase cursor-pointer"
              >
                DEJAR TODO
              </button>
            </div>
          </div>
        </div>
      </div>

      <ItemInspectTooltip item={inspectedItem} onClose={dismissInspect} />
    </div>
  );
};

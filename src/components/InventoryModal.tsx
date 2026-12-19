import React, { useState } from 'react';
import { InventorySlot, PlayerStats } from '../game/types';
import { SWORDS_DATABASE, ARTIFACTS_DATABASE } from '../game/rules';
import { sound } from '../game/sound';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: (InventorySlot | null)[];
  stats: PlayerStats;
  onEquipSword: (swordId: string) => void;
  onEquipArtifact: (artifactId: any) => void;
  onUseItem: (index: number) => void;
  onDropItem: (index: number) => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  isOpen,
  onClose,
  inventory,
  stats,
  onEquipSword,
  onEquipArtifact,
  onUseItem,
  onDropItem
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (!isOpen) return null;

  const selectedItem = selectedIdx !== null ? inventory[selectedIdx] : null;
  const equippedSword = SWORDS_DATABASE.find(s => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const equippedArtifact = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-none select-none">
      <div className="w-full max-w-xl bg-neutral-900 border-2 border-emerald-600/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-neutral-100 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 to-neutral-900 px-5 py-3.5 border-b border-emerald-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🎒</span>
            <div>
              <h2 className="text-base font-black tracking-wide text-emerald-300">
                MOCHILA & EQUIPAMIENTO (20 RANURAS)
              </h2>
              <p className="text-xs text-emerald-400/80">
                Selecciona objetos para equipar, consumir pociones o descartar
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white flex items-center justify-center font-bold text-sm"
            aria-label="Cerrar Mochila"
          >
            ✕
          </button>
        </div>

        {/* Currently Equipped Bar */}
        <div className="bg-neutral-950/80 px-5 py-3 border-b border-neutral-800 grid grid-cols-2 gap-3 text-xs">
          {/* Equipped Weapon */}
          <div className="flex items-center gap-2.5 bg-neutral-900/90 border border-neutral-800 rounded-xl p-2.5">
            <span className="text-2xl">🗡️</span>
            <div>
              <span className="text-[10px] text-neutral-400 font-bold uppercase block">Espada Equipada</span>
              <span className="font-bold text-amber-300">{equippedSword.name}</span>
              <span className="text-[10px] text-emerald-400 font-mono block">
                {equippedSword.damage} DMG · {(equippedSword.critChance * 100).toFixed(0)}% CRIT
              </span>
            </div>
          </div>

          {/* Equipped Artifact */}
          <div className="flex items-center gap-2.5 bg-neutral-900/90 border border-neutral-800 rounded-xl p-2.5">
            <span className="text-2xl">{equippedArtifact ? equippedArtifact.icon : '📿'}</span>
            <div>
              <span className="text-[10px] text-neutral-400 font-bold uppercase block">Artefacto Pasivo</span>
              <span className="font-bold text-sky-300">
                {equippedArtifact ? equippedArtifact.name : 'Ninguno'}
              </span>
              <span className="text-[10px] text-neutral-400 block truncate max-w-[150px]">
                {equippedArtifact ? equippedArtifact.description : 'Equipa un amuleto o botas'}
              </span>
            </div>
          </div>
        </div>

        {/* 20-Slot Inventory Grid */}
        <div className="p-5 flex flex-col md:flex-row gap-5 max-h-[60vh] overflow-y-auto">
          {/* Grid Slots */}
          <div className="grid grid-cols-5 gap-2.5 flex-1">
            {inventory.map((slot, idx) => {
              const isSelected = selectedIdx === idx;
              const isEquipped = slot && (
                (slot.type === 'sword' && slot.itemId === stats.equippedSwordId) ||
                (slot.type === 'artifact' && slot.itemId === stats.equippedArtifactId)
              );

              const firstSwordIdx = inventory.findIndex((s) => s?.type === 'sword');
              return (
                <button
                  key={idx}
                  data-tutorial-target={idx === firstSwordIdx ? 'sword-slot-btn' : undefined}
                  onClick={() => setSelectedIdx(idx)}
                  className={`relative aspect-square rounded-xl border flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-emerald-950/80 border-emerald-400 ring-2 ring-emerald-500/50 scale-102'
                      : slot
                      ? 'bg-neutral-800/80 border-neutral-700 hover:border-neutral-500 cursor-pointer'
                      : 'bg-neutral-950/40 border-neutral-800/60 text-neutral-700'
                  }`}
                  aria-label={slot ? slot.name : `Ranura vacía ${idx + 1}`}
                >
                  {slot ? (
                    <>
                      <span className="text-2xl">{slot.icon}</span>
                      {slot.count > 1 && (
                        <span className="absolute bottom-1 right-1.5 text-[10px] font-mono font-bold bg-neutral-950/80 px-1 rounded text-amber-300">
                          x{slot.count}
                        </span>
                      )}
                      {isEquipped && (
                        <span className="absolute top-1 left-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-emerald-950" title="Equipado" />
                      )}
                    </>
                  ) : (
                    <span className="text-xs font-mono text-neutral-700 font-bold">{idx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Item Details Panel */}
          <div className="w-full md:w-56 bg-neutral-950/70 border border-neutral-800 rounded-2xl p-4 flex flex-col justify-between shrink-0">
            {selectedItem ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-3xl">{selectedItem.icon}</span>
                  <div>
                    <h3 className="text-sm font-bold text-emerald-300">{selectedItem.name}</h3>
                    <span className="text-[10px] text-neutral-400 uppercase font-mono">
                      Tipo: {selectedItem.type}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed">
                  {selectedItem.description}
                </p>

                {selectedItem.swordData && (
                  <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-[11px] font-mono space-y-1">
                    <div className="flex justify-between">
                      <span className="text-neutral-400">Daño Base:</span>
                      <strong className="text-emerald-400">{selectedItem.swordData.damage} DMG</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-400">Prob. Crítico:</span>
                      <strong className="text-amber-400">{(selectedItem.swordData.critChance * 100).toFixed(0)}%</strong>
                    </div>
                  </div>
                )}

                {/* Actions: Equip, Use, Drop */}
                <div className="space-y-2 pt-2">
                  {selectedItem.type === 'sword' && (
                    <button
                      data-tutorial-target="equip-sword-btn"
                      onClick={() => {
                        onEquipSword(selectedItem.itemId);
                        sound.playEquip();
                      }}
                      className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      {stats.equippedSwordId === selectedItem.itemId ? '✓ Equipada' : 'Equipar Espada'}
                    </button>
                  )}

                  {selectedItem.type === 'artifact' && (
                    <button
                      onClick={() => {
                        onEquipArtifact(selectedItem.itemId);
                        sound.playPickup();
                      }}
                      className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      {stats.equippedArtifactId === selectedItem.itemId ? '✓ Equipado' : 'Equipar Artefacto'}
                    </button>
                  )}

                  {selectedItem.type === 'potion' && (
                    <button
                      onClick={() => {
                        onUseItem(selectedIdx!);
                      }}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Beber Poción
                    </button>
                  )}

                  <button
                    onClick={() => {
                      onDropItem(selectedIdx!);
                      setSelectedIdx(null);
                    }}
                    className="w-full py-1.5 rounded-lg bg-neutral-800 hover:bg-red-950/50 hover:text-red-300 text-neutral-400 text-[11px] font-semibold transition-colors"
                  >
                    Descartar Objeto
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-neutral-500 py-8">
                <span className="text-3xl mb-2 opacity-50">👆</span>
                <span className="text-xs">Selecciona un objeto de la cuadrícula para ver detalles</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-neutral-950 px-5 py-3 border-t border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-amber-300">🪙 {stats.gold} Oro</span>
            <span className="text-amber-200">🪵 {stats.wood} Madera</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Cerrar (Esc / I)
          </button>
        </div>
      </div>
    </div>
  );
};

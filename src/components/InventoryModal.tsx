import React, { useMemo, useState } from 'react';
import { InventorySlot, PlayerStats } from '../game/types';
import {
  ARTIFACTS_DATABASE,
  AXE_TIERS,
  PICKAXE_TIERS,
  SWORDS_DATABASE,
  calculatePlayerDamage,
} from '../game/rules';
import { sound } from '../game/sound';
import {
  ItemRarity,
  RARITY_META,
  SKILL_TREE_DEFS,
  SkillId,
  canUnlockSkill,
  canUpgradeSkill,
  getSkillLevel,
  getSwordRarity,
  getWeaponDurability,
} from '../game/progression';
import {
  ARMOR_SLOTS,
  ARMOR_SLOT_META,
  ArmorSlot,
  calculateFullArmorSetBonuses,
  getArmorPieceDurability,
  getEquippedArmorPieces,
  getWeaponSilhouette,
} from '../game/equipmentData';
import { getBackpackCapacity } from '../game/smelting';
import { countOccupiedSlots } from '../game/resourceInventory';
import { InventorySlotArtIcon, ItemArtIcon, resolveInventorySlotVisual } from './ItemArtIcon';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: (InventorySlot | null)[];
  stats: PlayerStats;
  onEquipSword: (swordId: string) => void;
  onEquipArtifact: (artifactId: any) => void;
  onEquipArmorPiece?: (pieceId: string) => void;
  onUnequipArmorPiece?: (slot: ArmorSlot) => void;
  onAllocateStat?: (statType: 'fuerza' | 'vida' | 'agilidad') => void;
  onUnlockSkill?: (skillId: SkillId) => void;
  onUpgradeSkill?: (skillId: SkillId) => void;
  onUseItem: (index: number) => void;
  onDropItem: (index: number) => void;
}

type BagFilter = 'all' | 'gear' | 'resources' | 'potions';
type HeroPaneTab = 'equipment' | 'attributes' | 'skills';

export const InventoryModal: React.FC<InventoryModalProps> = ({
  isOpen,
  onClose,
  inventory,
  stats,
  onEquipSword,
  onEquipArtifact,
  onEquipArmorPiece,
  onUnequipArmorPiece,
  onAllocateStat,
  onUnlockSkill,
  onUpgradeSkill,
  onUseItem,
  onDropItem,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [filter, setFilter] = useState<BagFilter>('all');
  const [heroTab, setHeroTab] = useState<HeroPaneTab>('equipment');

  const capacity = getBackpackCapacity(stats.backpackLevel ?? 0);
  const occupied = useMemo(
    () => countOccupiedSlots(inventory, capacity),
    [inventory, capacity]
  );

  if (!isOpen) return null;

  const visibleSlots = Array.from({ length: capacity }, (_, idx) => inventory[idx] ?? null);
  const selectedItem = selectedIdx !== null && selectedIdx < capacity ? visibleSlots[selectedIdx] : null;

  const equippedSword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const equippedArtifact = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;
  const equippedArmorPieces = getEquippedArmorPieces(stats);
  const armorBonus = calculateFullArmorSetBonuses(stats);
  const swordDurability = getWeaponDurability(stats, equippedSword.id);
  const sampleHit = calculatePlayerDamage(equippedSword.id, stats, false, false);
  const firstSwordIdx = visibleSlots.findIndex((s) => s?.type === 'sword');

  const matchesFilter = (slot: InventorySlot | null) => {
    if (filter === 'all') return true;
    if (!slot) return false;
    if (filter === 'gear') {
      return (
        slot.type === 'sword' ||
        slot.type === 'armor' ||
        slot.type === 'artifact' ||
        slot.type === 'axe' ||
        slot.type === 'pickaxe' ||
        slot.type === 'fishing_rod'
      );
    }
    if (filter === 'resources') {
      return slot.type === 'material';
    }
    return slot.type === 'potion';
  };

  const pctCap = Math.min(100, Math.round((occupied.used / occupied.capacity) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none">
      <div className="w-full max-w-5xl max-h-[94dvh] bg-[#14100d] border-2 border-[#8b6b3f] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col text-stone-100">
        {/* Imperial Leather & Bronze Header */}
        <div className="bg-gradient-to-r from-[#241911] via-[#1a130e] to-[#241911] px-4 py-3 border-b border-[#7a5b34]/75 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#2e2116] border border-amber-600/60 flex items-center justify-center shrink-0">
              <ItemArtIcon kind="chest" rarity="legendario" size={28} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-serif font-black tracking-wider text-amber-200 uppercase">
                  Mochila Imperial &amp; Centro del Héroe
                </h2>
                <span className="px-2 py-0.5 rounded bg-[#2c2117] border border-amber-700/60 text-[10px] font-mono font-bold text-amber-300">
                  {occupied.used}/{occupied.capacity} Ranuras
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-28 h-1.5 bg-stone-900 rounded-full overflow-hidden border border-stone-700/80">
                  <div
                    className={`h-full transition-all ${
                      pctCap >= 90 ? 'bg-red-500' : pctCap >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${pctCap}%` }}
                  />
                </div>
                <span className="text-[10px] text-stone-400 font-mono">
                  🪙 {stats.gold} Oro · 💎 {stats.diamonds || 0} Diam. · 🌟 {stats.stars || 0} Estr.
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#261c15] hover:bg-[#3a2a1e] border border-[#7a5b34]/70 text-amber-200 hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer"
            aria-label="Cerrar Mochila"
          >
            ✕
          </button>
        </div>

        {/* Main 2-Column Body: Backpack Slots (Left) + Integrated Hero Center (Right) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 bg-[#120e0b]">
          {/* LEFT: BACKPACK GRID & ITEM INSPECTOR */}
          <div className="lg:col-span-7 flex flex-col gap-3 min-w-0">
            {/* Filter Tabs */}
            <div className="flex items-center justify-between gap-2 flex-wrap bg-[#1b140f] border border-[#4a3726] rounded-xl p-1.5">
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'Todo' },
                    { id: 'gear', label: 'Equipo' },
                    { id: 'resources', label: 'Recursos' },
                    { id: 'potions', label: 'Pociones' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setFilter(t.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      filter === t.id
                        ? 'bg-amber-700/80 text-amber-50 border border-amber-400/70'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-[#261d16]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] font-mono text-stone-400 px-2">
                Nivel Mochila {(stats.backpackLevel ?? 0) + 1}
              </span>
            </div>

            {/* Rarity-bordered RPG Backpack Grid */}
            <div className="bg-[#1a130e] border border-[#523c28] rounded-xl p-2.5 sm:p-3">
              <div className="grid grid-cols-5 gap-2">
                {visibleSlots.map((slot, idx) => {
                  const show = matchesFilter(slot);
                  if (!show && filter !== 'all') {
                    return null;
                  }
                  const isSelected = selectedIdx === idx;
                  const vis = slot ? resolveInventorySlotVisual(slot) : null;
                  const rarMeta = vis ? RARITY_META[vis.rarity] : null;
                  const isEquipped =
                    slot &&
                    ((slot.type === 'sword' && slot.itemId === stats.equippedSwordId) ||
                      (slot.type === 'artifact' && slot.itemId === stats.equippedArtifactId) ||
                      (slot.type === 'armor' &&
                        Object.values(stats.equippedArmorSet || {}).includes(slot.itemId)));

                  return (
                    <button
                      key={idx}
                      type="button"
                      data-tutorial-target={idx === firstSwordIdx ? 'sword-slot-btn' : undefined}
                      onClick={() => {
                        sound.playUiClick();
                        setSelectedIdx(idx);
                      }}
                      style={{
                        borderColor: isSelected
                          ? '#facc15'
                          : rarMeta
                            ? rarMeta.borderColor
                            : '#32261c',
                        backgroundColor: slot
                          ? isSelected
                            ? '#2d2115'
                            : '#211812'
                          : '#130e0b',
                        boxShadow:
                          slot && vis && vis.rarity !== 'comun'
                            ? `inset 0 0 12px ${rarMeta?.borderColor}33`
                            : undefined,
                      }}
                      className={`relative aspect-square rounded-lg border-2 flex flex-col items-center justify-center transition-all ${
                        slot ? 'cursor-pointer hover:brightness-110' : 'text-stone-700'
                      } ${isSelected ? 'ring-2 ring-amber-400/60 scale-[1.03]' : ''}`}
                      aria-label={slot ? `${slot.name} (${slot.count})` : `Ranura vacía ${idx + 1}`}
                    >
                      {slot ? (
                        <>
                          <InventorySlotArtIcon slot={slot} size={34} />
                          {(slot.count > 1 || slot.type === 'material') && (
                            <span className="absolute bottom-0.5 right-1 text-[10px] font-mono font-black bg-[#0d0907]/90 border border-stone-700/80 px-1 rounded text-amber-200 leading-tight">
                              ×{slot.count}
                            </span>
                          )}
                          {isEquipped && (
                            <span
                              className="absolute top-1 left-1 px-1 py-[1px] rounded bg-emerald-600 text-[7px] font-black uppercase text-white tracking-tight"
                              title="Equipado"
                            >
                              EQ
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[10px] font-mono text-stone-700 font-bold">
                          {idx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Item Detail Card */}
            <div className="bg-[#1b140f] border border-[#61472f] rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              {selectedItem ? (
                <>
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {(() => {
                      const vis = resolveInventorySlotVisual(selectedItem);
                      const rMeta = RARITY_META[vis.rarity];
                      return (
                        <div
                          className="w-14 h-14 rounded-xl border-2 bg-[#120d0a] flex items-center justify-center shrink-0"
                          style={{ borderColor: rMeta.borderColor }}
                        >
                          <InventorySlotArtIcon slot={selectedItem} size={42} />
                        </div>
                      );
                    })()}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-serif font-black text-amber-100 truncate">
                          {selectedItem.name}
                        </h3>
                        {(() => {
                          const r = resolveInventorySlotVisual(selectedItem).rarity;
                          const rm = RARITY_META[r];
                          return (
                            <span
                              className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded"
                              style={{ color: rm.textColor, backgroundColor: rm.badgeBg }}
                            >
                              {rm.label}
                            </span>
                          );
                        })()}
                        <span className="text-[10px] font-mono text-stone-400">
                          {selectedItem.count}/{selectedItem.maxStack}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-300 mt-0.5 leading-snug">
                        {selectedItem.description}
                      </p>
                      {selectedItem.swordData && (
                        <div className="flex items-center gap-3 mt-1 text-[10px] font-mono text-emerald-300">
                          <span>⚔️ {selectedItem.swordData.damage} Daño</span>
                          <span>💥 {(selectedItem.swordData.critChance * 100).toFixed(0)}% Crít.</span>
                          <span>
                            🛡️ {Math.round(getWeaponDurability(stats, selectedItem.itemId))}/100 Dur.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-stretch gap-1.5 shrink-0 w-full sm:w-36">
                    {selectedItem.type === 'sword' && (
                      <button
                        data-tutorial-target="equip-sword-btn"
                        onClick={() => {
                          onEquipSword(selectedItem.itemId);
                          sound.playEquip();
                        }}
                        className="py-1.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-black text-[11px] uppercase cursor-pointer"
                      >
                        {stats.equippedSwordId === selectedItem.itemId ? '✓ Equipada' : 'Equipar Arma'}
                      </button>
                    )}

                    {selectedItem.type === 'artifact' && (
                      <button
                        onClick={() => {
                          onEquipArtifact(selectedItem.itemId);
                          sound.playEquip();
                        }}
                        className="py-1.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-black text-[11px] uppercase cursor-pointer"
                      >
                        {stats.equippedArtifactId === selectedItem.itemId ? '✓ Equipado' : 'Equipar'}
                      </button>
                    )}

                    {selectedItem.type === 'armor' && onEquipArmorPiece && (
                      <button
                        onClick={() => {
                          onEquipArmorPiece(selectedItem.itemId);
                          sound.playEquip();
                        }}
                        className="py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] uppercase cursor-pointer"
                      >
                        Equipar Pieza
                      </button>
                    )}

                    {(selectedItem.type === 'potion' || selectedItem.itemId === 'mat_fish') && (
                      <button
                        onClick={() => onUseItem(selectedIdx!)}
                        className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-black text-[11px] uppercase cursor-pointer"
                      >
                        {selectedItem.itemId === 'mat_fish' ? 'Comer (+28 HP)' : 'Beber Poción'}
                      </button>
                    )}

                    <button
                      onClick={() => {
                        onDropItem(selectedIdx!);
                        setSelectedIdx(null);
                      }}
                      className="py-1 px-3 rounded-lg bg-[#2a1f19] hover:bg-red-950/80 border border-stone-700 hover:border-red-600 text-stone-300 hover:text-red-200 text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Descartar
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full py-2 flex items-center justify-center gap-2 text-stone-400 text-xs">
                  <span>Selecciona cualquier ranura de la Mochila para inspeccionar, usar o equipar.</span>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: INTEGRATED HERO CENTER (EQUIPMENT / ATTRIBUTES / SKILLS) */}
          <div className="lg:col-span-5 bg-[#19130e] border border-[#61472f] rounded-xl flex flex-col overflow-hidden">
            {/* Hero Header */}
            <div className="px-3.5 py-2.5 bg-[#231912] border-b border-[#523c28] flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-serif font-black uppercase tracking-wider text-amber-200">
                  Centro del Héroe · Nv. {stats.level}
                </h3>
                <p className="text-[10px] text-stone-400 font-mono">
                  HP {Math.round(stats.hp)}/{stats.maxHp} · MP {Math.round(stats.mp)}/{stats.maxMp} · ATQ {sampleHit.damage}
                </p>
              </div>
              {stats.statPoints > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-600 text-stone-950 text-[10px] font-black uppercase animate-pulse">
                  +{stats.statPoints} Pts
                </span>
              )}
            </div>

            {/* Hero Sub-tabs */}
            <div className="grid grid-cols-3 border-b border-[#4a3726] bg-[#140f0c]">
              {(
                [
                  { id: 'equipment', label: '🛡️ Equipo' },
                  { id: 'attributes', label: `⚔️ Atributos${stats.statPoints > 0 ? ` (${stats.statPoints})` : ''}` },
                  { id: 'skills', label: '🌟 Habilidades' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setHeroTab(t.id);
                  }}
                  className={`py-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-wide border-b-2 cursor-pointer transition-colors ${
                    heroTab === t.id
                      ? 'border-amber-400 text-amber-200 bg-[#251b13]'
                      : 'border-transparent text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Hero Sub-tab Content */}
            <div className="p-3 overflow-y-auto flex-1 space-y-3">
              {heroTab === 'equipment' && (
                <div className="space-y-3">
                  {/* 5 Armor Slots */}
                  <div className="bg-[#130e0b] border border-[#4a3726] rounded-xl p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-serif font-bold uppercase text-amber-300">
                        Armadura ({armorBonus.equippedCount}/5)
                      </span>
                      <span className="font-mono text-emerald-300">
                        DEF {Math.round(armorBonus.defense * 100)}% · +{armorBonus.bonusHp} HP · +{armorBonus.bonusAtk} ATQ
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5">
                      {ARMOR_SLOTS.map((slot) => {
                        const piece = equippedArmorPieces[slot];
                        const meta = ARMOR_SLOT_META[slot];
                        const rar: ItemRarity = piece ? piece.rarity : 'comun';
                        const rMeta = RARITY_META[rar];
                        const dur = piece ? getArmorPieceDurability(stats, piece.id) : 0;

                        return (
                          <div
                            key={slot}
                            className="rounded-lg border p-1.5 flex flex-col items-center text-center gap-1 bg-[#1e1610]"
                            style={{ borderColor: piece ? rMeta.borderColor : '#34271c' }}
                          >
                            <ItemArtIcon
                              kind={slot}
                              rarity={rar}
                              size={28}
                              className={piece ? 'opacity-100' : 'opacity-30 grayscale'}
                            />
                            <span className="text-[9px] font-bold text-stone-200 truncate w-full">
                              {meta.shortLabel}
                            </span>
                            {piece ? (
                              <>
                                <span className="text-[8px] font-mono text-emerald-300">
                                  {Math.round(dur)}/100
                                </span>
                                {onUnequipArmorPiece && (
                                  <button
                                    type="button"
                                    onClick={() => onUnequipArmorPiece(slot)}
                                    className="text-[8px] px-1.5 py-0.5 rounded bg-stone-800 hover:bg-red-900 text-stone-200 cursor-pointer"
                                  >
                                    Quitar
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="text-[8px] text-stone-500">Vacío</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Weapon, Tool & Artifact */}
                  <div className="space-y-2">
                    <div className="bg-[#130e0b] border border-[#4a3726] rounded-xl p-2.5 flex items-center gap-3">
                      <ItemArtIcon
                        kind={getWeaponSilhouette(equippedSword)}
                        rarity={getSwordRarity(equippedSword)}
                        size={34}
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[9px] uppercase text-stone-400 block font-bold">
                          Arma Principal
                        </span>
                        <strong className="text-xs text-amber-200 block truncate">
                          {equippedSword.name}
                        </strong>
                        <span className="text-[10px] font-mono text-emerald-300">
                          {sampleHit.damage} ATQ · {(equippedSword.critChance * 100).toFixed(0)}% Crít · Dur {Math.round(swordDurability)}/100
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#130e0b] border border-[#4a3726] rounded-xl p-2 flex items-center gap-2">
                        <ItemArtIcon kind="pickaxe" rarity="raro" size={26} />
                        <div className="min-w-0">
                          <span className="text-[9px] uppercase text-stone-400 block font-bold">Herramientas</span>
                          <strong className="text-[10px] text-stone-200 block truncate">
                            {AXE_TIERS[Math.min(stats.axeTierIndex, AXE_TIERS.length - 1)]?.name}
                          </strong>
                          <span className="text-[9px] text-stone-400 block truncate">
                            {PICKAXE_TIERS[Math.min(stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)]?.name}
                          </span>
                        </div>
                      </div>

                      <div className="bg-[#130e0b] border border-[#4a3726] rounded-xl p-2 flex items-center gap-2">
                        <ItemArtIcon
                          kind="artifact"
                          rarity={equippedArtifact ? 'epico' : 'comun'}
                          size={26}
                          className={equippedArtifact ? '' : 'opacity-35 grayscale'}
                        />
                        <div className="min-w-0">
                          <span className="text-[9px] uppercase text-stone-400 block font-bold">Artefacto</span>
                          <strong className="text-[10px] text-sky-300 block truncate">
                            {equippedArtifact ? equippedArtifact.name : 'Sin Artefacto'}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {heroTab === 'attributes' && (
                <div className="space-y-2">
                  <div className="bg-[#231912] border border-amber-700/50 rounded-xl p-2.5 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] uppercase text-amber-300 font-bold block">
                        Puntos de Atributo
                      </span>
                      <strong className="text-base font-mono text-amber-200">
                        {stats.statPoints} Disponibles
                      </strong>
                    </div>
                    <span className="text-[10px] text-stone-400 text-right max-w-[160px]">
                      +3 puntos por cada subida de nivel
                    </span>
                  </div>

                  {[
                    {
                      key: 'fuerza' as const,
                      label: 'FUERZA',
                      color: 'text-red-400',
                      btn: 'bg-red-700 hover:bg-red-600',
                      desc: '+4 Daño físico, +2.5 minería y magia',
                    },
                    {
                      key: 'vida' as const,
                      label: 'VIDA',
                      color: 'text-emerald-400',
                      btn: 'bg-emerald-700 hover:bg-emerald-600',
                      desc: '+15 Salud Máxima permanente',
                    },
                    {
                      key: 'agilidad' as const,
                      label: 'AGILIDAD',
                      color: 'text-sky-400',
                      btn: 'bg-sky-700 hover:bg-sky-600',
                      desc: '+4 Velocidad y +1.5% Crítico',
                    },
                  ].map((row) => (
                    <div
                      key={row.key}
                      className="bg-[#130e0b] border border-[#4a3726] rounded-xl p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <strong className={`text-xs font-bold ${row.color}`}>{row.label}</strong>
                        <p className="text-[10px] text-stone-400">{row.desc}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-black text-stone-100">
                          +{stats[row.key]}
                        </span>
                        <button
                          type="button"
                          disabled={stats.statPoints <= 0 || !onAllocateStat}
                          onClick={() => {
                            onAllocateStat?.(row.key);
                            sound.playLevelUp();
                          }}
                          className={`w-7 h-7 rounded-lg font-black text-sm flex items-center justify-center ${
                            stats.statPoints > 0 && onAllocateStat
                              ? `${row.btn} text-white cursor-pointer`
                              : 'bg-stone-800 text-stone-600 cursor-not-allowed'
                          }`}
                          aria-label={`Subir ${row.label}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {heroTab === 'skills' && (
                <div className="space-y-2">
                  {SKILL_TREE_DEFS.map((node) => {
                    const meta = RARITY_META[node.rarity];
                    const lv = getSkillLevel(stats, node.id);
                    const unlocked = lv >= 1;
                    const unlockCheck = canUnlockSkill(stats, node.id);
                    const upgradeCheck = canUpgradeSkill(stats, node.id);

                    return (
                      <div
                        key={node.id}
                        className="rounded-xl border p-2 flex items-center justify-between gap-2 bg-[#130e0b]"
                        style={{ borderColor: unlocked ? meta.borderColor : '#3a2d22' }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-serif font-bold text-amber-100">
                              {node.icon} {node.name}
                            </span>
                            <span className="text-[9px] font-mono text-stone-400">
                              [{node.keyBind}]
                            </span>
                            <span className="text-[9px] font-mono font-bold text-amber-300">
                              {unlocked ? `Nv.${lv}/${node.maxLevel}` : 'Bloqueada'}
                            </span>
                          </div>
                          <p className="text-[10px] text-stone-400 leading-tight mt-0.5">
                            {node.bonusPerLevelLabel}
                          </p>
                        </div>

                        <div className="shrink-0">
                          {!unlocked ? (
                            <button
                              type="button"
                              disabled={!unlockCheck.ok || !onUnlockSkill}
                              onClick={() => onUnlockSkill?.(node.id)}
                              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-[10px] font-black uppercase cursor-pointer"
                            >
                              {unlockCheck.ok ? 'Activar' : `Nv.${node.unlockCost.minLevel}`}
                            </button>
                          ) : lv < node.maxLevel ? (
                            <button
                              type="button"
                              disabled={!upgradeCheck.ok || !onUpgradeSkill}
                              onClick={() => onUpgradeSkill?.(node.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-800 disabled:text-stone-500 text-white text-[10px] font-black uppercase cursor-pointer"
                            >
                              {upgradeCheck.ok ? `+Nv.${lv + 1}` : upgradeCheck.reason}
                            </button>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-200 text-[9px] font-bold uppercase">
                              MÁX
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-[#18120e] px-4 py-2.5 border-t border-[#5a422b] flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-3 font-mono text-[11px] text-stone-300 flex-wrap">
            <span>🪵 {stats.wood} Madera</span>
            <span>🪨 {stats.stone} Piedra</span>
            <span>🔩 {stats.iron} Hierro</span>
            <span>🧶 {stats.leather || 0} Cuero</span>
            <span>🧪 {stats.magicEssence} Esencia</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#2b2017] hover:bg-[#3b2c1f] border border-[#8b6b3f]/70 text-amber-100 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Cerrar [I / Esc]
          </button>
        </div>
      </div>
    </div>
  );
};

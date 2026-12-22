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
import { HeroEquipmentPreview } from './HeroEquipmentPreview';
import {
  ItemInspectTooltip,
  buildInspectFromArmorPiece,
  buildInspectFromArtifact,
  buildInspectFromSlot,
  buildInspectFromSword,
  useHoldToInspect,
} from './ItemInspectTooltip';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: (InventorySlot | null)[];
  stats: PlayerStats;
  onEquipSword: (swordId: string) => void;
  onEquipArtifact: (artifactId: any) => void;
  onEquipArmorPiece?: (pieceId: string) => void;
  onUnequipArmorPiece?: (slot: ArmorSlot) => number | null | void;
  onAllocateStat?: (statType: 'fuerza' | 'vida' | 'agilidad') => void;
  onUnlockSkill?: (skillId: SkillId) => void;
  onUpgradeSkill?: (skillId: SkillId) => void;
  onUseItem: (index: number) => void;
  onSplitItem?: (index: number) => void;
  onDropItem: (index: number) => void;
}

type BagFilter = 'all' | 'gear' | 'resources' | 'potions';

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
  onSplitItem,
  onDropItem,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [selectedEquippedSlot, setSelectedEquippedSlot] = useState<ArmorSlot | null>(null);
  const [filter, setFilter] = useState<BagFilter>('all');
  const [showSkillsDrawer, setShowSkillsDrawer] = useState(false);
  const { inspectedItem, bindInspect, dismissInspect, consumeHeldClick } = useHoldToInspect();

  const capacity = getBackpackCapacity(stats.backpackLevel ?? 0);
  const occupied = useMemo(
    () => countOccupiedSlots(inventory, capacity),
    [inventory, capacity]
  );

  if (!isOpen) return null;

  const visibleSlots = Array.from({ length: capacity }, (_, idx) => inventory[idx] ?? null);
  const pocketIndices = [0, 1, 2, 3, 4];
  const bagIndices = Array.from({ length: Math.max(0, capacity - 5) }, (_, i) => i + 5);
  const selectedItem = selectedIdx !== null && selectedIdx < capacity ? visibleSlots[selectedIdx] : null;

  const equippedSword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const equippedArtifact = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;
  const equippedArmorPieces = getEquippedArmorPieces(stats);
  const armorBonus = calculateFullArmorSetBonuses(stats);
  const swordDurability = getWeaponDurability(stats, equippedSword.id);
  const toolDurability = Math.round(
    ((stats.toolDurability?.axe ?? 100) + (stats.toolDurability?.pickaxe ?? 100)) / 2
  );
  const sampleHit = calculatePlayerDamage(equippedSword.id, stats, false, false);
  const firstSwordIdx = visibleSlots.findIndex((s) => s?.type === 'sword');
  const critPct = Math.min(85, Math.round((equippedSword.critChance + stats.agilidad * 0.015) * 100));
  const moveSpeedDisplay = (1.5 + stats.agilidad * 0.04).toFixed(1);
  const xpPct = Math.min(100, Math.round((stats.xp / Math.max(1, stats.nextXp)) * 100));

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
    if (filter === 'resources') return slot.type === 'material';
    return slot.type === 'potion';
  };

  const handlePrimaryUse = () => {
    if (selectedEquippedSlot && selectedIdx === null) {
      const targetIdx = onUnequipArmorPiece?.(selectedEquippedSlot);
      setSelectedEquippedSlot(null);
      setFilter('all');
      if (typeof targetIdx === 'number') setSelectedIdx(targetIdx);
      return;
    }
    if (selectedIdx === null || !selectedItem) return;
    if (selectedItem.type === 'sword') {
      onEquipSword(selectedItem.itemId);
      sound.playEquip();
    } else if (selectedItem.type === 'artifact') {
      onEquipArtifact(selectedItem.itemId);
      sound.playEquip();
    } else if (selectedItem.type === 'armor') {
      const eqSlot = (Object.entries(stats.equippedArmorSet || {}).find(([, id]) => id === selectedItem.itemId)?.[0] as ArmorSlot | undefined);
      if (eqSlot && onUnequipArmorPiece) {
        const targetIdx = onUnequipArmorPiece(eqSlot);
        if (typeof targetIdx === 'number') setSelectedIdx(targetIdx);
      } else if (onEquipArmorPiece) {
        onEquipArmorPiece(selectedItem.itemId);
        sound.playEquip();
      }
    } else if (selectedItem.type === 'potion' || selectedItem.itemId === 'mat_fish') {
      onUseItem(selectedIdx);
    }
  };

  const selectedArmorEquipped = Boolean(
    selectedItem &&
      selectedItem.type === 'armor' &&
      Object.values(stats.equippedArmorSet || {}).includes(selectedItem.itemId)
  );
  const selectedEquippedPiece = selectedEquippedSlot ? equippedArmorPieces[selectedEquippedSlot] : null;
  const canUseSelected = Boolean(
    selectedEquippedPiece ||
      (selectedItem &&
        (selectedItem.type === 'sword' ||
          selectedItem.type === 'artifact' ||
          selectedItem.type === 'armor' ||
          selectedItem.type === 'potion' ||
          selectedItem.itemId === 'mat_fish'))
  );

  const renderSlotButton = (idx: number, isPocket = false) => {
    const slot = visibleSlots[idx];
    if (filter !== 'all' && !matchesFilter(slot)) return null;
    const isSelected = selectedIdx === idx;
    const vis = slot ? resolveInventorySlotVisual(slot) : null;
    const rarMeta = vis ? RARITY_META[vis.rarity] : null;
    const isEquipped =
      slot &&
      ((slot.type === 'sword' && slot.itemId === stats.equippedSwordId) ||
        (slot.type === 'artifact' && slot.itemId === stats.equippedArtifactId) ||
        (slot.type === 'armor' && Object.values(stats.equippedArmorSet || {}).includes(slot.itemId)));

    return (
      <button
        key={idx}
        type="button"
        data-tutorial-target={idx === firstSwordIdx ? 'sword-slot-btn' : undefined}
        onClick={() => {
          if (consumeHeldClick()) return;
          sound.playUiClick();
          setSelectedEquippedSlot(null);
          setSelectedIdx(idx);
        }}
        {...bindInspect(() => (slot ? buildInspectFromSlot(slot, stats) : null))}
        style={{
          borderColor: isSelected ? '#facc15' : rarMeta ? rarMeta.borderColor : '#3a2b1e',
          backgroundColor: slot
            ? isSelected
              ? '#2e2216'
              : '#1f1711'
            : isPocket
              ? '#17110d'
              : '#120d0a',
          boxShadow:
            slot && vis && vis.rarity !== 'comun'
              ? `inset 0 0 8px ${rarMeta?.borderColor}33`
              : undefined,
        }}
        className={`relative h-[34px] sm:h-[38px] lg:h-[44px] w-full rounded-md border-[1.5px] flex items-center justify-center transition-colors ${
          slot ? 'cursor-pointer hover:brightness-110' : 'text-stone-700'
        } ${isSelected ? 'ring-2 ring-amber-400/70' : ''}`}
        aria-label={slot ? `${slot.name} (${slot.count})` : `Ranura vacía ${idx + 1}`}
      >
        {slot ? (
          <>
            <InventorySlotArtIcon slot={slot} size={24} />
            {(slot.count > 1 || slot.type === 'material') && (
              <span className="absolute bottom-[1px] right-[1px] text-[7.5px] lg:text-[8.5px] font-mono font-black bg-[#0d0907]/90 border border-stone-700/70 px-[3px] rounded text-amber-200 leading-none">
                ×{slot.count}
              </span>
            )}
            {isEquipped && (
              <span className="absolute top-[1px] left-[1px] px-[3px] rounded bg-emerald-600 text-[6px] font-black uppercase text-white leading-tight">
                EQ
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
        {/* Ultra-Compact Imperial Header */}
        <div className="bg-gradient-to-r from-[#241911] via-[#1b130e] to-[#241911] px-2.5 py-1.5 border-b border-[#7a5b34]/75 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded bg-[#2e2116] border border-amber-600/60 flex items-center justify-center shrink-0">
              <ItemArtIcon kind="chest" rarity="legendario" size={16} />
            </div>
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <h2 className="text-[11px] sm:text-xs font-serif font-black tracking-wider text-amber-200 uppercase truncate">
                Mochila Imperial
              </h2>
              <span className="px-1.5 py-[1px] rounded bg-[#2c2117] border border-amber-700/60 text-[9px] font-mono font-bold text-amber-300">
                {occupied.used}/{occupied.capacity}
              </span>
              <span className="text-[9px] font-mono text-stone-300 hidden min-[480px]:inline">
                🪙{stats.gold} · 💎{stats.diamonds || 0} · 🌟{stats.stars || 0} · ✨{stats.magicEssence}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-[9px] text-amber-200/70">Mantén pulsado: ver descripción</span>
            <button
              onClick={onClose}
              className="w-6 h-6 rounded bg-[#261c15] hover:bg-[#3a2a1e] border border-[#7a5b34]/70 text-amber-200 hover:text-white flex items-center justify-center font-bold text-xs cursor-pointer shrink-0"
              aria-label="Cerrar Mochila"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Single-Screen Horizontal 3-Column Layout (phones in landscape >=520px show all 3 columns side-by-side!) */}
        <div className="flex-1 min-h-0 overflow-y-auto min-[520px]:overflow-hidden grid grid-cols-1 min-[520px]:grid-cols-12 gap-1.5 sm:gap-2 p-1.5 sm:p-2 bg-[#120e0b]">
          {/* LEFT: BOLSILLOS (5) + MOCHILA + USAR/DIVIDIR/DESCARTAR */}
          <div className="min-[520px]:col-span-5 flex flex-col gap-1 min-h-0 bg-[#19130e] border border-[#523c28] rounded-lg p-1.5 sm:p-2">
            {/* Compact Filter Row */}
            <div className="flex items-center justify-between gap-1 shrink-0">
              <div className="flex items-center gap-0.5">
                {(
                  [
                    { id: 'all', label: 'Todo' },
                    { id: 'gear', label: 'Equipo' },
                    { id: 'resources', label: 'Mat.' },
                    { id: 'potions', label: 'Poción' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setFilter(t.id);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase cursor-pointer ${
                      filter === t.id
                        ? 'bg-amber-700/80 text-amber-50 border border-amber-400/70'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-[#261d16]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="text-[8.5px] font-mono text-stone-400">Nv.{(stats.backpackLevel ?? 0) + 1}</span>
            </div>

            {/* Bolsillos (indices 0..4) */}
            <div className="shrink-0">
              <div className="text-[8.5px] font-serif font-bold uppercase tracking-wider text-amber-300/90 mb-0.5 leading-none">
                Bolsillos
              </div>
              <div className="grid grid-cols-5 gap-1">
                {pocketIndices.map((idx) => renderSlotButton(idx, true))}
              </div>
            </div>

            {/* Mochila (indices 5..cap-1) */}
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="text-[8.5px] font-serif font-bold uppercase tracking-wider text-amber-300/90 mb-0.5 leading-none shrink-0">
                Mochila
              </div>
              <div className="grid grid-cols-5 gap-1 overflow-y-auto pr-0.5 min-h-0">
                {bagIndices.map((idx) => renderSlotButton(idx, false))}
              </div>
            </div>

            {/* Compact Selected Line */}
            <div className="bg-[#120d0a] border border-[#453322] rounded px-1.5 py-1 min-h-[28px] flex items-center justify-between gap-1 shrink-0">
              {selectedItem ? (
                <div className="flex items-center gap-1 min-w-0 flex-1">
                  <span className="text-[9.5px] font-bold text-amber-100 truncate">{selectedItem.name}</span>
                  {(() => {
                    const rm = RARITY_META[resolveInventorySlotVisual(selectedItem).rarity];
                    return (
                      <span
                        className="text-[7px] font-black uppercase px-1 rounded shrink-0"
                        style={{ color: rm.textColor, backgroundColor: rm.badgeBg }}
                      >
                        {rm.label}
                      </span>
                    );
                  })()}
                </div>
              ) : selectedEquippedPiece ? (
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="text-[9.5px] font-bold text-amber-100 truncate">
                    {selectedEquippedPiece.name} <span className="text-emerald-300 font-mono">(Equipada)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setSelectedEquippedSlot(null);
                      setFilter('all');
                    }}
                    className="text-[7.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-900/70 border border-amber-500/60 text-amber-100 shrink-0 cursor-pointer"
                  >
                    🎒 Mochila
                  </button>
                </div>
              ) : (
                <span className="text-[8.5px] text-stone-500 truncate">Toca: elegir · Mantén pulsado: info</span>
              )}
            </div>

            {/* Bottom Actions: EQUIPAR/DESEQUIPAR/USAR | DIVIDIR | DESCARTAR */}
            <div className="grid grid-cols-12 gap-1 shrink-0">
              <button
                type="button"
                data-tutorial-target="equip-sword-btn"
                data-testid="inv-primary-action-btn"
                disabled={!canUseSelected}
                onClick={handlePrimaryUse}
                className={`col-span-5 py-1 rounded border text-white text-[9.5px] font-black uppercase cursor-pointer disabled:bg-stone-800 disabled:text-stone-500 disabled:border-stone-700 ${
                  selectedEquippedPiece || selectedArmorEquipped
                    ? 'bg-amber-700 hover:bg-amber-600 border-amber-400/70'
                    : 'bg-emerald-700 hover:bg-emerald-600 border-emerald-500/60'
                }`}
              >
                {selectedEquippedPiece || selectedArmorEquipped
                  ? 'DESEQUIPAR'
                  : selectedItem?.type === 'sword' || selectedItem?.type === 'armor' || selectedItem?.type === 'artifact'
                    ? 'EQUIPAR'
                    : 'USAR'}
              </button>
              <button
                type="button"
                disabled={!selectedItem || selectedItem.count < 2 || !onSplitItem}
                onClick={() => {
                  if (selectedIdx !== null && onSplitItem) {
                    sound.playUiClick();
                    onSplitItem(selectedIdx);
                  }
                }}
                className="col-span-4 py-1 rounded bg-[#523d28] hover:bg-[#6b4f34] disabled:bg-stone-800 disabled:text-stone-500 border border-amber-700/60 disabled:border-stone-700 text-amber-100 text-[9.5px] font-black uppercase cursor-pointer"
              >
                DIVIDIR
              </button>
              <button
                type="button"
                disabled={!selectedItem}
                onClick={() => {
                  if (selectedIdx !== null) {
                    onDropItem(selectedIdx);
                    setSelectedIdx(null);
                  }
                }}
                title="Descartar objeto seleccionado"
                className="col-span-3 py-1 rounded bg-red-900/75 hover:bg-red-800 disabled:bg-stone-800 disabled:text-stone-500 border border-red-700/70 disabled:border-stone-700 text-red-100 text-[9.5px] font-black uppercase cursor-pointer"
              >
                🗑️
              </button>
            </div>
          </div>

          {/* CENTER: LEVEL + HABILIDADES + HERO PREVIEW + ARMA PRINCIPAL / HERRAMIENTA + STATS */}
          <div className="min-[520px]:col-span-5 flex flex-col gap-1 min-h-0 bg-[#19130e] border border-[#523c28] rounded-lg p-1.5 sm:p-2">
            {/* Level + XP + HP/MP header */}
            <div className="bg-[#120d0a] border border-[#453322] rounded px-2 py-1 shrink-0">
              <div className="flex items-center justify-between text-[10px]">
                <strong className="font-serif font-black text-amber-200 uppercase">Nivel {stats.level}</strong>
                <span className="font-mono text-[9px] text-stone-300">
                  ❤️{Math.round(stats.hp)}/{stats.maxHp} · 💙{Math.round(stats.mp)}/{stats.maxMp}
                </span>
              </div>
              <div className="w-full h-1 bg-stone-900 rounded-full overflow-hidden border border-stone-800 mt-0.5">
                <div className="h-full bg-amber-500" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            {/* Habilidades Toggle Pill */}
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setShowSkillsDrawer((prev) => !prev);
              }}
              className="w-full py-1 px-2 rounded bg-gradient-to-r from-[#2c2015] via-[#3a2a1b] to-[#2c2015] hover:brightness-110 border border-amber-600/70 text-amber-200 text-[9.5px] font-serif font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>⚙️ HABILIDADES {stats.statPoints > 0 ? `(+${stats.statPoints})` : ''}</span>
              <span className="text-[8.5px] text-amber-300">{showSkillsDrawer ? '▲ Héroe' : '▼ Abrir'}</span>
            </button>

            {showSkillsDrawer ? (
              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 max-h-[300px]">
                {/* Attributes inside Drawer */}
                <div className="bg-[#120d0a] border border-amber-700/40 rounded-lg p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-serif font-bold text-amber-300 uppercase">Atributos</span>
                    <span className="font-mono text-amber-200 font-bold">{stats.statPoints} Pts libres</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { key: 'fuerza', label: 'FUE', color: 'text-red-400' },
                        { key: 'vida', label: 'VID', color: 'text-emerald-400' },
                        { key: 'agilidad', label: 'AGI', color: 'text-sky-400' },
                      ] as const
                    ).map((st) => (
                      <div key={st.key} className="bg-[#1d1510] border border-[#453322] rounded px-2 py-1 flex items-center justify-between">
                        <span className={`text-[10px] font-bold ${st.color}`}>
                          {st.label} +{stats[st.key]}
                        </span>
                        <button
                          type="button"
                          disabled={stats.statPoints <= 0 || !onAllocateStat}
                          onClick={() => {
                            onAllocateStat?.(st.key);
                            sound.playLevelUp();
                          }}
                          className="w-5 h-5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-600 text-stone-950 font-black text-xs cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Skills List */}
                {SKILL_TREE_DEFS.map((node) => {
                  const meta = RARITY_META[node.rarity];
                  const lv = getSkillLevel(stats, node.id);
                  const unlocked = lv >= 1;
                  const unlockCheck = canUnlockSkill(stats, node.id);
                  const upgradeCheck = canUpgradeSkill(stats, node.id);
                  return (
                    <div
                      key={node.id}
                      className="rounded-lg border p-2 flex items-center justify-between gap-2 bg-[#120d0a]"
                      style={{ borderColor: unlocked ? meta.borderColor : '#3a2d22' }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span className="font-bold text-amber-100">
                            {node.icon} {node.name}
                          </span>
                          <span className="font-mono text-stone-400">[{node.keyBind}]</span>
                          <span className="font-mono text-amber-300">{unlocked ? `Nv.${lv}` : 'Bloq.'}</span>
                        </div>
                        <p className="text-[9px] text-stone-400 truncate">{node.bonusPerLevelLabel}</p>
                      </div>
                      {!unlocked ? (
                        <button
                          type="button"
                          disabled={!unlockCheck.ok || !onUnlockSkill}
                          onClick={() => onUnlockSkill?.(node.id)}
                          className="px-2 py-1 rounded bg-amber-600 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-[9px] font-black uppercase cursor-pointer"
                        >
                          {unlockCheck.ok ? 'Activar' : `Nv.${node.unlockCost.minLevel}`}
                        </button>
                      ) : lv < node.maxLevel ? (
                        <button
                          type="button"
                          disabled={!upgradeCheck.ok || !onUpgradeSkill}
                          onClick={() => onUpgradeSkill?.(node.id)}
                          className="px-2 py-1 rounded bg-emerald-700 disabled:bg-stone-800 disabled:text-stone-500 text-white text-[9px] font-black uppercase cursor-pointer"
                        >
                          {upgradeCheck.ok ? `+Nv.${lv + 1}` : 'Falta'}
                        </button>
                      ) : (
                        <span className="text-[9px] text-amber-300 font-bold">MÁX</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Compact Visual Hero + Arma Principal / Herramienta beside Hero */
              <div className="grid grid-cols-12 gap-1.5 items-center flex-1 min-h-0">
                <div className="col-span-7">
                  <HeroEquipmentPreview stats={stats} compact />
                </div>

                <div className="col-span-5 flex flex-col gap-1">
                  {/* Arma Principal (hold to inspect!) */}
                  <button
                    type="button"
                    {...bindInspect(() => buildInspectFromSword(equippedSword, stats))}
                    className="bg-[#120d0a] border border-amber-700/60 hover:border-amber-400 rounded-lg p-1 flex flex-col items-center text-center gap-0.5 cursor-pointer"
                  >
                    <span className="text-[7.5px] font-serif font-bold uppercase text-amber-300 leading-none">Arma</span>
                    <div
                      className="w-8 h-8 rounded border bg-[#1c1510] flex items-center justify-center"
                      style={{ borderColor: RARITY_META[getSwordRarity(equippedSword)].borderColor }}
                    >
                      <ItemArtIcon kind={getWeaponSilhouette(equippedSword)} rarity={getSwordRarity(equippedSword)} size={22} />
                    </div>
                    <strong className="text-[8px] text-amber-100 leading-none truncate w-full">
                      {equippedSword.name}
                    </strong>
                    <span className="text-[7.5px] font-mono text-emerald-300 leading-none">
                      {Math.round(swordDurability)}/100
                    </span>
                  </button>

                  {/* Herramienta (hold to inspect!) */}
                  <button
                    type="button"
                    {...bindInspect(() => {
                      const pick = PICKAXE_TIERS[Math.min(stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)];
                      const axe = AXE_TIERS[Math.min(stats.axeTierIndex, AXE_TIERS.length - 1)];
                      return {
                        name: `${pick?.name || 'Pico'} / ${axe?.name || 'Hacha'}`,
                        subtitle: 'Herramientas de Recolección',
                        rarity: stats.pickaxeTierIndex >= 4 ? 'legendario' : stats.pickaxeTierIndex >= 2 ? 'epico' : 'raro',
                        description: 'Usadas para talar árboles y picar vetas minerales (máx. 3 recursos por nodo).',
                        artKind: 'pickaxe',
                        stats: [
                          { label: 'Pico', value: `Nv.${stats.pickaxeTierIndex + 1}`, color: '#38bdf8' },
                          { label: 'Hacha', value: `Nv.${stats.axeTierIndex + 1}`, color: '#4ade80' },
                          { label: 'Poder Pico', value: `${pick?.miningPower ?? 10}`, color: '#fbbf24' },
                          { label: 'Durabilidad', value: `${toolDurability}%`, color: '#e5e7eb' },
                        ],
                      };
                    })}
                    className="bg-[#120d0a] border border-[#5a422b] hover:border-sky-400 rounded-lg p-1 flex flex-col items-center text-center gap-0.5 cursor-pointer"
                  >
                    <span className="text-[7.5px] font-serif font-bold uppercase text-amber-300 leading-none">Herram.</span>
                    <div className="w-8 h-8 rounded border border-sky-600/70 bg-[#1c1510] flex items-center justify-center">
                      <ItemArtIcon kind="pickaxe" rarity="raro" size={22} />
                    </div>
                    <strong className="text-[7.5px] text-stone-200 leading-none truncate w-full">
                      {PICKAXE_TIERS[Math.min(stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)]?.name}
                    </strong>
                  </button>

                  {/* Artefacto / Amuleto Compacto (hold to inspect!) */}
                  <button
                    type="button"
                    {...bindInspect(() =>
                      equippedArtifact
                        ? buildInspectFromArtifact(equippedArtifact)
                        : {
                            name: 'Ranura de Amuleto',
                            subtitle: 'Sin Equipar',
                            rarity: 'comun',
                            description: 'Equipa un amuleto o reliquia para obtener bonificaciones pasivas permanentes.',
                            artKind: 'artifact',
                            stats: [],
                          }
                    )}
                    className="bg-[#120d0a] border border-[#453322] hover:border-purple-400 rounded px-1.5 py-0.5 flex items-center gap-1 cursor-pointer"
                  >
                    <ItemArtIcon
                      kind="artifact"
                      rarity={equippedArtifact ? 'epico' : 'comun'}
                      size={14}
                      className={equippedArtifact ? '' : 'opacity-35 grayscale'}
                    />
                    <span className="text-[7.5px] text-sky-300 truncate">
                      {equippedArtifact ? equippedArtifact.name : 'Amuleto'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Combat Summary Bar (ATQ / DEF / CRÍT / VEL / DUR) */}
            <div className="grid grid-cols-5 gap-1 bg-[#120d0a] border border-[#453322] rounded p-1 text-center shrink-0">
              {[
                { label: 'ATQ', val: `${sampleHit.damage}`, icon: '⚔️' },
                { label: 'DEF', val: `${Math.round(armorBonus.defense * 100)}%`, icon: '🛡️' },
                { label: 'CRÍT', val: `${critPct}%`, icon: '💥' },
                { label: 'VEL', val: moveSpeedDisplay, icon: '⚡' },
                { label: 'DUR', val: `${toolDurability}%`, icon: '🔧' },
              ].map((s) => (
                <div key={s.label} className="bg-[#1a130e] rounded py-0.5 px-0.5">
                  <div className="text-[7px] font-bold text-stone-400 leading-none">
                    {s.icon} {s.label}
                  </div>
                  <div className="text-[9.5px] font-mono font-black text-amber-200 leading-tight">{s.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: 5 VERTICAL ARMOR SLOTS (Casco, Pechera, Guantes, Pantalones, Botas) */}
          <div className="min-[520px]:col-span-2 flex flex-row min-[520px]:flex-col gap-1 bg-[#19130e] border border-[#523c28] rounded-lg p-1.5 justify-between min-h-0">
            {ARMOR_SLOTS.map((slot) => {
              const piece = equippedArmorPieces[slot];
              const meta = ARMOR_SLOT_META[slot];
              const rar: ItemRarity = piece ? piece.rarity : 'comun';
              const rMeta = RARITY_META[rar];
              const dur = piece ? Math.round(getArmorPieceDurability(stats, piece.id)) : 0;

              return (
                <button
                  key={slot}
                  type="button"
                  data-testid={`equipped-armor-${slot}`}
                  onClick={() => {
                    if (consumeHeldClick()) return;
                    sound.playUiClick();
                    if (piece) {
                      setSelectedIdx(null);
                      setSelectedEquippedSlot((prev) => (prev === slot ? null : slot));
                    } else {
                      setSelectedEquippedSlot(null);
                      setFilter('gear');
                    }
                  }}
                  {...bindInspect(() =>
                    piece
                      ? buildInspectFromArmorPiece(piece, stats)
                      : {
                          name: meta.label,
                          subtitle: 'Ranura de Armadura',
                          rarity: 'comun',
                          description: `Ranura vacía para ${meta.label.toLowerCase()}. Forja o saquea piezas en cofres para equiparlas.`,
                          artKind: slot,
                          stats: [],
                        }
                  )}
                  style={{ borderColor: selectedEquippedSlot === slot ? '#fde047' : piece ? rMeta.borderColor : '#3a2b1e' }}
                  className={`flex-1 min-h-[42px] rounded-md border-[1.5px] bg-[#120d0a] px-1 py-0.5 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    selectedEquippedSlot === slot
                      ? 'ring-2 ring-amber-300/80 bg-[#281d14]'
                      : piece
                        ? 'hover:bg-[#231912]'
                        : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <span className="text-[7px] font-serif font-bold uppercase text-amber-200/90 leading-none">
                    {meta.shortLabel}
                  </span>
                  <ItemArtIcon
                    kind={slot}
                    rarity={rar}
                    size={22}
                    className={piece ? '' : 'opacity-25 grayscale'}
                  />
                  {/* Individual Durability Bar */}
                  <div className="w-full h-1 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                    <div
                      className={`h-full ${
                        dur >= 60 ? 'bg-amber-400' : dur >= 25 ? 'bg-orange-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${piece ? dur : 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <ItemInspectTooltip item={inspectedItem} onClose={dismissInspect} />
    </div>
  );
};

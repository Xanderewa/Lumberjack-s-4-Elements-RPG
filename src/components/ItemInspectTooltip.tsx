import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArtifactItem, InventorySlot, PlayerStats, SwordItem } from '../game/types';
import {
  ARMOR_SLOT_META,
  ArmorPieceItem,
  getArmorPieceById,
  getArmorPieceDurability,
  getWeaponSilhouette,
} from '../game/equipmentData';
import { ItemRarity, RARITY_META, getSwordRarity, getWeaponDurability } from '../game/progression';
import { InventorySlotArtIcon, ItemArtIcon, resolveInventorySlotVisual } from './ItemArtIcon';

export interface InspectableItem {
  name: string;
  subtitle: string;
  rarity: ItemRarity;
  description: string;
  stats: Array<{ label: string; value: string; color?: string }>;
  slot?: InventorySlot;
  artKind?: Parameters<typeof ItemArtIcon>[0]['kind'];
  hint?: string;
}

export function buildInspectFromSlot(slot: InventorySlot, stats: PlayerStats): InspectableItem {
  const vis = resolveInventorySlotVisual(slot);
  const rows: InspectableItem['stats'] = [];

  if (slot.type === 'sword' && slot.swordData) {
    const sw = slot.swordData;
    const dur = Math.round(getWeaponDurability(stats, sw.id));
    rows.push(
      { label: 'ATQ', value: `+${sw.damage}`, color: '#fbbf24' },
      { label: 'CRÍT', value: `${Math.round(sw.critChance * 100)}%`, color: '#fb923c' },
      { label: 'VEL', value: `${(1000 / Math.max(120, sw.attackSpeed)).toFixed(1)}/s`, color: '#38bdf8' },
      { label: 'DUR', value: `${dur}/100`, color: dur >= 50 ? '#4ade80' : '#f87171' }
    );
    if (sw.bonusBossDmg) {
      rows.push({ label: 'vs Jefe', value: `+${Math.round(sw.bonusBossDmg * 100)}%`, color: '#f472b6' });
    }
    if (sw.lifeSteal) {
      rows.push({ label: 'Robo HP', value: `${Math.round(sw.lifeSteal * 100)}%`, color: '#4ade80' });
    }
    return {
      name: sw.name,
      subtitle: `Arma · Nivel ${sw.tier}`,
      rarity: getSwordRarity(sw),
      description: sw.passiveDesc ? `${sw.description} Pasiva: ${sw.passiveDesc}` : sw.description,
      stats: rows,
      slot,
      hint: 'Mantén pulsado para inspeccionar · Toca para equipar',
    };
  }

  if (slot.type === 'armor') {
    const piece = getArmorPieceById(slot.itemId);
    if (piece) {
      return buildInspectFromArmorPiece(piece, stats, slot);
    }
    if (slot.armorData) {
      rows.push(
        { label: 'DEF', value: `${Math.round(slot.armorData.defense * 100)}%`, color: '#38bdf8' },
        { label: 'HP', value: `+${slot.armorData.bonusHp}`, color: '#4ade80' }
      );
    }
    return {
      name: slot.name,
      subtitle: 'Armadura',
      rarity: vis.rarity,
      description: slot.description,
      stats: rows,
      slot,
    };
  }

  if (slot.type === 'artifact' && slot.artifactData) {
    return buildInspectFromArtifact(slot.artifactData, slot);
  }

  if (slot.type === 'potion') {
    if (slot.healHp) rows.push({ label: 'Vida', value: `+${slot.healHp} HP`, color: '#f87171' });
    if (slot.restoreMp) rows.push({ label: 'Maná', value: `+${slot.restoreMp} MP`, color: '#38bdf8' });
    if (slot.restoreEnergy) rows.push({ label: 'Energía', value: `+${slot.restoreEnergy}`, color: '#fbbf24' });
    if (slot.shieldGain) rows.push({ label: 'Escudo', value: `+${slot.shieldGain}`, color: '#67e8f9' });
    if (slot.atkBuffSec) rows.push({ label: 'Furia', value: `${slot.atkBuffSec}s`, color: '#fb923c' });
    if (slot.speedBuffSec) rows.push({ label: 'Celeridad', value: `${slot.speedBuffSec}s`, color: '#2dd4bf' });
    if (slot.cleanse) rows.push({ label: 'Purifica', value: 'Sí', color: '#a3e635' });
    rows.push({ label: 'Cantidad', value: `×${slot.count}`, color: '#e5e7eb' });
    return {
      name: slot.name,
      subtitle: 'Elixir / Consumible',
      rarity: vis.rarity,
      description: slot.description,
      stats: rows,
      slot,
    };
  }

  if (slot.type === 'material') {
    rows.push(
      { label: 'Cantidad', value: `×${slot.count}/${slot.maxStack}`, color: '#fde68a' },
      { label: 'Tipo', value: slot.itemId.includes('dye') ? 'Tinte' : 'Material', color: '#cbd5e1' }
    );
    return {
      name: slot.name,
      subtitle: slot.itemId.includes('dye') ? 'Pigmento Imperial' : 'Recurso / Material',
      rarity: vis.rarity,
      description: slot.description,
      stats: rows,
      slot,
    };
  }

  return {
    name: slot.name,
    subtitle: slot.type === 'axe' ? 'Herramienta (Hacha)' : slot.type === 'pickaxe' ? 'Herramienta (Pico)' : 'Objeto',
    rarity: vis.rarity,
    description: slot.description,
    stats: [{ label: 'Cantidad', value: `×${slot.count}`, color: '#e5e7eb' }],
    slot,
  };
}

export function buildInspectFromSword(sw: SwordItem, stats: PlayerStats): InspectableItem {
  const dur = Math.round(getWeaponDurability(stats, sw.id));
  const rows: InspectableItem['stats'] = [
    { label: 'ATQ', value: `+${sw.damage}`, color: '#fbbf24' },
    { label: 'CRÍT', value: `${Math.round(sw.critChance * 100)}%`, color: '#fb923c' },
    { label: 'VEL', value: `${(1000 / Math.max(120, sw.attackSpeed)).toFixed(1)}/s`, color: '#38bdf8' },
    { label: 'DUR', value: `${dur}/100`, color: dur >= 50 ? '#4ade80' : '#f87171' },
  ];
  if (sw.bonusBossDmg) rows.push({ label: 'vs Jefe', value: `+${Math.round(sw.bonusBossDmg * 100)}%`, color: '#f472b6' });
  if (sw.lifeSteal) rows.push({ label: 'Robo HP', value: `${Math.round(sw.lifeSteal * 100)}%`, color: '#4ade80' });
  return {
    name: sw.name,
    subtitle: `Arma Equipada · Nivel ${sw.tier}`,
    rarity: getSwordRarity(sw),
    description: sw.passiveDesc ? `${sw.description} Pasiva: ${sw.passiveDesc}` : sw.description,
    stats: rows,
    artKind: getWeaponSilhouette(sw),
  };
}

export function buildInspectFromArmorPiece(
  piece: ArmorPieceItem,
  stats: PlayerStats,
  slot?: InventorySlot
): InspectableItem {
  const dur = Math.round(getArmorPieceDurability(stats, piece.id));
  const rows: InspectableItem['stats'] = [
    { label: 'DEF', value: `+${(piece.defense * 100).toFixed(1)}%`, color: '#38bdf8' },
    { label: 'HP', value: `+${piece.bonusHp}`, color: '#4ade80' },
  ];
  if (piece.bonusAtk > 0) rows.push({ label: 'ATQ', value: `+${piece.bonusAtk}`, color: '#fbbf24' });
  if (piece.critBonus > 0) rows.push({ label: 'CRÍT', value: `+${(piece.critBonus * 100).toFixed(1)}%`, color: '#fb923c' });
  rows.push({ label: 'DUR', value: `${dur}/100`, color: dur >= 50 ? '#4ade80' : '#f87171' });
  return {
    name: piece.name,
    subtitle: `${ARMOR_SLOT_META[piece.slot].label} · ${piece.setName}`,
    rarity: piece.rarity,
    description: piece.description,
    stats: rows,
    slot,
    artKind: piece.slot,
  };
}

export function buildInspectFromArtifact(art: ArtifactItem, slot?: InventorySlot): InspectableItem {
  const rows: InspectableItem['stats'] = [];
  if (art.bonusSpeed) rows.push({ label: 'Velocidad', value: `+${Math.round(art.bonusSpeed * 100)}%`, color: '#38bdf8' });
  if (art.hpRegen) rows.push({ label: 'Regen HP', value: `+${art.hpRegen}/s`, color: '#4ade80' });
  if (art.manaRegen) rows.push({ label: 'Regen MP', value: `+${art.manaRegen}/s`, color: '#60a5fa' });
  if (art.bonusDamagePct) rows.push({ label: 'Daño', value: `+${Math.round(art.bonusDamagePct * 100)}%`, color: '#fbbf24' });
  if (art.bonusCrit) rows.push({ label: 'CRÍT', value: `+${Math.round(art.bonusCrit * 100)}%`, color: '#fb923c' });
  if (art.damageReduction) rows.push({ label: 'Resistencia', value: `-${Math.round(art.damageReduction * 100)}%`, color: '#67e8f9' });
  if (art.lavaImmunity) rows.push({ label: 'Inmunidad', value: 'Lava', color: '#f97316' });
  if (art.iceTraction) rows.push({ label: 'Tracción', value: 'Hielo', color: '#7dd3fc' });
  if (art.burnEffect) rows.push({ label: 'Efecto', value: 'Quemadura', color: '#ef4444' });
  return {
    name: art.name,
    subtitle: 'Amuleto / Reliquia',
    rarity: 'epico',
    description: art.description,
    stats: rows,
    slot,
    artKind: 'artifact',
  };
}

export function useHoldToInspect() {
  const [item, setItem] = useState<InspectableItem | null>(null);
  const timerRef = useRef<number | null>(null);
  const heldRef = useRef(false);
  const stickyRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const dismiss = useCallback(() => {
    clearTimer();
    heldRef.current = false;
    stickyRef.current = false;
    setItem(null);
  }, [clearTimer]);

  const consumeHeldClick = useCallback(() => {
    if (heldRef.current) {
      heldRef.current = false;
      return true;
    }
    return false;
  }, []);

  const bindInspect = useCallback(
    (getItem: () => InspectableItem | null) => ({
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button === 2) return;
        clearTimer();
        heldRef.current = false;
        stickyRef.current = false;
        timerRef.current = window.setTimeout(() => {
          const resolved = getItem();
          if (resolved) {
            heldRef.current = true;
            stickyRef.current = false;
            setItem(resolved);
          }
        }, 280);
      },
      onPointerUp: () => {
        clearTimer();
        if (!stickyRef.current) {
          setItem(null);
        }
      },
      onPointerLeave: () => {
        clearTimer();
        if (!stickyRef.current) {
          setItem(null);
        }
      },
      onPointerCancel: () => {
        clearTimer();
        if (!stickyRef.current) {
          setItem(null);
        }
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        clearTimer();
        const resolved = getItem();
        if (resolved) {
          stickyRef.current = true;
          setItem(resolved);
        }
      },
    }),
    [clearTimer]
  );

  return { inspectedItem: item, bindInspect, dismissInspect: dismiss, consumeHeldClick };
}

interface ItemInspectTooltipProps {
  item: InspectableItem | null;
  onClose?: () => void;
}

export const ItemInspectTooltip: React.FC<ItemInspectTooltipProps> = ({ item, onClose }) => {
  if (!item) return null;
  const rm = RARITY_META[item.rarity];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 bg-black/35"
      role="tooltip"
      aria-live="polite"
    >
      <div
        className="pointer-events-auto w-full max-w-[290px] rounded-xl border-2 bg-[#140f0b]/98 p-3 shadow-[0_18px_48px_rgba(0,0,0,0.95)] text-stone-100"
        style={{
          borderColor: rm.borderColor,
          boxShadow: `0 16px 40px rgba(0,0,0,0.92), inset 0 0 18px ${rm.borderColor}28`,
        }}
        onClick={onClose}
      >
        <div className="flex items-start gap-2.5">
          <div
            className="w-11 h-11 rounded-lg border-2 bg-[#1d150f] flex items-center justify-center shrink-0"
            style={{ borderColor: rm.borderColor }}
          >
            {item.slot ? (
              <InventorySlotArtIcon slot={item.slot} size={30} />
            ) : item.artKind ? (
              <ItemArtIcon kind={item.artKind} rarity={item.rarity} size={30} />
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <strong className="text-xs font-serif font-black text-amber-100 leading-tight">
                {item.name}
              </strong>
              <span
                className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded shrink-0"
                style={{ color: rm.textColor, backgroundColor: rm.badgeBg }}
              >
                {rm.label}
              </span>
            </div>
            <div className="text-[10px] text-stone-400 mt-0.5">{item.subtitle}</div>
          </div>
        </div>

        <p className="mt-2 text-[11px] leading-snug text-stone-200 border-t border-[#453322] pt-2">
          {item.description}
        </p>

        {item.stats.length > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-1">
            {item.stats.map((st) => (
              <div
                key={st.label}
                className="flex items-center justify-between px-2 py-1 rounded bg-[#1d1510] border border-[#3d2d1f] text-[10px]"
              >
                <span className="text-stone-400 font-semibold">{st.label}</span>
                <span className="font-mono font-black" style={{ color: st.color || '#fde68a' }}>
                  {st.value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-1.5 text-[9px] text-stone-500 text-center">
          Suelta para cerrar
        </div>
      </div>
    </div>
  );
};

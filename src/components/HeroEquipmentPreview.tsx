import React, { useState, useEffect } from 'react';
import { PlayerStats } from '../game/types';
import { SWORDS_DATABASE } from '../game/rules';
import { getSwordRarity, ItemRarity, RARITY_META } from '../game/progression';
import { getEquippedArmorPieces, getWeaponSilhouette } from '../game/equipmentData';
import { getHeroSkinById } from '../game/skins';
import { ItemArtIcon } from './ItemArtIcon';

interface HeroEquipmentPreviewProps {
  stats: PlayerStats;
  compact?: boolean;
}

const RARITY_RANK: Record<ItemRarity, number> = {
  comun: 1,
  raro: 2,
  epico: 3,
  legendario: 4,
  supremo: 5,
};

export const HeroEquipmentPreview: React.FC<HeroEquipmentPreviewProps> = ({ stats, compact = false }) => {
  const armor = getEquippedArmorPieces(stats);
  const sword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const weaponShape = getWeaponSilhouette(sword);
  const swordRarity = getSwordRarity(sword);
  const activeSkin = getHeroSkinById(stats.appearance?.skinId || 'classic');

  const [showcaseError, setShowcaseError] = useState(false);
  const [skinBadgeError, setSkinBadgeError] = useState(false);

  useEffect(() => {
    setSkinBadgeError(false);
  }, [activeSkin.portraitUrl]);

  const equippedPieces = [armor.helmet, armor.chest, armor.gloves, armor.legs, armor.boots].filter(Boolean);
  const equippedCount = equippedPieces.length;

  let topRarity: ItemRarity = swordRarity;
  for (const p of equippedPieces) {
    if (p && RARITY_RANK[p.rarity] > RARITY_RANK[topRarity]) {
      topRarity = p.rarity;
    }
  }
  const auraMeta = RARITY_META[topRarity];

  return (
    <div
      className={`relative w-full rounded-xl border border-[#6e4f31] bg-[#140f0b] overflow-hidden flex flex-col justify-between shadow-[inset_0_0_24px_rgba(0,0,0,0.85)] ${
        compact ? 'h-[154px] sm:h-[176px] lg:h-[224px]' : 'h-52 sm:h-60 lg:h-68'
      }`}
    >
      {/* Full-bleed AI Fantasy Showcase Hero Art */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#120d0a]">
        {!showcaseError ? (
          <img
            src="/assets/ai/hero_imperial_showcase.jpg"
            alt={activeSkin.name}
            draggable={false}
            onError={() => setShowcaseError(true)}
            className="w-full h-full object-cover object-top select-none"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#211812] to-[#110c09] text-amber-200/80 gap-1">
            <span className="text-4xl">{activeSkin.icon}</span>
            <span className="text-[10px] font-serif uppercase tracking-wider">{activeSkin.name}</span>
          </div>
        )}

        {/* Chiaroscuro vignette & rarity pedestal aura */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 82%, ${auraMeta.borderColor}33 0%, rgba(17,12,9,0.18) 46%, rgba(12,9,7,0.78) 100%)`,
          }}
        />

        {/* Top-left: Equipped Skin Portrait + Role Chip */}
        <div className="absolute top-1.5 left-1.5 z-10 flex items-center gap-1.5 bg-black/80 border border-[#7c5b34] rounded-lg p-0.5 pr-1.5 shadow-md max-w-[66%]">
          <div
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md overflow-hidden border shrink-0 bg-[#1a130e] flex items-center justify-center text-xs"
            style={{ borderColor: activeSkin.accentColor }}
          >
            {!skinBadgeError ? (
              <img
                src={activeSkin.portraitUrl}
                alt={activeSkin.name}
                draggable={false}
                onError={() => setSkinBadgeError(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <span>{activeSkin.icon}</span>
            )}
          </div>
          <span className="text-[8.5px] font-serif font-bold text-amber-100 truncate">
            {activeSkin.name}
          </span>
        </div>

        {/* Top-right: Armor Pieces Count */}
        <div
          className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-black/80 border text-[8.5px] font-mono font-black flex items-center gap-1 shadow"
          style={{ borderColor: auraMeta.borderColor, color: auraMeta.textColor }}
          title="Piezas de armadura equipadas (5 máximo)"
        >
          <span>🛡️</span>
          <span>{equippedCount}/5</span>
        </div>

        {/* Bottom-right: Wielded Weapon AI Art Overlay */}
        <div
          className="absolute bottom-1.5 right-1.5 z-10 rounded-lg bg-black/85 p-0.5 shadow-lg border"
          style={{ borderColor: RARITY_META[swordRarity].borderColor }}
          title={`Arma equipada: ${sword.name}`}
        >
          <ItemArtIcon
            kind={weaponShape}
            rarity={swordRarity}
            size={compact ? 26 : 32}
            glowColor={sword.bladeColor}
          />
        </div>

        {/* Bottom-left: 5 micro armor slot pips */}
        <div className="absolute bottom-1.5 left-1.5 z-10 flex items-center gap-0.5 bg-black/80 border border-[#5a422b]/80 rounded px-1 py-0.5">
          {(['helmet', 'chest', 'gloves', 'legs', 'boots'] as const).map((slotKey) => {
            const p = armor[slotKey];
            const col = p ? RARITY_META[p.rarity].borderColor : '#3f3226';
            return (
              <span
                key={slotKey}
                className="w-2 h-2 rounded-xs border border-black/80"
                style={{ backgroundColor: col }}
                title={p ? p.name : `Ranura ${slotKey} vacía`}
              />
            );
          })}
        </div>
      </div>

      {/* Active Weapon Footer (non-overlapping) */}
      <div className="relative z-10 w-full flex items-center justify-between gap-1 text-[8.5px] font-mono px-1.5 py-1 bg-[#140e0a] border-t border-[#5a422b] text-amber-200/95 shrink-0">
        <span className="truncate font-semibold">{sword.name}</span>
        <span className="shrink-0 font-bold" style={{ color: auraMeta.textColor }}>
          {equippedCount > 0 ? auraMeta.label : 'Base'}
        </span>
      </div>
    </div>
  );
};

import React from 'react';
import { PlayerStats } from '../game/types';
import { SWORDS_DATABASE } from '../game/rules';
import { RARITY_META } from '../game/progression';
import { getEquippedArmorPieces, getWeaponSilhouette } from '../game/equipmentData';

interface HeroEquipmentPreviewProps {
  stats: PlayerStats;
  compact?: boolean;
}

export const HeroEquipmentPreview: React.FC<HeroEquipmentPreviewProps> = ({ stats, compact = false }) => {
  const armor = getEquippedArmorPieces(stats);
  const sword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const weaponShape = getWeaponSilhouette(sword);

  // Use weathered medieval palette by default so unarmored hero blends with the dark-bronze RPG aesthetic
  const skinColor = '#c99b7c';
  const skinShadow = '#9a6e52';
  const hoodColor = '#2a221d';
  const tunicColor = '#322922';
  const pantsColor = '#231d19';

  const colorForPiece = (slot: 'helmet' | 'chest' | 'gloves' | 'legs' | 'boots', fallback: string) => {
    const p = armor[slot];
    if (!p) return fallback;
    if (p.rarity === 'supremo') return '#cbd5e1';
    if (p.rarity === 'legendario') return '#9c6829';
    if (p.rarity === 'epico') return '#6432b8';
    if (p.rarity === 'raro') return '#3d5673';
    return '#5c4d40';
  };

  const trimForPiece = (slot: 'helmet' | 'chest' | 'gloves' | 'legs' | 'boots', fallback: string) => {
    const p = armor[slot];
    if (!p) return fallback;
    return RARITY_META[p.rarity].borderColor;
  };

  const helmCol = colorForPiece('helmet', hoodColor);
  const chestCol = colorForPiece('chest', tunicColor);
  const gloveCol = colorForPiece('gloves', '#4d392b');
  const legCol = colorForPiece('legs', pantsColor);
  const bootCol = colorForPiece('boots', '#38261a');

  const hasHelmet = Boolean(armor.helmet);
  const hasChest = Boolean(armor.chest);

  return (
    <div
      className={`relative w-full rounded-xl border border-[#5a422b] bg-gradient-to-b from-[#17120e] via-[#1b140f] to-[#110c09] overflow-hidden flex flex-col items-center justify-between p-1.5 ${
        compact ? 'h-[154px] sm:h-[176px] lg:h-[224px]' : 'h-52 sm:h-60 lg:h-68'
      }`}
    >
      {/* Subtle stone shrine backdrop & warm pedestal glow */}
      <div
        className="absolute inset-x-0 bottom-5 h-16 opacity-70 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(217,119,6,0.24) 0%, rgba(17,12,9,0) 70%)',
        }}
      />

      <div className="flex-1 min-h-0 w-full flex items-center justify-center relative z-10">
        <svg
          viewBox="0 0 180 212"
          className={
            compact
              ? 'h-full max-h-[126px] sm:max-h-[146px] lg:max-h-[188px] w-auto'
              : 'w-40 h-44 sm:w-44 sm:h-48'
          }
          aria-label="Vista del personaje"
        >
          <defs>
            <linearGradient id="heroCloakGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#261d17" />
              <stop offset="100%" stopColor="#120d0a" />
            </linearGradient>
            <linearGradient id="heroTorsoShade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
            </linearGradient>
          </defs>

          {/* Rune Stone Plinth */}
          <ellipse cx="90" cy="190" rx="54" ry="12" fill="#251d17" stroke="#7a5b34" strokeWidth="1.6" />
          <ellipse cx="90" cy="188" rx="42" ry="8" fill="#18120e" stroke="#d97706" strokeWidth="0.9" strokeDasharray="4 4" />

          {/* Layered Traveler Cloak */}
          <path d="M58 66 L122 66 L132 162 L106 156 L90 164 L74 156 L48 162 Z" fill="url(#heroCloakGrad)" stroke="#140f0c" strokeWidth="1.2" />

          {/* Boots */}
          <path d="M67 156 L83 156 L81 184 L61 184 Z" fill={bootCol} stroke="#140e09" strokeWidth="1.4" />
          <path d="M97 156 L113 156 L119 184 L99 184 Z" fill={bootCol} stroke="#140e09" strokeWidth="1.4" />
          <line x1="66" y1="165" x2="82" y2="165" stroke={trimForPiece('boots', '#7c5c3e')} strokeWidth="1.5" />
          <line x1="98" y1="165" x2="114" y2="165" stroke={trimForPiece('boots', '#7c5c3e')} strokeWidth="1.5" />

          {/* Legs / Greaves */}
          <path d="M68 122 L85 122 L83 160 L67 160 Z" fill={legCol} stroke="#140e09" strokeWidth="1.3" />
          <path d="M95 122 L112 122 L113 160 L97 160 Z" fill={legCol} stroke="#140e09" strokeWidth="1.3" />
          <path d="M72 137 L81 137 L79 146 L74 146 Z" fill={armor.legs ? '#475569' : '#3a2d23'} stroke={trimForPiece('legs', '#7c5c3e')} strokeWidth="1.1" />
          <path d="M99 137 L108 137 L106 146 L101 146 Z" fill={armor.legs ? '#475569' : '#3a2d23'} stroke={trimForPiece('legs', '#7c5c3e')} strokeWidth="1.1" />

          {/* Tattered Leather Waist Fauld */}
          <path d="M67 120 L113 120 L116 138 L98 133 L90 140 L82 133 L64 138 Z" fill="#2d2118" stroke="#17100b" strokeWidth="1.2" />

          {/* Equipped Weapon Held Ready in Right Hand */}
          <g transform="translate(34, 102) rotate(-28)">
            {weaponShape === 'axe' ? (
              <>
                <rect x="18" y="-36" width="5" height="66" rx="1.5" fill="#6b3e1b" stroke="#140e0b" strokeWidth="1.1" />
                <path d="M22 -32 L44 -38 L40 -11 L22 -17 Z" fill={sword.bladeColor} stroke="#0f172a" strokeWidth="1.3" />
              </>
            ) : (
              <>
                <polygon
                  points="19,-44 25,-44 26,18 18,18"
                  fill={sword.bladeColor}
                  stroke="#0f172a"
                  strokeWidth="1.2"
                />
                <rect x="12" y="18" width="20" height="4.5" rx="1.2" fill="#b45309" stroke="#140e0b" strokeWidth="1" />
                <rect x="19.5" y="22.5" width="5" height="11" rx="1" fill="#4e311c" />
              </>
            )}
          </g>

          {/* Torso & Cross-Strap Harness */}
          <path
            d="M60 66 L120 66 L114 122 L66 122 Z"
            fill={chestCol}
            stroke={hasChest ? trimForPiece('chest', '#78553a') : '#1c140f'}
            strokeWidth="1.6"
          />
          <path d="M60 66 L120 66 L114 122 L66 122 Z" fill="url(#heroTorsoShade)" />
          {/* Leather Chest Strap */}
          <path d="M68 68 L112 114" stroke="#4a3322" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M68 68 L112 114" stroke="#8c6239" strokeWidth="1.2" strokeDasharray="3 5" />

          {/* Pauldrons */}
          <path
            d="M49 74 Q55 60 71 67 L68 82 Q55 83 49 74 Z"
            fill={hasChest ? chestCol : '#3e2d21'}
            stroke={trimForPiece('chest', '#7c5c3e')}
            strokeWidth="1.4"
          />
          <path
            d="M131 74 Q125 60 109 67 L112 82 Q125 83 131 74 Z"
            fill={hasChest ? chestCol : '#3e2d21'}
            stroke={trimForPiece('chest', '#7c5c3e')}
            strokeWidth="1.4"
          />
          {hasChest && (
            <path d="M73 78 L90 93 L107 78" fill="none" stroke={trimForPiece('chest', '#e2e8f0')} strokeWidth="1.8" />
          )}

          {/* Belt + Bronze Buckle */}
          <rect x="65" y="113" width="50" height="9" rx="2" fill="#2e1d14" stroke="#140e0b" strokeWidth="1.1" />
          <rect x="85" y="112" width="10" height="11" rx="1.5" fill="#d97706" stroke="#451a03" strokeWidth="1" />

          {/* Arms + Bracers / Gloves */}
          <path d="M51 78 L64 78 L62 108 L49 108 Z" fill={chestCol} stroke="#140e0b" strokeWidth="1.2" />
          <path d="M116 78 L129 78 L131 108 L118 108 Z" fill={chestCol} stroke="#140e0b" strokeWidth="1.2" />
          <rect
            x="48"
            y="104"
            width="15"
            height="16"
            rx="3"
            fill={gloveCol}
            stroke={trimForPiece('gloves', '#7c5c3e')}
            strokeWidth="1.3"
          />
          <rect
            x="117"
            y="104"
            width="15"
            height="16"
            rx="3"
            fill={gloveCol}
            stroke={trimForPiece('gloves', '#7c5c3e')}
            strokeWidth="1.3"
          />

          {/* Neck & Chiseled Head + Helmet or Ranger Hood */}
          <rect x="84" y="59" width="12" height="10" fill={skinShadow} />
          <path d="M77 40 L103 40 L101 57 L90 64 L79 57 Z" fill={skinColor} stroke="#2a1c15" strokeWidth="1.2" />

          {hasHelmet ? (
            <g>
              <path
                d="M72 48 Q72 23 90 23 Q108 23 108 48 L104 61 L94 57 L90 62 L86 57 L76 61 Z"
                fill={helmCol}
                stroke={trimForPiece('helmet', '#cbd5e1')}
                strokeWidth="1.5"
              />
              <path d="M74 34 Q63 22 68 14 Q74 22 79 29 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
              <path d="M106 34 Q117 22 112 14 Q106 22 101 29 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
              <line x1="79" y1="45" x2="87" y2="47" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="101" y1="45" x2="93" y2="47" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <path
                d="M71 52 Q70 22 90 21 Q110 22 109 52 L104 60 L101 44 L90 36 L79 44 L76 60 Z"
                fill={hoodColor}
                stroke="#140e0b"
                strokeWidth="1.3"
              />
              <path d="M77 37 Q90 32 103 37 L101 44 Q90 40 79 44 Z" fill="#17110d" opacity="0.72" />
              <line x1="81" y1="44" x2="87" y2="45.5" stroke="#231812" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="99" y1="44" x2="93" y2="45.5" stroke="#231812" strokeWidth="1.6" strokeLinecap="round" />
              <rect x="82.5" y="46.2" width="3.5" height="2" rx="0.8" fill="#1e1b18" />
              <rect x="94" y="46.2" width="3.5" height="2" rx="0.8" fill="#1e1b18" />
              <path d="M79 52 L90 56 L101 52 L99 61 L90 66 L81 61 Z" fill="#2e2119" />
            </g>
          )}
        </svg>
      </div>

      {/* Active Weapon Badge (non-overlapping footer) */}
      <div className="relative z-10 w-full flex items-center justify-between gap-1 text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-black/70 border border-[#5a422b]/70 text-amber-200/90 shrink-0">
        <span className="truncate">{sword.name}</span>
        <span className="text-emerald-300 shrink-0">
          {armor.helmet || armor.chest ? 'Armadura' : 'Base'}
        </span>
      </div>
    </div>
  );
};

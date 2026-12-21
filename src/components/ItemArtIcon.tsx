import React from 'react';
import type { ArmorSlot, FlaskShape, WeaponSilhouette } from '../game/equipmentData';
import type { ItemRarity } from '../game/progression';

export type ArtKind =
  | WeaponSilhouette
  | 'pickaxe'
  | 'fishing_rod'
  | ArmorSlot
  | 'potion'
  | 'furnace'
  | 'carpentry_bench'
  | 'recycler'
  | 'repair_bench';

interface ItemArtIconProps {
  kind: ArtKind;
  rarity?: ItemRarity;
  size?: number;
  flaskShape?: FlaskShape;
  liquidColor?: string;
  glowColor?: string;
  className?: string;
}

const RARITY_PALETTE: Record<
  ItemRarity,
  { main: string; light: string; dark: string; trim: string; accent: string; glow: string }
> = {
  comun: {
    main: '#94a3b8',
    light: '#e2e8f0',
    dark: '#475569',
    trim: '#78553a',
    accent: '#cbd5e1',
    glow: 'none',
  },
  raro: {
    main: '#475569',
    light: '#cbd5e1',
    dark: '#1e293b',
    trim: '#d4a373',
    accent: '#60a5fa',
    glow: '#3b82f6',
  },
  epico: {
    main: '#7c3aed',
    light: '#d8b4fe',
    dark: '#3b0764',
    trim: '#e9c46a',
    accent: '#38bdf8',
    glow: '#a855f7',
  },
  legendario: {
    main: '#3f322c',
    light: '#fdba74',
    dark: '#1c1411',
    trim: '#c2571a',
    accent: '#f97316',
    glow: '#f97316',
  },
  supremo: {
    main: '#e2e8f0',
    light: '#ffffff',
    dark: '#64748b',
    trim: '#eab308',
    accent: '#38bdf8',
    glow: '#7dd3fc',
  },
};

export const ItemArtIcon: React.FC<ItemArtIconProps> = ({
  kind,
  rarity = 'comun',
  size = 40,
  flaskShape = 'round',
  liquidColor = '#ef4444',
  glowColor,
  className = '',
}) => {
  const p = RARITY_PALETTE[rarity];
  const uid = React.useId().replace(/:/g, '');
  const activeGlow = glowColor || p.glow;
  const hasGlow = activeGlow !== 'none';
  const dropStyle: React.CSSProperties = hasGlow
    ? { filter: `drop-shadow(0 0 5px ${activeGlow}88)` }
    : {};

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      style={dropStyle}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`m_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="52%" stopColor={p.main} />
          <stop offset="100%" stopColor={p.dark} />
        </linearGradient>
        <linearGradient id={`l_${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={glowColor || liquidColor} />
          <stop offset="100%" stopColor={liquidColor} />
        </linearGradient>
      </defs>

      {/* --- WEAPONS --- */}
      {kind === 'sword' && (
        <g>
          {rarity === 'supremo' && (
            <ellipse cx="26" cy="20" rx="14" ry="5" transform="rotate(-45 26 20)" fill="none" stroke="#fef08a" strokeWidth="1.2" opacity="0.85" />
          )}
          <path d="M16 30 L38 8 L41 7 L40 10 L18 32 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1" />
          <line x1="20" y1="28" x2="36" y2="12" stroke={p.accent} strokeWidth={rarity === 'comun' ? 0.9 : 1.7} opacity="0.9" />
          {rarity === 'legendario' && (
            <path d="M23 25 L26 21 L29 22 L33 15" fill="none" stroke="#fde047" strokeWidth="1.4" />
          )}
          <path
            d={rarity === 'epico' || rarity === 'legendario' ? 'M11 23 L17 29 L23 35 L19 37 L14 31 L9 26 Z' : 'M12 24 L24 36 L21 38 L10 27 Z'}
            fill={p.trim}
            stroke="#1e1b18"
            strokeWidth="1"
          />
          <rect x="8" y="34" width="10" height="4" rx="1" transform="rotate(-45 13 36)" fill="#5c3a21" />
          <circle cx="8" cy="40" r="2.6" fill={p.accent} stroke="#1e1b18" strokeWidth="0.9" />
        </g>
      )}

      {kind === 'axe' && (
        <g>
          {rarity === 'supremo' && (
            <ellipse cx="28" cy="18" rx="13" ry="5" transform="rotate(-40 28 18)" fill="none" stroke="#fef08a" strokeWidth="1.2" opacity="0.85" />
          )}
          <line x1="10" y1="40" x2="36" y2="11" stroke="#6b4423" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M25 14 Q36 6 42 18 Q36 27 27 22 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          {(rarity === 'epico' || rarity === 'legendario' || rarity === 'supremo') && (
            <path d="M23 16 Q12 10 8 22 Q15 29 25 23 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          )}
          <path d="M31 12 L37 18" stroke={p.accent} strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
          <circle cx="28" cy="19" r="2.8" fill={p.trim} stroke="#1e1b18" strokeWidth="0.9" />
        </g>
      )}

      {kind === 'hammer' && (
        <g>
          {rarity === 'supremo' && (
            <ellipse cx="30" cy="16" rx="12" ry="4.5" transform="rotate(-38 30 16)" fill="none" stroke="#fef08a" strokeWidth="1.2" opacity="0.85" />
          )}
          <line x1="11" y1="40" x2="33" y2="14" stroke="#6b4423" strokeWidth="4.2" strokeLinecap="round" />
          <rect x="20" y="7" width="22" height="14" rx="2.5" transform="rotate(42 31 14)" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <circle cx="31" cy="14" r="3.4" fill={p.accent} opacity="0.9" />
          {rarity === 'legendario' && <path d="M26 9 L28 4 M38 18 L43 17" stroke="#fb923c" strokeWidth="1.8" strokeLinecap="round" />}
        </g>
      )}

      {kind === 'daggers' && (
        <g>
          <path d="M13 33 Q24 14 39 9 Q35 23 19 36 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M21 26 L33 14" stroke={p.accent} strokeWidth="1.4" />
          <path d="M12 29 L21 38" stroke={p.trim} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="10" y1="39" x2="16" y2="33" stroke="#5c3a21" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {kind === 'spear' && (
        <g>
          {rarity === 'supremo' && (
            <ellipse cx="32" cy="15" rx="11" ry="4" transform="rotate(-45 32 15)" fill="none" stroke="#fef08a" strokeWidth="1.2" opacity="0.85" />
          )}
          <line x1="8" y1="41" x2="31" y2="18" stroke="#6b4423" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M27 19 L42 6 L34 25 L31 20 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M31 19 L39 9" stroke={p.accent} strokeWidth="1.4" />
          <circle cx="29" cy="20" r="2.2" fill={p.trim} />
        </g>
      )}

      {/* --- TOOLS --- */}
      {kind === 'pickaxe' && (
        <g>
          <line x1="12" y1="40" x2="34" y2="14" stroke="#6b4423" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 10 Q32 4 42 22 L37 23 Q30 12 21 15 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M24 12 L36 18" stroke={p.accent} strokeWidth="1.2" opacity="0.85" />
        </g>
      )}

      {kind === 'fishing_rod' && (
        <g>
          <path d="M10 40 Q20 20 38 9" fill="none" stroke={p.trim} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M38 9 L38 29" fill="none" stroke="#cbd5e1" strokeWidth="1.1" strokeDasharray="2 1" />
          <circle cx="38" cy="31" r="2.5" fill={p.accent} />
          <circle cx="16" cy="30" r="3" fill={p.main} stroke="#0f172a" strokeWidth="0.9" />
        </g>
      )}

      {/* --- 5-PIECE ARMOR --- */}
      {kind === 'helmet' && (
        <g>
          {(rarity === 'raro' || rarity === 'epico' || rarity === 'supremo') && (
            <>
              <path d="M14 22 L6 8 L16 14 Z" fill={rarity === 'supremo' ? p.accent : p.main} stroke="#0f172a" strokeWidth="0.9" />
              <path d="M34 22 L42 8 L32 14 Z" fill={rarity === 'supremo' ? p.accent : p.main} stroke="#0f172a" strokeWidth="0.9" />
            </>
          )}
          {rarity === 'legendario' && (
            <>
              <path d="M15 16 Q7 6 12 4 Q16 10 19 14 Z" fill="#c2571a" stroke="#0f172a" strokeWidth="0.9" />
              <path d="M33 16 Q41 6 36 4 Q32 10 29 14 Z" fill="#c2571a" stroke="#0f172a" strokeWidth="0.9" />
            </>
          )}
          <path d="M14 20 Q24 9 34 20 L35 34 L27 38 L24 30 L21 38 L13 34 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M18 24 L23 26 L21 28 L18 26 Z M30 24 L25 26 L27 28 L30 26 Z" fill={p.accent} />
          <path d="M24 12 L24 28" stroke={p.trim} strokeWidth="2" />
        </g>
      )}

      {kind === 'chest' && (
        <g>
          <path d="M9 13 L18 10 L30 10 L39 13 L42 22 L35 23 L33 38 L15 38 L13 23 L6 22 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M16 15 L32 15 L30 33 L24 36 L18 33 Z" fill="none" stroke={p.trim} strokeWidth="1.5" />
          <polygon points="24,18 28,23 24,28 20,23" fill={p.accent} stroke="#0f172a" strokeWidth="0.8" />
          <rect x="15" y="34" width="18" height="4" rx="1" fill="#5c3a21" />
        </g>
      )}

      {kind === 'gloves' && (
        <g>
          <path d="M14 35 L14 20 Q14 13 20 13 L21 20 L23 11 L27 11 L27 19 L30 13 L33 15 L32 23 L35 20 L36 24 L31 35 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <rect x="14" y="29" width="17" height="5" rx="1" fill={p.trim} />
          <circle cx="23" cy="24" r="2.2" fill={p.accent} />
        </g>
      )}

      {kind === 'legs' && (
        <g>
          <path d="M13 10 L23 10 L22 39 L15 39 L14 23 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M25 10 L35 10 L34 23 L33 39 L26 39 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <polygon points="18,20 22,23 18,26 14,23" fill={p.accent} />
          <polygon points="30,20 34,23 30,26 26,23" fill={p.accent} />
        </g>
      )}

      {kind === 'boots' && (
        <g>
          <path d="M11 11 L22 11 L22 30 L27 33 L27 38 L10 38 L10 31 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <path d="M27 11 L37 11 L38 31 L38 38 L29 38 L29 33 L27 30 Z" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.1" />
          <rect x="11" y="18" width="11" height="3" fill={p.trim} />
          <rect x="27" y="18" width="11" height="3" fill={p.trim} />
          <rect x="10" y="36" width="17" height="2.4" fill={p.accent} />
        </g>
      )}

      {/* --- POTIONS & ELIXIRS --- */}
      {kind === 'potion' && (
        <g>
          <rect x="20" y="7" width="8" height="5" rx="1" fill="#8b5a2b" stroke="#2c1810" strokeWidth="0.9" />
          <rect x="18" y="11" width="12" height="3.2" rx="1" fill="#cbd5e1" stroke="#334155" strokeWidth="0.9" />
          {flaskShape === 'diamond' && (
            <>
              <polygon points="24,14 38,26 24,41 10,26" fill="#0f172a" opacity="0.35" stroke="#e2e8f0" strokeWidth="1.3" />
              <polygon points="14,27 34,27 24,39" fill={`url(#l_${uid})`} />
            </>
          )}
          {flaskShape === 'triangle' && (
            <>
              <polygon points="21,14 27,14 38,39 10,39" fill="#1e293b" opacity="0.4" stroke="#e2e8f0" strokeWidth="1.3" />
              <polygon points="16,27 32,27 36,38 12,38" fill={`url(#l_${uid})`} />
            </>
          )}
          {flaskShape === 'spiked_fire' && (
            <>
              <path d="M19 14 L29 14 L32 21 L40 24 L35 30 L34 39 L14 39 L13 30 L8 24 L16 21 Z" fill="#1e293b" opacity="0.42" stroke="#fed7aa" strokeWidth="1.2" />
              <path d="M15 26 L33 26 L33 38 L15 38 Z" fill={`url(#l_${uid})`} />
            </>
          )}
          {flaskShape === 'horned' && (
            <>
              <path d="M14 14 Q9 10 11 19 L14 23 Z M34 14 Q39 10 37 19 L34 23 Z" fill="#f59e0b" />
              <circle cx="24" cy="29" r="12" fill="#1e293b" opacity="0.4" stroke="#e2e8f0" strokeWidth="1.3" />
              <path d="M13 29 A11 11 0 0 0 35 29 Z" fill={`url(#l_${uid})`} />
            </>
          )}
          {flaskShape === 'tall_vial' && (
            <>
              <rect x="17" y="14" width="14" height="26" rx="6" fill="#1e293b" opacity="0.38" stroke="#e2e8f0" strokeWidth="1.3" />
              <rect x="18.5" y="23" width="11" height="15.5" rx="4.5" fill={`url(#l_${uid})`} />
            </>
          )}
          {flaskShape === 'curved' && (
            <>
              <path d="M19 14 L29 14 Q38 22 33 36 Q24 41 15 36 Q10 22 19 14 Z" fill="#1e293b" opacity="0.38" stroke="#e2e8f0" strokeWidth="1.3" />
              <path d="M14 27 Q24 24 34 27 Q35 34 24 38 Q13 34 14 27 Z" fill={`url(#l_${uid})`} />
            </>
          )}
          {flaskShape === 'supreme_orb' && (
            <>
              <ellipse cx="24" cy="29" rx="15" ry="6" fill="none" stroke="#fef08a" strokeWidth="1.4" opacity="0.9" />
              <circle cx="24" cy="28" r="12.5" fill="#1e293b" opacity="0.4" stroke="#fef08a" strokeWidth="1.5" />
              <circle cx="24" cy="28" r="10.2" fill={`url(#l_${uid})`} />
              <circle cx="20" cy="24" r="2.6" fill="#ffffff" opacity="0.7" />
            </>
          )}
          {(flaskShape === 'round' || !flaskShape) && (
            <>
              <circle cx="24" cy="28" r="12" fill="#1e293b" opacity="0.38" stroke="#e2e8f0" strokeWidth="1.3" />
              <path d="M13 27 A11 11 0 0 0 35 27 Z" fill={`url(#l_${uid})`} />
            </>
          )}
          <circle cx="20" cy="26" r="1.7" fill="#ffffff" opacity="0.65" />
        </g>
      )}

      {/* --- WORKSTATIONS --- */}
      {kind === 'furnace' && (
        <g>
          <rect x="8" y="18" width="24" height="22" rx="2" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          <polygon points="10,18 20,7 30,18" fill="#475569" stroke="#0f172a" strokeWidth="1.1" />
          <rect x="14" y="25" width="12" height="12" rx="2" fill="#1e1b18" />
          <path d="M16 36 Q20 26 24 36 Z" fill="#f97316" />
          <rect x="33" y="28" width="9" height="11" rx="1" fill="#8b5a2b" />
          <rect x="31" y="23" width="12" height="5" rx="1" fill="#94a3b8" />
        </g>
      )}
      {kind === 'carpentry_bench' && (
        <g>
          <rect x="6" y="20" width="36" height="6" rx="1" fill="#b45309" stroke="#2c1810" strokeWidth="1.1" />
          <rect x="9" y="26" width="5" height="14" fill="#78350f" />
          <rect x="34" y="26" width="5" height="14" fill="#78350f" />
          <rect x="14" y="15" width="16" height="5" fill="#fde68a" stroke="#78350f" strokeWidth="0.9" />
          <path d="M27 12 L40 12 L37 19 L27 19 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.9" />
        </g>
      )}
      {kind === 'recycler' && (
        <g>
          <polygon points="9,12 29,12 25,26 13,26" fill="#64748b" stroke="#0f172a" strokeWidth="1.1" />
          <rect x="7" y="26" width="26" height="13" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.1" />
          <circle cx="33" cy="23" r="6" fill="none" stroke="#eab308" strokeWidth="2.8" strokeDasharray="3 2" />
          <rect x="31" y="31" width="10" height="8" rx="1" fill="#475569" />
          <rect x="32.5" y="29.5" width="7" height="3" fill="#f97316" />
        </g>
      )}
      {kind === 'repair_bench' && (
        <g>
          <rect x="6" y="22" width="36" height="6" rx="1" fill="#92400e" stroke="#2c1810" strokeWidth="1.1" />
          <rect x="9" y="28" width="5" height="12" fill="#78350f" />
          <rect x="34" y="28" width="5" height="12" fill="#78350f" />
          <circle cx="32" cy="16" r="7" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.1" />
          <path d="M12 10 L21 10 L22 22 L11 22 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1" />
        </g>
      )}
    </svg>
  );
};

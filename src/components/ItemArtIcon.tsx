import React from 'react';
import {
  ARMOR_PIECES_DATABASE,
  ArmorSlot,
  FlaskShape,
  WeaponSilhouette,
  getWeaponSilhouette,
} from '../game/equipmentData';
import { getSwordRarity, ItemRarity } from '../game/progression';
import type { InventorySlot } from '../game/types';

export type ArtKind =
  | WeaponSilhouette
  | 'pickaxe'
  | 'fishing_rod'
  | ArmorSlot
  | 'potion'
  | 'furnace'
  | 'carpentry_bench'
  | 'recycler'
  | 'repair_bench'
  | 'artifact'
  | 'mat_wood'
  | 'mat_stone'
  | 'mat_coal'
  | 'mat_iron_ore'
  | 'mat_gold_ore'
  | 'mat_iron_ingot'
  | 'mat_planks'
  | 'mat_scrap'
  | 'mat_leather'
  | 'mat_fiber'
  | 'mat_dye_red'
  | 'mat_dye_green'
  | 'mat_dye_blue'
  | 'mat_dye_gold'
  | 'mat_dye_purple'
  | 'storage_chest'
  | 'large_chest'
  | 'royal_chest'
  | 'storage_shelf'
  | 'mat_ruby'
  | 'mat_sapphire'
  | 'mat_emerald'
  | 'mat_diamond'
  | 'mat_star'
  | 'mat_magic_essence'
  | 'mat_dream_essence'
  | 'mat_fish'
  | 'mat_boss';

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
    accent: '#ef4444',
    glow: '#ef4444',
  },
};

interface AiArtVisual {
  src: string;
  filter?: string;
}

function resolveAiArtVisual(kind: ArtKind, liquidColor: string): AiArtVisual | null {
  switch (kind) {
    case 'helmet':
      return { src: '/assets/ai/armor_helmet.jpg' };
    case 'chest':
      return { src: '/assets/ai/armor_chest.jpg' };
    case 'gloves':
      return { src: '/assets/ai/armor_gloves.jpg' };
    case 'legs':
      return { src: '/assets/ai/armor_legs.jpg' };
    case 'boots':
      return { src: '/assets/ai/armor_boots.jpg' };
    case 'sword':
    case 'daggers':
    case 'spear':
    case 'hammer':
      return { src: '/assets/ai/weapon_sword_epic.jpg' };
    case 'axe':
      return { src: '/assets/ai/tool_axe.jpg' };
    case 'pickaxe':
      return { src: '/assets/ai/tool_pickaxe.jpg' };
    case 'fishing_rod':
      return { src: '/assets/ai/tool_rod.jpg' };
    case 'storage_chest':
    case 'large_chest':
      return { src: '/assets/ai/chest_imperial.jpg' };
    case 'royal_chest':
      return { src: '/assets/ai/chest_imperial.jpg', filter: 'saturate(1.3) brightness(1.08)' };
    case 'furnace':
      return { src: '/art/furnace_base_art.jpg' };
    case 'carpentry_bench':
      return { src: '/assets/ai/station_carpentry.jpg' };
    case 'repair_bench':
      return { src: '/assets/ai/station_repair_bench.jpg' };
    case 'recycler':
      return { src: '/art/furnace_base_art.jpg', filter: 'hue-rotate(175deg) saturate(0.85) brightness(1.06)' };
    case 'storage_shelf':
      return { src: '/assets/ai/chest_imperial.jpg', filter: 'sepia(0.28) brightness(0.96)' };
    case 'mat_wood':
      return { src: '/assets/ai/mat_wood_logs.jpg' };
    case 'mat_planks':
      return { src: '/assets/ai/mat_wood_logs.jpg', filter: 'sepia(0.32) saturate(1.25) brightness(1.14)' };
    case 'mat_leather':
      return { src: '/assets/ai/mat_leather_hide.jpg' };
    case 'mat_dye_red':
      return { src: '/assets/ai/mat_dye_flask.jpg' };
    case 'mat_dye_green':
      return { src: '/assets/ai/mat_dye_flask.jpg', filter: 'hue-rotate(120deg) saturate(1.25)' };
    case 'mat_dye_blue':
      return { src: '/assets/ai/mat_dye_flask.jpg', filter: 'hue-rotate(225deg) saturate(1.3)' };
    case 'mat_dye_gold':
      return { src: '/assets/ai/mat_dye_flask.jpg', filter: 'hue-rotate(48deg) saturate(1.35) brightness(1.12)' };
    case 'mat_dye_purple':
      return { src: '/assets/ai/mat_dye_flask.jpg', filter: 'hue-rotate(285deg) saturate(1.3)' };
    case 'mat_stone':
      return { src: '/assets/ai/mat_stone_ore.jpg' };
    case 'mat_coal':
      return { src: '/assets/ai/mat_stone_ore.jpg', filter: 'brightness(0.42) contrast(1.45)' };
    case 'mat_iron_ore':
      return { src: '/assets/ai/mat_stone_ore.jpg', filter: 'saturate(0.35) brightness(1.15) contrast(1.15)' };
    case 'mat_gold_ore':
      return { src: '/assets/ai/mat_stone_ore.jpg', filter: 'sepia(0.85) saturate(2.1) hue-rotate(-8deg) brightness(1.1)' };
    case 'mat_iron_ingot':
      return { src: '/assets/ai/mat_iron_ingot.jpg' };
    case 'mat_scrap':
      return { src: '/assets/ai/mat_iron_ingot.jpg', filter: 'sepia(0.45) brightness(0.82) contrast(1.22)' };
    case 'mat_ruby':
      return { src: '/assets/ai/rune_fire.jpg' };
    case 'mat_sapphire':
      return { src: '/assets/ai/rune_ice.jpg' };
    case 'mat_emerald':
      return { src: '/assets/ai/rune_storm.jpg' };
    case 'mat_diamond':
      return { src: '/assets/ai/rune_storm.jpg', filter: 'hue-rotate(38deg) brightness(1.16)' };
    case 'mat_star':
    case 'mat_magic_essence':
    case 'mat_dream_essence':
    case 'artifact':
      return { src: '/assets/ai/rune_void.jpg' };
    case 'mat_fish':
      return { src: '/assets/ai/roasted_fish.jpg' };
    case 'mat_boss':
      return { src: '/assets/ai/boss_magma.jpg' };
    case 'potion': {
      const lc = liquidColor.toLowerCase();
      if (
        lc.includes('3b82f6') ||
        lc.includes('0ea5e9') ||
        lc.includes('38bdf8') ||
        lc.includes('60a5fa') ||
        lc.includes('06b6d4') ||
        lc.includes('2563eb') ||
        lc.includes('6366f1') ||
        lc.includes('818cf8') ||
        lc.includes('a855f7')
      ) {
        return { src: '/assets/ai/potion_mp.jpg' };
      }
      return { src: '/assets/ai/potion_hp.jpg' };
    }
    default:
      return null;
  }
}

export const ItemArtIcon: React.FC<ItemArtIconProps> = ({
  kind,
  rarity = 'comun',
  size = 40,
  flaskShape = 'round',
  liquidColor = '#ef4444',
  glowColor,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const p = RARITY_PALETTE[rarity];
  const uid = React.useId().replace(/:/g, '');
  const activeGlow = glowColor || p.glow;
  const hasGlow = activeGlow !== 'none';
  const dropStyle: React.CSSProperties = hasGlow
    ? { filter: `drop-shadow(0 0 5px ${activeGlow}88)` }
    : {};

  const aiVisual = resolveAiArtVisual(kind, liquidColor);
  const aiSrc = !imgFailed && aiVisual ? aiVisual.src : null;

  React.useEffect(() => {
    setImgFailed(false);
  }, [aiVisual?.src]);

  if (aiSrc) {
    const borderColor = hasGlow ? activeGlow : p.trim;
    return (
      <img
        src={aiSrc}
        alt={kind}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        draggable={false}
        className={`object-cover rounded-md shrink-0 select-none ${className}`}
        style={{
          width: size,
          height: size,
          border: `1.5px solid ${borderColor}`,
          boxShadow: hasGlow ? `0 0 8px ${activeGlow}66` : 'inset 0 0 4px rgba(0,0,0,0.45)',
          ...(aiVisual?.filter ? { filter: aiVisual.filter } : {}),
        }}
      />
    );
  }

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

      {/* --- ARTIFACT AMULET / RELIC --- */}
      {kind === 'artifact' && (
        <g>
          <path d="M15 9 Q24 4 33 9 L29 19 L19 19 Z" fill="none" stroke={p.trim} strokeWidth="2.2" />
          <polygon points="24,14 35,25 24,40 13,25" fill={`url(#m_${uid})`} stroke="#0f172a" strokeWidth="1.2" />
          <polygon points="24,19 30,25 24,34 18,25" fill={glowColor || p.accent} />
          <circle cx="24" cy="25" r="2.2" fill="#ffffff" opacity="0.85" />
        </g>
      )}

      {/* --- POTIONS & ELIXIRS (distinct silhouettes & liquids) --- */}
      {kind === 'potion' && (
        <g>
          <rect x="20" y="7" width="8" height="5" rx="1" fill="#8b5a2b" stroke="#2c1810" strokeWidth="0.9" />
          <rect x="18" y="11" width="12" height="3.2" rx="1" fill="#cbd5e1" stroke="#334155" strokeWidth="0.9" />
          {flaskShape === 'diamond' && (
            <>
              <polygon points="24,14 38,26 24,41 10,26" fill="#0f172a" opacity="0.38" stroke="#e2e8f0" strokeWidth="1.3" />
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
              <rect x="17" y="14" width="14" height="26" rx="6" fill="#1e293b" opacity="0.42" stroke="#e2e8f0" strokeWidth="1.3" />
              <rect x="18.5" y="23" width="11" height="15.5" rx="4.5" fill={`url(#l_${uid})`} />
            </>
          )}
          {flaskShape === 'curved' && (
            <>
              <path d="M19 14 L29 14 Q38 22 33 36 Q24 41 15 36 Q10 22 19 14 Z" fill="#1e293b" opacity="0.4" stroke="#e2e8f0" strokeWidth="1.3" />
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
              <circle cx="24" cy="28" r="12" fill="#1e293b" opacity="0.4" stroke="#e2e8f0" strokeWidth="1.3" />
              <path d="M13 27 A11 11 0 0 0 35 27 Z" fill={`url(#l_${uid})`} />
            </>
          )}
          <circle cx="20" cy="26" r="1.7" fill="#ffffff" opacity="0.65" />
        </g>
      )}

      {/* --- STACKABLE RESOURCES & MATERIALS --- */}
      {kind === 'mat_wood' && (
        <g>
          <rect x="8" y="26" width="28" height="10" rx="4" fill="#7c4a21" stroke="#2c1810" strokeWidth="1.1" />
          <ellipse cx="36" cy="31" rx="3.5" ry="5" fill="#d4a373" stroke="#2c1810" strokeWidth="1" />
          <rect x="12" y="16" width="26" height="10" rx="4" fill="#925828" stroke="#2c1810" strokeWidth="1.1" />
          <ellipse cx="38" cy="21" rx="3.5" ry="5" fill="#e6be8a" stroke="#2c1810" strokeWidth="1" />
          <circle cx="38" cy="21" r="1.5" fill="#925828" />
        </g>
      )}
      {kind === 'mat_stone' && (
        <g>
          <polygon points="10,36 7,22 18,12 33,13 41,24 37,37" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          <polygon points="18,12 33,13 28,25 14,22" fill="#94a3b8" />
          <polygon points="28,25 41,24 37,37 22,36" fill="#475569" />
          <line x1="15" y1="26" x2="25" y2="31" stroke="#cbd5e1" strokeWidth="1.1" />
        </g>
      )}
      {kind === 'mat_coal' && (
        <g>
          <polygon points="11,36 8,24 17,12 30,11 40,21 36,36" fill="#18181b" stroke="#09090b" strokeWidth="1.2" />
          <polygon points="17,12 30,11 26,23 14,23" fill="#3f3f46" />
          <path d="M18 28 L25 23 L32 29" fill="none" stroke="#f97316" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="29" cy="18" r="1.8" fill="#fb923c" />
        </g>
      )}
      {kind === 'mat_iron_ore' && (
        <g>
          <polygon points="9,36 8,22 18,12 34,13 40,26 35,37" fill="#57534e" stroke="#1c1917" strokeWidth="1.2" />
          <polygon points="15,20 22,16 25,22 19,26" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
          <polygon points="27,25 35,23 34,31 27,32" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
          <polygon points="20,28 24,33 15,34" fill="#94a3b8" />
        </g>
      )}
      {kind === 'mat_gold_ore' && (
        <g>
          <polygon points="9,36 8,22 18,12 34,13 40,26 35,37" fill="#57534e" stroke="#1c1917" strokeWidth="1.2" />
          <polygon points="15,19 23,15 26,22 18,26" fill="#facc15" stroke="#92400e" strokeWidth="0.8" />
          <polygon points="27,24 36,22 35,31 26,32" fill="#fde047" stroke="#92400e" strokeWidth="0.8" />
          <circle cx="21" cy="31" r="2.2" fill="#f59e0b" />
        </g>
      )}
      {kind === 'mat_iron_ingot' && (
        <g>
          <polygon points="8,31 15,21 38,21 41,31 35,38 11,38" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          <polygon points="15,21 38,21 33,28 11,28" fill="#e2e8f0" />
          <polygon points="11,28 33,28 35,38 11,38" fill="#94a3b8" />
          <polygon points="14,17 20,10 38,10 34,17" fill="#cbd5e1" stroke="#334155" strokeWidth="0.9" />
        </g>
      )}
      {kind === 'mat_planks' && (
        <g>
          <rect x="8" y="27" width="32" height="9" rx="1.5" fill="#b45309" stroke="#2c1810" strokeWidth="1.1" />
          <rect x="10" y="14" width="30" height="9" rx="1.5" fill="#d97706" stroke="#2c1810" strokeWidth="1.1" />
          <line x1="12" y1="18.5" x2="36" y2="18.5" stroke="#fde68a" strokeWidth="0.9" opacity="0.7" />
          <circle cx="14" cy="18.5" r="1.3" fill="#475569" />
          <circle cx="35" cy="18.5" r="1.3" fill="#475569" />
          <circle cx="13" cy="31.5" r="1.3" fill="#475569" />
        </g>
      )}
      {kind === 'mat_scrap' && (
        <g>
          <circle cx="20" cy="26" r="10" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="20" cy="26" r="4" fill="#1e293b" />
          <path d="M18 14 L22 14 L23 17 L17 17 Z M18 35 L22 35 L23 38 L17 38 Z M8 24 L8 28 L11 29 L11 23 Z M29 24 L29 28 L32 29 L32 23 Z" fill="#94a3b8" />
          <rect x="26" y="12" width="14" height="10" rx="1.5" transform="rotate(20 33 17)" fill="#b45309" stroke="#1e1b18" strokeWidth="1" />
        </g>
      )}
      {kind === 'mat_leather' && (
        <g>
          <path d="M12 12 Q24 16 36 12 Q34 24 38 35 Q24 39 10 35 Q14 24 12 12 Z" fill="#92400e" stroke="#2c1810" strokeWidth="1.2" />
          <path d="M16 17 Q24 20 32 17 L33 32 Q24 34 15 32 Z" fill="#b45309" stroke="#78350f" strokeWidth="0.9" strokeDasharray="2 2" />
        </g>
      )}
      {kind === 'mat_fiber' && (
        <g>
          <rect x="14" y="12" width="20" height="24" rx="4" fill="#d6d3d1" stroke="#44403c" strokeWidth="1.1" />
          <path d="M14 17 Q24 20 34 17 M14 23 Q24 26 34 23 M14 29 Q24 32 34 29" fill="none" stroke="#84cc16" strokeWidth="2.2" />
          <rect x="11" y="10" width="26" height="4" rx="1.5" fill="#78350f" />
          <rect x="11" y="34" width="26" height="4" rx="1.5" fill="#78350f" />
        </g>
      )}
      {(kind === 'mat_ruby' || kind === 'mat_sapphire' || kind === 'mat_emerald') && (
        <g>
          <polygon
            points="24,8 37,17 34,34 24,41 14,34 11,17"
            fill={kind === 'mat_ruby' ? '#e11d48' : kind === 'mat_sapphire' ? '#2563eb' : '#10b981'}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <polygon
            points="24,13 31,19 29,31 24,35 19,31 17,19"
            fill={kind === 'mat_ruby' ? '#fda4af' : kind === 'mat_sapphire' ? '#93c5fd' : '#86efac'}
            opacity="0.7"
          />
          <circle cx="21" cy="18" r="2" fill="#ffffff" opacity="0.85" />
        </g>
      )}
      {kind === 'mat_diamond' && (
        <g>
          <polygon points="15,12 33,12 41,21 24,40 7,21" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.2" />
          <polygon points="15,12 33,12 29,21 19,21" fill="#bae6fd" />
          <polygon points="19,21 29,21 24,40" fill="#7dd3fc" />
          <circle cx="21" cy="16" r="1.8" fill="#ffffff" />
        </g>
      )}
      {kind === 'mat_star' && (
        <g>
          <polygon
            points="24,5 28.5,17.5 42,18 31.5,26 35,39 24,31.5 13,39 16.5,26 6,18 19.5,17.5"
            fill="#facc15"
            stroke="#854d0e"
            strokeWidth="1.2"
          />
          <circle cx="24" cy="23" r="4.5" fill="#fef9c3" />
        </g>
      )}
      {(kind === 'mat_magic_essence' || kind === 'mat_dream_essence') && (
        <g>
          <circle
            cx="24"
            cy="24"
            r="14"
            fill={kind === 'mat_dream_essence' ? '#701a75' : '#4c1d95'}
            stroke={kind === 'mat_dream_essence' ? '#f472b6' : '#c084fc'}
            strokeWidth="1.5"
          />
          <polygon
            points="24,10 31,24 24,38 17,24"
            fill={kind === 'mat_dream_essence' ? '#f9a8d4' : '#e9d5ff'}
          />
          <circle cx="24" cy="24" r="3" fill="#ffffff" />
        </g>
      )}
      {kind === 'mat_fish' && (
        <g>
          <path d="M10 24 Q20 12 34 22 Q20 36 10 24 Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.2" />
          <polygon points="33,22 41,15 41,29" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1" />
          <circle cx="16" cy="22" r="2" fill="#0f172a" />
          <path d="M21 18 Q24 23 21 28" fill="none" stroke="#bae6fd" strokeWidth="1.4" />
        </g>
      )}
      {kind === 'mat_boss' && (
        <g>
          <polygon points="24,7 39,17 34,37 14,37 9,17" fill="#7f1d1d" stroke="#fbbf24" strokeWidth="1.4" />
          <polygon points="24,13 33,21 24,33 15,21" fill="#ef4444" />
          <circle cx="24" cy="22" r="3.5" fill="#fef08a" />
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

      {/* --- 5 DYE BOTTLES --- */}
      {(kind === 'mat_dye_red' ||
        kind === 'mat_dye_green' ||
        kind === 'mat_dye_blue' ||
        kind === 'mat_dye_gold' ||
        kind === 'mat_dye_purple') && (
        <g>
          {(() => {
            const fillHex =
              kind === 'mat_dye_red'
                ? '#dc2626'
                : kind === 'mat_dye_green'
                  ? '#16a34a'
                  : kind === 'mat_dye_blue'
                    ? '#2563eb'
                    : kind === 'mat_dye_gold'
                      ? '#eab308'
                      : '#9333ea';
            const hiHex =
              kind === 'mat_dye_red'
                ? '#fca5a5'
                : kind === 'mat_dye_green'
                  ? '#86efac'
                  : kind === 'mat_dye_blue'
                    ? '#93c5fd'
                    : kind === 'mat_dye_gold'
                      ? '#fef08a'
                      : '#d8b4fe';
            return (
              <>
                <rect x="19" y="6" width="10" height="5" rx="1.5" fill="#a16207" stroke="#2c1810" strokeWidth="1" />
                <rect x="17" y="10" width="14" height="3.5" rx="1.2" fill="#e2e8f0" stroke="#334155" strokeWidth="0.9" />
                <path
                  d="M18 14 L30 14 L36 22 Q38 35 32 40 L16 40 Q10 35 12 22 Z"
                  fill="#0f172a"
                  fillOpacity="0.65"
                  stroke="#cbd5e1"
                  strokeWidth="1.3"
                />
                <path d="M14 23 L34 23 Q36 34 31 38.5 L17 38.5 Q12 34 14 23 Z" fill={fillHex} />
                <ellipse cx="24" cy="23.5" rx="9" ry="2.2" fill={hiHex} opacity="0.8" />
                <circle cx="19" cy="29" r="2.2" fill="#ffffff" opacity="0.55" />
                <path d="M16 12 Q24 14 32 12" fill="none" stroke="#92400e" strokeWidth="1.3" />
              </>
            );
          })()}
        </g>
      )}

      {/* --- 4 STORAGE STRUCTURES --- */}
      {kind === 'storage_chest' && (
        <g>
          <rect x="9" y="21" width="30" height="17" rx="2" fill="#8b5a2b" stroke="#2c1810" strokeWidth="1.2" />
          <path d="M9 21 Q24 10 39 21 Z" fill="#a06834" stroke="#2c1810" strokeWidth="1.2" />
          <rect x="14" y="16" width="4" height="22" fill="#64748b" />
          <rect x="30" y="16" width="4" height="22" fill="#64748b" />
          <rect x="21" y="21" width="6" height="7" rx="1" fill="#facc15" stroke="#78350f" strokeWidth="0.9" />
        </g>
      )}
      {kind === 'large_chest' && (
        <g>
          <rect x="6" y="15" width="36" height="24" rx="2" fill="#7c4d25" stroke="#1e1b18" strokeWidth="1.3" />
          <rect x="6" y="15" width="36" height="6" rx="1" fill="#5c3a1e" stroke="#1e1b18" strokeWidth="1.1" />
          <rect x="6" y="15" width="5" height="24" fill="#475569" />
          <rect x="37" y="15" width="5" height="24" fill="#475569" />
          <rect x="15" y="15" width="3.5" height="24" fill="#64748b" />
          <rect x="29.5" y="15" width="3.5" height="24" fill="#64748b" />
          <rect x="14.5" y="22" width="4.5" height="5.5" rx="1" fill="#e2e8f0" stroke="#0f172a" strokeWidth="0.8" />
          <rect x="29" y="22" width="4.5" height="5.5" rx="1" fill="#e2e8f0" stroke="#0f172a" strokeWidth="0.8" />
        </g>
      )}
      {kind === 'royal_chest' && (
        <g>
          <rect x="7" y="14" width="34" height="24" rx="2.5" fill="#7f1d1d" stroke="#f59e0b" strokeWidth="1.4" />
          <rect x="7" y="14" width="34" height="6" rx="1" fill="#991b1b" stroke="#fbbf24" strokeWidth="1.1" />
          <rect x="13" y="14" width="3.5" height="22" fill="#10b981" />
          <rect x="31.5" y="14" width="3.5" height="22" fill="#10b981" />
          <circle cx="24" cy="28" r="5" fill="#facc15" stroke="#78350f" strokeWidth="1" />
          <rect x="10" y="38" width="5" height="3.5" fill="#f59e0b" />
          <rect x="33" y="38" width="5" height="3.5" fill="#f59e0b" />
        </g>
      )}
      {kind === 'storage_shelf' && (
        <g>
          <rect x="9" y="8" width="4" height="34" fill="#78350f" stroke="#2c1810" strokeWidth="1" />
          <rect x="35" y="8" width="4" height="34" fill="#78350f" stroke="#2c1810" strokeWidth="1" />
          <rect x="9" y="14" width="30" height="3" fill="#a06834" />
          <rect x="9" y="25" width="30" height="3" fill="#a06834" />
          <rect x="9" y="36" width="30" height="3" fill="#a06834" />
          <rect x="15" y="9.5" width="8" height="4.5" fill="#b45309" />
          <circle cx="29" cy="11.5" r="2.2" fill="#38bdf8" />
          <rect x="15" y="20" width="9" height="5" fill="#92400e" />
          <rect x="27" y="21" width="7" height="4" fill="#fef3c7" />
          <rect x="16" y="30" width="14" height="6" fill="#7c4d25" />
        </g>
      )}
    </svg>
  );
};

export function resolveInventorySlotVisual(slot: InventorySlot): {
  kind: ArtKind;
  rarity: ItemRarity;
  flaskShape?: FlaskShape;
  liquidColor?: string;
  glowColor?: string;
} {
  const rarity: ItemRarity = slot.rarity || 'comun';

  if (slot.type === 'sword') {
    const silhouette: WeaponSilhouette = slot.swordData ? getWeaponSilhouette(slot.swordData) : 'sword';
    const r: ItemRarity =
      slot.rarity || (slot.swordData ? getSwordRarity(slot.swordData) : 'comun');
    return { kind: silhouette, rarity: r, glowColor: slot.swordData?.bladeColor };
  }

  if (slot.type === 'armor') {
    const piece = ARMOR_PIECES_DATABASE.find((p) => p.id === slot.itemId);
    if (piece) {
      return { kind: piece.slot, rarity: piece.rarity };
    }
    return { kind: 'chest', rarity };
  }

  if (slot.type === 'axe') return { kind: 'axe', rarity };
  if (slot.type === 'pickaxe') return { kind: 'pickaxe', rarity };
  if (slot.type === 'fishing_rod') return { kind: 'fishing_rod', rarity };
  if (slot.type === 'artifact') return { kind: 'artifact', rarity };

  if (slot.type === 'potion') {
    const id = slot.itemId;
    if (id === 'potion_mp') {
      return { kind: 'potion', rarity: 'raro', flaskShape: 'tall_vial', liquidColor: '#2563eb', glowColor: '#60a5fa' };
    }
    if (id === 'potion_energy') {
      return { kind: 'potion', rarity: 'epico', flaskShape: 'diamond', liquidColor: '#f59e0b', glowColor: '#fbbf24' };
    }
    if (id === 'potion_speed') {
      return { kind: 'potion', rarity: 'raro', flaskShape: 'curved', liquidColor: '#06b6d4', glowColor: '#22d3ee' };
    }
    if (id === 'potion_atk') {
      return { kind: 'potion', rarity: 'legendario', flaskShape: 'spiked_fire', liquidColor: '#ea580c', glowColor: '#fb923c' };
    }
    if (id === 'elixir_supreme' || (slot.healHp || 0) >= 120) {
      return { kind: 'potion', rarity: 'supremo', flaskShape: 'supreme_orb', liquidColor: '#a855f7', glowColor: '#e879f9' };
    }
    if ((slot.restoreMp || 0) > 0 && !(slot.healHp || 0)) {
      return { kind: 'potion', rarity: 'raro', flaskShape: 'tall_vial', liquidColor: '#2563eb', glowColor: '#60a5fa' };
    }
    return { kind: 'potion', rarity: 'comun', flaskShape: 'round', liquidColor: '#dc2626', glowColor: '#f87171' };
  }

  // Stackable materials
  switch (slot.itemId) {
    case 'mat_wood':
      return { kind: 'mat_wood', rarity: 'comun' };
    case 'mat_stone':
      return { kind: 'mat_stone', rarity: 'comun' };
    case 'mat_coal':
      return { kind: 'mat_coal', rarity: 'comun' };
    case 'mat_iron_ore':
      return { kind: 'mat_iron_ore', rarity: 'comun' };
    case 'mat_gold_ore':
      return { kind: 'mat_gold_ore', rarity: 'raro' };
    case 'mat_iron_ingot':
      return { kind: 'mat_iron_ingot', rarity: 'raro' };
    case 'mat_planks':
      return { kind: 'mat_planks', rarity: 'raro' };
    case 'mat_scrap':
      return { kind: 'mat_scrap', rarity: 'comun' };
    case 'mat_leather':
      return { kind: 'mat_leather', rarity: 'raro' };
    case 'mat_fiber':
      return { kind: 'mat_fiber', rarity: 'comun' };
    case 'mat_dye_red':
      return { kind: 'mat_dye_red', rarity: 'raro', glowColor: '#ef4444' };
    case 'mat_dye_green':
      return { kind: 'mat_dye_green', rarity: 'raro', glowColor: '#22c55e' };
    case 'mat_dye_blue':
      return { kind: 'mat_dye_blue', rarity: 'raro', glowColor: '#3b82f6' };
    case 'mat_dye_gold':
      return { kind: 'mat_dye_gold', rarity: 'epico', glowColor: '#eab308' };
    case 'mat_dye_purple':
      return { kind: 'mat_dye_purple', rarity: 'epico', glowColor: '#a855f7' };
    case 'mat_ruby':
      return { kind: 'mat_ruby', rarity: 'epico', glowColor: '#fb7185' };
    case 'mat_sapphire':
      return { kind: 'mat_sapphire', rarity: 'epico', glowColor: '#60a5fa' };
    case 'mat_emerald':
      return { kind: 'mat_emerald', rarity: 'epico', glowColor: '#4ade80' };
    case 'mat_diamond':
      return { kind: 'mat_diamond', rarity: 'legendario', glowColor: '#38bdf8' };
    case 'mat_star':
      return { kind: 'mat_star', rarity: 'supremo', glowColor: '#facc15' };
    case 'mat_magic_essence':
      return { kind: 'mat_magic_essence', rarity: 'epico', glowColor: '#c084fc' };
    case 'mat_dream_essence':
      return { kind: 'mat_dream_essence', rarity: 'legendario', glowColor: '#f472b6' };
    case 'mat_fish':
      return { kind: 'mat_fish', rarity: 'comun' };
    case 'mat_boss_magma':
    case 'mat_boss_ember':
    case 'mat_boss_frost':
    case 'mat_boss_soul':
    case 'mat_boss_void':
      return { kind: 'mat_boss', rarity: slot.itemId.includes('soul') || slot.itemId.includes('void') ? 'supremo' : 'legendario' };
    default:
      return { kind: 'mat_scrap', rarity };
  }
}

export const InventorySlotArtIcon: React.FC<{
  slot: InventorySlot;
  size?: number;
  className?: string;
}> = ({ slot, size = 34, className = '' }) => {
  const vis = resolveInventorySlotVisual(slot);
  return (
    <ItemArtIcon
      kind={vis.kind}
      rarity={vis.rarity}
      flaskShape={vis.flaskShape}
      liquidColor={vis.liquidColor}
      glowColor={vis.glowColor}
      size={size}
      className={className}
    />
  );
};

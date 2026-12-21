import type { DungeonId, RegionalZoneId } from './types';
import ancientCobbleUrl from '../assets/textures/pbr_ancient_cobble.jpg';
import glacialIceUrl from '../assets/textures/pbr_glacial_ice.jpg';
import infernalObsidianUrl from '../assets/textures/pbr_infernal_obsidian.jpg';
import meadowGrassUrl from '../assets/textures/pbr_meadow_grass.jpg';
import timberBarkUrl from '../assets/textures/pbr_timber_bark.jpg';
import volcanicBasaltUrl from '../assets/textures/pbr_volcanic_basalt.jpg';

export interface ZoneMapTheme {
  id: string;
  label: string;
  subtitle: string;
  bgUrl: string;
  overlayTint: string;
  gridColor: string;
  accentColor: string;
  biomeBadge: string;
}

export const REGIONAL_MAP_THEMES: Record<RegionalZoneId, ZoneMapTheme> = {
  zar_du_base: {
    id: 'zar_du_base',
    label: 'Base Imperial 30×30',
    subtitle: 'Ciudadela · Fortaleza Central de Zan Dur',
    bgUrl: meadowGrassUrl,
    overlayTint: 'rgba(20, 32, 18, 0.56)',
    gridColor: 'rgba(217, 179, 108, 0.22)',
    accentColor: '#4ade80',
    biomeBadge: 'Refugio Seguro',
  },
  pine_forest: {
    id: 'pine_forest',
    label: 'Bosque de las Espadas',
    subtitle: 'Espesura Norte · Madera y Bestias Errantes',
    bgUrl: timberBarkUrl,
    overlayTint: 'rgba(18, 28, 16, 0.58)',
    gridColor: 'rgba(134, 239, 172, 0.2)',
    accentColor: '#22c55e',
    biomeBadge: 'Forestal',
  },
  echo_valley: {
    id: 'echo_valley',
    label: 'Valle de los Ecos',
    subtitle: 'Sendero Antiguo · Reliquias y Piedra',
    bgUrl: meadowGrassUrl,
    overlayTint: 'rgba(19, 34, 28, 0.54)',
    gridColor: 'rgba(94, 234, 212, 0.2)',
    accentColor: '#2dd4bf',
    biomeBadge: 'Valle',
  },
  emerald_valley: {
    id: 'emerald_valley',
    label: 'Valle Esmeralda',
    subtitle: 'Claro Sagrado · Flora y Pesca',
    bgUrl: meadowGrassUrl,
    overlayTint: 'rgba(12, 42, 24, 0.52)',
    gridColor: 'rgba(74, 222, 128, 0.22)',
    accentColor: '#4ade80',
    biomeBadge: 'Pradera',
  },
  merchant_camp: {
    id: 'merchant_camp',
    label: 'Campamento Mercader',
    subtitle: 'Ruta Real · Comercio y Suministros',
    bgUrl: ancientCobbleUrl,
    overlayTint: 'rgba(38, 26, 14, 0.55)',
    gridColor: 'rgba(251, 191, 36, 0.24)',
    accentColor: '#fbbf24',
    biomeBadge: 'Asentamiento',
  },
  coal_cliffs: {
    id: 'coal_cliffs',
    label: 'Riscos del Carbón',
    subtitle: 'Falla Rocosa · Vetas de Combustible',
    bgUrl: volcanicBasaltUrl,
    overlayTint: 'rgba(20, 18, 18, 0.62)',
    gridColor: 'rgba(148, 163, 184, 0.22)',
    accentColor: '#94a3b8',
    biomeBadge: 'Cantera',
  },
  iron_cliffs: {
    id: 'iron_cliffs',
    label: 'Mina de Hierro',
    subtitle: 'Acantilados Férreos · Forja Pesada',
    bgUrl: ancientCobbleUrl,
    overlayTint: 'rgba(22, 24, 30, 0.6)',
    gridColor: 'rgba(203, 213, 225, 0.22)',
    accentColor: '#cbd5e1',
    biomeBadge: 'Minería',
  },
  quartz_canyon: {
    id: 'quartz_canyon',
    label: 'Cañón de Cuarzo',
    subtitle: 'Garganta Cristalina · Gemas y Oro',
    bgUrl: glacialIceUrl,
    overlayTint: 'rgba(36, 22, 42, 0.55)',
    gridColor: 'rgba(216, 180, 254, 0.22)',
    accentColor: '#c084fc',
    biomeBadge: 'Cristalino',
  },
  abandoned_base: {
    id: 'abandoned_base',
    label: 'Bastión Abandonado',
    subtitle: 'Ruinas Cercanas · Saqueo de Guerra',
    bgUrl: ancientCobbleUrl,
    overlayTint: 'rgba(28, 22, 18, 0.6)',
    gridColor: 'rgba(251, 146, 60, 0.2)',
    accentColor: '#fb923c',
    biomeBadge: 'Ruinas',
  },
  ancient_forest: {
    id: 'ancient_forest',
    label: 'Bosque Ancestral',
    subtitle: 'Tierras Altas · Árboles Milenarios',
    bgUrl: timberBarkUrl,
    overlayTint: 'rgba(14, 24, 20, 0.62)',
    gridColor: 'rgba(52, 211, 153, 0.2)',
    accentColor: '#10b981',
    biomeBadge: 'Ancestral',
  },
  old_mansion: {
    id: 'old_mansion',
    label: 'Mansión Imperial',
    subtitle: 'Residencia Antigua · Tesoros y Sombras',
    bgUrl: '/art/old_mansion_art.jpg',
    overlayTint: 'rgba(18, 12, 16, 0.58)',
    gridColor: 'rgba(244, 114, 182, 0.2)',
    accentColor: '#f472b6',
    biomeBadge: 'Reliquia',
  },
  bandit_fortress: {
    id: 'bandit_fortress',
    label: 'Fortaleza de Bandidos',
    subtitle: 'Asedio del Norte · Acero y Botín',
    bgUrl: ancientCobbleUrl,
    overlayTint: 'rgba(42, 16, 14, 0.6)',
    gridColor: 'rgba(248, 113, 113, 0.22)',
    accentColor: '#f87171',
    biomeBadge: 'Hostil',
  },
  iron_bastion: {
    id: 'iron_bastion',
    label: 'Bastión de Hierro',
    subtitle: 'Palacio Blindado · Guardia de Élite',
    bgUrl: volcanicBasaltUrl,
    overlayTint: 'rgba(20, 20, 28, 0.62)',
    gridColor: 'rgba(251, 191, 36, 0.22)',
    accentColor: '#f59e0b',
    biomeBadge: 'Fortaleza',
  },
  twilight_dimension: {
    id: 'twilight_dimension',
    label: 'Dimensión del Crepúsculo',
    subtitle: 'Plano Fracturado · Esencias Arcanas',
    bgUrl: infernalObsidianUrl,
    overlayTint: 'rgba(26, 10, 46, 0.58)',
    gridColor: 'rgba(192, 132, 252, 0.24)',
    accentColor: '#a855f7',
    biomeBadge: 'Dimensional',
  },
  portal_lava: {
    id: 'portal_lava',
    label: 'Portal de Lava',
    subtitle: 'Santuario Magmático · Dominio del Gólem',
    bgUrl: volcanicBasaltUrl,
    overlayTint: 'rgba(54, 18, 6, 0.56)',
    gridColor: 'rgba(251, 146, 60, 0.26)',
    accentColor: '#f97316',
    biomeBadge: 'Elemento Lava',
  },
  portal_fire: {
    id: 'portal_fire',
    label: 'Portal de Fuego',
    subtitle: 'Caldera Ceniza · Prueba de la Bruja',
    bgUrl: volcanicBasaltUrl,
    overlayTint: 'rgba(58, 12, 12, 0.56)',
    gridColor: 'rgba(248, 113, 113, 0.26)',
    accentColor: '#ef4444',
    biomeBadge: 'Elemento Fuego',
  },
  portal_ice: {
    id: 'portal_ice',
    label: 'Portal de Hielo',
    subtitle: 'Glaciar Eterno · Trono del Yeti',
    bgUrl: glacialIceUrl,
    overlayTint: 'rgba(10, 28, 48, 0.52)',
    gridColor: 'rgba(125, 211, 252, 0.26)',
    accentColor: '#38bdf8',
    biomeBadge: 'Elemento Hielo',
  },
  portal_imagination: {
    id: 'portal_imagination',
    label: 'Reino Onírico',
    subtitle: 'Plano de los Sueños · Esencia Prismática',
    bgUrl: '/art/loading_portal_art.jpg',
    overlayTint: 'rgba(34, 10, 48, 0.54)',
    gridColor: 'rgba(244, 114, 182, 0.26)',
    accentColor: '#f472b6',
    biomeBadge: 'Onírico',
  },
  portal_infernal: {
    id: 'portal_infernal',
    label: 'Portal Infernal',
    subtitle: 'Abismo del Rey Liche · Prueba Suprema',
    bgUrl: infernalObsidianUrl,
    overlayTint: 'rgba(36, 8, 34, 0.6)',
    gridColor: 'rgba(216, 180, 254, 0.26)',
    accentColor: '#c084fc',
    biomeBadge: 'Elemento Infernal',
  },
};

export const DUNGEON_MAP_THEMES: Record<DungeonId, ZoneMapTheme> = {
  overworld: {
    id: 'overworld',
    label: 'Ciudadela de Zan Dur',
    subtitle: 'Capital Imperial · Portales de los 4 Elementos',
    bgUrl: meadowGrassUrl,
    overlayTint: 'rgba(18, 28, 16, 0.54)',
    gridColor: 'rgba(217, 179, 108, 0.22)',
    accentColor: '#f59e0b',
    biomeBadge: 'Capital Imperial',
  },
  survival_base: REGIONAL_MAP_THEMES.zar_du_base,
  regional_zone: REGIONAL_MAP_THEMES.pine_forest,
  subterranean: REGIONAL_MAP_THEMES.iron_cliffs,
  lava: REGIONAL_MAP_THEMES.portal_lava,
  fire: REGIONAL_MAP_THEMES.portal_fire,
  ice: REGIONAL_MAP_THEMES.portal_ice,
  infernal: REGIONAL_MAP_THEMES.portal_infernal,
  imagination: REGIONAL_MAP_THEMES.portal_imagination,
  infernal_lands: {
    id: 'infernal_lands',
    label: 'Tierras Infernales',
    subtitle: 'Frontera de Obsidiana · Dragones y Ruinas',
    bgUrl: infernalObsidianUrl,
    overlayTint: 'rgba(42, 10, 18, 0.58)',
    gridColor: 'rgba(251, 113, 133, 0.24)',
    accentColor: '#f43f5e',
    biomeBadge: 'Abisal',
  },
  castle_interior: {
    id: 'castle_interior',
    label: 'Palacio Imperial',
    subtitle: 'Salón del Trono · Núcleo de Zan Dur',
    bgUrl: ancientCobbleUrl,
    overlayTint: 'rgba(28, 20, 14, 0.6)',
    gridColor: 'rgba(251, 191, 36, 0.28)',
    accentColor: '#fbbf24',
    biomeBadge: 'Palacio',
  },
  house_interior: {
    id: 'house_interior',
    label: 'Interior Residencial',
    subtitle: 'Edificio de la Ciudadela',
    bgUrl: timberBarkUrl,
    overlayTint: 'rgba(30, 20, 12, 0.62)',
    gridColor: 'rgba(217, 179, 108, 0.24)',
    accentColor: '#d97706',
    biomeBadge: 'Interior',
  },
  cosmic_void: {
    id: 'cosmic_void',
    label: 'Vacío Cósmico',
    subtitle: 'Cámara Astral · Invocación de Reliquias',
    bgUrl: '/art/loading_portal_art.jpg',
    overlayTint: 'rgba(8, 10, 30, 0.58)',
    gridColor: 'rgba(129, 140, 248, 0.26)',
    accentColor: '#818cf8',
    biomeBadge: 'Astral',
  },
};

export function getActiveMapTheme(
  currentDungeon: DungeonId,
  activeRegionalZoneId?: RegionalZoneId
): ZoneMapTheme {
  if (currentDungeon === 'regional_zone' && activeRegionalZoneId && REGIONAL_MAP_THEMES[activeRegionalZoneId]) {
    return REGIONAL_MAP_THEMES[activeRegionalZoneId];
  }
  return DUNGEON_MAP_THEMES[currentDungeon] || DUNGEON_MAP_THEMES.overworld;
}

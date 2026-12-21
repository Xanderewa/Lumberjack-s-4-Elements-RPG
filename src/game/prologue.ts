import { BossDropKey, DungeonId, PrologueState } from './types';

export const MAX_GEAR_UPGRADE_LEVEL = 10;

export const PORTAL_MIN_LEVELS: Record<DungeonId, number> = {
  overworld: 1,
  house_interior: 1,
  castle_interior: 1,
  subterranean: 2,
  lava: 3,
  fire: 6,
  imagination: 8,
  ice: 10,
  infernal_lands: 10,
  infernal: 15,
  cosmic_void: 100,
  survival_base: 1,
  regional_zone: 1,
};

export interface PortalAccessResult {
  allowed: boolean;
  minLevel: number;
  currentLevel: number;
  realmName: string;
  reason: string;
  recommendedTip: string;
}

export const REALM_DISPLAY_NAMES: Record<DungeonId, string> = {
  overworld: 'Zar Du · Aldea Esmeralda',
  subterranean: 'Mina Subterránea',
  lava: 'Sala de Lava',
  fire: 'Sala de Fuego',
  ice: 'Sala de Hielo',
  infernal: 'Sala Infernal',
  imagination: 'Reino de la Imaginación',
  infernal_lands: 'Tierra de Lava Infernal',
  castle_interior: 'Palacio Imperial Shy Wu Zar',
  house_interior: 'Refugio de la Aldea',
  cosmic_void: 'Vacío Cósmico',
  survival_base: 'Base Zar Du (30×30)',
  regional_zone: 'Zona Regional',
};

export function checkPortalAccess(dungeonId: DungeonId, playerLevel: number): PortalAccessResult {
  const safeLevel = Math.max(1, Math.floor(playerLevel));
  const minLevel = PORTAL_MIN_LEVELS[dungeonId] ?? 1;
  const realmName = REALM_DISPLAY_NAMES[dungeonId] || dungeonId;
  const allowed = safeLevel >= minLevel;

  let recommendedTip = 'Sube de nivel talando, minando, derrotando enemigos o cumpliendo misiones en Zar Du.';
  if (minLevel >= 100) {
    recommendedTip = 'Solo los Ascendidos Cósmicos (Nivel 100) resisten la presión del Vacío.';
  } else if (minLevel >= 10) {
    recommendedTip = 'Forja armadura superior, diamantes y mejoras (+Nv) antes de cruzar.';
  } else if (minLevel >= 3) {
    recommendedTip = 'Completa el prólogo y mejora tu espada básica en La Forja.';
  }

  return {
    allowed,
    minLevel,
    currentLevel: safeLevel,
    realmName,
    reason: allowed
      ? `Acceso concedido a ${realmName}.`
      : `Portal sellado: ${realmName} exige Nivel ${minLevel} (actual: ${safeLevel}).`,
    recommendedTip,
  };
}

export interface PrologueStorySlide {
  id: string;
  chapter: string;
  title: string;
  body: string;
  highlight: string;
  icon: string;
  accentColor: string;
  bgFrom: string;
  bgTo: string;
}

export const PROLOGUE_STORY_SLIDES: PrologueStorySlide[] = [
  {
    id: 'zar_du',
    chapter: 'Capítulo I · El Despertar',
    title: 'Las Tierras de Zar Du',
    body: 'En el corazón del antiguo continente de Shy Wu Zar se alza Zar Du, la última aldea rodeada de bosques vivos y ruinas ancestrales. Cuando cae la noche, criaturas corruptas emergen desde las grietas buscando apagar La Forja.',
    highlight: 'Sobrevive, reúne recursos y defiende la aldea.',
    icon: '🌲',
    accentColor: '#34d399',
    bgFrom: '#06281e',
    bgTo: '#0b141a',
  },
  {
    id: 'four_rooms',
    chapter: 'Capítulo II · El Sello Roto',
    title: 'Las 4 Salas Elementales',
    body: 'Cuatro guardianes sostienen los sellos del mundo: el Gólem de Lava, el Draco de Fuego, el Yeti del Hielo y el Rey Liche Infernal. Cada sala desciende 5 escalones y solo admite a héroes con el nivel mínimo exigido por su sello.',
    highlight: 'Lava Nv.3 · Fuego Nv.6 · Hielo Nv.10 · Infernal Nv.15',
    icon: '🌋',
    accentColor: '#fb923c',
    bgFrom: '#2d1208',
    bgTo: '#140c1c',
  },
  {
    id: 'forge_path',
    chapter: 'Capítulo III · La Senda del Herrero',
    title: 'Forja, Estrellas y Reliquias',
    body: 'Recolecta madera, piedra, oro, diamantes y estrellas en Zar Du y arrebata núcleos a los jefes. Mejora tus armas y armaduras por niveles (+1 a +10) en La Forja y escucha al Archimago Aurelio para comenzar tu ascenso.',
    highlight: 'Tu primera meta: sobrevivir y preparar tu equipo.',
    icon: '⚒️',
    accentColor: '#facc15',
    bgFrom: '#241a08',
    bgTo: '#0f172a',
  },
];

export type PrologueStepId =
  | 'gather'
  | 'open_forge'
  | 'forge'
  | 'open_inventory'
  | 'equip_sword'
  | 'combat'
  | 'use_skill'
  | 'guide'
  | 'open_map'
  | 'inspect_portal';

export type TutorialTier = 'basico' | 'intermedio' | 'avanzado';

export type TutorialWorldTargetKind = 'resource' | 'enemy' | 'guide' | 'portal' | null;

export interface PrologueStepDef {
  id: PrologueStepId;
  index: number;
  tier: TutorialTier;
  title: string;
  description: string;
  hintMessage: string;
  target: number;
  icon: string;
  spotlightTarget?: string;
  spotlightFallback?: string;
  spotlightLabel?: string;
  worldTargetKind?: TutorialWorldTargetKind;
}

export const PROLOGUE_STEPS: PrologueStepDef[] = [
  {
    id: 'gather',
    index: 0,
    tier: 'basico',
    title: 'Recolecta recursos',
    description: 'Tala 2 árboles o pica 2 vetas en Zar Du',
    hintMessage: 'Sigue la flecha dorada, acércate a un árbol o veta y pulsa Acción [Espacio].',
    target: 2,
    icon: '🪵',
    worldTargetKind: 'resource',
  },
  {
    id: 'open_forge',
    index: 1,
    tier: 'basico',
    title: 'Abre La Forja',
    description: 'Pulsa el botón Forja [C] para abrir el yunque',
    hintMessage: 'Toca el icono de La Forja señalado para descubrir recetas y mejoras.',
    target: 1,
    icon: '🔥',
    spotlightTarget: 'forge-btn',
    spotlightLabel: '¡Abre La Forja aquí!',
  },
  {
    id: 'forge',
    index: 2,
    tier: 'basico',
    title: 'Forja o mejora equipo',
    description: 'Crea un arma/armadura o sube un nivel (+Nv)',
    hintMessage: 'Pulsa Forjar o entra en "Mejorar (+Nv)" para potenciar tu espada inicial.',
    target: 1,
    icon: '⚒️',
    spotlightTarget: 'craft-action-btn',
    spotlightFallback: 'upgrade-tab-btn',
    spotlightLabel: '¡Forja o mejora aquí!',
  },
  {
    id: 'open_inventory',
    index: 3,
    tier: 'intermedio',
    title: 'Abre tu Mochila',
    description: 'Pulsa Bolsa [I] para revisar tu equipo',
    hintMessage: 'Desde tu Mochila puedes equipar espadas, reliquias y beber pociones.',
    target: 1,
    icon: '🎒',
    spotlightTarget: 'inventory-btn',
    spotlightLabel: '¡Abre tu Mochila!',
  },
  {
    id: 'equip_sword',
    index: 4,
    tier: 'intermedio',
    title: 'Equipa tu espada',
    description: 'Elige una espada y pulsa "Equipar Espada"',
    hintMessage: 'Primero selecciona una espada de la cuadrícula y luego pulsa Equipar Espada.',
    target: 1,
    icon: '🗡️',
    spotlightTarget: 'equip-sword-btn',
    spotlightFallback: 'sword-slot-btn',
    spotlightLabel: '¡Pulsa para equipar!',
  },
  {
    id: 'combat',
    index: 5,
    tier: 'intermedio',
    title: 'Combate en la frontera',
    description: 'Derrota 2 monstruos cerca de Zar Du',
    hintMessage: 'Sigue la flecha dorada hacia un enemigo y mantén Acción [Espacio] para atacar.',
    target: 2,
    icon: '⚔️',
    worldTargetKind: 'enemy',
  },
  {
    id: 'use_skill',
    index: 6,
    tier: 'intermedio',
    title: 'Lanza una habilidad',
    description: 'Usa Giro [E], Magia [F] o Escudo [G]',
    hintMessage: 'Combina tus habilidades especiales para derrotar grupos y protegerte de jefes.',
    target: 1,
    icon: '🌪️',
    spotlightTarget: 'skill-btn',
    spotlightLabel: '¡Activa tu habilidad!',
  },
  {
    id: 'guide',
    index: 7,
    tier: 'avanzado',
    title: 'Habla con Aurelio',
    description: 'Acércate al Archimago en la plaza [N]',
    hintMessage: 'Sigue la flecha hasta el Archimago Aurelio y pulsa [N] para recibir su guía.',
    target: 1,
    icon: '🧙‍♂️',
    worldTargetKind: 'guide',
  },
  {
    id: 'open_map',
    index: 8,
    tier: 'avanzado',
    title: 'Explora el mapa mundial',
    description: 'Abre el minimapa de Shy Wu Zar [M]',
    hintMessage: 'Pulsa el minimapa superior derecho para ver castillos, aldeas y marcar destinos.',
    target: 1,
    icon: '🗺️',
    spotlightTarget: 'minimap-btn',
    spotlightLabel: '¡Abre el Mapa!',
  },
  {
    id: 'inspect_portal',
    index: 9,
    tier: 'avanzado',
    title: 'Revisa el Portal de Lava',
    description: 'Acércate a un portal elemental para ver su nivel',
    hintMessage: 'Sigue la flecha hasta el Portal de Lava y comprueba el nivel mínimo antes de cruzar.',
    target: 1,
    icon: '🌋',
    worldTargetKind: 'portal',
  },
];

export const PROLOGUE_COMPLETION_REWARD = {
  gold: 250,
  xp: 220,
  wood: 30,
  stone: 25,
  diamonds: 3,
  stars: 4,
};

export function createInitialPrologueState(): PrologueState {
  return {
    storySeen: false,
    completed: false,
    stepIndex: 0,
    gatherCount: 0,
    forgeCount: 0,
    combatCount: 0,
    spokeGuide: false,
    openedForge: false,
    openedInventory: false,
    equippedSword: false,
    usedSkill: false,
    openedMap: false,
    inspectedPortal: false,
    skipped: false,
  };
}

export type PrologueEvent =
  | { type: 'gather'; amount?: number }
  | { type: 'open_forge' }
  | { type: 'forge'; amount?: number }
  | { type: 'open_inventory' }
  | { type: 'equip_sword' }
  | { type: 'combat'; amount?: number }
  | { type: 'use_skill' }
  | { type: 'guide' }
  | { type: 'open_map' }
  | { type: 'inspect_portal' }
  | { type: 'skip' }
  | { type: 'restart' };

export function getPrologueStepValue(state: PrologueState, id: PrologueStepId): number {
  switch (id) {
    case 'gather':
      return state.gatherCount || 0;
    case 'open_forge':
      return state.openedForge || (state.forgeCount || 0) > 0 ? 1 : 0;
    case 'forge':
      return state.forgeCount || 0;
    case 'open_inventory':
      return state.openedInventory || state.equippedSword ? 1 : 0;
    case 'equip_sword':
      return state.equippedSword ? 1 : 0;
    case 'combat':
      return state.combatCount || 0;
    case 'use_skill':
      return state.usedSkill ? 1 : 0;
    case 'guide':
      return state.spokeGuide ? 1 : 0;
    case 'open_map':
      return state.openedMap ? 1 : 0;
    case 'inspect_portal':
      return state.inspectedPortal ? 1 : 0;
  }
}

export function computePrologueStepIndex(state: PrologueState): number {
  for (let i = 0; i < PROLOGUE_STEPS.length; i++) {
    const step = PROLOGUE_STEPS[i];
    if (getPrologueStepValue(state, step.id) < step.target) {
      return i;
    }
  }
  return PROLOGUE_STEPS.length;
}

export function getActiveTutorialStep(state: PrologueState): PrologueStepDef | null {
  if (state.completed || state.skipped) return null;
  const idx = computePrologueStepIndex(state);
  if (idx >= PROLOGUE_STEPS.length) return null;
  return PROLOGUE_STEPS[idx];
}

export function updatePrologueProgress(
  current: PrologueState,
  event: PrologueEvent
): { next: PrologueState; justCompleted: boolean; advanced: boolean } {
  if (event.type === 'restart') {
    return {
      next: { ...createInitialPrologueState(), storySeen: true },
      justCompleted: false,
      advanced: true,
    };
  }

  if (current.completed || current.skipped) {
    return { next: current, justCompleted: false, advanced: false };
  }

  if (event.type === 'skip') {
    return {
      next: { ...current, skipped: true },
      justCompleted: false,
      advanced: true,
    };
  }

  const prevStep = computePrologueStepIndex(current);
  const next: PrologueState = { ...current };

  switch (event.type) {
    case 'gather':
      next.gatherCount = Math.min(2, (next.gatherCount || 0) + (event.amount ?? 1));
      break;
    case 'open_forge':
      next.openedForge = true;
      break;
    case 'forge':
      next.openedForge = true;
      next.forgeCount = Math.min(1, (next.forgeCount || 0) + (event.amount ?? 1));
      break;
    case 'open_inventory':
      next.openedInventory = true;
      break;
    case 'equip_sword':
      next.openedInventory = true;
      next.equippedSword = true;
      break;
    case 'combat':
      next.combatCount = Math.min(2, (next.combatCount || 0) + (event.amount ?? 1));
      break;
    case 'use_skill':
      next.usedSkill = true;
      break;
    case 'guide':
      next.spokeGuide = true;
      break;
    case 'open_map':
      next.openedMap = true;
      break;
    case 'inspect_portal':
      next.inspectedPortal = true;
      break;
  }

  next.stepIndex = computePrologueStepIndex(next);
  const allDone = next.stepIndex >= PROLOGUE_STEPS.length;

  if (allDone) {
    next.completed = true;
    next.stepIndex = PROLOGUE_STEPS.length;
    return { next, justCompleted: true, advanced: true };
  }

  return { next, justCompleted: false, advanced: next.stepIndex !== prevStep };
}

export interface LoadingAssetLayer {
  id: string;
  label: string;
  threshold: number;
  icon: string;
}

export const STARTUP_ASSET_LAYERS: LoadingAssetLayer[] = [
  { id: 'art', label: 'Arte del campamento y portales', threshold: 20, icon: '🖼️' },
  { id: 'skins', label: '10 Skins ilustradas de héroes', threshold: 42, icon: '🎭' },
  { id: 'world', label: 'Texturas PBR y entorno 3D de Zan Dur', threshold: 65, icon: '🌲' },
  { id: 'audio', label: 'Banda sonora y efectos dinámicos', threshold: 82, icon: '🎵' },
  { id: 'systems', label: 'Forja +10, tutorial y salas elementales', threshold: 98, icon: '⚒️' },
];

export const STARTUP_LOADING_TIPS: string[] = [
  'Consejo de supervivencia: Tala árboles y pica piedra cerca de Zan Dur antes de alejarte al caer la noche.',
  'La Forja permite mejorar tus armas y armaduras hasta +10 usando diamantes, estrellas y núcleos de jefes.',
  'Cada portal elemental exige un nivel mínimo: Lava Nv.3, Fuego Nv.6, Hielo Nv.10 e Infernal Nv.15.',
  'Sigue la flecha dorada 3D y los avisos en pantalla durante el tutorial para dominar el juego paso a paso.',
  'Abre el menú de Guía [📘] en cualquier momento para repasar controles, recetas, jefes y las 10 skins.',
  'Usa el Escudo de Hielo [G] para resistir las tormentas de meteoros y ataques de área de los jefes.',
  'Habla con el Archimago Aurelio [N] en la plaza de Zan Dur para recibir orientación y tu bendición inicial.',
  'Puedes activar o silenciar la música de fondo desde el botón [🎵] en la barra superior o en Pausa.',
];

export interface PortalLoadingTheme {
  id: DungeonId;
  title: string;
  subtitle: string;
  bossName: string;
  icon: string;
  accentColor: string;
  bgFrom: string;
  bgTo: string;
  tip: string;
}

export const PORTAL_LOADING_THEMES: Record<DungeonId, PortalLoadingTheme> = {
  overworld: {
    id: 'overworld',
    title: 'Zan Dur · Aldea Esmeralda',
    subtitle: 'Regresando al bastión del continente Shy Wu Zar',
    bossName: 'Zona segura y forja',
    icon: '🏡',
    accentColor: '#34d399',
    bgFrom: '#052e16',
    bgTo: '#09090b',
    tip: 'Aprovecha La Forja para mejorar tu equipo (+Nv) con los núcleos recién obtenidos.',
  },
  subterranean: {
    id: 'subterranean',
    title: 'Mina Subterránea',
    subtitle: 'Cavernas oscuras ricas en hierro, oro y diamantes',
    bossName: 'Reina de las Arañas',
    icon: '⛏️',
    accentColor: '#38bdf8',
    bgFrom: '#082f49',
    bgTo: '#09090b',
    tip: 'Mantente atento a las telarañas y lleva pociones de vida para el combate contra la Reina.',
  },
  lava: {
    id: 'lava',
    title: 'Sala Elemental de Lava',
    subtitle: '5 escalones sobre basalto fracturado y magma vivo',
    bossName: 'Gólem de Magma Ancestral',
    icon: '🌋',
    accentColor: '#fb923c',
    bgFrom: '#431407',
    bgTo: '#0c0a09',
    tip: 'Evita los charcos de lava o equipa armadura de basalto para anular su daño continuo.',
  },
  fire: {
    id: 'fire',
    title: 'Sala Elemental de Fuego',
    subtitle: '5 escalones de ceniza ardiente y brujas ígneas',
    bossName: 'Draco Ígneo Volcánico',
    icon: '🔥',
    accentColor: '#f87171',
    bgFrom: '#450a0a',
    bgTo: '#0c0a09',
    tip: 'El Draco Ígneo suelta Escamas de Ascua necesarias para reliquias y armaduras avanzadas.',
  },
  ice: {
    id: 'ice',
    title: 'Sala Elemental de Hielo',
    subtitle: '5 escalones de glaciar cristalino y escarcha eterna',
    bossName: 'Yeti de la Ventisca',
    icon: '❄️',
    accentColor: '#22d3ee',
    bgFrom: '#083344',
    bgTo: '#09090b',
    tip: 'Las Botas de Escarcha te permiten moverte sin resbalar durante la embestida del Yeti.',
  },
  infernal: {
    id: 'infernal',
    title: 'Sala Elemental Infernal',
    subtitle: '5 escalones abisales hacia el trono del no-muerto',
    bossName: 'El Rey Liche',
    icon: '😈',
    accentColor: '#c084fc',
    bgFrom: '#2e1065',
    bgTo: '#09090b',
    tip: 'El Rey Liche cambia de patrón en 3 fases: zombis, meteoros y asalto veloz.',
  },
  imagination: {
    id: 'imagination',
    title: 'Reino de la Imaginación',
    subtitle: 'Santuario prismático de sabios y bestias oníricas',
    bossName: 'Quimera Prismática',
    icon: '🌈',
    accentColor: '#f472b6',
    bgFrom: '#4a044e',
    bgTo: '#09090b',
    tip: 'Pica los cristales oníricos para forjar equipo prismático y reliquias de sueños.',
  },
  infernal_lands: {
    id: 'infernal_lands',
    title: 'Tierra de Lava Infernal',
    subtitle: 'Mundo abierto por chunks: castillos, aldeas y dragones',
    bossName: 'Dragón Infernal',
    icon: '🐉',
    accentColor: '#f97316',
    bgFrom: '#451a03',
    bgTo: '#09090b',
    tip: 'Explora nuevos chunks para descubrir castillos abandonados y cofres con diamantes.',
  },
  castle_interior: {
    id: 'castle_interior',
    title: 'Palacio Imperial Shy Wu Zar',
    subtitle: 'Pasillos reales, secretos y acceso al sello cósmico',
    bossName: 'Guardia Imperial',
    icon: '🏯',
    accentColor: '#fbbf24',
    bgFrom: '#422006',
    bgTo: '#09090b',
    tip: 'Explora las cámaras laterales del palacio para activar misiones secretas.',
  },
  house_interior: {
    id: 'house_interior',
    title: 'Refugio de la Aldea',
    subtitle: 'Un respiro cálido lejos de los monstruos de la noche',
    bossName: 'Zona segura',
    icon: '🏠',
    accentColor: '#fde68a',
    bgFrom: '#292524',
    bgTo: '#09090b',
    tip: 'Recupera energías y revisa tu mochila antes de volver a los portales.',
  },
  cosmic_void: {
    id: 'cosmic_void',
    title: 'El Vacío Cósmico',
    subtitle: 'Dominio final reservado para los Ascendidos Nv.100',
    bossName: 'Soberano del Vacío',
    icon: '🌌',
    accentColor: '#e879f9',
    bgFrom: '#1e1b4b',
    bgTo: '#020617',
    tip: 'Lleva tu arma y armadura a +10 antes de desafiar la eternidad.',
  },
  survival_base: {
    id: 'survival_base',
    title: 'Base Zar Du (30×30)',
    subtitle: 'Tu parcela privada de supervivencia y construcción libre',
    bossName: 'Zona segura',
    icon: '🏡',
    accentColor: '#4ade80',
    bgFrom: '#14532d',
    bgTo: '#09090b',
    tip: 'Coloca muros, ventanas, horno, cofres y muebles y mejóralos a Roble y Salón de Piedra.',
  },
  regional_zone: {
    id: 'regional_zone',
    title: 'Expedición en Zar Du',
    subtitle: 'Explorando una zona real del continente',
    bossName: 'Botín y peligros reales',
    icon: '🗺️',
    accentColor: '#fbbf24',
    bgFrom: '#451a03',
    bgTo: '#09090b',
    tip: 'Recolecta carbón y mineral de hierro para fundir lingotes en tu Horno de la Base.',
  },
};

export interface BossDropMeta {
  key: BossDropKey;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  source: string;
}

export const BOSS_DROP_META: Record<BossDropKey, BossDropMeta> = {
  magmaCore: {
    key: 'magmaCore',
    name: 'Núcleo de Magma',
    shortName: 'Magma',
    icon: '🔥',
    color: '#fb923c',
    source: 'Gólem de Magma / Sala de Lava',
  },
  emberScale: {
    key: 'emberScale',
    name: 'Escama de Ascua',
    shortName: 'Ascua',
    icon: '🐉',
    color: '#f87171',
    source: 'Draco Ígneo / Dragones Infernales',
  },
  frostHeart: {
    key: 'frostHeart',
    name: 'Corazón Glacial',
    shortName: 'Glacial',
    icon: '❄️',
    color: '#38bdf8',
    source: 'Yeti de la Ventisca / Sala de Hielo',
  },
  soulShard: {
    key: 'soulShard',
    name: 'Esquirla de Alma',
    shortName: 'Alma',
    icon: '💀',
    color: '#c084fc',
    source: 'Rey Liche / Reina Araña / Brujas',
  },
  voidCrystal: {
    key: 'voidCrystal',
    name: 'Cristal del Vacío',
    shortName: 'Vacío',
    icon: '🌌',
    color: '#f472b6',
    source: 'Quimera Prismática / Vacío Cósmico',
  },
};

export function getPreferredBossDropForTier(tier: number): BossDropKey | null {
  if (tier <= 3) return null;
  if (tier <= 6) return 'magmaCore';
  if (tier <= 8) return 'emberScale';
  if (tier <= 10) return 'frostHeart';
  if (tier <= 13) return 'soulShard';
  return 'voidCrystal';
}

export interface GearUpgradeCost {
  wood: number;
  stone: number;
  gold: number;
  diamonds: number;
  stars: number;
  bossDrop?: { key: BossDropKey; count: number };
}

export function getGearUpgradeCost(
  tier: number,
  currentLevel: number,
  kind: 'weapon' | 'armor'
): GearUpgradeCost {
  const safeLv = Math.max(0, Math.min(MAX_GEAR_UPGRADE_LEVEL - 1, currentLevel));
  const nextLv = safeLv + 1;
  const kindMult = kind === 'weapon' ? 1 : 0.85;
  const tierFactor = Math.max(1, tier * 0.45);

  const wood = Math.round((8 + nextLv * 6) * kindMult);
  const stone = Math.round((6 + nextLv * 5) * kindMult);
  const gold = Math.round((35 + nextLv * 40 * tierFactor) * kindMult);
  const diamonds = nextLv >= 2 ? Math.max(1, Math.floor((nextLv - 1) * 0.7 + (tier >= 6 ? 1 : 0))) : 0;
  const stars = nextLv >= 1 ? Math.max(1, Math.floor(nextLv * 0.8)) : 0;

  let bossDrop: { key: BossDropKey; count: number } | undefined;
  if (nextLv >= 4) {
    const key =
      nextLv >= 9
        ? 'voidCrystal'
        : nextLv >= 7
          ? 'soulShard'
          : nextLv >= 6
            ? 'frostHeart'
            : getPreferredBossDropForTier(Math.max(4, tier)) || 'magmaCore';
    bossDrop = { key, count: Math.max(1, Math.floor((nextLv - 2) / 2)) };
  }

  return { wood, stone, gold, diamonds, stars, bossDrop };
}

/** +12% weapon damage and +1.5% crit per upgrade level (+0..+10). */
export function calculateWeaponUpgradeBonus(upgradeLevel: number): {
  damageMult: number;
  bonusCrit: number;
  label: string;
} {
  const lv = Math.max(0, Math.min(MAX_GEAR_UPGRADE_LEVEL, Math.floor(upgradeLevel)));
  return {
    damageMult: 1 + lv * 0.12,
    bonusCrit: lv * 0.015,
    label: lv > 0 ? `+${lv}` : '',
  };
}

/** +2.5% defense reduction (capped cleanly by rules.ts) and +6% armor HP per upgrade level. */
export function calculateArmorUpgradeBonus(upgradeLevel: number): {
  bonusDefense: number;
  hpMult: number;
  label: string;
} {
  const lv = Math.max(0, Math.min(MAX_GEAR_UPGRADE_LEVEL, Math.floor(upgradeLevel)));
  return {
    bonusDefense: lv * 0.025,
    hpMult: 1 + lv * 0.06,
    label: lv > 0 ? `+${lv}` : '',
  };
}

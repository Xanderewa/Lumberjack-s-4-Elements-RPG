export interface HeroSkinDefinition {
  id: string;
  name: string;
  role: string;
  icon: string;
  portraitUrl: string;
  cost: number;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  hairStyle: 'lumber' | 'warrior' | 'wild' | 'short';
  accentColor: string;
  desc: string;
  starter?: boolean;
}

/**
 * First 10 AI-generated hero skins (blending Terraria, Minecraft & survival RPG aesthetics).
 * Legacy IDs ('classic', 'dwarf_miner', 'shadow_ninja', 'necromancer') remain stable
 * so existing saves migrate smoothly without losing unlocks.
 */
export const HERO_SKINS: HeroSkinDefinition[] = [
  {
    id: 'classic',
    name: 'Leñador Guardián',
    role: 'Superviviente',
    icon: '🪓',
    portraitUrl: '/art/skins/lumberjack.jpg',
    cost: 0,
    shirtColor: '#dc2626',
    pantsColor: '#1e3a8a',
    hairColor: '#5c3a21',
    hairStyle: 'lumber',
    accentColor: '#34d399',
    desc: 'Camisa de franela roja, gorro de piel y hacha firme de los bosques de Zar Du.',
    starter: true,
  },
  {
    id: 'mage_arcane',
    name: 'Mago Arcano',
    role: 'Hechicero',
    icon: '🔮',
    portraitUrl: '/art/skins/mage.jpg',
    cost: 0,
    shirtColor: '#1d4ed8',
    pantsColor: '#1e1b4b',
    hairColor: '#3b2416',
    hairStyle: 'short',
    accentColor: '#38bdf8',
    desc: 'Túnica de zafiro real y sombrero puntiagudo que canalizan energía estelar.',
    starter: true,
  },
  {
    id: 'dwarf_miner',
    name: 'Enano Minero',
    role: 'Maestro de la Mina',
    icon: '⛏️',
    portraitUrl: '/art/skins/dwarf.jpg',
    cost: 0,
    shirtColor: '#b45309',
    pantsColor: '#475569',
    hairColor: '#9a3412',
    hairStyle: 'warrior',
    accentColor: '#f59e0b',
    desc: 'Barba trenzada, casco con lámpara frontal y coraza forjada para las cuevas.',
    starter: true,
  },
  {
    id: 'elf',
    name: 'Arquero Esmeralda',
    role: 'Explorador',
    icon: '🏹',
    portraitUrl: '/art/skins/archer.jpg',
    cost: 220,
    shirtColor: '#15803d',
    pantsColor: '#3f2e1f',
    hairColor: '#713f12',
    hairStyle: 'wild',
    accentColor: '#4ade80',
    desc: 'Capucha verde del bosque y arco bendecido para cazar entre pinos.',
  },
  {
    id: 'witch_shadow',
    name: 'Bruja Sombría',
    role: 'Alquimista',
    icon: '🧪',
    portraitUrl: '/art/skins/witch.jpg',
    cost: 300,
    shirtColor: '#581c87',
    pantsColor: '#1e1b4b',
    hairColor: '#4a1d4f',
    hairStyle: 'wild',
    accentColor: '#c084fc',
    desc: 'Sombrero violeta, frasco de elixir arcano y dominio sobre pociones oscuras.',
  },
  {
    id: 'dragon_knight',
    name: 'Caballero Dragón',
    role: 'Vanguardia Ígnea',
    icon: '🐉',
    portraitUrl: '/art/skins/dragon.jpg',
    cost: 420,
    shirtColor: '#991b1b',
    pantsColor: '#27272a',
    hairColor: '#18181b',
    hairStyle: 'warrior',
    accentColor: '#fb923c',
    desc: 'Escamas carmesí y yelmo con cuernos templado en el corazón de los volcanes.',
  },
  {
    id: 'paladin_solar',
    name: 'Paladín Solar',
    role: 'Protector',
    icon: '🛡️',
    portraitUrl: '/art/skins/paladin.jpg',
    cost: 480,
    shirtColor: '#ca8a04',
    pantsColor: '#78350f',
    hairColor: '#92400e',
    hairStyle: 'short',
    accentColor: '#facc15',
    desc: 'Placas doradas y capa radiante bendecidas por el alba de Shy Wu Zar.',
  },
  {
    id: 'shadow_ninja',
    name: 'Ninja Astral',
    role: 'Asesino Veloz',
    icon: '🥷',
    portraitUrl: '/art/skins/ninja.jpg',
    cost: 550,
    shirtColor: '#18181b',
    pantsColor: '#09090b',
    hairColor: '#0f172a',
    hairStyle: 'short',
    accentColor: '#22d3ee',
    desc: 'Capucha de obsidiana, bufanda cian y filos plateados para golpes críticos.',
  },
  {
    id: 'necromancer',
    name: 'Nigromante Liche',
    role: 'Señor de Almas',
    icon: '💀',
    portraitUrl: '/art/skins/necromancer.jpg',
    cost: 680,
    shirtColor: '#3b0764',
    pantsColor: '#0f0720',
    hairColor: '#e2e8f0',
    hairStyle: 'wild',
    accentColor: '#e879f9',
    desc: 'Corona de hueso y farol espectral que guían el poder de la cripta.',
  },
  {
    id: 'frost_pirate',
    name: 'Corsario de Hielo',
    role: 'Capitán Glacial',
    icon: '🏴‍☠️',
    portraitUrl: '/art/skins/frost_pirate.jpg',
    cost: 720,
    shirtColor: '#1e3a5f',
    pantsColor: '#0f172a',
    hairColor: '#5c4033',
    hairStyle: 'warrior',
    accentColor: '#7dd3fc',
    desc: 'Abrigo naval con escarcha eterna, tricornio helado y sable de cristal.',
  },
];

export const DEFAULT_STARTER_SKINS = HERO_SKINS.filter((s) => s.starter).map((s) => s.id);

export function getHeroSkinById(skinId: string): HeroSkinDefinition {
  if (skinId === 'viking') {
    return HERO_SKINS.find((s) => s.id === 'dragon_knight') || HERO_SKINS[0];
  }
  return HERO_SKINS.find((s) => s.id === skinId) || HERO_SKINS[0];
}

export function getClassPortraitUrl(playerClass: 'lumberjack' | 'dwarf' | 'mage'): string {
  if (playerClass === 'dwarf') return '/art/skins/dwarf.jpg';
  if (playerClass === 'mage') return '/art/skins/mage.jpg';
  return '/art/skins/lumberjack.jpg';
}

import { 
  SwordItem, 
  AxeTier, 
  PickaxeTier,
  FishingRodTier,
  ArmorItem,
  ArtifactItem, 
  ArtifactId, 
  PlayerStats, 
  PlayerClass,
  DifficultyMode,
  EnemyConfig,
} from './types';
import { DIFFICULTY_PROFILES } from './quests';
import { getCompanionBonuses } from './gacha';
import {
  calculateArmorUpgradeBonus,
  calculateWeaponUpgradeBonus,
} from './prologue';
import {
  getArmorDurability,
  getDurabilityMultiplier,
  getToolDurability,
  getWeaponDurability,
} from './progression';
import { calculateFullArmorSetBonuses } from './equipmentData';

// Extended Swords Database: 10 Core Tiers + 4 Legendary Elemental Weapons (+ 1 Secret Imagination Blade = 15!)
export const SWORDS_DATABASE: SwordItem[] = [
  {
    id: 'sword_wood',
    name: 'Espada de Madera',
    tier: 1,
    damage: 18,
    attackSpeed: 340,
    critChance: 0.05,
    color: '#854d0e',
    bladeColor: '#a16207',
    glowColor: '#a16207',
    description: 'Espada básica tallada en roble firme. Ligera y confiable.',
    sellPrice: 15,
    craftCost: { wood: 8 }
  },
  {
    id: 'sword_copper',
    name: 'Espada de Cobre',
    tier: 2,
    damage: 28,
    attackSpeed: 310,
    critChance: 0.08,
    color: '#b45309',
    bladeColor: '#d97706',
    glowColor: 'rgba(217, 119, 6, 0.35)',
    description: 'Hoja cobriza forjada con minerales del bosque. Mayor filo.',
    sellPrice: 35,
    craftCost: { wood: 15, stone: 10 }
  },
  {
    id: 'sword_iron',
    name: 'Espada de Hierro',
    tier: 3,
    damage: 42,
    attackSpeed: 280,
    critChance: 0.10,
    color: '#475569',
    bladeColor: '#cbd5e1',
    glowColor: 'rgba(203, 213, 225, 0.4)',
    description: 'Hierro templado de alta resistencia. El arma clásica del aventurero.',
    sellPrice: 65,
    craftCost: { wood: 10, iron: 12, stone: 8 }
  },
  {
    id: 'sword_silver',
    name: 'Espada de Plata',
    tier: 4,
    damage: 58,
    attackSpeed: 260,
    critChance: 0.14,
    color: '#94a3b8',
    bladeColor: '#f1f5f9',
    glowColor: 'rgba(241, 245, 249, 0.5)',
    description: 'Brillo deslumbrante que purifica a los monstruos nocturnos.',
    sellPrice: 110,
    craftCost: { wood: 15, iron: 18, gold: 10 }
  },
  {
    id: 'sword_gold',
    name: 'Espada de Oro',
    tier: 5,
    damage: 75,
    attackSpeed: 240,
    critChance: 0.18,
    color: '#ca8a04',
    bladeColor: '#facc15',
    glowColor: 'rgba(250, 204, 21, 0.55)',
    description: 'Forjada en oro bendecido. Golpes críticos demoledores.',
    sellPrice: 180,
    craftCost: { wood: 20, gold: 25, stone: 15 }
  },
  {
    id: 'sword_diamond',
    name: 'Espada de Diamante',
    tier: 6,
    damage: 96,
    attackSpeed: 220,
    critChance: 0.22,
    color: '#0891b2',
    bladeColor: '#67e8f9',
    glowColor: 'rgba(103, 232, 249, 0.6)',
    description: 'Filo cristalino indestructible capaz de quebrar escamas de dragón.',
    sellPrice: 280,
    craftCost: { wood: 30, iron: 20, gems: 8, diamonds: 2 }
  },
  {
    id: 'sword_ruby',
    name: 'Espada de Rubí',
    tier: 7,
    damage: 120,
    attackSpeed: 210,
    critChance: 0.25,
    color: '#be123c',
    bladeColor: '#fb7185',
    glowColor: 'rgba(251, 113, 133, 0.65)',
    description: 'Cargada con el calor ardiente del núcleo volcánico.',
    sellPrice: 400,
    craftCost: { wood: 40, iron: 25, gems: 12, essence: 5 }
  },
  {
    id: 'sword_sapphire',
    name: 'Espada de Zafiro',
    tier: 8,
    damage: 145,
    attackSpeed: 200,
    critChance: 0.28,
    color: '#1d4ed8',
    bladeColor: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.7)',
    description: 'Envuelve cada tajo en ráfagas de escarcha mística helada.',
    sellPrice: 550,
    craftCost: { wood: 50, iron: 30, gems: 18, essence: 8 }
  },
  {
    id: 'sword_obsidian',
    name: 'Espada de Obsidiana',
    tier: 9,
    damage: 175,
    attackSpeed: 190,
    critChance: 0.32,
    color: '#1e1b4b',
    bladeColor: '#818cf8',
    glowColor: 'rgba(129, 140, 248, 0.75)',
    description: 'Vidrio volcánico forjado en las profundidades de la mina y mazmorra de lava.',
    sellPrice: 750,
    craftCost: { stone: 60, iron: 40, gems: 25, essence: 12 }
  },
  {
    id: 'sword_demonic',
    name: 'Espada Demoníaca del Vacío',
    tier: 10,
    damage: 220,
    attackSpeed: 175,
    critChance: 0.38,
    color: '#581c87',
    bladeColor: '#c084fc',
    glowColor: 'rgba(192, 132, 252, 0.85)',
    description: 'El arma prohibida que doblega la corrupción del Rey Liche.',
    sellPrice: 1200,
    craftCost: { iron: 60, gems: 35, essence: 20 }
  },
  // 4 LEGENDARY ELEMENTAL WEAPONS (Earned at 20/20 elemental quests or Master Forge!)
  {
    id: 'legendary_lava',
    name: 'Martillo-Espada del Núcleo de Magma',
    tier: 11,
    damage: 275,
    attackSpeed: 190,
    critChance: 0.40,
    color: '#9a3412',
    bladeColor: '#fb923c',
    glowColor: 'rgba(249, 115, 22, 0.95)',
    element: 'lava',
    isLegendary: true,
    passiveEffect: 'magma_burst',
    passiveDesc: 'Explosión Magma: +25% daño a Jefes y ondas volcánicas.',
    bonusBossDmg: 0.25,
    description: 'Arma legendaria de Lava. Recompensa MAX 20/20 de las misiones de Lava.',
    sellPrice: 2500,
    unlockAchievementId: 'ach_max_lava',
    craftCost: { stone: 120, iron: 80, gems: 45, essence: 25, diamonds: 6, stars: 8, bossDrop: { key: 'magmaCore', count: 3 } }
  },
  {
    id: 'legendary_fire',
    name: 'Filo Solar de la Bruja Ceniza',
    tier: 12,
    damage: 305,
    attackSpeed: 155,
    critChance: 0.46,
    color: '#991b1b',
    bladeColor: '#fde047',
    glowColor: 'rgba(239, 68, 68, 0.95)',
    element: 'fire',
    isLegendary: true,
    passiveEffect: 'burn',
    passiveDesc: 'Ignición Solar: Golpes veloces que infligen quemadura extra.',
    bonusBossDmg: 0.20,
    description: 'Arma legendaria de Fuego. Recompensa MAX 20/20 de las misiones de Fuego.',
    sellPrice: 2800,
    unlockAchievementId: 'ach_max_fire',
    craftCost: { wood: 140, iron: 90, gems: 50, essence: 30, diamonds: 7, stars: 9, bossDrop: { key: 'emberScale', count: 3 } }
  },
  {
    id: 'legendary_ice',
    name: 'Hoja Criogénica del Glaciar Eterno',
    tier: 13,
    damage: 335,
    attackSpeed: 165,
    critChance: 0.48,
    color: '#0369a1',
    bladeColor: '#bae6fd',
    glowColor: 'rgba(56, 189, 248, 0.95)',
    element: 'ice',
    isLegendary: true,
    passiveEffect: 'frost_slow',
    passiveDesc: 'Escarcha Eterna: Ralentiza enemigos y restaura escudo al golpear.',
    bonusBossDmg: 0.22,
    description: 'Arma legendaria de Hielo. Recompensa MAX 20/20 de las misiones de Hielo.',
    sellPrice: 3200,
    unlockAchievementId: 'ach_max_ice',
    craftCost: { iron: 100, gems: 55, essence: 35, dreamEssence: 12, diamonds: 8, stars: 10, bossDrop: { key: 'frostHeart', count: 3 } }
  },
  {
    id: 'legendary_infernal',
    name: 'Segadora del Trono del Liche',
    tier: 14,
    damage: 385,
    attackSpeed: 150,
    critChance: 0.52,
    color: '#4c1d95',
    bladeColor: '#e879f9',
    glowColor: 'rgba(168, 85, 247, 0.95)',
    element: 'infernal',
    isLegendary: true,
    passiveEffect: 'soul_drain',
    passiveDesc: 'Drenaje de Almas: +30% a Jefes y roba 8% del daño como HP.',
    bonusBossDmg: 0.30,
    lifeSteal: 0.08,
    description: 'Arma legendaria Infernal. Recompensa MAX 20/20 de las misiones Infernales.',
    sellPrice: 4000,
    unlockAchievementId: 'ach_max_infernal',
    craftCost: { iron: 120, gems: 70, essence: 45, dreamEssence: 20, diamonds: 10, stars: 12, bossDrop: { key: 'soulShard', count: 3 } }
  },
  {
    id: 'sword_imagination',
    name: 'Espada Prismática del Soñador',
    tier: 15,
    damage: 420,
    attackSpeed: 140,
    critChance: 0.55,
    color: '#db2777',
    bladeColor: '#f5d0fe',
    glowColor: 'rgba(244, 114, 182, 0.95)',
    element: 'imagination',
    isLegendary: true,
    passiveEffect: 'prism_echo',
    passiveDesc: 'Eco Onírico: +35% daño a Jefes, roba 6% HP y destello prismático.',
    bonusBossDmg: 0.35,
    lifeSteal: 0.06,
    description: 'Reliquia suprema forjada únicamente con Esencia de Sueños del Reino de la Imaginación.',
    sellPrice: 5000,
    craftCost: { gems: 80, essence: 50, dreamEssence: 35, diamonds: 12, stars: 15, bossDrop: { key: 'voidCrystal', count: 3 } }
  }
];

// Pickaxe Tiers for Mining (7 tiers)
export const PICKAXE_TIERS: PickaxeTier[] = [
  {
    id: 0,
    name: 'Pico Rústico de Madera',
    material: 'Madera Robusta',
    miningPower: 15,
    mineSpeed: 400,
    cost: { wood: 10 },
    color: '#854d0e',
    description: 'Pico básico para picar piedras superficiales.'
  },
  {
    id: 1,
    name: 'Pico de Piedra',
    material: 'Piedra Compacta',
    miningPower: 28,
    mineSpeed: 340,
    cost: { wood: 15, stone: 20 },
    color: '#64748b',
    description: 'Permite extraer hierro y minerales profundos.'
  },
  {
    id: 2,
    name: 'Pico de Hierro Templado',
    material: 'Hierro Templado',
    miningPower: 45,
    mineSpeed: 280,
    cost: { wood: 25, iron: 15, stone: 25 },
    color: '#94a3b8',
    description: 'Rompe vetas de oro y gemas con facilidad.'
  },
  {
    id: 3,
    name: 'Pico de Oro Mágico',
    material: 'Oro Mágico',
    miningPower: 70,
    mineSpeed: 230,
    cost: { wood: 35, gold: 20, iron: 20 },
    color: '#eab308',
    description: 'Extracción veloz con chispas de luz en la oscuridad.'
  },
  {
    id: 4,
    name: 'Pico de Diamante Ancestral',
    material: 'Diamante Supremo',
    miningPower: 110,
    mineSpeed: 180,
    cost: { wood: 50, iron: 30, gold: 30 },
    color: '#06b6d4',
    description: 'El pico legendario de las profundidades subterráneas.'
  },
  {
    id: 5,
    name: 'Pico de Obsidiana Abisal',
    material: 'Obsidiana Volcánica',
    miningPower: 155,
    mineSpeed: 155,
    cost: { wood: 60, stone: 80, iron: 45, gems: 12 },
    color: '#7c3aed',
    description: 'Quiebra cristales de magma y roca infernal de un golpe.'
  },
  {
    id: 6,
    name: 'Pico Celestial Prismático',
    material: 'Cristal Onírico',
    miningPower: 220,
    mineSpeed: 130,
    cost: { wood: 80, iron: 60, gems: 25, dreamEssence: 12 },
    color: '#f472b6',
    description: 'Herramienta mítica del Reino de la Imaginación.'
  }
];

// Axe Tiers for Woodcutting (7 tiers)
export const AXE_TIERS: AxeTier[] = [
  {
    id: 0,
    name: 'Hacha de Piedra',
    material: 'Piedra Rústica',
    damage: 20,
    chopSpeed: 380,
    woodCost: 0,
    color: '#8c7e72',
    bladeColor: '#a89f91',
    description: 'Hacha inicial para recolectar leña.'
  },
  {
    id: 1,
    name: 'Hacha de Hierro',
    material: 'Hierro Forjado',
    damage: 35,
    chopSpeed: 320,
    woodCost: 25,
    color: '#94a3b8',
    bladeColor: '#e2e8f0',
    description: 'Tala rápida de árboles y buen daño.'
  },
  {
    id: 2,
    name: 'Hacha de Acero',
    material: 'Acero Templado',
    damage: 55,
    chopSpeed: 270,
    woodCost: 60,
    color: '#64748b',
    bladeColor: '#cbd5e1',
    description: 'Corta árboles antiguos en un instante.'
  },
  {
    id: 3,
    name: 'Hacha Volcánica',
    material: 'Magma Cristalizado',
    damage: 85,
    chopSpeed: 230,
    woodCost: 120,
    color: '#ea580c',
    bladeColor: '#f97316',
    description: 'Prende fuego a la madera y duplica el rendimiento.'
  },
  {
    id: 4,
    name: 'Hacha Mítica de Diamante',
    material: 'Diamante Supremo',
    damage: 130,
    chopSpeed: 190,
    woodCost: 220,
    color: '#06b6d4',
    bladeColor: '#67e8f9',
    description: 'El hacha suprema del maestro leñador.'
  },
  {
    id: 5,
    name: 'Hacha Glacial de Escarcha',
    material: 'Hielo Perpetuo',
    damage: 185,
    chopSpeed: 165,
    woodCost: 300,
    extraCost: { iron: 30, gems: 12 },
    color: '#38bdf8',
    bladeColor: '#e0f2fe',
    description: 'Tala árboles ancestrales congelando sus raíces.'
  },
  {
    id: 6,
    name: 'Hacha Astral de la Imaginación',
    material: 'Luz Onírica',
    damage: 250,
    chopSpeed: 140,
    woodCost: 420,
    extraCost: { iron: 45, gems: 22, dreamEssence: 10 },
    color: '#e879f9',
    bladeColor: '#fae8ff',
    description: 'Obra maestra definitiva forjada entre mundos.'
  }
];

// Fishing Rod Tiers (4 tiers)
export const FISHING_ROD_TIERS: FishingRodTier[] = [
  {
    id: 0,
    name: 'Caña de Roble',
    fishBonus: 0,
    speedBonus: 0,
    cost: { wood: 15, iron: 3 },
    color: '#92400e',
    description: 'Caña confiable para el estanque del Bosque Esmeralda.'
  },
  {
    id: 1,
    name: 'Caña de Hierro Reforzado',
    fishBonus: 1,
    speedBonus: 0.15,
    cost: { wood: 30, iron: 12 },
    color: '#94a3b8',
    description: '+1 pez extra por captura en cualquier lago.'
  },
  {
    id: 2,
    name: 'Caña de Zafiro Glacial',
    fishBonus: 2,
    speedBonus: 0.3,
    cost: { wood: 45, iron: 20, gems: 8 },
    color: '#38bdf8',
    description: '+2 peces extra y probabilidad de esencia mágica.'
  },
  {
    id: 3,
    name: 'Caña Astral de Sueños',
    fishBonus: 3,
    speedBonus: 0.45,
    cost: { wood: 65, gems: 16, dreamEssence: 8 },
    color: '#e879f9',
    description: '+3 peces extra y pesca tesoros prismáticos.'
  }
];

// Craftable Armor Sets (6 tiers)
export const ARMORS_DATABASE: ArmorItem[] = [
  {
    id: 'armor_leather',
    name: 'Coraza del Leñador',
    tier: 1,
    defense: 0.10,
    bonusHp: 25,
    color: '#92400e',
    icon: '🥋',
    description: 'Reduce el daño recibido en 10% y otorga +25 HP máximo.',
    craftCost: { wood: 25, stone: 10 }
  },
  {
    id: 'armor_iron',
    name: 'Armadura de Hierro',
    tier: 2,
    defense: 0.18,
    bonusHp: 55,
    color: '#64748b',
    icon: '🛡️',
    description: 'Reduce el daño recibido en 18% y otorga +55 HP máximo.',
    craftCost: { iron: 25, stone: 25 }
  },
  {
    id: 'armor_lava',
    name: 'Armadura de Basalto y Lava',
    tier: 3,
    defense: 0.25,
    bonusHp: 90,
    color: '#ea580c',
    icon: '🌋',
    element: 'lava',
    description: 'Reduce el daño en 25%, +90 HP e inmunidad parcial a magma.',
    craftCost: { iron: 35, stone: 50, gems: 10, essence: 6, diamonds: 2, bossDrop: { key: 'magmaCore', count: 1 } }
  },
  {
    id: 'armor_ice',
    name: 'Cota Glacial del Yeti',
    tier: 4,
    defense: 0.30,
    bonusHp: 130,
    color: '#0ea5e9',
    icon: '❄️',
    element: 'ice',
    description: 'Reduce el daño en 30%, +130 HP y tracción en hielo.',
    craftCost: { iron: 45, gems: 18, essence: 10, diamonds: 4, stars: 3, bossDrop: { key: 'frostHeart', count: 1 } }
  },
  {
    id: 'armor_infernal',
    name: 'Égida del Rey Liche',
    tier: 5,
    defense: 0.36,
    bonusHp: 180,
    color: '#9333ea',
    icon: '😈',
    element: 'infernal',
    description: 'Reduce el daño en 36% y otorga +180 HP máximo.',
    craftCost: { iron: 65, gems: 28, essence: 18, diamonds: 6, stars: 5, bossDrop: { key: 'soulShard', count: 2 } }
  },
  {
    id: 'armor_imagination',
    name: 'Manto Prismático del Soñador',
    tier: 6,
    defense: 0.44,
    bonusHp: 250,
    color: '#ec4899',
    icon: '🌈',
    element: 'imagination',
    description: 'Armadura suprema: -44% daño recibido y +250 HP máximo.',
    craftCost: { gems: 40, essence: 25, dreamEssence: 18, diamonds: 8, stars: 8, bossDrop: { key: 'voidCrystal', count: 2 } }
  }
];

// Artifacts Database (10 Artifacts including Elemental Milestones & Imagination Relics)
export const ARTIFACTS_DATABASE: Record<ArtifactId, ArtifactItem> = {
  hermes_boots: {
    id: 'hermes_boots',
    name: 'Botas de Hermes',
    icon: '🥾💨',
    description: 'Aumenta permanentemente la velocidad de movimiento en un +35%.',
    bonusSpeed: 45,
    craftCost: { wood: 40, iron: 20, gems: 8 }
  },
  life_amulet: {
    id: 'life_amulet',
    name: 'Amuleto de Vida',
    icon: '💖✨',
    description: 'Regenera salud continuamente con cada latido sagrado.',
    hpRegen: 5,
    craftCost: { wood: 35, gems: 10, essence: 6 }
  },
  fire_ring: {
    id: 'fire_ring',
    name: 'Anillo de Fuego',
    icon: '💍🔥',
    description: 'Imbuye tus armas con fuego (+12% daño y quemadura).',
    burnEffect: true,
    bonusDamagePct: 0.12,
    craftCost: { iron: 25, gems: 10, essence: 8 }
  },
  mana_necklace: {
    id: 'mana_necklace',
    name: 'Collar Arcano de Maná',
    icon: '🔮💎',
    description: 'Regenera Maná rápidamente para lanzar más proyectiles mágicos.',
    manaRegen: 8,
    craftCost: { wood: 30, essence: 10, gems: 8 }
  },
  lava_guard: {
    id: 'lava_guard',
    name: 'Pechera de Lava',
    icon: '🛡️🌋',
    description: 'Otorga inmunidad total contra el daño de los charcos de magma.',
    lavaImmunity: true,
    damageReduction: 0.1,
    craftCost: { stone: 60, iron: 25, gems: 10 }
  },
  frost_cleats: {
    id: 'frost_cleats',
    name: 'Botas de Escarcha',
    icon: '⛸️❄️',
    description: 'Tracción perfecta sobre hielo sin resbalar e inmunidad a congelación.',
    iceTraction: true,
    bonusSpeed: 20,
    craftCost: { iron: 20, gems: 10, essence: 6 }
  },
  magma_core: {
    id: 'magma_core',
    name: 'Corazón de Magma',
    icon: '🌋🔥',
    description: 'Inmunidad a lava, +18% daño y regeneración de vida ardiente.',
    lavaImmunity: true,
    bonusDamagePct: 0.18,
    hpRegen: 3,
    craftCost: { stone: 90, gems: 18, essence: 14, diamonds: 3, stars: 3, bossDrop: { key: 'magmaCore', count: 2 } }
  },
  ice_heart: {
    id: 'ice_heart',
    name: 'Corazón de Escarcha',
    icon: '💠❄️',
    description: 'Tracción en hielo, +12% crítico y -12% daño recibido.',
    iceTraction: true,
    bonusCrit: 0.12,
    damageReduction: 0.12,
    craftCost: { iron: 40, gems: 18, essence: 14, diamonds: 4, stars: 4, bossDrop: { key: 'frostHeart', count: 2 } }
  },
  soul_lantern: {
    id: 'soul_lantern',
    name: 'Farol de Almas',
    icon: '🪔💜',
    description: '+20% daño, +10 regen MP y +6 regen HP en las profundidades.',
    bonusDamagePct: 0.20,
    hpRegen: 6,
    manaRegen: 10,
    craftCost: { iron: 45, gems: 22, essence: 20, diamonds: 5, stars: 6, bossDrop: { key: 'soulShard', count: 2 } }
  },
  dream_crown: {
    id: 'dream_crown',
    name: 'Corona del Soñador',
    icon: '👑🌈',
    description: 'Reliquia de la Imaginación: +25% daño, +15% crítico y +30 velocidad.',
    bonusDamagePct: 0.25,
    bonusCrit: 0.15,
    bonusSpeed: 30,
    craftCost: { gems: 25, essence: 18, dreamEssence: 14, diamonds: 6, stars: 8, bossDrop: { key: 'voidCrystal', count: 2 } }
  }
};

// 3 Playable Classes Specifications
export const CLASS_PROFILES: Record<PlayerClass, {
  name: string;
  title: string;
  icon: string;
  description: string;
  hpMod: number;
  mpMod: number;
  speedMod: number;
  woodChopMod: number;
  miningMod: number;
  magicDamageMod: number;
  magicCostMod: number;
}> = {
  lumberjack: {
    name: 'El Leñador',
    title: 'Héroe del Bosque',
    icon: '🪓',
    description: 'Equilibrado y resistente. Obtiene +50% de madera al talar y +30% de daño al usar hachas.',
    hpMod: 1.0,
    mpMod: 1.0,
    speedMod: 1.0,
    woodChopMod: 1.5,
    miningMod: 1.0,
    magicDamageMod: 1.0,
    magicCostMod: 1.0
  },
  dwarf: {
    name: 'El Enano Minero',
    title: 'Señor del Subsuelo',
    icon: '⛏️',
    description: 'Tanque pesado. +50% de HP máximo y duplica el rendimiento de minerales y gemas, pero es un 10% más lento.',
    hpMod: 1.5,
    mpMod: 0.8,
    speedMod: 0.9,
    woodChopMod: 1.0,
    miningMod: 2.0,
    magicDamageMod: 0.9,
    magicCostMod: 1.1
  },
  mage: {
    name: 'La Elfa Maga',
    title: 'Maestra de los Arcanos',
    icon: '🔮',
    description: 'Frágil pero devastadora a distancia. -20% HP pero +100% de Maná y hechizos mágicos con +40% de poder.',
    hpMod: 0.8,
    mpMod: 2.0,
    speedMod: 1.05,
    woodChopMod: 0.9,
    miningMod: 0.9,
    magicDamageMod: 1.4,
    magicCostMod: 0.75
  }
};

// Apply difficulty scaling to enemy config cleanly
export function applyDifficultyToEnemy(base: EnemyConfig, difficulty: DifficultyMode): EnemyConfig {
  const prof = DIFFICULTY_PROFILES[difficulty] || DIFFICULTY_PROFILES.normal;
  if (base.isPassiveAnimal) return { ...base };
  const scaledHp = Math.max(24, Math.round(base.hp * prof.hpMult));
  const aggroCooldownMult = difficulty === 'extreme' ? 0.78 : 1.0;
  return {
    ...base,
    level: base.level ?? (base.isBoss ? 12 : base.isMiniBoss ? 8 : 3),
    hp: scaledHp,
    maxHp: scaledHp,
    damage: Math.max(4, Math.round(base.damage * prof.dmgMult)),
    speed: Math.round(base.speed * prof.speedMult),
    attackCooldown: Math.max(0.55, Number((base.attackCooldown * aggroCooldownMult).toFixed(2))),
    xpValue: Math.max(8, Math.round(base.xpValue * prof.rewardMult)),
    goldDrop: Math.max(2, Math.round(base.goldDrop * prof.rewardMult)),
  };
}

export function getDifficultyRewardMult(difficulty: DifficultyMode): number {
  return (DIFFICULTY_PROFILES[difficulty] || DIFFICULTY_PROFILES.normal).rewardMult;
}

// Gacha RPG Ascension / Breakthrough Tiers (Lv. 1 -> 100+)
export interface AscensionTier {
  id: string;
  name: string;
  badge: string;
  minLevel: number;
  maxLevel: number;
  color: string;
  atkBonusPct: number;
  hpBonusPct: number;
}

export const ASCENSION_TIERS: AscensionTier[] = [
  { id: 'novice', name: 'Discípulo', badge: 'I', minLevel: 1, maxLevel: 9, color: '#94a3b8', atkBonusPct: 0, hpBonusPct: 0 },
  { id: 'wanderer', name: 'Errante Marcial', badge: 'II', minLevel: 10, maxLevel: 19, color: '#4ade80', atkBonusPct: 0.08, hpBonusPct: 0.08 },
  { id: 'blade', name: 'Espadachín', badge: 'III', minLevel: 20, maxLevel: 34, color: '#38bdf8', atkBonusPct: 0.16, hpBonusPct: 0.16 },
  { id: 'master', name: 'Maestro de Acero', badge: 'IV', minLevel: 35, maxLevel: 49, color: '#818cf8', atkBonusPct: 0.25, hpBonusPct: 0.24 },
  { id: 'grandmaster', name: 'Gran Maestro', badge: 'V', minLevel: 50, maxLevel: 69, color: '#c084fc', atkBonusPct: 0.36, hpBonusPct: 0.35 },
  { id: 'warlord', name: 'Señor de Shy Wu Zar', badge: 'VI', minLevel: 70, maxLevel: 84, color: '#fb923c', atkBonusPct: 0.5, hpBonusPct: 0.48 },
  { id: 'legend', name: 'Leyenda Inmortal', badge: 'VII', minLevel: 85, maxLevel: 99, color: '#facc15', atkBonusPct: 0.68, hpBonusPct: 0.65 },
  { id: 'cosmic', name: 'Ascendido Cósmico', badge: '✦', minLevel: 100, maxLevel: 999, color: '#f0abfc', atkBonusPct: 1.0, hpBonusPct: 1.0 },
];

export function getAscensionTier(level: number): AscensionTier {
  for (let i = ASCENSION_TIERS.length - 1; i >= 0; i--) {
    if (level >= ASCENSION_TIERS[i].minLevel) return ASCENSION_TIERS[i];
  }
  return ASCENSION_TIERS[0];
}

// Balanced Zan Dur RPG Level & XP Formula (Lv. 1 -> 100+ steady rewarding curve)
export function getXpThreshold(level: number): number {
  const safeLv = Math.max(1, level);
  if (safeLv === 1) return 65;
  return Math.floor(65 + safeLv * 38 + Math.pow(safeLv, 1.56) * 7);
}

export function canLevelUp(currentXp: number, currentLevel: number): boolean {
  return currentXp >= getXpThreshold(currentLevel);
}

export function getLevelMilestoneBonus(newLevel: number): { gold: number; essence: number; isAscension: boolean } {
  const isAscension = [10, 20, 35, 50, 70, 85, 100].includes(newLevel);
  if (isAscension) {
    return { gold: 150 + newLevel * 6, essence: 3 + Math.floor(newLevel / 15), isAscension: true };
  }
  if (newLevel % 5 === 0) {
    return { gold: 80 + newLevel * 3, essence: 2, isAscension: false };
  }
  return { gold: 0, essence: 0, isAscension: false };
}

// Level Up with Stat Points, Scaling & Gacha Breakthrough Milestones!
export function applyLevelUp(stats: PlayerStats): PlayerStats {
  const threshold = getXpThreshold(stats.level);
  const newLevel = stats.level + 1;
  const classProf = CLASS_PROFILES[stats.playerClass];
  const milestone = getLevelMilestoneBonus(newLevel);
  const hpBonus = Math.round((16 + (milestone.isAscension ? 28 : 0)) * classProf.hpMod);
  const mpBonus = Math.round((10 + (milestone.isAscension ? 16 : 0)) * classProf.mpMod);

  const newMaxHp = stats.maxHp + hpBonus;
  const newMaxMp = stats.maxMp + mpBonus;

  return {
    ...stats,
    level: newLevel,
    xp: Math.max(0, stats.xp - threshold),
    nextXp: getXpThreshold(newLevel),
    statPoints: stats.statPoints + (milestone.isAscension ? 5 : 3),
    gold: stats.gold + milestone.gold,
    totalGoldEarned: (stats.totalGoldEarned || 0) + milestone.gold,
    magicEssence: stats.magicEssence + milestone.essence,
    maxHp: newMaxHp,
    hp: newMaxHp,
    maxMp: newMaxMp,
    mp: newMaxMp
  };
}

// Stat Allocation calculation
export function allocateStat(
  stats: PlayerStats, 
  statType: 'fuerza' | 'vida' | 'agilidad'
): PlayerStats {
  if (stats.statPoints <= 0) return stats;

  const next = { ...stats, statPoints: stats.statPoints - 1 };
  if (statType === 'fuerza') {
    next.fuerza += 1;
  } else if (statType === 'vida') {
    next.vida += 1;
    const hpGain = Math.round(15 * CLASS_PROFILES[stats.playerClass].hpMod);
    next.maxHp += hpGain;
    next.hp = Math.min(next.maxHp, next.hp + hpGain);
  } else if (statType === 'agilidad') {
    next.agilidad += 1;
  }
  return next;
}

// Attack Damage calculation including Sword + Forge Upgrade (+Nv) + Legendary Passives + Artifact + Companion + Fuerza + Crits
export function calculatePlayerDamage(
  swordId: string,
  stats: PlayerStats,
  isWhirlwind: boolean = false,
  targetIsBoss: boolean = false
): { damage: number; isCrit: boolean; lifeStealHeal: number; passiveEffect?: SwordItem['passiveEffect'] } {
  const sword = SWORDS_DATABASE.find(s => s.id === swordId) || SWORDS_DATABASE[0];
  const upgradeLv = stats.weaponUpgrades?.[sword.id] || 0;
  const upgradeBonus = calculateWeaponUpgradeBonus(upgradeLv);
  const art = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;
  const compBonus = getCompanionBonuses(stats);
  const ascension = getAscensionTier(stats.level);
  const fuerzaBonus = stats.fuerza * 4;
  const armorSetBonus = calculateFullArmorSetBonuses(stats);
  const durabilityMult = getDurabilityMultiplier(getWeaponDurability(stats, sword.id));
  let baseDmg = (sword.damage * upgradeBonus.damageMult * durabilityMult + fuerzaBonus + armorSetBonus.bonusAtk) * (1 + ascension.atkBonusPct);

  if (art?.bonusDamagePct) {
    baseDmg *= 1 + art.bonusDamagePct;
  }
  if (compBonus.atkPct > 0) {
    baseDmg *= 1 + compBonus.atkPct;
  }
  if (targetIsBoss && sword.bonusBossDmg) {
    baseDmg *= 1 + sword.bonusBossDmg;
  }
  if (stats.curseTimer > 0) {
    baseDmg *= 0.75;
  }

  const totalCritChance = Math.min(
    0.85,
    sword.critChance + upgradeBonus.bonusCrit + armorSetBonus.critBonus + stats.agilidad * 0.015 + (art?.bonusCrit ?? 0) + compBonus.critPct
  );
  const isCrit = Math.random() < totalCritChance;

  let finalDmg = isCrit ? Math.round(baseDmg * 2.0) : Math.round(baseDmg);
  if (isWhirlwind) {
    finalDmg = Math.round(finalDmg * 1.6);
  }

  const lifeStealHeal = sword.lifeSteal ? Math.max(1, Math.round(finalDmg * sword.lifeSteal)) : 0;

  return { damage: finalDmg, isCrit, lifeStealHeal, passiveEffect: sword.passiveEffect };
}

// Magic Spell Damage
export function calculateMagicDamage(stats: PlayerStats): number {
  const classProf = CLASS_PROFILES[stats.playerClass];
  const art = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;
  const compBonus = getCompanionBonuses(stats);
  const ascension = getAscensionTier(stats.level);
  let baseMagic = (45 + stats.fuerza * 3.5 + stats.level * 4) * (1 + ascension.atkBonusPct);
  if (art?.bonusDamagePct) baseMagic *= 1 + art.bonusDamagePct;
  if (compBonus.atkPct > 0) baseMagic *= 1 + compBonus.atkPct;
  return Math.round(baseMagic * classProf.magicDamageMod);
}

// Pickaxe damage to rocks and ore veins
export function calculateMiningPower(stats: PlayerStats): number {
  const pick = PICKAXE_TIERS[Math.min(stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)];
  const classProf = CLASS_PROFILES[stats.playerClass];
  const durabilityMult = getDurabilityMultiplier(getToolDurability(stats, 'pickaxe'));
  return Math.round((pick.miningPower * durabilityMult + stats.fuerza * 2.5) * classProf.miningMod);
}

// Total defense reduction from 5-piece armor set (with +12% harmony) + legacy armor + armor upgrade (+Nv) + artifact
export function calculateDefenseReduction(stats: PlayerStats): number {
  const armorSetBonus = calculateFullArmorSetBonuses(stats);
  const armor = stats.equippedArmorId ? ARMORS_DATABASE.find(a => a.id === stats.equippedArmorId) : null;
  const armorUpgradeLv = armor ? (stats.armorUpgrades?.[armor.id] || 0) : 0;
  const armorUpgradeBonus = calculateArmorUpgradeBonus(armorUpgradeLv);
  const armorDurMult = armor ? getDurabilityMultiplier(getArmorDurability(stats, armor.id)) : 1;
  const legacyDef = armorSetBonus.equippedCount > 0 ? 0 : (armor?.defense ?? 0) * armorDurMult;
  const art = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;
  return Math.min(0.82, armorSetBonus.defense + legacyDef + armorUpgradeBonus.bonusDefense * armorDurMult + (art?.damageReduction ?? 0));
}

export interface ExtendedForgeCost {
  wood?: number;
  stone?: number;
  iron?: number;
  gold?: number;
  gems?: number;
  essence?: number;
  dreamEssence?: number;
  diamonds?: number;
  stars?: number;
  bossDrop?: { key: keyof PlayerStats['bossDrops']; count: number };
}

export function canAffordForgeCost(stats: PlayerStats, cost?: ExtendedForgeCost): boolean {
  if (!cost) return false;
  const totalGems = stats.gems.ruby + stats.gems.sapphire + stats.gems.emerald;
  if (stats.wood < (cost.wood || 0)) return false;
  if (stats.stone < (cost.stone || 0)) return false;
  if (stats.iron < (cost.iron || 0)) return false;
  if (stats.gold < (cost.gold || 0)) return false;
  if (totalGems < (cost.gems || 0)) return false;
  if (stats.magicEssence < (cost.essence || 0)) return false;
  if ((stats.dreamEssence || 0) < (cost.dreamEssence || 0)) return false;
  if ((stats.diamonds || 0) < (cost.diamonds || 0)) return false;
  if ((stats.stars || 0) < (cost.stars || 0)) return false;
  if (cost.bossDrop && (stats.bossDrops?.[cost.bossDrop.key] || 0) < cost.bossDrop.count) return false;
  return true;
}

export function deductForgeCostFromStats(stats: PlayerStats, cost?: ExtendedForgeCost): boolean {
  if (!canAffordForgeCost(stats, cost) || !cost) return false;
  stats.wood -= cost.wood || 0;
  stats.stone -= cost.stone || 0;
  stats.iron -= cost.iron || 0;
  stats.gold -= cost.gold || 0;
  stats.magicEssence -= cost.essence || 0;
  stats.dreamEssence = (stats.dreamEssence || 0) - (cost.dreamEssence || 0);
  stats.diamonds = (stats.diamonds || 0) - (cost.diamonds || 0);
  stats.stars = (stats.stars || 0) - (cost.stars || 0);
  if (cost.bossDrop) {
    stats.bossDrops = {
      ...stats.bossDrops,
      [cost.bossDrop.key]: Math.max(0, (stats.bossDrops?.[cost.bossDrop.key] || 0) - cost.bossDrop.count),
    };
  }
  let rem = cost.gems || 0;
  for (const key of ['ruby', 'sapphire', 'emerald'] as const) {
    if (rem <= 0) break;
    const take = Math.min(stats.gems[key], rem);
    stats.gems[key] -= take;
    rem -= take;
  }
  return true;
}

// Roguelite Death Penalty Calculation: loses 20% gold and 10% xp, respawns with 50% HP
export function calculateDeathPenalty(stats: PlayerStats): {
  lostGold: number;
  lostXp: number;
  respawnHp: number;
  newStats: PlayerStats;
} {
  const lostGold = Math.floor(stats.gold * 0.20);
  const lostXp = Math.floor(stats.xp * 0.10);
  const respawnHp = Math.max(20, Math.floor(stats.maxHp * 0.50));

  const newStats: PlayerStats = {
    ...stats,
    gold: Math.max(0, stats.gold - lostGold),
    xp: Math.max(0, stats.xp - lostXp),
    hp: respawnHp,
    mp: stats.maxMp,
    deathCount: stats.deathCount + 1,
    poisonTimer: 0,
    curseTimer: 0,
    iceShieldTimer: 0
  };

  return { lostGold, lostXp, respawnHp, newStats };
}

// Hazard Damage (respects both legacy armor and 5-piece equippedArmorSet)
export function calculateHazardDamage(
  hazardType: 'lava' | 'fire_vent' | 'slippery_ice' | 'spike_trap' | 'darkness',
  stats: PlayerStats
): number {
  const equippedArtifact = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;
  const armor = stats.equippedArmorId ? ARMORS_DATABASE.find(a => a.id === stats.equippedArmorId) : null;
  const setPieces = Object.values(stats.equippedArmorSet || {}).filter((id): id is string => Boolean(id));
  const heatResistCount = setPieces.filter(
    (id) => id.includes('dragon') || id.includes('celestial')
  ).length;
  const armorDef = calculateDefenseReduction(stats);

  switch (hazardType) {
    case 'lava':
      if (equippedArtifact?.lavaImmunity || armor?.element === 'lava' || heatResistCount >= 3) return 0;
      if (heatResistCount >= 1) return 6;
      return 12;
    case 'fire_vent':
      if (equippedArtifact?.lavaImmunity || heatResistCount >= 3) return 4;
      if (heatResistCount >= 1) return 8;
      return 14;
    case 'slippery_ice':
      return 0;
    case 'spike_trap':
      return Math.max(5, Math.round(16 * (1 - armorDef * 0.45)));
    case 'darkness':
      if (equippedArtifact?.id === 'soul_lantern' || setPieces.some((id) => id.includes('celestial'))) return 2;
      return 6;
    default:
      return 5;
  }
}

// Tree Drops calculation (core wood capped at max 3; axe tier & class meaningfully scale XP/gold)
export function getTreeDrops(
  treeType: 'pine' | 'oak' | 'ancient' | 'autumn' | 'mystic',
  axeTierIndex: number,
  playerClass: PlayerClass = 'lumberjack'
) {
  const classProf = CLASS_PROFILES[playerClass];
  const tier = Math.max(0, Math.min(6, axeTierIndex));
  const rawBase =
    treeType === 'ancient' || treeType === 'mystic'
      ? 3
      : treeType === 'autumn' || treeType === 'oak'
        ? 2.2
        : 1.6;
  const wood = Math.max(1, Math.min(3, Math.round((rawBase + Math.min(0.6, tier * 0.1)) * Math.min(1.15, classProf.woodChopMod))));
  const xpMult = playerClass === 'lumberjack' ? 1.2 : 1.0;
  const goldBonus = tier + (playerClass === 'lumberjack' ? 2 : 0);

  switch (treeType) {
    case 'oak':
      return { wood, gold: 4 + goldBonus, xp: Math.round((18 + tier * 3) * xpMult) };
    case 'autumn':
      return { wood, gold: 5 + goldBonus, xp: Math.round((22 + tier * 3) * xpMult) };
    case 'mystic':
      return { wood: 3, gold: 8 + goldBonus, xp: Math.round((34 + tier * 4) * xpMult) };
    case 'ancient':
      return { wood: 3, gold: 10 + goldBonus, xp: Math.round((40 + tier * 4) * xpMult) };
    case 'pine':
    default:
      return { wood, gold: 2 + goldBonus, xp: Math.round((12 + tier * 2) * xpMult) };
  }
}

// Ore drops calculation (core resources capped at max 3; miner class scales XP/gold rewards)
export function getOreDrops(
  type: 'rock' | 'coal' | 'iron' | 'gold' | 'diamond' | 'ruby' | 'sapphire' | 'emerald' | 'dream_crystal',
  playerClass: PlayerClass = 'lumberjack'
) {
  const mult = Math.min(1.25, CLASS_PROFILES[playerClass].miningMod);
  const xpMult = playerClass === 'dwarf' ? 1.25 : 1.0;
  const goldBonus = playerClass === 'dwarf' ? 3 : 0;
  const cap3 = (v: number) => Math.max(1, Math.min(3, Math.round(v)));
  switch (type) {
    case 'coal':
      return { stone: cap3(1 * mult), coal: cap3(2 * mult), iron: 0, goldOre: 0, gold: 5 + goldBonus, xp: Math.round(18 * xpMult) };
    case 'iron':
      return { stone: cap3(2 * mult), iron: cap3(1 * mult), goldOre: 0, gold: 7 + goldBonus, xp: Math.round(24 * xpMult) };
    case 'gold':
      return { stone: cap3(1 * mult), iron: 0, goldOre: cap3(1.5 * mult), gold: 18 + goldBonus, xp: Math.round(38 * xpMult), stars: 1 };
    case 'diamond':
      return { stone: 1, iron: 0, goldOre: 0, diamonds: 1, gold: 32 + goldBonus, xp: Math.round(72 * xpMult) };
    case 'ruby':
      return { stone: 1, ruby: 1, diamonds: 1, gold: 30 + goldBonus, xp: Math.round(62 * xpMult) };
    case 'sapphire':
      return { stone: 1, sapphire: 1, diamonds: 1, gold: 30 + goldBonus, xp: Math.round(62 * xpMult) };
    case 'emerald':
      return { stone: 1, emerald: 1, diamonds: 1, gold: 30 + goldBonus, xp: Math.round(62 * xpMult) };
    case 'dream_crystal':
      return { stone: 1, dreamEssence: 1, diamonds: 1, stars: 1, gold: 40 + goldBonus, xp: Math.round(78 * xpMult) };
    case 'rock':
    default:
      return { stone: cap3(2.4 * mult), iron: 0, goldOre: 0, gold: 2 + goldBonus, xp: Math.round(12 * xpMult) };
  }
}

// Promo Codes
export interface PromoReward {
  code: string;
  gold: number;
  wood: number;
  stone?: number;
  iron?: number;
  gems?: { ruby?: number; sapphire?: number; emerald?: number };
  potions?: number;
  swordId?: string;
  artifactId?: ArtifactId;
  message: string;
}

export const PROMO_CODES: Record<string, PromoReward> = {
  'MADERA100': {
    code: 'MADERA100',
    gold: 150,
    wood: 100,
    message: '¡Código Canjeado! Recibiste 100 de Madera y 150 de Oro.'
  },
  'DIAMANTE': {
    code: 'DIAMANTE',
    gold: 200,
    wood: 50,
    gems: { ruby: 2, sapphire: 2, emerald: 2 },
    message: '¡Tesoro Precioso! Recibiste 2 Rubíes, 2 Zafiros, 2 Esmeraldas y 200 de Oro.'
  },
  'INMORTAL': {
    code: 'INMORTAL',
    gold: 250,
    wood: 40,
    potions: 5,
    message: '¡Elixir de Inmortalidad! Recibiste 5 Pociones de Vida + 5 de Maná.'
  },
  'LUMBERJACK2024': {
    code: 'LUMBERJACK2024',
    gold: 300,
    wood: 50,
    swordId: 'sword_silver',
    message: '¡Código Canjeado! Recibiste 300 de Oro, 50 de Madera y una Espada de Plata.'
  },
  'TERRARIA': {
    code: 'TERRARIA',
    gold: 500,
    wood: 80,
    artifactId: 'hermes_boots',
    message: '¡Homenaje a Terraria! Recibiste 500 de Oro y las míticas Botas de Hermes.'
  },
  'DEMONSLAYER': {
    code: 'DEMONSLAYER',
    gold: 600,
    wood: 120,
    swordId: 'sword_obsidian',
    artifactId: 'life_amulet',
    message: '¡Poder del Cazador de Demonios! Espada de Obsidiana + Amuleto de Vida + 600 Oro.'
  }
};

// Daily Rewards Table
export const DAILY_REWARDS = [
  { day: 1, gold: 80, wood: 20, stone: 10, desc: '80 Oro + 20 Madera + 10 Piedra' },
  { day: 2, gold: 150, wood: 40, iron: 5, desc: '150 Oro + 40 Madera + 5 Hierro' },
  { day: 3, gold: 250, wood: 60, desc: '250 Oro + Pociones Mágicas' },
  { day: 4, gold: 400, wood: 80, gems: 2, desc: '400 Oro + 2 Gemas Raras' },
  { day: 5, gold: 600, wood: 120, desc: '600 Oro + Esencia Mágica' },
  { day: 6, gold: 800, wood: 150, iron: 15, desc: '800 Oro + 15 Hierro' },
  { day: 7, gold: 1200, wood: 250, swordId: 'sword_ruby', desc: '¡1200 Oro + Espada de Rubí Legendaria!' }
];

export function getDistance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

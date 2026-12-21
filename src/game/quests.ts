import {
  DifficultyMode,
  DifficultyProfile,
  ElementType,
  QuestDefinition,
  QuestEventType,
  QuestReward,
  QuestsState,
} from './types';

// Difficulty System: Modo Normal / Modo Anárquico (×5)
export const DIFFICULTY_PROFILES: Record<DifficultyMode, DifficultyProfile> = {
  weak: {
    id: 'weak',
    name: 'Modo Normal',
    badge: '⚔️ NORMAL',
    description: 'Equilibrio imperial clásico de RPG de acción.',
    hpMult: 1.0,
    dmgMult: 1.0,
    speedMult: 1.0,
    rewardMult: 1.0,
    bonusGemsOnBoss: 1,
    color: '#D97706',
  },
  normal: {
    id: 'normal',
    name: 'Modo Normal',
    badge: '⚔️ NORMAL',
    description: 'Equilibrio imperial de RPG de acción y supervivencia en Zan Dur.',
    hpMult: 1.0,
    dmgMult: 1.0,
    speedMult: 1.0,
    rewardMult: 1.0,
    bonusGemsOnBoss: 1,
    color: '#D97706',
  },
  extreme: {
    id: 'extreme',
    name: 'Modo Anárquico',
    badge: '🔥 ANÁRQUICO ×5',
    description: 'Multiplicador real ×5 en HP y daño de monstruos y jefes, furia agresiva y botín Épico/Legendario/Supremo.',
    hpMult: 5.0,
    dmgMult: 5.0,
    speedMult: 1.32,
    rewardMult: 3.0,
    bonusGemsOnBoss: 4,
    color: '#DC2626',
  },
};

export interface LevelRank {
  rank: number;
  title: string;
  minLevel: number;
  requiredElementalCompleted: number;
  badge: string;
  color: string;
  bonusXpPct: number;
}

export const LEVEL_RANKS: LevelRank[] = [
  { rank: 1, title: 'Aprendiz del Bosque', minLevel: 1, requiredElementalCompleted: 0, badge: '🌱', color: '#4ade80', bonusXpPct: 0 },
  { rank: 2, title: 'Explorador de Magma', minLevel: 3, requiredElementalCompleted: 5, badge: '🌋', color: '#fb923c', bonusXpPct: 10 },
  { rank: 3, title: 'Guardián de las Cenizas', minLevel: 6, requiredElementalCompleted: 15, badge: '🔥', color: '#f87171', bonusXpPct: 20 },
  { rank: 4, title: 'Cazador Glacial', minLevel: 10, requiredElementalCompleted: 30, badge: '❄️', color: '#38bdf8', bonusXpPct: 30 },
  { rank: 5, title: 'Vanguardia Abisal', minLevel: 15, requiredElementalCompleted: 55, badge: '😈', color: '#c084fc', bonusXpPct: 45 },
  { rank: 6, title: 'Leyenda de la Imaginación', minLevel: 20, requiredElementalCompleted: 80, badge: '👑', color: '#facc15', bonusXpPct: 60 },
];

export const ELEMENT_META: Record<
  ElementType,
  {
    name: string;
    icon: string;
    color: string;
    borderClass: string;
    bgClass: string;
    legendarySwordId: string;
    legendarySwordName: string;
    maxAchievementId: string;
    maxAchievementTitle: string;
    milestones: Record<5 | 10 | 15 | 20, { label: string; reward: QuestReward }>;
  }
> = {
  lava: {
    name: 'Lava',
    icon: '🌋',
    color: '#f97316',
    borderClass: 'border-orange-500/80',
    bgClass: 'bg-orange-950/60',
    legendarySwordId: 'legendary_lava',
    legendarySwordName: 'Martillo-Espada del Núcleo de Magma',
    maxAchievementId: 'ach_max_lava',
    maxAchievementTitle: 'Maestro Supremo de la Lava',
    milestones: {
      5: { label: 'Hito 5/20: Sello de Basalto', reward: { gold: 300, xp: 180, stone: 35, iron: 12, statPoints: 1 } },
      10: { label: 'Hito 10/20: Corazón de Magma', reward: { gold: 600, xp: 350, gems: 3, artifactId: 'magma_core', statPoints: 2 } },
      15: { label: 'Hito 15/20: Forja Volcánica', reward: { gold: 1000, xp: 600, gems: 5, essence: 8, statPoints: 2 } },
      20: {
        label: 'MAX 20/20: Logro Maestro de Lava + Arma Legendaria',
        reward: {
          gold: 2000,
          xp: 1200,
          gems: 8,
          essence: 12,
          statPoints: 4,
          swordId: 'legendary_lava',
          achievementId: 'ach_max_lava',
          title: 'Maestro Supremo de la Lava',
        },
      },
    },
  },
  fire: {
    name: 'Fuego',
    icon: '🔥',
    color: '#ef4444',
    borderClass: 'border-red-500/80',
    bgClass: 'bg-red-950/60',
    legendarySwordId: 'legendary_fire',
    legendarySwordName: 'Filo Solar de la Bruja Ceniza',
    maxAchievementId: 'ach_max_fire',
    maxAchievementTitle: 'Señor Eterno del Fuego',
    milestones: {
      5: { label: 'Hito 5/20: Chispa Inicial', reward: { gold: 350, xp: 220, wood: 45, essence: 4, statPoints: 1 } },
      10: { label: 'Hito 10/20: Anillo Ígneo', reward: { gold: 700, xp: 400, gems: 4, artifactId: 'fire_ring', statPoints: 2 } },
      15: { label: 'Hito 15/20: Ceniza Dorada', reward: { gold: 1150, xp: 700, gems: 6, essence: 10, statPoints: 2 } },
      20: {
        label: 'MAX 20/20: Logro Señor del Fuego + Arma Legendaria',
        reward: {
          gold: 2400,
          xp: 1400,
          gems: 10,
          essence: 14,
          statPoints: 4,
          swordId: 'legendary_fire',
          achievementId: 'ach_max_fire',
          title: 'Señor Eterno del Fuego',
        },
      },
    },
  },
  ice: {
    name: 'Hielo',
    icon: '❄️',
    color: '#38bdf8',
    borderClass: 'border-cyan-400/80',
    bgClass: 'bg-cyan-950/60',
    legendarySwordId: 'legendary_ice',
    legendarySwordName: 'Hoja Criogénica del Glaciar Eterno',
    maxAchievementId: 'ach_max_ice',
    maxAchievementTitle: 'Emperador del Hielo Eterno',
    milestones: {
      5: { label: 'Hito 5/20: Escarcha Viva', reward: { gold: 400, xp: 260, iron: 16, essence: 5, statPoints: 1 } },
      10: { label: 'Hito 10/20: Corazón de Escarcha', reward: { gold: 800, xp: 480, gems: 4, artifactId: 'ice_heart', statPoints: 2 } },
      15: { label: 'Hito 15/20: Corona Glacial', reward: { gold: 1300, xp: 800, gems: 7, dreamEssence: 4, statPoints: 2 } },
      20: {
        label: 'MAX 20/20: Logro Emperador del Hielo + Arma Legendaria',
        reward: {
          gold: 2800,
          xp: 1600,
          gems: 12,
          essence: 16,
          statPoints: 4,
          swordId: 'legendary_ice',
          achievementId: 'ach_max_ice',
          title: 'Emperador del Hielo Eterno',
        },
      },
    },
  },
  infernal: {
    name: 'Infernal',
    icon: '😈',
    color: '#a855f7',
    borderClass: 'border-purple-500/80',
    bgClass: 'bg-purple-950/60',
    legendarySwordId: 'legendary_infernal',
    legendarySwordName: 'Segadora del Trono del Liche',
    maxAchievementId: 'ach_max_infernal',
    maxAchievementTitle: 'Soberano del Abismo Infernal',
    milestones: {
      5: { label: 'Hito 5/20: Marca del Vacío', reward: { gold: 500, xp: 320, essence: 6, dreamEssence: 2, statPoints: 1 } },
      10: { label: 'Hito 10/20: Farol de Almas', reward: { gold: 950, xp: 580, gems: 6, artifactId: 'soul_lantern', statPoints: 2 } },
      15: { label: 'Hito 15/20: Juramento Umbrío', reward: { gold: 1600, xp: 950, gems: 9, dreamEssence: 6, statPoints: 3 } },
      20: {
        label: 'MAX 20/20: Logro Soberano Infernal + Arma Legendaria',
        reward: {
          gold: 3500,
          xp: 2200,
          gems: 15,
          essence: 20,
          dreamEssence: 10,
          statPoints: 5,
          swordId: 'legendary_infernal',
          achievementId: 'ach_max_infernal',
          title: 'Soberano del Abismo Infernal',
        },
      },
    },
  },
};

function buildElementalChain(element: ElementType): QuestDefinition[] {
  const cfg = {
    lava: {
      prefix: 'lava',
      label: 'Lava',
      baseLvl: 1,
      elemEv: 'element_lava' as QuestEventType,
      floorEv: 'floor_lava' as QuestEventType,
      bossEv: 'boss_lava' as QuestEventType,
      bossName: 'Gólem de Magma',
      verbs: [
        'Prepara tu equipo talando árboles para la expedición volcánica',
        'Extrae minerales de roca y hierro para resistir el calor',
        'Descarga el poder de tu hacha giratoria contra la amenaza',
        'Derrota criaturas tocadas por la Lava',
        'Desciende al primer escalón de la Mazmorra de Lava',
        'Abre cofres de botín antiguo en tu camino',
        'Forja nuevo equipamiento en La Forja Central',
        'Elimina slimes y guardianes en la Mazmorra de Lava',
        'Lanza magia arcana contra los monstruos',
        'Limpia múltiples escalones de la Mazmorra de Lava',
        'Derrota al Gólem de Magma en el fondo volcánico',
        'Acumula experiencia y alcanza un nivel superior',
        'Reúne oro derrotando enemigos y abriendo tesoros',
        'Conquista el Nivel 5 de Lava con escudo activo',
        'Completa 3 incursiones por los escalones de Lava',
        'Aumenta tu maestría talando árboles antiguos',
        'Extrae vetas minerales de alta profundidad',
        'Derrota a 25 enemigos elementales de Lava',
        'Vence nuevamente al Gólem de Magma (Maestría)',
        'Prueba definitiva: Sobrevive y domina el Núcleo de Lava',
      ],
    },
    fire: {
      prefix: 'fire',
      label: 'Fuego',
      baseLvl: 4,
      elemEv: 'element_fire' as QuestEventType,
      floorEv: 'floor_fire' as QuestEventType,
      bossEv: 'boss_fire' as QuestEventType,
      bossName: 'Draco Ígneo',
      verbs: [
        'Reúne madera seca para avivar las forjas ígneas',
        'Conjura bolas de fuego y magia en combate',
        'Enfréntate a las criaturas de la Mazmorra de Fuego',
        'Extrae piedra y metales para tus armaduras',
        'Baja los escalones de la Mazmorra de Fuego',
        'Usa pociones tácticas en plena batalla',
        'Forja equipo mejorado para el calor abrasador',
        'Derrota brujas y demonios menores de Fuego',
        'Usa el Giro de Hacha para romper oleadas ígneas',
        'Atraviesa los 5 niveles descendentes de Fuego',
        'Vence al temible Draco Ígneo Volcánico',
        'Alcanza un mayor rango de nivel como Guardián',
        'Conversa con los Viejos Magos y Héroes Caídos',
        'Explora el Reino de la Imaginación en busca de esencia',
        'Elimina 30 enemigos de Fuego en la fortaleza',
        'Abre cofres ocultos cargados de reliquias',
        'Vence enemigos con magia para dominar las llamas',
        'Completa 4 descensos por los escalones de Fuego',
        'Derrota al Draco Ígneo dos veces',
        'Prueba final: Reclama el Trono Solar de Ceniza',
      ],
    },
    ice: {
      prefix: 'ice',
      label: 'Hielo',
      baseLvl: 8,
      elemEv: 'element_ice' as QuestEventType,
      floorEv: 'floor_ice' as QuestEventType,
      bossEv: 'boss_ice' as QuestEventType,
      bossName: 'Yeti de la Ventisca',
      verbs: [
        'Activa tu Escudo de Hielo en combate',
        'Pesca peces raros en el estanque para alquimia fría',
        'Derrota arqueros y esqueletos de la cripta helada',
        'Desciende por los escalones resbaladizos de Hielo',
        'Extrae gemas y minerales en las profundidades',
        'Forja armas y armaduras resistentes al hielo',
        'Usa el giro de hacha en la tormenta glacial',
        'Derrota criaturas tocadas por la escarcha',
        'Abre cofres sellados en el frío eterno',
        'Limpia todos los escalones hasta el Nivel 5 de Hielo',
        'Vence al Yeti de la Ventisca en su cámara',
        'Alcanza el nivel recomendado de Cazador Glacial',
        'Recolecta oro congelado en mazmorras profundas',
        'Caza monstruos en el Reino de la Imaginación',
        'Completa múltiples conjuros defensivos de hielo',
        'Reúne madera firme para fogatas de refugio',
        'Elimina 35 enemigos glaciales en combate',
        'Desciende 5 escalones en la Mazmorra de Hielo',
        'Derrota al Yeti de la Ventisca dos veces',
        'Prueba final: Conquista el Glaciar Eterno',
      ],
    },
    infernal: {
      prefix: 'infernal',
      label: 'Infernal',
      baseLvl: 12,
      elemEv: 'element_infernal' as QuestEventType,
      floorEv: 'floor_infernal' as QuestEventType,
      bossEv: 'boss_infernal' as QuestEventType,
      bossName: 'Rey Liche',
      verbs: [
        'Enfréntate a la oscuridad de la Mazmorra Infernal',
        'Forja equipo de élite en La Forja Central',
        'Lanza magia arcana contra los nigromantes',
        'Mina vetas de oro y gemas en el Subterráneo',
        'Desciende el primer escalón del Abismo Infernal',
        'Elimina brujas, esqueletos y zombis oscuros',
        'Abre cofres malditos con botín legendario',
        'Conversa con los Héroes Caídos sobre el Liche',
        'Limpia 3 escalones del Abismo Infernal',
        'Usa pociones curativas ante maldiciones oscuras',
        'Vence al temible Rey Liche del Subterráneo',
        'Demuestra tu poder alcanzando alto nivel',
        'Caza bestias en el Reino de la Imaginación',
        'Ejecuta giros devastadores en hordas infernales',
        'Desciende 6 escalones por el Abismo Infernal',
        'Derrota 40 enemigos abisales y nocturnos',
        'Forja armaduras y reliquias definitivas',
        'Consigue grandes riquezas de oro derrotando jefes',
        'Derrota al Rey Liche por segunda vez',
        'Prueba Suprema: Soberanía Total sobre el Vacío',
      ],
    },
  }[element];

  // Exactly 20 progressive missions per element
  const blueprint: Array<{ ev: QuestEventType; target: number; gold: number; xp: number }> = [
    { ev: element === 'fire' ? 'magic_cast' : element === 'ice' ? 'ice_shield_used' : element === 'infernal' ? 'element_infernal' : 'tree_felled', target: element === 'lava' ? 8 : element === 'fire' ? 5 : element === 'ice' ? 2 : 5, gold: 80, xp: 60 },
    { ev: element === 'ice' ? 'fish_caught' : element === 'fire' ? 'magic_cast' : element === 'infernal' ? 'item_crafted' : 'ore_mined', target: element === 'lava' ? 4 : element === 'fire' ? 8 : element === 'ice' ? 3 : 2, gold: 95, xp: 75 },
    { ev: element === 'lava' ? 'whirlwind_used' : element === 'fire' ? cfg.elemEv : element === 'ice' ? cfg.elemEv : 'magic_cast', target: element === 'lava' ? 3 : 6, gold: 110, xp: 90 },
    { ev: element === 'lava' ? cfg.elemEv : element === 'ice' ? cfg.floorEv : 'ore_mined', target: element === 'lava' ? 5 : element === 'ice' ? 1 : 6, gold: 130, xp: 110 },
    { ev: cfg.floorEv, target: element === 'ice' ? 2 : 1, gold: 160, xp: 140 },
    { ev: element === 'fire' ? 'potion_used' : element === 'lava' ? 'chest_opened' : element === 'ice' ? 'item_crafted' : cfg.elemEv, target: element === 'lava' ? 1 : element === 'fire' ? 2 : element === 'ice' ? 2 : 12, gold: 185, xp: 160 },
    { ev: element === 'infernal' ? 'chest_opened' : element === 'ice' ? 'whirlwind_used' : 'item_crafted', target: element === 'lava' ? 1 : element === 'fire' ? 2 : element === 'ice' ? 4 : 2, gold: 210, xp: 180 },
    { ev: element === 'infernal' ? 'npc_talked' : cfg.elemEv, target: element === 'infernal' ? 2 : 10, gold: 240, xp: 205 },
    { ev: element === 'lava' ? 'magic_cast' : element === 'fire' ? 'whirlwind_used' : element === 'ice' ? 'chest_opened' : cfg.floorEv, target: element === 'lava' ? 8 : element === 'fire' ? 5 : element === 'ice' ? 2 : 3, gold: 270, xp: 230 },
    { ev: element === 'infernal' ? 'potion_used' : cfg.floorEv, target: element === 'fire' ? 5 : 3, gold: 320, xp: 275 },
    { ev: cfg.bossEv, target: 1, gold: 420, xp: 360 },
    { ev: 'level_reached', target: cfg.baseLvl + 3, gold: 360, xp: 290 },
    { ev: element === 'lava' ? 'gold_earned' : element === 'fire' ? 'npc_talked' : element === 'ice' ? 'gold_earned' : 'imagination_killed', target: element === 'lava' ? 400 : element === 'fire' ? 2 : element === 'ice' ? 750 : 6, gold: 390, xp: 320 },
    { ev: element === 'fire' ? 'imagination_visited' : element === 'ice' ? 'imagination_killed' : element === 'infernal' ? 'whirlwind_used' : cfg.floorEv, target: element === 'fire' ? 1 : element === 'ice' ? 4 : element === 'infernal' ? 8 : 4, gold: 430, xp: 360 },
    { ev: cfg.floorEv, target: element === 'lava' ? 5 : element === 'fire' ? 6 : element === 'ice' ? 5 : 6, gold: 480, xp: 410 },
    { ev: element === 'lava' ? 'tree_felled' : element === 'fire' ? 'chest_opened' : element === 'ice' ? 'tree_felled' : cfg.elemEv, target: element === 'lava' ? 20 : element === 'fire' ? 3 : element === 'ice' ? 25 : 40, gold: 520, xp: 450 },
    { ev: element === 'lava' ? 'ore_mined' : element === 'fire' ? 'magic_cast' : element === 'ice' ? cfg.elemEv : 'item_crafted', target: element === 'lava' ? 12 : element === 'fire' ? 18 : element === 'ice' ? 35 : 5, gold: 580, xp: 500 },
    { ev: element === 'infernal' ? 'gold_earned' : cfg.elemEv, target: element === 'lava' ? 25 : element === 'fire' ? 30 : element === 'ice' ? 35 : 1500, gold: 650, xp: 560 },
    { ev: cfg.bossEv, target: 2, gold: 780, xp: 680 },
    { ev: element === 'lava' ? 'enemy_killed' : element === 'fire' ? 'enemy_killed' : element === 'ice' ? 'boss_killed' : 'boss_killed', target: element === 'lava' ? 40 : element === 'fire' ? 55 : element === 'ice' ? 4 : 5, gold: 950, xp: 850 },
  ];

  return blueprint.map((b, idx) => {
    const order = idx + 1;
    const tierMult = 1 + (element === 'fire' ? 0.15 : element === 'ice' ? 0.35 : element === 'infernal' ? 0.6 : 0);
    const rawVerb = cfg.verbs[idx].split(':')[0];
    const cleanTitle = (() => {
      if (rawVerb.length <= 42) return rawVerb;
      const cut = rawVerb.slice(0, 42);
      const lastSpace = cut.lastIndexOf(' ');
      const rawCut = (lastSpace > 18 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:]+$/, '');
      return rawCut.replace(/(?:\s+(?:para|de|del|la|el|las|los|al|en|y|a|con|por|un|una|tu))+$/i, '');
    })();
    return {
      id: `elem_${cfg.prefix}_${order}`,
      category: 'elemental',
      element,
      order,
      title: `${cfg.label} #${order}: ${cleanTitle}`,
      description: cfg.verbs[idx],
      eventType: b.ev,
      target: b.target,
      recommendedLevel: Math.min(25, cfg.baseLvl + Math.floor(idx / 3)),
      reward: {
        gold: Math.round(b.gold * tierMult),
        xp: Math.round(b.xp * tierMult),
        gems: order % 5 === 0 ? 1 : 0,
        essence: order >= 10 && order % 2 === 0 ? 2 : 0,
      },
    };
  });
}

export const ELEMENTAL_QUESTS: QuestDefinition[] = [
  ...buildElementalChain('lava'),
  ...buildElementalChain('fire'),
  ...buildElementalChain('ice'),
  ...buildElementalChain('infernal'),
];

export const DAILY_QUESTS: QuestDefinition[] = [
  { id: 'daily_trees', category: 'daily', title: 'Leñador del Día', description: 'Tala 10 árboles en el Bosque Esmeralda.', eventType: 'tree_felled', target: 10, reward: { gold: 120, xp: 90, wood: 25 } },
  { id: 'daily_ores', category: 'daily', title: 'Fiebre Minera', description: 'Extrae 6 vetas de piedra o mineral.', eventType: 'ore_mined', target: 6, reward: { gold: 140, xp: 100, stone: 20, iron: 6 } },
  { id: 'daily_enemies', category: 'daily', title: 'Patrulla Diaria', description: 'Derrota 12 enemigos en cualquier reino.', eventType: 'enemy_killed', target: 12, reward: { gold: 180, xp: 130, essence: 2 } },
  { id: 'daily_fish', category: 'daily', title: 'Pesca Tranquila', description: 'Pesca 4 peces en el estanque.', eventType: 'fish_caught', target: 4, reward: { gold: 110, xp: 80, wood: 15 } },
  { id: 'daily_magic', category: 'daily', title: 'Práctica Arcana', description: 'Lanza 6 hechizos mágicos [F].', eventType: 'magic_cast', target: 6, reward: { gold: 130, xp: 95, essence: 3 } },
  { id: 'daily_floor', category: 'daily', title: 'Explorador Profundo', description: 'Desciende 2 escalones en cualquier mazmorra.', eventType: 'floor_cleared', target: 2, reward: { gold: 220, xp: 160, gems: 1 } },
];

export const WEEKLY_QUESTS: QuestDefinition[] = [
  { id: 'weekly_enemies', category: 'weekly', title: 'Azote de Monstruos', description: 'Derrota 80 enemigos durante la semana.', eventType: 'enemy_killed', target: 80, reward: { gold: 650, xp: 520, gems: 3, essence: 6 } },
  { id: 'weekly_trees', category: 'weekly', title: 'Gran Tala Semanal', description: 'Tala 60 árboles del bosque.', eventType: 'tree_felled', target: 60, reward: { gold: 500, xp: 400, wood: 100 } },
  { id: 'weekly_bosses', category: 'weekly', title: 'Cazador de Jefes', description: 'Derrota 4 jefes de mazmorra.', eventType: 'boss_killed', target: 4, reward: { gold: 900, xp: 750, gems: 5, statPoints: 1 } },
  { id: 'weekly_floors', category: 'weekly', title: 'Conquistador de Escalones', description: 'Desciende 10 escalones de mazmorra.', eventType: 'floor_cleared', target: 10, reward: { gold: 700, xp: 580, iron: 30, gems: 3 } },
  { id: 'weekly_craft', category: 'weekly', title: 'Herrero Incansable', description: 'Forja o prepara 6 objetos en la Forja.', eventType: 'item_crafted', target: 6, reward: { gold: 550, xp: 450, essence: 5 } },
  { id: 'weekly_imagination', category: 'weekly', title: 'Viajero de Sueños', description: 'Derrota 15 monstruos del Reino de la Imaginación.', eventType: 'imagination_killed', target: 15, reward: { gold: 800, xp: 640, dreamEssence: 6, gems: 3 } },
];

export const CHALLENGE_QUESTS: QuestDefinition[] = [
  { id: 'chal_chests', category: 'challenge', title: 'Buscador de Tesoros', description: 'Abre 5 cofres de recompensa.', eventType: 'chest_opened', target: 5, reward: { gold: 500, xp: 400, gems: 3, statPoints: 1 } },
  { id: 'chal_npcs', category: 'challenge', title: 'Sabiduría Ancestral', description: 'Habla con los 4 Viejos Magos y Héroes Caídos.', eventType: 'npc_talked', target: 4, reward: { gold: 600, xp: 500, dreamEssence: 4, artifactId: 'dream_crown' } },
  { id: 'chal_imagine', category: 'challenge', title: 'Más Allá de la Realidad', description: 'Visita el Reino de la Imaginación.', eventType: 'imagination_visited', target: 1, reward: { gold: 350, xp: 300, dreamEssence: 3 } },
  { id: 'chal_whirlwind', category: 'challenge', title: 'Torbellino Imparable', description: 'Ejecuta el Giro de Hacha [E] 25 veces.', eventType: 'whirlwind_used', target: 25, reward: { gold: 450, xp: 360, wood: 60 } },
  { id: 'chal_shield', category: 'challenge', title: 'Muro de Cristal', description: 'Usa el Escudo de Hielo [G] 15 veces.', eventType: 'ice_shield_used', target: 15, reward: { gold: 480, xp: 380, essence: 6 } },
  { id: 'chal_gold', category: 'challenge', title: 'Magnate del Valle', description: 'Acumula 3,000 de oro ganado en aventuras.', eventType: 'gold_earned', target: 3000, reward: { gold: 800, xp: 600, gems: 4 } },
  { id: 'chal_lvl10', category: 'challenge', title: 'Veterano del Bosque', description: 'Alcanza el Nivel 10.', eventType: 'level_reached', target: 10, reward: { gold: 700, xp: 0, statPoints: 2, gems: 4 } },
  { id: 'chal_lvl20', category: 'challenge', title: 'Héroe Inmortal', description: 'Alcanza el Nivel 20.', eventType: 'level_reached', target: 20, reward: { gold: 1800, xp: 0, statPoints: 4, gems: 10, dreamEssence: 8 } },
];

export const MONTHLY_QUESTS: QuestDefinition[] = [
  { id: 'mon_enemies', category: 'monthly', title: 'Leyenda del Mes', description: 'Derrota 300 enemigos este mes.', eventType: 'enemy_killed', target: 300, reward: { gold: 2500, xp: 2000, gems: 12, essence: 15, statPoints: 3 } },
  { id: 'mon_bosses', category: 'monthly', title: 'Verdugo de Reyes', description: 'Vence a 15 jefes de mazmorra este mes.', eventType: 'boss_killed', target: 15, reward: { gold: 3200, xp: 2600, gems: 16, dreamEssence: 10, statPoints: 4 } },
  { id: 'mon_floors', category: 'monthly', title: 'Arquitecto del Abismo', description: 'Desciende 35 escalones en mazmorras.', eventType: 'floor_cleared', target: 35, reward: { gold: 2200, xp: 1800, iron: 80, gems: 10 } },
  { id: 'mon_ores', category: 'monthly', title: 'Señor de las Vetas', description: 'Mina 100 rocas y cristales este mes.', eventType: 'ore_mined', target: 100, reward: { gold: 1800, xp: 1400, stone: 150, iron: 60, gems: 8 } },
  { id: 'mon_imagination', category: 'monthly', title: 'Guardián Onírico', description: 'Derrota 50 criaturas de la Imaginación.', eventType: 'imagination_killed', target: 50, reward: { gold: 2800, xp: 2200, dreamEssence: 18, gems: 10, statPoints: 3 } },
  { id: 'mon_craft', category: 'monthly', title: 'Gran Maestro Herrero', description: 'Forja 20 armas, armaduras o pociones.', eventType: 'item_crafted', target: 20, reward: { gold: 2000, xp: 1600, essence: 12, gems: 8 } },
];

export const ALL_QUESTS: QuestDefinition[] = [
  ...DAILY_QUESTS,
  ...WEEKLY_QUESTS,
  ...CHALLENGE_QUESTS,
  ...MONTHLY_QUESTS,
  ...ELEMENTAL_QUESTS,
];

export function getDayKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function getWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function createInitialQuestsState(now = new Date()): QuestsState {
  return {
    progressMap: {},
    dailyResetKey: getDayKey(now),
    weeklyResetKey: getWeekKey(now),
    monthlyResetKey: getMonthKey(now),
    claimedMilestones: {},
    achievements: [],
  };
}

export function ensureQuestResets(state: QuestsState, now = new Date()): QuestsState {
  const dayKey = getDayKey(now);
  const weekKey = getWeekKey(now);
  const monthKey = getMonthKey(now);

  let changed = false;
  const nextMap = { ...state.progressMap };

  if (state.dailyResetKey !== dayKey) {
    changed = true;
    for (const q of DAILY_QUESTS) delete nextMap[q.id];
  }
  if (state.weeklyResetKey !== weekKey) {
    changed = true;
    for (const q of WEEKLY_QUESTS) delete nextMap[q.id];
  }
  if (state.monthlyResetKey !== monthKey) {
    changed = true;
    for (const q of MONTHLY_QUESTS) delete nextMap[q.id];
  }

  if (!changed) return state;
  return {
    ...state,
    progressMap: nextMap,
    dailyResetKey: dayKey,
    weeklyResetKey: weekKey,
    monthlyResetKey: monthKey,
  };
}

export function recordQuestEvent(
  state: QuestsState,
  eventType: QuestEventType,
  amount = 1,
  isAbsolute = false
): { nextState: QuestsState; newlyCompleted: QuestDefinition[] } {
  const nextMap = { ...state.progressMap };
  const newlyCompleted: QuestDefinition[] = [];

  for (const q of ALL_QUESTS) {
    if (q.eventType !== eventType) continue;
    const prev = nextMap[q.id] || { progress: 0, completed: false, claimed: false };
    if (prev.completed) continue;

    const newProgress = isAbsolute
      ? Math.max(prev.progress, Math.min(q.target, amount))
      : Math.min(q.target, prev.progress + amount);
    const completed = newProgress >= q.target;

    nextMap[q.id] = {
      progress: newProgress,
      completed,
      claimed: prev.claimed,
    };

    if (completed) newlyCompleted.push(q);
  }

  return {
    nextState: { ...state, progressMap: nextMap },
    newlyCompleted,
  };
}

export function claimQuestReward(
  state: QuestsState,
  questId: string
): { nextState: QuestsState; reward: QuestReward | null; quest: QuestDefinition | null } {
  const q = ALL_QUESTS.find((item) => item.id === questId);
  if (!q) return { nextState: state, reward: null, quest: null };
  const entry = state.progressMap[questId];
  if (!entry || !entry.completed || entry.claimed) {
    return { nextState: state, reward: null, quest: q };
  }

  return {
    nextState: {
      ...state,
      progressMap: {
        ...state.progressMap,
        [questId]: { ...entry, claimed: true },
      },
    },
    reward: q.reward,
    quest: q,
  };
}

export function getElementSummary(state: QuestsState, element: ElementType) {
  const quests = ELEMENTAL_QUESTS.filter((q) => q.element === element);
  const completedCount = quests.filter((q) => state.progressMap[q.id]?.completed).length;
  const claimedCount = quests.filter((q) => state.progressMap[q.id]?.claimed).length;
  const meta = ELEMENT_META[element];
  const milestoneLevels: Array<5 | 10 | 15 | 20> = [5, 10, 15, 20];
  const availableMilestones = milestoneLevels.filter(
    (m) => completedCount >= m && !state.claimedMilestones[`${element}_${m}`]
  );

  return {
    element,
    meta,
    total: quests.length,
    completedCount,
    claimedCount,
    availableMilestones,
    hasMaxAchievement: state.achievements.includes(meta.maxAchievementId),
    quests,
  };
}

export function claimElementMilestone(
  state: QuestsState,
  element: ElementType,
  milestone: 5 | 10 | 15 | 20
): { nextState: QuestsState; reward: QuestReward | null } {
  const summary = getElementSummary(state, element);
  const key = `${element}_${milestone}`;
  if (summary.completedCount < milestone || state.claimedMilestones[key]) {
    return { nextState: state, reward: null };
  }
  const reward = ELEMENT_META[element].milestones[milestone].reward;
  const nextAchievements = [...state.achievements];
  if (reward.achievementId && !nextAchievements.includes(reward.achievementId)) {
    nextAchievements.push(reward.achievementId);
  }
  return {
    nextState: {
      ...state,
      claimedMilestones: {
        ...state.claimedMilestones,
        [key]: true,
      },
      achievements: nextAchievements,
    },
    reward,
  };
}

export function getTotalElementalCompleted(state: QuestsState): number {
  return ELEMENTAL_QUESTS.filter((q) => state.progressMap[q.id]?.completed).length;
}

export function getNextGuidedMission(
  state: QuestsState,
  focusElement: ElementType = 'lava'
): QuestDefinition | null {
  const focused = ELEMENTAL_QUESTS.filter((q) => q.element === focusElement);
  const nextInFocus = focused.find((q) => !state.progressMap[q.id]?.completed);
  if (nextInFocus) return nextInFocus;
  return ELEMENTAL_QUESTS.find((q) => !state.progressMap[q.id]?.completed) || null;
}

export function getPlayerRankInfo(level: number, state: QuestsState): LevelRank {
  const totalElem = getTotalElementalCompleted(state);
  let current = LEVEL_RANKS[0];
  for (const r of LEVEL_RANKS) {
    if (level >= r.minLevel && totalElem >= r.requiredElementalCompleted) {
      current = r;
    }
  }
  return current;
}

export function getUnclaimedQuestCount(state: QuestsState): number {
  let count = 0;
  for (const q of ALL_QUESTS) {
    const p = state.progressMap[q.id];
    if (p?.completed && !p.claimed) count++;
  }
  for (const el of ['lava', 'fire', 'ice', 'infernal'] as ElementType[]) {
    count += getElementSummary(state, el).availableMilestones.length;
  }
  return count;
}

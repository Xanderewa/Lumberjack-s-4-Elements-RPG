import { DifficultyMode, EnemyConfig, NpcEntity, WorldEventKind, WorldEventState } from './types';
import { applyDifficultyToEnemy } from './rules';
import { SHY_CHUNK_SIZE, worldPxToKm } from './shyWuZar';

// Curated Intellectual NPCs mixed into Shy Wu Zar (NOT all NPCs—strategically placed philosophers, astronomers & scholars)
export const INTELLECTUAL_NPCS: NpcEntity[] = [
  {
    id: 'scholar_lao',
    name: 'Filósofo Lao-Shen',
    title: 'Erudito de la Academia Esmeralda',
    kind: 'philosopher',
    isIntellectual: true,
    realm: 'overworld',
    x: 920,
    y: 440,
    color: '#0f766e',
    accentColor: '#2dd4bf',
    icon: '📜🧐',
    greeting: 'La espada más afilada fracasa sin estrategia. ¿Te atreves a responder mi enigma?',
    lore: [
      'En Shy Wu Zar no solo se mide la fuerza del brazo, sino la claridad de la mente.',
      'Quienes resuelven los acertijos de la Academia reciben Cristales Astrales para invocar Espíritus Guardianes.',
    ],
    advice: 'Las casas y palacios guardan cofres, libros y refugio. Acércate a una puerta y pulsa [N] para entrar.',
    blessingLabel: 'Recibir Sabiduría (+2 Cristales)',
    blessingReward: { gold: 90, xp: 60, astralShards: 2 },
    riddle: {
      id: 'riddle_lao_1',
      question: 'Un puente soporta 2 guerreros. Cada paso sobre el acero duplica su peso simbólico, pero el agua debajo refleja sin peso. ¿Qué es aquello que aumenta su valor cuanto más lo compartes en batalla?',
      options: ['El oro acumulado', 'El conocimiento táctico', 'El peso de la armadura'],
      correctIndex: 1,
      explanation: '¡Exacto! El conocimiento táctico se multiplica al enseñarlo sin perderse.',
      rewardShards: 3,
      rewardGold: 150,
      rewardXp: 120,
    },
  },
  {
    id: 'astronomer_lyra',
    name: 'Astrónoma Lyra',
    title: 'Observadora del Vacío Estelar',
    kind: 'astronomer',
    isIntellectual: true,
    realm: 'overworld',
    x: 384,
    y: -3.35 * SHY_CHUNK_SIZE, // Torre de los Magos
    color: '#4338ca',
    accentColor: '#a78bfa',
    icon: '🔭✨',
    greeting: 'Observo las órbitas sobre Shy Wu Zar. Un meteorito astral cae cada pocos minutos sobre nuestras praderas.',
    lore: [
      'Las constelaciones de tus Compañeros Gacha amplifican todo tu poder cuando alcanzan C1 a C6.',
      'El Vacío Cósmico bajo el Palacio Imperial responde a las mareas del nivel 100.',
    ],
    advice: 'Cuando caiga un Meteorito Astral o surja un Rescate, míralo en el minimapa o en el Atlas [M].',
    blessingLabel: 'Bendición Estelar (+3 Cristales)',
    blessingReward: { xp: 140, essence: 3, astralShards: 3 },
    riddle: {
      id: 'riddle_lyra_1',
      question: 'Si cada chunk de Shy Wu Zar mide 0.5 km de lado y la cuadrícula tiene 100 × 100 chunks, ¿cuántos kilómetros cuadrados cubre todo el continente?',
      options: ['50 km²', '500 km²', '2,500 km²'],
      correctIndex: 2,
      explanation: '¡Brillante! 50 km × 50 km equivalen exactamente a 2,500 km² de continente continuo.',
      rewardShards: 4,
      rewardGold: 220,
      rewardXp: 180,
    },
  },
  {
    id: 'strategist_sun',
    name: 'Estratega Sun-Wu',
    title: 'Archivista del Palacio Imperial',
    kind: 'scholar',
    isIntellectual: true,
    realm: 'castle_interior',
    x: 430,
    y: 520,
    color: '#7c2d12',
    accentColor: '#fbbf24',
    icon: '📖⚔️',
    greeting: 'Bienvenido a los salones reales. Quien domina los cuatro elementos domina el tiempo.',
    lore: [
      'Cada mazmorra elemental esconde cinco escalones hasta su cámara final.',
      'Tus misiones de rescate ayudan a mantener limpias las rutas entre aldeas.',
    ],
    advice: 'Combina un Artefacto de inmunidad con un Compañero 5★ antes de desafiar la Frontera Demoníaca.',
    blessingLabel: 'Tratado Imperial (+2 Cristales)',
    blessingReward: { gold: 180, xp: 160, astralShards: 2 },
    riddle: {
      id: 'riddle_sun_1',
      question: 'En combate, si un ataque crítico duplica el daño base y un Amuleto añade +25%, ¿qué conviene priorizar contra un Jefe con mucha vida?',
      options: ['Solo velocidad sin golpear', 'Sinergia entre Crítico y Daño %', 'Ignorar la defensa y no curarse'],
      correctIndex: 1,
      explanation: '¡Correcto! Multiplicadores porcentuales y golpes críticos escalan exponencialmente.',
      rewardShards: 3,
      rewardGold: 200,
      rewardXp: 150,
    },
  },
  {
    id: 'scholar_mei_house',
    name: 'Erudita Lin-Yu',
    title: 'Matemática y Cartógrafa',
    kind: 'scholar',
    isIntellectual: true,
    realm: 'house_interior',
    x: 420,
    y: 430,
    color: '#0369a1',
    accentColor: '#38bdf8',
    icon: '📐🪶',
    greeting: 'Pasa, viajero. En esta morada estudio la geometría de las espadas legendarias.',
    lore: [
      'Muchas casas del continente guardan cofres con provisiones de viaje.',
      'El hogar siempre restaura tu espíritu si descansas junto a la chimenea.',
    ],
    advice: 'Usa el botón Invocar para transformar tus Cristales Astrales en Espíritus Guardianes.',
    blessingLabel: 'Notas de Cartografía (+2 Cristales)',
    blessingReward: { gold: 120, xp: 100, astralShards: 2, healFull: true },
    riddle: {
      id: 'riddle_lin_1',
      question: 'Un herrero tiene 4 metales (Madera, Hierro, Rubí, Obsidiana) y 2 empuñaduras distintas. ¿Cuántas espadas diferentes puede diseñar combinando 1 metal y 1 empuñadura?',
      options: ['6 diseños', '8 diseños', '12 diseños'],
      correctIndex: 1,
      explanation: '¡Exacto! 4 × 2 = 8 combinaciones únicas.',
      rewardShards: 3,
      rewardGold: 160,
      rewardXp: 130,
    },
  },
];

const CAPTIVE_NAMES = [
  'Erudito Kael',
  'Mercader Sofía',
  'Jardinera Hana',
  'Herrero Mateo',
  'Aprendiz Sora',
];

export function spawnRandomWorldEvent(
  playerX: number,
  playerY: number,
  playerLevel: number,
  difficulty: DifficultyMode,
  rng: () => number = Math.random
): { event: WorldEventState; enemies: Array<{ config: EnemyConfig; x: number; y: number }> } {
  const kinds: WorldEventKind[] = ['rescue', 'rescue', 'meteor', 'caravan', 'duel'];
  const kind = kinds[Math.floor(rng() * kinds.length)];

  // Spawn 290..480px away from player, avoiding central forge plaza (460..740)
  let angle = rng() * Math.PI * 2;
  let dist = 310 + rng() * 170;
  let ex = playerX + Math.cos(angle) * dist;
  let ey = playerY + Math.sin(angle) * dist;
  if (Math.hypot(ex - 600, ey - 600) < 220) {
    ex += 340;
    ey -= 260;
  }

  const km = worldPxToKm(ex, ey);
  const scale = 1 + Math.min(2.2, playerLevel * 0.06);
  const id = `evt_${Date.now()}_${Math.floor(rng() * 10000)}`;
  const expiresAt = Date.now() + 180000; // 3 minutes

  if (kind === 'rescue') {
    const captiveName = CAPTIVE_NAMES[Math.floor(rng() * CAPTIVE_NAMES.length)];
    const enemyCount = 3;
    const enemies = Array.from({ length: enemyCount }).map((_, idx) => {
      const a = (idx / enemyCount) * Math.PI * 2;
      const base: EnemyConfig = {
        type: 'bandit_captor',
        name: 'Secuestrador de Shy Wu Zar',
        hp: Math.round(52 * scale),
        maxHp: Math.round(52 * scale),
        damage: Math.round(5 * scale),
        speed: 78,
        color: '#ef4444',
        size: 16,
        xpValue: Math.round(32 * scale),
        goldDrop: Math.round(24 * scale),
        woodDrop: 2,
        behavior: 'chase',
        attackRange: 25,
        attackCooldown: 1.5,
      };
      return {
        config: applyDifficultyToEnemy(base, difficulty),
        x: ex + Math.cos(a) * 58,
        y: ey + Math.sin(a) * 58,
      };
    });
    return {
      event: {
        id,
        kind: 'rescue',
        title: `Rescate: ${captiveName}`,
        description: `¡Derrota a los ${enemyCount} secuestradores y libera a ${captiveName} con [N]!`,
        x: ex,
        y: ey,
        kmX: km.kmX,
        kmY: km.kmY,
        icon: '🆘',
        color: '#f43f5e',
        expiresAt,
        completed: false,
        enemiesRemaining: enemyCount,
        rewardShards: 3,
        rewardGold: Math.round(160 * scale),
        rewardXp: Math.round(140 * scale),
        captiveName,
        rescued: false,
      },
      enemies,
    };
  }

  if (kind === 'meteor') {
    const enemyCount = 2;
    const enemies = Array.from({ length: enemyCount }).map((_, idx) => {
      const a = idx * Math.PI;
      const base: EnemyConfig = {
        type: 'void_spark',
        name: 'Guardián del Meteorito',
        hp: Math.round(58 * scale),
        maxHp: Math.round(58 * scale),
        damage: Math.round(6 * scale),
        speed: 82,
        color: '#a855f7',
        size: 17,
        xpValue: Math.round(38 * scale),
        goldDrop: Math.round(28 * scale),
        woodDrop: 0,
        essenceDrop: 2,
        behavior: 'kite',
        attackRange: 140,
        attackCooldown: 1.8,
      };
      return {
        config: applyDifficultyToEnemy(base, difficulty),
        x: ex + Math.cos(a) * 55,
        y: ey + Math.sin(a) * 55,
      };
    });
    return {
      event: {
        id,
        kind: 'meteor',
        title: 'Meteorito Astral Caído',
        description: 'Un fragmento celestial cayó cerca. Limpia la zona y extráelo con [N].',
        x: ex,
        y: ey,
        kmX: km.kmX,
        kmY: km.kmY,
        icon: '☄️',
        color: '#c084fc',
        expiresAt,
        completed: false,
        enemiesRemaining: enemyCount,
        rewardShards: 4,
        rewardGold: Math.round(140 * scale),
        rewardXp: Math.round(125 * scale),
      },
      enemies,
    };
  }

  if (kind === 'caravan') {
    const enemyCount = 3;
    const enemies = Array.from({ length: enemyCount }).map((_, idx) => {
      const a = (idx / enemyCount) * Math.PI * 2;
      const base: EnemyConfig = {
        type: 'raider',
        name: 'Asaltante de Caminos',
        hp: Math.round(48 * scale),
        maxHp: Math.round(48 * scale),
        damage: Math.round(5 * scale),
        speed: 86,
        color: '#f97316',
        size: 15,
        xpValue: Math.round(30 * scale),
        goldDrop: Math.round(30 * scale),
        woodDrop: 3,
        behavior: 'dash',
        attackRange: 26,
        attackCooldown: 1.6,
      };
      return {
        config: applyDifficultyToEnemy(base, difficulty),
        x: ex + Math.cos(a) * 62,
        y: ey + Math.sin(a) * 62,
      };
    });
    return {
      event: {
        id,
        kind: 'caravan',
        title: 'Caravana Bajo Ataque',
        description: 'Protege la caravana comercial eliminando a los asaltantes.',
        x: ex,
        y: ey,
        kmX: km.kmX,
        kmY: km.kmY,
        icon: '🛡️',
        color: '#f59e0b',
        expiresAt,
        completed: false,
        enemiesRemaining: enemyCount,
        rewardShards: 2,
        rewardGold: Math.round(220 * scale),
        rewardXp: Math.round(130 * scale),
      },
      enemies,
    };
  }

  // duel
  const duelist: EnemyConfig = {
    type: 'wandering_master',
    name: 'Maestro Errante de la Hoja',
    hp: Math.round(115 * scale),
    maxHp: Math.round(115 * scale),
    damage: Math.round(8 * scale),
    speed: 96,
    color: '#38bdf8',
    size: 18,
    isMiniBoss: true,
    xpValue: Math.round(95 * scale),
    goldDrop: Math.round(120 * scale),
    woodDrop: 0,
    essenceDrop: 3,
    behavior: 'dash',
    attackRange: 30,
    attackCooldown: 1.4,
  };
  return {
    event: {
      id,
      kind: 'duel',
      title: 'Duelo del Maestro Errante',
      description: 'Vence al Maestro Errante en combate honorable.',
      x: ex,
      y: ey,
      kmX: km.kmX,
      kmY: km.kmY,
      icon: '⚔️',
      color: '#38bdf8',
      expiresAt,
      completed: false,
      enemiesRemaining: 1,
      rewardShards: 3,
      rewardGold: Math.round(180 * scale),
      rewardXp: Math.round(170 * scale),
    },
    enemies: [{ config: applyDifficultyToEnemy(duelist, difficulty), x: ex, y: ey }],
  };
}

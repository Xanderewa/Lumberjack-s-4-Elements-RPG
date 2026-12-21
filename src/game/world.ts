import { 
  DungeonId, 
  DungeonPortal, 
  HazardZone, 
  RockEntity, 
  EnemyConfig,
  ChestEntity,
  WaterPondEntity,
  DifficultyMode,
  NpcEntity,
  ElementType,
} from './types';
import { Tree, Chest, OreVein } from './entities';
import { applyDifficultyToEnemy } from './rules';
import {
  INFERNAL_CHUNK_SIZE,
  InfernalChunkData,
  chunkKey,
  generateInfernalChunk,
  worldToChunkCoords,
} from './infernalChunks';
import {
  SHY_CHUNK_SIZE,
  ShyChunkData,
  ShyProp,
  generateShyChunk,
  shyChunkKey,
  worldToShyChunk,
} from './shyWuZar';
import { INTELLECTUAL_NPCS } from './events';
import { PORTAL_MIN_LEVELS } from './prologue';
import { BASE_WORLD_WIDTH } from './survivalBase';
import type { RegionalBreakableWall, RegionalWorldBlueprint } from './regionalWorld';

export const TILE_SIZE = 48;
export const GRID_COUNT = 25;
export const WORLD_SIZE = TILE_SIZE * GRID_COUNT; // 1200 x 1200 px

export interface DungeonRoom {
  id: DungeonId;
  name: string;
  theme: string;
  difficulty: string;
  floor: number;
  maxFloors: number;
  width: number;
  height: number;
  bgColor: string;
  wallColor: string;
  floorTileColor: string;
  accentColor: string;
  hazards: HazardZone[];
  enemySpawns: Array<{ type: EnemyConfig; x: number; y: number }>;
  bossSpawn?: { config: EnemyConfig; x: number; y: number };
  chestSpawn?: ChestEntity;
  exitPortal: { x: number; y: number };
  staircaseDown?: { x: number; y: number; label: string; leadsToSubterraneanBoss?: boolean };
  isSlippery?: boolean;
  hasDarkness?: boolean;
}

export const OVERWORLD_NPCS: NpcEntity[] = [
  {
    id: 'npc_aurelio',
    name: 'Archimago Aurelio',
    title: 'Guía de Zar Du',
    kind: 'old_wizard',
    realm: 'overworld',
    x: 9.8 * TILE_SIZE,
    y: 13.7 * TILE_SIZE,
    color: '#4338ca',
    accentColor: '#facc15',
    icon: '🧙‍♂️',
    greeting: '¡Bienvenido a Zar Du, viajero! Las 4 salas elementales sellan su entrada hasta que alcances el nivel mínimo exigido.',
    lore: [
      'Recolecta madera y piedra, mejora tu equipo en La Forja (+1 a +10) y derrota enemigos antes de desafiar la Mina (Nv.2) o Lava (Nv.3).',
      'Sellos de las 4 Salas: Lava Nv.3 · Fuego Nv.6 · Hielo Nv.10 · Infernal Nv.15. Cada una guarda 5 escalones descendentes.',
      'Reúne diamantes, estrellas y núcleos de jefes para forjar armas legendarias y reliquias en Zar Du.'
    ],
    advice: 'Si el jefe resulta demasiado duro, ajusta la dificultad (Débil / Normal / Extremo) en Pausa [Esc].',
    blessingLabel: 'Recibir Bendición de Zar Du (+80 XP, +5 Esencia)',
    blessingReward: { xp: 80, essence: 5, healFull: true }
  },
  {
    id: 'npc_aldric',
    name: 'Sir Aldric el Inmortal',
    title: 'Héroe Caído de Robledal',
    kind: 'fallen_hero',
    realm: 'overworld',
    x: 15.2 * TILE_SIZE,
    y: 13.7 * TILE_SIZE,
    color: '#94a3b8',
    accentColor: '#38bdf8',
    icon: '👻⚔️',
    greeting: 'Mi espíritu guarda la entrada del estanque. Alguna vez descendí hasta el quinto escalón del Abismo...',
    lore: [
      'En el Escalón 3 de cada mazmorra aguarda un Mini-Jefe guardián. Prepárate con pociones y buena armadura.',
      'El Rey Liche gobierna el fondo del Subterráneo Infernal. Usa el Escudo de Hielo [G] en sus tormentas de meteoros.'
    ],
    advice: 'Habla con los 4 espíritus y magos de ambos mundos para completar el Desafío Sabiduría Ancestral.',
    blessingLabel: 'Recibir Juramento del Caballero (+150 Oro, Cura Total)',
    blessingReward: { gold: 150, healFull: true }
  }
];

export const IMAGINATION_NPCS: NpcEntity[] = [
  {
    id: 'npc_alaric',
    name: 'Sabio Onírico Alaric',
    title: 'Tejedor de Sueños',
    kind: 'old_wizard',
    realm: 'imagination',
    x: 9.2 * TILE_SIZE,
    y: 13.8 * TILE_SIZE,
    color: '#9333ea',
    accentColor: '#f472b6',
    icon: '🧙‍♂️✨',
    greeting: 'Bienvenido al Reino de la Imaginación. Aquí los pensamientos cobran forma de cristal, bestias y héroes.',
    lore: [
      'Pica los Cristales Oníricos brillantes y enfrenta Espectros de Sueño para reunir Esencia de Sueños.',
      'Con Esencia de Sueños podrás forjar la Espada Prismática del Soñador y el Manto Prismático en La Forja.'
    ],
    advice: 'Los ciervos de cristal y zorros estelares son seres nobles; obsérvalos o protege este reino de la Quimera Prismática.',
    blessingLabel: 'Recibir Luz Prismática (+6 Esencia de Sueños)',
    blessingReward: { dreamEssence: 6, xp: 120, healFull: true }
  },
  {
    id: 'npc_valeria',
    name: 'Valeria la Centinela',
    title: 'Heroína Caída del Glaciar',
    kind: 'fallen_hero',
    realm: 'imagination',
    x: 14.8 * TILE_SIZE,
    y: 13.8 * TILE_SIZE,
    color: '#7dd3fc',
    accentColor: '#f5d0fe',
    icon: '🛡️❄️',
    greeting: 'Aún después de caer contra el Yeti de la Ventisca, mi alma encontró paz entre estos monolitos prismáticos.',
    lore: [
      'En dificultad Extrema los jefes desatan oleadas dobles, pero entregan el doble de oro, experiencia y gemas raras.',
      'Si completas las 4 armas legendarias elementales, ninguna sombra podrá detenerte.'
    ],
    advice: 'Recuerda revisar los Retos Mensuales y Semanales para subir de rango más rápido.',
    blessingLabel: 'Recibir Bendición Helada (+200 Oro, +4 Esencia)',
    blessingReward: { gold: 200, essence: 4, dreamEssence: 3, healFull: true }
  }
];

export class WorldManager {
  public currentDungeonId: DungeonId = 'overworld';
  public currentFloor: number = 1;
  public dayTime: number = 0.2;
  public dayDuration: number = 95;
  public trees: Tree[] = [];
  public rocks: RockEntity[] = [];
  public oreVeins: OreVein[] = [];
  public chests: Chest[] = [];
  public portals: DungeonPortal[] = [];
  public npcs: NpcEntity[] = [];
  public waterPond: WaterPondEntity | null = null;
  public currentDungeonRoom: DungeonRoom | null = null;
  public mineEntrance: { x: number; y: number } = { x: 8.2 * TILE_SIZE, y: 16.5 * TILE_SIZE };
  public loadedInfernalChunks = new Map<string, InfernalChunkData>();
  public infernalSpawnedEnemyChunks = new Set<string>();
  public infernalExitPortal: { x: number; y: number } = { x: INFERNAL_CHUNK_SIZE / 2, y: INFERNAL_CHUNK_SIZE / 2 + 115 };
  public loadedShyChunks = new Map<string, ShyChunkData>();
  public shySpawnedEnemyChunks = new Set<string>();
  public castleSecretRevealed: boolean = false;
  public castleName: string = 'Palacio Imperial Shy Wu Zar';
  public currentHouseName: string = 'Casa de Shy Wu Zar';
  public savedOverworldReturnPos: { x: number; y: number } = { x: 600, y: 600 };
  public baseExitGate: { x: number; y: number } = { x: 15 * TILE_SIZE, y: 28.2 * TILE_SIZE };
  public currentRegionalBlueprint: RegionalWorldBlueprint | null = null;
  public activeRaiderWalls: RegionalBreakableWall[] = [];

  constructor(openedChestIds: number[] = []) {
    this.initOverworld(openedChestIds);
  }

  public get isNight(): boolean {
    return this.currentDungeonId === 'overworld' && this.dayTime >= 0.5 && this.dayTime <= 0.95;
  }

  public initOverworld(openedChestIds: number[] = []) {
    this.currentDungeonId = 'overworld';
    this.currentFloor = 1;
    this.currentDungeonRoom = null;
    this.currentRegionalBlueprint = null;
    this.activeRaiderWalls = [];
    this.trees = [];
    this.rocks = [];
    this.oreVeins = [];
    this.chests = [];
    this.loadedInfernalChunks.clear();
    this.infernalSpawnedEnemyChunks.clear();
    this.loadedShyChunks.clear();
    this.shySpawnedEnemyChunks.clear();
    this.npcs = [
      ...OVERWORLD_NPCS,
      ...INTELLECTUAL_NPCS.filter((n) => n.realm === 'overworld'),
    ];
    this.ensureShyChunksAround(SHY_CHUNK_SIZE / 2, SHY_CHUNK_SIZE / 2, 'normal', 1);

    this.waterPond = {
      id: 1,
      x: 18 * TILE_SIZE,
      y: 15 * TILE_SIZE,
      radiusX: 75,
      radiusY: 55,
      fishCount: 15,
      rippleTimer: 0
    };

    // 4 Corner Elemental Dungeon Portals (expanded 30x30 arenas) + 5th Imagination Realm Portal!
    this.portals = [
      {
        id: 'lava',
        name: 'Mazmorra de Lava',
        x: 2.5 * TILE_SIZE,
        y: 2.5 * TILE_SIZE,
        targetX: 15 * TILE_SIZE,
        targetY: 25.8 * TILE_SIZE,
        color: '#f97316',
        theme: '5 Escalones · Magma & Rocas Fundidas',
        difficulty: `Nivel mín. ${PORTAL_MIN_LEVELS.lava}`,
        icon: '🌋',
        bossName: 'Gólem de Magma Ancestral',
        recommendedLevel: PORTAL_MIN_LEVELS.lava
      },
      {
        id: 'fire',
        name: 'Mazmorra de Fuego',
        x: 22.5 * TILE_SIZE,
        y: 2.5 * TILE_SIZE,
        targetX: 15 * TILE_SIZE,
        targetY: 25.8 * TILE_SIZE,
        color: '#dc2626',
        theme: '5 Escalones · Llamas & Brujas de Ceniza',
        difficulty: `Nivel mín. ${PORTAL_MIN_LEVELS.fire}`,
        icon: '🔥',
        bossName: 'Draco Ígneo Volcánico',
        recommendedLevel: PORTAL_MIN_LEVELS.fire
      },
      {
        id: 'ice',
        name: 'Mazmorra de Hielo',
        x: 2.5 * TILE_SIZE,
        y: 22.5 * TILE_SIZE,
        targetX: 15 * TILE_SIZE,
        targetY: 25.8 * TILE_SIZE,
        color: '#06b6d4',
        theme: '5 Escalones · Cripta Helada',
        difficulty: `Nivel mín. ${PORTAL_MIN_LEVELS.ice}`,
        icon: '❄️',
        bossName: 'Yeti de la Ventisca',
        recommendedLevel: PORTAL_MIN_LEVELS.ice
      },
      {
        id: 'infernal',
        name: 'Mazmorra Infernal',
        x: 22.5 * TILE_SIZE,
        y: 22.5 * TILE_SIZE,
        targetX: 15 * TILE_SIZE,
        targetY: 25.8 * TILE_SIZE,
        color: '#9333ea',
        theme: '5 Escalones · Abismo & Rey Liche',
        difficulty: `Nivel mín. ${PORTAL_MIN_LEVELS.infernal}`,
        icon: '😈',
        bossName: 'El Rey Liche',
        recommendedLevel: PORTAL_MIN_LEVELS.infernal
      },
      {
        id: 'imagination',
        name: 'Reino de la Imaginación',
        x: 12.5 * TILE_SIZE,
        y: 6.2 * TILE_SIZE,
        targetX: 12 * TILE_SIZE,
        targetY: 19 * TILE_SIZE,
        color: '#ec4899',
        theme: 'Criaturas Místicas, Magos y Héroes Caídos',
        difficulty: `Nivel mín. ${PORTAL_MIN_LEVELS.imagination}`,
        icon: '🌈',
        bossName: 'Quimera Prismática',
        recommendedLevel: PORTAL_MIN_LEVELS.imagination
      },
      {
        id: 'infernal_lands',
        name: 'Tierra de Lava Infernal',
        x: 12.5 * TILE_SIZE,
        y: 19.2 * TILE_SIZE,
        targetX: INFERNAL_CHUNK_SIZE / 2,
        targetY: INFERNAL_CHUNK_SIZE / 2,
        color: '#ff4500',
        theme: 'Mapa Extenso por Chunks · Castillos, Aldeas y Dragones',
        difficulty: `Nivel mín. ${PORTAL_MIN_LEVELS.infernal_lands}`,
        icon: '🔥',
        bossName: 'Dragón Infernal',
        recommendedLevel: PORTAL_MIN_LEVELS.infernal_lands
      }
    ];

    const spawnChunk = this.loadedShyChunks.get('0,0');
    const isBlockedByVillageLayout = (wx: number, wy: number): boolean => {
      if (Math.hypot(wx - 340, wy - 360) < 225) return true; // Keep Aldea Esmeralda village plaza & walkways open
      if (spawnChunk) {
        for (const prop of spawnChunk.props) {
          if (prop.kind === 'house' || prop.kind === 'market_stall' || prop.kind === 'potion_stall') {
            const clearX = (prop.halfW || 56) + 52;
            const clearY = (prop.halfD || 48) + 64;
            if (Math.abs(wx - prop.x) < clearX && Math.abs(wy - prop.y) < clearY) return true;
          } else if (prop.kind === 'garden') {
            if (Math.hypot(wx - prop.x, wy - prop.y) < 88) return true;
          } else if (prop.kind !== 'flower_patch') {
            if (Math.hypot(wx - prop.x, wy - prop.y) < Math.max(46, (prop.collisionRadius || 18) + 34)) return true;
          }
        }
      }
      for (const npc of this.npcs) {
        if (Math.hypot(wx - npc.x, wy - npc.y) < 46) return true;
      }
      return false;
    };

    let treeId = 1;
    let oreId = 1;
    for (let gx = 1; gx < GRID_COUNT - 1; gx++) {
      for (let gy = 1; gy < GRID_COUNT - 1; gy++) {
        const distFromCenter = Math.hypot(gx - 12.5, gy - 12.5);
        if (distFromCenter < 3.4) continue;

        if (Math.hypot(gx - 12.5, gy - 6.2) < 2.4) continue; // Keep Imagination portal clear
        if (Math.hypot(gx - 8.2, gy - 16.5) < 2.2) continue; // Keep Mine entrance clear
        if (Math.hypot(gx - 18, gy - 15) < 2.5) continue; // Keep Pond clear
        if (Math.hypot(gx - 15.2, gy - 13.7) < 1.6) continue; // Keep Sir Aldric clear

        const wx = gx * TILE_SIZE + TILE_SIZE / 2;
        const wy = gy * TILE_SIZE + TILE_SIZE / 2;
        if (isBlockedByVillageLayout(wx, wy)) continue;

        const isNearCorner = 
          (gx <= 4 && gy <= 4) ||
          (gx >= 20 && gy <= 4) ||
          (gx <= 4 && gy >= 20) ||
          (gx >= 20 && gy >= 20);
        if (isNearCorner) continue;

        const isPath = (gx === 12 || gx === 13) || (gy === 12 || gy === 13);
        if (isPath && Math.random() > 0.12) continue;

        if (Math.random() < 0.34) {
          const typeRand = Math.random();
          const treeType = typeRand > 0.85 ? 'ancient' : (typeRand > 0.45 ? 'oak' : 'pine');
          const maxHp = treeType === 'ancient' ? 120 : (treeType === 'oak' ? 65 : 40);
          const woodYield = treeType === 'ancient' ? 18 : (treeType === 'oak' ? 8 : 5);

          this.trees.push(new Tree({
            id: treeId++,
            x: gx * TILE_SIZE + TILE_SIZE / 2,
            y: gy * TILE_SIZE + TILE_SIZE / 2,
            hp: maxHp,
            maxHp,
            woodYield,
            type: treeType,
            respawnTimer: 0,
            maxRespawnTimer: 30,
            shakeTime: 0
          }));
        } else if (Math.random() < 0.11) {
          const rVal = Math.random();
          const oreType: 'iron' | 'coal' | 'rock' =
            rVal < 0.24 ? 'iron' : rVal < 0.44 ? 'coal' : 'rock';
          this.oreVeins.push(new OreVein({
            id: oreId++,
            x: gx * TILE_SIZE + TILE_SIZE / 2,
            y: gy * TILE_SIZE + TILE_SIZE / 2,
            radius: 14 + Math.random() * 6,
            type: oreType,
            hp: oreType === 'iron' ? 60 : oreType === 'coal' ? 48 : 35,
            maxHp: oreType === 'iron' ? 60 : oreType === 'coal' ? 48 : 35,
            color: oreType === 'iron' ? '#94a3b8' : oreType === 'coal' ? '#334155' : '#52525b',
            sparkleTimer: 0
          }));
        }
      }
    }

    const overworldChestConfigs = [
      { id: 101, x: 6 * TILE_SIZE, y: 6 * TILE_SIZE, gold: 120, wood: 25, swordId: 'sword_copper' },
      { id: 102, x: 18 * TILE_SIZE, y: 6 * TILE_SIZE, gold: 150, wood: 30, artifactId: 'fire_ring' as const },
      { id: 103, x: 6 * TILE_SIZE, y: 18 * TILE_SIZE, gold: 180, wood: 40, artifactId: 'mana_necklace' as const },
      { id: 104, x: 18 * TILE_SIZE, y: 18 * TILE_SIZE, gold: 220, wood: 50, swordId: 'sword_silver' }
    ];

    for (const c of overworldChestConfigs) {
      this.chests.push(new Chest({
        id: c.id,
        x: c.x,
        y: c.y,
        dungeonId: 'overworld',
        isOpen: openedChestIds.includes(c.id),
        openAnimTimer: openedChestIds.includes(c.id) ? 1.0 : 0,
        lootTable: {
          gold: c.gold,
          wood: c.wood,
          swordId: c.swordId,
          artifactId: c.artifactId
        }
      }));
    }
  }

  public enterDungeon(
    dungeonId: DungeonId,
    openedChestIds: number[] = [],
    floor = 1,
    difficulty: DifficultyMode = 'normal'
  ): DungeonRoom | null {
    this.currentDungeonId = dungeonId;
    this.currentFloor = Math.max(1, Math.min(5, floor));
    this.currentRegionalBlueprint = null;
    this.activeRaiderWalls = [];
    this.chests = [];
    this.oreVeins = [];
    this.npcs = [];

    if (dungeonId === 'imagination') {
      return this.buildImaginationRealm(openedChestIds, difficulty);
    }

    // Expanded 30x30 tile arenas for the 4 Elemental Dungeons (1440x1440 px) and 22x22 for Subterranean!
    const isElemental =
      dungeonId === 'lava' ||
      dungeonId === 'fire' ||
      dungeonId === 'ice' ||
      dungeonId === 'infernal';
    const gridTiles = isElemental ? 30 : 22;
    const centerTile = gridTiles / 2;
    const roomSize = gridTiles * TILE_SIZE;
    const floorScale = 1 + (this.currentFloor - 1) * 0.24;
    const isFinalFloor = this.currentFloor === 5;
    const isMiniBossFloor = this.currentFloor === 3;

    const scaleMob = (cfg: EnemyConfig): EnemyConfig =>
      applyDifficultyToEnemy(
        {
          ...cfg,
          level: (cfg.level ?? 3) + (this.currentFloor - 1),
          hp: Math.round(cfg.hp * floorScale),
          maxHp: Math.round(cfg.maxHp * floorScale),
          damage: Math.round(cfg.damage * (1 + (this.currentFloor - 1) * 0.16)),
          xpValue: Math.round(cfg.xpValue * (1 + (this.currentFloor - 1) * 0.24)),
          goldDrop: Math.round(cfg.goldDrop * (1 + (this.currentFloor - 1) * 0.22)),
        },
        difficulty
      );

    const makeElementMobs = (id: DungeonId): EnemyConfig[] => {
      switch (id) {
        case 'lava':
          return [
            { type: 'magma_slime', name: 'Slime de Magma', level: 4, hp: 95, maxHp: 95, damage: 15, speed: 84, color: '#f97316', size: 17, xpValue: 48, goldDrop: 30, woodDrop: 0, elementTag: 'lava', behavior: 'chase', attackRange: 24, attackCooldown: 1.2 },
            { type: 'skeleton_armored', name: 'Guardián de Basalto', level: 5, hp: 145, maxHp: 145, damage: 20, speed: 72, color: '#78350f', size: 18, xpValue: 64, goldDrop: 44, woodDrop: 0, stoneDrop: 4, elementTag: 'lava', behavior: 'chase', attackRange: 26, attackCooldown: 1.55 },
          ];
        case 'fire':
          return [
            { type: 'witch', name: 'Bruja de Ceniza', level: 8, hp: 135, maxHp: 135, damage: 24, speed: 92, color: '#ef4444', size: 17, xpValue: 78, goldDrop: 52, woodDrop: 0, essenceDrop: 2, elementTag: 'fire', behavior: 'witch', attackRange: 245, attackCooldown: 1.9 },
            { type: 'skeleton_archer', name: 'Arquero Ígneo', level: 7, hp: 112, maxHp: 112, damage: 21, speed: 96, color: '#f97316', size: 17, xpValue: 64, goldDrop: 45, woodDrop: 0, elementTag: 'fire', behavior: 'kite', attackRange: 235, attackCooldown: 2.0 },
          ];
        case 'ice':
          return [
            { type: 'skeleton_archer', name: 'Arquero Glacial', level: 12, hp: 140, maxHp: 140, damage: 24, speed: 98, color: '#38bdf8', size: 17, xpValue: 78, goldDrop: 50, woodDrop: 0, elementTag: 'ice', behavior: 'kite', attackRange: 230, attackCooldown: 2.0 },
            { type: 'skeleton_armored', name: 'Esqueleto Acorazado', level: 13, hp: 195, maxHp: 195, damage: 27, speed: 78, color: '#0ea5e9', size: 18, xpValue: 92, goldDrop: 60, woodDrop: 0, elementTag: 'ice', behavior: 'chase', attackRange: 28, attackCooldown: 1.55 },
          ];
        case 'infernal':
          return [
            { type: 'witch', name: 'Nigromante del Vacío', level: 18, hp: 210, maxHp: 210, damage: 32, speed: 95, color: '#a855f7', size: 18, xpValue: 115, goldDrop: 74, woodDrop: 0, essenceDrop: 4, elementTag: 'infernal', behavior: 'witch', attackRange: 265, attackCooldown: 1.7 },
            { type: 'zombie', name: 'No-Muerto Abisal', level: 17, hp: 195, maxHp: 195, damage: 28, speed: 78, color: '#4c1d95', size: 18, xpValue: 96, goldDrop: 58, woodDrop: 0, elementTag: 'infernal', behavior: 'chase', attackRange: 26, attackCooldown: 1.35 },
          ];
        case 'subterranean':
        default:
          return [
            { type: 'zombie', name: 'Zombi de las Profundidades', level: 3, hp: 115, maxHp: 115, damage: 17, speed: 70, color: '#15803d', size: 17, xpValue: 52, goldDrop: 34, woodDrop: 0, stoneDrop: 5, elementTag: 'infernal', behavior: 'chase', attackRange: 24, attackCooldown: 1.4 },
            { type: 'spider', name: 'Araña de Caverna', level: 3, hp: 88, maxHp: 88, damage: 19, speed: 128, color: '#27272a', size: 16, xpValue: 58, goldDrop: 40, woodDrop: 0, elementTag: 'infernal', behavior: 'spider', attackRange: 24, attackCooldown: 1.55 },
          ];
      }
    };

    const templates = makeElementMobs(dungeonId);
    const mobCount = isFinalFloor ? (isElemental ? 3 : 2) : Math.min(isElemental ? 9 : 7, (isElemental ? 3 : 2) + this.currentFloor);
    const spawns: Array<{ type: EnemyConfig; x: number; y: number }> = [];
    for (let i = 0; i < mobCount; i++) {
      const tpl = templates[i % templates.length];
      const angle = (i / Math.max(1, mobCount)) * Math.PI * 2;
      const rx = centerTile * TILE_SIZE + Math.cos(angle) * ((isElemental ? 7.2 : 4.8) * TILE_SIZE);
      const ry = (centerTile - 0.5) * TILE_SIZE + Math.sin(angle) * ((isElemental ? 6.4 : 4.2) * TILE_SIZE);
      spawns.push({ type: scaleMob(tpl), x: rx, y: ry });
    }

    // Room theme config (expanded multi-lane hazards on 30x30 elemental arenas)
    const themes: Record<string, { name: string; theme: string; diff: string; bg: string; wall: string; floorCol: string; accent: string; dark?: boolean; slip?: boolean; hazards: HazardZone[] }> = {
      subterranean: {
        name: `Mina Subterránea · Escalón ${this.currentFloor}/5`,
        theme: this.currentFloor === 5 ? 'Cámara de la Reina Araña & Subterráneo' : 'Caverna Profunda con Halo de Luz',
        diff: 'Media / Alta',
        bg: '#09090b', wall: '#27272a', floorCol: '#18181b', accent: '#38bdf8', dark: true,
        hazards: [
          { x: 5 * TILE_SIZE, y: 10 * TILE_SIZE, width: 3 * TILE_SIZE, height: 2 * TILE_SIZE, type: 'spike_trap', active: true },
          { x: 14 * TILE_SIZE, y: 8 * TILE_SIZE, width: 3 * TILE_SIZE, height: 2 * TILE_SIZE, type: 'spike_trap', active: true }
        ]
      },
      lava: {
        name: `Mazmorra de Lava · Escalón ${this.currentFloor}/5`,
        theme: this.currentFloor === 5 ? 'Cámara del Gólem de Magma' : 'Caverna de Magma',
        diff: 'Baja / Media',
        bg: '#1c1917', wall: '#44403c', floorCol: '#292524', accent: '#ea580c',
        hazards: [
          { x: 4.5 * TILE_SIZE, y: 8 * TILE_SIZE, width: 4 * TILE_SIZE, height: 2.5 * TILE_SIZE, type: 'lava', active: true },
          { x: 21.5 * TILE_SIZE, y: 8 * TILE_SIZE, width: 4 * TILE_SIZE, height: 2.5 * TILE_SIZE, type: 'lava', active: true },
          { x: 5.5 * TILE_SIZE, y: 18 * TILE_SIZE, width: 4 * TILE_SIZE, height: 2.5 * TILE_SIZE, type: 'lava', active: true },
          { x: 20.5 * TILE_SIZE, y: 18 * TILE_SIZE, width: 4 * TILE_SIZE, height: 2.5 * TILE_SIZE, type: 'lava', active: true },
          { x: 13 * TILE_SIZE, y: 14 * TILE_SIZE, width: 4 * TILE_SIZE, height: 2 * TILE_SIZE, type: 'lava', active: true }
        ]
      },
      fire: {
        name: `Mazmorra de Fuego · Escalón ${this.currentFloor}/5`,
        theme: this.currentFloor === 5 ? 'Nido del Draco Ígneo' : 'Fortaleza Ígnea',
        diff: 'Media',
        bg: '#262626', wall: '#525252', floorCol: '#404040', accent: '#ef4444',
        hazards: [
          { x: 5.5 * TILE_SIZE, y: 9 * TILE_SIZE, width: 3 * TILE_SIZE, height: 3 * TILE_SIZE, type: 'fire_vent', active: true },
          { x: 21.5 * TILE_SIZE, y: 9 * TILE_SIZE, width: 3 * TILE_SIZE, height: 3 * TILE_SIZE, type: 'fire_vent', active: true },
          { x: 6.5 * TILE_SIZE, y: 18.5 * TILE_SIZE, width: 3 * TILE_SIZE, height: 3 * TILE_SIZE, type: 'fire_vent', active: true },
          { x: 20.5 * TILE_SIZE, y: 18.5 * TILE_SIZE, width: 3 * TILE_SIZE, height: 3 * TILE_SIZE, type: 'fire_vent', active: true }
        ]
      },
      ice: {
        name: `Mazmorra de Hielo · Escalón ${this.currentFloor}/5`,
        theme: this.currentFloor === 5 ? 'Trono del Yeti Glacial' : 'Cripta Helada',
        diff: 'Media / Alta',
        bg: '#082f49', wall: '#0369a1', floorCol: '#075985', accent: '#38bdf8', slip: true,
        hazards: [
          { x: 3.5 * TILE_SIZE, y: 4 * TILE_SIZE, width: 23 * TILE_SIZE, height: 19 * TILE_SIZE, type: 'slippery_ice', active: true }
        ]
      },
      infernal: {
        name: `Subterráneo Infernal · Escalón ${this.currentFloor}/5`,
        theme: this.currentFloor === 5 ? 'Trono Final del Rey Liche' : 'Abismo de Sombras',
        diff: 'EXTREMA (Jefe Final)',
        bg: '#170c24', wall: '#3b0764', floorCol: '#2e1065', accent: '#a855f7',
        hazards: [
          { x: 4.5 * TILE_SIZE, y: 8 * TILE_SIZE, width: 4.5 * TILE_SIZE, height: 2.4 * TILE_SIZE, type: 'darkness', active: true },
          { x: 21 * TILE_SIZE, y: 8 * TILE_SIZE, width: 4.5 * TILE_SIZE, height: 2.4 * TILE_SIZE, type: 'darkness', active: true },
          { x: 5.5 * TILE_SIZE, y: 17.5 * TILE_SIZE, width: 4 * TILE_SIZE, height: 2.2 * TILE_SIZE, type: 'spike_trap', active: true },
          { x: 20.5 * TILE_SIZE, y: 17.5 * TILE_SIZE, width: 4 * TILE_SIZE, height: 2.2 * TILE_SIZE, type: 'spike_trap', active: true },
          { x: 12 * TILE_SIZE, y: 13.5 * TILE_SIZE, width: 6 * TILE_SIZE, height: 2 * TILE_SIZE, type: 'spike_trap', active: true }
        ]
      }
    };

    const meta = themes[dungeonId] || themes.lava;

    // Boss or Floor-3 Mini-Boss
    let bossSpawn: { config: EnemyConfig; x: number; y: number } | undefined;
    if (isFinalFloor) {
      const bossMap: Record<string, EnemyConfig> = {
        subterranean: { type: 'spider_queen', name: 'La Reina de las Arañas', level: 8, hp: 920, maxHp: 920, damage: 38, speed: 102, color: '#09090b', size: 38, xpValue: 580, goldDrop: 420, woodDrop: 0, gemDrop: 'emerald', isBoss: true, elementTag: 'infernal', bossTitle: 'Soberana de la Oscuridad Subterránea', behavior: 'boss', attackRange: 46, attackCooldown: 1.85 },
        lava: { type: 'magma_golem', name: 'Gólem de Magma Ancestral', level: 10, hp: 860, maxHp: 860, damage: 36, speed: 82, color: '#c2410c', size: 34, xpValue: 460, goldDrop: 320, woodDrop: 30, gemDrop: 'ruby', isBoss: true, elementTag: 'lava', bossTitle: 'Coloso de Piedra Volcánica', behavior: 'boss', attackRange: 40, attackCooldown: 1.95 },
        fire: { type: 'fire_wyrm', name: 'Draco Ígneo Volcánico', level: 16, hp: 1180, maxHp: 1180, damage: 44, speed: 116, color: '#b91c1c', size: 36, xpValue: 560, goldDrop: 400, woodDrop: 40, gemDrop: 'ruby', isBoss: true, elementTag: 'fire', bossTitle: 'Bestia Llameante del Cráter', behavior: 'boss', attackRange: 42, attackCooldown: 1.75 },
        ice: { type: 'ice_boss', name: 'Yeti de la Ventisca', level: 22, hp: 1450, maxHp: 1450, damage: 50, speed: 105, color: '#0284c7', size: 38, xpValue: 680, goldDrop: 480, woodDrop: 50, gemDrop: 'sapphire', isBoss: true, elementTag: 'ice', bossTitle: 'Guardián del Hielo Perpetuo', behavior: 'boss', attackRange: 44, attackCooldown: 1.7 },
        infernal: { type: 'lich_king', name: 'El Rey Liche', level: 30, hp: 2100, maxHp: 2100, damage: 58, speed: 112, color: '#3b0764', size: 42, xpValue: 1450, goldDrop: 980, woodDrop: 120, essenceDrop: 16, gemDrop: 'ruby', isBoss: true, elementTag: 'infernal', bossTitle: 'Señor Supremo del Subterráneo', behavior: 'boss', attackRange: 46, attackCooldown: 1.7 },
      };
      bossSpawn = {
        config: applyDifficultyToEnemy(bossMap[dungeonId] || bossMap.lava, difficulty),
        x: centerTile * TILE_SIZE,
        y: (isElemental ? 7.8 : 6.2) * TILE_SIZE
      };
    } else if (isMiniBossFloor) {
      const miniElem: ElementType = dungeonId === 'subterranean' ? 'infernal' : (dungeonId as ElementType);
      bossSpawn = {
        config: scaleMob({
          ...templates[0],
          level: (templates[0].level ?? 4) + 3,
          name: `Guardián del Escalón 3`,
          hp: Math.round(templates[0].hp * 3.4),
          maxHp: Math.round(templates[0].maxHp * 3.4),
          damage: Math.round(templates[0].damage * 1.65),
          size: 28,
          xpValue: 240,
          goldDrop: 180,
          gemDrop: dungeonId === 'ice' ? 'sapphire' : 'ruby',
          isBoss: true,
          isMiniBoss: true,
          elementTag: miniElem,
          bossTitle: 'Centinela de las Profundidades',
          behavior: 'boss',
          attackCooldown: 2.05
        }),
        x: centerTile * TILE_SIZE,
        y: (isElemental ? 8.2 : 6.5) * TILE_SIZE
      };
    }

    // Ore veins scattered across every floor (more spread on 30x30 elemental arenas)
    const oreTypes: Array<'iron' | 'gold' | 'ruby' | 'sapphire' | 'emerald'> =
      dungeonId === 'subterranean' ? ['iron', 'gold', 'ruby', 'sapphire', 'emerald'] :
      dungeonId === 'ice' ? ['iron', 'sapphire', 'emerald'] :
      dungeonId === 'infernal' ? ['gold', 'ruby', 'sapphire'] :
      ['iron', 'gold', 'ruby'];

    const oreCount = (isElemental ? 6 : 4) + (this.currentFloor === 5 ? 2 : 0);
    for (let i = 0; i < oreCount; i++) {
      const t = oreTypes[i % oreTypes.length];
      this.oreVeins.push(new OreVein({
        id: 500 + this.currentFloor * 10 + i,
        x: (i % 2 === 0 ? 4.2 : gridTiles - 4.2) * TILE_SIZE,
        y: (6.0 + Math.floor(i / 2) * (isElemental ? 5.2 : 5.2)) * TILE_SIZE,
        radius: 17,
        type: t,
        hp: t === 'iron' ? 75 : 115,
        maxHp: t === 'iron' ? 75 : 115,
        color: '#64748b',
        sparkleTimer: 0
      }));
    }

    // Final-floor reward chest
    let chestSpawn: ChestEntity | undefined;
    if (isFinalFloor) {
      const chestIdMap: Record<string, number> = { lava: 201, fire: 202, ice: 203, infernal: 204, subterranean: 205 };
      const cId = chestIdMap[dungeonId] || 201;
      chestSpawn = {
        id: cId,
        x: centerTile * TILE_SIZE,
        y: (isElemental ? 3.4 : 3.0) * TILE_SIZE,
        dungeonId,
        isOpen: openedChestIds.includes(cId),
        openAnimTimer: openedChestIds.includes(cId) ? 1.0 : 0,
        lootTable: {
          gold: dungeonId === 'infernal' ? 1200 : 480 + this.currentFloor * 50,
          wood: 100,
          iron: 25,
          gems: 6,
          swordId:
            dungeonId === 'lava' ? 'sword_gold' :
            dungeonId === 'fire' ? 'sword_ruby' :
            dungeonId === 'ice' ? 'sword_sapphire' :
            dungeonId === 'subterranean' ? 'sword_diamond' : 'sword_demonic',
          artifactId:
            dungeonId === 'lava' ? 'lava_guard' :
            dungeonId === 'fire' ? 'fire_ring' :
            dungeonId === 'ice' ? 'frost_cleats' :
            dungeonId === 'subterranean' ? 'hermes_boots' : 'life_amulet'
        }
      };
      this.chests.push(new Chest(chestSpawn));
    }

    // Staircase DOWN on floors 1-4; and on Floor 5 of elemental dungeons a deep descent to the Subterráneo Final (Rey Liche)!
    const staircaseDown = !isFinalFloor
      ? { x: centerTile * TILE_SIZE, y: (isElemental ? 3.2 : 2.8) * TILE_SIZE, label: `Escalón ${this.currentFloor + 1}/5` }
      : dungeonId !== 'infernal'
        ? { x: (isElemental ? 24.5 : 17.5) * TILE_SIZE, y: (isElemental ? 4.2 : 3.4) * TILE_SIZE, label: 'Subterráneo Final (Rey Liche)', leadsToSubterraneanBoss: true }
        : undefined;

    this.currentDungeonRoom = {
      id: dungeonId,
      name: meta.name,
      theme: meta.theme,
      difficulty: meta.diff,
      floor: this.currentFloor,
      maxFloors: 5,
      width: roomSize,
      height: roomSize,
      bgColor: meta.bg,
      wallColor: meta.wall,
      floorTileColor: meta.floorCol,
      accentColor: meta.accent,
      hazards: meta.hazards,
      enemySpawns: spawns,
      bossSpawn,
      chestSpawn,
      exitPortal: { x: centerTile * TILE_SIZE, y: (gridTiles - 2.4) * TILE_SIZE },
      staircaseDown,
      isSlippery: meta.slip,
      hasDarkness: meta.dark
    };

    return this.currentDungeonRoom;
  }

  private buildImaginationRealm(openedChestIds: number[], difficulty: DifficultyMode): DungeonRoom {
    const roomSize = 24 * TILE_SIZE; // 1152 x 1152 px
    this.npcs = [...IMAGINATION_NPCS];

    // Dream Crystal veins
    const dreamCoords = [
      { x: 5.5, y: 6.5 },
      { x: 18.5, y: 6.5 },
      { x: 5.5, y: 16.5 },
      { x: 18.5, y: 16.5 },
      { x: 12, y: 11 },
    ];
    dreamCoords.forEach((c, idx) => {
      this.oreVeins.push(new OreVein({
        id: 900 + idx,
        x: c.x * TILE_SIZE,
        y: c.y * TILE_SIZE,
        radius: 18,
        type: 'dream_crystal',
        hp: 95,
        maxHp: 95,
        color: '#e879f9',
        sparkleTimer: 0
      }));
    });

    // Imagination Reward Chest
    const chestSpawn: ChestEntity = {
      id: 206,
      x: 12 * TILE_SIZE,
      y: 3.4 * TILE_SIZE,
      dungeonId: 'imagination',
      isOpen: openedChestIds.includes(206),
      openAnimTimer: openedChestIds.includes(206) ? 1.0 : 0,
      lootTable: {
        gold: 850,
        wood: 60,
        gems: 6,
        dreamEssence: 12,
        artifactId: 'dream_crown'
      }
    };
    this.chests.push(new Chest(chestSpawn));

    const spawns: Array<{ type: EnemyConfig; x: number; y: number }> = [
      // Mystical Peaceful Animals
      {
        type: { type: 'crystal_stag', name: 'Ciervo de Cristal', hp: 70, maxHp: 70, damage: 0, speed: 68, color: '#a5f3fc', size: 17, xpValue: 40, goldDrop: 25, woodDrop: 0, dreamEssenceDrop: 2, isPassiveAnimal: true, elementTag: 'imagination', behavior: 'wander', attackRange: 0, attackCooldown: 3.0 },
        x: 7 * TILE_SIZE, y: 16.5 * TILE_SIZE
      },
      {
        type: { type: 'star_fox', name: 'Zorro Estelar', hp: 55, maxHp: 55, damage: 0, speed: 86, color: '#fde047', size: 14, xpValue: 35, goldDrop: 22, woodDrop: 0, dreamEssenceDrop: 2, isPassiveAnimal: true, elementTag: 'imagination', behavior: 'wander', attackRange: 0, attackCooldown: 3.0 },
        x: 16.5 * TILE_SIZE, y: 16.5 * TILE_SIZE
      },
      {
        type: { type: 'astral_owl', name: 'Búho Astral', hp: 50, maxHp: 50, damage: 0, speed: 78, color: '#f0abfc', size: 13, xpValue: 38, goldDrop: 28, woodDrop: 0, dreamEssenceDrop: 2, isPassiveAnimal: true, elementTag: 'imagination', behavior: 'wander', attackRange: 0, attackCooldown: 3.0 },
        x: 12 * TILE_SIZE, y: 14.5 * TILE_SIZE
      },
      // Imagination Monsters
      {
        type: applyDifficultyToEnemy({ type: 'dream_wraith', name: 'Espectro de Sueño', level: 22, hp: 185, maxHp: 185, damage: 28, speed: 98, color: '#c084fc', size: 18, xpValue: 96, goldDrop: 65, woodDrop: 0, essenceDrop: 3, dreamEssenceDrop: 2, elementTag: 'imagination', behavior: 'witch', attackRange: 235, attackCooldown: 1.95 }, difficulty),
        x: 7 * TILE_SIZE, y: 8.5 * TILE_SIZE
      },
      {
        type: applyDifficultyToEnemy({ type: 'origami_golem', name: 'Gólem de Origami', level: 24, hp: 260, maxHp: 260, damage: 32, speed: 75, color: '#f472b6', size: 22, xpValue: 112, goldDrop: 75, woodDrop: 0, stoneDrop: 5, dreamEssenceDrop: 3, elementTag: 'imagination', behavior: 'chase', attackRange: 28, attackCooldown: 1.6 }, difficulty),
        x: 17 * TILE_SIZE, y: 8.5 * TILE_SIZE
      },
      {
        type: applyDifficultyToEnemy({ type: 'ink_beast', name: 'Bestia de Tinta', level: 23, hp: 215, maxHp: 215, damage: 30, speed: 115, color: '#1e1b4b', size: 19, xpValue: 105, goldDrop: 68, woodDrop: 0, essenceDrop: 2, dreamEssenceDrop: 2, elementTag: 'imagination', behavior: 'spider', attackRange: 28, attackCooldown: 1.7 }, difficulty),
        x: 12 * TILE_SIZE, y: 9.5 * TILE_SIZE
      }
    ];

    const bossSpawn = {
      config: applyDifficultyToEnemy({
        type: 'prism_chimera',
        name: 'Quimera Prismática',
        level: 28,
        hp: 1650,
        maxHp: 1650,
        damage: 48,
        speed: 110,
        color: '#e879f9',
        size: 38,
        xpValue: 820,
        goldDrop: 580,
        woodDrop: 0,
        gemDrop: 'emerald',
        essenceDrop: 10,
        dreamEssenceDrop: 12,
        isBoss: true,
        elementTag: 'imagination',
        bossTitle: 'Soberana de los Sueños Despiertos',
        behavior: 'boss',
        attackRange: 44,
        attackCooldown: 1.75
      }, difficulty),
      x: 12 * TILE_SIZE,
      y: 5.5 * TILE_SIZE
    };

    this.currentDungeonRoom = {
      id: 'imagination',
      name: 'Reino de la Imaginación',
      theme: 'Cristales, Magos, Héroes Caídos & Criaturas Místicas',
      difficulty: 'Reino Especial',
      floor: 1,
      maxFloors: 1,
      width: roomSize,
      height: roomSize,
      bgColor: '#2e1065',
      wallColor: '#86198f',
      floorTileColor: '#4c1d95',
      accentColor: '#f472b6',
      hazards: [],
      enemySpawns: spawns,
      bossSpawn,
      chestSpawn,
      exitPortal: { x: 12 * TILE_SIZE, y: 21.4 * TILE_SIZE }
    };

    return this.currentDungeonRoom;
  }

  public update(dt: number) {
    this.dayTime = (this.dayTime + dt / this.dayDuration) % 1.0;

    for (let i = 0; i < this.trees.length; i++) {
      this.trees[i].update(dt);
    }
    for (let i = 0; i < this.oreVeins.length; i++) {
      this.oreVeins[i].update(dt);
    }
    for (let i = 0; i < this.chests.length; i++) {
      this.chests[i].update(dt);
    }
  }

  public enterInfernalLands(
    openedChestIds: number[],
    difficulty: DifficultyMode,
    renderDistance: 1 | 2 | 3 = 2
  ): InfernalChunkData[] {
    this.currentDungeonId = 'infernal_lands';
    this.currentFloor = 1;
    this.currentDungeonRoom = null;
    this.currentRegionalBlueprint = null;
    this.activeRaiderWalls = [];
    this.trees = [];
    this.rocks = [];
    this.oreVeins = [];
    this.chests = [];
    this.npcs = [];
    this.loadedInfernalChunks.clear();
    this.infernalSpawnedEnemyChunks.clear();
    return this.ensureInfernalChunksAround(INFERNAL_CHUNK_SIZE / 2, INFERNAL_CHUNK_SIZE / 2, openedChestIds, difficulty, renderDistance);
  }

  public ensureInfernalChunksAround(
    px: number,
    py: number,
    openedChestIds: number[],
    difficulty: DifficultyMode,
    renderDistance: 1 | 2 | 3 = 2
  ): InfernalChunkData[] {
    const { cx, cy } = worldToChunkCoords(px, py);
    const keepKeys = new Set<string>();
    const newlyLoaded: InfernalChunkData[] = [];

    for (let dx = -renderDistance; dx <= renderDistance; dx++) {
      for (let dy = -renderDistance; dy <= renderDistance; dy++) {
        const key = chunkKey(cx + dx, cy + dy);
        keepKeys.add(key);
        if (!this.loadedInfernalChunks.has(key)) {
          const data = generateInfernalChunk(cx + dx, cy + dy, openedChestIds, difficulty);
          this.loadedInfernalChunks.set(key, data);
          newlyLoaded.push(data);
        }
      }
    }

    // Unload distant chunks beyond renderDistance + 1 (Minecraft-style streaming!)
    for (const [key, ch] of this.loadedInfernalChunks) {
      if (Math.abs(ch.cx - cx) > renderDistance + 1 || Math.abs(ch.cy - cy) > renderDistance + 1) {
        this.loadedInfernalChunks.delete(key);
      }
    }

    // Sync active ore veins & chests from loaded chunks
    this.oreVeins = [];
    this.chests = [];
    for (const ch of this.loadedInfernalChunks.values()) {
      for (const ov of ch.oreVeins) {
        this.oreVeins.push(new OreVein(ov));
      }
      for (const c of ch.chests) {
        c.isOpen = openedChestIds.includes(c.id);
        this.chests.push(new Chest(c));
      }
    }

    return newlyLoaded;
  }

  public getInfernalChunkAt(x: number, y: number): InfernalChunkData | null {
    const { cx, cy } = worldToChunkCoords(x, y);
    return this.loadedInfernalChunks.get(chunkKey(cx, cy)) ?? null;
  }

  public ensureShyChunksAround(
    px: number,
    py: number,
    difficulty: DifficultyMode = 'normal',
    renderDistance: 1 | 2 | 3 = 1
  ): ShyChunkData[] {
    const { cx, cy } = worldToShyChunk(px, py);
    const newlyLoaded: ShyChunkData[] = [];

    for (let dx = -renderDistance; dx <= renderDistance; dx++) {
      for (let dy = -renderDistance; dy <= renderDistance; dy++) {
        const key = shyChunkKey(cx + dx, cy + dy);
        if (!this.loadedShyChunks.has(key)) {
          const data = generateShyChunk(cx + dx, cy + dy, difficulty);
          this.loadedShyChunks.set(key, data);
          newlyLoaded.push(data);
        }
      }
    }

    for (const [key, ch] of this.loadedShyChunks) {
      if (Math.abs(ch.cx - cx) > renderDistance + 1 || Math.abs(ch.cy - cy) > renderDistance + 1) {
        this.loadedShyChunks.delete(key);
      }
    }
    return newlyLoaded;
  }

  public enterCastleInterior(castleName = 'Palacio Imperial Shy Wu Zar', openedChestIds: number[] = []): DungeonRoom {
    this.currentDungeonId = 'castle_interior';
    this.currentFloor = 1;
    this.currentRegionalBlueprint = null;
    this.activeRaiderWalls = [];
    this.castleName = castleName;
    this.trees = [];
    this.rocks = [];
    this.oreVeins = [];
    this.loadedInfernalChunks.clear();
    this.loadedShyChunks.clear();
    this.npcs = [
      {
        id: 'npc_emperor_ghost',
        name: 'Cronista Imperial Wei',
        title: 'Guardián del Palacio',
        kind: 'old_wizard',
        realm: 'castle_interior',
        x: 9.5 * TILE_SIZE,
        y: 12 * TILE_SIZE,
        color: '#b45309',
        accentColor: '#fde047',
        icon: '👑',
        greeting: `Bienvenido al interior de ${castleName}. Sus pasillos esconden una cámara secreta al este.`,
        lore: [
          'Explora el pasillo oriental tras los estandartes para hallar el Escondite Secreto del Tesoro Real.',
          'Al norte desciende la Escalera de la Cripta hacia el Vacío Cósmico, sellada para héroes inferiores al Nivel 100.'
        ],
        advice: 'Habla con los aldeanos y completa misiones para ascender hasta el Nivel 100.',
        blessingLabel: 'Recibir Sello Imperial (+220 Oro, +180 XP)',
        blessingReward: { gold: 220, xp: 180, healFull: true }
      },
      ...INTELLECTUAL_NPCS.filter((n) => n.realm === 'castle_interior'),
    ];

    const secretChest: ChestEntity = {
      id: 9401,
      x: 20.5 * TILE_SIZE,
      y: 7 * TILE_SIZE,
      dungeonId: 'castle_interior',
      isOpen: openedChestIds.includes(9401),
      openAnimTimer: 0,
      lootTable: {
        gold: 480,
        wood: 40,
        stone: 30,
        iron: 20,
        gems: 3,
      },
    };
    this.chests = [new Chest(secretChest)];

    this.currentDungeonRoom = {
      id: 'castle_interior',
      name: castleName,
      theme: 'Salón del Trono, Pasillos y Escondite Secreto',
      difficulty: 'Palacio Interactivo',
      floor: 1,
      maxFloors: 1,
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      bgColor: '#1f1916',
      wallColor: '#57534e',
      floorTileColor: '#44403c',
      accentColor: '#facc15',
      hazards: [],
      enemySpawns: [],
      chestSpawn: secretChest,
      exitPortal: { x: 12.5 * TILE_SIZE, y: 21.5 * TILE_SIZE },
      staircaseDown: {
        x: 12.5 * TILE_SIZE,
        y: 4.5 * TILE_SIZE,
        label: 'Cripta del Vacío Cósmico (Nivel 100)',
      },
    };
    return this.currentDungeonRoom;
  }

  public enterHouseInterior(houseProp: ShyProp, openedChestIds: number[] = []): DungeonRoom {
    this.currentDungeonId = 'house_interior';
    this.currentFloor = 1;
    this.currentRegionalBlueprint = null;
    this.activeRaiderWalls = [];
    this.currentHouseName = houseProp.label || 'Casa de Shy Wu Zar';
    this.savedOverworldReturnPos = {
      x: houseProp.x,
      y: houseProp.y + (houseProp.halfD || 48) + 28,
    };
    this.trees = [];
    this.rocks = [];
    this.oreVeins = [];
    this.loadedInfernalChunks.clear();
    this.loadedShyChunks.clear();

    let hash = 0;
    for (let i = 0; i < houseProp.id.length; i++) {
      hash = (hash * 31 + houseProp.id.charCodeAt(i)) % 900;
    }
    const chestId = 96000 + hash;
    const hasScholar = Boolean(houseProp.label?.includes('Lin-Yu') || hash % 2 === 0);
    this.npcs = hasScholar
      ? [...INTELLECTUAL_NPCS.filter((n) => n.realm === 'house_interior')]
      : [];

    const houseChest: ChestEntity = {
      id: chestId,
      x: 12.2 * TILE_SIZE,
      y: 4.5 * TILE_SIZE,
      dungeonId: 'house_interior',
      isOpen: openedChestIds.includes(chestId),
      openAnimTimer: openedChestIds.includes(chestId) ? 1.0 : 0,
      lootTable: {
        gold: 160 + (hash % 5) * 40,
        wood: 25,
        stone: 15,
        iron: 8,
      },
    };
    this.chests = [new Chest(houseChest)];

    const roomSize = 16 * TILE_SIZE; // 768 x 768 px cozy cottage interior
    this.currentDungeonRoom = {
      id: 'house_interior',
      name: this.currentHouseName,
      theme: 'Interior Acogedor · Chimenea Curativa, Cofre y Biblioteca',
      difficulty: 'Refugio Seguro',
      floor: 1,
      maxFloors: 1,
      width: roomSize,
      height: roomSize,
      bgColor: '#2b1d12',
      wallColor: '#78350f',
      floorTileColor: '#92400e',
      accentColor: '#fbbf24',
      hazards: [],
      enemySpawns: [],
      chestSpawn: houseChest,
      exitPortal: { x: 8 * TILE_SIZE, y: 13.8 * TILE_SIZE },
    };
    return this.currentDungeonRoom;
  }

  public enterCosmicVoid(difficulty: DifficultyMode = 'normal', openedChestIds: number[] = []): DungeonRoom {
    this.currentDungeonId = 'cosmic_void';
    this.currentFloor = 1;
    this.currentRegionalBlueprint = null;
    this.activeRaiderWalls = [];
    this.trees = [];
    this.rocks = [];
    this.oreVeins = [];
    this.loadedInfernalChunks.clear();
    this.loadedShyChunks.clear();
    this.npcs = [];

    const voidChest: ChestEntity = {
      id: 9501,
      x: 12.5 * TILE_SIZE,
      y: 6 * TILE_SIZE,
      dungeonId: 'cosmic_void',
      isOpen: openedChestIds.includes(9501),
      openAnimTimer: 0,
      lootTable: {
        gold: 2500,
        wood: 80,
        iron: 60,
        gems: 10,
        dreamEssence: 12,
      },
    };
    this.chests = [new Chest(voidChest)];

    const bossConfig: EnemyConfig = applyDifficultyToEnemy(
      {
        type: 'lich_king',
        name: 'Emperador del Vacío Cósmico',
        bossTitle: 'Soberano Celestial Nivel 100+',
        level: 100,
        hp: 6800,
        maxHp: 6800,
        damage: 105,
        speed: 122,
        color: '#c084fc',
        size: 36,
        xpValue: 4200,
        goldDrop: 3200,
        woodDrop: 0,
        behavior: 'boss',
        attackRange: 66,
        attackCooldown: 1.35,
        isBoss: true,
      },
      difficulty
    );

    this.currentDungeonRoom = {
      id: 'cosmic_void',
      name: 'Vacío Cósmico',
      theme: 'Dimensión Celestial · Nivel 100+',
      difficulty: 'Leyenda Cósmica',
      floor: 1,
      maxFloors: 1,
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      bgColor: '#050314',
      wallColor: '#3b0764',
      floorTileColor: '#1e1b4b',
      accentColor: '#e879f9',
      hazards: [],
      enemySpawns: [],
      bossSpawn: { config: bossConfig, x: 12.5 * TILE_SIZE, y: 10.5 * TILE_SIZE },
      chestSpawn: voidChest,
      exitPortal: { x: 12.5 * TILE_SIZE, y: 21.5 * TILE_SIZE },
    };
    return this.currentDungeonRoom;
  }

  public enterSurvivalBase() {
    this.currentDungeonId = 'survival_base';
    this.currentFloor = 1;
    this.currentDungeonRoom = null;
    this.currentRegionalBlueprint = null;
    this.activeRaiderWalls = [];
    this.trees = [];
    this.rocks = [];
    this.oreVeins = [];
    this.chests = [];
    this.npcs = [];
    this.waterPond = null;
    this.portals = [];
    this.loadedInfernalChunks.clear();
    this.loadedShyChunks.clear();
    this.baseExitGate = { x: 15 * TILE_SIZE, y: 28.2 * TILE_SIZE };

    // Perimeter resource ring inside the 30x30 clearing (leaves central plot [5..25] unobstructed)
    const perimeterTrees: Array<[number, number, 'pine' | 'oak']> = [
      [2.5, 2.5, 'pine'], [6.5, 2.0, 'oak'], [23.5, 2.2, 'oak'], [27.5, 3.0, 'pine'],
      [2.0, 10.5, 'pine'], [27.8, 11.2, 'oak'], [2.2, 20.5, 'oak'], [27.6, 21.0, 'pine'],
      [3.5, 27.2, 'pine'], [26.2, 27.2, 'oak'],
    ];
    perimeterTrees.forEach(([gx, gy, tType], i) => {
      const hp = tType === 'oak' ? 50 : 32;
      this.trees.push(new Tree({
        id: 81000 + i,
        x: gx * TILE_SIZE,
        y: gy * TILE_SIZE,
        hp,
        maxHp: hp,
        woodYield: tType === 'oak' ? 8 : 5,
        type: tType,
        respawnTimer: 0,
        maxRespawnTimer: 26,
        shakeTime: 0,
      }));
    });

    const perimeterOres: Array<[number, number, 'rock' | 'coal' | 'iron']> = [
      [3.2, 6.2, 'rock'], [26.8, 6.5, 'coal'],
      [2.6, 15.2, 'coal'], [27.4, 15.6, 'iron'],
      [3.0, 24.0, 'rock'], [27.0, 24.2, 'rock'],
    ];
    perimeterOres.forEach(([gx, gy, oType], i) => {
      const hp = oType === 'iron' ? 55 : oType === 'coal' ? 42 : 32;
      this.oreVeins.push(new OreVein({
        id: 82000 + i,
        x: gx * TILE_SIZE,
        y: gy * TILE_SIZE,
        radius: 17,
        type: oType,
        hp,
        maxHp: hp,
        color: oType === 'coal' ? '#334155' : oType === 'iron' ? '#cbd5e1' : '#64748b',
        sparkleTimer: 0,
      }));
    });

    // Keep plot bounds well-defined
    void BASE_WORLD_WIDTH;
  }

  public enterRegionalZone(blueprint: RegionalWorldBlueprint, _difficulty: DifficultyMode = 'normal') {
    this.currentDungeonId = 'regional_zone';
    this.currentFloor = 1;
    this.currentDungeonRoom = null;
    this.currentRegionalBlueprint = blueprint;
    this.activeRaiderWalls = blueprint.raiderWalls.map((w) => ({ ...w }));
    this.trees = [];
    this.rocks = [];
    this.oreVeins = [];
    this.chests = [];
    this.npcs = [];
    this.waterPond = null;
    this.portals = [];
    this.loadedInfernalChunks.clear();
    this.loadedShyChunks.clear();

    blueprint.trees.forEach((tr, idx) => {
      const hp = tr.kind === 'mystic' ? 75 : tr.kind === 'autumn' ? 55 : tr.kind === 'oak' ? 50 : 32;
      this.trees.push(new Tree({
        id: 710000 + idx,
        x: tr.x,
        y: tr.y,
        hp,
        maxHp: hp,
        woodYield: tr.kind === 'mystic' ? 14 : tr.kind === 'oak' ? 8 : 5,
        type: tr.kind,
        respawnTimer: 0,
        maxRespawnTimer: 35,
        shakeTime: 0,
      }));
    });

    blueprint.ores.forEach((ov, idx) => {
      const hp = ov.kind === 'diamond' ? 95 : ov.kind === 'gold' ? 75 : ov.kind === 'iron' ? 58 : ov.kind === 'coal' ? 42 : 34;
      const colorMap: Record<string, string> = {
        rock: '#64748b',
        coal: '#334155',
        iron: '#cbd5e1',
        gold: '#facc15',
        diamond: '#38bdf8',
      };
      this.oreVeins.push(new OreVein({
        id: 720000 + idx,
        x: ov.x,
        y: ov.y,
        radius: ov.kind === 'diamond' ? 20 : 17,
        type: ov.kind,
        hp,
        maxHp: hp,
        color: colorMap[ov.kind] || '#64748b',
        sparkleTimer: 0,
      }));
    });

    blueprint.chests.forEach((ch, idx) => {
      this.chests.push(new Chest({
        id: 730000 + idx,
        x: ch.x,
        y: ch.y,
        dungeonId: 'regional_zone',
        isOpen: false,
        openAnimTimer: 0,
        lootTable: {
          gold: ch.loot.gold || 0,
          wood: ch.loot.wood || 0,
          stone: ch.loot.stone || 0,
          coal: ch.loot.coal || 0,
          ironOre: ch.loot.ironOre || 0,
          iron: ch.loot.iron || 0,
          goldOre: ch.loot.goldOre || 0,
          diamonds: ch.loot.diamonds || 0,
          stars: ch.loot.stars || 0,
          magicEssence: ch.loot.magicEssence || 0,
        },
      }));
    });

    if (blueprint.isMerchantZone) {
      this.npcs = [
        {
          id: 'npc_regional_merchant',
          name: 'Mercader Errante Kael',
          title: 'Caravana de Suministros',
          kind: 'scholar',
          realm: 'regional_zone',
          x: Math.round(blueprint.widthTiles / 2) * TILE_SIZE,
          y: 17.5 * TILE_SIZE,
          color: '#b45309',
          accentColor: '#fbbf24',
          icon: '🛒',
          greeting: '¡Bienvenido a nuestra caravana! Traigo pociones, lingotes y reliquias para tu Base 30×30.',
          lore: [
            'Acércate al puesto dorado o pulsa [N] para negociar oro, herramientas y pociones.',
            'Lleva siempre carbón para tu horno antes de explorar los Acantilados de Hierro o saquear bases rivales.',
          ],
          advice: 'Guarda los recursos sobrantes en tu Cofre Almacén dentro de la Base.',
          blessingLabel: 'Recibir Suministro de Viajero (+120 Oro, Cura Total)',
          blessingReward: { gold: 120, healFull: true },
        },
      ];
    }
  }

  // Legacy stubs kept empty so nothing breaks if referenced
  public render() {}
}

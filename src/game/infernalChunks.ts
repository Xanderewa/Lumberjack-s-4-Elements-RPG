import { ChestEntity, DifficultyMode, EnemyConfig, HazardZone, OreVeinEntity } from './types';
import { applyDifficultyToEnemy } from './rules';

// 1 chunk = 16x16 tiles = 768x768 game px (~32m x 32m in 3D!)
export const INFERNAL_TILE_SIZE = 48;
export const INFERNAL_CHUNK_TILES = 16;
export const INFERNAL_CHUNK_SIZE = INFERNAL_TILE_SIZE * INFERNAL_CHUNK_TILES; // 768 px

export type InfernalBiome =
  | 'sanctuary'
  | 'ash_plains'
  | 'obsidian_wastes'
  | 'abandoned_village'
  | 'infernal_castle'
  | 'dragon_nest'
  | 'magma_river';

export type InfernalStructureKind =
  | 'ruined_house'
  | 'castle_keep'
  | 'obsidian_spire'
  | 'lava_geyser'
  | 'dead_tree'
  | 'brazier'
  | 'dragon_bones'
  | 'ember_altar';

export interface InfernalStructure {
  id: string;
  kind: InfernalStructureKind;
  x: number; // world px
  y: number; // world px
  rotation: number;
  scale: number;
  collisionRadius: number;
}

export interface InfernalChunkData {
  key: string; // `${cx},${cy}`
  cx: number;
  cy: number;
  biome: InfernalBiome;
  originX: number;
  originY: number;
  hasLandmark: boolean;
  landmarkName?: string;
  structures: InfernalStructure[];
  hazards: HazardZone[];
  oreVeins: OreVeinEntity[];
  chests: ChestEntity[];
  enemySpawns: Array<{ config: EnemyConfig; x: number; y: number }>;
  lavaGlowPoints: Array<{ x: number; y: number; intensity: number }>;
}

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToChunkCoords(x: number, y: number): { cx: number; cy: number } {
  return {
    cx: Math.floor(x / INFERNAL_CHUNK_SIZE),
    cy: Math.floor(y / INFERNAL_CHUNK_SIZE),
  };
}

// Deterministic seeded PRNG per chunk (like Minecraft world seeds!)
function hashCoords(cx: number, cy: number, salt = 0): number {
  let h = (Math.imul(cx, 374761393) + Math.imul(cy, 668265263) + Math.imul(salt, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function makeChunkRng(cx: number, cy: number, salt = 0) {
  let a = hashCoords(cx, cy, salt) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickInfernalBiome(cx: number, cy: number): InfernalBiome {
  if (cx === 0 && cy === 0) return 'sanctuary';
  const dist = Math.hypot(cx, cy);
  const r = hashCoords(cx, cy, 7) / 4294967296;

  // Guarantee landmarks near spawn so exploration rewards immediately!
  if (cx === 1 && cy === 0) return 'abandoned_village';
  if (cx === 0 && cy === -1) return 'magma_river';
  if (cx === -1 && cy === 0) return 'obsidian_wastes';
  if (cx === 1 && cy === -1) return 'infernal_castle';
  if (cx === 0 && cy === -2) return 'dragon_nest';

  if (dist >= 2 && r < 0.14) return 'dragon_nest';
  if (dist >= 1 && r < 0.30) return 'infernal_castle';
  if (r < 0.50) return 'abandoned_village';
  if (r < 0.66) return 'magma_river';
  if (r < 0.84) return 'obsidian_wastes';
  return 'ash_plains';
}

export const INFERNAL_BIOME_LABELS: Record<InfernalBiome, { name: string; icon: string; color: string }> = {
  sanctuary: { name: 'Bastión de Entrada', icon: '🌋', color: '#fb923c' },
  ash_plains: { name: 'Llanuras de Ceniza', icon: '🌫️', color: '#9ca3af' },
  obsidian_wastes: { name: 'Páramos de Obsidiana', icon: '🪨', color: '#a855f7' },
  abandoned_village: { name: 'Pueblo Abandonado', icon: '🏚️', color: '#f59e0b' },
  infernal_castle: { name: 'Castillo Infernal', icon: '🏰', color: '#ef4444' },
  dragon_nest: { name: 'Nido del Dragón Infernal', icon: '🐉', color: '#f97316' },
  magma_river: { name: 'Río de Magma Fundido', icon: '🔥', color: '#fb7185' },
};

function makeChestId(cx: number, cy: number, localIdx: number): number {
  return 50000 + (hashCoords(cx, cy, 42 + localIdx) % 400000);
}

function makeOreId(cx: number, cy: number, localIdx: number): number {
  return 100000 + (hashCoords(cx, cy, 99 + localIdx) % 800000);
}

export function generateInfernalChunk(
  cx: number,
  cy: number,
  openedChestIds: number[] = [],
  difficulty: DifficultyMode = 'normal'
): InfernalChunkData {
  const key = chunkKey(cx, cy);
  const originX = cx * INFERNAL_CHUNK_SIZE;
  const originY = cy * INFERNAL_CHUNK_SIZE;
  const centerX = originX + INFERNAL_CHUNK_SIZE / 2;
  const centerY = originY + INFERNAL_CHUNK_SIZE / 2;
  const rng = makeChunkRng(cx, cy, 13);
  const biome = pickInfernalBiome(cx, cy);

  const structures: InfernalStructure[] = [];
  const hazards: HazardZone[] = [];
  const oreVeins: OreVeinEntity[] = [];
  const chests: ChestEntity[] = [];
  const enemySpawns: Array<{ config: EnemyConfig; x: number; y: number }> = [];
  const lavaGlowPoints: Array<{ x: number; y: number; intensity: number }> = [];

  const pushOre = (idx: number, ox: number, oy: number, type: OreVeinEntity['type']) => {
    oreVeins.push({
      id: makeOreId(cx, cy, idx),
      x: ox,
      y: oy,
      radius: type === 'ruby' ? 18 : 16,
      type,
      hp: type === 'ruby' ? 110 : type === 'gold' ? 90 : 70,
      maxHp: type === 'ruby' ? 110 : type === 'gold' ? 90 : 70,
      color: type === 'ruby' ? '#fb7185' : type === 'gold' ? '#facc15' : '#57534e',
      sparkleTimer: 0,
    });
  };

  if (biome === 'sanctuary') {
    // Safe entry plaza with glowing braziers & clear paths in all 4 directions
    const offsets = [
      [-150, -150],
      [150, -150],
      [-150, 150],
      [150, 150],
    ];
    offsets.forEach(([ox, oy], idx) => {
      structures.push({
        id: `${key}_brazier_${idx}`,
        kind: 'brazier',
        x: centerX + ox,
        y: centerY + oy,
        rotation: 0,
        scale: 1.15,
        collisionRadius: 20,
      });
    });
    lavaGlowPoints.push({ x: centerX, y: centerY, intensity: 1.0 });
    structures.push({
      id: `${key}_spire_a`,
      kind: 'obsidian_spire',
      x: originX + 110,
      y: originY + 120,
      rotation: 0.4,
      scale: 1.2,
      collisionRadius: 24,
    });
    structures.push({
      id: `${key}_spire_b`,
      kind: 'obsidian_spire',
      x: originX + INFERNAL_CHUNK_SIZE - 110,
      y: originY + 120,
      rotation: 1.2,
      scale: 1.1,
      collisionRadius: 24,
    });
    return {
      key,
      cx,
      cy,
      biome,
      originX,
      originY,
      hasLandmark: true,
      landmarkName: 'Bastión de Entrada Infernal',
      structures,
      hazards,
      oreVeins,
      chests,
      enemySpawns,
      lavaGlowPoints,
    };
  }

  let hasLandmark = false;
  let landmarkName: string | undefined;

  if (biome === 'abandoned_village') {
    hasLandmark = true;
    landmarkName = `Aldea Abandonada (${cx},${cy})`;
    const houseSpots = [
      [originX + 185, originY + 195, 0.08],
      [originX + 575, originY + 210, -0.15],
      [originX + 195, originY + 565, 0.12],
      [originX + 565, originY + 560, -0.05],
    ];
    houseSpots.forEach(([hx, hy, rot], idx) => {
      structures.push({
        id: `${key}_house_${idx}`,
        kind: 'ruined_house',
        x: hx,
        y: hy,
        rotation: rot + (rng() - 0.5) * 0.25,
        scale: 0.92 + rng() * 0.22,
        collisionRadius: 48,
      });
    });
    structures.push({
      id: `${key}_altar`,
      kind: 'ember_altar',
      x: centerX,
      y: centerY,
      rotation: 0,
      scale: 1.0,
      collisionRadius: 22,
    });
    lavaGlowPoints.push({ x: centerX, y: centerY, intensity: 1.0 });

    const cId = makeChestId(cx, cy, 0);
    chests.push({
      id: cId,
      x: centerX + 95,
      y: centerY,
      dungeonId: 'infernal_lands',
      isOpen: openedChestIds.includes(cId),
      openAnimTimer: openedChestIds.includes(cId) ? 1 : 0,
      lootTable: { gold: 260, wood: 25, stone: 30, iron: 12, gems: 2 },
    });

    enemySpawns.push(
      {
        config: applyDifficultyToEnemy(
          {
            type: 'ash_executioner',
            name: 'Verdugo de Ceniza',
            hp: 155,
            maxHp: 155,
            damage: 22,
            speed: 82,
            color: '#44403c',
            size: 19,
            xpValue: 95,
            goldDrop: 65,
            woodDrop: 0,
            ironDrop: 4,
            essenceDrop: 2,
            elementTag: 'lava',
            behavior: 'chase',
            attackRange: 30,
            attackCooldown: 1.55,
          },
          difficulty
        ),
        x: centerX - 105,
        y: centerY + 30,
      },
      {
        config: applyDifficultyToEnemy(
          {
            type: 'magma_stalker',
            name: 'Acechador de Magma',
            hp: 105,
            maxHp: 105,
            damage: 18,
            speed: 126,
            color: '#ea580c',
            size: 16,
            xpValue: 75,
            goldDrop: 48,
            woodDrop: 0,
            gemDrop: 'ruby',
            elementTag: 'fire',
            behavior: 'dash',
            attackRange: 26,
            attackCooldown: 1.65,
          },
          difficulty
        ),
        x: centerX + 10,
        y: centerY - 125,
      }
    );
    pushOre(0, originX + 380, originY + 95, 'gold');
    pushOre(1, originX + 665, originY + 390, 'iron');
  } else if (biome === 'infernal_castle') {
    hasLandmark = true;
    landmarkName = `Castillo Infernal (${cx},${cy})`;
    structures.push({
      id: `${key}_castle`,
      kind: 'castle_keep',
      x: centerX,
      y: centerY - 40,
      rotation: 0,
      scale: 1.12,
      collisionRadius: 72,
    });
    structures.push(
      {
        id: `${key}_cbraz_l`,
        kind: 'brazier',
        x: centerX - 165,
        y: centerY + 135,
        rotation: 0,
        scale: 1.25,
        collisionRadius: 20,
      },
      {
        id: `${key}_cbraz_r`,
        kind: 'brazier',
        x: centerX + 165,
        y: centerY + 135,
        rotation: 0,
        scale: 1.25,
        collisionRadius: 20,
      }
    );
    // Flanking lava moats (leave wide central bridge!)
    hazards.push(
      { x: originX + 48, y: centerY + 80, width: 170, height: 110, type: 'lava', active: true },
      { x: originX + INFERNAL_CHUNK_SIZE - 218, y: centerY + 80, width: 170, height: 110, type: 'lava', active: true }
    );
    lavaGlowPoints.push(
      { x: originX + 135, y: centerY + 135, intensity: 1.2 },
      { x: originX + INFERNAL_CHUNK_SIZE - 135, y: centerY + 135, intensity: 1.2 }
    );

    const cId = makeChestId(cx, cy, 0);
    chests.push({
      id: cId,
      x: centerX,
      y: centerY + 150,
      dungeonId: 'infernal_lands',
      isOpen: openedChestIds.includes(cId),
      openAnimTimer: openedChestIds.includes(cId) ? 1 : 0,
      lootTable: { gold: 480, wood: 40, stone: 45, iron: 20, gems: 4, dreamEssence: 3 },
    });

    enemySpawns.push(
      {
        config: applyDifficultyToEnemy(
          {
            type: 'basalt_demon',
            name: 'Demonio de Basalto',
            hp: 260,
            maxHp: 260,
            damage: 28,
            speed: 88,
            color: '#991b1b',
            size: 24,
            xpValue: 165,
            goldDrop: 120,
            woodDrop: 0,
            gemDrop: 'ruby',
            essenceDrop: 4,
            isMiniBoss: true,
            elementTag: 'infernal',
            behavior: 'chase',
            attackRange: 34,
            attackCooldown: 1.5,
          },
          difficulty
        ),
        x: centerX,
        y: centerY + 85,
      },
      {
        config: applyDifficultyToEnemy(
          {
            type: 'ash_executioner',
            name: 'Guardia de Ceniza',
            hp: 160,
            maxHp: 160,
            damage: 22,
            speed: 82,
            color: '#57534e',
            size: 19,
            xpValue: 95,
            goldDrop: 70,
            woodDrop: 0,
            ironDrop: 5,
            elementTag: 'lava',
            behavior: 'chase',
            attackRange: 30,
            attackCooldown: 1.6,
          },
          difficulty
        ),
        x: centerX - 190,
        y: centerY - 120,
      },
      {
        config: applyDifficultyToEnemy(
          {
            type: 'witch',
            name: 'Piromante Infernal',
            hp: 125,
            maxHp: 125,
            damage: 24,
            speed: 92,
            color: '#7c2d12',
            size: 17,
            xpValue: 110,
            goldDrop: 85,
            woodDrop: 0,
            essenceDrop: 4,
            elementTag: 'fire',
            behavior: 'witch',
            attackRange: 250,
            attackCooldown: 2.0,
          },
          difficulty
        ),
        x: centerX + 190,
        y: centerY - 120,
      }
    );
    pushOre(0, originX + 95, originY + 110, 'ruby');
    pushOre(1, originX + INFERNAL_CHUNK_SIZE - 95, originY + 110, 'ruby');
  } else if (biome === 'dragon_nest') {
    hasLandmark = true;
    landmarkName = `Nido de Dragón Infernal (${cx},${cy})`;
    // Ring of bones, spires and magma pools
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      structures.push({
        id: `${key}_bones_${i}`,
        kind: i % 2 === 0 ? 'dragon_bones' : 'obsidian_spire',
        x: centerX + Math.cos(ang) * 235,
        y: centerY + Math.sin(ang) * 235,
        rotation: ang,
        scale: 1.15,
        collisionRadius: 24,
      });
    }
    hazards.push(
      { x: originX + 60, y: originY + 60, width: 120, height: 120, type: 'lava', active: true },
      { x: originX + INFERNAL_CHUNK_SIZE - 180, y: originY + 60, width: 120, height: 120, type: 'lava', active: true }
    );
    lavaGlowPoints.push({ x: centerX, y: centerY, intensity: 1.5 });

    const cId = makeChestId(cx, cy, 0);
    chests.push({
      id: cId,
      x: centerX,
      y: centerY - 160,
      dungeonId: 'infernal_lands',
      isOpen: openedChestIds.includes(cId),
      openAnimTimer: openedChestIds.includes(cId) ? 1 : 0,
      lootTable: { gold: 780, wood: 50, stone: 60, iron: 30, gems: 6, dreamEssence: 6 },
    });

    enemySpawns.push({
      config: applyDifficultyToEnemy(
        {
          type: 'infernal_dragon',
          name: 'Dragón Infernal',
          hp: 620,
          maxHp: 620,
          damage: 34,
          speed: 102,
          color: '#b91c1c',
          size: 36,
          xpValue: 520,
          goldDrop: 420,
          woodDrop: 0,
          gemDrop: 'ruby',
          essenceDrop: 8,
          dreamEssenceDrop: 5,
          isBoss: true,
          bossTitle: 'Señor Alado de las Brasas',
          elementTag: 'lava',
          behavior: 'boss',
          attackRange: 44,
          attackCooldown: 1.95,
        },
        difficulty
      ),
      x: centerX,
      y: centerY,
    });
    pushOre(0, centerX - 180, centerY + 180, 'ruby');
    pushOre(1, centerX + 180, centerY + 180, 'gold');
  } else if (biome === 'magma_river') {
    // Diagonal/horizontal lava channel with safe obsidian bridge in middle
    hazards.push(
      { x: originX + 16, y: centerY - 58, width: 280, height: 116, type: 'lava', active: true },
      { x: centerX + 104, y: centerY - 58, width: 265, height: 116, type: 'lava', active: true }
    );
    structures.push(
      { id: `${key}_braz_l`, kind: 'brazier', x: centerX - 102, y: centerY - 76, rotation: 0, scale: 0.95, collisionRadius: 18 },
      { id: `${key}_braz_r`, kind: 'brazier', x: centerX + 102, y: centerY + 76, rotation: 0, scale: 0.95, collisionRadius: 18 },
      { id: `${key}_geyser`, kind: 'lava_geyser', x: originX + 160, y: originY + 150, rotation: 0, scale: 1.1, collisionRadius: 22 }
    );
    lavaGlowPoints.push({ x: originX + 150, y: centerY, intensity: 1.2 }, { x: originX + 610, y: centerY, intensity: 1.2 });
    pushOre(0, originX + 590, originY + 140, 'ruby');
    pushOre(1, originX + 190, originY + 610, 'gold');
    enemySpawns.push({
      config: applyDifficultyToEnemy(
        {
          type: 'magma_stalker',
          name: 'Acechador de Magma',
          hp: 115,
          maxHp: 115,
          damage: 19,
          speed: 124,
          color: '#f97316',
          size: 16,
          xpValue: 80,
          goldDrop: 52,
          woodDrop: 0,
          gemDrop: 'ruby',
          elementTag: 'lava',
          behavior: 'dash',
          attackRange: 26,
          attackCooldown: 1.6,
        },
        difficulty
      ),
      x: centerX,
      y: centerY + 160,
    });
  } else if (biome === 'obsidian_wastes') {
    for (let i = 0; i < 4; i++) {
      structures.push({
        id: `${key}_spire_${i}`,
        kind: i === 3 ? 'dead_tree' : 'obsidian_spire',
        x: originX + 120 + rng() * (INFERNAL_CHUNK_SIZE - 240),
        y: originY + 120 + rng() * (INFERNAL_CHUNK_SIZE - 240),
        rotation: rng() * Math.PI * 2,
        scale: 0.9 + rng() * 0.65,
        collisionRadius: 24,
      });
    }
    pushOre(0, originX + 180, originY + 210, 'iron');
    pushOre(1, originX + 560, originY + 220, 'ruby');
    pushOre(2, originX + 380, originY + 560, 'gold');
    enemySpawns.push(
      {
        config: applyDifficultyToEnemy(
          {
            type: 'basalt_demon',
            name: 'Demonio de Basalto',
            hp: 175,
            maxHp: 175,
            damage: 24,
            speed: 86,
            color: '#7f1d1d',
            size: 20,
            xpValue: 115,
            goldDrop: 82,
            woodDrop: 0,
            essenceDrop: 3,
            elementTag: 'infernal',
            behavior: 'chase',
            attackRange: 30,
            attackCooldown: 1.65,
          },
          difficulty
        ),
        x: centerX - 100,
        y: centerY - 60,
      },
      {
        config: applyDifficultyToEnemy(
          {
            type: 'magma_slime',
            name: 'Slime Volcánico',
            hp: 90,
            maxHp: 90,
            damage: 16,
            speed: 84,
            color: '#ea580c',
            size: 15,
            xpValue: 55,
            goldDrop: 38,
            woodDrop: 0,
            elementTag: 'lava',
            behavior: 'chase',
            attackRange: 24,
            attackCooldown: 1.35,
          },
          difficulty
        ),
        x: centerX + 120,
        y: centerY + 100,
      }
    );
  } else {
    // ash_plains
    for (let i = 0; i < 3; i++) {
      structures.push({
        id: `${key}_dead_${i}`,
        kind: i === 0 ? 'lava_geyser' : 'dead_tree',
        x: originX + 130 + rng() * (INFERNAL_CHUNK_SIZE - 260),
        y: originY + 130 + rng() * (INFERNAL_CHUNK_SIZE - 260),
        rotation: rng() * Math.PI * 2,
        scale: 0.9 + rng() * 0.45,
        collisionRadius: 20,
      });
    }
    if (rng() < 0.55) {
      hazards.push({
        x: centerX - 70,
        y: centerY - 55,
        width: 140,
        height: 110,
        type: 'lava',
        active: true,
      });
      lavaGlowPoints.push({ x: centerX, y: centerY, intensity: 0.85 });
    }
    pushOre(0, originX + 200, originY + 540, 'rock');
    pushOre(1, originX + 580, originY + 190, 'iron');
    enemySpawns.push({
      config: applyDifficultyToEnemy(
        {
          type: 'ash_executioner',
          name: 'Verdugo de Ceniza',
          hp: 135,
          maxHp: 135,
          damage: 20,
          speed: 80,
          color: '#57534e',
          size: 18,
          xpValue: 82,
          goldDrop: 55,
          woodDrop: 0,
          ironDrop: 3,
          elementTag: 'lava',
          behavior: 'chase',
          attackRange: 28,
          attackCooldown: 1.65,
        },
        difficulty
      ),
      x: centerX + 145,
      y: centerY - 40,
    });
  }

  return {
    key,
    cx,
    cy,
    biome,
    originX,
    originY,
    hasLandmark,
    landmarkName,
    structures,
    hazards,
    oreVeins,
    chests,
    enemySpawns,
    lavaGlowPoints,
  };
}

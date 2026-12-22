import { RegionalZoneId } from './types';

export interface RegionalBreakableWall {
  id: string;
  kind: 'wall' | 'door' | 'window';
  tier: 1 | 2 | 3;
  gx: number;
  gy: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  noiseOnBreak: number;
}

export interface RegionalEnemySpawn {
  kind:
    | 'slime'
    | 'goblin'
    | 'wolf'
    | 'skeleton'
    | 'bandit'
    | 'golem'
    | 'witch'
    | 'knight'
    | 'obsidian_spider'
    | 'shadow_wraith'
    | 'iron_warden'
    | 'elemental_shaman'
    | 'ash_empress';
  x: number;
  y: number;
  hpMult: number;
  dmgMult: number;
  isGuard?: boolean;
}

export interface RegionalLandmark {
  id: string;
  kind: 'campfire' | 'ruin_pillar' | 'boulder' | 'pond' | 'fallen_log' | 'crystal_cluster' | 'signpost';
  x: number;
  y: number;
  radius: number;
  name: string;
  xpReward: number;
}

export interface RegionalTrailSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
}

export interface RegionalWorldBlueprint {
  zoneId: RegionalZoneId;
  zoneName: string;
  theme: 'forest' | 'cliffs' | 'mansion' | 'raid' | 'merchant' | 'twilight';
  isRaidZone: boolean;
  isMerchantZone: boolean;
  hasReturnGate: boolean;
  widthTiles: number;
  heightTiles: number;
  tileSize: number;
  spawnX: number;
  spawnY: number;
  returnGateX: number;
  returnGateY: number;
  skyColor: string;
  fogColor: string;
  ambientColor: string;
  groundTextureUrl: string;
  audioTrackUrl: string;
  trees: Array<{ x: number; y: number; kind: 'pine' | 'oak' | 'autumn' | 'mystic' }>;
  ores: Array<{ x: number; y: number; kind: 'rock' | 'coal' | 'iron' | 'gold' | 'diamond' }>;
  chests: Array<{
    x: number;
    y: number;
    tier?: 'common' | 'rare' | 'vault';
    loot: {
      gold?: number;
      wood?: number;
      stone?: number;
      coal?: number;
      ironOre?: number;
      iron?: number;
      goldOre?: number;
      diamonds?: number;
      stars?: number;
      magicEssence?: number;
    };
  }>;
  enemies: RegionalEnemySpawn[];
  raiderWalls: RegionalBreakableWall[];
  landmarks: RegionalLandmark[];
  trailSegments: RegionalTrailSegment[];
}

function seededRand(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h |= 0;
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCompoundWalls(
  tier: 1 | 2 | 3,
  tileSize: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): RegionalBreakableWall[] {
  const walls: RegionalBreakableWall[] = [];
  const hpByTier = tier === 1 ? 140 : tier === 2 ? 260 : 420;
  let idx = 1;
  for (let gx = x0; gx <= x1; gx++) {
    for (let gy = y0; gy <= y1; gy++) {
      const isEdge = gx === x0 || gx === x1 || gy === y0 || gy === y1;
      if (!isEdge) continue;
      let kind: 'wall' | 'door' | 'window' = 'wall';
      if (gy === y1 && (gx === Math.floor((x0 + x1) / 2) || gx === Math.ceil((x0 + x1) / 2))) {
        kind = 'door';
      } else if (gy === y0 && gx % 2 === 0) {
        kind = 'window';
      } else if ((gx === x0 || gx === x1) && gy % 3 === 0) {
        kind = 'window';
      }
      const hp = kind === 'door' ? Math.round(hpByTier * 0.75) : hpByTier;
      walls.push({
        id: `rw_${tier}_${idx++}`,
        kind,
        tier,
        gx,
        gy,
        x: gx * tileSize,
        y: gy * tileSize,
        hp,
        maxHp: hp,
        noiseOnBreak: kind === 'door' ? 22 : kind === 'window' ? 16 : 30,
      });
    }
  }
  return walls;
}

export function generateRegionalWorld(zoneId: RegionalZoneId, zoneName: string): RegionalWorldBlueprint {
  const rand = seededRand(`${zoneId}_${zoneName}`);
  const widthTiles = 42;
  const heightTiles = 42;
  const tileSize = 48;
  const centerTile = 21;
  const spawnX = centerTile * tileSize;
  const spawnY = 35.8 * tileSize;
  const returnGateX = centerTile * tileSize;
  const returnGateY = 39.2 * tileSize;

  const isMerchantZone = zoneId === 'merchant_camp';
  const isMansion = zoneId === 'old_mansion';
  const isTwilight = zoneId === 'twilight_dimension';
  const isCliffs = zoneId === 'coal_cliffs' || zoneId === 'iron_cliffs' || zoneId === 'quartz_canyon';
  const isRaid =
    zoneId === 'abandoned_base' ||
    zoneId === 'bandit_fortress' ||
    zoneId === 'iron_bastion' ||
    zoneId === 'old_mansion';

  const theme: RegionalWorldBlueprint['theme'] = isMerchantZone
    ? 'merchant'
    : isMansion
      ? 'mansion'
      : isTwilight
        ? 'twilight'
        : isCliffs
          ? 'cliffs'
          : isRaid
            ? 'raid'
            : 'forest';

  const skyColor =
    theme === 'mansion'
      ? '#161124'
      : theme === 'twilight'
        ? '#1d1038'
        : theme === 'cliffs'
          ? '#64748b'
          : theme === 'raid'
            ? '#7c5338'
            : theme === 'merchant'
              ? '#93c5fd'
              : '#7dd3fc';

  const fogColor =
    theme === 'mansion'
      ? '#1c152e'
      : theme === 'twilight'
        ? '#2c1752'
        : theme === 'cliffs'
          ? '#475569'
          : skyColor;

  const ambientColor =
    theme === 'mansion'
      ? '#c4b5fd'
      : theme === 'twilight'
        ? '#e879f9'
        : theme === 'cliffs'
          ? '#e2e8f0'
          : '#fef3c7';

  const groundTextureUrl =
    theme === 'cliffs'
      ? '/textures/packs/tex_cliff_slate.jpg'
      : theme === 'mansion'
        ? '/textures/packs/tex_mansion_cobble.jpg'
        : theme === 'twilight'
          ? '/textures/packs/tex_twilight_astral.jpg'
          : theme === 'raid'
            ? '/textures/packs/tex_raid_earth.jpg'
            : '/textures/packs/tex_forest_meadow.jpg';

  const audioTrackUrl =
    theme === 'cliffs'
      ? '/audio/packs/theme_cliffs_mine.wav'
      : theme === 'mansion'
        ? '/audio/packs/theme_mansion_gothic.wav'
        : theme === 'twilight'
          ? '/audio/packs/theme_twilight_dimension.wav'
          : theme === 'raid'
            ? '/audio/packs/theme_raid_combat.wav'
            : theme === 'merchant'
              ? '/audio/packs/theme_base_hearth.wav'
              : '/audio/packs/theme_forest_valley.wav';

  const trees: RegionalWorldBlueprint['trees'] = [];
  const ores: RegionalWorldBlueprint['ores'] = [];
  const chests: RegionalWorldBlueprint['chests'] = [];
  const enemies: RegionalEnemySpawn[] = [];
  const landmarks: RegionalLandmark[] = [];
  const trailSegments: RegionalTrailSegment[] = [];
  let raiderWalls: RegionalBreakableWall[] = [];

  // Trail spine connecting return gate -> rest campfire -> central clearing / compound
  trailSegments.push({
    x0: centerTile * tileSize,
    y0: 39.0 * tileSize,
    x1: centerTile * tileSize,
    y1: isRaid ? 21.5 * tileSize : isMerchantZone ? 16.5 * tileSize : 11.5 * tileSize,
    width: tileSize * 2.1,
  });
  trailSegments.push({
    x0: 10.5 * tileSize,
    y0: 30.8 * tileSize,
    x1: 31.5 * tileSize,
    y1: 30.8 * tileSize,
    width: tileSize * 1.6,
  });
  if (!isRaid) {
    trailSegments.push({
      x0: 11 * tileSize,
      y0: 14.5 * tileSize,
      x1: 31 * tileSize,
      y1: 14.5 * tileSize,
      width: tileSize * 1.5,
    });
  }

  // Deterministic Landmarks & POIs (Valheim / LDoE exploration rhythm)
  landmarks.push({
    id: `${zoneId}_lm_campfire`,
    kind: 'campfire',
    x: centerTile * tileSize,
    y: 30.8 * tileSize,
    radius: 115,
    name: isMerchantZone ? 'Hoguera de la Caravana' : 'Hoguera de Explorador',
    xpReward: 25,
  });
  landmarks.push({
    id: `${zoneId}_lm_signpost`,
    kind: 'signpost',
    x: (centerTile + 2.4) * tileSize,
    y: 34.4 * tileSize,
    radius: 72,
    name: isRaid ? 'Señal de Peligro del Recinto' : 'Hito del Sendero',
    xpReward: 15,
  });
  if (theme === 'twilight' || theme === 'cliffs') {
    landmarks.push(
      {
        id: `${zoneId}_lm_crystal_w`,
        kind: 'crystal_cluster',
        x: 9.5 * tileSize,
        y: 19 * tileSize,
        radius: 95,
        name: theme === 'twilight' ? 'Afloramiento Astral' : 'Geoda de los Acantilados',
        xpReward: 40,
      },
      {
        id: `${zoneId}_lm_crystal_e`,
        kind: 'crystal_cluster',
        x: 32.5 * tileSize,
        y: 22 * tileSize,
        radius: 95,
        name: theme === 'twilight' ? 'Prisma del Crepúsculo' : 'Veta Antigua',
        xpReward: 40,
      }
    );
  } else {
    landmarks.push(
      {
        id: `${zoneId}_lm_pond`,
        kind: 'pond',
        x: 9.5 * tileSize,
        y: 23.5 * tileSize,
        radius: 110,
        name: theme === 'mansion' ? 'Estanque Sombrío' : 'Laguna Clara',
        xpReward: 35,
      },
      {
        id: `${zoneId}_lm_log`,
        kind: 'fallen_log',
        x: 32 * tileSize,
        y: 24 * tileSize,
        radius: 80,
        name: 'Claro del Tronco Caído',
        xpReward: 25,
      }
    );
  }
  landmarks.push(
    {
      id: `${zoneId}_lm_ruin_nw`,
      kind: 'ruin_pillar',
      x: 11 * tileSize,
      y: 9.5 * tileSize,
      radius: 90,
      name: 'Pilar de las Ruinas',
      xpReward: 45,
    },
    {
      id: `${zoneId}_lm_boulder_ne`,
      kind: 'boulder',
      x: 31.5 * tileSize,
      y: 10.5 * tileSize,
      radius: 88,
      name: 'Peña del Vigía',
      xpReward: 35,
    }
  );

  const isClearSpot = (gx: number, gy: number) => {
    if (Math.hypot(gx - centerTile, gy - 36.8) < 4.8) return false;
    if (Math.abs(gx - centerTile) < 2.2 && gy >= 21 && gy <= 40) return false;
    if (isRaid && gx >= 14.5 && gx <= 27.5 && gy >= 10.5 && gy <= 22.5) return false;
    if (isMerchantZone && Math.hypot(gx - centerTile, gy - 17.5) < 5.5) return false;
    if (landmarks.some((lm) => Math.hypot(gx * tileSize - lm.x, gy * tileSize - lm.y) < lm.radius * 0.95 + 26)) {
      return false;
    }
    return true;
  };

  // Generate Trees across 42x42 territory
  const targetTrees = theme === 'forest' ? 48 : theme === 'twilight' ? 28 : theme === 'cliffs' ? 14 : 26;
  for (let i = 0; i < targetTrees * 3 && trees.length < targetTrees; i++) {
    const gx = 2.5 + Math.floor(rand() * (widthTiles - 5));
    const gy = 2.5 + Math.floor(rand() * (heightTiles - 5));
    if (!isClearSpot(gx, gy)) continue;
    const tx = gx * tileSize + (rand() - 0.5) * 14;
    const ty = gy * tileSize + (rand() - 0.5) * 14;
    if (trees.some((t) => Math.hypot(t.x - tx, t.y - ty) < 58)) continue;
    const kind: RegionalWorldBlueprint['trees'][number]['kind'] = isTwilight
      ? 'mystic'
      : zoneId === 'echo_valley' || zoneId === 'emerald_valley'
        ? rand() > 0.45
          ? 'oak'
          : 'autumn'
        : rand() > 0.65
          ? 'oak'
          : 'pine';
    trees.push({ x: tx, y: ty, kind });
  }

  // Generate Mineral Ores
  const targetOres = theme === 'cliffs' ? 36 : theme === 'twilight' ? 24 : 15;
  for (let i = 0; i < targetOres * 3 && ores.length < targetOres; i++) {
    const gx = 2.5 + Math.floor(rand() * (widthTiles - 5));
    const gy = 2.5 + Math.floor(rand() * (heightTiles - 5));
    if (!isClearSpot(gx, gy)) continue;
    const ox = gx * tileSize;
    const oy = gy * tileSize;
    if (trees.some((t) => Math.hypot(t.x - ox, t.y - oy) < 50)) continue;
    if (ores.some((o) => Math.hypot(o.x - ox, o.y - oy) < 56)) continue;

    let kind: RegionalWorldBlueprint['ores'][number]['kind'] = 'rock';
    if (zoneId === 'coal_cliffs') {
      kind = rand() > 0.28 ? 'coal' : rand() > 0.5 ? 'iron' : 'rock';
    } else if (zoneId === 'iron_cliffs') {
      kind = rand() > 0.35 ? 'iron' : rand() > 0.45 ? 'coal' : 'gold';
    } else if (zoneId === 'quartz_canyon') {
      kind = rand() > 0.62 ? 'diamond' : rand() > 0.35 ? 'gold' : 'iron';
    } else if (zoneId === 'twilight_dimension') {
      kind = rand() > 0.45 ? 'diamond' : 'gold';
    } else if (theme === 'forest') {
      kind = rand() > 0.5 ? 'coal' : 'rock';
    } else {
      kind = rand() > 0.6 ? 'iron' : 'rock';
    }
    ores.push({ x: ox, y: oy, kind });
  }

  // Guarantee primary resource presence for each specialized biome
  if (zoneId === 'coal_cliffs' && !ores.some((o) => o.kind === 'coal')) {
    ores.push({ x: 10 * tileSize, y: 15 * tileSize, kind: 'coal' });
  }
  if (isTwilight && !ores.some((o) => o.kind === 'diamond')) {
    ores.push({ x: centerTile * tileSize, y: 11 * tileSize, kind: 'diamond' });
  }
  if (isTwilight && !trees.some((t) => t.kind === 'mystic')) {
    trees.push({ x: 12 * tileSize, y: 17 * tileSize, kind: 'mystic' });
  }

  // Raid / Mansion Breakable Compounds & Vaults (centered inside 42x42)
  if (isRaid) {
    const tier: 1 | 2 | 3 =
      zoneId === 'iron_bastion' || zoneId === 'old_mansion'
        ? 3
        : zoneId === 'bandit_fortress'
          ? 2
          : 1;
    raiderWalls = buildCompoundWalls(tier, tileSize, 16, 12, 26, 21);

    chests.push(
      {
        x: 19 * tileSize,
        y: 15.5 * tileSize,
        tier: 'vault',
        loot: {
          gold: 180 + tier * 140,
          iron: 4 + tier * 4,
          coal: 6 + tier * 3,
          diamonds: tier >= 3 ? 3 : 1,
          stars: tier >= 3 ? 2 : 0,
        },
      },
      {
        x: 23 * tileSize,
        y: 15.5 * tileSize,
        tier: 'vault',
        loot: {
          gold: 210 + tier * 150,
          ironOre: 8 + tier * 4,
          goldOre: tier >= 2 ? 6 : 2,
          diamonds: tier >= 2 ? 2 : 0,
          magicEssence: isMansion ? 6 : 2,
        },
      },
      {
        x: 8.5 * tileSize,
        y: 28 * tileSize,
        tier: 'rare',
        loot: { gold: 105, wood: 28, stone: 22, coal: 6 },
      },
      {
        x: 33 * tileSize,
        y: 14 * tileSize,
        tier: 'rare',
        loot: { gold: 140, ironOre: 6, coal: 5, stars: tier >= 3 ? 1 : 0 },
      }
    );
  } else if (isMerchantZone) {
    chests.push(
      {
        x: 14.5 * tileSize,
        y: 17.5 * tileSize,
        tier: 'common',
        loot: { gold: 120, wood: 20, stone: 15, coal: 4 },
      },
      {
        x: 27.5 * tileSize,
        y: 17.5 * tileSize,
        tier: 'rare',
        loot: { gold: 180, iron: 4, magicEssence: 3 },
      },
      {
        x: centerTile * tileSize,
        y: 9 * tileSize,
        tier: 'common',
        loot: { gold: 90, wood: 25, ironOre: 4 },
      }
    );
  } else {
    chests.push(
      {
        x: 8 * tileSize,
        y: 13 * tileSize,
        tier: 'common',
        loot: { gold: 90, wood: 26, stone: 20, coal: 5 },
      },
      {
        x: 33 * tileSize,
        y: 16 * tileSize,
        tier: 'rare',
        loot: {
          gold: 155,
          ironOre: 6,
          goldOre: isCliffs || isTwilight ? 4 : 1,
          diamonds: isTwilight || zoneId === 'quartz_canyon' ? 2 : 0,
        },
      },
      {
        x: centerTile * tileSize,
        y: 6.5 * tileSize,
        tier: 'rare',
        loot: { gold: 195, iron: 5, stars: isTwilight ? 2 : 0 },
      },
      {
        x: 10 * tileSize,
        y: 33 * tileSize,
        tier: 'common',
        loot: { gold: 75, wood: 20, stone: 16, coal: 4 },
      }
    );
  }

  // Enemies (0 in Merchant Camp) spaced naturally across 42x42
  if (!isMerchantZone) {
    if (zoneId === 'pine_forest' || zoneId === 'echo_valley') {
      const kinds: RegionalEnemySpawn['kind'][] = ['slime', 'wolf', 'goblin'];
      for (let i = 0; i < 8; i++) {
        enemies.push({
          kind: kinds[i % kinds.length],
          x: (6 + ((i * 5) % 28)) * tileSize,
          y: (7 + Math.floor(i / 2) * 6) * tileSize,
          hpMult: 1.25,
          dmgMult: 1.15,
        });
      }
    } else if (zoneId === 'ancient_forest' || zoneId === 'emerald_valley') {
      const kinds: RegionalEnemySpawn['kind'][] = ['wolf', 'goblin', 'bandit'];
      for (let i = 0; i < 10; i++) {
        enemies.push({
          kind: kinds[i % kinds.length],
          x: (6 + ((i * 4.2) % 30)) * tileSize,
          y: (6.5 + Math.floor(i / 2) * 5) * tileSize,
          hpMult: 1.55,
          dmgMult: 1.35,
        });
      }
    } else if (isCliffs) {
      const kinds: RegionalEnemySpawn['kind'][] =
        zoneId === 'quartz_canyon'
          ? ['golem', 'obsidian_spider', 'elemental_shaman', 'bandit']
          : ['goblin', 'obsidian_spider', 'skeleton', 'golem'];
      for (let i = 0; i < 10; i++) {
        enemies.push({
          kind: kinds[i % kinds.length],
          x: (6 + ((i * 4.5) % 28)) * tileSize,
          y: (6 + Math.floor(i / 2) * 5) * tileSize,
          hpMult: zoneId === 'quartz_canyon' ? 1.85 : 1.45,
          dmgMult: zoneId === 'quartz_canyon' ? 1.55 : 1.3,
        });
      }
    } else if (zoneId === 'old_mansion') {
      const kinds: RegionalEnemySpawn['kind'][] = ['shadow_wraith', 'witch', 'obsidian_spider', 'iron_warden'];
      for (let i = 0; i < 10; i++) {
        const isGuard = i >= 5;
        enemies.push({
          kind: i === 9 ? 'ash_empress' : kinds[i % kinds.length],
          x: (isGuard ? 18 + (i % 3) * 3 : 8 + (i * 6.2)) * tileSize,
          y: (isGuard ? 15 + (i % 2) * 3 : 25.5) * tileSize,
          hpMult: i === 9 ? 2.8 : isGuard ? 2.0 : 1.6,
          dmgMult: i === 9 ? 1.9 : isGuard ? 1.6 : 1.35,
          isGuard,
        });
      }
    } else if (isRaid) {
      const guardKind: RegionalEnemySpawn['kind'] = zoneId === 'iron_bastion' ? 'iron_warden' : 'bandit';
      for (let i = 0; i < 8; i++) {
        enemies.push({
          kind: i === 7 && zoneId === 'iron_bastion' ? 'ash_empress' : i < 3 ? 'goblin' : i === 5 ? 'elemental_shaman' : guardKind,
          x: (17.5 + (i % 3) * 3.5) * tileSize,
          y: (i < 3 ? 25.5 : 14.5 + (i % 2) * 3.5) * tileSize,
          hpMult: zoneId === 'iron_bastion' ? 2.15 : zoneId === 'bandit_fortress' ? 1.75 : 1.35,
          dmgMult: zoneId === 'iron_bastion' ? 1.65 : 1.35,
          isGuard: i >= 3,
        });
      }
    } else if (isTwilight) {
      const kinds: RegionalEnemySpawn['kind'][] = ['shadow_wraith', 'elemental_shaman', 'iron_warden', 'obsidian_spider'];
      for (let i = 0; i < 10; i++) {
        enemies.push({
          kind: i === 9 ? 'ash_empress' : kinds[i % kinds.length],
          x: (6 + ((i * 4.5) % 30)) * tileSize,
          y: (6.5 + Math.floor(i / 2) * 5) * tileSize,
          hpMult: i === 9 ? 2.9 : 2.15,
          dmgMult: i === 9 ? 1.95 : 1.65,
        });
      }
    }
  }

  return {
    zoneId,
    zoneName,
    theme,
    isRaidZone: isRaid,
    isMerchantZone,
    hasReturnGate: true,
    widthTiles,
    heightTiles,
    tileSize,
    spawnX,
    spawnY,
    returnGateX,
    returnGateY,
    skyColor,
    fogColor,
    ambientColor,
    groundTextureUrl,
    audioTrackUrl,
    trees,
    ores,
    chests,
    enemies,
    raiderWalls,
    landmarks,
    trailSegments,
  };
}

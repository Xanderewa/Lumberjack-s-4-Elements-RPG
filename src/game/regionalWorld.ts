import type { RegionalZoneId } from './types';

export type RegionalEnemyKind =
  | 'slime'
  | 'goblin'
  | 'wolf'
  | 'skeleton'
  | 'bandit'
  | 'golem'
  | 'witch'
  | 'knight';

export interface RegionalEnemySpawn {
  kind: RegionalEnemyKind;
  x: number;
  y: number;
  hpMult: number;
  dmgMult: number;
  isGuard?: boolean;
}

export interface RegionalBreakableWall {
  id: string;
  kind: 'wall' | 'door';
  tier: 1 | 2 | 3;
  gx: number;
  gy: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  noiseOnBreak: number;
}

type RegionalTheme = 'forest' | 'cliffs' | 'valley' | 'mansion' | 'raider' | 'merchant' | 'twilight';
type TreeKind = 'pine' | 'oak' | 'ancient' | 'autumn' | 'mystic';
type OreKind = 'rock' | 'coal' | 'iron' | 'gold' | 'diamond' | 'ruby' | 'sapphire' | 'emerald' | 'dream_crystal';

interface RegionalResource {
  x: number;
  y: number;
  kind: TreeKind;
}

interface RegionalOre {
  x: number;
  y: number;
  kind: OreKind;
}

interface RegionalChest {
  x: number;
  y: number;
  tier: 'common' | 'rare' | 'vault';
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
}

export interface RegionalWorldBlueprint {
  zoneId: RegionalZoneId;
  zoneName: string;
  theme: RegionalTheme;
  widthTiles: number;
  heightTiles: number;
  tileSize: number;
  spawnX: number;
  spawnY: number;
  returnGateX: number;
  returnGateY: number;
  hasReturnGate: true;
  groundTextureUrl: string;
  audioTrackUrl: string;
  ambientColor: string;
  fogColor: string;
  skyColor: string;
  isRaidZone: boolean;
  isMerchantZone: boolean;
  trees: RegionalResource[];
  ores: RegionalOre[];
  chests: RegionalChest[];
  enemies: RegionalEnemySpawn[];
  raiderWalls: RegionalBreakableWall[];
}

const TILE_SIZE = 48;
const WIDTH_TILES = 30;
const HEIGHT_TILES = 30;
const CENTER = WIDTH_TILES / 2;

const RAID_ZONES = new Set<RegionalZoneId>(['abandoned_base', 'bandit_fortress', 'iron_bastion', 'old_mansion']);
const MINE_ZONES = new Set<RegionalZoneId>(['coal_cliffs', 'iron_cliffs', 'quartz_canyon']);
const FOREST_ZONES = new Set<RegionalZoneId>(['pine_forest', 'ancient_forest']);
const VALLEY_ZONES = new Set<RegionalZoneId>(['echo_valley', 'emerald_valley']);

function point(index: number, offset = 0): { x: number; y: number; gx: number; gy: number } {
  const gx = 3 + ((index * 7 + offset * 3) % 24);
  const gy = 3 + ((index * 11 + offset * 5) % 24);
  return { x: gx * TILE_SIZE, y: gy * TILE_SIZE, gx, gy };
}

function makeTrees(count: number, kind: TreeKind, offset: number): RegionalResource[] {
  return Array.from({ length: count }, (_, i) => ({ ...point(i, offset), kind }));
}

function makeOres(count: number, kinds: OreKind[], offset: number): RegionalOre[] {
  return Array.from({ length: count }, (_, i) => ({
    ...point(i, offset + 13),
    kind: kinds[i % kinds.length],
  }));
}

function makeChests(count: number, vault = false, offset = 0): RegionalChest[] {
  return Array.from({ length: count }, (_, i) => {
    const tier = vault && i === count - 1 ? 'vault' : i % 2 === 0 ? 'common' : 'rare';
    const loot: RegionalChest['loot'] = { gold: 35 + i * 20, wood: 8, stone: 6 };
    if (vault && tier === 'vault') Object.assign(loot, { iron: 8, goldOre: 6, diamonds: 2, stars: 1 });
    return { ...point(i, offset + 29), tier, loot };
  });
}

function makeEnemies(
  count: number,
  kinds: RegionalEnemyKind[],
  multiplier: number,
  isGuard = false
): RegionalEnemySpawn[] {
  return Array.from({ length: count }, (_, i) => ({
    ...point(i, 41),
    kind: kinds[i % kinds.length],
    hpMult: multiplier,
    dmgMult: multiplier,
    ...(isGuard ? { isGuard: true } : {}),
  }));
}

function makeRaidWalls(zoneId: RegionalZoneId): RegionalBreakableWall[] {
  const tier: RegionalBreakableWall['tier'] =
    zoneId === 'iron_bastion' || zoneId === 'old_mansion' ? 3 : zoneId === 'bandit_fortress' ? 2 : 1;
  const walls: RegionalBreakableWall[] = [];

  for (let gx = 9; gx <= 20; gx++) {
    for (const gy of [8, 20]) {
      if (gy === 20 && gx === CENTER) continue;
      walls.push({
        id: `${zoneId}-wall-${walls.length}`,
        kind: 'wall',
        tier,
        gx,
        gy,
        x: gx * TILE_SIZE,
        y: gy * TILE_SIZE,
        hp: 100 * tier,
        maxHp: 100 * tier,
        noiseOnBreak: tier * 8,
      });
    }
  }
  walls.push({
    id: `${zoneId}-door`,
    kind: 'door',
    tier,
    gx: CENTER,
    gy: 20,
    x: CENTER * TILE_SIZE,
    y: 20 * TILE_SIZE,
    hp: 120 * tier,
    maxHp: 120 * tier,
    noiseOnBreak: tier * 12,
  });
  return walls;
}

export function generateRegionalWorld(zoneId: RegionalZoneId, zoneName: string): RegionalWorldBlueprint {
  const isRaidZone = RAID_ZONES.has(zoneId);
  const isMerchantZone = zoneId === 'merchant_camp';
  const theme: RegionalTheme = isMerchantZone
    ? 'merchant'
    : zoneId === 'old_mansion'
      ? 'mansion'
      : zoneId === 'twilight_dimension' || zoneId === 'portal_imagination'
        ? 'twilight'
        : isRaidZone
          ? 'raider'
          : MINE_ZONES.has(zoneId)
            ? 'cliffs'
            : VALLEY_ZONES.has(zoneId)
              ? 'valley'
              : 'forest';

  let trees: RegionalResource[] = [];
  let ores: RegionalOre[] = [];
  let enemies: RegionalEnemySpawn[] = [];
  let chests: RegionalChest[];

  if (MINE_ZONES.has(zoneId)) {
    trees = makeTrees(5, 'pine', 2);
    const oreKinds: OreKind[] =
      zoneId === 'coal_cliffs'
        ? ['coal', 'iron', 'coal', 'rock']
        : zoneId === 'quartz_canyon'
          ? ['diamond', 'gold', 'iron', 'rock']
          : ['iron', 'gold', 'coal', 'rock'];
    ores = makeOres(zoneId === 'coal_cliffs' ? 24 : 16, oreKinds, 4);
    enemies = makeEnemies(4, ['golem', 'golem', 'wolf'], 1.15);
  } else if (zoneId === 'twilight_dimension' || zoneId === 'portal_imagination') {
    trees = makeTrees(16, 'mystic', 7);
    ores = makeOres(12, ['diamond', 'dream_crystal', 'sapphire'], 9);
    enemies = makeEnemies(6, ['witch', 'golem', 'skeleton'], 1.45);
  } else if (zoneId === 'old_mansion') {
    trees = makeTrees(4, 'autumn', 11);
    ores = makeOres(12, ['iron', 'diamond', 'gold'], 12);
    enemies = makeEnemies(8, ['skeleton', 'witch', 'knight'], 1.3, true);
  } else if (isRaidZone) {
    trees = makeTrees(6, 'oak', 14);
    ores = makeOres(12, ['iron', 'coal', 'gold'], 15);
    enemies = makeEnemies(8, ['bandit', 'goblin', 'knight'], zoneId === 'iron_bastion' ? 1.8 : 1.3, true);
  } else if (isMerchantZone) {
    trees = makeTrees(8, 'oak', 18);
    ores = makeOres(6, ['rock', 'iron'], 19);
    enemies = [];
  } else if (VALLEY_ZONES.has(zoneId)) {
    trees = makeTrees(22, zoneId === 'emerald_valley' ? 'oak' : 'ancient', 21);
    ores = makeOres(10, ['iron', 'gold', 'rock'], 22);
    enemies = makeEnemies(4, ['slime', 'wolf'], 1);
  } else if (FOREST_ZONES.has(zoneId)) {
    trees = makeTrees(24, zoneId === 'ancient_forest' ? 'mystic' : 'pine', 25);
    ores = makeOres(8, ['coal', 'iron', 'rock'], 26);
    enemies = makeEnemies(5, ['slime', 'wolf', 'goblin'], zoneId === 'ancient_forest' ? 1.35 : 1);
  } else {
    trees = makeTrees(12, 'pine', 30);
    ores = makeOres(8, ['rock', 'coal', 'iron'], 31);
    enemies = makeEnemies(5, ['slime', 'goblin'], 1);
  }

  chests = makeChests(isRaidZone ? 4 : 3, isRaidZone, 34);
  const texture =
    theme === 'cliffs'
      ? '/textures/packs/tex_cliff_slate.jpg'
      : theme === 'mansion'
        ? '/textures/packs/tex_mansion_stone.jpg'
        : theme === 'twilight'
          ? '/textures/packs/tex_twilight_ground.jpg'
          : '/textures/packs/tex_forest_meadow.jpg';

  return {
    zoneId,
    zoneName,
    theme,
    widthTiles: WIDTH_TILES,
    heightTiles: HEIGHT_TILES,
    tileSize: TILE_SIZE,
    spawnX: CENTER * TILE_SIZE,
    spawnY: 17 * TILE_SIZE,
    returnGateX: CENTER * TILE_SIZE,
    returnGateY: 27 * TILE_SIZE,
    hasReturnGate: true,
    groundTextureUrl: texture,
    audioTrackUrl: `/audio/regional_${theme}.wav`,
    ambientColor: theme === 'mansion' ? '#30243f' : theme === 'twilight' ? '#5b3b85' : '#d9e8d0',
    fogColor: theme === 'mansion' ? '#21192d' : theme === 'twilight' ? '#24183d' : '#9bb69a',
    skyColor: theme === 'mansion' ? '#17111f' : theme === 'twilight' ? '#140d29' : '#87a8c7',
    isRaidZone,
    isMerchantZone,
    trees,
    ores,
    chests,
    enemies,
    raiderWalls: isRaidZone ? makeRaidWalls(zoneId) : [],
  };
}

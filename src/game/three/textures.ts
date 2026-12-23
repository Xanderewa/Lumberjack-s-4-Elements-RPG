import * as THREE from 'three';
import pbrMeadowGrassUrl from '../../assets/textures/pbr_meadow_grass.jpg';
import pbrAncientCobbleUrl from '../../assets/textures/pbr_ancient_cobble.jpg';
import pbrTimberBarkUrl from '../../assets/textures/pbr_timber_bark.jpg';
import pbrVolcanicBasaltUrl from '../../assets/textures/pbr_volcanic_basalt.jpg';
import pbrInfernalObsidianUrl from '../../assets/textures/pbr_infernal_obsidian.jpg';
import pbrForestFoliageUrl from '../../assets/textures/pbr_forest_foliage.jpg';
import pbrBaseWoodOakUrl from '../../assets/textures/pbr_base_wood_oak.jpg';
import pbrMansionFloorUrl from '../../assets/textures/pbr_mansion_floor.jpg';
import pbrSnowGroundUrl from '../../assets/textures/pbr_snow_ground.jpg';
import pbrEarthTrailUrl from '../../assets/textures/pbr_earth_trail.jpg';
import pbrRoofShingleUrl from '../../assets/textures/pbr_roof_shingle.jpg';
import pbrPlasterTimberUrl from '../../assets/textures/pbr_plaster_timber.jpg';
import pbrWaterCausticsUrl from '../../assets/textures/pbr_water_caustics.jpg';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
  onHydrateCallbacks?: Array<() => void>;
}

export interface TextureLibrary {
  grass: PBRTextureSet;
  dirt: PBRTextureSet;
  dirtEW: PBRTextureSet;
  cobblestone: PBRTextureSet;
  bark: PBRTextureSet;
  woodPlank: PBRTextureSet;
  foliage: PBRTextureSet;
  mansionFloor: PBRTextureSet;
  stoneWall: PBRTextureSet;
  plasterTimber: PBRTextureSet;
  roofShingle: PBRTextureSet;
  caveFloor: PBRTextureSet;
  lavaFloor: PBRTextureSet;
  fireFloor: PBRTextureSet;
  iceFloor: PBRTextureSet;
  infernalFloor: PBRTextureSet;
  imaginationFloor: PBRTextureSet;
  water: THREE.CanvasTexture;
  lavaPool: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  portalSwirl: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

// Deterministic pseudo-random for crisp repeatable procedural textures
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finishTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(16, maxAnisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else {
    tex.colorSpace = THREE.NoColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

interface HydrateOptions {
  tint?: [number, number, number];
  brightness?: number;
  roughMin?: number;
  roughMax?: number;
  invertRoughness?: boolean;
  preserveEmissiveOverlay?: boolean;
  plankSeamCount?: number;
}

/**
 * Hydrates a synchronous procedural PBRTextureSet with a bundled AI-generated PBR texture
 * once decoded in the browser, computing 1:1 luminance-based bump and roughness maps so
 * lighting highlights & micro-relief match the AI diffuse artwork cleanly with zero 404s.
 */
function hydrateSetFromAiImage(
  set: PBRTextureSet,
  url: string,
  opts: HydrateOptions = {}
) {
  if (typeof window === 'undefined' || !url) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const mapCanvas = set.map.image as HTMLCanvasElement;
    const bumpCanvas = set.bumpMap.image as HTMLCanvasElement;
    const roughCanvas = set.roughnessMap?.image as HTMLCanvasElement | undefined;
    const emisCanvas = set.emissiveMap?.image as HTMLCanvasElement | undefined;
    if (!mapCanvas || !bumpCanvas) return;

    const w = mapCanvas.width;
    const h = mapCanvas.height;
    const mCtx = mapCanvas.getContext('2d');
    const bCtx = bumpCanvas.getContext('2d');
    const rCtx = roughCanvas?.getContext('2d');
    if (!mCtx || !bCtx) return;

    mCtx.clearRect(0, 0, w, h);
    mCtx.drawImage(img, 0, 0, w, h);

    // Optional carpentry plank / shingle seams over AI wood grain
    if (opts.plankSeamCount && opts.plankSeamCount > 0) {
      const ph = h / opts.plankSeamCount;
      mCtx.fillStyle = 'rgba(20, 10, 4, 0.72)';
      for (let p = 0; p < opts.plankSeamCount; p++) {
        mCtx.fillRect(0, Math.round(p * ph), w, 2.5);
        mCtx.fillStyle = 'rgba(255, 225, 190, 0.12)';
        mCtx.fillRect(0, Math.round(p * ph) + 2.5, w, 1.5);
        mCtx.fillStyle = 'rgba(20, 10, 4, 0.72)';
      }
    }

    const imgData = mCtx.getImageData(0, 0, w, h);
    const px = imgData.data;
    const bumpData = bCtx.createImageData(w, h);
    const bPx = bumpData.data;
    const roughData = rCtx ? rCtx.createImageData(w, h) : null;
    const rPx = roughData?.data;

    const tint = opts.tint || [1, 1, 1];
    const bright = opts.brightness ?? 1.0;
    const roughMin = opts.roughMin ?? 115;
    const roughMax = opts.roughMax ?? 235;

    for (let i = 0; i < px.length; i += 4) {
      const r = Math.min(255, Math.round(px[i] * tint[0] * bright));
      const g = Math.min(255, Math.round(px[i + 1] * tint[1] * bright));
      const b = Math.min(255, Math.round(px[i + 2] * tint[2] * bright));
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;

      const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      // Contrast-boosted height value for crisp normal/bump relief
      const bumpVal = Math.max(0, Math.min(255, Math.round(128 + (lum - 128) * 1.45)));
      bPx[i] = bumpVal;
      bPx[i + 1] = bumpVal;
      bPx[i + 2] = bumpVal;
      bPx[i + 3] = 255;

      if (rPx) {
        const norm = lum / 255;
        const rFactor = opts.invertRoughness ? norm : 1 - norm;
        const rVal = Math.round(roughMin + rFactor * (roughMax - roughMin));
        rPx[i] = rVal;
        rPx[i + 1] = rVal;
        rPx[i + 2] = rVal;
        rPx[i + 3] = 255;
      }
    }

    mCtx.putImageData(imgData, 0, 0);
    bCtx.putImageData(bumpData, 0, 0);
    if (rCtx && roughData) rCtx.putImageData(roughData, 0, 0);

    // Composite glowing magma/astral fissures back on top of diffuse & deepen fissure bump
    if (opts.preserveEmissiveOverlay && emisCanvas) {
      mCtx.save();
      mCtx.globalCompositeOperation = 'screen';
      mCtx.globalAlpha = 0.88;
      mCtx.drawImage(emisCanvas, 0, 0, w, h);
      mCtx.restore();
    }

    set.map.needsUpdate = true;
    set.bumpMap.needsUpdate = true;
    if (set.roughnessMap) set.roughnessMap.needsUpdate = true;
    if (set.onHydrateCallbacks) {
      for (const cb of set.onHydrateCallbacks) cb();
    }
  };
  img.src = url;
}

function createGrassSet(maxAniso: number): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(101);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const [cRough, rCtx] = makeCanvas(size);

  ctx.fillStyle = '#235a2a';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 45; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 16 + rand() * 34;
    const tone = rand() > 0.45 ? 'rgba(42, 108, 44, 0.28)' : 'rgba(22, 66, 26, 0.28)';
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, rad);
        g.addColorStop(0, tone);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      }
    }
  }

  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 8;
    const tilt = (rand() - 0.5) * 4;
    const shade = Math.floor(rand() * 4);
    const colors = ['#2e6f31', '#3f8a39', '#1c4d22', '#52993e'];
    ctx.strokeStyle = colors[shade];
    ctx.lineWidth = 1.2 + rand() * 1.1;

    bCtx.strokeStyle = shade === 3 ? '#cfcfcf' : shade === 2 ? '#585858' : '#a8a8a8';
    bCtx.lineWidth = 1.5;

    for (const ox of [0, x < 12 ? size : x > size - 12 ? -size : 9999]) {
      if (ox === 9999) continue;
      for (const oy of [0, y < 12 ? size : y > size - 12 ? -size : 9999]) {
        if (oy === 9999) continue;
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.lineTo(x + ox + tilt, y + oy - len);
        ctx.stroke();

        bCtx.beginPath();
        bCtx.moveTo(x + ox, y + oy);
        bCtx.lineTo(x + ox + tilt, y + oy - len);
        bCtx.stroke();
      }
    }
  }

  const petalColors = ['#fde047', '#fef9c3', '#f472b6', '#93c5fd'];
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = petalColors[Math.floor(rand() * petalColors.length)];
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
    rCtx.fillStyle = '#909090';
    rCtx.fillRect(x - 1, y - 1, 2, 2);
  }

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, 32, 32),
    bumpMap: finishTexture(cBump, false, maxAniso, 32, 32),
    roughnessMap: finishTexture(cRough, false, maxAniso, 32, 32),
  };
  hydrateSetFromAiImage(set, pbrMeadowGrassUrl, {
    tint: [0.95, 1.03, 0.92],
    brightness: 1.0,
    roughMin: 155,
    roughMax: 242,
  });
  return set;
}

function createDirtSet(maxAniso: number, repeatX = 2, repeatY = 10): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(202);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const [cRough, rCtx] = makeCanvas(size);

  ctx.fillStyle = '#8b6239';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 34;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 72, 38, 0.22)' : 'rgba(164, 122, 74, 0.20)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.6 + rand() * 5.2;
    const colors = ['#6b4827', '#9c7144', '#b39068', '#5c4b3c'];
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.78, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    const g = Math.floor(110 + rand() * 120);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.beginPath();
    bCtx.ellipse(x, y, r, r * 0.78, 0, 0, Math.PI * 2);
    bCtx.fill();
  }

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, repeatX, repeatY),
    bumpMap: finishTexture(cBump, false, maxAniso, repeatX, repeatY),
    roughnessMap: finishTexture(cRough, false, maxAniso, repeatX, repeatY),
    onHydrateCallbacks: [],
  };
  hydrateSetFromAiImage(set, pbrEarthTrailUrl, {
    tint: [1.04, 0.96, 0.9],
    brightness: 1.05,
    roughMin: 165,
    roughMax: 245,
  });
  return set;
}

function createCobblestoneSet(maxAniso: number): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(303);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const [cRough, rCtx] = makeCanvas(size);

  ctx.fillStyle = '#363d33';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e8e8e8';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 24;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(54, 86, 46, 0.25)' : 'rgba(34, 38, 32, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawStone = (ox: number, oy: number, rx: number, ry: number, rot: number, base: number, warm: number) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${base + warm},${base + Math.floor(warm * 0.4)},${base - 4})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,240,0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-rx * 0.08, -ry * 0.08, rx * 0.85, ry * 0.8, 0, Math.PI, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();

    const bv = 160 + Math.floor((base - 100) * 1.2);
    bCtx.save();
    bCtx.translate(ox, oy);
    bCtx.rotate(rot);
    bCtx.fillStyle = `rgb(${Math.min(245, bv)},${Math.min(245, bv)},${Math.min(245, bv)})`;
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();

    rCtx.save();
    rCtx.translate(ox, oy);
    rCtx.rotate(rot);
    rCtx.fillStyle = '#b4b4b4';
    rCtx.beginPath();
    rCtx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  };

  for (let i = 0; i < 68; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 14 + rand() * 14;
    const ry = 10 + rand() * 11;
    const rot = (rand() - 0.5) * 0.8;
    const base = 102 + Math.floor(rand() * 48);
    const warm = Math.floor((rand() - 0.5) * 20);
    for (const wx of [-size, 0, size]) {
      for (const wy of [-size, 0, size]) {
        if (x + wx < -rx || x + wx > size + rx || y + wy < -ry || y + wy > size + ry) continue;
        drawStone(x + wx, y + wy, rx, ry, rot, base, warm);
      }
    }
  }

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, 3, 3),
    bumpMap: finishTexture(cBump, false, maxAniso, 3, 3),
    roughnessMap: finishTexture(cRough, false, maxAniso, 3, 3),
  };
  hydrateSetFromAiImage(set, pbrAncientCobbleUrl, {
    tint: [1.0, 0.99, 0.96],
    brightness: 0.98,
    roughMin: 120,
    roughMax: 230,
  });
  return set;
}

function createBarkSet(maxAniso: number): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(404);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const w = 3 + rand() * 9;
    const shade = rand();
    ctx.fillStyle = shade > 0.6 ? '#714729' : shade > 0.3 ? '#4a2e19' : '#3a2211';
    ctx.fillRect(x, 0, w, size);

    const bVal = shade > 0.6 ? '#c8c8c8' : shade > 0.3 ? '#686868' : '#303030';
    bCtx.fillStyle = bVal;
    bCtx.fillRect(x, 0, w, size);
  }

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 10 + rand() * 32;
    ctx.fillStyle = 'rgba(25, 14, 6, 0.45)';
    ctx.fillRect(x, y, 2, h);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(x, y, 2, h);
  }

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, 1, 2),
    bumpMap: finishTexture(cBump, false, maxAniso, 1, 2),
  };
  hydrateSetFromAiImage(set, pbrTimberBarkUrl, {
    tint: [0.85, 0.72, 0.58],
    brightness: 0.9,
  });
  return set;
}

function createWoodPlankSet(maxAniso: number): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(505);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  ctx.fillStyle = '#7c4e26';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#b0b0b0';
  bCtx.fillRect(0, 0, size, size);

  const planks = 6;
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const tone = 112 + Math.floor(rand() * 38);
    ctx.fillStyle = `rgb(${tone + 18}, ${Math.floor(tone * 0.72)}, ${Math.floor(tone * 0.38)})`;
    ctx.fillRect(0, y + 1, size, ph - 2);

    for (let g = 0; g < 14; g++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(60, 32, 12, 0.22)' : 'rgba(210, 165, 110, 0.14)';
      ctx.fillRect(0, y + 2 + rand() * (ph - 4), size, 1.5);
    }

    ctx.fillStyle = '#2d1a0b';
    ctx.fillRect(0, y, size, 2.5);
    bCtx.fillStyle = '#141414';
    bCtx.fillRect(0, y, size, 3);

    ctx.fillStyle = '#332920';
    ctx.beginPath();
    ctx.arc(16, y + ph * 0.5, 2.5, 0, Math.PI * 2);
    ctx.arc(size - 16, y + ph * 0.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, 1, 1),
    bumpMap: finishTexture(cBump, false, maxAniso, 1, 1),
  };
  hydrateSetFromAiImage(set, pbrBaseWoodOakUrl, {
    tint: [1.04, 0.96, 0.88],
    brightness: 1.05,
    plankSeamCount: 6,
  });
  return set;
}

function createFoliageSet(maxAniso: number): PBRTextureSet {
  const size = 256;
  const rand = mulberry32(512);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  ctx.fillStyle = '#2d6a3e';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 14;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(64, 145, 78, 0.65)' : 'rgba(22, 68, 36, 0.65)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    const bv = rand() > 0.45 ? 185 : 70;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }
  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, 2, 2),
    bumpMap: finishTexture(cBump, false, maxAniso, 2, 2),
  };
  hydrateSetFromAiImage(set, pbrForestFoliageUrl, {
    tint: [1.05, 1.1, 1.02],
    brightness: 1.12,
  });
  return set;
}

function createMansionFloorSet(maxAniso: number): PBRTextureSet {
  const set = createOrganicDungeonFloorSet(
    615,
    [68, 50, 38],
    [[88, 64, 48], [48, 34, 26], [104, 78, 58]],
    'rgba(22, 14, 10, 0.55)',
    null,
    false,
    maxAniso,
    5,
    pbrMansionFloorUrl,
    { tint: [1.02, 0.96, 0.9], brightness: 1.0, roughMin: 95, roughMax: 185 }
  );
  return set;
}

function createOrganicDungeonFloorSet(
  seed: number,
  baseRgb: [number, number, number],
  strataColors: [number, number, number][],
  veinColor: string | null,
  veinCoreColor: string | null,
  isIcy: boolean,
  maxAniso: number,
  repeat = 4,
  aiTextureUrl?: string,
  aiOpts?: HydrateOptions
): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(seed);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const [cRough, rCtx] = makeCanvas(size);
  const [cEmis, eCtx] = makeCanvas(size);

  ctx.fillStyle = `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = isIcy ? '#5a5a5a' : '#d2d2d2';
  rCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 62; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 52;
    const col = strataColors[Math.floor(rand() * strataColors.length)];
    const alpha = 0.16 + rand() * 0.24;
    const bv = rand() > 0.45 ? 165 : 70;
    const rv = isIcy ? (rand() > 0.5 ? 40 : 120) : (rand() > 0.5 ? 210 : 155);
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx < -r || cx > size + r || cy < -r || cy > size + r) continue;
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
        g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${alpha})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        const bg = bCtx.createRadialGradient(cx, cy, 2, cx, cy, r * 0.9);
        bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.34)`);
        bg.addColorStop(1, 'rgba(128,128,128,0)');
        bCtx.fillStyle = bg;
        bCtx.fillRect(cx - r, cy - r, r * 2, r * 2);

        const rg = rCtx.createRadialGradient(cx, cy, 2, cx, cy, r * 0.85);
        rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.38)`);
        rg.addColorStop(1, 'rgba(128,128,128,0)');
        rCtx.fillStyle = rg;
        rCtx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
  }

  for (let i = 0; i < 26; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const sides = 5 + Math.floor(rand() * 3);
    const rad = 16 + rand() * 24;
    const col = strataColors[Math.floor(rand() * strataColors.length)];
    const pts: Array<[number, number]> = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const rr = rad * (0.68 + rand() * 0.45);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -rad * 1.4 || px > size + rad * 1.4 || py < -rad * 1.4 || py > size + rad * 1.4) continue;
        ctx.beginPath();
        bCtx.beginPath();
        pts.forEach(([dx, dy], idx) => {
          if (idx === 0) {
            ctx.moveTo(px + dx, py + dy);
            bCtx.moveTo(px + dx, py + dy);
          } else {
            ctx.lineTo(px + dx, py + dy);
            bCtx.lineTo(px + dx, py + dy);
          }
        });
        ctx.closePath();
        bCtx.closePath();
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},0.36)`;
        ctx.fill();
        ctx.strokeStyle = isIcy ? 'rgba(224,242,254,0.34)' : 'rgba(0,0,0,0.36)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        bCtx.fillStyle = 'rgba(205,205,205,0.28)';
        bCtx.fill();
        bCtx.strokeStyle = 'rgba(40,40,40,0.5)';
        bCtx.lineWidth = 1.6;
        bCtx.stroke();
      }
    }
  }

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 2.2;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright
      ? isIcy ? 'rgba(240,249,255,0.38)' : 'rgba(255,245,230,0.1)'
      : 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = bright ? 195 : 55;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  if (veinColor) {
    const veinCount = isIcy ? 11 : 9;
    for (let v = 0; v < veinCount; v++) {
      let x = rand() * size;
      let y = rand() * size;
      let angle = rand() * Math.PI * 2;
      const steps = 8 + Math.floor(rand() * 8);
      const pts: Array<[number, number]> = [[x, y]];
      for (let s = 0; s < steps; s++) {
        angle += (rand() - 0.5) * 0.95;
        x += Math.cos(angle) * (10 + rand() * 12);
        y += Math.sin(angle) * (10 + rand() * 12);
        pts.push([x, y]);
      }

      const strokePath = (
        targetCtx: CanvasRenderingContext2D,
        color: string,
        width: number,
        ox: number,
        oy: number
      ) => {
        targetCtx.strokeStyle = color;
        targetCtx.lineWidth = width;
        targetCtx.lineCap = 'round';
        targetCtx.lineJoin = 'round';
        targetCtx.beginPath();
        pts.forEach(([px, py], idx) => {
          if (idx === 0) targetCtx.moveTo(px + ox, py + oy);
          else targetCtx.lineTo(px + ox, py + oy);
        });
        targetCtx.stroke();
      };

      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          strokePath(ctx, veinColor, isIcy ? 3.2 : 4.2, ox, oy);
          if (veinCoreColor) strokePath(ctx, veinCoreColor, isIcy ? 1.4 : 1.8, ox, oy);
          strokePath(bCtx, '#151515', 3.5, ox, oy);
          if (veinCoreColor) {
            strokePath(eCtx, veinColor, 4.0, ox, oy);
            strokePath(eCtx, veinCoreColor, 1.5, ox, oy);
          }
          if (isIcy) {
            strokePath(rCtx, '#242424', 2.8, ox, oy);
          }
        }
      }
    }
  }

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, repeat, repeat),
    bumpMap: finishTexture(cBump, false, maxAniso, repeat, repeat),
    roughnessMap: finishTexture(cRough, false, maxAniso, repeat, repeat),
    emissiveMap: veinCoreColor ? finishTexture(cEmis, true, maxAniso, repeat, repeat) : undefined,
  };
  if (aiTextureUrl) {
    hydrateSetFromAiImage(set, aiTextureUrl, aiOpts);
  }
  return set;
}

function createStoneWallSet(maxAniso: number): PBRTextureSet {
  return createOrganicDungeonFloorSet(
    606,
    [74, 80, 90],
    [[96, 104, 118], [58, 63, 74], [116, 122, 134]],
    'rgba(24,26,32,0.55)',
    null,
    false,
    maxAniso,
    3,
    pbrAncientCobbleUrl,
    { tint: [0.88, 0.9, 0.94], brightness: 0.92, roughMin: 130, roughMax: 230 }
  );
}

function createPlasterTimberSet(maxAniso: number): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(612);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  ctx.fillStyle = '#efe4cf';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#929292';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 360; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 6;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(210, 192, 165, 0.28)' : 'rgba(255, 250, 240, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    const bv = 130 + Math.floor(rand() * 32);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 3, 3);
  }

  const drawBeam = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#3b2110';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    bCtx.fillStyle = '#d4d4d4';
    bCtx.fillRect(x, y, w, h);
  };
  drawBeam(0, 0, size, 18);
  drawBeam(0, size - 22, size, 22);
  drawBeam(0, 0, 18, size);
  drawBeam(size - 18, 0, 18, size);
  drawBeam(size / 2 - 8, 0, 16, size);
  drawBeam(0, size / 2 - 8, size, 16);

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, 1, 1),
    bumpMap: finishTexture(cBump, false, maxAniso, 1, 1),
  };
  hydrateSetFromAiImage(set, pbrPlasterTimberUrl, {
    tint: [1.02, 0.99, 0.95],
    brightness: 1.04,
    roughMin: 145,
    roughMax: 235,
  });
  return set;
}

function createRoofShingleSet(maxAniso: number): PBRTextureSet {
  const size = 512;
  const rand = mulberry32(619);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const [cRough, rCtx] = makeCanvas(size);

  ctx.fillStyle = '#3b2217';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const rH = size / rows;
  const cW = size / cols;
  for (let r = 0; r < rows; r++) {
    const offX = r % 2 === 0 ? 0 : cW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * cW + offX + 1.5;
      const y = r * rH + 1.5;
      const w = cW - 3;
      const h = rH - 2.5;
      const tone = Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${128 + tone},${64 + Math.floor(tone * 0.6)},${46 + Math.floor(tone * 0.4)})`;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, w, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x, y + h - 3, w, 3);

      const bv = 160 + Math.floor(rand() * 55);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, w, h);
    }
  }

  const set: PBRTextureSet = {
    map: finishTexture(cCol, true, maxAniso, 2, 2),
    bumpMap: finishTexture(cBump, false, maxAniso, 2, 2),
    roughnessMap: finishTexture(cRough, false, maxAniso, 2, 2),
  };
  hydrateSetFromAiImage(set, pbrRoofShingleUrl, {
    tint: [1.02, 0.98, 0.94],
    brightness: 1.08,
    roughMin: 130,
    roughMax: 220,
  });
  return set;
}

function createWaterTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const rand = mulberry32(707);
  const [c, ctx] = makeCanvas(size);

  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 34;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 2.5;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, r, r * 0.65, 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 8, 2);
  }

  const tex = finishTexture(c, true, maxAniso, 2, 2);
  if (typeof window !== 'undefined' && pbrWaterCausticsUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      tex.needsUpdate = true;
    };
    img.src = pbrWaterCausticsUrl;
  }
  return tex;
}

function createLavaPoolTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const rand = mulberry32(808);
  const [c, ctx] = makeCanvas(size);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 55; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 36;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.45, '#f97316');
    g.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.strokeStyle = 'rgba(40, 14, 10, 0.65)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    const x = rand() * size;
    const y = rand() * size;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 65, y + (rand() - 0.5) * 65);
    ctx.stroke();
  }

  return finishTexture(c, true, maxAniso, 2, 2);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalSwirlTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size);
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 6;
  for (let arm = 0; arm < 4; arm++) {
    ctx.beginPath();
    const baseA = (arm * Math.PI) / 2;
    for (let t = 0; t < 38; t++) {
      const frac = t / 38;
      const r = frac * size * 0.45;
      const a = baseA + frac * Math.PI * 2.1;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTextureLibrary(renderer: THREE.WebGLRenderer): TextureLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const lib: TextureLibrary = {
    grass: createGrassSet(maxAniso),
    dirt: createDirtSet(maxAniso, 2, 20),
    dirtEW: createDirtSet(maxAniso, 20, 2),
    cobblestone: createCobblestoneSet(maxAniso),
    bark: createBarkSet(maxAniso),
    woodPlank: createWoodPlankSet(maxAniso),
    foliage: createFoliageSet(maxAniso),
    mansionFloor: createMansionFloorSet(maxAniso),
    stoneWall: createStoneWallSet(maxAniso),
    plasterTimber: createPlasterTimberSet(maxAniso),
    roofShingle: createRoofShingleSet(maxAniso),
    caveFloor: createOrganicDungeonFloorSet(
      901,
      [38, 42, 50],
      [[54, 58, 68], [28, 30, 38], [66, 72, 84]],
      'rgba(14,16,22,0.55)',
      null,
      false,
      maxAniso,
      4,
      pbrAncientCobbleUrl,
      { tint: [0.58, 0.64, 0.75], brightness: 0.8, roughMin: 150, roughMax: 245 }
    ),
    lavaFloor: createOrganicDungeonFloorSet(
      902,
      [42, 28, 26],
      [[64, 38, 32], [28, 20, 20], [82, 46, 34]],
      '#ea580c',
      '#fde047',
      false,
      maxAniso,
      6,
      pbrVolcanicBasaltUrl,
      { tint: [1.05, 0.86, 0.78], brightness: 1.0, roughMin: 140, roughMax: 235, preserveEmissiveOverlay: true }
    ),
    fireFloor: createOrganicDungeonFloorSet(
      903,
      [56, 30, 28],
      [[86, 40, 34], [38, 22, 22], [112, 48, 36]],
      '#dc2626',
      '#fb923c',
      false,
      maxAniso,
      6,
      pbrVolcanicBasaltUrl,
      { tint: [1.22, 0.72, 0.62], brightness: 1.05, roughMin: 135, roughMax: 225, preserveEmissiveOverlay: true }
    ),
    iceFloor: createOrganicDungeonFloorSet(
      904,
      [158, 210, 238],
      [[198, 234, 250], [116, 174, 210], [228, 246, 255]],
      'rgba(56,189,248,0.52)',
      '#e0f2fe',
      true,
      maxAniso,
      6,
      pbrSnowGroundUrl,
      { tint: [0.92, 1.0, 1.08], brightness: 1.04, roughMin: 60, roughMax: 165, invertRoughness: false, preserveEmissiveOverlay: true }
    ),
    infernalFloor: createOrganicDungeonFloorSet(
      905,
      [36, 20, 56],
      [[58, 30, 88], [24, 14, 38], [82, 40, 114]],
      '#9333ea',
      '#f0abfc',
      false,
      maxAniso,
      6,
      pbrInfernalObsidianUrl,
      { tint: [0.98, 0.85, 1.15], brightness: 1.05, roughMin: 80, roughMax: 190, preserveEmissiveOverlay: true }
    ),
    imaginationFloor: createOrganicDungeonFloorSet(
      906,
      [64, 44, 112],
      [[102, 62, 162], [44, 32, 86], [72, 118, 178]],
      '#e879f9',
      '#67e8f9',
      true,
      maxAniso,
      4,
      pbrInfernalObsidianUrl,
      { tint: [1.15, 0.88, 1.35], brightness: 1.15, roughMin: 60, roughMax: 170, preserveEmissiveOverlay: true }
    ),
    water: createWaterTexture(maxAniso),
    lavaPool: createLavaPoolTexture(maxAniso),
    contactShadow: createContactShadowTexture(),
    portalSwirl: createPortalSwirlTexture(),
    dispose() {
      const sets = [
        this.grass, this.dirt, this.dirtEW, this.cobblestone, this.bark, this.woodPlank,
        this.foliage, this.mansionFloor,
        this.stoneWall, this.plasterTimber, this.roofShingle, this.caveFloor, this.lavaFloor, this.fireFloor,
        this.iceFloor, this.infernalFloor, this.imaginationFloor,
      ];
      for (const s of sets) {
        s.map.dispose();
        s.bumpMap.dispose();
        s.roughnessMap?.dispose();
        s.emissiveMap?.dispose();
      }
      this.water.dispose();
      this.lavaPool.dispose();
      this.contactShadow.dispose();
      this.portalSwirl.dispose();
    },
  };

  return lib;
}

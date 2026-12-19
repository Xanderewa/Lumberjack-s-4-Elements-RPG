import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

export interface TextureLibrary {
  grass: PBRTextureSet;
  dirt: PBRTextureSet;
  dirtEW: PBRTextureSet;
  cobblestone: PBRTextureSet;
  bark: PBRTextureSet;
  woodPlank: PBRTextureSet;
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

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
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
  tex.anisotropy = Math.min(8, maxAnisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else {
    tex.colorSpace = THREE.NoColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createGrassSet(maxAniso: number): PBRTextureSet {
  const size = 256;
  const rand = mulberry32(101);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const [cRough, rCtx] = makeCanvas(size);

  // Base rich meadow green
  ctx.fillStyle = '#235a2a';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  // Soft mossy patches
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

  // Painted grass blades (seamless wrap)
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

  // Wildflowers & clovers (golden, white, rose, sky dots)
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

  return {
    map: finishTexture(cCol, true, maxAniso, 32, 32),
    bumpMap: finishTexture(cBump, false, maxAniso, 32, 32),
    roughnessMap: finishTexture(cRough, false, maxAniso, 32, 32),
  };
}

function createDirtSet(maxAniso: number, repeatX = 2, repeatY = 10): PBRTextureSet {
  const size = 256;
  const rand = mulberry32(202);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  ctx.fillStyle = '#8b6239';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 80; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 20;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 72, 38, 0.25)' : 'rgba(164, 122, 74, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pebbles & soil grit
  for (let i = 0; i < 380; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const colors = ['#6b4827', '#9c7144', '#b39068', '#5c4b3c'];
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.75, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    const g = Math.floor(110 + rand() * 120);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.beginPath();
    bCtx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finishTexture(cCol, true, maxAniso, repeatX, repeatY),
    bumpMap: finishTexture(cBump, false, maxAniso, repeatX, repeatY),
  };
}

function createCobblestoneSet(maxAniso: number): PBRTextureSet {
  const size = 256;
  const rand = mulberry32(303);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  // Dark mossy mortar bed
  ctx.fillStyle = '#3b4238';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 6;
    const colW = size / cols;
    const offsetX = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const jitterX = (rand() - 0.5) * 4;
      const jitterY = (rand() - 0.5) * 3;
      const x = c * colW + offsetX + 2 + jitterX;
      const y = r * rowH + 2 + jitterY;
      const w = colW - 5;
      const h = rowH - 5;

      const base = 105 + Math.floor(rand() * 48);
      const warm = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${base + warm},${base + Math.floor(warm * 0.4)},${base - 4})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();

      // Top-left bevel highlight
      ctx.strokeStyle = `rgba(255,255,255,0.16)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bump height
      const bv = 165 + Math.floor(rand() * 65);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 7);
      bCtx.fill();
    }
  }

  return {
    map: finishTexture(cCol, true, maxAniso, 3, 3),
    bumpMap: finishTexture(cBump, false, maxAniso, 3, 3),
  };
}

function createBarkSet(maxAniso: number): PBRTextureSet {
  const size = 256;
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

  // Horizontal bark ridges & cracks
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 10 + rand() * 32;
    ctx.fillStyle = 'rgba(25, 14, 6, 0.45)';
    ctx.fillRect(x, y, 2, h);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(x, y, 2, h);
  }

  return {
    map: finishTexture(cCol, true, maxAniso, 1, 2),
    bumpMap: finishTexture(cBump, false, maxAniso, 1, 2),
  };
}

function createWoodPlankSet(maxAniso: number): PBRTextureSet {
  const size = 256;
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

    // Grain streaks
    for (let g = 0; g < 14; g++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(60, 32, 12, 0.22)' : 'rgba(210, 165, 110, 0.14)';
      ctx.fillRect(0, y + 2 + rand() * (ph - 4), size, 1.5);
    }

    // Seam gap
    ctx.fillStyle = '#2d1a0b';
    ctx.fillRect(0, y, size, 2.5);
    bCtx.fillStyle = '#141414';
    bCtx.fillRect(0, y, size, 3);

    // Brass/iron nails
    ctx.fillStyle = '#332920';
    ctx.beginPath();
    ctx.arc(16, y + ph * 0.5, 2.5, 0, Math.PI * 2);
    ctx.arc(size - 16, y + ph * 0.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finishTexture(cCol, true, maxAniso, 1, 1),
    bumpMap: finishTexture(cBump, false, maxAniso, 1, 1),
  };
}

function createDungeonTileSet(
  seed: number,
  mortarColor: string,
  tileBase: [number, number, number],
  seamGlow: string | null,
  cracks: boolean,
  maxAniso: number
): PBRTextureSet {
  const size = 256;
  const rand = mulberry32(seed);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const [cEmis, eCtx] = makeCanvas(size);

  ctx.fillStyle = mortarColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#1c1c1c';
  bCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  if (seamGlow) {
    eCtx.fillStyle = seamGlow;
    eCtx.fillRect(0, 0, size, size);
  }

  const grid = 4;
  const cell = size / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const x = gx * cell + 3;
      const y = gy * cell + 3;
      const s = cell - 6;
      const delta = Math.floor((rand() - 0.5) * 26);
      const r = Math.min(255, Math.max(0, tileBase[0] + delta));
      const g = Math.min(255, Math.max(0, tileBase[1] + delta));
      const b = Math.min(255, Math.max(0, tileBase[2] + delta));

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.roundRect(x, y, s, s, 4);
      ctx.fill();

      // Inner bevel highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);

      const bv = 175 + Math.floor(rand() * 55);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, s, s);

      // Mask out emissive inside solid stone tile
      if (seamGlow) {
        eCtx.fillStyle = '#000000';
        eCtx.fillRect(x + 1, y + 1, s - 2, s - 2);
      }

      if (cracks && rand() > 0.35) {
        const cx = x + rand() * s;
        const cy = y + rand() * s;
        ctx.strokeStyle = seamGlow ?? 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (rand() - 0.5) * 22, cy + (rand() - 0.5) * 22);
        ctx.stroke();

        bCtx.strokeStyle = '#252525';
        bCtx.beginPath();
        bCtx.moveTo(cx, cy);
        bCtx.lineTo(cx + (rand() - 0.5) * 22, cy + (rand() - 0.5) * 22);
        bCtx.stroke();
      }
    }
  }

  return {
    map: finishTexture(cCol, true, maxAniso, 6, 6),
    bumpMap: finishTexture(cBump, false, maxAniso, 6, 6),
    emissiveMap: seamGlow ? finishTexture(cEmis, true, maxAniso, 6, 6) : undefined,
  };
}

function createStoneWallSet(maxAniso: number): PBRTextureSet {
  return createDungeonTileSet(606, '#262930', [96, 102, 112], null, true, maxAniso);
}

function createPlasterTimberSet(maxAniso: number): PBRTextureSet {
  const size = 256;
  const rand = mulberry32(612);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  // Warm stucco plaster base
  ctx.fillStyle = '#efe4cf';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#929292';
  bCtx.fillRect(0, 0, size, size);

  // Subtle plaster trowel speckles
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

  // Timber frame beams (border + cross-brace + mid rail)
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

  return {
    map: finishTexture(cCol, true, maxAniso, 1, 1),
    bumpMap: finishTexture(cBump, false, maxAniso, 1, 1),
  };
}

function createRoofShingleSet(maxAniso: number): PBRTextureSet {
  const size = 256;
  const rand = mulberry32(619);
  const [cCol, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);

  ctx.fillStyle = '#3b2217';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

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

  return {
    map: finishTexture(cCol, true, maxAniso, 2, 2),
    bumpMap: finishTexture(cBump, false, maxAniso, 2, 2),
  };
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

  return finishTexture(c, true, maxAniso, 2, 2);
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

  // Dark cooled crust veins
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

  // Spiral arms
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
    dirt: createDirtSet(maxAniso, 2, 10),
    dirtEW: createDirtSet(maxAniso, 10, 2),
    cobblestone: createCobblestoneSet(maxAniso),
    bark: createBarkSet(maxAniso),
    woodPlank: createWoodPlankSet(maxAniso),
    stoneWall: createStoneWallSet(maxAniso),
    plasterTimber: createPlasterTimberSet(maxAniso),
    roofShingle: createRoofShingleSet(maxAniso),
    caveFloor: createDungeonTileSet(901, '#18181b', [46, 48, 56], null, true, maxAniso),
    lavaFloor: createDungeonTileSet(902, '#ea580c', [44, 34, 32], '#f97316', true, maxAniso),
    fireFloor: createDungeonTileSet(903, '#991b1b', [62, 42, 42], '#ef4444', true, maxAniso),
    iceFloor: createDungeonTileSet(904, '#38bdf8', [145, 210, 240], '#7dd3fc', true, maxAniso),
    infernalFloor: createDungeonTileSet(905, '#7e22ce', [42, 24, 62], '#a855f7', true, maxAniso),
    imaginationFloor: createDungeonTileSet(906, '#e879f9', [76, 54, 128], '#67e8f9', true, maxAniso),
    water: createWaterTexture(maxAniso),
    lavaPool: createLavaPoolTexture(maxAniso),
    contactShadow: createContactShadowTexture(),
    portalSwirl: createPortalSwirlTexture(),
    dispose() {
      const sets = [
        this.grass, this.dirt, this.dirtEW, this.cobblestone, this.bark, this.woodPlank,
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

import * as THREE from 'three';

export interface CharacterPBRPair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

export interface HeroTextureLibrary {
  ashGambeson: CharacterPBRPair;
  tatteredCloth: CharacterPBRPair;
  forgedIron: CharacterPBRPair;
  agedBronze: CharacterPBRPair;
  studdedLeather: CharacterPBRPair;
  chainmail: CharacterPBRPair;
  elfRobe: CharacterPBRPair;
  elfLeather: CharacterPBRPair;
  runeWood: CharacterPBRPair;
  copperBraid: CharacterPBRPair;
  silverBraid: CharacterPBRPair;
  darkBeard: CharacterPBRPair;
  lumberFace: THREE.CanvasTexture;
  elfFace: THREE.CanvasTexture;
  dwarfFace: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function buildAshGambeson(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = seededRand(101);

  ctx.fillStyle = '#3a3430';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Subtle weathered cloth grain
  for (let i = 0; i < 1600; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const v = 42 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgba(${v + 8},${v + 2},${v - 2},0.22)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Padded diamond quilting puffs
  const step = 32;
  for (let y = -step; y <= S + step; y += step) {
    for (let x = -step; x <= S + step; x += step) {
      const grad = ctx.createRadialGradient(x + step / 2, y + step / 2, 2, x + step / 2, y + step / 2, step * 0.6);
      grad.addColorStop(0, 'rgba(92,82,74,0.36)');
      grad.addColorStop(1, 'rgba(20,17,15,0.45)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + step / 2, y);
      ctx.lineTo(x + step, y + step / 2);
      ctx.lineTo(x + step / 2, y + step);
      ctx.lineTo(x, y + step / 2);
      ctx.closePath();
      ctx.fill();

      const bgrad = bctx.createRadialGradient(x + step / 2, y + step / 2, 1, x + step / 2, y + step / 2, step * 0.52);
      bgrad.addColorStop(0, '#eaeaea');
      bgrad.addColorStop(1, '#303030');
      bctx.fillStyle = bgrad;
      bctx.beginPath();
      bctx.moveTo(x + step / 2, y + 1);
      bctx.lineTo(x + step - 1, y + step / 2);
      bctx.lineTo(x + step / 2, y + step - 1);
      bctx.lineTo(x + 1, y + step / 2);
      bctx.closePath();
      bctx.fill();
    }
  }

  // Diagonal stitched seams
  ctx.strokeStyle = '#1d1917';
  ctx.lineWidth = 2.2;
  bctx.strokeStyle = '#181818';
  bctx.lineWidth = 2.5;
  for (let i = -S; i < S * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + S, S);
    ctx.moveTo(i + S, 0);
    ctx.lineTo(i, S);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(i, 0);
    bctx.lineTo(i + S, S);
    bctx.moveTo(i + S, 0);
    bctx.lineTo(i, S);
    bctx.stroke();
  }

  // Scuff & ash wear streaks
  ctx.strokeStyle = 'rgba(130,115,100,0.22)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 45; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 18, y + (rand() - 0.5) * 18);
    ctx.stroke();
  }

  return {
    map: configureTex(cc, true, maxAniso, 1, 1),
    bumpMap: configureTex(bc, false, maxAniso, 1, 1),
  };
}

function buildTatteredCloth(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = seededRand(202);

  const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#4d4640');
  grad.addColorStop(0.65, '#3b342f');
  grad.addColorStop(1, '#231f1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Vertical fabric folds
  for (let x = 0; x < S; x += 28) {
    const fg = ctx.createLinearGradient(x, 0, x + 28, 0);
    fg.addColorStop(0, 'rgba(0,0,0,0.28)');
    fg.addColorStop(0.5, 'rgba(200,185,170,0.12)');
    fg.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = fg;
    ctx.fillRect(x, 0, 28, S);

    const bg = bctx.createLinearGradient(x, 0, x + 28, 0);
    bg.addColorStop(0, '#454545');
    bg.addColorStop(0.5, '#d0d0d0');
    bg.addColorStop(1, '#454545');
    bctx.fillStyle = bg;
    bctx.fillRect(x, 0, 28, S);
  }

  // Cross-hatch weave
  for (let y = 0; y < S; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, S, 1.5);
  }
  for (let x = 0; x < S; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, 0, 1.5, S);
  }

  // Ash grime & stitches
  ctx.fillStyle = 'rgba(24,18,16,0.32)';
  for (let i = 0; i < 110; i++) {
    ctx.fillRect(rand() * S, S * 0.45 + rand() * S * 0.55, 2 + rand() * 5, 2 + rand() * 6);
  }
  ctx.strokeStyle = '#6c5f54';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(S / 2, 0);
  ctx.lineTo(S / 2, S);
  ctx.stroke();

  return {
    map: configureTex(cc, true, maxAniso, 1, 1),
    bumpMap: configureTex(bc, false, maxAniso, 1, 1),
  };
}

function buildForgedIron(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const [rc, rctx] = makeCanvas(S, S);
  const rand = seededRand(303);

  ctx.fillStyle = '#6b727a';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, S, S);
  rctx.fillStyle = '#555555';
  rctx.fillRect(0, 0, S, S);

  // Hammered dimples
  for (let i = 0; i < 180; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 6 + rand() * 14;
    const g = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, r);
    const bright = 80 + Math.floor(rand() * 48);
    g.addColorStop(0, `rgba(${bright + 16},${bright + 18},${bright + 22},0.35)`);
    g.addColorStop(1, 'rgba(38,42,48,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bctx.createRadialGradient(x, y, 1, x, y, r);
    bg.addColorStop(0, '#5a5a5a');
    bg.addColorStop(0.75, '#b4b4b4');
    bg.addColorStop(1, 'rgba(136,136,136,0)');
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Edge scratches & brushed marks
  for (let i = 0; i < 75; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const len = 10 + rand() * 34;
    const a = (rand() - 0.5) * 1.4;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(205,212,220,0.32)' : 'rgba(28,32,38,0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();

    rctx.strokeStyle = '#252525';
    rctx.beginPath();
    rctx.moveTo(x, y);
    rctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    rctx.stroke();
  }

  // Border frame & corner rivets
  ctx.strokeStyle = 'rgba(20,24,28,0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, S - 6, S - 6);
  ctx.strokeStyle = 'rgba(210,218,225,0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, S - 16, S - 16);

  const rivets = [
    [20, 20],
    [S - 20, 20],
    [20, S - 20],
    [S - 20, S - 20],
    [S / 2, 20],
    [S / 2, S - 20],
  ];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = '#24292f';
    ctx.beginPath();
    ctx.arc(rx + 1, ry + 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    const rg = ctx.createRadialGradient(rx - 1.5, ry - 1.5, 0.5, rx, ry, 5);
    rg.addColorStop(0, '#dbe2ea');
    rg.addColorStop(1, '#4b5563');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = '#f8f8f8';
    bctx.beginPath();
    bctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
    bctx.fill();
  }

  return {
    map: configureTex(cc, true, maxAniso, 1, 1),
    bumpMap: configureTex(bc, false, maxAniso, 1, 1),
    roughnessMap: configureTex(rc, false, maxAniso, 1, 1),
  };
}

function buildAgedBronze(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = seededRand(404);

  ctx.fillStyle = '#7b543b';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 160; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 8 + rand() * 18;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(176,120,76,0.28)' : 'rgba(62,40,28,0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = rand() > 0.5 ? 'rgba(200,200,200,0.25)' : 'rgba(50,50,50,0.25)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.65, 0, Math.PI * 2);
    bctx.fill();
  }

  // Ornate border engraving
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, S - 8, S - 8);
  ctx.strokeStyle = '#c2905c';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, S - 24, S - 24);

  return {
    map: configureTex(cc, true, maxAniso, 1, 1),
    bumpMap: configureTex(bc, false, maxAniso, 1, 1),
  };
}

function buildStuddedLeather(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = seededRand(505);

  ctx.fillStyle = '#6b462d';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, S, S);

  // Leather grain
  for (let i = 0; i < 1200; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130,90,56,0.18)' : 'rgba(42,24,14,0.22)';
    ctx.fillRect(x, y, 2 + rand() * 3, 2);
  }

  // Stitched panels + brass rivets
  const panelW = 64;
  ctx.strokeStyle = '#2d1a0f';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#202020';
  bctx.lineWidth = 3.5;
  for (let x = 0; x <= S; x += panelW) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, S);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x, S);
    bctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, S / 2);
  ctx.lineTo(S, S / 2);
  ctx.stroke();

  for (let x = 32; x < S; x += panelW) {
    for (let y = 26; y < S; y += 52) {
      ctx.fillStyle = '#24140a';
      ctx.beginPath();
      ctx.arc(x + 1, y + 1, 5.5, 0, Math.PI * 2);
      ctx.fill();
      const rg = ctx.createRadialGradient(x - 1.5, y - 1.5, 0.5, x, y, 5);
      rg.addColorStop(0, '#f5d08a');
      rg.addColorStop(1, '#7c5321');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = '#ffffff';
      bctx.beginPath();
      bctx.arc(x, y, 5.5, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  return {
    map: configureTex(cc, true, maxAniso, 1, 1),
    bumpMap: configureTex(bc, false, maxAniso, 1, 1),
  };
}

function buildChainmail(maxAniso: number): CharacterPBRPair {
  const S = 192;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);

  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#1a1a1a';
  bctx.fillRect(0, 0, S, S);

  const rx = 12;
  const ry = 10;
  for (let row = -1; row < S / ry + 2; row++) {
    const offset = row % 2 === 0 ? 0 : rx / 2;
    for (let col = -1; col < S / rx + 2; col++) {
      const cx = col * rx + offset;
      const cy = row * ry;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 6.2, 5.4, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx - 0.5, cy - 0.8, 5.6, 4.6, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      bctx.strokeStyle = '#efefef';
      bctx.lineWidth = 2.8;
      bctx.beginPath();
      bctx.ellipse(cx, cy, 6, 5.2, 0, 0, Math.PI * 2);
      bctx.stroke();
    }
  }

  return {
    map: configureTex(cc, true, maxAniso, 2, 2),
    bumpMap: configureTex(bc, false, maxAniso, 2, 2),
  };
}

function buildElfRobe(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);

  const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#463f73');
  grad.addColorStop(0.55, '#3b3260');
  grad.addColorStop(1, '#271e46');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Elegant vertical folds
  for (let x = 0; x < S; x += 32) {
    const fg = ctx.createLinearGradient(x, 0, x + 32, 0);
    fg.addColorStop(0, 'rgba(18,12,32,0.36)');
    fg.addColorStop(0.5, 'rgba(167,139,250,0.16)');
    fg.addColorStop(1, 'rgba(18,12,32,0.36)');
    ctx.fillStyle = fg;
    ctx.fillRect(x, 0, 32, S);

    const bg = bctx.createLinearGradient(x, 0, x + 32, 0);
    bg.addColorStop(0, '#383838');
    bg.addColorStop(0.5, '#dcdcdc');
    bg.addColorStop(1, '#383838');
    bctx.fillStyle = bg;
    bctx.fillRect(x, 0, 32, S);
  }

  // Arcane gold/bronze filigree border along hem and sides
  ctx.strokeStyle = '#c49a6c';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, S - 8, S - 8);
  ctx.strokeStyle = 'rgba(196,154,108,0.6)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(12, 12, S - 24, S - 24);

  // Diamond embroidery motifs along bottom edge
  for (let x = 24; x < S; x += 48) {
    ctx.strokeStyle = '#d4b483';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, S - 36);
    ctx.lineTo(x + 12, S - 20);
    ctx.lineTo(x, S - 8);
    ctx.lineTo(x - 12, S - 20);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = 'rgba(167,139,250,0.65)';
    ctx.beginPath();
    ctx.moveTo(x, S - 27);
    ctx.lineTo(x + 5, S - 20);
    ctx.lineTo(x, S - 13);
    ctx.lineTo(x - 5, S - 20);
    ctx.closePath();
    ctx.fill();

    bctx.strokeStyle = '#f5f5f5';
    bctx.lineWidth = 2;
    bctx.strokeRect(x - 5, S - 25, 10, 10);
  }

  return {
    map: configureTex(cc, true, maxAniso, 1, 1),
    bumpMap: configureTex(bc, false, maxAniso, 1, 1),
  };
}

function buildElfLeather(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = seededRand(606);

  ctx.fillStyle = '#5c402c';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(138,96,60,0.16)' : 'rgba(30,18,12,0.22)';
    ctx.fillRect(rand() * S, rand() * S, 3, 2);
  }

  // Ornate gold elven swirl borders
  ctx.strokeStyle = '#b98b55';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, S - 12, S - 12);
  bctx.strokeStyle = '#eaeaea';
  bctx.lineWidth = 4;
  bctx.strokeRect(6, 6, S - 12, S - 12);

  return {
    map: configureTex(cc, true, maxAniso, 1, 1),
    bumpMap: configureTex(bc, false, maxAniso, 1, 1),
  };
}

function buildRuneWood(maxAniso: number): CharacterPBRPair {
  const S = 256;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);
  const rand = seededRand(707);

  ctx.fillStyle = '#5c3c22';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let x = 0; x < S; x += 3) {
    const shade = Math.floor((rand() - 0.5) * 32);
    ctx.fillStyle = `rgb(${88 + shade},${58 + Math.floor(shade * 0.7)},${32 + Math.floor(shade * 0.4)})`;
    ctx.fillRect(x, 0, 3, S);
    const b = 128 + shade * 2;
    bctx.fillStyle = `rgb(${b},${b},${b})`;
    bctx.fillRect(x, 0, 3, S);
  }

  // Leather grip cross-wraps near bottom band
  ctx.strokeStyle = '#2e1b0f';
  ctx.lineWidth = 7;
  for (let y = 16; y < S; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y + 18);
    ctx.stroke();
  }

  return {
    map: configureTex(cc, true, maxAniso, 1, 2),
    bumpMap: configureTex(bc, false, maxAniso, 1, 2),
  };
}

function buildBraid(
  maxAniso: number,
  baseHex: string,
  hiHex: string,
  loHex: string
): CharacterPBRPair {
  const S = 128;
  const [cc, ctx] = makeCanvas(S, S);
  const [bc, bctx] = makeCanvas(S, S);

  ctx.fillStyle = loHex;
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#222222';
  bctx.fillRect(0, 0, S, S);

  for (let y = -16; y < S + 16; y += 22) {
    // Left chevron braid strand
    ctx.strokeStyle = baseHex;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S / 2, y + 14);
    ctx.stroke();
    ctx.strokeStyle = hiHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(S / 2 - 4, y + 10);
    ctx.stroke();

    // Right chevron braid strand
    ctx.strokeStyle = baseHex;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(S, y + 10);
    ctx.lineTo(S / 2, y + 24);
    ctx.stroke();
    ctx.strokeStyle = hiHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(S - 8, y + 10);
    ctx.lineTo(S / 2 + 4, y + 20);
    ctx.stroke();

    bctx.strokeStyle = '#efefef';
    bctx.lineWidth = 10;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(S / 2, y + 14);
    bctx.moveTo(S, y + 10);
    bctx.lineTo(S / 2, y + 24);
    bctx.stroke();
  }

  return {
    map: configureTex(cc, true, maxAniso, 1, 2),
    bumpMap: configureTex(bc, false, maxAniso, 1, 2),
  };
}

function buildWarriorFace(
  maxAniso: number,
  style: 'lumber' | 'elf' | 'dwarf'
): THREE.CanvasTexture {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);

  if (style === 'elf') {
    const sg = ctx.createLinearGradient(0, 0, 0, S);
    sg.addColorStop(0, '#c89c86');
    sg.addColorStop(0.55, '#d4a68e');
    sg.addColorStop(1, '#aa7d67');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, S, S);

    // Side temple framing & soft hood shadow
    const fg = ctx.createLinearGradient(0, 0, 0, 108);
    fg.addColorStop(0, 'rgba(30,18,48,0.68)');
    fg.addColorStop(0.65, 'rgba(38,24,56,0.22)');
    fg.addColorStop(1, 'rgba(38,24,56,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, S, 108);

    const lg = ctx.createLinearGradient(0, 0, 62, 0);
    lg.addColorStop(0, 'rgba(42,34,62,0.55)');
    lg.addColorStop(1, 'rgba(42,34,62,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, 62, S);

    const rg = ctx.createLinearGradient(S, 0, S - 62, 0);
    rg.addColorStop(0, 'rgba(42,34,62,0.55)');
    rg.addColorStop(1, 'rgba(42,34,62,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(S - 62, 0, 62, S);

    // Swept silver hair bangs across upper corners
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(132, 0);
    ctx.quadraticCurveTo(64, 34, 24, 98);
    ctx.lineTo(0, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(S, 0);
    ctx.lineTo(124, 0);
    ctx.quadraticCurveTo(192, 34, 232, 98);
    ctx.lineTo(S, 128);
    ctx.closePath();
    ctx.fill();

    // Subtle warm cheek contour
    ctx.fillStyle = 'rgba(176,82,92,0.34)';
    ctx.beginPath();
    ctx.ellipse(64, 154, 28, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(192, 154, 28, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jaw contour shadow
    ctx.fillStyle = 'rgba(92,54,48,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.quadraticCurveTo(128, 252, 256, 210);
    ctx.lineTo(256, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();

    // Crisp silver-slate brows
    ctx.strokeStyle = '#363242';
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(36, 94);
    ctx.quadraticCurveTo(78, 76, 112, 96);
    ctx.moveTo(220, 94);
    ctx.quadraticCurveTo(178, 76, 144, 96);
    ctx.stroke();

    // Luminous violet-indigo almond eyes with crisp lashes
    for (const ex of [78, 178]) {
      // Soft upper socket shadow
      ctx.fillStyle = 'rgba(62,40,72,0.34)';
      ctx.beginPath();
      ctx.ellipse(ex, 116, 32, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#120b22';
      ctx.beginPath();
      ctx.ellipse(ex, 121, 29, 17.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(ex, 122, 22, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4338ca';
      ctx.beginPath();
      ctx.arc(ex, 122, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#818cf8';
      ctx.beginPath();
      ctx.arc(ex, 125, 6.5, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#0f0a26';
      ctx.beginPath();
      ctx.arc(ex, 121, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, 116.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Refined nose bridge & underside shadow
    ctx.fillStyle = 'rgba(116,72,58,0.52)';
    ctx.beginPath();
    ctx.moveTo(128, 116);
    ctx.lineTo(142, 168);
    ctx.lineTo(114, 168);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(232,196,174,0.42)';
    ctx.fillRect(123, 118, 9, 36);

    // Sculpted rose lips
    ctx.fillStyle = '#8c4350';
    ctx.beginPath();
    ctx.moveTo(98, 198);
    ctx.quadraticCurveTo(128, 189, 158, 198);
    ctx.quadraticCurveTo(128, 214, 98, 198);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c2430';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(98, 198);
    ctx.quadraticCurveTo(128, 204, 158, 198);
    ctx.stroke();
  } else {
    const isDwarf = style === 'dwarf';
    const sg = ctx.createLinearGradient(0, 0, 0, S);
    sg.addColorStop(0, isDwarf ? '#b87a56' : '#ab795a');
    sg.addColorStop(1, isDwarf ? '#8a4e30' : '#7a4d35');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, S, S);

    // Deep brow/helmet shadow
    const hg = ctx.createLinearGradient(0, 0, 0, 102);
    hg.addColorStop(0, 'rgba(18,10,6,0.68)');
    hg.addColorStop(0.65, 'rgba(24,14,10,0.28)');
    hg.addColorStop(1, 'rgba(24,14,10,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, S, 102);

    // Lower beard stubble/frame
    ctx.fillStyle = isDwarf ? '#8c3c16' : '#332116';
    ctx.beginPath();
    ctx.moveTo(0, 162);
    ctx.lineTo(256, 162);
    ctx.lineTo(256, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();

    // Cheek warmth above beard
    ctx.fillStyle = isDwarf ? '#c8805c' : '#be8a6b';
    ctx.beginPath();
    ctx.ellipse(64, 148, 34, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(192, 148, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye socket shadow
    for (const ex of [78, 178]) {
      ctx.fillStyle = 'rgba(32,16,10,0.44)';
      ctx.beginPath();
      ctx.ellipse(ex, 118, 34, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thick furrowed brow
    ctx.strokeStyle = isDwarf ? '#5e210b' : '#1e120b';
    ctx.lineWidth = isDwarf ? 16 : 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(36, 84);
    ctx.lineTo(108, 104);
    ctx.moveTo(220, 84);
    ctx.lineTo(148, 104);
    ctx.stroke();

    // Intense sharp eyes
    for (const ex of [78, 178]) {
      ctx.fillStyle = '#0f0906';
      ctx.beginPath();
      ctx.moveTo(ex - 26, 113);
      ctx.lineTo(ex + 26, 113);
      ctx.lineTo(ex + 22, 134);
      ctx.lineTo(ex - 22, 134);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(ex - 18, 116, 36, 12);
      ctx.fillStyle = isDwarf ? '#78350f' : '#2c2420';
      ctx.beginPath();
      ctx.arc(ex, 122, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 2.2, 118.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rugged sculpted nose bridge + shadow
    ctx.fillStyle = isDwarf ? '#884c2e' : '#73482f';
    ctx.fillRect(110, 106, 36, 56);
    ctx.fillStyle = isDwarf ? '#cf926e' : '#c99878';
    ctx.fillRect(118, 108, 18, 44);
    ctx.fillStyle = 'rgba(28,14,8,0.45)';
    ctx.fillRect(110, 156, 36, 8);

    // Mustache
    ctx.fillStyle = isDwarf ? '#9a3e16' : '#3a2316';
    ctx.beginPath();
    ctx.moveTo(128, 162);
    ctx.quadraticCurveTo(84, 156, 38, 196);
    ctx.lineTo(64, 210);
    ctx.quadraticCurveTo(106, 182, 128, 180);
    ctx.quadraticCurveTo(150, 182, 192, 210);
    ctx.lineTo(218, 196);
    ctx.quadraticCurveTo(172, 156, 128, 162);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createHeroTextureLibrary(renderer?: THREE.WebGLRenderer): HeroTextureLibrary {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const ashGambeson = buildAshGambeson(maxAniso);
  const tatteredCloth = buildTatteredCloth(maxAniso);
  const forgedIron = buildForgedIron(maxAniso);
  const agedBronze = buildAgedBronze(maxAniso);
  const studdedLeather = buildStuddedLeather(maxAniso);
  const chainmail = buildChainmail(maxAniso);
  const elfRobe = buildElfRobe(maxAniso);
  const elfLeather = buildElfLeather(maxAniso);
  const runeWood = buildRuneWood(maxAniso);
  const copperBraid = buildBraid(maxAniso, '#b45322', '#e0894a', '#6b2a0e');
  const silverBraid = buildBraid(maxAniso, '#cbd5e1', '#f8fafc', '#64748b');
  const darkBeard = buildBraid(maxAniso, '#4a3222', '#6d4c36', '#241710');
  const lumberFace = buildWarriorFace(maxAniso, 'lumber');
  const elfFace = buildWarriorFace(maxAniso, 'elf');
  const dwarfFace = buildWarriorFace(maxAniso, 'dwarf');

  const pairs = [
    ashGambeson,
    tatteredCloth,
    forgedIron,
    agedBronze,
    studdedLeather,
    chainmail,
    elfRobe,
    elfLeather,
    runeWood,
    copperBraid,
    silverBraid,
    darkBeard,
  ];

  return {
    ashGambeson,
    tatteredCloth,
    forgedIron,
    agedBronze,
    studdedLeather,
    chainmail,
    elfRobe,
    elfLeather,
    runeWood,
    copperBraid,
    silverBraid,
    darkBeard,
    lumberFace,
    elfFace,
    dwarfFace,
    dispose() {
      for (const p of pairs) {
        p.map.dispose();
        p.bumpMap.dispose();
        if (p.roughnessMap) p.roughnessMap.dispose();
      }
      lumberFace.dispose();
      elfFace.dispose();
      dwarfFace.dispose();
    },
  };
}

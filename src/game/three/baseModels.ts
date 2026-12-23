/**
 * Modelos 3D PBR para la Base de Supervivencia dedicada 30x30 (15 piezas, 3 Niveles):
 *   Nivel 1: Madera (textura seamless de tablones de pino)
 *   Nivel 2: Madera de Roble (textura seamless de roble oscuro con herrajes de hierro)
 *   Nivel 3: Salón de Piedra (textura seamless de sillares tallados con musgo y ribetes dorados)
 */
import * as THREE from 'three';
import { BaseStructure, BaseStructureKind, BaseStructureTier } from '../types';
import { BASE_GRID_SIZE, getStructureTierMeta } from '../survivalBase';
import pbrTimberBarkUrl from '../../assets/textures/pbr_timber_bark.jpg';
import pbrAncientCobbleUrl from '../../assets/textures/pbr_ancient_cobble.jpg';
import pbrBaseWoodOakUrl from '../../assets/textures/pbr_base_wood_oak.jpg';
import pbrIronPlateUrl from '../../assets/textures/pbr_iron_plate.jpg';
import pbrChestOrnateUrl from '../../assets/textures/pbr_chest_ornate.jpg';

export interface BaseStructureMeshHandle {
  group: THREE.Group;
  kind: BaseStructureKind;
  tier: BaseStructureTier;
  flameMesh?: THREE.Object3D;
  emberLight?: THREE.PointLight;
  doorPivot?: THREE.Group;
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();
const texCache = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }>();

function createProceduralTierTextures(url: string): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const cached = texCache.get(url);
  if (cached) return cached;

  const isStone = url.includes('stone');
  const isIron = url.includes('iron_plate');
  const isChest = url.includes('chest_ornate');
  const isOak = url.includes('oak') || url.includes('_t2');
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bCtx = bc.getContext('2d')!;

  if (isStone) {
    ctx.fillStyle = '#5b6778';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#262626';
    bCtx.fillRect(0, 0, size, size);
    const cell = 128;
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const x = (col * cell + (r % 2 === 0 ? 0 : cell / 2)) % size;
        const shade = 92 + ((r * 7 + col * 13) % 28);
        ctx.fillStyle = `rgb(${shade},${shade + 6},${shade + 14})`;
        ctx.fillRect(x + 3, r * cell + 3, cell - 6, cell - 6);
        const bShade = 165 + ((r * 11 + col * 19) % 45);
        bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
        bCtx.fillRect(x + 3, r * cell + 3, cell - 6, cell - 6);
      }
    }
  } else {
    ctx.fillStyle = isOak ? '#5c3a1e' : '#9a6534';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#9a9a9a';
    bCtx.fillRect(0, 0, size, size);
    const plankH = 128;
    for (let p = 0; p < 4; p++) {
      const y = p * plankH;
      ctx.fillStyle = isOak
        ? p % 2 === 0
          ? '#684222'
          : '#523319'
        : p % 2 === 0
          ? '#aa723c'
          : '#8f5d2f';
      ctx.fillRect(0, y + 3, size, plankH - 6);
      ctx.fillStyle = 'rgba(20,10,4,0.72)';
      ctx.fillRect(0, y, size, 6);
      bCtx.fillStyle = '#202020';
      bCtx.fillRect(0, y, size, 6);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bc);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = 8;
  bump.needsUpdate = true;

  const pair = { map, bump };
  texCache.set(url, pair);

  // Upgrade asynchronously with bundled AI PBR diffuse image (no network 404s)
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    if (isOak) {
      ctx.fillStyle = 'rgba(38, 20, 8, 0.34)';
      ctx.fillRect(0, 0, size, size);
    } else if (!isStone) {
      ctx.fillStyle = 'rgba(220, 150, 75, 0.14)';
      ctx.fillRect(0, 0, size, size);
    }

    // Derive crisp 1:1 luminance bump map from the hydrated AI artwork
    const srcData = ctx.getImageData(0, 0, size, size);
    const bData = bCtx.createImageData(size, size);
    for (let i = 0; i < srcData.data.length; i += 4) {
      const lum = Math.round(srcData.data[i] * 0.299 + srcData.data[i + 1] * 0.587 + srcData.data[i + 2] * 0.114);
      const v = Math.max(0, Math.min(255, Math.round((lum - 128) * 1.45 + 128)));
      bData.data[i] = v;
      bData.data[i + 1] = v;
      bData.data[i + 2] = v;
      bData.data[i + 3] = 255;
    }
    bCtx.putImageData(bData, 0, 0);

    if (!isStone && !isIron && !isChest) {
      const plankH = 128;
      ctx.fillStyle = 'rgba(18, 9, 4, 0.72)';
      bCtx.fillStyle = '#181818';
      for (let p = 0; p < 4; p++) {
        ctx.fillRect(0, p * plankH, size, 6);
        bCtx.fillRect(0, p * plankH, size, 6);
        // subtle specular bevel highlight beside each plank groove
        ctx.fillStyle = 'rgba(255,230,190,0.12)';
        ctx.fillRect(0, p * plankH + 6, size, 3);
        ctx.fillStyle = 'rgba(18, 9, 4, 0.72)';
      }
    }
    map.needsUpdate = true;
    bump.needsUpdate = true;
  };
  img.src = isIron
    ? pbrIronPlateUrl
    : isChest
      ? pbrChestOrnateUrl
      : isStone
        ? pbrAncientCobbleUrl
        : isOak
          ? pbrBaseWoodOakUrl
          : pbrTimberBarkUrl;

  return pair;
}

function getCachedMat(
  key: string,
  color: string | number,
  roughness = 0.78,
  metalness = 0.08,
  emissive?: string | number,
  emissiveIntensity = 0,
  textureUrl?: string
): THREE.MeshStandardMaterial {
  const existing = matCache.get(key);
  if (existing) return existing;
  const pair = textureUrl ? createProceduralTierTextures(textureUrl) : null;
  const mat = new THREE.MeshStandardMaterial({
    color: pair ? 0xffffff : color,
    ...(pair ? { map: pair.map, bumpMap: pair.bump, bumpScale: 0.85 } : {}),
    roughness,
    metalness,
    emissive: emissive !== undefined ? emissive : 0x000000,
    emissiveIntensity,
  });
  matCache.set(key, mat);
  return mat;
}

export function disposeBaseStructureCache() {
  for (const mat of matCache.values()) {
    mat.dispose();
  }
  matCache.clear();
  for (const pair of texCache.values()) {
    pair.map.dispose();
    pair.bump.dispose();
  }
  texCache.clear();
}

export function buildBaseStructureMesh(structure: BaseStructure): BaseStructureMeshHandle {
  const group = new THREE.Group();
  group.name = `base_${structure.id}`;
  group.userData = { baseStructureId: structure.id, kind: structure.kind, tier: structure.tier };

  const tierMeta = getStructureTierMeta(structure.tier);
  const mainMat = getCachedMat(
    `base_main_t${structure.tier}_pbr`,
    tierMeta.color,
    structure.tier === 3 ? 0.62 : 0.74,
    structure.tier === 3 ? 0.18 : 0.08,
    undefined,
    0,
    tierMeta.textureUrl
  );
  const trimMat = getCachedMat(
    `base_trim_t${structure.tier}`,
    tierMeta.trimColor,
    structure.tier === 3 ? 0.52 : 0.78,
    structure.tier === 3 ? 0.28 : 0.08
  );
  const ironMat = getCachedMat('base_iron_pbr', '#4b5563', 0.32, 0.85, undefined, 0, 'iron_plate');
  const goldMat = getCachedMat('base_gold_accent', '#f59e0b', 0.28, 0.75, '#78350f', 0.22);
  const stoneMat = getCachedMat('base_stone_body', '#64748b', 0.8, 0.08, undefined, 0, '/textures/packs/tex_base_stone_t3.jpg');
  const darkStoneMat = getCachedMat('base_stone_dark', '#334155', 0.85, 0.1);
  const glassMat = getCachedMat('base_window_glass', '#fde68a', 0.15, 0.2, '#fbbf24', 0.75);
  const clothRedMat = getCachedMat('base_cloth_red', '#b91c1c', 0.9, 0.02);
  const clothCreamMat = getCachedMat('base_cloth_cream', '#fef3c7', 0.92, 0.02);
  const clothEmeraldMat = getCachedMat('base_cloth_emerald', '#047857', 0.88, 0.04);

  const S = BASE_GRID_SIZE;
  let flameMesh: THREE.Object3D | undefined;
  let emberLight: THREE.PointLight | undefined;
  let doorPivot: THREE.Group | undefined;

  if (structure.kind === 'floor') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(S - 0.5, 5, S - 0.5), mainMat);
    slab.position.y = 2.5;
    slab.receiveShadow = true;
    group.add(slab);

    if (structure.tier >= 2) {
      const cornerMat = structure.tier === 3 ? goldMat : ironMat;
      const offsets = [-S / 2 + 3.5, S / 2 - 3.5];
      for (const ox of offsets) {
        for (const oz of offsets) {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.4, 5.5), cornerMat);
          cap.position.set(ox, 5.3, oz);
          group.add(cap);
        }
      }
    }
  } else if (structure.kind === 'wall') {
    const h = structure.tier === 1 ? 38 : structure.tier === 2 ? 44 : 50;
    const base = new THREE.Mesh(new THREE.BoxGeometry(S - 1, h, 12), mainMat);
    base.position.y = h / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(9, h + 4, 14.5), trimMat);
      pillar.position.set(side * (S / 2 - 4.5), (h + 4) / 2, 0);
      pillar.castShadow = true;
      group.add(pillar);
    }

    if (structure.tier === 2) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(S - 2, 4, 14.2), ironMat);
      brace.position.y = h * 0.55;
      group.add(brace);
    } else if (structure.tier === 3) {
      for (let i = -1; i <= 1; i++) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(10, 7, 13), stoneMat);
        merlon.position.set(i * 15, h + 3.5, 0);
        merlon.castShadow = true;
        group.add(merlon);
      }
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(S - 1, 3, 14.5), goldMat);
      frieze.position.y = h - 4;
      group.add(frieze);
    }
  } else if (structure.kind === 'window') {
    const h = structure.tier === 1 ? 38 : structure.tier === 2 ? 44 : 50;
    // Parte inferior sólida
    const lower = new THREE.Mesh(new THREE.BoxGeometry(S - 1, 15, 12), mainMat);
    lower.position.y = 7.5;
    lower.castShadow = true;
    group.add(lower);
    // Dintel superior
    const upper = new THREE.Mesh(new THREE.BoxGeometry(S - 1, 9, 12.5), mainMat);
    upper.position.y = h - 4.5;
    upper.castShadow = true;
    group.add(upper);
    // Columnas laterales
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(10, h + 3, 14), trimMat);
      col.position.set(side * (S / 2 - 5), (h + 3) / 2, 0);
      col.castShadow = true;
      group.add(col);
    }
    // Ventanal iluminado y cruceta
    const paneH = h - 24;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(S - 20, paneH, 2.5), glassMat);
    pane.position.set(0, 15 + paneH / 2, 0);
    group.add(pane);
    const barMat = structure.tier === 3 ? goldMat : structure.tier === 2 ? ironMat : trimMat;
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, paneH, 4.5), barMat);
    vBar.position.set(0, 15 + paneH / 2, 0);
    group.add(vBar);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(S - 18, 2.2, 4.5), barMat);
    hBar.position.set(0, 15 + paneH / 2, 0);
    group.add(hBar);
    // Alféizar
    const sill = new THREE.Mesh(new THREE.BoxGeometry(S - 12, 3, 16), structure.tier === 3 ? stoneMat : trimMat);
    sill.position.y = 15.5;
    group.add(sill);
  } else if (structure.kind === 'door') {
    const h = structure.tier === 3 ? 48 : 42;
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(10, h, 14), trimMat);
      frame.position.set(side * (S / 2 - 5), h / 2, 0);
      frame.castShadow = true;
      group.add(frame);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(S, 9, 15), structure.tier === 3 ? stoneMat : trimMat);
    lintel.position.y = h - 4.5;
    lintel.castShadow = true;
    group.add(lintel);

    // Hinged pivot at left jamb so door smoothly swings open/closed on proximity
    const pivot = new THREE.Group();
    pivot.position.set(-(S / 2 - 10), (h - 10) / 2, 0);
    const leafW = S - 20;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, h - 10, 5.5), mainMat);
    leaf.position.set(leafW / 2, 0, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);
    // Iron reinforcement band + brass handle
    const band = new THREE.Mesh(new THREE.BoxGeometry(leafW - 2, 3.2, 6.4), ironMat);
    band.position.set(leafW / 2, 2, 0);
    pivot.add(band);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(2.1, 8, 8), goldMat);
    knob.position.set(leafW - 5, -2, 3.8);
    pivot.add(knob);
    const knobBack = new THREE.Mesh(new THREE.SphereGeometry(2.1, 8, 8), goldMat);
    knobBack.position.set(leafW - 5, -2, -3.8);
    pivot.add(knobBack);
    group.add(pivot);
    doorPivot = pivot;
  } else if (structure.kind === 'defense_spike') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(S - 8, 8, 16), structure.tier === 3 ? stoneMat : trimMat);
    plinth.position.y = 4;
    plinth.castShadow = true;
    group.add(plinth);
    const spikeMat = structure.tier === 1 ? mainMat : structure.tier === 2 ? ironMat : goldMat;
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(4.2, 26 + structure.tier * 4, 6), spikeMat);
      spike.position.set(-14 + i * 9.5, 16, 0);
      spike.rotation.x = 0.16;
      spike.castShadow = true;
      group.add(spike);
    }
  } else if (structure.kind === 'furnace') {
    // Horno de Fundición Imperial: chimenea escalonada, fuego vivo, fuelle, abrevadero y yunque en barril
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(40, 5, 34), darkStoneMat);
    plinth.position.set(0, 2.5, 0);
    plinth.receiveShadow = true;
    group.add(plinth);
    const body = new THREE.Mesh(new THREE.BoxGeometry(28, 26, 26), stoneMat);
    body.position.set(-4, 15.5, -2);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 13.5, 12, 6), darkStoneMat);
    hood.position.set(-4, 34, -2);
    hood.castShadow = true;
    group.add(hood);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.8, 17, 6), darkStoneMat);
    chimney.position.set(-4, 46, -4);
    chimney.castShadow = true;
    group.add(chimney);
    const mouthFrame = new THREE.Mesh(new THREE.BoxGeometry(16, 13, 3.5), structure.tier === 3 ? goldMat : ironMat);
    mouthFrame.position.set(-4, 12, 11.2);
    group.add(mouthFrame);
    const magmaMat = getCachedMat('furnace_glow', '#ff6b00', 0.2, 0, '#ff4500', 2.0);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(11.5, 8.5, 2), magmaMat);
    glow.position.set(-4, 11.5, 12.6);
    group.add(glow);
    flameMesh = glow;
    // Fuelle de madera lateral
    const bellows = new THREE.Mesh(new THREE.BoxGeometry(11, 5, 10), trimMat);
    bellows.position.set(-19, 13, 4);
    bellows.rotation.z = -0.25;
    group.add(bellows);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 7, 6), ironMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(-15, 12, 4);
    group.add(nozzle);
    // Barril con yunque de forja a la derecha
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6, 14, 10), mainMat);
    barrel.position.set(15, 9.5, 5);
    barrel.castShadow = true;
    group.add(barrel);
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 6), ironMat);
    anvilBase.position.set(15, 18.5, 5);
    const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(13, 4, 5.5), structure.tier === 3 ? goldMat : ironMat);
    anvilTop.position.set(15, 22, 5);
    group.add(anvilBase, anvilTop);
    // Abrevadero de agua para templar acero
    const trough = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 8), trimMat);
    trough.position.set(13, 6, -9);
    const waterMat = getCachedMat('quench_water', '#38bdf8', 0.15, 0.25, '#0284c7', 0.4);
    const water = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.2, 5.8), waterMat);
    water.position.set(13, 8.8, -9);
    group.add(trough, water);
    emberLight = new THREE.PointLight('#ff7722', 1.4 + structure.tier * 0.2, 165);
    emberLight.position.set(-4, 19, 18);
    group.add(emberLight);
  } else if (structure.kind === 'carpentry_bench') {
    // Mesa de Carpintería: banco robusto de roble, tornillo de banco, sierra manual, tablones y formones
    const top = new THREE.Mesh(new THREE.BoxGeometry(40, 5, 24), mainMat);
    top.position.y = 20;
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);
    for (const lx of [-16, 16]) {
      for (const lz of [-9, 9]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(4.6, 20, 4.6), trimMat);
        leg.position.set(lx, 10, lz);
        leg.castShadow = true;
        group.add(leg);
      }
    }
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(34, 2.5, 18), trimMat);
    shelf.position.y = 7.5;
    group.add(shelf);
    // Pila de tablones bajo la mesa
    const plankStack = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, 10), clothCreamMat);
    plankStack.position.set(-5, 10.6, 0);
    group.add(plankStack);
    // Tornillo de banco lateral
    const vise = new THREE.Mesh(new THREE.BoxGeometry(6, 7, 10), ironMat);
    vise.position.set(-21, 18, 6);
    const viseHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 12, 6), ironMat);
    viseHandle.rotation.x = Math.PI / 2;
    viseHandle.position.set(-24, 18, 6);
    group.add(vise, viseHandle);
    // Sierra de carpintero sobre el tablero
    const sawBlade = new THREE.Mesh(new THREE.BoxGeometry(16, 0.7, 3.6), ironMat);
    sawBlade.position.set(4, 23, -3);
    sawBlade.rotation.y = 0.35;
    const sawGrip = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.6, 4.2), trimMat);
    sawGrip.position.set(12, 23.8, -5.8);
    sawGrip.rotation.y = 0.35;
    group.add(sawBlade, sawGrip);
    // Tablón en proceso con escuadra
    const workBoard = new THREE.Mesh(new THREE.BoxGeometry(18, 1.8, 8), clothCreamMat);
    workBoard.position.set(-4, 23.4, 4);
    const mallet = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 6), trimMat);
    mallet.position.set(-10, 25.5, -5);
    group.add(workBoard, mallet);
  } else if (structure.kind === 'recycler') {
    // Reciclador: tolva trituradora, engranajes de hierro, manivela, conducto fundido y crisol
    const base = new THREE.Mesh(new THREE.BoxGeometry(38, 12, 28), darkStoneMat);
    base.position.y = 6;
    base.castShadow = true;
    group.add(base);
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(13, 8, 16, 4), ironMat);
    hopper.rotation.y = Math.PI / 4;
    hopper.position.set(-5, 20, -2);
    hopper.castShadow = true;
    group.add(hopper);
    // Engranajes laterales
    const gearMat = structure.tier === 3 ? goldMat : ironMat;
    const gear1 = new THREE.Mesh(new THREE.TorusGeometry(6.5, 1.6, 6, 12), gearMat);
    gear1.position.set(9, 17, 13);
    const gear2 = new THREE.Mesh(new THREE.TorusGeometry(4.5, 1.2, 6, 10), ironMat);
    gear2.position.set(16, 22, 13);
    group.add(gear1, gear2);
    // Manivela
    const crank = new THREE.Mesh(new THREE.BoxGeometry(2, 11, 2), trimMat);
    crank.position.set(9, 22, 15.5);
    group.add(crank);
    // Conducto y crisol luminoso de salida
    const chute = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), ironMat);
    chute.position.set(12, 10, 2);
    const crucible = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 4.5, 9, 8), darkStoneMat);
    crucible.position.set(16, 5.5, 2);
    const moltenMat = getCachedMat('recycler_molten', '#f59e0b', 0.2, 0.2, '#ea580c', 1.6);
    const molten = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 1.2, 8), moltenMat);
    molten.position.set(16, 9.8, 2);
    flameMesh = molten;
    group.add(chute, crucible, molten);
  } else if (structure.kind === 'repair_bench') {
    // Mesa de Compostura/Reparación: mesa de madera, piedra de afilar, soporte con pechera, mini yunque y martillo
    const top = new THREE.Mesh(new THREE.BoxGeometry(40, 4.5, 24), mainMat);
    top.position.y = 19;
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);
    for (const lx of [-16, 16]) {
      for (const lz of [-9, 9]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(4.2, 19, 4.2), trimMat);
        leg.position.set(lx, 9.5, lz);
        leg.castShadow = true;
        group.add(leg);
      }
    }
    // Soporte de armadura con peto de acero
    const standPost = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 22, 6), trimMat);
    standPost.position.set(-10, 31, -4);
    const cuirass = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 6.5), structure.tier === 3 ? goldMat : ironMat);
    cuirass.position.set(-10, 33, -4);
    cuirass.castShadow = true;
    group.add(standPost, cuirass);
    // Piedra de afilar giratoria
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 3.2, 14), stoneMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(11, 26, -3);
    wheel.castShadow = true;
    group.add(wheel);
    // Mini yunque y martillo
    const miniAnvil = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 5.5), ironMat);
    miniAnvil.position.set(4, 23.5, 5);
    const hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 10, 6), trimMat);
    hammerHandle.rotation.z = Math.PI / 2;
    hammerHandle.position.set(-5, 22.5, 6);
    const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 5), ironMat);
    hammerHead.position.set(-10, 22.8, 6);
    group.add(miniAnvil, hammerHandle, hammerHead);
  } else if (
    structure.kind === 'storage_chest' ||
    structure.kind === 'large_chest' ||
    structure.kind === 'royal_chest' ||
    structure.kind === 'storage_shelf'
  ) {
    const dyedMat = structure.dyeColor
      ? getCachedMat(`base_dye_${structure.dyeColor}`, structure.dyeColor, 0.65, 0.08)
      : null;

    if (structure.kind === 'storage_chest') {
      const bodyMat = dyedMat || mainMat;
      const lidMat = dyedMat || trimMat;
      const chestBody = new THREE.Mesh(new THREE.BoxGeometry(30, 17, 22), bodyMat);
      chestBody.position.y = 8.5;
      chestBody.castShadow = true;
      chestBody.receiveShadow = true;
      group.add(chestBody);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 30, 12, 1, false, 0, Math.PI), lidMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.y = 17;
      lid.castShadow = true;
      group.add(lid);
      const bandMat = structure.tier === 3 ? goldMat : ironMat;
      for (const bx of [-10, 10]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(3, 18, 23), bandMat);
        band.position.set(bx, 9, 0);
        group.add(band);
      }
      const lock = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.5, 2.8), goldMat);
      lock.position.set(0, 14.5, 11.5);
      group.add(lock);
    } else if (structure.kind === 'large_chest') {
      // Heavy rectangular iron-reinforced chest (30 slots)
      const bodyMat = dyedMat || mainMat;
      const chestBody = new THREE.Mesh(new THREE.BoxGeometry(38, 19, 25), bodyMat);
      chestBody.position.y = 9.5;
      chestBody.castShadow = true;
      chestBody.receiveShadow = true;
      group.add(chestBody);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(39.5, 5.5, 26.2), dyedMat || trimMat);
      lid.position.y = 21.5;
      lid.castShadow = true;
      group.add(lid);
      const cornerMat = structure.tier === 3 ? goldMat : ironMat;
      for (const cx of [-18.5, 18.5]) {
        for (const cz of [-12, 12]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(3.2, 24.5, 3.2), cornerMat);
          post.position.set(cx, 12.2, cz);
          group.add(post);
        }
      }
      for (const bx of [-10, 10]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(2.8, 25, 26.8), cornerMat);
        strap.position.set(bx, 12.5, 0);
        group.add(strap);
        const lock = new THREE.Mesh(new THREE.BoxGeometry(4.5, 5.5, 2.6), goldMat);
        lock.position.set(bx, 17, 13.6);
        group.add(lock);
      }
      // Side handles
      for (const sx of [-20, 20]) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.2, 9), cornerMat);
        handle.position.set(sx, 11, 0);
        group.add(handle);
      }
    } else if (structure.kind === 'royal_chest') {
      // Ornate imperial lacquer chest with gold dragon relief & jade tassels (40 slots)
      const lacquerMat = dyedMat || getCachedMat('royal_chest_ornate_pbr', '#7f1d1d', 0.42, 0.25, undefined, 0, 'chest_ornate');
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(38, 4.2, 26), lacquerMat);
      plinth.position.y = 2.1;
      group.add(plinth);
      for (const fx of [-17.5, 17.5]) {
        for (const fz of [-11.5, 11.5]) {
          const foot = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.5, 4.8), goldMat);
          foot.position.set(fx, 1.75, fz);
          group.add(foot);
        }
      }
      const body = new THREE.Mesh(new THREE.BoxGeometry(36, 17.5, 24), lacquerMat);
      body.position.y = 12.8;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(37.5, 5.2, 25.5), lacquerMat);
      lid.position.y = 23.8;
      lid.castShadow = true;
      group.add(lid);
      // Gold filigree trims & medallion
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(38.2, 1.8, 26.2), goldMat);
      topTrim.position.y = 21.5;
      const medallion = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 1.2, 12), goldMat);
      medallion.position.set(0, 26.6, 0);
      const relief = new THREE.Mesh(new THREE.BoxGeometry(20, 7, 1.6), goldMat);
      relief.position.set(0, 13, 12.2);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(6.5, 6.2, 2.4), goldMat);
      clasp.position.set(0, 20.5, 12.8);
      group.add(topTrim, medallion, relief, clasp);
      // Jade ornamental tassels
      for (const tx of [-9.5, 9.5]) {
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(2.6, 12.5, 1.4), clothEmeraldMat);
        ribbon.position.set(tx, 19.5, 12.5);
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.2, 6), goldMat);
        tassel.position.set(tx, 12.2, 12.6);
        group.add(ribbon, tassel);
      }
    } else {
      // storage_shelf: 3-tier tall wooden rack with crates, scrolls & dye jars (50 slots)
      const woodMat = dyedMat || mainMat;
      const frameMat = dyedMat || trimMat;
      const postPositions: Array<[number, number]> = [
        [-18.5, -7.5],
        [18.5, -7.5],
        [-18.5, 7.5],
        [18.5, 7.5],
      ];
      for (const [px, pz] of postPositions) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(3.4, 46, 3.4), frameMat);
        post.position.set(px, 23, pz);
        post.castShadow = true;
        group.add(post);
      }
      for (const sy of [7, 21, 35, 44.5]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(40, 2.4, 18), woodMat);
        shelf.position.set(0, sy, 0);
        shelf.castShadow = true;
        shelf.receiveShadow = true;
        group.add(shelf);
      }
      // Crates on bottom & middle tiers
      const crate1 = new THREE.Mesh(new THREE.BoxGeometry(11, 8, 10), woodMat);
      crate1.position.set(-10, 12.2, 0);
      const crate2 = new THREE.Mesh(new THREE.BoxGeometry(10, 7.5, 10), frameMat);
      crate2.position.set(8, 12, 0);
      const crate3 = new THREE.Mesh(new THREE.BoxGeometry(12, 7.5, 10), woodMat);
      crate3.position.set(-9, 26, 0);
      group.add(crate1, crate2, crate3);
      // Rolled scrolls & dye jars on middle & top shelves
      const scroll1 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9, 8), clothCreamMat);
      scroll1.rotation.x = Math.PI / 2;
      scroll1.position.set(4, 24.5, 0);
      const scroll2 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9, 8), clothCreamMat);
      scroll2.rotation.x = Math.PI / 2;
      scroll2.position.set(8, 24.5, 0);
      const jarRed = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 6.2, 8), clothRedMat);
      jarRed.position.set(-10, 39.2, 0);
      const jarBlueMat = getCachedMat('shelf_jar_blue', '#2563eb', 0.35, 0.1);
      const jarBlue = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, 5.8, 8), jarBlueMat);
      jarBlue.position.set(-3, 39, 1);
      const jarGreen = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 6.0, 8), clothEmeraldMat);
      jarGreen.position.set(5, 39.1, -1);
      const jarGold = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 5.5, 8), goldMat);
      jarGold.position.set(12, 38.8, 0.5);
      group.add(scroll1, scroll2, jarRed, jarBlue, jarGreen, jarGold);
    }
  } else if (structure.kind === 'campfire') {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5, 0), stoneMat);
      stone.position.set(Math.cos(ang) * 14, 3, Math.sin(ang) * 14);
      group.add(stone);
    }
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 20, 6), trimMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i * Math.PI) / 3;
      log.position.y = 4;
      group.add(log);
    }
    const fireMat = getCachedMat('campfire_flame', '#ffae00', 0.15, 0, '#ff6600', 2.0);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(7.5, 22, 6), fireMat);
    flame.position.y = 13;
    const innerMat = getCachedMat('campfire_inner', '#fef08a', 0.1, 0, '#fde047', 2.6);
    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(4.2, 13, 6), innerMat);
    innerFlame.position.y = -2.5;
    flame.add(innerFlame);
    group.add(flame);
    flameMesh = flame;
    emberLight = new THREE.PointLight('#ff9a33', 1.65, 240);
    emberLight.position.set(0, 22, 0);
    group.add(emberLight);
  } else if (structure.kind === 'workbench') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(36, 5, 24), mainMat);
    top.position.y = 20;
    top.castShadow = true;
    group.add(top);
    for (const lx of [-14, 14]) {
      for (const lz of [-9, 9]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(4.5, 20, 4.5), trimMat);
        leg.position.set(lx, 10, lz);
        leg.castShadow = true;
        group.add(leg);
      }
    }
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 6), structure.tier === 3 ? goldMat : ironMat);
    anvil.position.set(-8, 25, 0);
    group.add(anvil);
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 12, 8), clothCreamMat);
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(9, 24.5, 2);
    group.add(scroll);
  } else if (structure.kind === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(28, 8, 40), mainMat);
    frame.position.y = 6;
    frame.castShadow = true;
    group.add(frame);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(30, 18, 4), trimMat);
    headboard.position.set(0, 12, -19);
    headboard.castShadow = true;
    group.add(headboard);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 35), clothCreamMat);
    mattress.position.set(0, 12, 1);
    group.add(mattress);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(25, 5.6, 22), structure.tier === 3 ? clothEmeraldMat : clothRedMat);
    blanket.position.set(0, 12.6, 7.5);
    group.add(blanket);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 9), clothCreamMat);
    pillow.position.set(0, 15.5, -11);
    group.add(pillow);
  } else if (structure.kind === 'table') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(34, 4.5, 24), mainMat);
    top.position.y = 18;
    top.castShadow = true;
    group.add(top);
    for (const lx of [-13, 13]) {
      for (const lz of [-8.5, 8.5]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3.8, 18, 3.8), trimMat);
        leg.position.set(lx, 9, lz);
        group.add(leg);
      }
    }
    const runner = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 25), structure.tier === 3 ? goldMat : clothRedMat);
    runner.position.y = 20.5;
    group.add(runner);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 5, 8), goldMat);
    mug.position.set(7, 22.8, -2);
    group.add(mug);
  } else if (structure.kind === 'chair') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 16), mainMat);
    seat.position.y = 11;
    seat.castShadow = true;
    group.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 3), trimMat);
    back.position.set(0, 20, -6.5);
    back.castShadow = true;
    group.add(back);
    for (const lx of [-6, 6]) {
      for (const lz of [-6, 6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.5, 11, 2.5), trimMat);
        leg.position.set(lx, 5.5, lz);
        group.add(leg);
      }
    }
  } else if (structure.kind === 'torch') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.6, 30, 6), trimMat);
    pole.position.y = 15;
    pole.castShadow = true;
    group.add(pole);
    const sconce = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 2.2, 5, 6), ironMat);
    sconce.position.y = 30;
    group.add(sconce);
    const flameMat = getCachedMat('campfire_flame', '#ffae00', 0.15, 0, '#ff6600', 2.2);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(3.8, 10, 6), flameMat);
    flame.position.y = 36;
    group.add(flame);
    flameMesh = flame;
    emberLight = new THREE.PointLight('#ffaa33', 1.1, 150);
    emberLight.position.set(0, 36, 0);
    group.add(emberLight);
  } else if (structure.kind === 'rug') {
    const rugOuter = new THREE.Mesh(
      new THREE.BoxGeometry(S - 6, 1.4, S - 6),
      structure.tier === 3 ? clothEmeraldMat : clothRedMat
    );
    rugOuter.position.y = 5.6;
    rugOuter.receiveShadow = true;
    group.add(rugOuter);
    const rugInner = new THREE.Mesh(new THREE.BoxGeometry(S - 18, 1.6, S - 18), goldMat);
    rugInner.position.y = 5.7;
    group.add(rugInner);
  } else if (structure.kind === 'banner') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 52, 8), structure.tier === 3 ? goldMat : ironMat);
    pole.position.y = 26;
    pole.castShadow = true;
    group.add(pole);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 22, 6), goldMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.y = 48;
    group.add(crossbar);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(18, 26, 1.2),
      structure.tier === 3 ? clothEmeraldMat : clothRedMat
    );
    cloth.position.set(0, 35, 1.4);
    cloth.castShadow = true;
    group.add(cloth);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), goldMat);
    crest.position.set(0, 38, 2.6);
    group.add(crest);
  }

  group.position.set(structure.x, 0, structure.y);
  group.rotation.y = structure.rotation || 0;

  return {
    group,
    kind: structure.kind,
    tier: structure.tier,
    flameMesh,
    emberLight,
    doorPivot,
  };
}

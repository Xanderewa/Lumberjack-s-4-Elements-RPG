import * as THREE from 'three';
import {
  ArmorItem,
  AxeTier,
  CharacterAppearance,
  PickaxeTier,
  PlayerClass,
  SwordItem,
} from '../types';
import { MaterialLibrary } from './materials';
import { HeroTextureLibrary, createHeroTextureLibrary } from './heroTextures';
import { buildAngularToolMesh } from './heroWeapons';
import type { ArmorPieceItem, ArmorSlot } from '../equipmentData';
import {
  buildDragonKnightParts,
  buildEmeraldArcherParts,
  buildLichNecromancerParts,
  buildShadowWitchParts,
  isBespokeSkinId,
} from './heroSkinRigs';

export interface HeroRigParts {
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMount: THREE.Group;
  armorGroup: THREE.Group;
  helmetGroup: THREE.Group;
  skinAccessoryGroup: THREE.Group;
  backAccessoryGroup: THREE.Group;
  torsoColorMat: THREE.MeshStandardMaterial;
  pantsColorMat: THREE.MeshStandardMaterial;
  hairColorMat: THREE.MeshStandardMaterial;
}

/** Small faceted angular plate helper with beveled ExtrudeGeometry */
export function makeBeveledPlate(
  pts: Array<[number, number]>,
  depth: number,
  mat: THREE.Material,
  bevel = 0.014
): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 1,
  });
  geo.center();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Articulated angular armored gauntlet fist wrapping cleanly around (0, -palmDrop, 0) */
export function makeGauntletFist(
  gloveMat: THREE.Material,
  metalMat: THREE.Material,
  scale = 1
): { fist: THREE.Group; gripLocalY: number; gripLocalZ: number } {
  const fist = new THREE.Group();
  // Palm block
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.115 * scale, 0.1 * scale, 0.11 * scale), gloveMat);
  palm.castShadow = true;
  fist.add(palm);

  // Knuckle guard plate
  const knuckles = new THREE.Mesh(new THREE.BoxGeometry(0.125 * scale, 0.04 * scale, 0.048 * scale), metalMat);
  knuckles.position.set(0, -0.028 * scale, 0.044 * scale);
  fist.add(knuckles);

  // Curled fingers facing front-bottom (+Z) framing the weapon shaft hole
  const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.105 * scale, 0.06 * scale, 0.055 * scale), gloveMat);
  fingers.position.set(0, -0.045 * scale, 0.032 * scale);
  fist.add(fingers);

  // Thumb wrapping opposite side
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.04 * scale, 0.062 * scale, 0.052 * scale), gloveMat);
  thumb.position.set(-0.06 * scale, -0.015 * scale, 0.026 * scale);
  thumb.rotation.z = 0.25;
  fist.add(thumb);

  return { fist, gripLocalY: -0.01 * scale, gripLocalZ: 0.048 * scale };
}

/** Sculpted faceted head block with painted portrait front face texture (+Z) */
export function makeAngularHeadBlock(
  w: number,
  h: number,
  d: number,
  faceTex: THREE.CanvasTexture,
  skinHex: string
): THREE.Mesh {
  const sideMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    roughness: 0.68,
    metalness: 0.02,
    flatShading: true,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  // BoxGeometry materials order: +X, -X, +Y, -Y, +Z (front), -Z (back)
  const geo = new THREE.BoxGeometry(w, h, d, 2, 2, 1);
  // Subtle angular jawline taper
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y < -h * 0.25) {
      pos.setX(i, x * 0.78);
      if (z > 0) pos.setZ(i, z * 0.9);
    }
    if (y > h * 0.25 && z > 0) {
      pos.setZ(i, z * 0.94);
    }
  }
  geo.computeVertexNormals();
  const headMesh = new THREE.Mesh(geo, [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat]);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  return headMesh;
}

/**
 * Solid beveled curved shoulder pauldron arch lying in the XY plane, extruded front-to-back along Z.
 * Strictly hugs the TOP (+Y) and OUTER (sx * +X) deltoid of the arm pivot at (0,0,0).
 */
export function makeCurvedPauldronArch(
  sx: number,
  radius: number,
  thickness: number,
  depth: number,
  mat: THREE.Material,
  arcStartDeg = 112,
  arcEndDeg = -18,
  segments = 6
): THREE.Mesh {
  const outerPts: THREE.Vector2[] = [];
  const innerPts: THREE.Vector2[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const deg = arcStartDeg + (arcEndDeg - arcStartDeg) * t;
    const rad = (deg * Math.PI) / 180;
    const ro = radius + thickness;
    outerPts.push(new THREE.Vector2(sx * Math.cos(rad) * ro, Math.sin(rad) * ro));
    innerPts.push(new THREE.Vector2(sx * Math.cos(rad) * radius, Math.sin(rad) * radius));
  }
  const shape = new THREE.Shape();
  shape.moveTo(outerPts[0].x, outerPts[0].y);
  for (let i = 1; i < outerPts.length; i++) shape.lineTo(outerPts[i].x, outerPts[i].y);
  for (let i = innerPts.length - 1; i >= 0; i--) shape.lineTo(innerPts[i].x, innerPts[i].y);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  // Center extrusion front-to-back along Z ONLY (keep X/Y pinned to exact shoulder pivot!)
  geo.translate(0, 0, -depth * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Faceted steel knee poleyn */
export function makeKneeGuard(mat: THREE.Material, s = 1): THREE.Mesh {
  return makeBeveledPlate(
    [
      [0, 0.075 * s],
      [0.062 * s, 0.028 * s],
      [0.052 * s, -0.048 * s],
      [0, -0.072 * s],
      [-0.052 * s, -0.048 * s],
      [-0.062 * s, 0.028 * s],
    ],
    0.032 * s,
    mat,
    0.01 * s
  );
}

/** Heavy angular warrior boot grounded precisely at local y = bottom */
export function makeHeavyBoot(
  leatherMat: THREE.Material,
  metalMat: THREE.Material,
  soleMat: THREE.Material,
  legBottomY: number,
  wScale = 1,
  tall = false
): THREE.Group {
  const g = new THREE.Group();
  const shaftH = tall ? 0.34 : 0.28;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088 * wScale, 0.08 * wScale, shaftH, 6),
    leatherMat
  );
  shaft.position.set(0, legBottomY + shaftH * 0.5 + 0.08, 0);
  shaft.castShadow = true;
  g.add(shaft);

  // Folded leather cuff
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105 * wScale, 0.095 * wScale, 0.075, 6),
    leatherMat
  );
  cuff.position.set(0, legBottomY + shaftH + 0.06, 0);
  g.add(cuff);

  // Angular boot foot (wedge toe box + flat sole)
  const foot = makeBeveledPlate(
    [
      [-0.078 * wScale, -0.1],
      [0.078 * wScale, -0.1],
      [0.084 * wScale, 0.08],
      [0.054 * wScale, 0.145],
      [-0.054 * wScale, 0.145],
      [-0.084 * wScale, 0.08],
    ],
    0.095,
    leatherMat,
    0.01
  );
  foot.rotation.x = Math.PI / 2;
  foot.position.set(0, legBottomY + 0.068, 0.045);
  g.add(foot);

  // Thick sole sitting solidly at legBottomY
  const sole = new THREE.Mesh(
    new THREE.BoxGeometry(0.17 * wScale, 0.036, 0.255),
    soleMat
  );
  sole.position.set(0, legBottomY + 0.018, 0.04);
  sole.castShadow = true;
  g.add(sole);

  // Steel toe cap & strap buckle
  const toeCap = makeBeveledPlate(
    [
      [-0.068 * wScale, -0.028],
      [0.068 * wScale, -0.028],
      [0.048 * wScale, 0.04],
      [-0.048 * wScale, 0.04],
    ],
    0.062,
    metalMat,
    0.008
  );
  toeCap.rotation.x = Math.PI / 2;
  toeCap.position.set(0, legBottomY + 0.062, 0.135);
  g.add(toeCap);

  // Straps across shin
  for (const sy of [legBottomY + 0.14, legBottomY + 0.24]) {
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092 * wScale, 0.092 * wScale, 0.028, 6),
      soleMat
    );
    strap.position.set(0, sy, 0);
    g.add(strap);
    const bkl = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.03), metalMat);
    bkl.position.set(0.075 * wScale, sy, 0.045);
    g.add(bkl);
  }

  return g;
}

/**
 * 1. EL LEÑADOR — Guardián de las Cenizas (matching reference sheet 1797758833155_023ecedf.jpg)
 */
function buildLumberjackParts(
  appearance: CharacterAppearance,
  mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
): HeroRigParts {
  const bodyGroup = new THREE.Group();
  const skinAccessoryGroup = new THREE.Group();
  const backAccessoryGroup = new THREE.Group();
  const armorGroup = new THREE.Group();
  const helmetGroup = new THREE.Group();

  const gambesonMat = new THREE.MeshStandardMaterial({
    color: 0xd8cfc8,
    map: heroTex.ashGambeson.map,
    bumpMap: heroTex.ashGambeson.bumpMap,
    bumpScale: 0.065,
    roughness: 0.86,
    metalness: 0.04,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0xbbb0a6,
    map: heroTex.tatteredCloth.map,
    bumpMap: heroTex.tatteredCloth.bumpMap,
    bumpScale: 0.055,
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5f402a,
    map: heroTex.studdedLeather.map,
    bumpMap: heroTex.studdedLeather.bumpMap,
    bumpScale: 0.045,
    roughness: 0.72,
    metalness: 0.08,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x574333,
    map: heroTex.tatteredCloth.map,
    bumpMap: heroTex.tatteredCloth.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
  });
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0xaab4be,
    map: heroTex.forgedIron.map,
    bumpMap: heroTex.forgedIron.bumpMap,
    bumpScale: 0.06,
    roughnessMap: heroTex.forgedIron.roughnessMap,
    metalness: 0.86,
    roughness: 0.34,
    flatShading: true,
  });
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0xc28a64,
    map: heroTex.agedBronze.map,
    bumpMap: heroTex.agedBronze.bumpMap,
    bumpScale: 0.055,
    metalness: 0.78,
    roughness: 0.38,
    flatShading: true,
  });
  const darkSoleMat = new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.92 });
  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinColor || '#d4a383', roughness: 0.68 });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0x6e4a34,
    map: heroTex.darkBeard.map,
    bumpMap: heroTex.darkBeard.bumpMap,
    bumpScale: 0.05,
    roughness: 0.86,
    flatShading: true,
  });

  // Broad warrior V-tapered quilted gambeson torso (NO rounded cylinder!)
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.23, 0.6, 6),
    gambesonMat
  );
  torso.scale.set(1.12, 1.0, 0.72);
  torso.rotation.y = Math.PI / 6;
  torso.position.y = 0.94;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Chest upper yoke armor plate
  const chestPlate = makeBeveledPlate(
    [
      [-0.29, 0.16],
      [0.29, 0.16],
      [0.23, -0.14],
      [0, -0.22],
      [-0.23, -0.14],
    ],
    0.05,
    gambesonMat,
    0.018
  );
  chestPlate.position.set(0, 0.99, 0.175);
  bodyGroup.add(chestPlate);

  // Criss-cross leather chest straps with square buckle + throwing knife pouches
  for (const ang of [0.68, -0.68]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.68, 0.036), leatherMat);
    strap.position.set(0, 0.96, 0.215);
    strap.rotation.z = ang;
    strap.castShadow = true;
    bodyGroup.add(strap);
  }
  const strapBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, 0.042), ironMat);
  strapBuckle.position.set(0, 0.96, 0.235);
  bodyGroup.add(strapBuckle);

  // Diagonal throwing knife hilts on chest
  for (const [kx, ky] of [[0.09, 0.92], [0.14, 0.98]]) {
    const knife = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.14, 5), ironMat);
    knife.position.set(kx, ky, 0.235);
    knife.rotation.z = -0.7;
    bodyGroup.add(knife);
  }

  // Thick wrapped ash scarf collar with subtle warm ember glow inside!
  const scarf = makeBeveledPlate(
    [
      [-0.24, 0.09],
      [0.24, 0.09],
      [0.28, -0.04],
      [0, -0.12],
      [-0.28, -0.04],
    ],
    0.29,
    clothMat,
    0.02
  );
  scarf.position.set(0, 1.24, 0.02);
  bodyGroup.add(scarf);

  const emberGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.072, 0),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 })
  );
  emberGlow.scale.set(1.6, 0.55, 0.5);
  emberGlow.position.set(0, 1.26, 0.14);
  bodyGroup.add(emberGlow);

  // Wide double belt + heavy iron buckle + side leather pouches
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.285, 0.12, 6), leatherMat);
  belt.scale.set(1.12, 1.0, 0.78);
  belt.rotation.y = Math.PI / 6;
  belt.position.y = 0.65;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.105, 0.05), ironMat);
  buckle.position.set(0, 0.65, 0.22);
  bodyGroup.add(buckle);

  for (const sx of [-0.31, 0.31]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.12), leatherMat);
    pouch.position.set(sx, 0.57, 0.05);
    pouch.castShadow = true;
    bodyGroup.add(pouch);
  }

  // Tattered angular skirt/tassets (jagged hem matching reference!)
  const frontTabard = makeBeveledPlate(
    [
      [-0.14, 0.02],
      [0.14, 0.02],
      [0.17, -0.28],
      [0.08, -0.23],
      [0, -0.34],
      [-0.09, -0.24],
      [-0.16, -0.3],
    ],
    0.032,
    clothMat,
    0.008
  );
  frontTabard.position.set(0, 0.59, 0.21);
  frontTabard.rotation.x = -0.1;
  bodyGroup.add(frontTabard);

  const backSkirt = makeBeveledPlate(
    [
      [-0.25, 0.02],
      [0.25, 0.02],
      [0.32, -0.33],
      [0.18, -0.25],
      [0.04, -0.36],
      [-0.08, -0.26],
      [-0.22, -0.35],
      [-0.31, -0.27],
    ],
    0.036,
    clothMat,
    0.01
  );
  backSkirt.position.set(0, 0.58, -0.2);
  backSkirt.rotation.x = 0.14;
  bodyGroup.add(backSkirt);

  for (const sx of [-1, 1]) {
    const sideTasset = makeBeveledPlate(
      [
        [-0.12, 0.02],
        [0.12, 0.02],
        [0.16, -0.29],
        [0.04, -0.21],
        [-0.05, -0.31],
        [-0.15, -0.24],
      ],
      0.032,
      clothMat,
      0.008
    );
    sideTasset.rotation.y = sx * Math.PI / 2;
    sideTasset.rotation.z = sx * 0.14;
    sideTasset.position.set(sx * 0.285, 0.57, 0);
    bodyGroup.add(sideTasset);
  }

  // Backup small hatchet strapped horizontally across rear waist (exact back view detail!)
  const miniHaft = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.035), mats.woodPlank);
  miniHaft.position.set(0.14, 0.62, -0.255);
  miniHaft.rotation.z = -0.35;
  const miniBlade = makeBeveledPlate(
    [[0, -0.04], [0.12, -0.085], [0.14, 0.06], [0, 0.04]],
    0.02,
    ironMat,
    0.004
  );
  miniBlade.position.set(0.18, 0.72, -0.26);
  miniBlade.rotation.z = -0.35;
  bodyGroup.add(miniHaft, miniBlade);

  // Diagonal rear strap
  const backStrap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.034), leatherMat);
  backStrap.position.set(0, 0.96, -0.22);
  backStrap.rotation.z = -0.68;
  bodyGroup.add(backStrap);

  // Legs + hexagonal knee poleyns + heavy buckled boots grounded at y = 0
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.145, 0.62, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.32, 6), pantsMat);
  thighL.position.y = -0.16;
  thighL.castShadow = true;
  const kneeL = makeKneeGuard(ironMat, 1.0);
  kneeL.position.set(0, -0.31, 0.09);
  const bootL = makeHeavyBoot(leatherMat, ironMat, darkSoleMat, -0.62, 1.02);
  leftLeg.add(thighL, kneeL, bootL);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.145, 0.62, 0);
  const thighR = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.32, 6), pantsMat);
  thighR.position.y = -0.16;
  thighR.castShadow = true;
  const kneeR = makeKneeGuard(ironMat, 1.0);
  kneeR.position.set(0, -0.31, 0.09);
  const bootR = makeHeavyBoot(leatherMat, ironMat, darkSoleMat, -0.62, 1.02);
  rightLeg.add(thighR, kneeR, bootR);
  bodyGroup.add(rightLeg);

  // Sculpted angular warrior head + nasal helm rim + peaked ash hood + beard
  const head = new THREE.Group();
  head.position.set(0, 1.3, 0);
  const headBlock = makeAngularHeadBlock(0.32, 0.34, 0.3, heroTex.lumberFace, appearance.skinColor || '#cfa080');
  headBlock.position.set(0, 0.17, 0.02);
  head.add(headBlock);

  // Sculpted angular jaw beard recessed cleanly below nose/mustache so eyes & brows read clearly!
  const beard = makeBeveledPlate(
    [
      [-0.135, 0.03],
      [0.135, 0.03],
      [0.105, -0.095],
      [0, -0.145],
      [-0.105, -0.095],
    ],
    0.048,
    beardMat,
    0.012
  );
  beard.position.set(0, -0.015, 0.135);
  head.add(beard);

  // Steel nasal brow guard sitting snugly under hood front peak
  const browGuard = makeBeveledPlate(
    [
      [-0.165, 0.025],
      [0.165, 0.025],
      [0.09, -0.018],
      [0, -0.068],
      [-0.09, -0.018],
    ],
    0.032,
    ironMat,
    0.008
  );
  browGuard.position.set(0, 0.3, 0.165);
  head.add(browGuard);

  // Peaked angular ash cloth hood framing the face cleanly from behind
  const hoodBack = makeBeveledPlate(
    [
      [-0.22, -0.04],
      [0.22, -0.04],
      [0.23, 0.28],
      [0.0, 0.42],
      [-0.23, 0.28],
    ],
    0.31,
    clothMat,
    0.02
  );
  hoodBack.position.set(0, 0.2, -0.045);
  head.add(hoodBack);

  const hoodPoint = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.27, 4), clothMat);
  hoodPoint.rotation.x = -Math.PI * 0.42;
  hoodPoint.rotation.y = Math.PI / 4;
  hoodPoint.position.set(0, 0.37, -0.22);
  head.add(hoodPoint);

  // Angled hood brow ridge framing top forehead (zero eye occlusion!)
  const hoodBrim = makeBeveledPlate(
    [
      [-0.22, 0.02],
      [-0.17, 0.17],
      [0.0, 0.26],
      [0.17, 0.17],
      [0.22, 0.02],
      [0.17, -0.01],
      [0.0, 0.17],
      [-0.17, -0.01],
    ],
    0.055,
    clothMat,
    0.012
  );
  hoodBrim.position.set(0, 0.295, 0.15);
  head.add(hoodBrim);

  head.add(skinAccessoryGroup, helmetGroup);
  bodyGroup.add(head, backAccessoryGroup, armorGroup);

  // Arms with sleek curved layered angular pauldrons (Character's LEFT = +X = Spiked Iron; RIGHT = -X = Aged Bronze!)
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.38, 1.18, 0);

    // Solid beveled curved armor arch hugging shoulder deltoid (+Y top & sx*+X outer curve)
    const pMat = isLeft ? ironMat : bronzeMat;
    const shell = makeCurvedPauldronArch(sx, 0.085, 0.042, 0.25, pMat, 128, -18, 6);
    shell.position.set(sx * -0.035, 0.015, 0);
    arm.add(shell);

    // Lower stepped overlapping lame hugging upper arm
    const lame = makeCurvedPauldronArch(sx, 0.078, 0.03, 0.21, ironMat, 60, -40, 5);
    lame.position.set(sx * -0.015, -0.08, 0);
    arm.add(lame);

    const addArchSpike = (deg: number, rOff: number, zOff: number, radius: number, h: number, m: THREE.Material) => {
      const rad = (deg * Math.PI) / 180;
      const rr = 0.085 + 0.042 + rOff;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(radius, h, 4), m);
      sp.position.set(sx * (Math.cos(rad) * rr - 0.035), Math.sin(rad) * rr + 0.015, zOff);
      // Point outward along arch normal
      sp.rotation.z = sx * (rad - Math.PI / 2);
      arm.add(sp);
    };

    if (isLeft) {
      // 5 iconic iron conical spikes anchored cleanly INTO character's LEFT pauldron (+X, viewer's right!)
      addArchSpike(78, 0.04, 0, 0.032, 0.12, ironMat);
      addArchSpike(45, 0.04, 0, 0.034, 0.13, ironMat);
      addArchSpike(12, 0.035, 0, 0.03, 0.11, ironMat);
      addArchSpike(48, 0.03, 0.08, 0.026, 0.1, ironMat);
      addArchSpike(48, 0.03, -0.08, 0.026, 0.1, ironMat);
    } else {
      // 3 bronze/iron studs anchored cleanly INTO character's RIGHT pauldron (-X)
      addArchSpike(62, 0.02, -0.065, 0.024, 0.065, ironMat);
      addArchSpike(46, 0.02, 0, 0.024, 0.07, ironMat);
      addArchSpike(62, 0.02, 0.065, 0.024, 0.065, ironMat);
    }

    // Upper sleeve
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.086, 0.28, 6), clothMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    arm.add(upper);

    // Angular elbow cop
    const elbow = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), ironMat);
    elbow.scale.set(0.9, 0.9, 1.1);
    elbow.position.set(sx * 0.02, -0.31, -0.055);
    arm.add(elbow);

    // Heavy riveted steel vambrace/bracer
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.24, 6), ironMat);
    bracer.position.y = -0.42;
    bracer.castShadow = true;
    arm.add(bracer);

    // Leather gauntlet fist
    const { fist, gripLocalY, gripLocalZ } = makeGauntletFist(leatherMat, ironMat, 1.04);
    fist.position.set(0, -0.56, 0);
    arm.add(fist);

    return { arm, gripY: -0.56 + gripLocalY, gripZ: gripLocalZ };
  };

  const leftBuilt = buildArm(true);
  const rightBuilt = buildArm(false);
  bodyGroup.add(leftBuilt.arm, rightBuilt.arm);

  // Anatomical right-hand weapon socket locked inside the clenched fist
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, rightBuilt.gripY, rightBuilt.gripZ);
  weaponMount.rotation.x = Math.PI / 2 - 0.18;
  rightBuilt.arm.add(weaponMount);

  return {
    bodyGroup,
    head,
    leftArm: leftBuilt.arm,
    rightArm: rightBuilt.arm,
    leftLeg,
    rightLeg,
    weaponMount,
    armorGroup,
    helmetGroup,
    skinAccessoryGroup,
    backAccessoryGroup,
    torsoColorMat: gambesonMat,
    pantsColorMat: pantsMat,
    hairColorMat: beardMat,
  };
}

/**
 * 2. LA ELFA MAGA — Maestra de los Arcanos (matching reference sheet 1797758913563_c11d4101.jpg)
 */
function buildElfMageParts(
  appearance: CharacterAppearance,
  mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
): HeroRigParts {
  const bodyGroup = new THREE.Group();
  const skinAccessoryGroup = new THREE.Group();
  const backAccessoryGroup = new THREE.Group();
  const armorGroup = new THREE.Group();
  const helmetGroup = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: heroTex.elfRobe.map,
    bumpMap: heroTex.elfRobe.bumpMap,
    bumpScale: 0.055,
    roughness: 0.78,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0xd9c2ad,
    map: heroTex.elfLeather.map,
    bumpMap: heroTex.elfLeather.bumpMap,
    bumpScale: 0.05,
    roughness: 0.62,
    metalness: 0.12,
  });
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0xc29868,
    map: heroTex.agedBronze.map,
    bumpMap: heroTex.agedBronze.bumpMap,
    bumpScale: 0.045,
    metalness: 0.78,
    roughness: 0.34,
    flatShading: true,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262632, roughness: 0.86 });
  const darkSoleMat = new THREE.MeshStandardMaterial({ color: 0x231710, roughness: 0.9 });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xc4b5fd,
    emissive: 0x818cf8,
    emissiveIntensity: 1.15,
    roughness: 0.1,
    metalness: 0.15,
    clearcoat: 1.0,
    flatShading: true,
  });
  const silverHairMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    map: heroTex.silverBraid.map,
    bumpMap: heroTex.silverBraid.bumpMap,
    bumpScale: 0.04,
    roughness: 0.62,
  });
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    map: heroTex.forgedIron.map,
    bumpMap: heroTex.forgedIron.bumpMap,
    bumpScale: 0.04,
    metalness: 0.85,
    roughness: 0.3,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinColor || '#edd1c2', roughness: 0.62 });

  // Slender hourglass indigo bodice torso
  const upperTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.175, 0.36, 6),
    robeMat
  );
  upperTorso.scale.set(1.06, 1.0, 0.72);
  upperTorso.rotation.y = Math.PI / 6;
  upperTorso.position.y = 1.08;
  upperTorso.castShadow = true;
  bodyGroup.add(upperTorso);

  // Fitted leather corset waist
  const waist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.21, 0.25, 6),
    leatherMat
  );
  waist.scale.set(1.06, 1.0, 0.74);
  waist.rotation.y = Math.PI / 6;
  waist.position.y = 0.82;
  bodyGroup.add(waist);

  // Criss-cross bodice leather straps + glowing diamond keyhole chest gem
  for (const ang of [0.58, -0.58]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.028), leatherMat);
    strap.position.set(0, 1.04, 0.155);
    strap.rotation.z = ang;
    bodyGroup.add(strap);
  }
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), crystalMat);
  chestGem.scale.set(0.75, 1.2, 0.55);
  chestGem.position.set(0, 1.15, 0.168);
  bodyGroup.add(chestGem);

  // Angled double leather belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.08, 6), leatherMat);
  belt.scale.set(1.08, 1.0, 0.78);
  belt.rotation.y = Math.PI / 6;
  belt.rotation.z = -0.06;
  belt.position.y = 0.7;
  bodyGroup.add(belt);
  const bkl = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), bronzeMat);
  bkl.scale.set(1.1, 0.9, 0.45);
  bkl.position.set(0, 0.7, 0.178);
  bodyGroup.add(bkl);

  // Hanging arcane accessories on belt: purple potion vial (right), grimoire book (left), scrolls (back)
  const potionBody = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.068, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.7,
      roughness: 0.12,
      clearcoat: 1.0,
    })
  );
  potionBody.position.set(-0.22, 0.58, 0.12);
  const potionNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.05, 6), bronzeMat);
  potionNeck.position.set(-0.22, 0.65, 0.12);
  bodyGroup.add(potionBody, potionNeck);

  // Metal-bound arcane grimoire on hip
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.2, 0.155), leatherMat);
  book.position.set(0.245, 0.58, 0.06);
  book.rotation.z = -0.18;
  book.castShadow = true;
  const bookGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), crystalMat);
  bookGem.position.set(0.28, 0.58, 0.06);
  bodyGroup.add(book, bookGem);

  // Twin parchment scroll tubes on back belt
  for (const sy of [0.69, 0.635]) {
    const scroll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0xe6d5b8, roughness: 0.85 })
    );
    scroll.rotation.z = Math.PI / 2 - 0.18;
    scroll.position.set(0.08, sy, -0.195);
    bodyGroup.add(scroll);
  }

  // Multi-layered sharp pointed angular split skirt & rear coat-tails (NO tube skirt!)
  const frontPanel = makeBeveledPlate(
    [
      [-0.12, 0.02],
      [0.12, 0.02],
      [0.14, -0.34],
      [0.0, -0.52], // Sharp pointed diamond tip!
      [-0.14, -0.34],
    ],
    0.026,
    robeMat,
    0.008
  );
  frontPanel.position.set(0, 0.68, 0.17);
  frontPanel.rotation.x = -0.14;
  bodyGroup.add(frontPanel);

  for (const sx of [-1, 1]) {
    const sideWing = makeBeveledPlate(
      [
        [-0.08, 0.02],
        [0.12, 0.02],
        [0.2, -0.36],
        [0.04, -0.56],
        [-0.1, -0.28],
      ],
      0.024,
      robeMat,
      0.007
    );
    sideWing.rotation.y = sx * Math.PI / 2;
    sideWing.rotation.z = sx * 0.24;
    sideWing.position.set(sx * 0.22, 0.67, -0.02);
    bodyGroup.add(sideWing);

    // Rear forked pointed swallow-tail
    const tail = makeBeveledPlate(
      [
        [-0.12, 0.02],
        [0.12, 0.02],
        [0.16, -0.44],
        [0.04, -0.72],
        [-0.09, -0.38],
      ],
      0.026,
      robeMat,
      0.008
    );
    tail.position.set(sx * 0.1, 0.68, -0.165);
    tail.rotation.x = 0.22;
    tail.rotation.z = sx * 0.08;
    bodyGroup.add(tail);
  }

  // Slender legs + diamond steel knee guards + tall buckled brown leather boots grounded at y = 0
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.115, 0.68, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.36, 6), pantsMat);
  thighL.position.y = -0.18;
  thighL.castShadow = true;
  const kneeL = makeKneeGuard(ironMat, 0.85);
  kneeL.position.set(0, -0.33, 0.068);
  const bootL = makeHeavyBoot(leatherMat, bronzeMat, darkSoleMat, -0.68, 0.8, true);
  leftLeg.add(thighL, kneeL, bootL);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.115, 0.68, 0);
  const thighR = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.36, 6), pantsMat);
  thighR.position.y = -0.18;
  thighR.castShadow = true;
  const kneeR = makeKneeGuard(ironMat, 0.85);
  kneeR.position.set(0, -0.33, 0.068);
  const bootR = makeHeavyBoot(leatherMat, bronzeMat, darkSoleMat, -0.68, 0.8, true);
  rightLeg.add(thighR, kneeR, bootR);
  bodyGroup.add(rightLeg);

  // Slender angular elf head + pointed ears + silver braid + sharp-peaked arcane hood
  const head = new THREE.Group();
  head.position.set(0, 1.3, 0);
  const headBlock = makeAngularHeadBlock(0.28, 0.31, 0.27, heroTex.elfFace, appearance.skinColor || '#edd1c2');
  headBlock.position.set(0, 0.16, 0.02);
  head.add(headBlock);

  // Long pointed elf ears poking cleanly outside the hood!
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 4), skinMat);
    ear.position.set(sx * 0.22, 0.19, 0.0);
    ear.rotation.z = sx * -(Math.PI / 2 - 0.38);
    ear.rotation.y = sx * -0.25;
    head.add(ear);
  }

  // Sleek continuous silver braided hair resting over left shoulder (zero floating octahedrons!)
  const braidCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.11, 0.24, 0.09),
    new THREE.Vector3(0.125, 0.1, 0.14),
    new THREE.Vector3(0.14, -0.04, 0.155),
    new THREE.Vector3(0.145, -0.18, 0.13),
  ]);
  const braidTube = new THREE.Mesh(new THREE.TubeGeometry(braidCurve, 12, 0.034, 6, false), silverHairMat);
  braidTube.castShadow = true;
  head.add(braidTube);
  const braidTie = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.045, 6), bronzeMat);
  braidTie.position.set(0.145, -0.19, 0.13);
  head.add(braidTie);

  // Subtle side hair locks framing temples cleanly inside hood
  for (const sx of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.075), silverHairMat);
    lock.position.set(sx * 0.14, 0.15, 0.11);
    lock.rotation.z = sx * -0.08;
    head.add(lock);
  }

  // Sharp-pointed angular violet arcane hood recessed cleanly behind face & ears
  const hood = makeBeveledPlate(
    [
      [-0.21, -0.05],
      [0.21, -0.05],
      [0.23, 0.22],
      [0.0, 0.44],
      [-0.23, 0.22],
    ],
    0.27,
    robeMat,
    0.016
  );
  hood.position.set(0, 0.2, -0.065);
  head.add(hood);

  // Peaked swept-back hood point (matching side profile in reference!)
  const hoodTail = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.29, 4), robeMat);
  hoodTail.rotation.x = -Math.PI * 0.45;
  hoodTail.rotation.y = Math.PI / 4;
  hoodTail.position.set(0, 0.37, -0.25);
  head.add(hoodTail);

  const hoodCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), crystalMat);
  hoodCrest.scale.set(0.8, 1.3, 0.55);
  hoodCrest.position.set(0, 0.33, 0.145);
  head.add(hoodCrest);

  head.add(skinAccessoryGroup, helmetGroup);
  bodyGroup.add(head, backAccessoryGroup, armorGroup);

  // Slender arms with ornate flared bronze-leather angled pauldrons, bell sleeves & crystal bracers
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.3, 1.2, 0);

    // Sleek ornate curved winged bronze shoulder pauldron hugging arm pivot
    const wing = makeCurvedPauldronArch(sx, 0.082, 0.036, 0.21, bronzeMat, 120, -18, 5);
    wing.position.set(sx * -0.01, -0.005, 0);
    arm.add(wing);

    // Flared pointed bronze upper wing lip
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.125, 4), bronzeMat);
    tip.position.set(sx * 0.135, 0.068, 0);
    tip.rotation.z = sx * -1.22;
    arm.add(tip);

    // Arcane violet crystal inlaid directly onto the front bevel of the pauldron
    const pGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), crystalMat);
    pGem.scale.set(0.85, 1.2, 0.6);
    pGem.position.set(sx * 0.068, 0.055, 0.112);
    arm.add(pGem);

    // Flared indigo bell sleeve
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.115, 0.3, 6), robeMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    arm.add(sleeve);

    // Ornate fitted leather bracer with glowing violet crystal
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.24, 6), leatherMat);
    bracer.position.y = -0.4;
    arm.add(bracer);

    const bGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), crystalMat);
    bGem.scale.set(0.75, 1.25, 0.55);
    bGem.position.set(sx * 0.055, -0.39, 0.035);
    arm.add(bGem);

    const { fist, gripLocalY, gripLocalZ } = makeGauntletFist(darkSoleMat, bronzeMat, 0.85);
    fist.position.set(0, -0.54, 0);
    arm.add(fist);

    return { arm, gripY: -0.54 + gripLocalY, gripZ: gripLocalZ };
  };

  const leftBuilt = buildArm(true);
  const rightBuilt = buildArm(false);
  bodyGroup.add(leftBuilt.arm, rightBuilt.arm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, rightBuilt.gripY, rightBuilt.gripZ);
  weaponMount.rotation.x = Math.PI / 2 - 0.15;
  rightBuilt.arm.add(weaponMount);

  return {
    bodyGroup,
    head,
    leftArm: leftBuilt.arm,
    rightArm: rightBuilt.arm,
    leftLeg,
    rightLeg,
    weaponMount,
    armorGroup,
    helmetGroup,
    skinAccessoryGroup,
    backAccessoryGroup,
    torsoColorMat: robeMat,
    pantsColorMat: pantsMat,
    hairColorMat: silverHairMat,
  };
}

/**
 * 3. EL ENANO MINERO — Señor del Subsuelo (matching reference sheet 1797759045365_107de614.jpg)
 */
function buildDwarfMinerParts(
  appearance: CharacterAppearance,
  mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
): HeroRigParts {
  const bodyGroup = new THREE.Group();
  const skinAccessoryGroup = new THREE.Group();
  const backAccessoryGroup = new THREE.Group();
  const armorGroup = new THREE.Group();
  const helmetGroup = new THREE.Group();

  const brigandineMat = new THREE.MeshStandardMaterial({
    color: 0xe6d2be,
    map: heroTex.studdedLeather.map,
    bumpMap: heroTex.studdedLeather.bumpMap,
    bumpScale: 0.065,
    roughness: 0.72,
    metalness: 0.1,
  });
  const chainMat = new THREE.MeshPhysicalMaterial({
    color: 0xbdc7d4,
    map: heroTex.chainmail.map,
    bumpMap: heroTex.chainmail.bumpMap,
    bumpScale: 0.075,
    metalness: 0.82,
    roughness: 0.42,
  });
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x9aa4b2,
    map: heroTex.forgedIron.map,
    bumpMap: heroTex.forgedIron.bumpMap,
    bumpScale: 0.065,
    roughnessMap: heroTex.forgedIron.roughnessMap,
    metalness: 0.88,
    roughness: 0.3,
    flatShading: true,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    metalness: 0.9,
    roughness: 0.24,
    flatShading: true,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x6b5340, roughness: 0.88 });
  const darkSoleMat = new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.92 });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0xd97d42,
    map: heroTex.copperBraid.map,
    bumpMap: heroTex.copperBraid.bumpMap,
    bumpScale: 0.065,
    roughness: 0.78,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinColor || '#d89b78', roughness: 0.68 });
  const lanternGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Stocky, wide barrel chest: chainmail under-layer cleanly recessed behind studded leather brigandine
  const chainCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.3, 0.56, 6),
    chainMat
  );
  chainCore.scale.set(1.14, 1.0, 0.72);
  chainCore.rotation.y = Math.PI / 6;
  chainCore.position.y = 0.78;
  chainCore.castShadow = true;
  bodyGroup.add(chainCore);

  const cuirass = makeBeveledPlate(
    [
      [-0.32, 0.21],
      [0.32, 0.21],
      [0.31, -0.19],
      [0, -0.25],
      [-0.31, -0.19],
    ],
    0.085,
    brigandineMat,
    0.018
  );
  cuirass.position.set(0, 0.8, 0.255);
  bodyGroup.add(cuirass);

  // Criss-cross leather harness straps across chest & back
  for (const zOff of [0.31, -0.245]) {
    for (const ang of [0.72, -0.72]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.56, 0.032), brigandineMat);
      st.position.set(0, 0.8, zOff);
      st.rotation.z = ang;
      bodyGroup.add(st);
    }
  }

  // Heavy iron-buckled wide belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.365, 0.11, 6), brigandineMat);
  belt.scale.set(1.15, 1.0, 0.84);
  belt.rotation.y = Math.PI / 6;
  belt.position.y = 0.53;
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.055), ironMat);
  buckle.position.set(0, 0.53, 0.295);
  bodyGroup.add(buckle);

  // Hanging brass miner lantern (pushed cleanly outside tasset at x = -0.37) + water canteen
  const lantBody = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.14, 6), lanternGlow);
  lantBody.position.set(-0.37, 0.42, 0.21);
  const lantCap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.06, 6), brassMat);
  lantCap.position.set(-0.37, 0.51, 0.21);
  const lantBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.032, 6), brassMat);
  lantBase.position.set(-0.37, 0.34, 0.21);
  bodyGroup.add(lantBody, lantCap, lantBase);

  const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.065, 8), ironMat);
  flask.rotation.x = Math.PI / 2;
  flask.position.set(0.36, 0.43, 0.2);
  const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 6), brassMat);
  flaskNeck.position.set(0.36, 0.52, 0.2);
  bodyGroup.add(flask, flaskNeck);

  // Chainmail center apron + studded leather side tassets
  const mailSkirt = makeBeveledPlate(
    [
      [-0.14, 0.0],
      [0.14, 0.0],
      [0.15, -0.22],
      [-0.15, -0.22],
    ],
    0.03,
    chainMat,
    0.008
  );
  mailSkirt.position.set(0, 0.48, 0.255);
  bodyGroup.add(mailSkirt);

  for (const sx of [-1, 1]) {
    const tasset = makeBeveledPlate(
      [
        [-0.15, 0.02],
        [0.15, 0.02],
        [0.18, -0.25],
        [-0.14, -0.22],
      ],
      0.038,
      brigandineMat,
      0.01
    );
    tasset.position.set(sx * 0.24, 0.48, 0.21);
    tasset.rotation.y = sx * 0.42;
    tasset.rotation.x = -0.14;
    bodyGroup.add(tasset);
  }
  const backFlap = makeBeveledPlate(
    [
      [-0.31, 0.02],
      [0.31, 0.02],
      [0.35, -0.27],
      [-0.35, -0.27],
    ],
    0.042,
    brigandineMat,
    0.012
  );
  backFlap.position.set(0, 0.49, -0.255);
  backFlap.rotation.x = 0.12;
  bodyGroup.add(backFlap);

  // Compact thick dwarf legs with heavy iron knee guards & steel-toed miner boots grounded at y = 0
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.46, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.22, 6), pantsMat);
  thighL.position.y = -0.11;
  const kneeL = makeKneeGuard(ironMat, 1.15);
  kneeL.position.set(0, -0.19, 0.11);
  const bootL = makeHeavyBoot(ironMat, ironMat, darkSoleMat, -0.46, 1.24);
  leftLeg.add(thighL, kneeL, bootL);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.46, 0);
  const thighR = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.22, 6), pantsMat);
  thighR.position.y = -0.11;
  const kneeR = makeKneeGuard(ironMat, 1.15);
  kneeR.position.set(0, -0.19, 0.11);
  const bootR = makeHeavyBoot(ironMat, ironMat, darkSoleMat, -0.46, 1.24);
  rightLeg.add(thighR, kneeR, bootR);
  bodyGroup.add(rightLeg);

  // Broad dwarf head + riveted miner helmet + glowing headlamp + triple-braided copper beard below nose!
  const head = new THREE.Group();
  head.position.set(0, 1.07, 0);
  const headBlock = makeAngularHeadBlock(0.38, 0.34, 0.34, heroTex.dwarfFace, appearance.skinColor || '#d89b78');
  headBlock.position.set(0, 0.18, 0.02);
  head.add(headBlock);

  // Massive triple-braided copper-ginger beard with brass rings cascading cleanly OVER the chest cuirass!
  const centerBraid = makeBeveledPlate(
    [
      [-0.14, 0.06],
      [0.14, 0.06],
      [0.115, -0.22],
      [0, -0.37],
      [-0.115, -0.22],
    ],
    0.078,
    beardMat,
    0.016
  );
  centerBraid.position.set(0, -0.09, 0.305);
  centerBraid.rotation.x = -0.14;
  head.add(centerBraid);

  const centerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.044, 6), brassMat);
  centerRing.position.set(0, -0.26, 0.33);
  head.add(centerRing);

  for (const sx of [-1, 1]) {
    const sideBraid = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.046, 0.36, 6), beardMat);
    sideBraid.position.set(sx * 0.135, -0.11, 0.275);
    sideBraid.rotation.z = sx * -0.2;
    sideBraid.rotation.x = -0.22;
    sideBraid.castShadow = true;
    head.add(sideBraid);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.038, 6), brassMat);
    ring.position.set(sx * 0.165, -0.23, 0.305);
    head.add(ring);
  }

  // Faceted riveted iron miner helmet with central ridge & brass ear guards
  const helmDome = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.265, 0.22, 8), ironMat);
  helmDome.position.set(0, 0.4, 0.0);
  helmDome.castShadow = true;
  const helmBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.295, 0.05, 8), ironMat);
  helmBrim.position.set(0, 0.315, 0.01);
  const helmRidge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.43), ironMat);
  helmRidge.position.set(0, 0.49, 0.0);
  head.add(helmDome, helmBrim, helmRidge);

  for (const sx of [-1, 1]) {
    const earDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.042, 8), brassMat);
    earDisc.rotation.z = Math.PI / 2;
    earDisc.position.set(sx * 0.23, 0.2, 0.01);
    head.add(earDisc);
  }

  // Iconic bright brass front miner headlamp
  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.088, 8), brassMat);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 0.385, 0.245);
  const lampLens = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.025, 8), lanternGlow);
  lampLens.rotation.x = Math.PI / 2;
  lampLens.position.set(0, 0.385, 0.285);
  head.add(lampHousing, lampLens);

  head.add(skinAccessoryGroup, helmetGroup);
  bodyGroup.add(head, backAccessoryGroup, armorGroup);

  // Heavy muscular arms with sleek curved layered iron pauldrons
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.45, 0.99, 0);

    // Heavy curved layered iron dwarf pauldrons hugging the shoulder tightly
    const p1 = makeCurvedPauldronArch(sx, 0.092, 0.048, 0.27, ironMat, 128, -20, 6);
    p1.position.set(sx * -0.04, 0.02, 0);
    const p2 = makeCurvedPauldronArch(sx, 0.086, 0.034, 0.23, ironMat, 60, -40, 5);
    p2.position.set(sx * -0.018, -0.078, 0);
    arm.add(p1, p2);

    // Top short angular iron spikes anchored cleanly INTO the upper ridge of p1
    for (const sz of [-0.085, 0, 0.085]) {
      const deg = 52;
      const rad = (deg * Math.PI) / 180;
      const rr = 0.092 + 0.048 + 0.022;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.08, 4), ironMat);
      sp.position.set(sx * (Math.cos(rad) * rr - 0.04), Math.sin(rad) * rr + 0.02, sz);
      sp.rotation.z = sx * (rad - Math.PI / 2);
      arm.add(sp);
    }

    // Chainmail shoulder sleeve + thick muscular forearm
    const mailSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.2, 6), chainMat);
    mailSleeve.position.y = -0.14;
    arm.add(mailSleeve);

    const muscle = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.16, 6), skinMat);
    muscle.position.y = -0.26;
    arm.add(muscle);

    // Heavy riveted iron vambrace/bracer
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.22, 6), ironMat);
    bracer.position.y = -0.39;
    bracer.castShadow = true;
    arm.add(bracer);

    // Thick leather mining glove fist
    const { fist, gripLocalY, gripLocalZ } = makeGauntletFist(brigandineMat, ironMat, 1.15);
    fist.position.set(0, -0.53, 0);
    arm.add(fist);

    return { arm, gripY: -0.53 + gripLocalY, gripZ: gripLocalZ };
  };

  const leftBuilt = buildArm(true);
  const rightBuilt = buildArm(false);
  bodyGroup.add(leftBuilt.arm, rightBuilt.arm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, rightBuilt.gripY, rightBuilt.gripZ);
  weaponMount.rotation.x = Math.PI / 2 - 0.15;
  rightBuilt.arm.add(weaponMount);

  return {
    bodyGroup,
    head,
    leftArm: leftBuilt.arm,
    rightArm: rightBuilt.arm,
    leftLeg,
    rightLeg,
    weaponMount,
    armorGroup,
    helmetGroup,
    skinAccessoryGroup,
    backAccessoryGroup,
    torsoColorMat: brigandineMat,
    pantsColorMat: pantsMat,
    hairColorMat: beardMat,
  };
}

export interface FullHeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMount: THREE.Group;
  iceShieldMesh: THREE.Mesh;
  poisonAura: THREE.Mesh;
  slashArc: THREE.Mesh;
  whirlwindRing: THREE.Mesh;
  updateAppearance: (app: CharacterAppearance, cls: PlayerClass) => void;
  updateArmor: (armor: ArmorItem | null) => void;
  updateArmorSet?: (pieces: Partial<Record<ArmorSlot, ArmorPieceItem>>) => void;
  updateWeapon: (
    tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod',
    sword: SwordItem,
    axe: AxeTier,
    pickaxe: PickaxeTier
  ) => void;
  dispose?: () => void;
}

function applySkinOverlay(
  parts: HeroRigParts,
  sid: string,
  cls: PlayerClass,
  mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
) {
  while (parts.skinAccessoryGroup.children.length) {
    parts.skinAccessoryGroup.remove(parts.skinAccessoryGroup.children[0]);
  }
  while (parts.backAccessoryGroup.children.length) {
    parts.backAccessoryGroup.remove(parts.backAccessoryGroup.children[0]);
  }

  // Bespoke angular archetypes already include full sculpted horns, crowns, hats, quivers & cloaks!
  if (isBespokeSkinId(sid)) return;

  // Only tint non-classic skins so each base archetype retains its iconic reference sheet palette!
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0xaab4be,
    map: heroTex.forgedIron.map,
    bumpMap: heroTex.forgedIron.bumpMap,
    bumpScale: 0.05,
    metalness: 0.88,
    roughness: 0.3,
    flatShading: true,
  });

  if (sid === 'viking' || sid === 'dragon_knight') {
    parts.torsoColorMat.color.set('#b91c1c');
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.45, flatShading: true });
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.34, 5), hornMat);
      horn.position.set(sx * 0.25, 0.44, 0.02);
      horn.rotation.z = sx * -0.58;
      parts.skinAccessoryGroup.add(horn);
    }
    const cape = makeBeveledPlate(
      [[-0.28, 0.0], [0.28, 0.0], [0.34, -0.76], [0, -0.84], [-0.34, -0.76]],
      0.032,
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.86 }),
      0.008
    );
    cape.position.set(0, cls === 'dwarf' ? 0.56 : 0.72, -0.25);
    cape.rotation.x = 0.14;
    parts.backAccessoryGroup.add(cape);
  } else if (sid === 'shadow_ninja') {
    parts.torsoColorMat.color.set('#27272a');
    parts.pantsColorMat.color.set('#18181b');
    const scarf = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.09, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.42, roughness: 0.45 })
    );
    scarf.position.set(0, 0.02, 0.02);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.82, 0.045), ironMat);
    blade.position.set(0.02, 0.88, -0.26);
    blade.rotation.z = 0.52;
    parts.skinAccessoryGroup.add(scarf);
    parts.backAccessoryGroup.add(blade);
  } else if (sid === 'necromancer') {
    parts.torsoColorMat.color.set('#581c87');
    parts.pantsColorMat.color.set('#1e1b4b');
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.21, 0.08, 6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xa855f7, emissiveIntensity: 0.4, flatShading: true })
    );
    crown.position.set(0, 0.42, 0);
    parts.skinAccessoryGroup.add(crown);
  } else if (sid === 'mage_arcane') {
    parts.torsoColorMat.color.set('#2563eb');
    const cloak = makeBeveledPlate(
      [[-0.26, 0], [0.26, 0], [0.32, -0.78], [0, -0.88], [-0.32, -0.78]],
      0.032,
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.82 }),
      0.008
    );
    cloak.position.set(0, cls === 'dwarf' ? 0.56 : 0.72, -0.24);
    parts.backAccessoryGroup.add(cloak);
  } else if (sid === 'witch_shadow') {
    parts.torsoColorMat.color.set('#6b21a8');
    const hatBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.48, 0.045, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.78, flatShading: true })
    );
    hatBrim.position.set(0, 0.44, 0);
    const hatCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.52, 6),
      new THREE.MeshStandardMaterial({ color: 0x581c87, emissive: 0x9333ea, emissiveIntensity: 0.28, flatShading: true })
    );
    hatCone.position.set(0, 0.68, -0.04);
    hatCone.rotation.x = -0.18;
    parts.skinAccessoryGroup.add(hatBrim, hatCone);
  } else if (sid === 'elf') {
    parts.torsoColorMat.color.set('#15803d');
    const quiver = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.075, 0.56, 6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.86 })
    );
    quiver.position.set(-0.14, 0.92, -0.26);
    quiver.rotation.z = 0.28;
    parts.backAccessoryGroup.add(quiver);
  } else if (sid === 'paladin_solar') {
    parts.torsoColorMat.color.set('#ca8a04');
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.goldMetal);
    crest.position.set(0, 0.46, 0.2);
    const cape = makeBeveledPlate(
      [[-0.27, 0], [0.27, 0], [0.32, -0.78], [0, -0.86], [-0.32, -0.78]],
      0.03,
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.22, roughness: 0.48 }),
      0.008
    );
    cape.position.set(0, cls === 'dwarf' ? 0.56 : 0.72, -0.24);
    parts.skinAccessoryGroup.add(crest);
    parts.backAccessoryGroup.add(cape);
  } else if (sid === 'frost_pirate') {
    parts.torsoColorMat.color.set('#1e3a5f');
    const tricorn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.3, 0.14, 3),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.76, flatShading: true })
    );
    tricorn.position.set(0, 0.46, 0);
    tricorn.rotation.y = Math.PI / 6;
    parts.skinAccessoryGroup.add(tricorn);
  }
}

export function buildAngularHeroRig(
  appearance: CharacterAppearance,
  playerClass: PlayerClass,
  mats: MaterialLibrary,
  makeShadowDisc: (mats: MaterialLibrary, r: number, opacity?: number) => THREE.Mesh,
  sharedHeroTex?: HeroTextureLibrary
): FullHeroRig {
  const ownsTex = !sharedHeroTex;
  const heroTex = sharedHeroTex ?? createHeroTextureLibrary();

  const root = new THREE.Group();
  root.add(makeShadowDisc(mats, playerClass === 'dwarf' ? 0.72 : 0.66, 0.54));

  // Combat / status auras shared across all archetypes
  const iceShieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.18, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.3,
      roughness: 0.1,
      depthWrite: false,
    })
  );
  iceShieldMesh.position.y = 0.88;
  iceShieldMesh.visible = false;
  root.add(iceShieldMesh);

  const poisonAura = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.95, 0.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  poisonAura.position.y = 0.18;
  poisonAura.visible = false;
  root.add(poisonAura);

  const slashGeo = new THREE.RingGeometry(0.95, 2.08, 24, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const slashArc = new THREE.Mesh(
    slashGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.position.y = 0.88;
  slashArc.visible = false;
  root.add(slashArc);

  const whirlwindRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.14, 10, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    })
  );
  whirlwindRing.rotation.x = Math.PI / 2;
  whirlwindRing.position.y = 0.85;
  whirlwindRing.visible = false;
  root.add(whirlwindRing);

  const createPartsForClass = (cls: PlayerClass, app: CharacterAppearance): HeroRigParts => {
    const sid = app.skinId;
    if (sid === 'dragon_knight' || sid === 'viking') return buildDragonKnightParts(app, mats, heroTex);
    if (sid === 'necromancer') return buildLichNecromancerParts(app, mats, heroTex);
    if (sid === 'witch_shadow') return buildShadowWitchParts(app, mats, heroTex);
    if (sid === 'elf') return buildEmeraldArcherParts(app, mats, heroTex);
    if (cls === 'mage') return buildElfMageParts(app, mats, heroTex);
    if (cls === 'dwarf') return buildDwarfMinerParts(app, mats, heroTex);
    return buildLumberjackParts(app, mats, heroTex);
  };

  let activeClass = playerClass;
  let activeSkinId = appearance.skinId;
  let parts = createPartsForClass(activeClass, appearance);
  applySkinOverlay(parts, activeSkinId, activeClass, mats, heroTex);
  root.add(parts.bodyGroup);

  let lastArmorKey = 'none';
  let lastArmorSetKey = 'none';
  let lastWeaponKey = '';
  let currentArmor: ArmorItem | null = null;
  let currentArmorSet: Partial<Record<ArmorSlot, ArmorPieceItem>> = {};
  const limbOverlayGroups: THREE.Group[] = [];
  let currentToolArgs: {
    tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod';
    sword: SwordItem;
    axe: AxeTier;
    pickaxe: PickaxeTier;
  } | null = null;

  const clearLimbOverlays = () => {
    while (limbOverlayGroups.length) {
      const grp = limbOverlayGroups.pop()!;
      if (grp.parent) grp.parent.remove(grp);
    }
  };

  const makePieceMat = (piece: ArmorPieceItem) => {
    const isBright = piece.rarity === 'epico' || piece.rarity === 'legendario' || piece.rarity === 'supremo';
    return new THREE.MeshPhysicalMaterial({
      color: piece.primaryColor,
      map: heroTex.forgedIron.map,
      bumpMap: heroTex.forgedIron.bumpMap,
      bumpScale: 0.05,
      metalness: piece.rarity === 'comun' ? 0.42 : piece.rarity === 'supremo' ? 0.92 : 0.8,
      roughness: piece.rarity === 'comun' ? 0.58 : piece.rarity === 'supremo' ? 0.16 : 0.28,
      emissive: isBright && piece.emissiveColor ? piece.emissiveColor : '#000000',
      emissiveIntensity: piece.rarity === 'supremo' ? 0.52 : piece.rarity === 'legendario' ? 0.32 : isBright ? 0.14 : 0,
      flatShading: true,
    });
  };

  const makeTrimMat = (piece: ArmorPieceItem) =>
    new THREE.MeshStandardMaterial({
      color: piece.trimColor,
      metalness: piece.rarity === 'comun' ? 0.25 : 0.78,
      roughness: piece.rarity === 'comun' ? 0.65 : 0.26,
      emissive: piece.rarity === 'supremo' || piece.rarity === 'legendario' ? piece.emissiveColor || piece.trimColor : '#000000',
      emissiveIntensity: piece.rarity === 'supremo' ? 0.48 : piece.rarity === 'legendario' ? 0.24 : 0,
    });

  const rebuildArmorSet = (pieces: Partial<Record<ArmorSlot, ArmorPieceItem>>) => {
    clearLimbOverlays();
    while (parts.armorGroup.children.length) parts.armorGroup.remove(parts.armorGroup.children[0]);
    while (parts.helmetGroup.children.length) parts.helmetGroup.remove(parts.helmetGroup.children[0]);

    const isDwarf = activeClass === 'dwarf';
    const isMage = activeClass === 'mage';
    const torsoY = isDwarf ? 0.84 : isMage ? 1.03 : 0.96;
    const torsoW = isDwarf ? 0.36 : isMage ? 0.24 : 0.31;

    // 1. HELMET (Casco)
    if (pieces.helmet) {
      const p = pieces.helmet;
      const mat = makePieceMat(p);
      const trim = makeTrimMat(p);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.16, 6), mat);
      cap.position.set(0, isDwarf ? 0.45 : 0.4, 0.01);
      cap.castShadow = true;
      parts.helmetGroup.add(cap);
      const visor = makeBeveledPlate(
        [[-0.17, 0.04], [0.17, 0.04], [0.12, -0.05], [0, -0.09], [-0.12, -0.05]],
        0.032,
        trim,
        0.008
      );
      visor.position.set(0, isDwarf ? 0.36 : 0.31, 0.17);
      parts.helmetGroup.add(visor);

      if (p.visualStyle === 'dragon_ember') {
        for (const sx of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 5), trim);
          horn.position.set(sx * 0.2, isDwarf ? 0.56 : 0.52, -0.01);
          horn.rotation.z = sx * -0.42;
          horn.rotation.x = -0.25;
          parts.helmetGroup.add(horn);
        }
      } else if (p.visualStyle === 'dark_steel' || p.visualStyle === 'royal_bronze' || p.visualStyle === 'celestial') {
        for (const sx of [-1, 1]) {
          const wing = makeBeveledPlate(
            [[0, -0.02], [sx * 0.16, 0.14], [sx * 0.11, 0.24], [0, 0.08]],
            0.02,
            p.visualStyle === 'celestial' ? trim : mat,
            0.006
          );
          wing.position.set(sx * 0.19, isDwarf ? 0.48 : 0.43, 0.02);
          wing.rotation.y = sx * -0.35;
          parts.helmetGroup.add(wing);
        }
      }
    }

    // 2. CHEST (Pechera + Hombreras + Capa)
    if (pieces.chest) {
      const p = pieces.chest;
      const mat = makePieceMat(p);
      const trim = makeTrimMat(p);
      const plate = makeBeveledPlate(
        [
          [-torsoW * 0.72, 0.17],
          [torsoW * 0.72, 0.17],
          [torsoW * 0.8, 0.02],
          [torsoW * 0.52, -0.17],
          [0, -0.22],
          [-torsoW * 0.52, -0.17],
          [-torsoW * 0.8, 0.02],
        ],
        0.048,
        mat,
        0.012
      );
      plate.position.set(0, torsoY, isDwarf ? 0.285 : isMage ? 0.175 : 0.245);
      parts.armorGroup.add(plate);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), trim);
      core.position.set(0, torsoY + 0.02, (isDwarf ? 0.285 : isMage ? 0.175 : 0.245) + 0.036);
      parts.armorGroup.add(core);

      const shX = isDwarf ? 0.54 : isMage ? 0.36 : 0.45;
      const shY = isDwarf ? 1.15 : isMage ? 1.26 : 1.3;
      for (const sx of [-shX, shX]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.2), mat);
        sp.position.set(sx, shY - 0.06, 0);
        sp.rotation.z = sx < 0 ? 0.35 : -0.35;
        parts.armorGroup.add(sp);
        if (p.rarity === 'legendario' || p.rarity === 'supremo' || p.rarity === 'epico') {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 4), trim);
          spike.position.set(sx + (sx < 0 ? -0.05 : 0.05), shY + 0.05, 0);
          spike.rotation.z = sx < 0 ? 0.48 : -0.48;
          parts.armorGroup.add(spike);
        }
      }

      if (p.rarity === 'epico' || p.rarity === 'legendario' || p.rarity === 'supremo') {
        const capeColor =
          p.visualStyle === 'dragon_ember' ? 0x7c2d12 : p.visualStyle === 'celestial' ? 0x0369a1 : 0x78350f;
        const cape = makeBeveledPlate(
          [[-0.25, 0], [0.25, 0], [0.34, -0.78], [0, -0.88], [-0.34, -0.78]],
          0.025,
          new THREE.MeshStandardMaterial({ color: capeColor, roughness: 0.78, side: THREE.DoubleSide }),
          0.006
        );
        cape.position.set(0, isDwarf ? 0.94 : 1.18, isDwarf ? -0.29 : -0.25);
        cape.rotation.x = 0.16;
        parts.armorGroup.add(cape);
      }
    }

    // 3. GLOVES (Guantes / Guanteletes en ambos brazos)
    if (pieces.gloves) {
      const p = pieces.gloves;
      const mat = makePieceMat(p);
      const trim = makeTrimMat(p);
      for (const arm of [parts.leftArm, parts.rightArm]) {
        const og = new THREE.Group();
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.088, 0.2, 6), mat);
        cuff.position.set(0, -0.42, 0);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.05, 0.125), trim);
        rim.position.set(0, -0.52, 0.02);
        og.add(cuff, rim);
        arm.add(og);
        limbOverlayGroups.push(og);
      }
    }

    // 4. LEGS (Grebas / Musleras)
    if (pieces.legs) {
      const p = pieces.legs;
      const mat = makePieceMat(p);
      const trim = makeTrimMat(p);
      for (const leg of [parts.leftLeg, parts.rightLeg]) {
        const og = new THREE.Group();
        const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.124, 0.104, 0.26, 6), mat);
        greave.position.set(0, -0.17, 0);
        const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), trim);
        knee.position.set(0, -0.3, 0.095);
        og.add(greave, knee);
        leg.add(og);
        limbOverlayGroups.push(og);
      }
    }

    // 5. BOOTS (Botas blindadas)
    if (pieces.boots) {
      const p = pieces.boots;
      const mat = makePieceMat(p);
      const trim = makeTrimMat(p);
      for (const leg of [parts.leftLeg, parts.rightLeg]) {
        const og = new THREE.Group();
        const bootTop = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.1, 0.2, 6), mat);
        bootTop.position.set(0, -0.44, 0);
        const toe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.2), trim);
        toe.position.set(0, -0.55, 0.06);
        og.add(bootTop, toe);
        leg.add(og);
        limbOverlayGroups.push(og);
      }
    }
  };

  const rebuildArmor = (armor: ArmorItem | null) => {
    clearLimbOverlays();
    while (parts.armorGroup.children.length) parts.armorGroup.remove(parts.armorGroup.children[0]);
    while (parts.helmetGroup.children.length) parts.helmetGroup.remove(parts.helmetGroup.children[0]);
    if (!armor) return;

    const isHigh = armor.tier >= 3;
    const armorMat = new THREE.MeshPhysicalMaterial({
      color: armor.color,
      map: heroTex.forgedIron.map,
      bumpMap: heroTex.forgedIron.bumpMap,
      bumpScale: 0.05,
      metalness: armor.tier >= 2 ? 0.8 : 0.25,
      roughness: armor.tier >= 2 ? 0.28 : 0.65,
      emissive: isHigh ? armor.color : '#000000',
      emissiveIntensity: armor.tier >= 5 ? 0.42 : isHigh ? 0.16 : 0,
      flatShading: true,
    });
    const trimMat = armor.tier >= 4 ? mats.goldMetal : mats.ironMetal;
    const isDwarf = activeClass === 'dwarf';
    const isMage = activeClass === 'mage';
    const torsoY = isDwarf ? 0.82 : isMage ? 1.04 : 0.96;
    const torsoW = isDwarf ? 0.34 : isMage ? 0.22 : 0.28;

    // Subtle angular armored chest crest / overlay tabard so the class's signature sculpt always shines through!
    const crest = makeBeveledPlate(
      [
        [0, 0.11],
        [torsoW * 0.32, 0.03],
        [torsoW * 0.22, -0.09],
        [0, -0.13],
        [-torsoW * 0.22, -0.09],
        [-torsoW * 0.32, 0.03],
      ],
      0.038,
      armorMat,
      0.01
    );
    crest.position.set(0, torsoY, isDwarf ? 0.295 : isMage ? 0.175 : 0.24);
    parts.armorGroup.add(crest);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), trimMat);
    gem.position.set(0, torsoY, (isDwarf ? 0.295 : isMage ? 0.175 : 0.24) + 0.03);
    parts.armorGroup.add(gem);

    // Tier 3+ elemental shoulder spikes + cape
    if (armor.tier >= 3) {
      const shX = isDwarf ? 0.56 : isMage ? 0.38 : 0.46;
      const shY = isDwarf ? 1.16 : isMage ? 1.28 : 1.32;
      for (const sx of [-shX, shX]) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 4), trimMat);
        sp.position.set(sx, shY, 0);
        sp.rotation.z = sx < 0 ? 0.42 : -0.42;
        parts.armorGroup.add(sp);
      }

      const capeColor =
        armor.element === 'lava'
          ? 0x9a3412
          : armor.element === 'ice'
          ? 0x0369a1
          : armor.element === 'infernal'
          ? 0x581c87
          : armor.element === 'imagination'
          ? 0xc026d3
          : 0x334155;
      const cape = makeBeveledPlate(
        [[-0.24, 0], [0.24, 0], [0.33, -0.78], [0, -0.88], [-0.33, -0.78]],
        0.025,
        new THREE.MeshStandardMaterial({ color: capeColor, roughness: 0.8, side: THREE.DoubleSide }),
        0.006
      );
      cape.position.set(0, isDwarf ? 0.94 : 1.18, isDwarf ? -0.29 : -0.25);
      cape.rotation.x = 0.16;
      parts.armorGroup.add(cape);
    }

    if (armor.tier >= 4) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 4), trimMat);
      crown.position.set(0, isDwarf ? 0.57 : 0.52, 0.12);
      parts.helmetGroup.add(crown);
    }
  };

  const rig: FullHeroRig = {
    root,
    get bodyGroup() {
      return parts.bodyGroup;
    },
    get head() {
      return parts.head;
    },
    get leftArm() {
      return parts.leftArm;
    },
    get rightArm() {
      return parts.rightArm;
    },
    get leftLeg() {
      return parts.leftLeg;
    },
    get rightLeg() {
      return parts.rightLeg;
    },
    get weaponMount() {
      return parts.weaponMount;
    },
    iceShieldMesh,
    poisonAura,
    slashArc,
    whirlwindRing,
    updateAppearance(app: CharacterAppearance, cls: PlayerClass) {
      const classChanged = cls !== activeClass;
      const skinChanged = app.skinId !== activeSkinId;
      const archetypeChanged =
        isBespokeSkinId(app.skinId) ||
        isBespokeSkinId(activeSkinId);
      if (classChanged || (skinChanged && archetypeChanged)) {
        root.remove(parts.bodyGroup);
        activeClass = cls;
        activeSkinId = app.skinId;
        parts = createPartsForClass(cls, app);
        applySkinOverlay(parts, app.skinId, cls, mats, heroTex);
        root.add(parts.bodyGroup);
        // Restore armor & weapon onto new archetype sockets immediately
        lastArmorKey = 'dirty';
        lastArmorSetKey = 'dirty';
        lastWeaponKey = '';
        if (Object.keys(currentArmorSet).length > 0) rebuildArmorSet(currentArmorSet);
        else if (currentArmor) rebuildArmor(currentArmor);
        if (currentToolArgs) {
          rig.updateWeapon(
            currentToolArgs.tool,
            currentToolArgs.sword,
            currentToolArgs.axe,
            currentToolArgs.pickaxe
          );
        }
      } else if (skinChanged) {
        activeSkinId = app.skinId;
        // Restore base albedo before applying new skin tint
        parts.torsoColorMat.color.set(cls === 'dwarf' ? 0xe6d2be : cls === 'mage' ? 0xffffff : 0xd8cfc8);
        parts.pantsColorMat.color.set(cls === 'dwarf' ? 0x6b5340 : cls === 'mage' ? 0x262632 : 0x574333);
        applySkinOverlay(parts, app.skinId, cls, mats, heroTex);
      }
    },
    updateArmor(armor: ArmorItem | null) {
      if (Object.keys(currentArmorSet).length > 0) return;
      const key = armor ? armor.id : 'none';
      if (key === lastArmorKey) return;
      lastArmorKey = key;
      currentArmor = armor;
      rebuildArmor(armor);
    },
    updateArmorSet(pieces: Partial<Record<ArmorSlot, ArmorPieceItem>>) {
      const key = ['helmet', 'chest', 'gloves', 'legs', 'boots']
        .map((s) => pieces[s as ArmorSlot]?.id || '')
        .join('|');
      if (key === lastArmorSetKey) return;
      lastArmorSetKey = key;
      currentArmorSet = pieces;
      if (key === '||||') {
        clearLimbOverlays();
        lastArmorKey = 'dirty';
        rebuildArmor(currentArmor);
      } else {
        rebuildArmorSet(pieces);
      }
    },
    updateWeapon(tool, sword, axe, pickaxe) {
      currentToolArgs = { tool, sword, axe, pickaxe };
      const key = `${activeClass}_${tool}_${sword.id}_${axe.id}_${pickaxe.id}`;
      if (key === lastWeaponKey) return;
      lastWeaponKey = key;
      while (parts.weaponMount.children.length) {
        parts.weaponMount.remove(parts.weaponMount.children[0]);
      }
      parts.weaponMount.add(
        buildAngularToolMesh(tool, sword, axe, pickaxe, mats, heroTex, activeClass)
      );
      (slashArc.material as THREE.MeshBasicMaterial).color.set(
        tool === 'sword'
          ? sword.glowColor || sword.bladeColor
          : tool === 'axe'
          ? axe.bladeColor
          : '#cbd5e1'
      );
    },
    dispose() {
      if (ownsTex) heroTex.dispose();
    },
  };

  return rig;
}

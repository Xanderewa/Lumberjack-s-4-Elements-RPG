import * as THREE from 'three';
import { CharacterAppearance } from '../types';
import { MaterialLibrary } from './materials';
import { HeroTextureLibrary } from './heroTextures';
import {
  HeroRigParts,
  makeAngularHeadBlock,
  makeBeveledPlate,
  makeCurvedPauldronArch,
  makeGauntletFist,
  makeHeavyBoot,
  makeKneeGuard,
} from './heroRigBuilder';

/**
 * Bespoke angular 3D archetypes matching the attached orthographic turnaround sheets:
 *  - dragon_knight / viking  (Caballero Dragón — dark dragonscale plate, magma fissures, horned helm, crimson tattered cloak, back greatsword)
 *  - necromancer             (Nigromante Liche — jagged iron crown, hooded skull, cyan soul-eyes, exposed ribcage, tattered rune mantle, cyan lantern staff)
 *  - witch_shadow            (Bruja Sombría — pointed feathered witch hat, plum alchemy coat, chest vial bandolier, rear mortar/potions, lantern staff & violet elixir)
 *  - elf                     (Arquero Esmeralda — sharp forest ranger hood, emerald lamellar leather, quiver of arrows, recurve bow)
 */
export function isBespokeSkinId(skinId: string): boolean {
  return (
    skinId === 'dragon_knight' ||
    skinId === 'viking' ||
    skinId === 'necromancer' ||
    skinId === 'witch_shadow' ||
    skinId === 'elf'
  );
}

export function buildDragonKnightParts(
  _app: CharacterAppearance,
  _mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
): HeroRigParts {
  const bodyGroup = new THREE.Group();
  const armorGroup = new THREE.Group();
  const helmetGroup = new THREE.Group();
  const skinAccessoryGroup = new THREE.Group();
  const backAccessoryGroup = new THREE.Group();
  bodyGroup.add(armorGroup, backAccessoryGroup);

  const scalePlateMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c606a,
    map: heroTex.forgedIron.map,
    bumpMap: heroTex.forgedIron.bumpMap,
    bumpScale: 0.08,
    metalness: 0.72,
    roughness: 0.34,
    flatShading: true,
  });
  const darkIronMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b3f47,
    map: heroTex.forgedIron.map,
    bumpMap: heroTex.forgedIron.bumpMap,
    bumpScale: 0.07,
    metalness: 0.8,
    roughness: 0.32,
    flatShading: true,
  });
  const bronzeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb08256,
    metalness: 0.68,
    roughness: 0.38,
    flatShading: true,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e2a,
    map: heroTex.studdedLeather.map,
    bumpMap: heroTex.studdedLeather.bumpMap,
    bumpScale: 0.05,
    roughness: 0.78,
    flatShading: true,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x7c2824,
    map: heroTex.tatteredCloth.map,
    bumpMap: heroTex.tatteredCloth.bumpMap,
    bumpScale: 0.06,
    roughness: 0.88,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x4b515a,
    map: heroTex.chainmail.map,
    bumpMap: heroTex.chainmail.bumpMap,
    bumpScale: 0.05,
    metalness: 0.65,
    roughness: 0.52,
  });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6a24 });
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff4e1f });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0x6f5a49,
    roughness: 0.62,
    metalness: 0.18,
    flatShading: true,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.92 });

  // Grounded heavy armored legs (hip y=0.78 -> sole y=0)
  const buildLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.175, 0.78, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.102, 0.36, 6), chainMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    leg.add(thigh);

    // Armored cuisse plates
    const cuisse = makeBeveledPlate(
      [[-0.1, 0.13], [0.1, 0.13], [0.085, -0.14], [0, -0.18], [-0.085, -0.14]],
      0.04,
      scalePlateMat,
      0.01
    );
    cuisse.position.set(sx * 0.015, -0.18, 0.082);
    leg.add(cuisse);

    // Spiked knee poleyn
    const knee = makeKneeGuard(bronzeTrimMat, 1.15);
    knee.position.set(0, -0.35, 0.115);
    const kneeFin = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 4), scalePlateMat);
    kneeFin.position.set(sx * 0.11, -0.35, 0.03);
    kneeFin.rotation.z = sx * -1.15;
    leg.add(knee, kneeFin);

    const boot = makeHeavyBoot(darkIronMat, bronzeTrimMat, soleMat, -0.78, 1.08, true);
    leg.add(boot);

    // Heel spur
    const spur = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.1, 4), darkIronMat);
    spur.rotation.x = -Math.PI / 2;
    spur.position.set(0, -0.72, -0.14);
    leg.add(spur);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Pelvis & Layered Dragonscale Tassets + Tattered Crimson Skirt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.34), chainMat);
  pelvis.position.set(0, 0.84, 0);
  bodyGroup.add(pelvis);

  const frontTabard = makeBeveledPlate(
    [[-0.12, 0.16], [0.12, 0.16], [0.14, -0.22], [0.06, -0.15], [0, -0.28], [-0.07, -0.17], [-0.14, -0.24]],
    0.022,
    cloakMat,
    0.005
  );
  frontTabard.position.set(0, 0.66, 0.175);
  bodyGroup.add(frontTabard);

  for (const sx of [-1, 1]) {
    for (let layer = 0; layer < 2; layer++) {
      const tasset = makeBeveledPlate(
        [[-0.11, 0.1], [0.11, 0.1], [0.12, -0.1], [0, -0.16], [-0.12, -0.1]],
        0.028,
        layer === 0 ? scalePlateMat : darkIronMat,
        0.008
      );
      tasset.position.set(sx * (0.21 + layer * 0.02), 0.72 - layer * 0.11, 0.04);
      tasset.rotation.y = sx * 0.9;
      tasset.rotation.z = sx * 0.18;
      bodyGroup.add(tasset);
    }
  }

  // Broad Sculpted Dragonscale Torso + Magma Core Fissures
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.56, 6), scalePlateMat);
  torso.scale.set(1.12, 1.0, 0.78);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Overlapping chevron pectoral dragon plates
  for (let row = 0; row < 3; row++) {
    const w = 0.28 - row * 0.038;
    const chev = makeBeveledPlate(
      [[-w, 0.06], [0, 0.095], [w, 0.06], [w * 0.85, -0.05], [0, -0.09], [-w * 0.85, -0.05]],
      0.048,
      row === 1 ? darkIronMat : scalePlateMat,
      0.012
    );
    chev.position.set(0, 1.29 - row * 0.12, 0.195 - row * 0.012);
    bodyGroup.add(chev);
  }
  // Glowing magma cracks peeking through armor chest seams
  for (const cx of [-0.09, 0.09]) {
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.02), emberMat);
    crack.position.set(cx, 1.21, 0.228);
    crack.rotation.z = cx < 0 ? 0.36 : -0.36;
    const crack2 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.02), emberMat);
    crack2.position.set(cx * 0.9, 1.09, 0.214);
    crack2.rotation.z = cx < 0 ? 0.42 : -0.42;
    bodyGroup.add(crack, crack2);
  }

  // Leather cross-chest strap + wide buckled belt + pouch
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.56, 0.03), leatherMat);
  strap.position.set(0, 1.2, 0.238);
  strap.rotation.z = 0.62;
  const strapBack = strap.clone();
  strapBack.position.set(0, 1.2, -0.22);
  strapBack.rotation.z = -0.62;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.38), leatherMat);
  belt.position.set(0, 0.92, 0);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.045), bronzeTrimMat);
  buckle.position.set(0, 0.92, 0.195);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.11), leatherMat);
  pouch.position.set(0.28, 0.86, 0.05);
  bodyGroup.add(strap, strapBack, belt, buckle, pouch);

  // Gorger neck plate
  const gorget = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 0.14, 6), darkIronMat);
  gorget.position.set(0, 1.48, 0.01);
  bodyGroup.add(gorget);

  // Tattered Crimson Back Battle Cloak (matches sheet!)
  const cloak = makeBeveledPlate(
    [
      [-0.25, 0.05],
      [0.25, 0.05],
      [0.34, -0.58],
      [0.21, -0.82],
      [0.09, -0.68],
      [-0.02, -0.86],
      [-0.18, -0.7],
      [-0.34, -0.8],
    ],
    0.024,
    cloakMat,
    0.006
  );
  cloak.position.set(0.06, 1.38, -0.24);
  cloak.rotation.x = 0.12;
  cloak.rotation.z = 0.08;
  backAccessoryGroup.add(cloak);

  // Diagonal massive notched greatsword strapped on back!
  const backSword = new THREE.Group();
  backSword.position.set(-0.04, 1.28, -0.27);
  backSword.rotation.z = -0.62;
  const bBlade = makeBeveledPlate(
    [[-0.065, 0.08], [0.065, 0.08], [0.052, -0.82], [0, -0.98], [-0.052, -0.82]],
    0.026,
    new THREE.MeshStandardMaterial({ color: 0xaab1ba, metalness: 0.88, roughness: 0.26, flatShading: true }),
    0.005
  );
  bBlade.position.y = -0.22;
  const bGuard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.08), bronzeTrimMat);
  bGuard.position.y = -0.14;
  const bGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 6), leatherMat);
  bGrip.position.y = 0.06;
  const bPommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), bronzeTrimMat);
  bPommel.position.y = 0.26;
  backSword.add(bBlade, bGuard, bGrip, bPommel);
  backAccessoryGroup.add(backSword);

  // Horned Dragon Helm Head
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  head.add(helmetGroup, skinAccessoryGroup);

  const helmBase = makeBeveledPlate(
    [[-0.175, 0.26], [0.175, 0.26], [0.21, 0.06], [0.16, -0.18], [0, -0.26], [-0.16, -0.18], [-0.21, 0.06]],
    0.3,
    darkIronMat,
    0.018
  );
  helmBase.position.set(0, 0.14, 0);
  head.add(helmBase);

  // Central ridged crest & brow plate
  const helmCrest = makeBeveledPlate(
    [[-0.045, 0.22], [0.045, 0.22], [0.032, -0.02], [0, -0.08], [-0.032, -0.02]],
    0.35,
    scalePlateMat,
    0.01
  );
  helmCrest.position.set(0, 0.28, 0.01);
  head.add(helmCrest);

  // Faceplate slats + angry glowing red-amber visor eyes
  for (const sx of [-1, 1]) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.04), eyeGlowMat);
    visor.position.set(sx * 0.075, 0.15, 0.168);
    visor.rotation.z = sx * -0.24;
    const cheekSpike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 4), bronzeTrimMat);
    cheekSpike.position.set(sx * 0.19, 0.09, -0.04);
    cheekSpike.rotation.z = sx * -1.35;
    // Swept ridged curved dragon horns
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 5), hornMat);
    hornBase.position.set(sx * 0.17, 0.42, -0.03);
    hornBase.rotation.z = sx * -0.45;
    hornBase.rotation.x = -0.35;
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 5), hornMat);
    hornTip.position.set(sx * 0.24, 0.58, -0.11);
    hornTip.rotation.z = sx * -0.15;
    hornTip.rotation.x = -0.68;
    head.add(visor, cheekSpike, hornBase, hornTip);
  }
  bodyGroup.add(head);

  // Articulated Arms with Flared Dragon-Wing Spiked Pauldrons
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.4, 1.38, 0);

    // Dual layered curved spiked dragon pauldrons
    const upperPauldron = makeCurvedPauldronArch(sx, 0.14, 0.062, 0.34, scalePlateMat, 118, -22, 6);
    upperPauldron.position.y = 0.04;
    const lowerPauldron = makeCurvedPauldronArch(sx, 0.11, 0.048, 0.28, darkIronMat, 90, -34, 5);
    lowerPauldron.position.y = -0.08;
    const wingSpike = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.26, 4), bronzeTrimMat);
    wingSpike.position.set(sx * 0.22, 0.18, 0);
    wingSpike.rotation.z = sx * -0.92;
    const rearSpike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.18, 4), darkIronMat);
    rearSpike.position.set(sx * 0.18, 0.1, -0.12);
    rearSpike.rotation.z = sx * -1.05;
    rearSpike.rotation.x = -0.35;
    arm.add(upperPauldron, lowerPauldron, wingSpike, rearSpike);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.078, 0.3, 6), chainMat);
    upperArm.position.y = -0.18;
    arm.add(upperArm);

    const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.28, 6), scalePlateMat);
    vambrace.position.y = -0.44;
    const elbowSpike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 4), bronzeTrimMat);
    elbowSpike.position.set(sx * 0.085, -0.34, -0.04);
    elbowSpike.rotation.z = sx * -1.2;
    arm.add(vambrace, elbowSpike);

    const { fist, gripLocalY, gripLocalZ } = makeGauntletFist(darkIronMat, bronzeTrimMat, 1.08);
    fist.position.set(0, -0.59, 0);
    arm.add(fist);
    return { arm, gripY: -0.59 + gripLocalY, gripZ: gripLocalZ };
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
    torsoColorMat: scalePlateMat,
    pantsColorMat: chainMat,
    hairColorMat: hornMat,
  };
}

export function buildLichNecromancerParts(
  _app: CharacterAppearance,
  _mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
): HeroRigParts {
  const bodyGroup = new THREE.Group();
  const armorGroup = new THREE.Group();
  const helmetGroup = new THREE.Group();
  const skinAccessoryGroup = new THREE.Group();
  const backAccessoryGroup = new THREE.Group();
  bodyGroup.add(armorGroup, backAccessoryGroup);

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd6caa8,
    roughness: 0.64,
    metalness: 0.05,
    flatShading: true,
  });
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c7672,
    map: heroTex.forgedIron.map,
    bumpMap: heroTex.forgedIron.bumpMap,
    bumpScale: 0.06,
    metalness: 0.72,
    roughness: 0.38,
    flatShading: true,
  });
  const darkRobeMat = new THREE.MeshStandardMaterial({
    color: 0x454f43,
    map: heroTex.tatteredCloth.map,
    bumpMap: heroTex.tatteredCloth.bumpMap,
    bumpScale: 0.06,
    roughness: 0.86,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    color: 0x32363d,
    map: heroTex.tatteredCloth.map,
    roughness: 0.88,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x593e29, roughness: 0.84, flatShading: true });
  const soulGlowMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const soulFlameOuter = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.78 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.92 });

  // Grounded greaves & skeletal stance (hip y=0.78 -> sole y=0)
  const buildLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.155, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.36, 6), darkRobeMat);
    thigh.position.y = -0.18;
    const knee = makeKneeGuard(ironMat, 1.0);
    knee.position.set(0, -0.35, 0.095);
    const boot = makeHeavyBoot(ironMat, boneMat, soleMat, -0.78, 0.96, true);
    leg.add(thigh, knee, boot);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Tattered layered lower robes (front apron & long split sides)
  const frontRobe = makeBeveledPlate(
    [[-0.18, 0.22], [0.18, 0.22], [0.22, -0.24], [0.12, -0.4], [0, -0.32], [-0.1, -0.42], [-0.21, -0.22]],
    0.022,
    darkRobeMat,
    0.004
  );
  frontRobe.position.set(0, 0.65, 0.15);
  bodyGroup.add(frontRobe);

  // Torso core + exposed bone ribcage armor!
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.56, 6), hoodMat);
  torso.scale.set(1.06, 1.0, 0.76);
  torso.position.set(0, 1.16, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Sculpted spine sternum & 4 curved bone ribs across chest
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.045), boneMat);
  sternum.position.set(0, 1.18, 0.185);
  bodyGroup.add(sternum);
  for (let r = 0; r < 4; r++) {
    for (const sx of [-1, 1]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14 - r * 0.012, 0.03, 0.052), boneMat);
      rib.position.set(sx * (0.09 - r * 0.006), 1.31 - r * 0.075, 0.17);
      rib.rotation.z = sx * -0.18;
      rib.rotation.y = sx * -0.32;
      bodyGroup.add(rib);
    }
  }

  // Iron collar chain & belt with rolled scrolls
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.3), leatherMat);
  belt.position.set(0, 0.91, 0);
  const scroll1 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 6), boneMat);
  scroll1.position.set(-0.2, 0.84, 0.12);
  scroll1.rotation.z = 0.5;
  const scroll2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), boneMat);
  scroll2.position.set(-0.14, 0.79, 0.16);
  scroll2.rotation.z = 0.25;
  const chainDrop = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.025), ironMat);
  chainDrop.position.set(0.07, 0.74, 0.165);
  bodyGroup.add(belt, scroll1, scroll2, chainDrop);

  // Tattered Back Runic Lich Cloak (matches sheet!)
  const cloak = makeBeveledPlate(
    [
      [-0.27, 0.08],
      [0.27, 0.08],
      [0.39, -0.58],
      [0.26, -0.92],
      [0.11, -0.74],
      [-0.02, -0.96],
      [-0.18, -0.72],
      [-0.38, -0.88],
    ],
    0.024,
    hoodMat,
    0.005
  );
  cloak.position.set(0, 1.38, -0.22);
  cloak.rotation.x = 0.12;
  backAccessoryGroup.add(cloak);
  // Subtle glowing cyan rune strips along cloak edges
  for (const sx of [-1, 1]) {
    const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.56, 0.012), soulGlowMat);
    runeStrip.position.set(sx * 0.24, 1.0, -0.255);
    runeStrip.rotation.z = sx * -0.14;
    backAccessoryGroup.add(runeStrip);
  }

  // Open-front Hooded Skull + Jagged 5-Spike Iron Crown + Glowing Cyan Eyes
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  head.add(helmetGroup, skinAccessoryGroup);

  // Open-front hood cavity: back shell + top drape + side cowls framing the skull cleanly
  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.22), hoodMat);
  hoodBack.position.set(0, 0.17, -0.09);
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.34), hoodMat);
  hoodTop.position.set(0, 0.33, 0.0);
  for (const sx of [-1, 1]) {
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.24), hoodMat);
    cowl.position.set(sx * 0.16, 0.16, 0.04);
    head.add(cowl);
  }
  head.add(hoodBack, hoodTop);

  // Sculpted angular bone skull with cheekbones & dark recessed sockets
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.22), boneMat);
  skull.position.set(0, 0.18, 0.055);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.16), boneMat);
  jaw.position.set(0, 0.04, 0.07);
  const noseHole = new THREE.Mesh(
    new THREE.ConeGeometry(0.025, 0.055, 3),
    new THREE.MeshBasicMaterial({ color: 0x090b10 })
  );
  noseHole.position.set(0, 0.135, 0.165);
  head.add(skull, jaw, noseHole);

  for (const sx of [-1, 1]) {
    const socket = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.06, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x05080d })
    );
    socket.position.set(sx * 0.058, 0.195, 0.158);
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), soulGlowMat);
    eye.position.set(sx * 0.058, 0.195, 0.175);
    head.add(socket, eye);
  }

  // Jagged Iron Crown
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.06, 6), ironMat);
  crownBand.position.set(0, 0.36, 0.02);
  head.add(crownBand);
  for (let i = 0; i < 5; i++) {
    const ang = -1.1 + i * 0.55;
    const h = i === 2 ? 0.22 : i === 1 || i === 3 ? 0.16 : 0.12;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032, h, 4), ironMat);
    sp.position.set(Math.sin(ang) * 0.17, 0.38 + h * 0.44, Math.cos(ang) * 0.15 + 0.01);
    head.add(sp);
  }
  bodyGroup.add(head);

  // Arms with Spiked Iron Pauldrons, Skeletal Upper Arms & Cyan Soul-Lantern Staff in Left Hand!
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.34, 1.38, 0);

    const pauldron = makeCurvedPauldronArch(sx, 0.125, 0.055, 0.3, ironMat, 112, -20, 5);
    pauldron.position.y = 0.04;
    arm.add(pauldron);
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18 + (k === 1 ? 0.07 : 0), 4), boneMat);
      sp.position.set(sx * (0.1 + k * 0.06), 0.18 - k * 0.03, (k - 1) * 0.05);
      sp.rotation.z = sx * (-0.35 - k * 0.22);
      arm.add(sp);
    }

    const humerus = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.3, 5), boneMat);
    humerus.position.y = -0.18;
    const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.25, 6), ironMat);
    vambrace.position.y = -0.42;
    arm.add(humerus, vambrace);

    const { fist, gripLocalY, gripLocalZ } = makeGauntletFist(boneMat, ironMat, 0.96);
    fist.position.set(0, -0.56, 0);
    arm.add(fist);
    return { arm, gripY: -0.56 + gripLocalY, gripZ: gripLocalZ };
  };

  const leftBuilt = buildArm(true);
  const rightBuilt = buildArm(false);

  // Iconic Cyan Soul-Flame Lantern Cage Staff held firmly in LEFT hand (sized cleanly inside showcase frame!)
  const staff = new THREE.Group();
  staff.position.set(0.03, leftBuilt.gripY, leftBuilt.gripZ + 0.03);
  staff.rotation.z = -0.18;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.56, 6), boneMat);
  shaft.position.y = 0.08;
  const cageBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.08, 6), ironMat);
  cageBase.position.y = 0.84;
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.02), ironMat);
    bar.position.set(Math.cos(a) * 0.095, 0.99, Math.sin(a) * 0.095);
    const prong = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.13, 4), ironMat);
    prong.position.set(Math.cos(a) * 0.11, 1.15, Math.sin(a) * 0.11);
    staff.add(bar, prong);
  }
  const soulCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), soulGlowMat);
  soulCore.position.y = 0.99;
  const soulFlame = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.24, 5), soulFlameOuter);
  soulFlame.position.y = 1.15;
  staff.add(shaft, cageBase, soulCore, soulFlame);
  leftBuilt.arm.add(staff);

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
    torsoColorMat: darkRobeMat,
    pantsColorMat: hoodMat,
    hairColorMat: boneMat,
  };
}

export function buildShadowWitchParts(
  _app: CharacterAppearance,
  _mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
): HeroRigParts {
  const bodyGroup = new THREE.Group();
  const armorGroup = new THREE.Group();
  const helmetGroup = new THREE.Group();
  const skinAccessoryGroup = new THREE.Group();
  const backAccessoryGroup = new THREE.Group();
  bodyGroup.add(armorGroup, backAccessoryGroup);

  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x523952,
    map: heroTex.elfRobe.map,
    bumpMap: heroTex.elfRobe.bumpMap,
    bumpScale: 0.04,
    roughness: 0.76,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const darkPlumMat = new THREE.MeshStandardMaterial({ color: 0x362438, roughness: 0.82, flatShading: true });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e2a,
    map: heroTex.studdedLeather.map,
    roughness: 0.78,
    flatShading: true,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x7a6552,
    map: heroTex.agedBronze.map,
    metalness: 0.58,
    roughness: 0.44,
    flatShading: true,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1820, roughness: 0.8, flatShading: true });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x2b2328, roughness: 0.86, flatShading: true });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3e28, map: heroTex.runeWood.map, roughness: 0.85 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1b1514, roughness: 0.92 });
  const vialViolet = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const vialAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const vialGreen = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  // Grounded slender buckled boots
  const buildLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.13, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.36, 6), leatherMat);
    thigh.position.y = -0.18;
    const boot = makeHeavyBoot(leatherMat, bronzeMat, soleMat, -0.78, 0.86, true);
    leg.add(thigh, boot);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Split Flared Alchemy Coat Skirt (front sides & back tail!)
  for (const sx of [-1, 1]) {
    const panel = makeBeveledPlate(
      [[0, 0.24], [sx * 0.22, 0.24], [sx * 0.28, -0.26], [sx * 0.12, -0.4], [0, -0.16]],
      0.02,
      coatMat,
      0.005
    );
    panel.position.set(sx * 0.08, 0.68, 0.09);
    panel.rotation.y = sx * -0.42;
    bodyGroup.add(panel);
  }
  const backCoat = makeBeveledPlate(
    [[-0.22, 0.26], [0.22, 0.26], [0.3, -0.34], [0.16, -0.46], [0, -0.26], [-0.16, -0.46], [-0.3, -0.34]],
    0.02,
    coatMat,
    0.005
  );
  backCoat.position.set(0, 0.68, -0.14);
  bodyGroup.add(backCoat);

  // Torso + High Collar + Chest Alchemy Vial Bandolier!
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.165, 0.52, 6), coatMat);
  torso.scale.set(1.06, 1.0, 0.78);
  torso.position.set(0, 1.15, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.15, 6, 1, true, Math.PI * 0.2, Math.PI * 1.6), darkPlumMat);
  collar.position.set(0, 1.44, -0.02);
  bodyGroup.add(collar);

  // Diagonal chest leather strap with 3 glowing potion vials (amber, violet, green)
  const bandolier = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.5, 0.026), leatherMat);
  bandolier.position.set(0, 1.16, 0.175);
  bandolier.rotation.z = 0.62;
  bodyGroup.add(bandolier);
  const vialMats = [vialAmber, vialViolet, vialGreen];
  vialMats.forEach((vm, idx) => {
    const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.095, 6), vm);
    vial.position.set(-0.065 + idx * 0.06, 1.11 + idx * 0.04, 0.195);
    vial.rotation.z = 0.52;
    bodyGroup.add(vial);
  });

  // Hip belt, satchel, mortar & rear potions!
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.075, 0.29), leatherMat);
  belt.position.set(0, 0.92, 0);
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.12), leatherMat);
  satchel.position.set(-0.23, 0.85, 0.06);
  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.042, 0.11, 6), bronzeMat);
  mortar.position.set(0.23, 0.86, 0.08);
  const backScroll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0xc8b28d, roughness: 0.85 }));
  backScroll.rotation.z = Math.PI / 2 - 0.35;
  backScroll.position.set(0, 1.0, -0.18);
  const backFlask1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), vialAmber);
  backFlask1.position.set(-0.12, 0.86, -0.18);
  const backFlask2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), vialViolet);
  backFlask2.position.set(-0.02, 0.85, -0.2);
  bodyGroup.add(belt, satchel, mortar, backScroll, backFlask1, backFlask2);

  // Fierce Dark-Haired Witch Face + Raven Locks & Side Braid + Pointed Feathered Witch Hat
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  head.add(helmetGroup, skinAccessoryGroup);
  const headBlock = makeAngularHeadBlock(0.26, 0.28, 0.24, heroTex.elfFace, '#e8c4ad');
  headBlock.position.set(0, 0.1, 0);
  // Cover pale elf side hair with dark raven hair cap, side locks & angled bangs
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.29, 0.12), hairMat);
  hairBack.position.set(0, 0.11, -0.09);
  const hairL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.22), hairMat);
  hairL.position.set(-0.128, 0.1, 0.01);
  const hairR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.22), hairMat);
  hairR.position.set(0.128, 0.1, 0.01);
  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 0.06), hairMat);
  bangs.position.set(0, 0.22, 0.11);
  const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.44, 5), hairMat);
  braid.position.set(0.11, -0.08, 0.04);
  braid.rotation.z = 0.16;
  head.add(headBlock, hairBack, hairL, hairR, bangs, braid);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.038, 8), hatMat);
  hatBrim.position.set(0, 0.26, 0);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.065, 7), leatherMat);
  hatBand.position.set(0, 0.3, 0);
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), bronzeMat);
  buckle.position.set(0, 0.31, 0.21);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.44, 6), hatMat);
  hatCone.position.set(0, 0.5, -0.05);
  hatCone.rotation.x = -0.24;
  const feather = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.24, 0.075), darkPlumMat);
  feather.position.set(0.19, 0.42, -0.03);
  feather.rotation.z = -0.35;
  head.add(hatBrim, hatBand, buckle, hatCone, feather);
  bodyGroup.add(head);

  // Arms with Engraved Bronze Pauldrons + Hanging Lantern Staff (Left Hand) & Combat Tool/Flask (Right Hand)
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.29, 1.36, 0);

    const pauldron = makeCurvedPauldronArch(sx, 0.105, 0.045, 0.26, bronzeMat, 110, -22, 5);
    pauldron.position.y = 0.02;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.3, 6), coatMat);
    sleeve.position.y = -0.17;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.24, 6), bronzeMat);
    bracer.position.y = -0.41;
    arm.add(pauldron, sleeve, bracer);

    const { fist, gripLocalY, gripLocalZ } = makeGauntletFist(leatherMat, bronzeMat, 0.92);
    fist.position.set(0, -0.54, 0);
    arm.add(fist);
    return { arm, gripY: -0.54 + gripLocalY, gripZ: gripLocalZ };
  };

  const leftBuilt = buildArm(true);
  const rightBuilt = buildArm(false);

  // Crooked gnarled wood staff with warm amber hanging lantern visible below the hat brim on LEFT hand
  const staff = new THREE.Group();
  staff.position.set(0.04, leftBuilt.gripY, leftBuilt.gripZ + 0.03);
  staff.rotation.z = -0.18;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.58, 6), woodMat);
  shaft.position.y = 0.08;
  const crook = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.045), woodMat);
  crook.position.set(0.06, 0.88, 0);
  crook.rotation.z = -0.7;
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.04), woodMat);
  hook.position.set(0.16, 0.96, 0);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), vialAmber);
  lantern.position.set(0.22, 0.82, 0);
  staff.add(shaft, crook, hook, lantern);
  leftBuilt.arm.add(staff);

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
    torsoColorMat: coatMat,
    pantsColorMat: darkPlumMat,
    hairColorMat: hairMat,
  };
}

export function buildEmeraldArcherParts(
  _app: CharacterAppearance,
  _mats: MaterialLibrary,
  heroTex: HeroTextureLibrary
): HeroRigParts {
  const bodyGroup = new THREE.Group();
  const armorGroup = new THREE.Group();
  const helmetGroup = new THREE.Group();
  const skinAccessoryGroup = new THREE.Group();
  const backAccessoryGroup = new THREE.Group();
  bodyGroup.add(armorGroup, backAccessoryGroup);

  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x1d5b37,
    map: heroTex.elfRobe.map,
    bumpMap: heroTex.elfRobe.bumpMap,
    bumpScale: 0.045,
    roughness: 0.8,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const forestTrimMat = new THREE.MeshStandardMaterial({ color: 0x143822, roughness: 0.86, flatShading: true });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x624228,
    map: heroTex.studdedLeather.map,
    bumpMap: heroTex.studdedLeather.bumpMap,
    bumpScale: 0.04,
    roughness: 0.78,
    flatShading: true,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.76, roughness: 0.34, flatShading: true });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6d4a2b, map: heroTex.runeWood.map, roughness: 0.8 });
  const emeraldGlow = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x18130f, roughness: 0.92 });

  const buildLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.145, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.36, 6), forestTrimMat);
    thigh.position.y = -0.18;
    const knee = makeKneeGuard(leatherMat, 0.95);
    knee.position.set(0, -0.35, 0.095);
    const boot = makeHeavyBoot(leatherMat, silverMat, soleMat, -0.78, 0.92, true);
    leg.add(thigh, knee, boot);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Split Ranger Tunic Tails
  const frontSkirt = makeBeveledPlate(
    [[-0.17, 0.2], [0.17, 0.2], [0.22, -0.22], [0, -0.36], [-0.22, -0.22]],
    0.022,
    emeraldMat,
    0.005
  );
  frontSkirt.position.set(0, 0.68, 0.13);
  bodyGroup.add(frontSkirt);

  // Torso + Lamellar Bark-Leather Ranger Vest + Silver Clasp
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.54, 6), emeraldMat);
  torso.scale.set(1.06, 1.0, 0.76);
  torso.position.set(0, 1.16, 0);
  torso.castShadow = true;
  const vest = makeBeveledPlate(
    [[-0.22, 0.22], [0.22, 0.22], [0.19, -0.22], [0, -0.28], [-0.19, -0.22]],
    0.04,
    leatherMat,
    0.01
  );
  vest.position.set(0, 1.17, 0.17);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.54, 0.026), leatherMat);
  strap.position.set(0, 1.18, 0.2);
  strap.rotation.z = -0.58;
  const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), silverMat);
  clasp.position.set(0, 1.38, 0.21);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.3), leatherMat);
  belt.position.set(0, 0.92, 0);
  bodyGroup.add(torso, vest, strap, clasp, belt);

  // Forest Ranger Cloak + Quiver bristling with fletched emerald arrows!
  const cloak = makeBeveledPlate(
    [[-0.26, 0.06], [0.26, 0.06], [0.34, -0.68], [0.12, -0.86], [-0.06, -0.74], [-0.34, -0.82]],
    0.022,
    emeraldMat,
    0.005
  );
  cloak.position.set(0, 1.38, -0.22);
  cloak.rotation.x = 0.12;
  backAccessoryGroup.add(cloak);

  const quiver = new THREE.Group();
  quiver.position.set(-0.14, 1.24, -0.25);
  quiver.rotation.z = 0.38;
  const qTube = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.062, 0.56, 6), leatherMat);
  quiver.add(qTube);
  for (let i = 0; i < 4; i++) {
    const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.14, 4), emeraldGlow);
    fletch.position.set(-0.04 + (i % 2) * 0.08, 0.34 + (i > 1 ? 0.04 : 0), i > 1 ? 0.03 : -0.02);
    quiver.add(fletch);
  }
  backAccessoryGroup.add(quiver);

  // Open-Front Peaked Emerald Ranger Hood (frames the face cleanly instead of covering it!)
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  head.add(helmetGroup, skinAccessoryGroup);
  const headBlock = makeAngularHeadBlock(0.26, 0.28, 0.24, heroTex.elfFace, '#e5bfa4');
  headBlock.position.set(0, 0.1, 0.015);
  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.22), emeraldMat);
  hoodBack.position.set(0, 0.15, -0.09);
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.34), emeraldMat);
  hoodTop.position.set(0, 0.295, 0.01);
  const hoodTrim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.04), forestTrimMat);
  hoodTrim.position.set(0, 0.275, 0.185);
  for (const sx of [-1, 1]) {
    const sideCowl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.24), emeraldMat);
    sideCowl.position.set(sx * 0.155, 0.135, 0.045);
    head.add(sideCowl);
  }
  const hoodPeak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 5), emeraldMat);
  hoodPeak.position.set(0, 0.28, -0.18);
  hoodPeak.rotation.x = -0.95;
  head.add(headBlock, hoodBack, hoodTop, hoodTrim, hoodPeak);
  bodyGroup.add(head);

  // Arms + Sculpted Angular Recurve Emerald Bow in Left Hand!
  const buildArm = (isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const arm = new THREE.Group();
    arm.position.set(sx * 0.31, 1.37, 0);

    const pauldron = makeCurvedPauldronArch(sx, 0.11, 0.048, 0.28, leatherMat, 108, -22, 5);
    pauldron.position.y = 0.02;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.3, 6), emeraldMat);
    sleeve.position.y = -0.17;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.25, 6), leatherMat);
    bracer.position.y = -0.42;
    arm.add(pauldron, sleeve, bracer);

    const { fist, gripLocalY, gripLocalZ } = makeGauntletFist(leatherMat, silverMat, 0.94);
    fist.position.set(0, -0.55, 0);
    arm.add(fist);
    return { arm, gripY: -0.55 + gripLocalY, gripZ: gripLocalZ };
  };

  const leftBuilt = buildArm(true);
  const rightBuilt = buildArm(false);

  // Angular recurve forest bow held in LEFT hand
  const bow = new THREE.Group();
  bow.position.set(0, leftBuilt.gripY, leftBuilt.gripZ + 0.06);
  const riser = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.28, 0.056), leatherMat);
  const upperLimb = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.46, 0.045), woodMat);
  upperLimb.position.set(0, 0.33, -0.09);
  upperLimb.rotation.x = 0.42;
  const lowerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.46, 0.045), woodMat);
  lowerLimb.position.set(0, -0.33, -0.09);
  lowerLimb.rotation.x = -0.42;
  const upperGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), emeraldGlow);
  upperGem.position.set(0, 0.54, -0.19);
  const lowerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), emeraldGlow);
  lowerGem.position.set(0, -0.54, -0.19);
  const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.06, 4), silverMat);
  bowString.position.set(0, 0, -0.2);
  bow.add(riser, upperLimb, lowerLimb, upperGem, lowerGem, bowString);
  leftBuilt.arm.add(bow);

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
    torsoColorMat: emeraldMat,
    pantsColorMat: forestTrimMat,
    hairColorMat: leatherMat,
  };
}

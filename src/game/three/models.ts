import * as THREE from 'three';
import {
  ArmorItem,
  CharacterAppearance,
  DungeonPortal,
  EnemyConfig,
  NpcEntity,
  OreVeinEntity,
  PlayerClass,
  PowerUpType,
  SwordItem,
  AxeTier,
  PickaxeTier,
} from '../types';
import { InfernalStructure } from '../infernalChunks';
import { ShyProp } from '../shyWuZar';
import { MaterialLibrary } from './materials';
import { TextureLibrary } from './textures';
import { buildAngularHeroRig } from './heroRigBuilder';

// 1 tile (48px) = 2.0 3D world meters
export const PX_TO_3D = 2.0 / 48.0;

export function toWorld3D(px: number, py: number, worldHalfPx: number): [number, number] {
  return [(px - worldHalfPx) * PX_TO_3D, (py - worldHalfPx) * PX_TO_3D];
}

function makeShadowDisc(mats: MaterialLibrary, radius: number, opacity = 0.52): THREE.Mesh {
  const mat = mats.contactShadow.clone();
  mat.opacity = opacity;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.025;
  disc.renderOrder = 1;
  return disc;
}

import type { ArmorPieceItem, ArmorSlot } from '../equipmentData';

export interface HeroRig {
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

export function buildToolMesh(
  tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod',
  sword: SwordItem,
  axe: AxeTier,
  pickaxe: PickaxeTier,
  mats: MaterialLibrary
): THREE.Group {
  const g = new THREE.Group();

  if (tool === 'sword') {
    const hiltMat = new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.85, metalness: 0.1 });
    const guardMat = new THREE.MeshPhysicalMaterial({
      color: sword.color,
      metalness: 0.85,
      roughness: 0.25,
      clearcoat: 0.4,
    });
    const isGemTier = sword.tier >= 6 || Boolean(sword.isLegendary);
    const bladeMat = new THREE.MeshPhysicalMaterial({
      color: sword.bladeColor,
      emissive: isGemTier ? sword.glowColor || sword.bladeColor : '#000000',
      emissiveIntensity: sword.isLegendary ? 0.95 : isGemTier ? 0.35 + (sword.tier - 5) * 0.08 : 0,
      metalness: sword.tier <= 1 ? 0.15 : 0.9,
      roughness: sword.tier <= 1 ? 0.7 : 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    });

    // Pommel
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), guardMat);
    pommel.position.set(0, -0.05, 0);
    g.add(pommel);

    // Handle grip
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.28, 8), hiltMat);
    handle.position.set(0, 0.1, 0);
    g.add(handle);

    // Crossguard
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.09), guardMat);
    guard.position.set(0, 0.25, 0);
    g.add(guard);

    // Tapered extruded diamond-cross-section blade
    const bladeLen = 0.78 + Math.min(0.3, sword.tier * 0.03);
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.075, 0);
    bladeShape.lineTo(0.075, 0);
    bladeShape.lineTo(0.055, bladeLen * 0.82);
    bladeShape.lineTo(0, bladeLen);
    bladeShape.lineTo(-0.055, bladeLen * 0.82);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    bladeGeo.center();
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(0, 0.27 + bladeLen * 0.5, 0);
    blade.castShadow = true;
    g.add(blade);

    // Tier 5+ glowing core gem in crossguard + legendary aura halo
    if (sword.tier >= 5 || sword.isLegendary) {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(sword.isLegendary ? 0.08 : 0.055, 0),
        mats.createOreCrystalMaterial(sword.glowColor || sword.bladeColor, sword.isLegendary ? 1.4 : 0.8)
      );
      gem.position.set(0, 0.25, 0.05);
      g.add(gem);
    }
    if (sword.isLegendary) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.018, 6, 18),
        new THREE.MeshBasicMaterial({ color: sword.glowColor || sword.bladeColor, transparent: true, opacity: 0.78 })
      );
      halo.position.set(0, 0.65, 0);
      halo.rotation.x = Math.PI / 2;
      g.add(halo);
    }
  } else if (tool === 'axe') {
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x7c4e26, roughness: 0.85 });
    const headMat = new THREE.MeshPhysicalMaterial({
      color: axe.bladeColor,
      metalness: 0.85,
      roughness: 0.26,
      emissive: axe.id >= 3 ? axe.color : '#000000',
      emissiveIntensity: axe.id >= 3 ? 0.4 : 0,
      clearcoat: 0.4,
    });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.96, 8), shaftMat);
    shaft.position.set(0, 0.42, 0);
    shaft.castShadow = true;
    g.add(shaft);

    // Axe socket collar
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.12), headMat);
    collar.position.set(0, 0.78, 0);
    g.add(collar);

    // Curved axe blade (ExtrudeGeometry)
    const shape = new THREE.Shape();
    shape.moveTo(0.04, -0.09);
    shape.quadraticCurveTo(0.28, -0.18, 0.34, -0.26);
    shape.quadraticCurveTo(0.42, 0, 0.34, 0.26);
    shape.quadraticCurveTo(0.26, 0.16, 0.04, 0.09);
    shape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    const blade = new THREE.Mesh(bladeGeo, headMat);
    blade.position.set(0, 0.78, -0.015);
    blade.castShadow = true;
    g.add(blade);
  } else if (tool === 'pickaxe') {
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x7c4e26, roughness: 0.85 });
    const headMat = new THREE.MeshPhysicalMaterial({
      color: pickaxe.color,
      metalness: pickaxe.id === 0 ? 0.1 : 0.88,
      roughness: pickaxe.id === 0 ? 0.8 : 0.22,
      emissive: pickaxe.id >= 3 ? pickaxe.color : '#000000',
      emissiveIntensity: pickaxe.id >= 3 ? 0.38 : 0,
      clearcoat: 0.5,
    });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.94, 8), shaftMat);
    shaft.position.set(0, 0.42, 0);
    shaft.castShadow = true;
    g.add(shaft);

    const center = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), headMat);
    center.position.set(0, 0.8, 0);
    g.add(center);

    // Curved pick prongs
    const leftProng = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), headMat);
    leftProng.rotation.z = Math.PI / 2 + 0.32;
    leftProng.position.set(-0.2, 0.76, 0);
    leftProng.castShadow = true;
    g.add(leftProng);

    const rightProng = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), headMat);
    rightProng.rotation.z = -(Math.PI / 2 + 0.32);
    rightProng.position.set(0.2, 0.76, 0);
    rightProng.castShadow = true;
    g.add(rightProng);
  } else {
    // Fishing rod
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.72 });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 1.45, 7), rodMat);
    rod.position.set(0, 0.65, 0.18);
    rod.rotation.x = 0.42;
    g.add(rod);

    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.95, 4), lineMat);
    line.position.set(0, 0.88, 0.72);
    g.add(line);

    const bobber = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
    );
    bobber.position.set(0, 0.38, 0.72);
    g.add(bobber);
  }

  return g;
}

export function buildHeroRig(
  appearance: CharacterAppearance,
  playerClass: PlayerClass,
  mats: MaterialLibrary
): HeroRig {
  return buildAngularHeroRig(appearance, playerClass, mats, makeShadowDisc);
}

export function buildTreeModel(
  type: 'pine' | 'oak' | 'ancient' | 'autumn' | 'mystic',
  mats: MaterialLibrary,
  seed: number
): { group: THREE.Group; canopy: THREE.Group; stump: THREE.Group } {
  const group = new THREE.Group();
  const sVar = 0.88 + ((seed * 17) % 25) / 100;

  group.add(makeShadowDisc(mats, type === 'ancient' || type === 'mystic' ? 1.75 : 1.25, 0.44));

  // Stump shown when felled
  const stump = new THREE.Group();
  const stumpBark = new THREE.Mesh(
    new THREE.CylinderGeometry(type === 'ancient' ? 0.42 : 0.28, type === 'ancient' ? 0.56 : 0.36, 0.42, 8),
    mats.bark
  );
  stumpBark.position.y = 0.21;
  stumpBark.castShadow = true;
  stumpBark.receiveShadow = true;
  const stumpCap = new THREE.Mesh(
    new THREE.CylinderGeometry(type === 'ancient' ? 0.38 : 0.25, type === 'ancient' ? 0.38 : 0.25, 0.04, 8),
    mats.stumpTop
  );
  stumpCap.position.y = 0.43;
  stump.add(stumpBark, stumpCap);
  stump.visible = false;
  group.add(stump);

  // Full tree canopy group (hidden when felled)
  const canopy = new THREE.Group();
  group.add(canopy);

  if (type === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 1.65, 7), mats.bark);
    trunk.position.y = 0.82;
    trunk.castShadow = true;
    canopy.add(trunk);

    // Subtle buttress roots for grounded contact
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + seed * 0.6;
      const root = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.42), mats.bark);
      root.position.set(Math.cos(a) * 0.26, 0.11, Math.sin(a) * 0.26);
      root.rotation.y = -a;
      root.rotation.x = 0.48;
      canopy.add(root);
    }

    const tiers = [
      { r: 1.48, h: 1.55, y: 1.75 },
      { r: 1.18, h: 1.42, y: 2.55 },
      { r: 0.86, h: 1.28, y: 3.3 },
      { r: 0.52, h: 1.05, y: 3.98 },
    ];
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(t.r, t.h, 8),
        i % 2 === 0 ? mats.pineFoliage : mats.foliageDark
      );
      cone.position.y = t.y;
      cone.rotation.y = seed + i * 0.55;
      cone.castShadow = true;
      cone.receiveShadow = true;
      canopy.add(cone);
    }
  } else if (type === 'oak' || type === 'autumn') {
    const isAutumn = type === 'autumn';
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 1.95, 8), mats.bark);
    trunk.position.y = 0.96;
    trunk.castShadow = true;
    canopy.add(trunk);

    // Flared roots + two angled primary limbs
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + seed * 0.5;
      const root = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.48), mats.bark);
      root.position.set(Math.cos(a) * 0.34, 0.14, Math.sin(a) * 0.34);
      root.rotation.y = -a;
      root.rotation.x = 0.5;
      canopy.add(root);
    }
    for (const side of [-1, 1]) {
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 1.05, 6), mats.bark);
      limb.position.set(side * 0.42, 1.85, side * 0.12);
      limb.rotation.z = side * -0.68;
      limb.rotation.y = side * 0.35;
      limb.castShadow = true;
      canopy.add(limb);
    }

    const autumnPrimary = isAutumn
      ? new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78, flatShading: true })
      : mats.oakFoliage;
    const autumnSecondary = isAutumn
      ? new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82, flatShading: true })
      : mats.pineFoliage;

    const puffs = [
      { x: 0, y: 2.65, z: 0, r: 1.2 },
      { x: -0.74, y: 2.28, z: 0.34, r: 0.82 },
      { x: 0.72, y: 2.38, z: -0.24, r: 0.86 },
      { x: 0.15, y: 2.32, z: 0.72, r: 0.76 },
      { x: -0.22, y: 3.26, z: -0.14, r: 0.82 },
      { x: 0.34, y: 2.95, z: 0.38, r: 0.62 },
    ];
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(p.r, 0),
        i % 2 === 0 ? autumnPrimary : autumnSecondary
      );
      m.position.set(p.x, p.y, p.z);
      m.rotation.set(seed + i, i * 0.5, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      canopy.add(m);
    }
  } else {
    // Ancient gnarled giant oak or Mystic crystalline canopy
    const isMystic = type === 'mystic';
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.68, 2.65, 9), mats.bark);
    trunk.position.y = 1.32;
    trunk.castShadow = true;
    canopy.add(trunk);

    // Flared roots & heavy boughs
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + seed;
      const root = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.6, 0.64), mats.bark);
      root.position.set(Math.cos(a) * 0.52, 0.22, Math.sin(a) * 0.52);
      root.rotation.y = -a;
      root.rotation.x = 0.52;
      canopy.add(root);
    }
    for (const side of [-1, 1]) {
      const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.45, 7), mats.bark);
      bough.position.set(side * 0.66, 2.48, -side * 0.16);
      bough.rotation.z = side * -0.72;
      bough.castShadow = true;
      canopy.add(bough);
    }

    const mysticOuter = isMystic
      ? mats.createOreCrystalMaterial('#7e22ce', 0.42)
      : mats.ancientFoliage;
    const mysticTop = isMystic
      ? mats.createOreCrystalMaterial('#22d3ee', 0.58)
      : mats.oakFoliage;

    const crown = [
      { x: 0, y: 3.45, z: 0, r: 1.62 },
      { x: -1.02, y: 3.0, z: 0.48, r: 1.06 },
      { x: 1.02, y: 3.02, z: -0.36, r: 1.1 },
      { x: 0.18, y: 3.05, z: 0.94, r: 0.96 },
      { x: -0.25, y: 4.3, z: 0.1, r: 1.0 },
    ];
    for (let i = 0; i < crown.length; i++) {
      const p = crown[i];
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(p.r, 0),
        i === 4 ? mysticTop : mysticOuter
      );
      m.position.set(p.x, p.y, p.z);
      m.castShadow = true;
      m.receiveShadow = true;
      canopy.add(m);
    }

    if (isMystic) {
      const shardMat = mats.createOreCrystalMaterial('#f0abfc', 1.15);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + seed;
        const spore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), shardMat);
        spore.position.set(Math.cos(a) * 1.48, 2.75 + i * 0.42, Math.sin(a) * 1.48);
        canopy.add(spore);
      }
    }
  }

  canopy.scale.setScalar(sVar);
  return { group, canopy, stump };
}

export function buildOreVeinModel(data: OreVeinEntity, mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  const baseRadius = Math.max(0.55, data.radius * PX_TO_3D * 1.15);
  group.add(makeShadowDisc(mats, baseRadius * 1.2, 0.48));

  // Craggy rock strata base (overlapping angular boulders + scattered pebbles)
  const rockMain = new THREE.Mesh(new THREE.DodecahedronGeometry(baseRadius * 0.88, 0), mats.stoneDark);
  rockMain.position.set(0, baseRadius * 0.46, 0);
  rockMain.scale.set(1.16, 0.82, 0.98);
  rockMain.castShadow = true;
  rockMain.receiveShadow = true;
  group.add(rockMain);

  const rockSide = new THREE.Mesh(new THREE.DodecahedronGeometry(baseRadius * 0.58, 0), mats.stoneLight);
  rockSide.position.set(baseRadius * 0.48, baseRadius * 0.3, -baseRadius * 0.24);
  rockSide.castShadow = true;
  group.add(rockSide);

  const rockShelf = new THREE.Mesh(new THREE.DodecahedronGeometry(baseRadius * 0.46, 0), mats.stoneDark);
  rockShelf.position.set(-baseRadius * 0.5, baseRadius * 0.24, baseRadius * 0.28);
  rockShelf.scale.set(1.15, 0.65, 0.95);
  group.add(rockShelf);

  if (data.type !== 'rock') {
    const colorMap: Record<string, string> = {
      coal: '#334155',
      iron: '#e2e8f0',
      gold: '#facc15',
      diamond: '#38bdf8',
      ruby: '#fb7185',
      sapphire: '#60a5fa',
      emerald: '#4ade80',
      dream_crystal: '#e879f9',
    };
    const emissive =
      data.type === 'coal'
        ? 0.1
        : data.type === 'iron'
          ? 0.22
          : data.type === 'diamond' || data.type === 'dream_crystal'
            ? 1.15
            : 0.82;
    const mat = mats.createOreCrystalMaterial(colorMap[data.type] || '#cbd5e1', emissive);

    const crystalCount = data.type === 'iron' || data.type === 'coal' ? 4 : 6;
    for (let i = 0; i < crystalCount; i++) {
      const a = (i / crystalCount) * Math.PI * 2 + data.id * 0.7;
      const dist = baseRadius * (i === 0 ? 0.06 : 0.44);
      const crystal = new THREE.Mesh(
        new THREE.ConeGeometry(baseRadius * (i === 0 ? 0.26 : 0.2), baseRadius * (i === 0 ? 1.25 : 0.82), 5),
        mat
      );
      crystal.position.set(Math.cos(a) * dist, baseRadius * (i === 0 ? 1.02 : 0.68), Math.sin(a) * dist);
      crystal.rotation.set(Math.sin(a) * 0.48, a, -Math.cos(a) * 0.48);
      crystal.castShadow = true;
      group.add(crystal);
    }
  }

  return group;
}

export function buildChestModel(mats: MaterialLibrary): {
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowCore: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.add(makeShadowDisc(mats, 0.92, 0.56));

  // Corner iron plinth feet
  for (const fx of [-0.52, 0.52]) {
    for (const fz of [-0.34, 0.34]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), mats.ironMetal);
      foot.position.set(fx, 0.06, fz);
      group.add(foot);
    }
  }

  // Base wooden chest
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.78), mats.woodPlank);
  base.position.y = 0.32;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Gold straps + wrought-iron corner trim
  for (const sx of [-0.46, 0.46]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.84), mats.goldMetal);
    strap.position.set(sx, 0.32, 0);
    group.add(strap);
  }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.84), mats.ironMetal);
  rim.position.y = 0.58;
  group.add(rim);

  // Ornate front clasp lockplate
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), mats.goldMetal);
  lock.position.set(0, 0.48, 0.42);
  group.add(lock);

  // Inner golden glow when opened
  const glowCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.18, 0.56),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  glowCore.position.y = 0.6;
  glowCore.visible = false;
  group.add(glowCore);

  // Hinged curved barrel-arch Lid pivot at back edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.6, -0.39);
  const lidArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.41, 1.2, 10, 1, false, 0, Math.PI),
    mats.woodPlank
  );
  lidArch.rotation.z = Math.PI / 2;
  lidArch.position.set(0, 0, 0.39);
  lidArch.castShadow = true;
  lidPivot.add(lidArch);

  for (const sx of [-0.46, 0.46]) {
    const bandArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.43, 0.43, 0.11, 10, 1, false, 0, Math.PI),
      mats.goldMetal
    );
    bandArch.rotation.z = Math.PI / 2;
    bandArch.position.set(sx, 0, 0.39);
    lidPivot.add(bandArch);
  }

  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.86), mats.goldMetal);
  lidTrim.position.set(0, 0.04, 0.39);
  lidPivot.add(lidTrim);

  group.add(lidPivot);
  return { group, lidPivot, glowCore };
}

export function buildForgeLandmark(
  mats: MaterialLibrary,
  textures: TextureLibrary
): {
  group: THREE.Group;
  flameOuter: THREE.Mesh;
  flameCore: THREE.Mesh;
  fireLight: THREE.PointLight;
} {
  const group = new THREE.Group();

  // Raised circular cobblestone plaza (y offset avoids Z-fighting with grass!)
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cobblestone.map,
    bumpMap: textures.cobblestone.bumpMap,
    bumpScale: 0.07,
    roughness: 0.88,
    metalness: 0.04,
  });
  const plazaOuter = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.7, 0.12, 28), mats.stoneDark);
  plazaOuter.position.y = 0.02;
  plazaOuter.receiveShadow = true;
  group.add(plazaOuter);

  const plazaInner = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 0.08, 28), plazaMat);
  plazaInner.position.y = 0.06;
  plazaInner.receiveShadow = true;
  group.add(plazaInner);

  // Iconic Stone Forge Furnace & Tall Chimney (Spawn Vista Landmark!)
  const furnace = new THREE.Group();
  furnace.position.set(-2.3, 0.09, -2.2);
  furnace.rotation.y = Math.PI * 0.22;

  const furnaceStoneMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    map: textures.stoneWall.map,
    bumpMap: textures.stoneWall.bumpMap,
    bumpScale: 0.09,
    roughness: 0.9,
    metalness: 0.06,
  });

  const fBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 1.8), furnaceStoneMat);
  fBase.position.y = 0.9;
  fBase.castShadow = true;
  fBase.receiveShadow = true;
  furnace.add(fBase);

  const fChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 2.8, 6), furnaceStoneMat);
  fChimney.position.set(0, 3.0, -0.15);
  fChimney.castShadow = true;
  fChimney.receiveShadow = true;
  furnace.add(fChimney);

  const fRim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.65, 0.25, 6), mats.stoneDark);
  fRim.position.set(0, 4.4, -0.15);
  furnace.add(fRim);

  const fSoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.08, 6),
    new THREE.MeshBasicMaterial({ color: 0x111318 })
  );
  fSoot.position.set(0, 4.5, -0.15);
  furnace.add(fSoot);

  // Dark wrought-iron hearth arch framing the glowing ember mouth
  const hearthFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.98, 0.26), mats.ironMetal);
  hearthFrameL.position.set(-0.62, 0.65, 0.88);
  const hearthFrameR = hearthFrameL.clone();
  hearthFrameR.position.x = 0.62;
  const hearthArchTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 0.3), mats.ironMetal);
  hearthArchTop.position.set(0, 1.12, 0.88);
  const hearthSill = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.36), mats.stoneDark);
  hearthSill.position.set(0, 0.18, 0.92);
  furnace.add(hearthFrameL, hearthFrameR, hearthArchTop, hearthSill);

  const hearth = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.82, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  hearth.position.set(0, 0.64, 0.84);
  const hearthCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.44, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  hearthCore.position.set(0, 0.56, 0.92);
  furnace.add(hearth, hearthCore);
  group.add(furnace);

  // Timber smithy canopy awning over anvil
  const roofGroup = new THREE.Group();
  roofGroup.position.set(2.2, 0.09, -2.0);
  for (const px of [-1.25, 1.25]) {
    for (const pz of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 6), mats.bark);
      post.position.set(px, 1.25, pz);
      post.castShadow = true;
      roofGroup.add(post);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 2.6), mats.woodPlank);
  roof.position.set(0, 2.55, 0);
  roof.rotation.x = 0.2;
  roof.castShadow = true;
  roofGroup.add(roof);

  // Wrought-iron anvil on a stump under the awning
  const anvilStump = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.55, 8), mats.bark);
  anvilStump.position.set(0, 0.28, 0);
  anvilStump.castShadow = true;
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.38), mats.ironMetal);
  anvilBase.position.set(0, 0.66, 0);
  anvilBase.castShadow = true;
  const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.44), mats.ironMetal);
  anvilTop.position.set(0, 0.86, 0);
  anvilTop.castShadow = true;
  const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 5), mats.ironMetal);
  anvilHorn.rotation.z = -Math.PI / 2;
  anvilHorn.position.set(0.65, 0.86, 0);
  // Quenching water barrel beside anvil
  const qBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.72, 10), mats.bark);
  qBarrel.position.set(-1.12, 0.36, 0.52);
  qBarrel.castShadow = true;
  const qBand = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.03, 6, 12), mats.ironMetal);
  qBand.rotation.x = Math.PI / 2;
  qBand.position.set(-1.12, 0.56, 0.52);
  const qWater = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), mats.water);
  qWater.rotation.x = -Math.PI / 2;
  qWater.position.set(-1.12, 0.73, 0.52);
  // Weapon rack silhouette on back of awning
  const rackPost = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), mats.bark);
  rackPost.position.set(0, 1.48, -0.92);
  for (const wx of [-0.45, 0, 0.45]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.05), mats.ironMetal);
    blade.position.set(wx, 1.12, -0.84);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), mats.goldMetal);
    guard.position.set(wx, 1.42, -0.84);
    roofGroup.add(blade, guard);
  }
  roofGroup.add(anvilStump, anvilBase, anvilTop, anvilHorn, qBarrel, qBand, qWater, rackPost);
  group.add(roofGroup);

  // Stacked firewood & iron ingot crate beside the furnace
  const logPile = new THREE.Group();
  logPile.position.set(-4.05, 0.1, -0.95);
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.95, 7), mats.bark);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, 0.14 + (i === 2 ? 0.22 : 0), i === 2 ? 0 : i === 0 ? -0.18 : 0.18);
    log.castShadow = true;
    logPile.add(log);
  }
  group.add(logPile);

  // Central crackling campfire ring
  const camp = new THREE.Group();
  camp.position.set(0, 0.1, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.stoneLight);
    stone.position.set(Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72);
    stone.castShadow = true;
    camp.add(stone);
  }
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.0, 6), mats.bark);
    log.position.y = 0.14;
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i * Math.PI) / 3;
    camp.add(log);
  }
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 7), mats.flameOuter);
  flameOuter.position.y = 0.58;
  const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75, 6), mats.flameCore);
  flameCore.position.y = 0.44;
  camp.add(flameOuter, flameCore);

  const fireLight = new THREE.PointLight(0xff8c2a, 14, 18, 1.5);
  fireLight.position.set(0, 1.5, 0);
  camp.add(fireLight);

  group.add(camp);

  return { group, flameOuter, flameCore, fireLight };
}

export function buildMineEntrance(mats: MaterialLibrary, textures: TextureLibrary): THREE.Group {
  const group = new THREE.Group();
  group.add(makeShadowDisc(mats, 3.0, 0.42));

  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0x525866,
    map: textures.stoneWall.map,
    bumpMap: textures.stoneWall.bumpMap,
    bumpScale: 0.12,
    roughness: 0.95,
    metalness: 0.04,
    flatShading: true,
  });

  // Rocky hillside cliff pushed well behind the dark cave mouth
  const hill = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 0), cliffMat);
  hill.scale.set(1.42, 0.98, 0.78);
  hill.position.set(0, 1.15, -1.25);
  hill.castShadow = true;
  hill.receiveShadow = true;
  group.add(hill);

  // Flanking craggy boulders framing the mine tunnel cleanly
  const flankL = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), cliffMat);
  flankL.position.set(-1.75, 0.85, -0.15);
  flankL.scale.set(0.95, 1.05, 1.0);
  flankL.castShadow = true;
  const flankR = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), cliffMat);
  flankR.position.set(1.75, 0.85, -0.15);
  flankR.scale.set(0.95, 1.05, 1.0);
  flankR.castShadow = true;
  group.add(flankL, flankR);

  // Unobstructed pitch-black cave abyss opening positioned in front of the cliff
  const abyss = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 2.04, 0.56),
    new THREE.MeshBasicMaterial({ color: 0x05070c })
  );
  abyss.position.set(0, 1.02, 0.42);
  group.add(abyss);

  // Timber support jambs & crossbeam framing the mouth
  for (const x of [-1.02, 1.02]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.28, 0.34), mats.woodPlank);
    post.position.set(x, 1.14, 0.76);
    post.castShadow = true;
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.34, 0.42), mats.woodPlank);
  beam.position.set(0, 2.26, 0.76);
  beam.castShadow = true;
  group.add(beam);

  // Diagonal timber knee-braces supporting the crossbeam
  for (const side of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.22), mats.woodPlank);
    brace.position.set(side * 0.78, 1.98, 0.76);
    brace.rotation.z = side * 0.78;
    group.add(brace);
  }

  // Twin hanging glowing sky-blue miner lanterns
  for (const lx of [-0.76, 0.76]) {
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.19, 0),
      new THREE.MeshBasicMaterial({ color: lx < 0 ? 0xfbbf24 : 0x38bdf8 })
    );
    lantern.position.set(lx, 1.76, 0.98);
    group.add(lantern);
  }

  // Descending wooden rail sleepers & iron tracks extending cleanly outward
  for (let i = 0; i < 5; i++) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 0.16), mats.woodPlank);
    tie.position.set(0, 0.04, 0.82 + i * 0.42);
    group.add(tie);
  }
  for (const rx of [-0.44, 0.44]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.2), mats.ironMetal);
    rail.position.set(rx, 0.08, 1.6);
    group.add(rail);
  }

  // Parked minecart loaded with glowing ore crystals
  const cart = new THREE.Group();
  cart.position.set(0, 0.38, 1.95);
  const tub = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.52, 0.78), mats.ironMetal);
  tub.castShadow = true;
  cart.add(tub);
  const oreLoad = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.32, 0),
    mats.createOreCrystalMaterial('#38bdf8', 0.9)
  );
  oreLoad.position.set(-0.14, 0.34, 0);
  const goldLoad = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24, 0),
    mats.createOreCrystalMaterial('#facc15', 0.7)
  );
  goldLoad.position.set(0.22, 0.3, 0.08);
  cart.add(oreLoad, goldLoad);
  for (const wx of [-0.46, 0.46]) {
    for (const wz of [-0.26, 0.26]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), mats.stoneDark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, -0.22, wz);
      cart.add(wheel);
    }
  }
  group.add(cart);

  return group;
}

export function buildPortalArch(
  portal: DungeonPortal,
  mats: MaterialLibrary,
  textures: TextureLibrary
): {
  group: THREE.Group;
  swirl: THREE.Mesh;
  ring: THREE.Mesh;
  beaconLight: THREE.PointLight;
} {
  const group = new THREE.Group();

  // Stepped octagonal portal dais + flanking braziers
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.55, 0.22, 8), mats.stoneDark);
  dais.position.y = 0.11;
  dais.receiveShadow = true;
  group.add(dais);
  const daisTop = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.05, 0.12, 8), mats.stoneLight);
  daisTop.position.y = 0.26;
  group.add(daisTop);

  // Rune stone pillars + carved cap finials + flanking braziers
  const accentMat = mats.createOreCrystalMaterial(portal.color, 0.95);
  for (const sx of [-1.48, 1.48]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.35, 0.62), mats.stoneLight);
    pillar.position.set(sx, 1.8, 0);
    pillar.castShadow = true;
    group.add(pillar);

    const runeBand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.7), accentMat);
    runeBand.position.set(sx, 2.45, 0);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 4), mats.stoneDark);
    finial.position.set(sx, 4.15, 0);
    const brazierStand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.72, 6), mats.ironMetal);
    brazierStand.position.set(sx * 1.48, 0.36, 0.95);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 6), accentMat);
    flame.position.set(sx * 1.48, 0.92, 0.95);
    group.add(runeBand, finial, brazierStand, flame);
  }

  // Arched stone lintel + floating keystone
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.6, 0.8), mats.stoneDark);
  lintel.position.set(0, 3.6, 0);
  lintel.castShadow = true;
  group.add(lintel);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), accentMat);
  keystone.position.set(0, 4.35, 0);
  group.add(keystone);

  // Swirling portal vortex
  const swirl = new THREE.Mesh(
    new THREE.CircleGeometry(1.42, 24),
    new THREE.MeshBasicMaterial({
      color: portal.color,
      map: textures.portalSwirl,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  swirl.position.set(0, 1.95, 0);
  group.add(swirl);

  // Orbiting glowing ring + 4 rune shards
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.085, 8, 28),
    accentMat
  );
  ring.position.set(0, 1.95, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
    shard.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0.1);
    ring.add(shard);
  }
  group.add(ring);

  const beaconLight = new THREE.PointLight(portal.color, 12, 16, 1.5);
  beaconLight.position.set(0, 2.05, 0.8);
  group.add(beaconLight);

  return { group, swirl, ring, beaconLight };
}

export function buildWaterPond(
  radiusX3D: number,
  radiusZ3D: number,
  mats: MaterialLibrary
): { group: THREE.Group; surface: THREE.Mesh; lilyPads: THREE.Group } {
  const group = new THREE.Group();

  // Sandy bank rim
  const bankMat = new THREE.MeshStandardMaterial({ color: 0xc9b07a, roughness: 0.92 });
  const bank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.08, 0.14, 24), bankMat);
  bank.scale.set(radiusX3D + 0.55, 1, radiusZ3D + 0.55);
  bank.position.y = 0.0;
  bank.receiveShadow = true;
  group.add(bank);

  // Shimmering water surface
  const surface = new THREE.Mesh(new THREE.CircleGeometry(1, 24), mats.water);
  surface.rotation.x = -Math.PI / 2;
  surface.scale.set(radiusX3D, radiusZ3D, 1);
  surface.position.y = 0.085;
  surface.receiveShadow = true;
  group.add(surface);

  // Shoreline boulders & tall reeds
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.88 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.85 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.25;
    // Keep the wooden fishing pier corridor at +Z (a ≈ Math.PI / 2) clear of boulders & reeds
    if (Math.sin(a) > 0.84 && Math.abs(Math.cos(a)) < 0.55) continue;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 3) * 0.11, 0), mats.stoneLight);
    stone.position.set(Math.cos(a) * (radiusX3D + 0.2), 0.12, Math.sin(a) * (radiusZ3D + 0.2));
    stone.castShadow = true;
    group.add(stone);

    if (i % 2 === 0) {
      const rx = Math.cos(a + 0.16) * (radiusX3D + 0.08);
      const rz = Math.sin(a + 0.16) * (radiusZ3D + 0.08);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 5), reedMat);
      stalk.position.set(rx, 0.45, rz);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 6), cattailMat);
      tip.position.set(rx, 0.88, rz);
      group.add(stalk, tip);
    }
  }

  // Charming wooden fishing pier/dock with hanging warm lantern
  const dock = new THREE.Group();
  dock.position.set(0, 0.22, radiusZ3D * 0.85);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 1.85), mats.woodPlank);
  deck.castShadow = true;
  deck.receiveShadow = true;
  dock.add(deck);
  for (const px of [-0.58, 0.58]) {
    for (const pz of [-0.72, 0.72]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.75, 6), mats.bark);
      post.position.set(px, pz < 0 ? 0.18 : -0.1, pz);
      dock.add(post);
    }
  }
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.45, 6), mats.bark);
  lampPost.position.set(0.58, 0.72, -0.72);
  const lampGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  lampGlow.position.set(0.58, 1.46, -0.72);
  dock.add(lampPost, lampGlow);
  group.add(dock);

  // Lily pads & lotus blooms gently bobbing
  const lilyPads = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5, emissive: 0x831843, emissiveIntensity: 0.25 });
  const pads = [
    { x: -radiusX3D * 0.42, z: radiusZ3D * 0.24, r: 0.44, flower: true },
    { x: radiusX3D * 0.36, z: -radiusZ3D * 0.28, r: 0.38, flower: true },
    { x: -radiusX3D * 0.16, z: -radiusZ3D * 0.42, r: 0.34, flower: false },
  ];
  for (const p of pads) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, 0.04, 12, 1, false, 0.25, Math.PI * 1.85), padMat);
    pad.position.set(p.x, 0.11, p.z);
    lilyPads.add(pad);
    if (p.flower) {
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), lotusMat);
      bloom.position.set(p.x, 0.2, p.z);
      lilyPads.add(bloom);
    }
  }
  group.add(lilyPads);

  return { group, surface, lilyPads };
}

export function buildEnemyModel(config: EnemyConfig, mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  const scale = Math.max(0.75, config.size / 15.0);
  group.add(makeShadowDisc(mats, 0.62 * scale, 0.5));

  const body = new THREE.Group();
  body.name = 'body';
  group.add(body);

  const mainColor = new THREE.Color(config.color);
  const t = config.type;

  if (t === 'infernal_dragon') {
    // Composite Infernal Dragon Boss (articulated wings, horns, lava chest core, spiked tail)
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x3b0d0c, roughness: 0.48, metalness: 0.35 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.9, roughness: 0.35 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55, metalness: 0.45 });
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.55,
      roughness: 0.42,
      side: THREE.DoubleSide,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.92, 1.85), scaleMat);
    torso.position.y = 1.65;
    torso.castShadow = true;
    const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.95), bellyMat);
    chestCore.position.set(0, 1.48, 0.45);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.1, 7), scaleMat);
    neck.position.set(0, 2.25, 0.98);
    neck.rotation.x = 0.65;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.92), scaleMat);
    head.position.set(0, 2.75, 1.48);
    head.castShadow = true;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.68), bellyMat);
    jaw.position.set(0, 2.52, 1.56);
    for (const hx of [-0.26, 0.26]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 5), hornMat);
      horn.position.set(hx, 3.12, 1.2);
      horn.rotation.x = -0.65;
      horn.rotation.z = hx < 0 ? 0.25 : -0.25;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      eye.position.set(hx * 0.95, 2.84, 1.94);
      body.add(horn, eye);
    }
    // Articulated Wing Pivots (animated in Scene3D!)
    const wingGeo = new THREE.BoxGeometry(2.45, 0.1, 1.25);
    const leftWing = new THREE.Group();
    leftWing.name = 'leftWing';
    leftWing.position.set(-0.55, 2.05, 0.15);
    const lwMesh = new THREE.Mesh(wingGeo, wingMat);
    lwMesh.position.set(-1.22, 0, 0);
    lwMesh.castShadow = true;
    const lwClaw = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.18), hornMat);
    lwClaw.position.set(-1.22, 0.06, 0.56);
    leftWing.add(lwMesh, lwClaw);

    const rightWing = new THREE.Group();
    rightWing.name = 'rightWing';
    rightWing.position.set(0.55, 2.05, 0.15);
    const rwMesh = new THREE.Mesh(wingGeo, wingMat);
    rwMesh.position.set(1.22, 0, 0);
    rwMesh.castShadow = true;
    const rwClaw = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.18), hornMat);
    rwClaw.position.set(1.22, 0.06, 0.56);
    rightWing.add(rwMesh, rwClaw);

    // Tail + magma tip
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.85, 6), scaleMat);
    tail.rotation.x = -Math.PI / 2 - 0.15;
    tail.position.set(0, 1.48, -1.65);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bellyMat);
    tip.position.set(0, 1.38, -2.55);

    // Dorsal glowing magma spine plates along back
    for (let s = 0; s < 4; s++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56 - s * 0.06, 4), bellyMat);
      spine.position.set(0, 2.24 - s * 0.14, 0.55 - s * 0.55);
      spine.rotation.x = -0.38;
      body.add(spine);
    }
    for (const lx of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.36), scaleMat);
      leg.position.set(lx, 0.58, -0.2);
      leg.castShadow = true;
      body.add(leg);
    }
    body.add(torso, chestCore, neck, head, jaw, leftWing, rightWing, tail, tip);
    group.scale.setScalar(1.18);
    return group;
  }

  if (t === 'ash_executioner') {
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.42, metalness: 0.78, flatShading: true });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85, flatShading: true });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.92, 6), armorMat);
    torso.scale.set(1.14, 1.0, 0.78);
    torso.position.y = 1.04;
    torso.castShadow = true;
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.36), armorMat);
    chestPlate.position.set(0, 1.15, 0.08);
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 6), armorMat);
    helm.position.y = 1.74;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.08), emberMat);
    visor.position.set(0, 1.76, 0.22);
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.12, 0.08), cloakMat);
    cloak.position.set(0, 0.86, -0.24);
    cloak.rotation.x = 0.12;
    const axeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.85, 6), mats.bark);
    axeShaft.position.set(0.62, 1.08, 0.28);
    axeShaft.rotation.x = 0.28;
    const axeBlade = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), emberMat);
    axeBlade.scale.set(0.24, 1.05, 0.9);
    axeBlade.position.set(0.62, 1.8, 0.56);
    for (const lx of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.24), armorMat);
      leg.position.set(lx, 0.31, 0);
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.34), armorMat);
      pauldron.position.set(lx * 2.2, 1.38, 0);
      pauldron.rotation.z = lx < 0 ? 0.32 : -0.32;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 4), emberMat);
      spike.position.set(lx * 2.4, 1.56, 0);
      body.add(leg, pauldron, spike);
    }
    body.add(torso, chestPlate, helm, visor, cloak, axeShaft, axeBlade);
    group.scale.setScalar(scale * 1.0);
    return group;
  }

  if (t === 'basalt_demon') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3f2e3e, roughness: 0.68, metalness: 0.25, flatShading: true });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xdc2626, emissiveIntensity: 1.35 });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), rockMat);
    torso.scale.set(1.08, 1.18, 0.82);
    torso.position.y = 1.25;
    torso.castShadow = true;
    const chestCrack = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), coreMat);
    chestCrack.position.set(0, 1.3, 0.42);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), rockMat);
    head.position.y = 2.02;
    for (const hx of [-0.28, 0.28]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 6), coreMat);
      horn.position.set(hx, 2.38, 0);
      horn.rotation.z = hx < 0 ? 0.55 : -0.55;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.56, 4, 8), rockMat);
      arm.position.set(hx * 2.25, 1.22, 0.14);
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), coreMat);
      fist.position.set(hx * 2.25, 0.74, 0.22);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.74, 8), rockMat);
      leg.position.set(hx * 0.9, 0.37, 0);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      eye.position.set(hx * 0.48, 2.08, 0.26);
      body.add(horn, arm, fist, leg, eye);
    }
    body.add(torso, chestCrack, head);
    group.scale.setScalar(scale * 0.95);
    return group;
  }

  if (t === 'magma_stalker') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.7 });
    const spineMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.2 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 1.02), bodyMat);
    torso.position.y = 0.54;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.44), bodyMat);
    head.position.set(0, 0.7, 0.56);
    for (let i = 0; i < 3; i++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), spineMat);
      spine.position.set(0, 0.88, -0.28 + i * 0.32);
      body.add(spine);
    }
    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      eye.position.set(ex, 0.74, 0.78);
      body.add(eye);
      for (const lz of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.14), bodyMat);
        leg.position.set(ex * 1.4, 0.19, lz);
        body.add(leg);
      }
    }
    body.add(torso, head);
    return group;
  }

  if (t.includes('slime')) {
    const jellyMat = new THREE.MeshPhysicalMaterial({
      color: mainColor,
      emissive: t.includes('magma') ? mainColor : '#000000',
      emissiveIntensity: t.includes('magma') ? 0.6 : 0,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
      clearcoat: 1.0,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), jellyMat);
    dome.scale.set(1.1, 0.95, 1.1);
    dome.position.y = 0.05;
    dome.castShadow = true;
    body.add(dome);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshBasicMaterial({ color: t.includes('magma') ? 0xfef08a : 0x86efac })
    );
    core.position.y = 0.28;
    body.add(core);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    for (const ex of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), eyeMat);
      eye.position.set(ex, 0.34, 0.48);
      body.add(eye);
    }
  } else if (t === 'forest_wolf' || t === 'wolf') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.88, flatShading: true });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9, flatShading: true });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9, flatShading: true });
    // Angular predatory wolf body with ridged spine & layered ruff
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.82), furMat);
    torso.position.y = 0.54;
    torso.castShadow = true;
    const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), maneMat);
    chest.scale.set(0.95, 1.0, 1.15);
    chest.position.set(0, 0.6, 0.34);
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.58), bellyMat);
    belly.position.set(0, 0.38, -0.02);
    // Dorsal ridge tufts
    for (let s = 0; s < 3; s++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), maneMat);
      tuft.position.set(0, 0.78 - s * 0.03, 0.12 - s * 0.22);
      tuft.rotation.x = -0.5;
      body.add(tuft);
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), furMat);
    head.position.set(0, 0.74, 0.58);
    head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 4), furMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.68, 0.86);
    body.add(torso, chest, belly, head, snout);
    for (const ex of [-0.13, 0.13]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 4), maneMat);
      ear.position.set(ex, 0.96, 0.52);
      ear.rotation.z = ex < 0 ? 0.18 : -0.18;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.038, 0.04), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      eye.position.set(ex * 0.78, 0.77, 0.74);
      body.add(ear, eye);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.54, 5), maneMat);
    tail.position.set(0, 0.64, -0.58);
    tail.rotation.x = -0.95;
    body.add(tail);
    for (const lx of [-0.16, 0.16]) {
      for (const lz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.11), furMat);
        leg.position.set(lx, 0.2, lz);
        body.add(leg);
      }
    }
  } else if (t.includes('spider')) {
    const isQueen = t === 'spider_queen';
    const chitinMat = new THREE.MeshStandardMaterial({
      color: isQueen ? 0x18181b : 0x27272a,
      roughness: 0.4,
      metalness: 0.35,
      flatShading: true,
    });
    const venomMat = mats.createOreCrystalMaterial(isQueen ? '#22c55e' : '#84cc16', isQueen ? 0.65 : 0.2);
    const thorax = new THREE.Mesh(new THREE.DodecahedronGeometry(isQueen ? 0.4 : 0.32, 0), chitinMat);
    thorax.scale.set(1.15, 0.72, 1.15);
    thorax.position.set(0, 0.44, 0.22);
    thorax.castShadow = true;
    const abdomen = new THREE.Mesh(
      new THREE.DodecahedronGeometry(isQueen ? 0.66 : 0.45, 0),
      isQueen ? venomMat : chitinMat
    );
    abdomen.scale.set(1.08, 0.88, 1.25);
    abdomen.position.set(0, 0.58, -0.52);
    abdomen.castShadow = true;
    body.add(thorax, abdomen);

    // Chitinous fangs & crown of glowing crimson eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    for (const ex of [-0.16, -0.06, 0.06, 0.16]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.06), eyeMat);
      eye.position.set(ex, 0.48, 0.55);
      body.add(eye);
    }
    for (const fx of [-0.14, 0.14]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 4), mats.ironMetal);
      fang.rotation.x = Math.PI * 0.75;
      fang.position.set(fx, 0.3, 0.58);
      body.add(fang);
    }

    // 8 articulated angular two-segment spider legs
    for (let i = 0; i < 4; i++) {
      const zOff = -0.22 + i * 0.2;
      for (const side of [-1, 1]) {
        const femur = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.09), chitinMat);
        femur.position.set(side * 0.42, 0.58, zOff);
        femur.rotation.z = side * 0.55;
        const tibia = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.58, 4), chitinMat);
        tibia.position.set(side * 0.7, 0.26, zOff);
        tibia.rotation.z = side * -2.8;
        body.add(femur, tibia);
      }
    }
    if (isQueen) {
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 4), mats.goldMetal);
        spire.position.set(Math.cos(a) * 0.18, 0.88, 0.22 + Math.sin(a) * 0.18);
        body.add(spire);
      }
    }
  } else if (t === 'witch') {
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x321c38, roughness: 0.82, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, metalness: 0.45, roughness: 0.55, flatShading: true });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 0.92, 6), robeMat);
    skirt.position.y = 0.52;
    skirt.castShadow = true;
    const bodice = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.28), robeMat);
    bodice.position.y = 1.06;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.14, 6), trimMat);
    collar.position.set(0, 1.28, -0.04);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.28, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x9fa889, roughness: 0.68, flatShading: true })
    );
    head.position.y = 1.44;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.05, 7), robeMat);
    brim.position.y = 1.6;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.66, 6), robeMat);
    hat.position.set(0, 1.92, -0.06);
    hat.rotation.x = -0.22;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.62, 5), trimMat);
    staff.position.set(0.44, 0.84, 0.18);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      mats.createOreCrystalMaterial('#c084fc', 1.4)
    );
    orb.position.set(0.44, 1.7, 0.18);
    body.add(skirt, bodice, collar, head, brim, hat, staff, orb);
  } else if (t === 'lich_king') {
    // Towering Final Boss: Lich King (angular iron crown, ribcage plate, spiked pauldrons, cyan soul halo & lantern staff)
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x1e1828, roughness: 0.78, flatShading: true });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6caa8, roughness: 0.58, flatShading: true });
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.74, 1.38, 6), robeMat);
    robe.position.y = 0.74;
    robe.castShadow = true;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.42), mats.ironMetal);
    torso.position.y = 1.56;
    // Exposed bone ribs across breastplate
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.56 - r * 0.06, 0.06, 0.08), boneMat);
      rib.position.set(0, 1.72 - r * 0.16, 0.22);
      body.add(rib);
    }
    // Spiked heavy pauldrons
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.36), mats.ironMetal);
      p.position.set(sx * 0.52, 1.84, 0);
      p.rotation.z = sx * -0.25;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 4), boneMat);
      sp.position.set(sx * 0.62, 2.08, 0);
      sp.rotation.z = sx * -0.4;
      body.add(p, sp);
    }
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.52, 0.1), robeMat);
    cloak.position.set(0, 1.05, -0.32);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.38), boneMat);
    skull.position.y = 2.18;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.28), boneMat);
    jaw.position.set(0, 1.94, 0.04);
    // Jagged 5-spike iron crown
    for (let i = 0; i < 5; i++) {
      const a = -1.0 + i * 0.5;
      const h = i === 2 ? 0.44 : i === 1 || i === 3 ? 0.32 : 0.24;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, h, 4), mats.ironMetal);
      sp.position.set(Math.sin(a) * 0.22, 2.42 + h * 0.42, Math.cos(a) * 0.16);
      body.add(sp);
    }
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.045, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    halo.position.set(0, 2.26, -0.38);
    const eyeGlow = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    for (const ex of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), eyeGlow);
      eye.position.set(ex, 2.2, 0.2);
      body.add(eye);
    }
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 2.4, 6), boneMat);
    staff.position.set(0.78, 1.24, 0.22);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      mats.createOreCrystalMaterial('#22d3ee', 1.8)
    );
    crystal.position.set(0.78, 2.52, 0.22);
    body.add(robe, torso, cloak, skull, jaw, halo, staff, crystal);
  } else if (t === 'cursed_treant') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 1.9, 7), mats.bark);
    trunk.position.y = 0.95;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), mats.ancientFoliage);
    crown.scale.set(1.15, 0.85, 1.05);
    crown.position.y = 2.15;
    crown.castShadow = true;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      mats.createOreCrystalMaterial('#f97316', 1.25)
    );
    core.position.set(0, 1.02, 0.45);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const ex of [-0.2, 0.2]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), eyeMat);
      eye.position.set(ex, 1.46, 0.46);
      body.add(eye);
    }
    for (const ax of [-0.78, 0.78]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.28, 0.22), mats.bark);
      arm.position.set(ax, 1.22, 0.28);
      arm.rotation.z = ax < 0 ? 0.48 : -0.48;
      arm.rotation.x = 0.55;
      const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 4), mats.ancientFoliage);
      thorn.position.set(ax * 1.15, 1.65, 0.2);
      body.add(arm, thorn);
    }
    body.add(trunk, crown, core);
  } else if (t === 'magma_golem') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.78, flatShading: true });
    const magmaMat = mats.createOreCrystalMaterial('#f97316', 1.45);
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.86, 0), stoneMat);
    torso.position.y = 1.38;
    torso.scale.set(1.28, 1.12, 0.92);
    torso.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), magmaMat);
    core.position.set(0, 1.38, 0.65);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.54), stoneMat);
    head.position.set(0, 2.24, 0.08);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    visor.position.set(0, 2.26, 0.36);
    for (const sx of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), stoneMat);
      shoulder.position.set(sx * 1.05, 1.82, 0);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 4), magmaMat);
      spire.position.set(sx * 1.18, 2.22, -0.04);
      spire.rotation.z = sx * -0.35;
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.85, 0.44), stoneMat);
      forearm.position.set(sx * 1.12, 1.08, 0.25);
      forearm.rotation.x = 0.35;
      const knuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), magmaMat);
      knuckle.position.set(sx * 1.12, 0.62, 0.48);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.42), stoneMat);
      leg.position.set(sx * 0.42, 0.36, 0);
      const orbitShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), magmaMat);
      orbitShard.position.set(sx * 1.48, 2.42, -0.35);
      body.add(shoulder, spire, forearm, knuckle, leg, orbitShard);
    }
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.1, 6, 12), magmaMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.88;
    body.add(torso, core, head, visor, belt);
  } else if (t === 'ice_boss') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.74, flatShading: true });
    const frostMat = mats.createOreCrystalMaterial('#38bdf8', 1.25);
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), furMat);
    torso.position.y = 1.32;
    torso.scale.set(1.32, 1.15, 0.96);
    torso.castShadow = true;
    const frostChest = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), frostMat);
    frostChest.position.set(0, 1.36, 0.68);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.56), furMat);
    head.position.set(0, 2.18, 0.14);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 16), frostMat);
    halo.position.set(0, 2.25, -0.45);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.74, 5), frostMat);
      horn.position.set(sx * 0.36, 2.54, 0.05);
      horn.rotation.z = sx * -0.45;
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.3, 4), frostMat);
      tusk.position.set(sx * 0.18, 1.98, 0.44);
      tusk.rotation.x = Math.PI * 0.72;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      eye.position.set(sx * 0.14, 2.22, 0.43);
      const shoulderIce = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.78, 5), frostMat);
      shoulderIce.position.set(sx * 1.06, 1.9, -0.05);
      shoulderIce.rotation.z = sx * -0.5;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.42), furMat);
      arm.position.set(sx * 1.1, 1.08, 0.22);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.42), furMat);
      leg.position.set(sx * 0.42, 0.36, 0);
      body.add(horn, tusk, eye, shoulderIce, arm, leg);
    }
    body.add(torso, frostChest, head, halo);
  } else if (t === 'fire_wyrm') {
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.42, metalness: 0.38, flatShading: true });
    const emberMat = mats.createOreCrystalMaterial('#f97316', 1.35);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xdc2626, emissiveIntensity: 0.75, roughness: 0.45, side: THREE.DoubleSide });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 1.3, 6), scaleMat);
    torso.position.y = 1.34;
    torso.castShadow = true;
    const bellyCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), emberMat);
    bellyCore.position.set(0, 1.36, 0.46);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.64, 6), scaleMat);
    neck.position.set(0, 2.08, 0.22);
    neck.rotation.x = 0.25;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.88), scaleMat);
    skull.position.set(0, 2.42, 0.56);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.72), emberMat);
    jaw.position.set(0, 2.16, 0.6);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 5), mats.ironMetal);
      horn.position.set(sx * 0.24, 2.74, 0.24);
      horn.rotation.x = -0.5;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      eye.position.set(sx * 0.24, 2.48, 0.94);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.76, 0.34), scaleMat);
      leg.position.set(sx * 0.36, 0.38, -0.05);
      body.add(horn, eye, leg);
    }
    const leftWing = new THREE.Group();
    leftWing.name = 'leftWing';
    leftWing.position.set(-0.44, 1.65, -0.15);
    const lwBlade = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.82, 0.08), wingMat);
    lwBlade.position.set(-0.82, 0.18, 0);
    lwBlade.rotation.z = 0.24;
    leftWing.add(lwBlade);

    const rightWing = new THREE.Group();
    rightWing.name = 'rightWing';
    rightWing.position.set(0.44, 1.65, -0.15);
    const rwBlade = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.82, 0.08), wingMat);
    rwBlade.position.set(0.82, 0.18, 0);
    rwBlade.rotation.z = -0.24;
    rightWing.add(rwBlade);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.4, 5), scaleMat);
    tail.rotation.x = -Math.PI / 2 - 0.15;
    tail.position.set(0, 0.96, -1.05);
    body.add(torso, bellyCore, neck, skull, jaw, leftWing, rightWing, tail);
  } else if (t === 'crystal_stag') {
    const bodyMat = mats.createOreCrystalMaterial('#22d3ee', 0.45);
    const antlerMat = mats.createOreCrystalMaterial('#f472b6', 0.95);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.56, 6, 10), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 0.68;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.54, 8), bodyMat);
    neck.position.set(0, 1.0, 0.42);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), bodyMat);
    head.scale.set(0.88, 0.85, 1.25);
    head.position.set(0, 1.26, 0.58);
    for (const sx of [-0.16, 0.16]) {
      const ant = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.56, 6), antlerMat);
      ant.position.set(sx, 1.6, 0.5);
      ant.rotation.z = sx < 0 ? 0.42 : -0.42;
      body.add(ant);
    }
    for (const lx of [-0.16, 0.16]) {
      for (const lz of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.54, 6), bodyMat);
        leg.position.set(lx, 0.27, lz);
        body.add(leg);
      }
    }
    body.add(torso, neck, head);
  } else if (t === 'star_fox') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x9333ea, emissiveIntensity: 0.35, roughness: 0.5 });
    const tailMat = mats.createOreCrystalMaterial('#fde047', 0.95);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 6, 10), furMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), furMat);
    head.position.set(0, 0.62, 0.42);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 6), furMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.58, 0.62);
    for (const ex of [-0.12, 0.12]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 5), tailMat);
      ear.position.set(ex, 0.86, 0.4);
      body.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 7), tailMat);
    tail.position.set(0, 0.56, -0.58);
    tail.rotation.x = -0.9;
    for (const lx of [-0.14, 0.14]) {
      for (const lz of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.3, 6), furMat);
        leg.position.set(lx, 0.15, lz);
        body.add(leg);
      }
    }
    body.add(torso, head, snout, tail);
  } else if (t === 'astral_owl') {
    const owlMat = mats.createOreCrystalMaterial('#a78bfa', 0.45);
    const wingMat = mats.createOreCrystalMaterial('#38bdf8', 0.65);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), owlMat);
    torso.position.y = 1.05;
    torso.scale.set(0.9, 1.15, 0.85);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 4), mats.goldMetal);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.12, 0.36);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.38), wingMat);
      wing.position.set(side * 0.46, 1.1, -0.05);
      wing.rotation.z = side * 0.25;
      body.add(wing);
    }
    body.add(torso, beak);
  } else if (t === 'dream_wraith') {
    const cloakMat = new THREE.MeshPhysicalMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.82,
      roughness: 0.25,
    });
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.28, 7), cloakMat);
    cloak.position.y = 0.88;
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.createOreCrystalMaterial('#f0abfc', 1.1));
    head.position.y = 1.62;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    for (const ex of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeMat);
      eye.position.set(ex, 1.65, 0.22);
      body.add(eye);
    }
    body.add(cloak, head);
  } else if (t === 'origami_golem') {
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xe0e7ff, roughness: 0.45, metalness: 0.15, flatShading: true });
    const seamMat = mats.createOreCrystalMaterial('#ec4899', 0.65);
    const torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), paperMat);
    torso.position.y = 1.02;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), seamMat);
    core.position.set(0, 1.05, 0.46);
    const head = new THREE.Mesh(new THREE.TetrahedronGeometry(0.42, 0), paperMat);
    head.position.y = 1.78;
    for (const sx of [-0.82, 0.82]) {
      const arm = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), paperMat);
      arm.position.set(sx, 0.92, 0.2);
      body.add(arm);
    }
    body.add(torso, core, head);
  } else if (t === 'ink_beast') {
    const inkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.45 });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), inkMat);
    torso.position.y = 0.72;
    torso.scale.set(1.15, 0.92, 1.28);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const ex of [-0.2, 0.2]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), eyeMat);
      eye.position.set(ex, 0.86, 0.68);
      body.add(eye);
    }
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 5), mats.createOreCrystalMaterial('#ec4899', 0.8));
      spike.position.set((i - 1.5) * 0.24, 1.28, -0.15 + (i % 2) * 0.22);
      body.add(spike);
    }
    body.add(torso);
  } else if (t === 'prism_chimera') {
    // Boss: Prism Chimera of the Imagination Realm with articulated wings & astral crest
    const baseMat = mats.createOreCrystalMaterial('#a855f7', 0.65);
    const wingCyan = mats.createOreCrystalMaterial('#38bdf8', 0.95);
    const wingPink = mats.createOreCrystalMaterial('#f472b6', 0.95);
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), baseMat);
    torso.position.y = 1.28;
    torso.scale.set(1.18, 1.05, 1.42);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), mats.goldMetal);
    head.position.set(0, 2.02, 0.88);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 6, 12), wingCyan);
    crown.position.set(0, 2.48, 0.82);
    crown.rotation.x = Math.PI / 2;

    const leftWing = new THREE.Group();
    leftWing.name = 'leftWing';
    leftWing.position.set(-0.62, 1.65, -0.15);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.82, 0.1), wingCyan);
    wingL.position.set(-0.78, 0.2, 0);
    wingL.rotation.z = 0.28;
    leftWing.add(wingL);

    const rightWing = new THREE.Group();
    rightWing.name = 'rightWing';
    rightWing.position.set(0.62, 1.65, -0.15);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.82, 0.1), wingPink);
    wingR.position.set(0.78, 0.2, 0);
    wingR.rotation.z = -0.28;
    rightWing.add(wingR);

    for (const lx of [-0.45, 0.45]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.34), baseMat);
      leg.position.set(lx, 0.36, 0.35);
      const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.34), baseMat);
      backLeg.position.set(lx, 0.36, -0.55);
      body.add(leg, backLeg);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    core.position.set(0, 1.3, 1.04);
    body.add(torso, head, crown, leftWing, rightWing, core);
  } else if (t === 'golem') {
    const bodyMat = mats.stoneDark;
    const seamMat = mats.createOreCrystalMaterial('#38bdf8', 0.8);
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), bodyMat);
    torso.position.y = 1.15;
    torso.scale.set(1.2, 1.18, 0.94);
    torso.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), seamMat);
    core.position.set(0, 1.16, 0.56);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.44), mats.stoneLight);
    head.position.set(0, 1.92, 0.08);
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.42), bodyMat);
      pauldron.position.set(sx * 0.92, 1.54, 0);
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.76, 0.34), mats.stoneLight);
      forearm.position.set(sx * 0.95, 0.92, 0.18);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 0.34), bodyMat);
      leg.position.set(sx * 0.36, 0.3, 0);
      body.add(pauldron, forearm, leg);
    }
    body.add(torso, core, head);
  } else if (t === 'goblin') {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x4d6b2e, roughness: 0.8, flatShading: true });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88, flatShading: true });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.26), vestMat);
    torso.position.y = 0.56;
    torso.castShadow = true;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.3), mats.ironMetal);
    belt.position.y = 0.38;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.28), skinMat);
    head.position.set(0, 0.94, 0.04);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), skinMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.92, 0.22);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 4), skinMat);
      ear.position.set(side * 0.26, 0.98, 0.01);
      ear.rotation.z = side * -1.2;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.12), vestMat);
      leg.position.set(side * 0.1, 0.17, 0);
      body.add(ear, leg);
    }
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (const ex of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), eyeMat);
      eye.position.set(ex, 0.98, 0.19);
      body.add(eye);
    }
    const dagger = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.4, 4), mats.ironMetal);
    dagger.rotation.x = Math.PI / 2;
    dagger.position.set(0.28, 0.62, 0.3);
    body.add(torso, belt, head, nose, dagger);
  } else if (t === 'bandit' || t === 'knight') {
    const isKnight = t === 'knight';
    const armorMat = new THREE.MeshStandardMaterial({
      color: isKnight ? 0x4b5563 : 0x5c2320,
      metalness: isKnight ? 0.8 : 0.22,
      roughness: isKnight ? 0.32 : 0.78,
      flatShading: true,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: isKnight ? 0x9ca3af : 0x262626,
      metalness: isKnight ? 0.7 : 0.15,
      roughness: 0.48,
      flatShading: true,
    });
    const cloakMat = new THREE.MeshStandardMaterial({ color: isKnight ? 0x7f1d1d : 0x1e293b, roughness: 0.9, flatShading: true });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.64, 6), armorMat);
    torso.scale.set(1.08, 1, 0.78);
    torso.position.y = 0.84;
    torso.castShadow = true;
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.08), cloakMat);
    cloak.position.set(0, 0.74, -0.22);
    cloak.rotation.x = 0.12;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.34, 0.32),
      isKnight ? armorMat : new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.72, flatShading: true })
    );
    head.position.y = 1.38;
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.28), isKnight ? trimMat : cloakMat);
      pauldron.position.set(sx * 0.34, 1.08, 0);
      pauldron.rotation.z = sx * -0.28;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.16), armorMat);
      leg.position.set(sx * 0.13, 0.24, 0);
      body.add(pauldron, leg);
    }
    if (isKnight) {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.05), new THREE.MeshBasicMaterial({ color: 0x09090b }));
      visor.position.set(0, 1.4, 0.165);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.36), cloakMat);
      crest.position.set(0, 1.64, -0.02);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.44), armorMat);
      shield.position.set(-0.4, 0.84, 0.18);
      body.add(visor, crest, shield);
    } else {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.38, 6), cloakMat);
      hood.position.set(0, 1.56, -0.04);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.06), cloakMat);
      mask.position.set(0, 1.31, 0.16);
      body.add(hood, mask);
    }
    const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.09), mats.ironMetal);
    weapon.position.set(0.38, 0.96, 0.26);
    weapon.rotation.x = 0.58;
    body.add(torso, cloak, head, weapon);
  } else if (t === 'obsidian_spider') {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x16121d, metalness: 0.55, roughness: 0.28, flatShading: true });
    const runeMat = mats.createOreCrystalMaterial('#e879f9', 1.4);
    const abd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), shellMat);
    abd.position.set(0, 0.52, -0.34);
    abd.scale.set(1.05, 0.85, 1.3);
    abd.castShadow = true;
    const crystalBack = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), runeMat);
    crystalBack.position.set(0, 0.9, -0.36);
    const thorax = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), shellMat);
    thorax.position.set(0, 0.44, 0.28);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (const ex of [-0.14, -0.05, 0.05, 0.14]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), eyeMat);
      eye.position.set(ex, 0.5, 0.56);
      body.add(eye);
    }
    for (let i = 0; i < 4; i++) {
      const zOff = -0.24 + i * 0.2;
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.075, 0.08), shellMat);
        leg.position.set(side * 0.44, 0.56, zOff);
        leg.rotation.z = side * 0.58;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.58, 4), i % 2 === 0 ? runeMat : shellMat);
        tip.position.set(side * 0.72, 0.26, zOff);
        tip.rotation.z = side * -2.85;
        body.add(leg, tip);
      }
    }
    body.add(abd, crystalBack, thorax);
  } else if (t === 'shadow_wraith') {
    const shroudMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x3b0764,
      emissiveIntensity: 0.45,
      roughness: 0.72,
      flatShading: true,
    });
    const ghostGlow = mats.createOreCrystalMaterial('#38bdf8', 1.35);
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.58, 1.34, 6), shroudMat);
    mantle.position.y = 0.78;
    mantle.castShadow = true;
    const chest = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), ghostGlow);
    chest.position.set(0, 1.18, 0.22);
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.58, 6), shroudMat);
    cowl.position.set(0, 1.66, -0.02);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.22), new THREE.MeshBasicMaterial({ color: 0x020617 }));
    face.position.set(0, 1.48, 0.08);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const ex of [-0.07, 0.07]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), eyeMat);
      eye.position.set(ex, 1.5, 0.2);
      body.add(eye);
    }
    // Floating curved shadow scythe
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.85, 5), mats.ironMetal);
    pole.position.set(0.52, 1.05, 0.2);
    pole.rotation.z = -0.18;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.86, 4), ghostGlow);
    blade.position.set(0.28, 1.9, 0.26);
    blade.rotation.z = 1.18;
    body.add(mantle, chest, cowl, face, pole, blade);
  } else if (t === 'iron_warden') {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.88, roughness: 0.26, flatShading: true });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.78, roughness: 0.34, flatShading: true });
    const coreMat = mats.createOreCrystalMaterial('#f97316', 1.3);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.78, 0.46), steelMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), coreMat);
    chestRune.position.set(0, 1.18, 0.28);
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.42, 6), steelMat);
    helm.position.y = 1.72;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    visor.position.set(0, 1.72, 0.24);
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), bronzeMat);
      pauldron.position.set(sx * 0.54, 1.44, 0);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), steelMat);
      spike.position.set(sx * 0.58, 1.74, 0);
      spike.rotation.z = sx * -0.3;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.28), steelMat);
      leg.position.set(sx * 0.22, 0.36, 0);
      body.add(pauldron, spike, leg);
    }
    const towerShield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.18, 0.62), bronzeMat);
    towerShield.position.set(-0.56, 0.92, 0.28);
    const maceHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.38, 6), mats.bark);
    maceHandle.position.set(0.56, 1.05, 0.3);
    maceHandle.rotation.x = 0.45;
    const maceHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), steelMat);
    maceHead.position.set(0.56, 1.56, 0.58);
    body.add(torso, chestRune, helm, visor, towerShield, maceHandle, maceHead);
  } else if (t === 'elemental_shaman') {
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.78, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.62, roughness: 0.38, flatShading: true });
    const orbCyan = mats.createOreCrystalMaterial('#22d3ee', 1.4);
    const orbFire = mats.createOreCrystalMaterial('#fb923c', 1.4);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.5, 0.95, 6), cloakMat);
    skirt.position.y = 0.5;
    skirt.castShadow = true;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.3), cloakMat);
    torso.position.y = 1.12;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.24), trimMat);
    mask.position.set(0, 1.56, 0.08);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 4), trimMat);
      horn.position.set(sx * 0.2, 1.88, 0.04);
      horn.rotation.z = sx * -0.45;
      body.add(horn);
    }
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.75, 5), mats.bark);
    staff.position.set(0.48, 0.9, 0.22);
    const fOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), orbFire);
    fOrb.position.set(-0.56, 1.45, 0.16);
    const cOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), orbCyan);
    cOrb.position.set(0.48, 1.84, 0.22);
    body.add(skirt, torso, mask, staff, fOrb, cOrb);
  } else if (t === 'ash_empress') {
    // Towering Imperial Boss: Emperatriz de la Ceniza
    const gownMat = new THREE.MeshStandardMaterial({ color: 0x3b0d1e, roughness: 0.62, flatShading: true });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.82, roughness: 0.28, flatShading: true });
    const emberMat = mats.createOreCrystalMaterial('#fb7185', 1.55);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.82, 1.45, 7), gownMat);
    skirt.position.y = 0.74;
    skirt.castShadow = true;
    const bodice = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.4), armorMat);
    bodice.position.y = 1.62;
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emberMat);
    heart.position.set(0, 1.66, 0.24);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.34), new THREE.MeshStandardMaterial({ color: 0xe2d5c8, roughness: 0.56, flatShading: true }));
    head.position.y = 2.18;
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 10), armorMat);
    crownRing.position.set(0, 2.48, 0);
    crownRing.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.45;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.05, i === 2 ? 0.44 : 0.28, 4), emberMat);
      spire.position.set(Math.sin(a) * 0.26, 2.66, Math.cos(a) * 0.14);
      body.add(spire);
    }
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.045, 6, 14),
      new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.88 })
    );
    halo.position.set(0, 2.1, -0.34);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.68, 0.14), emberMat);
    blade.position.set(0.72, 1.62, 0.28);
    blade.rotation.z = -0.2;
    body.add(skirt, bodice, heart, head, crownRing, halo, blade);
  } else {
    // Angular dark-fantasy Zombie / Skeleton / Armored Skeleton humanoid rig (zero sphere blobs)
    const isSkel = t.includes('skeleton');
    const isArmored = t === 'skeleton_armored';
    const skinColor = isSkel ? 0xd6caa8 : 0x3b5930;
    const clothColor = isArmored ? 0x3f4752 : isSkel ? 0x52525b : 0x333a27;
    const hSkinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, flatShading: true });
    const hClothMat = new THREE.MeshStandardMaterial({
      color: clothColor,
      metalness: isArmored ? 0.72 : 0.12,
      roughness: isArmored ? 0.34 : 0.85,
      flatShading: true,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.28), hClothMat);
    torso.position.y = 0.78;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), hSkinMat);
    head.position.y = 1.28;
    head.castShadow = true;
    const eyeColor = isSkel ? 0x38bdf8 : 0xfacc15;
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    for (const ex of [-0.075, 0.075]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.04), eyeMat);
      eye.position.set(ex, 1.31, 0.155);
      body.add(eye);
    }
    if (isSkel && !isArmored) {
      for (let r = 0; r < 3; r++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32 - r * 0.03, 0.045, 0.06), hSkinMat);
        rib.position.set(0, 0.94 - r * 0.12, 0.16);
        body.add(rib);
      }
    }
    for (const ax of [-0.32, 0.32]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.1), hSkinMat);
      arm.position.set(ax, 0.88, 0.22);
      arm.rotation.x = -Math.PI / 2 + 0.25;
      body.add(arm);
    }
    for (const lx of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.13), hClothMat);
      leg.position.set(lx, 0.23, 0);
      body.add(leg);
    }
    if (isArmored) {
      const helm = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.3, 6), mats.ironMetal);
      helm.position.y = 1.54;
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.42), mats.ironMetal);
      shield.position.set(-0.4, 0.84, 0.28);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.08), mats.ironMetal);
      blade.position.set(0.36, 0.94, 0.38);
      blade.rotation.x = 0.75;
      body.add(helm, shield, blade);
    }
    body.add(torso, head);
  }

  group.scale.setScalar(
    config.isBoss ? Math.min(1.65, Math.max(1.24, scale * 0.85)) : scale * 1.0
  );
  return group;
}

export function buildPetModel(petId: 'wolf' | 'fairy', mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  if (petId === 'fairy') {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const wingMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.22), wingMat);
    wingL.position.set(-0.26, 0.08, -0.05);
    wingL.rotation.y = 0.4;
    const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.22), wingMat);
    wingR.position.set(0.26, 0.08, -0.05);
    wingR.rotation.y = -0.4;
    g.add(orb, wingL, wingR);
  } else {
    g.add(makeShadowDisc(mats, 0.38, 0.42));
    const furMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.32, 5, 8), furMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.32;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), furMat);
    head.position.set(0, 0.46, 0.28);
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.04, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 })
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.38, 0.16);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), furMat);
    tail.position.set(0, 0.38, -0.34);
    tail.rotation.x = -0.9;
    g.add(body, head, scarf, tail);
  }
  return g;
}

export function buildPickupModel(type: PowerUpType, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  g.add(makeShadowDisc(mats, 0.32, 0.38));

  const meshWrap = new THREE.Group();
  meshWrap.position.y = 0.38;
  meshWrap.name = 'item';
  g.add(meshWrap);

  if (type === 'gold_coin') {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 14), mats.goldMetal);
    coin.rotation.x = Math.PI / 2;
    meshWrap.add(coin);
  } else if (type === 'wood_drop') {
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 7), mats.bark);
    log1.rotation.z = Math.PI / 2;
    const log2 = log1.clone();
    log2.position.set(0, 0.14, 0.05);
    log2.rotation.y = 0.35;
    meshWrap.add(log1, log2);
  } else if (type.includes('gem')) {
    const col = type === 'gem_sapphire' ? '#60a5fa' : type === 'gem_emerald' ? '#4ade80' : '#fb7185';
    meshWrap.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.createOreCrystalMaterial(col, 0.9)));
  } else if (type === 'health_potion' || type === 'mana_potion') {
    const col = type === 'health_potion' ? 0xef4444 : 0x3b82f6;
    const bottle = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 10),
      new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.15, clearcoat: 1 })
    );
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.18, 8), mats.stoneLight);
    neck.position.y = 0.22;
    meshWrap.add(bottle, neck);
  } else if (type === 'magic_essence') {
    meshWrap.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), mats.createOreCrystalMaterial('#c084fc', 1.1)));
  } else if (type === 'dream_essence') {
    meshWrap.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), mats.createOreCrystalMaterial('#f472b6', 1.45)));
  } else if (type === 'diamond_drop') {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mats.createOreCrystalMaterial('#38bdf8', 1.35));
    gem.scale.set(0.85, 1.25, 0.85);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.022, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = Math.PI / 2;
    meshWrap.add(gem, ring);
  } else if (type === 'star_drop') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.goldMetal);
    const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.createOreCrystalMaterial('#fef08a', 1.6));
    spike.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    meshWrap.add(core, spike);
  } else if (type === 'boss_drop') {
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.createOreCrystalMaterial('#f97316', 1.5));
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.032, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
    );
    halo.rotation.x = Math.PI / 3;
    meshWrap.add(core, halo);
  } else if (type === 'fish_drop') {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mats.createOreCrystalMaterial('#38bdf8', 0.3));
    f.scale.set(0.6, 0.8, 1.5);
    meshWrap.add(f);
  } else if (type === 'iron_drop') {
    meshWrap.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.28), mats.ironMetal));
  } else if (type === 'gold_ore_drop') {
    meshWrap.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.goldMetal));
  } else if (type === 'stone_drop') {
    meshWrap.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.stoneLight));
  } else {
    meshWrap.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.goldMetal));
  }

  return g;
}

export function buildNpcModel(npc: NpcEntity, mats: MaterialLibrary): { group: THREE.Group; body: THREE.Group; halo: THREE.Mesh } {
  const group = new THREE.Group();
  group.add(makeShadowDisc(mats, 0.72, 0.46));

  const body = new THREE.Group();
  group.add(body);

  const isSpirit = npc.kind === 'fallen_hero';
  const robeMat = new THREE.MeshPhysicalMaterial({
    color: npc.color,
    emissive: isSpirit ? npc.accentColor : '#000000',
    emissiveIntensity: isSpirit ? 0.42 : 0.08,
    transparent: isSpirit,
    opacity: isSpirit ? 0.78 : 1.0,
    roughness: isSpirit ? 0.28 : 0.72,
    metalness: isSpirit ? 0.55 : 0.1,
  });
  const accentMat = mats.createOreCrystalMaterial(npc.accentColor, 0.95);

  if (npc.kind === 'old_wizard') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.18, 9), robeMat);
    robe.position.y = 0.62;
    robe.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.4, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 })
    );
    head.position.y = 1.32;
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.44, 6),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
    );
    beard.rotation.x = Math.PI;
    beard.position.set(0, 1.05, 0.18);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12), robeMat);
    brim.position.y = 1.54;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.66, 9), robeMat);
    hat.position.set(0, 1.88, -0.04);
    hat.rotation.x = -0.15;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.85, 6), mats.bark);
    staff.position.set(0.52, 0.94, 0.16);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
    orb.position.set(0.52, 1.94, 0.16);
    body.add(robe, head, beard, brim, hat, staff, orb);
  } else if (npc.kind === 'scholar' || npc.kind === 'philosopher' || npc.kind === 'astronomer') {
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.48, 1.15, 8), robeMat);
    robe.position.y = 0.6;
    robe.castShadow = true;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.42), mats.goldMetal);
    sash.position.y = 0.85;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.4),
      new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.68 })
    );
    head.position.y = 1.38;
    // Spectacles
    const glassL = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12), mats.goldMetal);
    glassL.position.set(-0.095, 1.41, 0.21);
    const glassR = glassL.clone();
    glassR.position.x = 0.095;
    // Scholar cap / mortarboard or astronomer crown
    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.14, 8), robeMat);
    capBase.position.y = 1.63;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.58), accentMat);
    board.position.y = 1.72;
    board.rotation.y = Math.PI / 4;
    // Floating golden tome / astrolabe
    const tome = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.28), mats.goldMetal);
    tome.position.set(0.48, 1.18, 0.26);
    tome.rotation.set(0.35, -0.3, 0);
    const tomeGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), accentMat);
    tomeGlow.position.set(0.48, 1.42, 0.26);
    body.add(robe, sash, head, glassL, glassR, capBase, board, tome, tomeGlow);
  } else {
    // Fallen Hero spectral knight
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.34), robeMat);
    torso.position.y = 0.88;
    const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), accentMat);
    shoulderL.position.set(-0.36, 1.12, 0);
    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 0.36;
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.42), robeMat);
    helm.position.y = 1.42;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: npc.accentColor }));
    visor.position.set(0, 1.44, 0.22);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.14), accentMat);
    blade.position.set(0.48, 0.82, 0.22);
    body.add(torso, shoulderL, shoulderR, helm, visor, blade);
  }

  // Quest/Interact ground rune halo
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.055, 6, 24),
    new THREE.MeshBasicMaterial({ color: npc.accentColor, transparent: true, opacity: 0.72 })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.08;
  group.add(halo);

  return { group, body, halo };
}

export function buildStaircaseModel(accentHex: string, mats: MaterialLibrary): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const accentMat = mats.createOreCrystalMaterial(accentHex, 1.1);

  // Stone platform frame
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 2.6), mats.stoneDark);
  base.position.y = 0.05;
  group.add(base);

  // Descending dark stairwell pit + visible stone steps
  const pit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.9), new THREE.MeshBasicMaterial({ color: 0x05070d }));
  pit.position.y = 0.09;
  group.add(pit);

  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.36), mats.stoneLight);
    step.position.set(0, 0.16 - i * 0.025, 0.66 - i * 0.44);
    group.add(step);
  }

  // Flanking rune beacons
  for (const sx of [-1.18, 1.18]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 6), mats.stoneDark);
    post.position.set(sx, 0.7, -0.9);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
    crystal.position.set(sx, 1.62, -0.9);
    group.add(post, crystal);
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.065, 6, 28),
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  group.add(ring);

  return { group, ring };
}

export function buildInfernalStructureModel(
  st: InfernalStructure,
  mats: MaterialLibrary
): { group: THREE.Group; light?: THREE.PointLight } {
  const group = new THREE.Group();
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.88, metalness: 0.08 });
  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.25, metalness: 0.45 });
  const emberMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.4, roughness: 0.4 });
  let light: THREE.PointLight | undefined;

  if (st.kind === 'ruined_house') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 2.8), basaltMat);
    base.position.y = 0.12;
    const wallBack = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.2, 0.28), basaltMat);
    wallBack.position.set(0, 1.2, -1.2);
    wallBack.castShadow = true;
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.65, 2.5), basaltMat);
    wallLeft.position.set(-1.35, 0.92, 0);
    wallLeft.castShadow = true;
    const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.1, 1.5), basaltMat);
    wallRight.position.set(1.35, 0.65, -0.45);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.35, 4), new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.92 }));
    roof.position.set(-0.35, 2.5, -0.35);
    roof.rotation.y = Math.PI / 4;
    roof.rotation.z = 0.18;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.9, 0.55), obsidianMat);
    chimney.position.set(0.95, 1.45, -1.05);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 0.2), emberMat);
    glow.position.set(0, 0.55, -1.0);
    group.add(base, wallBack, wallLeft, wallRight, roof, chimney, glow);
  } else if (st.kind === 'castle_keep') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.5, 4.8), obsidianMat);
    plinth.position.y = 0.25;
    const keep = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 3.4), basaltMat);
    keep.position.set(0, 2.1, -0.2);
    keep.castShadow = true;
    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.0, 0.32), new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0x9a3412, emissiveIntensity: 0.8 }));
    gate.position.set(0, 1.1, 1.56);
    group.add(plinth, keep, gate);
    for (const tx of [-2.4, 2.4]) {
      for (const tz of [-1.9, 1.6]) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 5.2, 8), obsidianMat);
        tower.position.set(tx, 2.6, tz);
        tower.castShadow = true;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 }));
        cap.position.set(tx, 5.85, tz);
        const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emberMat);
        beacon.position.set(tx, 6.75, tz);
        group.add(tower, cap, beacon);
      }
    }
    light = new THREE.PointLight(0xff5522, 14, 18, 1.4);
    light.position.set(0, 3.2, 2.2);
    group.add(light);
  } else if (st.kind === 'obsidian_spire') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.25, 0.8, 6), basaltMat);
    base.position.y = 0.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.68, 3.9, 5), obsidianMat);
    spire.position.y = 2.2;
    spire.castShadow = true;
    const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), emberMat);
    vein.position.set(0.22, 1.8, 0.34);
    group.add(base, spire, vein);
  } else if (st.kind === 'lava_geyser') {
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.38, 1.2, 8), basaltMat);
    mound.position.y = 0.6;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 8), emberMat);
    pool.position.y = 1.15;
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.65, 6), emberMat);
    jet.position.y = 1.95;
    group.add(mound, pool, jet);
  } else if (st.kind === 'dead_tree') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.4, 6), basaltMat);
    trunk.position.y = 1.2;
    trunk.castShadow = true;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.35, 5), basaltMat);
    b1.position.set(0.42, 2.1, 0);
    b1.rotation.z = -0.85;
    const b2 = b1.clone();
    b2.position.set(-0.38, 1.85, 0.22);
    b2.rotation.z = 0.78;
    const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), emberMat);
    ember.position.set(0.75, 2.55, 0);
    group.add(trunk, b1, b2, ember);
  } else if (st.kind === 'brazier') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 1.1, 6), obsidianMat);
    stand.position.y = 0.55;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.36, 0.32, 8), mats.ironMetal);
    bowl.position.y = 1.18;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.92, 6), emberMat);
    flame.position.y = 1.65;
    group.add(stand, bowl, flame);
  } else if (st.kind === 'dragon_bones') {
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 });
    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.95 - i * 0.14, 0.09, 6, 12, Math.PI), boneMat);
      rib.position.set(0, 0.05, -0.65 + i * 0.65);
      group.add(rib);
    }
  } else if (st.kind === 'ember_altar') {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 1.8), obsidianMat);
    step.position.y = 0.12;
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), basaltMat);
    core.position.y = 0.75;
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), emberMat);
    rune.position.y = 1.78;
    group.add(step, core, rune);
  }

  group.scale.setScalar(st.scale);
  group.rotation.y = st.rotation;
  return { group, light };
}

export function buildShyPropModel(
  prop: ShyProp,
  mats: MaterialLibrary
): { group: THREE.Group; light?: THREE.PointLight } {
  const group = new THREE.Group();
  let light: THREE.PointLight | undefined;

  if (prop.kind === 'house') {
    // Grand Minecraft-style half-timbered / stone cottage (~5.4 x 4.6 x 4.8 m)
    const accentTrim = new THREE.MeshStandardMaterial({
      color: prop.color || '#9a3412',
      roughness: 0.68,
    });
    const doorWood = new THREE.MeshStandardMaterial({ color: 0x6b3f21, roughness: 0.82 });
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });

    // Cobblestone foundation + front porch steps
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.45, 4.7), mats.stoneDark);
    plinth.position.y = 0.22;
    plinth.receiveShadow = true;
    plinth.castShadow = true;

    const porch = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.26, 0.9), mats.stoneLight);
    porch.position.set(0, 0.13, 2.55);
    porch.receiveShadow = true;

    // Main timber-framed plaster walls
    const wallMat = prop.houseStyle === 'stone' ? mats.stoneLight : mats.plasterTimber;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.05, 2.65, 4.15), wallMat);
    walls.position.y = 1.75;
    walls.castShadow = true;
    walls.receiveShadow = true;

    // Corner oak log pillars (Minecraft Village trademark!)
    for (const cx of [-2.48, 2.48]) {
      for (const cz of [-2.02, 2.02]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.82, 0.42), mats.bark);
        pillar.position.set(cx, 1.82, cz);
        pillar.castShadow = true;
        group.add(pillar);
      }
    }

    // Layered stepped Minecraft-style gable roof
    const roofTier1 = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.42, 5.0), mats.roofShingle);
    roofTier1.position.y = 3.22;
    roofTier1.castShadow = true;

    const roofTier2 = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.52, 4.05), mats.roofShingle);
    roofTier2.position.y = 3.68;
    roofTier2.castShadow = true;

    const roofTier3 = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.55, 2.85), accentTrim);
    roofTier3.position.y = 4.18;
    roofTier3.castShadow = true;

    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.35, 1.15), mats.bark);
    ridgeBeam.position.y = 4.58;
    ridgeBeam.castShadow = true;

    // Framed recessed front oak door + brass handle + porch overhang
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.08, 0.24), mats.bark);
    doorFrame.position.set(0, 1.44, 2.05);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.86, 0.28), doorWood);
    doorLeaf.position.set(0, 1.35, 2.08);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.goldMetal);
    knob.position.set(0.36, 1.32, 2.24);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.85), accentTrim);
    awning.position.set(0, 2.55, 2.42);
    awning.rotation.x = 0.2;

    // Front porch hanging lanterns
    for (const lx of [-0.95, 0.95]) {
      const lGlow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      lGlow.position.set(lx, 2.18, 2.38);
      group.add(lGlow);
    }

    // Front & side mullioned windows + flower planter boxes
    for (const wx of [-1.58, 1.58]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.92, 0.16), mats.bark);
      frame.position.set(wx, 1.82, 2.06);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.7, 0.18), winMat);
      glass.position.set(wx, 1.82, 2.08);
      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.24, 0.34), mats.woodPlank);
      planter.position.set(wx, 1.24, 2.18);
      const bloom = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.18, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.7 })
      );
      bloom.position.set(wx, 1.4, 2.18);
      group.add(frame, glass, planter, bloom);
    }
    for (const sx of [-2.52, 2.52]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 1.15), winMat);
      sideGlass.position.set(sx, 1.82, 0);
      group.add(sideGlass);
    }

    // Brick Chimney + warm cap
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.68), mats.stoneDark);
    chimney.position.set(1.65, 4.15, -0.85);
    chimney.castShadow = true;
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.2, 0.84), mats.stoneLight);
    chimneyCap.position.set(1.65, 5.22, -0.85);

    group.add(
      plinth,
      porch,
      walls,
      roofTier1,
      roofTier2,
      roofTier3,
      ridgeBeam,
      doorFrame,
      doorLeaf,
      knob,
      awning,
      chimney,
      chimneyCap
    );
  } else if (prop.kind === 'gacha_altar') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.28, 8), mats.stoneDark);
    base.position.y = 0.14;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.15, 8), mats.stoneLight);
    ped.position.y = 0.82;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      mats.createOreCrystalMaterial('#facc15', 1.25)
    );
    star.position.y = 2.05;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xe879f9 })
    );
    halo.rotation.x = Math.PI / 2.6;
    halo.position.y = 2.05;
    group.add(base, ped, star, halo);
  } else if (prop.kind === 'market_stall' || prop.kind === 'potion_stall') {
    const isPotion = prop.kind === 'potion_stall';
    const awningColor = isPotion ? 0x7e22ce : 0xd97706;
    const stripeColor = isPotion ? 0xf5d0fe : 0xfef3c7;

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.92, 1.15), mats.woodPlank);
    counter.position.y = 0.46;
    counter.castShadow = true;
    group.add(counter);

    for (const px of [-1.28, 1.28]) {
      for (const pz of [-0.5, 0.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.15, 0.16), mats.bark);
        post.position.set(px, 1.08, pz);
        group.add(post);
      }
    }

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.15, 0.16, 1.65),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.72 })
    );
    awning.position.set(0, 2.18, 0.05);
    awning.rotation.x = 0.18;
    awning.castShadow = true;
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(3.15, 0.1, 0.24),
      new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.6 })
    );
    trim.position.set(0, 2.04, 0.86);
    group.add(awning, trim);

    if (isPotion) {
      const colors = [0xef4444, 0x38bdf8, 0x22c55e, 0xe879f9];
      colors.forEach((c, i) => {
        const flask = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 8, 8),
          new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.2 })
        );
        flask.position.set(-0.82 + i * 0.55, 1.08, 0.12);
        group.add(flask);
      });
    } else {
      const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.58), mats.goldMetal);
      crate1.position.set(-0.62, 1.12, 0);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mats.createOreCrystalMaterial('#38bdf8', 0.8));
      gem.position.set(0.5, 1.18, 0.05);
      group.add(crate1, gem);
    }
  } else if (prop.kind === 'altar' || prop.kind === 'shrine') {
    const isShrine = prop.kind === 'shrine';
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.22, 8), mats.stoneLight);
    step1.position.y = 0.11;
    step1.receiveShadow = true;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.95), mats.stoneDark);
    ped.position.y = 0.72;
    ped.castShadow = true;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      mats.createOreCrystalMaterial(isShrine ? '#34d399' : '#38bdf8', 1.15)
    );
    orb.position.y = 1.85;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: isShrine ? 0x34d399 : 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.65;
    group.add(step1, ped, orb, ring);
  } else if (prop.kind === 'well') {
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.85, 10), mats.stoneLight);
    wall.position.y = 0.42;
    wall.castShadow = true;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.75, 12), mats.water);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.86;
    for (const px of [-0.72, 0.72]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.16), mats.bark);
      post.position.set(px, 1.45, 0);
      group.add(post);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.85, 4), mats.roofShingle);
    roof.position.y = 2.45;
    roof.rotation.y = Math.PI / 4;
    group.add(wall, pool, roof);
  } else if (prop.kind === 'bench') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.58), mats.woodPlank);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 0.12), mats.woodPlank);
    back.position.set(0, 0.76, -0.22);
    for (const lx of [-0.68, 0.68]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.52), mats.ironMetal);
      leg.position.set(lx, 0.24, 0);
      group.add(leg);
    }
    group.add(seat, back);
  } else if (prop.kind === 'fence') {
    for (const fx of [-0.75, 0, 0.75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), mats.bark);
      post.position.set(fx, 0.46, 0);
      group.add(post);
    }
    for (const ry of [0.35, 0.68]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.12, 0.08), mats.woodPlank);
      rail.position.y = ry;
      group.add(rail);
    }
  } else if (prop.kind === 'cart') {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.25), mats.woodPlank);
    bed.position.y = 0.56;
    bed.castShadow = true;
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 1.75, 8, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
    );
    canopy.rotation.z = Math.PI / 2;
    canopy.position.y = 1.05;
    for (const wz of [-0.68, 0.68]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 10), mats.bark);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(0, 0.45, wz);
      group.add(wheel);
    }
    group.add(bed, canopy);
  } else if (prop.kind === 'signpost') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.65, 6), mats.bark);
    post.position.y = 0.82;
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.08), mats.woodPlank);
    arm1.position.set(0.28, 1.42, 0);
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.08), mats.woodPlank);
    arm2.position.set(-0.24, 1.12, 0);
    arm2.rotation.y = 0.4;
    group.add(post, arm1, arm2);
  } else if (prop.kind === 'crates') {
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mats.woodPlank);
    c1.position.set(-0.28, 0.35, 0);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), mats.woodPlank);
    c2.position.set(0.42, 0.28, 0.18);
    c2.rotation.y = 0.35;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.82, 10), mats.bark);
    barrel.position.set(0.08, 0.9, -0.15);
    group.add(c1, c2, barrel);
  } else if (prop.kind === 'garden') {
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.95 })
    );
    bed.position.y = 0.06;
    bed.receiveShadow = true;
    const borderMat = mats.stoneLight;
    for (const z of [-1.45, 1.45]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.24, 0.2), borderMat);
      curb.position.set(0, 0.12, z);
      group.add(curb);
    }
    const fColors = [0xf472b6, 0xfacc15, 0xf87171, 0x38bdf8, 0xc084fc];
    for (let i = 0; i < 10; i++) {
      const fx = -1.4 + (i % 5) * 0.7;
      const fz = i < 5 ? -0.65 : 0.65;
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 })
      );
      bush.position.set(fx, 0.28, fz);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 6, 6),
        new THREE.MeshStandardMaterial({ color: fColors[i % fColors.length], roughness: 0.6 })
      );
      bloom.position.set(fx, 0.5, fz);
      group.add(bush, bloom);
    }
    group.add(bed);
  } else if (prop.kind === 'fountain') {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.45, 12), mats.stoneLight);
    basin.position.y = 0.22;
    basin.castShadow = true;
    basin.receiveShadow = true;
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.22, 16), mats.water);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.46;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 1.4, 8), mats.stoneDark);
    spire.position.y = 0.85;
    const jet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mats.createOreCrystalMaterial('#38bdf8', 0.9));
    jet.position.y = 1.62;
    group.add(basin, water, spire, jet);
  } else if (prop.kind === 'castle_gate') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.86 });
    const trimMat = new THREE.MeshStandardMaterial({ color: prop.color || '#d97706', roughness: 0.45, metalness: 0.35 });
    const keep = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.6, 3.4), stoneMat);
    keep.position.y = 2.3;
    keep.castShadow = true;
    keep.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.35, 2.3, 4), trimMat);
    roof.position.y = 5.65;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 1, 0.78);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.45, 0.4), new THREE.MeshBasicMaterial({ color: 0x09090b }));
    door.position.set(0, 1.22, 1.65);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), mats.createOreCrystalMaterial('#facc15', 1.1));
    crest.position.set(0, 3.4, 1.85);
    group.add(keep, roof, door, crest);
    for (const sx of [-3.05, 3.05]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 5.4, 8), stoneMat);
      tower.position.set(sx, 2.7, 0.8);
      tower.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.75, 8), trimMat);
      cap.position.set(sx, 6.2, 0.8);
      group.add(tower, cap);
    }
  } else if (prop.kind === 'stone_pillar') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.2), mats.stoneDark);
    base.position.y = 0.15;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 2.4, 8), mats.stoneLight);
    col.position.y = 1.45;
    col.castShadow = true;
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.createOreCrystalMaterial('#67e8f9', 0.8));
    rune.position.y = 2.9;
    group.add(base, col, rune);
  } else if (prop.kind === 'lantern') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.1, 6), mats.woodPlank);
    post.position.y = 1.05;
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    glow.position.y = 2.15;
    group.add(post, glow);
  } else if (prop.kind === 'tree_sakura' || prop.kind === 'tree_oak') {
    const isSakura = prop.kind === 'tree_sakura';
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.0, 6), mats.bark);
    trunk.position.y = 1.0;
    trunk.castShadow = true;
    const canopyMat = new THREE.MeshStandardMaterial({
      color: isSakura ? 0xf9a8d4 : 0x22c55e,
      roughness: 0.82,
    });
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), canopyMat);
    canopy.position.y = 2.55;
    canopy.castShadow = true;
    group.add(trunk, canopy);
  } else if (prop.kind === 'tree_bamboo') {
    const bMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });
    for (let i = 0; i < 3; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.2 + (i % 2) * 0.7, 6), bMat);
      stalk.position.set(-0.3 + i * 0.3, 1.6, (i % 2) * 0.22);
      stalk.castShadow = true;
      group.add(stalk);
    }
  } else if (prop.kind === 'flower_patch') {
    const cols = [0xf472b6, 0xfacc15, 0xfb7185, 0x93c5fd];
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7 })
      );
      f.position.set(Math.cos(i * 1.25) * 0.6, 0.12, Math.sin(i * 1.25) * 0.6);
      group.add(f);
    }
  } else if (prop.kind === 'villager') {
    const isScholar = prop.villager?.role === 'scholar';
    const tunicColor = prop.villager?.color || '#d97706';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.78, 0.42),
      new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.72 })
    );
    body.position.y = 0.78;
    body.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.5, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.78 })
    );
    head.position.y = 1.45;
    head.castShadow = true;
    const hat = isScholar
      ? new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.58), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 }))
      : new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 0.38, 6),
          new THREE.MeshStandardMaterial({ color: prop.villager?.role === 'alchemist' ? 0x6b21a8 : 0x78350f, roughness: 0.8 })
        );
    hat.position.y = 1.82;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.36), mats.stoneDark);
    legs.position.y = 0.21;
    group.add(legs, body, head, hat);
    if (isScholar) {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), mats.goldMetal);
      book.position.set(0.42, 1.05, 0.26);
      group.add(book);
    }
  } else if (prop.kind === 'rock') {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mats.stoneLight);
    r.position.y = 0.48;
    r.scale.set(1.25, 0.78, 1.05);
    r.castShadow = true;
    group.add(r);
  }

  group.scale.setScalar(prop.scale || 1);
  group.rotation.y = prop.rotation || 0;
  return { group, light };
}



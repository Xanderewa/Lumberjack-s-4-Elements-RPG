import * as THREE from 'three';
import { AxeTier, PickaxeTier, PlayerClass, SwordItem } from '../types';
import { MaterialLibrary } from './materials';
import { HeroTextureLibrary } from './heroTextures';

/**
 * Builds angular, beveled 3D weapons & tools strictly anchored at (0,0,0) = fist grip center.
 * Shaft runs along local +Y (positive upward toward weapon tip, negative downward for pommel/butt-cap).
 * Right gauntlet fingers wrap around Y ∈ [-0.08, +0.08] with zero floating offset.
 */
export function buildAngularToolMesh(
  tool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod',
  sword: SwordItem,
  axe: AxeTier,
  pickaxe: PickaxeTier,
  mats: MaterialLibrary,
  heroTex: HeroTextureLibrary,
  playerClass?: PlayerClass
): THREE.Group {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xb88b68,
    map: heroTex.runeWood.map,
    bumpMap: heroTex.runeWood.bumpMap,
    bumpScale: 0.055,
    roughness: 0.84,
    metalness: 0.05,
  });

  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.88,
    metalness: 0.04,
  });

  // Iconic Twisted Gnarled Arcane Staff for La Elfa Maga (matches reference sheet!)
  if (tool === 'sword' && playerClass === 'mage') {
    const isGemTier = sword.tier >= 5 || Boolean(sword.isLegendary);
    const crystalHex =
      sword.tier >= 2
        ? sword.glowColor || sword.bladeColor || '#7dd3fc'
        : '#93c5fd';
    const staffEmissive = sword.isLegendary ? crystalHex : isGemTier ? crystalHex : '#6366f1';

    // Sinuous gnarled dark-wood shaft passing dead-center through fist at (0,0,0)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.58, 0),
      new THREE.Vector3(0.015, -0.26, -0.015),
      new THREE.Vector3(0, 0.0, 0), // Exact fist grip
      new THREE.Vector3(-0.02, 0.3, 0.012),
      new THREE.Vector3(0.022, 0.58, -0.012),
      new THREE.Vector3(0, 0.78, 0),
    ]);
    const shaft = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.028, 6, false),
      woodMat
    );
    shaft.castShadow = true;
    g.add(shaft);

    // Leather grip wrap rings right around fist
    for (const wy of [-0.075, -0.025, 0.025, 0.075]) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.034, 0.022, 6),
        wrapMat
      );
      band.position.set(0, wy, 0);
      g.add(band);
    }

    // Bottom diamond iron ferrule / butt-cap
    const metalMat = new THREE.MeshPhysicalMaterial({
      color: sword.tier >= 4 ? '#cbd5e1' : '#7b8794',
      map: heroTex.forgedIron.map,
      bumpMap: heroTex.forgedIron.bumpMap,
      bumpScale: 0.04,
      metalness: 0.86,
      roughness: 0.28,
      flatShading: true,
    });
    const buttCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), metalMat);
    buttCap.scale.set(0.75, 1.45, 0.75);
    buttCap.position.set(0, -0.61, 0);
    g.add(buttCap);

    // Intertwined twisted metal crown cradling the glowing crystal
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.028, 0.72, Math.sin(ang) * 0.028),
        new THREE.Vector3(Math.cos(ang + 0.55) * 0.115, 0.84, Math.sin(ang + 0.55) * 0.115),
        new THREE.Vector3(Math.cos(ang + 0.2) * 0.13, 0.99, Math.sin(ang + 0.2) * 0.13),
        new THREE.Vector3(Math.cos(ang) * 0.06, 1.12, Math.sin(ang) * 0.06),
      ]);
      const prong = new THREE.Mesh(new THREE.TubeGeometry(prongCurve, 10, 0.019, 5, false), metalMat);
      prong.castShadow = true;
      g.add(prong);
    }

    // Faceted glowing arcane crystal floating inside crown
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: crystalHex,
      emissive: staffEmissive,
      emissiveIntensity: sword.isLegendary ? 1.5 : 1.05,
      metalness: 0.18,
      roughness: 0.08,
      clearcoat: 1.0,
      flatShading: true,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), crystalMat);
    crystal.scale.set(0.82, 1.58, 0.78);
    crystal.position.set(0, 1.0, 0);
    g.add(crystal);

    // Inner white-hot diamond core
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.045, 0),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    core.scale.set(0.7, 1.35, 0.7);
    core.position.set(0, 1.0, 0);
    g.add(core);

    if (sword.isLegendary) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.014, 5, 16),
        new THREE.MeshBasicMaterial({ color: crystalHex, transparent: true, opacity: 0.8 })
      );
      halo.position.set(0, 1.0, 0);
      halo.rotation.x = Math.PI / 3;
      g.add(halo);
    }
    return g;
  }

  if (tool === 'sword') {
    const guardMat = new THREE.MeshPhysicalMaterial({
      color: sword.color,
      map: heroTex.forgedIron.map,
      bumpMap: heroTex.forgedIron.bumpMap,
      bumpScale: 0.04,
      metalness: 0.85,
      roughness: 0.28,
      flatShading: true,
    });
    const isGemTier = sword.tier >= 6 || Boolean(sword.isLegendary);
    const bladeMat = new THREE.MeshPhysicalMaterial({
      color: sword.bladeColor,
      emissive: isGemTier ? sword.glowColor || sword.bladeColor : '#000000',
      emissiveIntensity: sword.isLegendary ? 0.95 : isGemTier ? 0.35 + (sword.tier - 5) * 0.08 : 0,
      metalness: sword.tier <= 1 ? 0.22 : 0.9,
      roughness: sword.tier <= 1 ? 0.65 : 0.18,
      clearcoat: 0.85,
      flatShading: true,
    });

    // Grip centered right at y=0
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.28, 6), wrapMat);
    handle.position.set(0, 0, 0);
    g.add(handle);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), guardMat);
    pommel.position.set(0, -0.17, 0);
    g.add(pommel);

    // Angular flared crossguard
    const guardShape = new THREE.Shape();
    guardShape.moveTo(-0.2, 0.035);
    guardShape.lineTo(0.2, 0.035);
    guardShape.lineTo(0.16, -0.028);
    guardShape.lineTo(0, -0.05);
    guardShape.lineTo(-0.16, -0.028);
    guardShape.closePath();
    const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 1,
    });
    guardGeo.center();
    const guard = new THREE.Mesh(guardGeo, guardMat);
    guard.position.set(0, 0.16, 0);
    g.add(guard);

    // Tapered diamond-bevel broadsword blade
    const bladeLen = 0.84 + Math.min(0.32, sword.tier * 0.03);
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.082, 0);
    bladeShape.lineTo(0.082, 0);
    bladeShape.lineTo(0.058, bladeLen * 0.8);
    bladeShape.lineTo(0, bladeLen);
    bladeShape.lineTo(-0.058, bladeLen * 0.8);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.012,
      bevelSegments: 1,
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(0, 0.18, -0.012);
    blade.castShadow = true;
    g.add(blade);

    const lowerName = `${sword.id} ${sword.name}`.toLowerCase();
    const isHammer = lowerName.includes('martillo') || lowerName.includes('lava');
    const isSpear = lowerName.includes('lanza') || lowerName.includes('criogénica') || lowerName.includes('ice');
    const isScytheAxe = lowerName.includes('segadora') || lowerName.includes('hacha');

    if (isHammer) {
      const hBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.24), bladeMat);
      hBlock.position.set(0, 0.88, 0);
      hBlock.castShadow = true;
      const capL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.28), guardMat);
      capL.position.set(-0.22, 0.88, 0);
      const capR = capL.clone();
      capR.position.x = 0.22;
      g.add(hBlock, capL, capR);
      blade.scale.set(0.32, 0.82, 0.8);
    } else if (isSpear) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 1.05, 6), woodMat);
      pole.position.set(0, 0.48, 0);
      g.add(pole);
      blade.scale.set(0.62, 0.55, 0.72);
      blade.position.set(0, 0.86, -0.01);
    } else if (isScytheAxe) {
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12, Math.PI * 0.9), bladeMat);
      crescent.position.set(0.14, 0.82, 0);
      crescent.rotation.z = -Math.PI * 0.42;
      crescent.castShadow = true;
      g.add(crescent);
    }

    if (sword.tier >= 5 || sword.isLegendary) {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(sword.isLegendary ? 0.08 : 0.055, 0),
        mats.createOreCrystalMaterial(sword.glowColor || sword.bladeColor, sword.isLegendary ? 1.4 : 0.8)
      );
      gem.position.set(0, 0.16, 0.052);
      g.add(gem);
    }
    if (sword.isLegendary || sword.tier >= 14) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.018, 5, 18),
        new THREE.MeshBasicMaterial({ color: sword.glowColor || sword.bladeColor, transparent: true, opacity: 0.82 })
      );
      halo.position.set(0, 0.66, 0);
      halo.rotation.x = Math.PI / 2;
      g.add(halo);
    }
    return g;
  }

  if (tool === 'axe') {
    // Bearded Nordic War-Axe matching El Leñador reference sheet!
    const headTint = axe.id >= 2 ? axe.bladeColor : '#b4bdc6';
    const headMat = new THREE.MeshPhysicalMaterial({
      color: headTint,
      map: heroTex.forgedIron.map,
      bumpMap: heroTex.forgedIron.bumpMap,
      bumpScale: 0.055,
      metalness: 0.88,
      roughness: 0.3,
      emissive: axe.id >= 3 ? axe.color : '#000000',
      emissiveIntensity: axe.id >= 3 ? 0.38 : 0,
      flatShading: true,
    });

    // Thick slightly curved ash-wood haft with fist centered at y = 0
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, -0.26, 0),
      new THREE.Vector3(0, 0, 0), // exact fist grip
      new THREE.Vector3(0.015, 0.38, 0),
      new THREE.Vector3(0, 0.82, 0),
    ]);
    const shaft = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 10, 0.036, 6, false), woodMat);
    shaft.castShadow = true;
    g.add(shaft);

    // Pommel cap & grip wraps
    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.06, 6), mats.ironMetal);
    pommel.position.set(-0.02, -0.28, 0);
    g.add(pommel);
    for (const wy of [-0.08, -0.02, 0.04, 0.1]) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.024, 6), wrapMat);
      wrap.position.set(0, wy, 0);
      g.add(wrap);
    }

    // Iron socket collar
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.11), headMat);
    collar.position.set(0, 0.72, 0);
    collar.castShadow = true;
    g.add(collar);

    // Wide bearded Norse axe blade (ExtrudeGeometry angled forward toward +Z when swung!)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.06, -0.065);
    bladeShape.lineTo(0.24, -0.26); // Long bearded lower hook
    bladeShape.lineTo(0.37, -0.22);
    bladeShape.lineTo(0.43, 0.0);
    bladeShape.lineTo(0.36, 0.24);
    bladeShape.lineTo(0.21, 0.16);
    bladeShape.lineTo(0.06, 0.065);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.01,
      bevelSegments: 1,
    });
    const blade = new THREE.Mesh(bladeGeo, headMat);
    blade.position.set(0, 0.72, -0.016);
    blade.castShadow = true;
    g.add(blade);

    // Small rear spike hammer poll
    const backPoll = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), headMat);
    backPoll.rotation.z = Math.PI / 2;
    backPoll.position.set(-0.15, 0.72, 0);
    g.add(backPoll);

    // Rotate so blade edge faces forward along character +Z swing arc
    g.rotation.y = Math.PI / 2;
    return g;
  }

  if (tool === 'pickaxe') {
    // Angular Double-Headed Rune Miner Pickaxe matching El Enano Minero reference sheet!
    const headTint = pickaxe.id >= 2 ? pickaxe.color : '#a5b0ba';
    const headMat = new THREE.MeshPhysicalMaterial({
      color: headTint,
      map: heroTex.forgedIron.map,
      bumpMap: heroTex.forgedIron.bumpMap,
      bumpScale: 0.055,
      metalness: pickaxe.id === 0 ? 0.25 : 0.9,
      roughness: pickaxe.id === 0 ? 0.72 : 0.24,
      emissive: pickaxe.id >= 3 ? pickaxe.color : '#000000',
      emissiveIntensity: pickaxe.id >= 3 ? 0.38 : 0,
      flatShading: true,
    });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 1.02, 6), woodMat);
    shaft.position.set(0, 0.3, 0); // Fist sits right at y = 0!
    shaft.castShadow = true;
    g.add(shaft);

    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.11), mats.ironMetal);
    pommel.position.set(0, -0.22, 0);
    g.add(pommel);

    for (const wy of [-0.08, -0.02, 0.04, 0.1]) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.026, 6), wrapMat);
      wrap.position.set(0, wy, 0);
      g.add(wrap);
    }

    // Center hexagonal rune socket block
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.16, 6), headMat);
    socket.position.set(0, 0.72, 0);
    socket.castShadow = true;
    g.add(socket);

    // Swept angular twin curved pick blades (ExtrudeGeometry)
    const pickShape = new THREE.Shape();
    pickShape.moveTo(-0.07, 0.065);
    pickShape.lineTo(0.07, 0.065);
    pickShape.lineTo(0.28, 0.02);
    pickShape.lineTo(0.46, -0.14); // Razor right curved tip
    pickShape.lineTo(0.25, -0.045);
    pickShape.lineTo(0.06, -0.06);
    pickShape.lineTo(-0.06, -0.06);
    pickShape.lineTo(-0.25, -0.045);
    pickShape.lineTo(-0.46, -0.14); // Razor left curved tip
    pickShape.lineTo(-0.28, 0.02);
    pickShape.closePath();

    const pickGeo = new THREE.ExtrudeGeometry(pickShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.01,
      bevelSegments: 1,
    });
    const pickHead = new THREE.Mesh(pickGeo, headMat);
    pickHead.position.set(0, 0.74, -0.026);
    pickHead.castShadow = true;
    g.add(pickHead);

    // Brass collar band below socket
    const brassBand = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.045, 6), mats.copperMetal);
    brassBand.position.set(0, 0.62, 0);
    g.add(brassBand);

    g.rotation.y = Math.PI / 2;
    return g;
  }

  // Fishing rod (cleanly gripped at y = 0)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.032, 1.48, 6), woodMat);
  rod.position.set(0, 0.62, 0.18);
  rod.rotation.x = 0.36;
  g.add(rod);

  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 8), mats.ironMetal);
  reel.rotation.z = Math.PI / 2;
  reel.position.set(0.045, 0.12, 0.04);
  g.add(reel);

  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.92, 4), lineMat);
  line.position.set(0, 0.85, 0.68);
  g.add(line);

  const bobber = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.065, 0),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
  );
  bobber.position.set(0, 0.38, 0.68);
  g.add(bobber);

  return g;
}

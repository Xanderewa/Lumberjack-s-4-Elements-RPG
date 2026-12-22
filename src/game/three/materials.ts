import * as THREE from 'three';
import { TextureLibrary } from './textures';

export interface MaterialLibrary {
  bark: THREE.MeshStandardMaterial;
  pineFoliage: THREE.MeshStandardMaterial;
  oakFoliage: THREE.MeshStandardMaterial;
  ancientFoliage: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  stumpTop: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  stoneLight: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  plasterTimber: THREE.MeshStandardMaterial;
  roofShingle: THREE.MeshStandardMaterial;
  ironMetal: THREE.MeshPhysicalMaterial;
  goldMetal: THREE.MeshPhysicalMaterial;
  copperMetal: THREE.MeshPhysicalMaterial;
  water: THREE.MeshPhysicalMaterial;
  lavaPool: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  flameCore: THREE.MeshBasicMaterial;
  flameOuter: THREE.MeshBasicMaterial;
  createOreCrystalMaterial: (color: string, emissiveIntensity?: number) => THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: TextureLibrary,
  isSoftwareGl: boolean
): MaterialLibrary {
  const disposables: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const bark = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.bark.map,
      bumpMap: textures.bark.bumpMap,
      bumpScale: 0.08,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const pineFoliage = track(
    new THREE.MeshStandardMaterial({
      color: 0x76b888,
      map: textures.foliage.map,
      bumpMap: textures.foliage.bumpMap,
      bumpScale: 0.08,
      roughness: 0.78,
      metalness: 0.03,
    })
  );

  const oakFoliage = track(
    new THREE.MeshStandardMaterial({
      color: 0xa6d98a,
      map: textures.foliage.map,
      bumpMap: textures.foliage.bumpMap,
      bumpScale: 0.08,
      roughness: 0.74,
      metalness: 0.03,
    })
  );

  const ancientFoliage = track(
    new THREE.MeshStandardMaterial({
      color: 0x5ca484,
      map: textures.foliage.map,
      bumpMap: textures.foliage.bumpMap,
      bumpScale: 0.09,
      roughness: 0.7,
      metalness: 0.06,
    })
  );

  const foliageDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x457554,
      map: textures.foliage.map,
      bumpMap: textures.foliage.bumpMap,
      bumpScale: 0.08,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const stumpTop = track(
    new THREE.MeshStandardMaterial({
      color: 0xc89a63,
      roughness: 0.84,
      metalness: 0.0,
    })
  );

  const stoneDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      map: textures.stoneWall.map,
      bumpMap: textures.stoneWall.bumpMap,
      bumpScale: 0.1,
      roughness: 0.86,
      metalness: 0.08,
    })
  );

  const stoneLight = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      map: textures.cobblestone.map,
      bumpMap: textures.cobblestone.bumpMap,
      bumpScale: 0.08,
      roughness: 0.76,
      metalness: 0.08,
    })
  );

  const woodPlank = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodPlank.map,
      bumpMap: textures.woodPlank.bumpMap,
      bumpScale: 0.05,
      roughness: 0.84,
      metalness: 0.04,
    })
  );

  const plasterTimber = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.plasterTimber.map,
      bumpMap: textures.plasterTimber.bumpMap,
      bumpScale: 0.08,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const roofShingle = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.roofShingle.map,
      bumpMap: textures.roofShingle.bumpMap,
      roughnessMap: textures.roofShingle.roughnessMap,
      bumpScale: 0.11,
      roughness: 0.82,
      metalness: 0.06,
    })
  );

  const ironMetal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.28,
      clearcoat: 0.2,
    })
  );

  const goldMetal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      metalness: 0.94,
      roughness: 0.18,
      clearcoat: 0.35,
    })
  );

  const copperMetal = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      metalness: 0.85,
      roughness: 0.3,
    })
  );

  const water = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      map: textures.water,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.82 : 0.92,
      ior: 1.33,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      emissive: 0x0369a1,
      emissiveIntensity: 0.22,
    })
  );

  const lavaPool = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.lavaPool,
      emissive: 0xff5500,
      emissiveMap: textures.lavaPool,
      emissiveIntensity: 1.35,
      roughness: 0.45,
      metalness: 0.05,
    })
  );

  const contactShadow = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );

  const flameCore = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
    })
  );

  const flameOuter = track(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.8,
    })
  );

  const createOreCrystalMaterial = (color: string, emissiveIntensity = 0.4) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color,
        emissive: color,
        emissiveIntensity,
        metalness: 0.35,
        roughness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        flatShading: true,
      })
    );

  return {
    bark,
    pineFoliage,
    oakFoliage,
    ancientFoliage,
    foliageDark,
    stumpTop,
    stoneDark,
    stoneLight,
    woodPlank,
    plasterTimber,
    roofShingle,
    ironMetal,
    goldMetal,
    copperMetal,
    water,
    lavaPool,
    contactShadow,
    flameCore,
    flameOuter,
    createOreCrystalMaterial,
    dispose() {
      for (const m of disposables) m.dispose();
    },
  };
}

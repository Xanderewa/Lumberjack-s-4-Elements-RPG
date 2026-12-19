/**
 * Modelos 3D optimizados para las estructuras de la Base de Supervivencia (3 Niveles):
 *   Nivel 1: Madera (troncos y tablones cálidos)
 *   Nivel 2: Madera de Roble (tablas oscuras reforzadas con hierro)
 *   Nivel 3: Salón de Piedra (mampostería tallada con ribetes dorados)
 */
import * as THREE from 'three';
import { BaseStructure, BaseStructureKind, BaseStructureTier } from '../types';
import { BASE_GRID_SIZE, getStructureTierMeta } from '../survivalBase';

export interface BaseStructureMeshHandle {
  group: THREE.Group;
  kind: BaseStructureKind;
  tier: BaseStructureTier;
  flameMesh?: THREE.Object3D;
  emberLight?: THREE.PointLight;
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();

function getCachedMat(
  key: string,
  color: string | number,
  roughness = 0.78,
  metalness = 0.08,
  emissive?: string | number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const existing = matCache.get(key);
  if (existing) return existing;
  const mat = new THREE.MeshStandardMaterial({
    color,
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
}

export function buildBaseStructureMesh(structure: BaseStructure): BaseStructureMeshHandle {
  const group = new THREE.Group();
  group.name = `base_${structure.id}`;
  group.userData = { baseStructureId: structure.id, kind: structure.kind, tier: structure.tier };

  const tierMeta = getStructureTierMeta(structure.tier);
  const mainMat = getCachedMat(
    `base_main_t${structure.tier}`,
    tierMeta.color,
    structure.tier === 3 ? 0.65 : 0.82,
    structure.tier === 3 ? 0.16 : 0.04
  );
  const trimMat = getCachedMat(
    `base_trim_t${structure.tier}`,
    tierMeta.trimColor,
    structure.tier === 3 ? 0.55 : 0.85,
    structure.tier === 3 ? 0.25 : 0.06
  );
  const ironMat = getCachedMat('base_iron', '#4b5563', 0.35, 0.78);
  const goldMat = getCachedMat('base_gold_accent', '#f59e0b', 0.28, 0.75, '#78350f', 0.22);
  const stoneMat = getCachedMat('base_stone_body', '#64748b', 0.8, 0.08);
  const darkStoneMat = getCachedMat('base_stone_dark', '#334155', 0.85, 0.1);

  const S = BASE_GRID_SIZE;
  let flameMesh: THREE.Object3D | undefined;
  let emberLight: THREE.PointLight | undefined;

  if (structure.kind === 'floor') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(S - 1, 5, S - 1), mainMat);
    slab.position.y = 2.5;
    slab.receiveShadow = true;
    slab.castShadow = false;
    group.add(slab);

    // Tablas / losas decorativas para distinguir los 3 niveles al instante
    const plankCount = structure.tier === 3 ? 3 : 4;
    for (let i = 0; i < plankCount; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(S - 4, 1.2, 2.2),
        structure.tier === 3 ? trimMat : trimMat
      );
      strip.position.set(0, 5.1, -S * 0.35 + (i * S * 0.7) / (plankCount - 1));
      strip.receiveShadow = true;
      group.add(strip);
    }

    if (structure.tier >= 2) {
      // Esquinas reforzadas en Roble (hierro) o Piedra (dorado)
      const cornerMat = structure.tier === 3 ? goldMat : ironMat;
      const offsets = [-S / 2 + 4, S / 2 - 4];
      for (const ox of offsets) {
        for (const oz of offsets) {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(6, 1.8, 6), cornerMat);
          cap.position.set(ox, 5.2, oz);
          group.add(cap);
        }
      }
    }
  } else if (structure.kind === 'wall') {
    const h = structure.tier === 1 ? 38 : structure.tier === 2 ? 44 : 50;
    const base = new THREE.Mesh(new THREE.BoxGeometry(S - 2, h, 12), mainMat);
    base.position.y = h / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Postes laterales robustos
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(10, h + 4, 15),
        trimMat
      );
      pillar.position.set(side * (S / 2 - 5), (h + 4) / 2, 0);
      pillar.castShadow = true;
      group.add(pillar);
    }

    // Bandas de refuerzo según nivel
    if (structure.tier === 2) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(S - 4, 4, 14), ironMat);
      brace.position.y = h * 0.55;
      group.add(brace);
    } else if (structure.tier === 3) {
      // Almenas del Salón de Piedra + friso dorado
      for (let i = -1; i <= 1; i++) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(10, 7, 13), stoneMat);
        merlon.position.set(i * 15, h + 3.5, 0);
        merlon.castShadow = true;
        group.add(merlon);
      }
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(S - 2, 3, 14.2), goldMat);
      frieze.position.y = h - 4;
      group.add(frieze);
    }
  } else if (structure.kind === 'door') {
    const h = structure.tier === 3 ? 48 : 42;
    // Marco lateral
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(10, h, 14), trimMat);
      frame.position.set(side * (S / 2 - 5), h / 2, 0);
      frame.castShadow = true;
      group.add(frame);
    }
    // Dintel superior
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(S, 9, 15), structure.tier === 3 ? stoneMat : trimMat);
    lintel.position.y = h - 4.5;
    lintel.castShadow = true;
    group.add(lintel);

    // Hoja de puerta entreabierta / estilizada
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(S - 22, h - 10, 5), mainMat);
    leaf.position.set(-4, (h - 10) / 2, 5);
    leaf.rotation.y = 0.35;
    leaf.castShadow = true;
    group.add(leaf);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 8), structure.tier === 3 ? goldMat : ironMat);
    knob.position.set(4, 18, 2);
    group.add(knob);
  } else if (structure.kind === 'defense_spike') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(S - 8, 8, 16), structure.tier === 3 ? stoneMat : trimMat);
    plinth.position.y = 4;
    plinth.castShadow = true;
    group.add(plinth);

    const spikeMat = structure.tier === 1 ? mainMat : structure.tier === 2 ? ironMat : goldMat;
    const count = 4;
    for (let i = 0; i < count; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(4.2, 26 + structure.tier * 4, 6), spikeMat);
      spike.position.set(-14 + i * 9.5, 16, 0);
      spike.rotation.x = 0.15;
      spike.castShadow = true;
      group.add(spike);
    }
  } else if (structure.kind === 'furnace') {
    // Horno de piedra esculpida con boca incandescente y chimenea
    const body = new THREE.Mesh(new THREE.BoxGeometry(34, 28, 30), stoneMat);
    body.position.y = 14;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(10, 14, 12, 8), darkStoneMat);
    cap.position.y = 33;
    cap.castShadow = true;
    group.add(cap);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7, 16, 8), darkStoneMat);
    chimney.position.set(0, 44, -4);
    chimney.castShadow = true;
    group.add(chimney);

    const mouthFrame = new THREE.Mesh(
      new THREE.BoxGeometry(18, 14, 4),
      structure.tier === 3 ? goldMat : ironMat
    );
    mouthFrame.position.set(0, 11, 14.5);
    group.add(mouthFrame);

    const magmaMat = getCachedMat('furnace_glow', '#ff6b00', 0.2, 0, '#ff4500', 1.8);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(13, 9, 2), magmaMat);
    glow.position.set(0, 10.5, 16.2);
    group.add(glow);
    flameMesh = glow;

    if (structure.tier >= 2) {
      const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 20, 6), ironMat);
      sidePipe.position.set(17, 18, 0);
      group.add(sidePipe);
    }

    emberLight = new THREE.PointLight('#ff7722', 1.3 + structure.tier * 0.2, 160);
    emberLight.position.set(0, 18, 22);
    group.add(emberLight);
  } else if (structure.kind === 'storage_chest') {
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(30, 18, 22), mainMat);
    chestBody.position.y = 9;
    chestBody.castShadow = true;
    chestBody.receiveShadow = true;
    group.add(chestBody);

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 30, 10, 1, false, 0, Math.PI), trimMat);
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 18;
    lid.castShadow = true;
    group.add(lid);

    const bandMat = structure.tier === 3 ? goldMat : ironMat;
    for (const bx of [-10, 10]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(3, 19, 23), bandMat);
      band.position.set(bx, 9.5, 0);
      group.add(band);
    }
    const lock = new THREE.Mesh(new THREE.BoxGeometry(6, 7, 3), goldMat);
    lock.position.set(0, 15, 11.5);
    group.add(lock);
  } else if (structure.kind === 'campfire') {
    // Anillo de piedras + troncos cruzados + llama animada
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
    group.add(flame);
    flameMesh = flame;

    emberLight = new THREE.PointLight('#ff9a33', 1.5, 210);
    emberLight.position.set(0, 22, 0);
    group.add(emberLight);
  } else if (structure.kind === 'workbench') {
    // Mesa robusta con yunque lateral y tablón de herramientas
    const top = new THREE.Mesh(new THREE.BoxGeometry(36, 5, 24), mainMat);
    top.position.y = 20;
    top.castShadow = true;
    top.receiveShadow = true;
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
    anvil.castShadow = true;
    group.add(anvil);

    const scroll = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 12, 8),
      getCachedMat('bench_scroll', '#fef3c7', 0.85, 0)
    );
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(9, 24.5, 2);
    group.add(scroll);
  }

  group.position.set(structure.x, 0, structure.y);
  group.rotation.y = structure.rotation || 0;

  return {
    group,
    kind: structure.kind,
    tier: structure.tier,
    flameMesh,
    emberLight,
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ASSET_PACK_LIST,
  AssetPackManager,
  TARGET_CONTENT_CATALOG_MB,
  getPackIdForDungeon,
  getTotalCatalogSizeMb,
} from './assetPacks';
import {
  BASE_GRID_SIZE,
  BASE_STRUCTURE_ORDER,
  canAffordStructureCost,
  canPlaceStructure,
  createDefaultBaseStructures,
  getDemolishRefund,
  getStructureMaxHp,
  getStructureUpgradeCost,
  hasBaseStation,
  isInsideBasePlot,
  moveStructureInBase,
  snapToBaseGrid,
} from './survivalBase';
import {
  ESSENTIAL_RECIPES,
  SMELTING_RECIPES,
  canStartSmelt,
  collectCompletedSmeltJobs,
  createFurnaceJob,
  getBackpackCapacity,
  getSmeltProgress,
} from './smelting';
import {
  ENERGY_REGEN_PER_MIN,
  MAX_ENERGY,
  REGIONAL_ZONES,
  calculateTravelEnergyCost,
  canTravelToZone,
  computeEnergyRegen,
  getRegionalZoneById,
} from './regionalMap';

test('assetPacks: catálogo modular alcanza objetivo ~1 GB y mapea zonas', () => {
  const totalMb = getTotalCatalogSizeMb();
  assert.ok(totalMb >= 950 && totalMb <= 1150, `Expected ~1024 MB catalog, got ${totalMb}`);
  assert.equal(TARGET_CONTENT_CATALOG_MB, 1024);
  assert.ok(ASSET_PACK_LIST.length >= 12);

  assert.equal(getPackIdForDungeon('overworld'), 'zar_du_base');
  assert.equal(getPackIdForDungeon('subterranean'), 'cliffs_mines');
  assert.equal(getPackIdForDungeon('lava'), 'elemental_lava');
  assert.equal(getPackIdForDungeon('fire'), 'elemental_fire');
  assert.equal(getPackIdForDungeon('ice'), 'elemental_ice');
  assert.equal(getPackIdForDungeon('infernal'), 'elemental_infernal');
  assert.equal(getPackIdForDungeon('imagination'), 'imagination_realm');
  assert.equal(getPackIdForDungeon('infernal_lands'), 'infernal_lands');
  assert.equal(getPackIdForDungeon('cosmic_void'), 'cosmic_void');
});

test('assetPacks: gestión de presupuesto LRU protege paquetes fijos y libera caché', () => {
  const mgr = new AssetPackManager(80);
  // Paquetes fijos siempre cargados al inicio
  assert.equal(mgr.isLoaded('core_ui'), true);
  assert.equal(mgr.isLoaded('audio_medieval'), true);

  const evicted: string[] = [];
  mgr.onEvict((id) => evicted.push(id));

  mgr.loadPack('forest_zones', 100);
  mgr.loadPack('cliffs_mines', 200);
  mgr.loadPack('old_mansion', 300);

  // Presupuesto de 80 MB: debe mantener fijos + el último cargado y expulsar antiguos
  assert.equal(mgr.isLoaded('core_ui'), true);
  assert.equal(mgr.isLoaded('audio_medieval'), true);
  assert.equal(mgr.isLoaded('old_mansion'), true);
  assert.ok(evicted.length >= 1);
  assert.ok(mgr.getActiveRuntimeMb() <= 80);

  mgr.clearCache('old_mansion');
  assert.equal(mgr.isLoaded('old_mansion'), true);
  assert.equal(mgr.isLoaded('core_ui'), true);
});

test('survivalBase: refugio inicial sin solapamientos y estaciones clave', () => {
  const starter = createDefaultBaseStructures();
  assert.ok(starter.length >= 10);
  assert.equal(hasBaseStation(starter, 'storage_chest'), true);
  assert.equal(hasBaseStation(starter, 'workbench'), true);
  assert.equal(hasBaseStation(starter, 'campfire'), true);

  // Verificar que ninguna estructura no-suelo se solape con otra no-suelo
  const occupied = new Set<string>();
  for (const s of starter) {
    if (s.kind === 'floor') continue;
    const key = `${s.gx},${s.gy}`;
    assert.equal(occupied.has(key), false, `Overlap detected at ${key} (${s.id})`);
    occupied.add(key);
  }
});

test('survivalBase: parcela 30x30, movimiento sin pérdida, 3 niveles (Madera -> Roble -> Piedra) y reembolso', () => {
  assert.ok(BASE_STRUCTURE_ORDER.includes('furnace'));
  assert.ok(BASE_STRUCTURE_ORDER.includes('window'));
  assert.ok(BASE_STRUCTURE_ORDER.includes('bed'));
  const snapped = snapToBaseGrid(BASE_GRID_SIZE * 3 + 10, BASE_GRID_SIZE * 4 - 8);
  assert.equal(snapped.gx, 3);
  assert.equal(snapped.gy, 4);

  assert.equal(isInsideBasePlot(0, 0), true);
  assert.equal(isInsideBasePlot(29, 29), true);
  assert.equal(isInsideBasePlot(35, 35), false);

  const list = createDefaultBaseStructures();
  // Fuera de la parcela 30x30 debe rechazarse
  assert.equal(canPlaceStructure(list, 35, 35, 'floor').ok, false);
  // Dentro de la parcela 30x30 (5,5) se permite suelo -> muro -> no doble muro
  assert.equal(canPlaceStructure(list, 5, 5, 'floor').ok, true);
  const withFloor = [
    ...list,
    { id: 't1', kind: 'floor' as const, tier: 1 as const, gx: 5, gy: 5, x: 5 * BASE_GRID_SIZE, y: 5 * BASE_GRID_SIZE, rotation: 0, hp: 120, maxHp: 120 },
  ];
  assert.equal(canPlaceStructure(withFloor, 5, 5, 'floor').ok, false);
  assert.equal(canPlaceStructure(withFloor, 5, 5, 'wall').ok, true);

  const wallT1 = { id: 'w1', kind: 'wall' as const, tier: 1 as const, gx: 5, gy: 5, x: 5 * BASE_GRID_SIZE, y: 5 * BASE_GRID_SIZE, rotation: 0, hp: 220, maxHp: 220 };
  const withWall = [...withFloor, wallT1];
  assert.equal(canPlaceStructure(withWall, 5, 5, 'furnace').ok, false);

  // Mover una estación existente preserva su ID y tier sin solapar casillas ocupadas
  const chest = list.find((s) => s.kind === 'storage_chest')!;
  const blockedMove = moveStructureInBase(withWall, chest.id, 5, 5);
  assert.equal(blockedMove.ok, false);
  const validMove = moveStructureInBase(withWall, chest.id, 6, 6, Math.PI / 2);
  assert.equal(validMove.ok, true);
  const movedChest = validMove.list.find((s) => s.id === chest.id)!;
  assert.equal(movedChest.gx, 6);
  assert.equal(movedChest.gy, 6);
  assert.equal(movedChest.tier, chest.tier);
  assert.equal(movedChest.rotation, Math.PI / 2);

  // Escalado de HP entre Nv.1, Nv.2 y Nv.3
  const hp1 = getStructureMaxHp('wall', 1);
  const hp2 = getStructureMaxHp('wall', 2);
  const hp3 = getStructureMaxHp('wall', 3);
  assert.ok(hp1 < hp2 && hp2 < hp3);

  const cost2 = getStructureUpgradeCost(wallT1);
  assert.ok(cost2 && (cost2.wood || 0) > 0);
  assert.equal(canAffordStructureCost({ wood: 100, stone: 100, iron: 100 }, cost2!), true);
  assert.equal(canAffordStructureCost({ wood: 0, stone: 0, iron: 0 }, cost2!), false);

  const wallT3 = { ...wallT1, tier: 3 as const, hp: hp3, maxHp: hp3 };
  assert.equal(getStructureUpgradeCost(wallT3), null);

  const refund = getDemolishRefund(wallT3);
  assert.ok((refund.wood || 0) >= 1);
});

test('smelting: recetas esenciales, mochilas y cadena de Horno + Fundición', () => {
  assert.ok(ESSENTIAL_RECIPES.some((r) => r.id === 'rec_furnace'));
  assert.ok(ESSENTIAL_RECIPES.some((r) => r.id === 'rec_storage_chest'));
  assert.ok(ESSENTIAL_RECIPES.some((r) => r.id === 'rec_campfire'));
  assert.ok(ESSENTIAL_RECIPES.some((r) => r.id === 'rec_sword_iron' && r.requiresFurnace));

  assert.equal(getBackpackCapacity(0), 20);
  assert.equal(getBackpackCapacity(1), 26);
  assert.equal(getBackpackCapacity(2), 32);
  assert.equal(getBackpackCapacity(3), 40);
  assert.equal(getBackpackCapacity(99), 40);

  const ironRecipe = SMELTING_RECIPES.find((r) => r.id === 'iron_ingot')!;
  assert.equal(canStartSmelt({ wood: 0, coal: 0, ironOre: 0, goldOre: 0 }, ironRecipe, 'coal').ok, false);
  assert.equal(canStartSmelt({ wood: 0, coal: 1, ironOre: 2, goldOre: 0 }, ironRecipe, 'coal').ok, true);
  assert.equal(canStartSmelt({ wood: 3, coal: 0, ironOre: 2, goldOre: 0 }, ironRecipe, 'wood').ok, true);

  // Carbón vegetal usa madera como entrada Y combustible
  const charcoalRecipe = SMELTING_RECIPES.find((r) => r.id === 'charcoal')!;
  assert.equal(canStartSmelt({ wood: 4, coal: 0, ironOre: 0, goldOre: 0 }, charcoalRecipe, 'wood').ok, false);
  assert.equal(canStartSmelt({ wood: 5, coal: 0, ironOre: 0, goldOre: 0 }, charcoalRecipe, 'wood').ok, true);

  const t0 = 1_000_000;
  const job = createFurnaceJob(ironRecipe, 'coal', t0);
  assert.equal(getSmeltProgress(job, t0), 0);
  assert.equal(getSmeltProgress(job, t0 + ironRecipe.durationMs / 2), 0.5);
  assert.equal(getSmeltProgress(job, t0 + ironRecipe.durationMs + 500), 1);

  const mid = collectCompletedSmeltJobs([job], t0 + 100);
  assert.equal(mid.completed.length, 0);
  assert.equal(mid.remaining.length, 1);

  const done = collectCompletedSmeltJobs([job], t0 + ironRecipe.durationMs);
  assert.equal(done.completed.length, 1);
  assert.equal(done.remaining.length, 0);
  assert.equal(done.totals.iron, 1);
});

test('regionalMap: energía 500 máx (+10/min offline), sin botín automático y reglas de viaje', () => {
  assert.equal(MAX_ENERGY, 500);
  assert.equal(ENERGY_REGEN_PER_MIN, 10);
  assert.ok(REGIONAL_ZONES.length >= 16);
  assert.ok(REGIONAL_ZONES.some((z) => z.distanceKm >= 28));
  for (const zone of REGIONAL_ZONES) {
    assert.equal('expeditionLoot' in zone, false, `${zone.id} must not grant instant auto-loot`);
  }

  const t0 = 1_000_000;
  // 10 minutos offline = +100 energía
  const regen = computeEnergyRegen(120, MAX_ENERGY, t0, t0 + 10 * 60_000);
  assert.equal(regen.energy, 220);
  assert.equal(regen.gained, 100);

  // Tope en 500
  const capped = computeEnergyRegen(480, MAX_ENERGY, t0, t0 + 60 * 60_000);
  assert.equal(capped.energy, 500);
  assert.equal(capped.secondsToNextPoint, 0);

  // Tiempo parcial (3s de 6s necesarios para +1 punto)
  const partial = computeEnergyRegen(100, MAX_ENERGY, t0, t0 + 3000);
  assert.equal(partial.energy, 100);
  assert.equal(partial.secondsToNextPoint, 3);

  assert.equal(calculateTravelEnergyCost(0), 0);
  assert.ok(calculateTravelEnergyCost(30) > calculateTravelEnergyCost(5));

  const base = getRegionalZoneById('zar_du_base');
  assert.equal(canTravelToZone(0, base, 1).ok, true);

  const mansion = getRegionalZoneById('old_mansion');
  assert.equal(canTravelToZone(500, mansion, 2).ok, false); // nivel insuficiente
  assert.equal(canTravelToZone(5, mansion, 20).ok, false); // energía insuficiente
  assert.equal(canTravelToZone(500, mansion, 20).ok, true);
  assert.equal(canTravelToZone(500, mansion, 20, { old_mansion: t0 + 30_000 }, t0).ok, false); // cooldown
});

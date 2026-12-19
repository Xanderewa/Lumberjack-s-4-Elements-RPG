/**
 * Arquitectura modular escalable hacia ~1 GB de contenido por paquetes de zona.
 * Permite cargar únicamente los recursos de la escena activa y liberar de memoria
 * las zonas lejanas usando expulsión LRU para sostener 60 FPS en móvil.
 */

export type AssetPackCategory = 'core' | 'base' | 'region' | 'dungeon' | 'audio';

export type AssetPackId =
  | 'core_ui'
  | 'audio_medieval'
  | 'zar_du_base'
  | 'forest_zones'
  | 'cliffs_mines'
  | 'old_mansion'
  | 'raider_bases'
  | 'merchant_camp'
  | 'elemental_lava'
  | 'elemental_fire'
  | 'elemental_ice'
  | 'elemental_infernal'
  | 'imagination_realm'
  | 'infernal_lands'
  | 'cosmic_void';

export interface AssetPackManifestEntry {
  id: AssetPackId;
  name: string;
  category: AssetPackCategory;
  description: string;
  /** Tamaño objetivo del paquete cuando se despliega el catálogo completo HD (~1 GB total). */
  estimatedSizeMb: number;
  /** Huella activa ligera estimada en tiempo de ejecución actual (MB). */
  runtimeFootprintMb: number;
  /** Prioridad de permanencia en memoria (mayor = menos probable que se expulse). */
  priority: number;
  /** Si está fijado siempre en memoria (UI base, audio). */
  pinned?: boolean;
  /** Recursos locales incluidos en este paquete para carga anticipada. */
  assets: string[];
  /** Presupuesto de texturas / mallas PBR para streaming progresivo. */
  textureGroups: string[];
  audioStems: string[];
}

export const TARGET_CONTENT_CATALOG_MB = 1024;
export const DEFAULT_RUNTIME_BUDGET_MB = 256;

export const ASSET_PACK_MANIFEST: Record<AssetPackId, AssetPackManifestEntry> = {
  core_ui: {
    id: 'core_ui',
    name: 'Núcleo UI y Skins HD',
    category: 'core',
    description: 'Interfaz principal, retrato de 10 skins, iconos y tipografías.',
    estimatedSizeMb: 72,
    runtimeFootprintMb: 18,
    priority: 100,
    pinned: true,
    assets: ['/art/title_key_art.jpg', '/art/loading_portal_art.jpg'],
    textureGroups: ['ui_atlas', 'skin_portraits_10', 'item_icons'],
    audioStems: ['sfx_ui', 'sfx_equip'],
  },
  audio_medieval: {
    id: 'audio_medieval',
    name: 'Banda Sonora Medieval',
    category: 'audio',
    description: 'Música procedural + pistas de laúd, flauta, bodhrán y efectos de supervivencia.',
    estimatedSizeMb: 96,
    runtimeFootprintMb: 12,
    priority: 95,
    pinned: true,
    assets: [],
    textureGroups: [],
    audioStems: ['theme_village', 'theme_forest', 'theme_dungeon', 'theme_boss', 'sfx_craft', 'sfx_smelt', 'sfx_build'],
  },
  zar_du_base: {
    id: 'zar_du_base',
    name: 'Base Zar Du (3 Niveles)',
    category: 'base',
    description: 'Terreno de la base, muros Madera/Roble/Piedra, horno, cofre, mesa y hoguera.',
    estimatedSizeMb: 88,
    runtimeFootprintMb: 24,
    priority: 90,
    assets: ['/art/furnace_base_art.jpg', '/art/regional_map_bg.jpg'],
    textureGroups: ['base_tier1_wood', 'base_tier2_oak', 'base_tier3_stone', 'station_furnace', 'station_chest'],
    audioStems: ['amb_base_hearth', 'sfx_chop', 'sfx_build_upgrade'],
  },
  forest_zones: {
    id: 'forest_zones',
    name: 'Bosques de Zar Du',
    category: 'region',
    description: 'Bosque de Pinos, Bosque Denso y Bosque Ancestral con fauna y botín.',
    estimatedSizeMb: 68,
    runtimeFootprintMb: 18,
    priority: 50,
    assets: ['/art/regional_map_bg.jpg'],
    textureGroups: ['pine_bark_hd', 'moss_ground', 'fern_foliage', 'forest_animals'],
    audioStems: ['amb_forest_wind', 'sfx_wolf_growl'],
  },
  cliffs_mines: {
    id: 'cliffs_mines',
    name: 'Acantilados y Minas',
    category: 'region',
    description: 'Vetas de carbón, hierro en bruto, oro y galerías subterráneas.',
    estimatedSizeMb: 74,
    runtimeFootprintMb: 20,
    priority: 50,
    assets: ['/art/furnace_base_art.jpg'],
    textureGroups: ['cliff_basalt', 'coal_vein', 'raw_iron_ore', 'mine_supports'],
    audioStems: ['amb_cave_echo', 'sfx_pickaxe_metal'],
  },
  old_mansion: {
    id: 'old_mansion',
    name: 'Mansión Vieja',
    category: 'region',
    description: 'Mansión gótica abandonada, jardines con niebla, no-muertos y reliquias.',
    estimatedSizeMb: 82,
    runtimeFootprintMb: 22,
    priority: 45,
    assets: ['/art/old_mansion_art.jpg'],
    textureGroups: ['mansion_gothic_stone', 'ivy_walls', 'broken_windows', 'crypt_lanterns'],
    audioStems: ['amb_mansion_creak', 'theme_dungeon'],
  },
  raider_bases: {
    id: 'raider_bases',
    name: 'Bases de Bandidos',
    category: 'region',
    description: 'Empalizadas saqueables, cajas de suministros y guardias con botín raro.',
    estimatedSizeMb: 64,
    runtimeFootprintMb: 16,
    priority: 45,
    assets: ['/art/old_mansion_art.jpg'],
    textureGroups: ['palisade_wood', 'raider_banners', 'loot_crates', 'watchtower'],
    audioStems: ['amb_camp_fire', 'sfx_horn_raid'],
  },
  merchant_camp: {
    id: 'merchant_camp',
    name: 'Caravana del Mercader',
    category: 'region',
    description: 'Puesto móvil de trueque, toldos medievales y cofres de intercambio.',
    estimatedSizeMb: 44,
    runtimeFootprintMb: 10,
    priority: 40,
    assets: ['/art/regional_map_bg.jpg'],
    textureGroups: ['caravan_cloth', 'merchant_wagons', 'barrels_crates'],
    audioStems: ['amb_market_chatter'],
  },
  elemental_lava: {
    id: 'elemental_lava',
    name: 'Sala Elemental de Lava',
    category: 'dungeon',
    description: 'Magma incandescente, obsidiana esculpida y Señor de la Lava.',
    estimatedSizeMb: 72,
    runtimeFootprintMb: 22,
    priority: 35,
    assets: ['/art/loading_portal_art.jpg'],
    textureGroups: ['obsidian_rock', 'magma_flow', 'lava_boss_rig'],
    audioStems: ['amb_lava_rumble', 'theme_boss'],
  },
  elemental_fire: {
    id: 'elemental_fire',
    name: 'Sala Elemental de Fuego',
    category: 'dungeon',
    description: 'Brazos de ceniza, pilares ardientes y Fénix/Señor Ígneo.',
    estimatedSizeMb: 68,
    runtimeFootprintMb: 20,
    priority: 35,
    assets: ['/art/loading_portal_art.jpg'],
    textureGroups: ['charred_slate', 'ember_particles', 'fire_armor_trim'],
    audioStems: ['amb_fire_roar', 'theme_boss'],
  },
  elemental_ice: {
    id: 'elemental_ice',
    name: 'Sala Elemental de Hielo',
    category: 'dungeon',
    description: 'Glaciares translúcidos, escarcha cristalina y Yeti Ancestral.',
    estimatedSizeMb: 68,
    runtimeFootprintMb: 20,
    priority: 35,
    assets: ['/art/loading_portal_art.jpg'],
    textureGroups: ['glacial_ice', 'snow_drift', 'frost_crystals'],
    audioStems: ['amb_blizzard_wind', 'theme_dungeon'],
  },
  elemental_infernal: {
    id: 'elemental_infernal',
    name: 'Sala Elemental Infernal',
    category: 'dungeon',
    description: 'Almas violetas, ruinas oscuras y Señor del Inframundo.',
    estimatedSizeMb: 76,
    runtimeFootprintMb: 24,
    priority: 35,
    assets: ['/art/loading_portal_art.jpg'],
    textureGroups: ['nether_brick', 'soul_flames', 'lich_crown'],
    audioStems: ['amb_infernal_choir', 'theme_boss'],
  },
  imagination_realm: {
    id: 'imagination_realm',
    name: 'Reino de la Imaginación',
    category: 'dungeon',
    description: 'Bosque iridiscente, cristales de sueño, criaturas míticas y magos.',
    estimatedSizeMb: 60,
    runtimeFootprintMb: 18,
    priority: 30,
    assets: ['/art/loading_portal_art.jpg'],
    textureGroups: ['dream_quartz', 'prism_canopy', 'fae_dust'],
    audioStems: ['theme_village'],
  },
  infernal_lands: {
    id: 'infernal_lands',
    name: 'Tierra de Lava Infernal',
    category: 'region',
    description: 'Mapa extenso generado por chunks con castillos, pueblos y dragones.',
    estimatedSizeMb: 54,
    runtimeFootprintMb: 18,
    priority: 30,
    assets: ['/art/loading_portal_art.jpg'],
    textureGroups: ['infernal_chunks', 'ash_village', 'dragon_scales'],
    audioStems: ['amb_lava_rumble', 'theme_boss'],
  },
  cosmic_void: {
    id: 'cosmic_void',
    name: 'Vacío Cósmico',
    category: 'dungeon',
    description: 'Santuario estelar de nivel 100 con nebulosas y guardianes astrales.',
    estimatedSizeMb: 38,
    runtimeFootprintMb: 14,
    priority: 25,
    assets: ['/art/loading_portal_art.jpg'],
    textureGroups: ['starfield_sky', 'astral_marble', 'void_rift'],
    audioStems: ['amb_cosmic_hum', 'theme_boss'],
  },
};

export const ASSET_PACK_LIST: AssetPackManifestEntry[] = Object.values(ASSET_PACK_MANIFEST);

export function getTotalCatalogSizeMb(): number {
  return ASSET_PACK_LIST.reduce((sum, p) => sum + p.estimatedSizeMb, 0);
}

export function getPackIdForDungeon(dungeonId: string): AssetPackId {
  switch (dungeonId) {
    case 'overworld':
    case 'house_interior':
    case 'castle_interior':
    case 'survival_base':
      return 'zar_du_base';
    case 'regional_zone':
      return 'forest_zones';
    case 'subterranean':
      return 'cliffs_mines';
    case 'lava':
      return 'elemental_lava';
    case 'fire':
      return 'elemental_fire';
    case 'ice':
      return 'elemental_ice';
    case 'infernal':
      return 'elemental_infernal';
    case 'imagination':
      return 'imagination_realm';
    case 'infernal_lands':
      return 'infernal_lands';
    case 'cosmic_void':
      return 'cosmic_void';
    default:
      return 'zar_du_base';
  }
}

export interface LoadedPackRecord {
  id: AssetPackId;
  loadedAt: number;
  lastUsedAt: number;
  bytesCached: number;
  runtimeMb: number;
}

export interface AssetMemoryStats {
  loadedCount: number;
  totalPackCount: number;
  activeRuntimeMb: number;
  budgetMb: number;
  catalogTargetMb: number;
  evictedCount: number;
  loadedPacks: Array<{
    id: AssetPackId;
    name: string;
    category: AssetPackCategory;
    runtimeMb: number;
    estimatedSizeMb: number;
    pinned: boolean;
  }>;
}

type EvictListener = (packId: AssetPackId) => void;

export class AssetPackManager {
  private loaded = new Map<AssetPackId, LoadedPackRecord>();
  private budgetMb: number;
  private evictedCount = 0;
  private onEvictListeners: EvictListener[] = [];

  constructor(budgetMb = DEFAULT_RUNTIME_BUDGET_MB) {
    this.budgetMb = budgetMb;
    // Cargar paquetes fijos del núcleo al arrancar.
    const now = Date.now();
    for (const pack of ASSET_PACK_LIST) {
      if (pack.pinned) {
        this.loaded.set(pack.id, {
          id: pack.id,
          loadedAt: now,
          lastUsedAt: now,
          bytesCached: 0,
          runtimeMb: pack.runtimeFootprintMb,
        });
      }
    }
  }

  public onEvict(listener: EvictListener): () => void {
    this.onEvictListeners.push(listener);
    return () => {
      this.onEvictListeners = this.onEvictListeners.filter((l) => l !== listener);
    };
  }

  public setBudgetMb(mb: number) {
    this.budgetMb = Math.max(64, Math.min(1024, Math.round(mb)));
    this.enforceBudget([]);
  }

  public isLoaded(id: AssetPackId): boolean {
    return this.loaded.has(id);
  }

  public touchPack(id: AssetPackId, now = Date.now()): void {
    const rec = this.loaded.get(id);
    if (rec) {
      rec.lastUsedAt = now;
    }
  }

  public loadPack(id: AssetPackId, now = Date.now()): LoadedPackRecord {
    const manifest = ASSET_PACK_MANIFEST[id];
    const existing = this.loaded.get(id);
    if (existing) {
      existing.lastUsedAt = now;
      return existing;
    }
    const record: LoadedPackRecord = {
      id,
      loadedAt: now,
      lastUsedAt: now,
      bytesCached: manifest.runtimeFootprintMb * 1024 * 1024,
      runtimeMb: manifest.runtimeFootprintMb,
    };
    this.loaded.set(id, record);
    this.enforceBudget([id]);
    // Precargar imágenes del paquete de forma no bloqueante en navegador
    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
      for (const src of manifest.assets) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      }
    }
    return record;
  }

  public evictUnused(keepIds: AssetPackId[] = []): AssetPackId[] {
    const keep = new Set<AssetPackId>(keepIds);
    const evicted: AssetPackId[] = [];
    for (const [id] of Array.from(this.loaded.entries())) {
      const manifest = ASSET_PACK_MANIFEST[id];
      if (manifest.pinned || keep.has(id)) continue;
      this.loaded.delete(id);
      this.evictedCount += 1;
      evicted.push(id);
      this.onEvictListeners.forEach((fn) => fn(id));
    }
    return evicted;
  }

  public enforceBudget(keepIds: AssetPackId[] = []): AssetPackId[] {
    const keep = new Set<AssetPackId>(keepIds);
    const evicted: AssetPackId[] = [];
    let activeMb = this.getActiveRuntimeMb();

    if (activeMb <= this.budgetMb) return evicted;

    const candidates = Array.from(this.loaded.values())
      .filter((r) => !ASSET_PACK_MANIFEST[r.id].pinned && !keep.has(r.id))
      .sort((a, b) => {
        const pDiff = ASSET_PACK_MANIFEST[a.id].priority - ASSET_PACK_MANIFEST[b.id].priority;
        if (pDiff !== 0) return pDiff;
        return a.lastUsedAt - b.lastUsedAt;
      });

    for (const cand of candidates) {
      if (activeMb <= this.budgetMb) break;
      this.loaded.delete(cand.id);
      activeMb -= cand.runtimeMb;
      this.evictedCount += 1;
      evicted.push(cand.id);
      this.onEvictListeners.forEach((fn) => fn(cand.id));
    }
    return evicted;
  }

  public clearCache(activePackId?: AssetPackId): AssetPackId[] {
    const keep: AssetPackId[] = activePackId ? [activePackId] : [];
    return this.evictUnused(keep);
  }

  public getActiveRuntimeMb(): number {
    let sum = 0;
    for (const r of this.loaded.values()) sum += r.runtimeMb;
    return sum;
  }

  public getMemoryStats(): AssetMemoryStats {
    const loadedPacks = Array.from(this.loaded.values())
      .map((r) => {
        const m = ASSET_PACK_MANIFEST[r.id];
        return {
          id: r.id,
          name: m.name,
          category: m.category,
          runtimeMb: r.runtimeMb,
          estimatedSizeMb: m.estimatedSizeMb,
          pinned: Boolean(m.pinned),
        };
      })
      .sort((a, b) => (a.pinned === b.pinned ? b.runtimeMb - a.runtimeMb : a.pinned ? -1 : 1));

    return {
      loadedCount: loadedPacks.length,
      totalPackCount: ASSET_PACK_LIST.length,
      activeRuntimeMb: this.getActiveRuntimeMb(),
      budgetMb: this.budgetMb,
      catalogTargetMb: getTotalCatalogSizeMb(),
      evictedCount: this.evictedCount,
      loadedPacks,
    };
  }
}

export const assetPackManager = new AssetPackManager(DEFAULT_RUNTIME_BUDGET_MB);

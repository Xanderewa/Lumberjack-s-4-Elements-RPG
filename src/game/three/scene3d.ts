import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BaseStructure, BaseStructureKind, DungeonId, FloatingText, GameMode, PickupItem, Projectile, WorldEventState } from '../types';
import { WorldManager, WORLD_SIZE, TILE_SIZE, DungeonRoom } from '../world';
import { Enemy, Player } from '../entities';
import { ParticlePool } from '../particles';
import { createTextureLibrary, TextureLibrary } from './textures';
import { createMaterialLibrary, MaterialLibrary } from './materials';
import {
  buildChestModel,
  buildEnemyModel,
  buildForgeLandmark,
  buildHeroRig,
  buildInfernalStructureModel,
  buildMineEntrance,
  buildNpcModel,
  buildOreVeinModel,
  buildPetModel,
  buildPickupModel,
  buildPortalArch,
  buildShyPropModel,
  buildStaircaseModel,
  buildTreeModel,
  buildWaterPond,
  HeroRig,
  PX_TO_3D,
  toWorld3D,
} from './models';
import { ARMORS_DATABASE } from '../rules';
import { getEquippedArmorPieces } from '../equipmentData';
import { GRAPHICS_QUALITY_PRESETS, GraphicsQuality } from '../settings';
import { INFERNAL_CHUNK_SIZE, InfernalChunkData } from '../infernalChunks';
import { SHY_BIOME_META, SHY_CHUNK_SIZE, ShyChunkData } from '../shyWuZar';
import { checkPortalAccess } from '../prologue';
import { buildBaseStructureMesh, BaseStructureMeshHandle, disposeBaseStructureCache } from './baseModels';
import { assetPackManager, getPackIdForDungeon } from '../assetPacks';
import { BASE_PLOT_SIZE, BASE_WORLD_WIDTH } from '../survivalBase';
import { RegionalBreakableWall, RegionalWorldBlueprint } from '../regionalWorld';
import { BossTelegraph } from '../combatSystem';
import { WeatherState } from '../weatherSystem';

export const isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

// Pre-allocated scratch math helpers (Zero-GC per frame)
const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _skyDay = new THREE.Color('#8ecae6');
const _skySunset = new THREE.Color('#e08a56');
const _skyNight = new THREE.Color('#131b33');
const _skyCurr = new THREE.Color();
const _sunDay = new THREE.Color('#fff3d1');
const _sunSunset = new THREE.Color('#ff9e58');
const _sunNight = new THREE.Color('#7ca2e8');

export type CameraPreset = 'iso' | 'close';

interface TreeVisual {
  group: THREE.Group;
  canopy: THREE.Group;
  stump: THREE.Group;
}

interface ChestVisual {
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowCore: THREE.Mesh;
}

interface PortalVisual {
  id?: string;
  group: THREE.Group;
  swirl: THREE.Mesh;
  ring: THREE.Mesh;
  beaconLight: THREE.PointLight;
  lockSeal?: THREE.Mesh;
}

export class Scene3D {
  public readonly isSoftware: boolean = isSoftwareGl;
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private textLayer: HTMLDivElement;
  private textPool: HTMLDivElement[] = [];

  private textures: TextureLibrary;
  private mats: MaterialLibrary;
  private envMap: THREE.Texture;

  // Lighting
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private playerTorch: THREE.PointLight;

  // Scene groups
  private envGroup = new THREE.Group();
  private baseStructuresGroup = new THREE.Group();
  private baseStructureHandles = new Map<string, BaseStructureMeshHandle>();
  private lastBaseSignature = '';
  private buildGhostMesh: THREE.Group | null = null;
  private buildGhostKind: BaseStructureKind | null = null;
  private buildGridHelper: THREE.GridHelper | null = null;
  private buildCellPad: THREE.Mesh | null = null;
  private buildCellBorder: THREE.LineSegments | null = null;
  private readonly pickRaycaster = new THREE.Raycaster();
  private readonly pickNdc = new THREE.Vector2();
  private readonly pickGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly pickHitPoint = new THREE.Vector3();
  private raiderWallsGroup = new THREE.Group();
  private raiderWallHandles = new Map<string, BaseStructureMeshHandle>();
  private lastRaiderSignature = '';
  private loadedTexCache = new Map<string, THREE.Texture>();
  private sharedMatSet = new Set<THREE.Material>();
  private contextLost = false;
  private contextLostOverlay: HTMLDivElement | null = null;
  private onContextLostBound = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.showContextLostOverlay(true);
  };
  private onContextRestoredBound = () => {
    this.contextLost = false;
    this.showContextLostOverlay(false);
    this.builtDungeonKey = '';
    this.lastBaseSignature = '';
    this.lastRaiderSignature = '';
    try {
      this.renderer.renderLists.dispose();
    } catch {
      // Ignore WebGL restore reset quirks
    }
  };
  private activeSkillVfx: Array<{
    mesh: THREE.Mesh;
    age: number;
    maxAge: number;
    startScale: number;
    endScale: number;
    spinSpeed: number;
  }> = [];
  private skillVfxGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();

  // Animated environment handles
  private forgeAnim: { flameOuter: THREE.Mesh; flameCore: THREE.Mesh; fireLight: THREE.PointLight } | null = null;
  private waterSurface: THREE.Mesh | null = null;
  private lilyPads: THREE.Group | null = null;
  private portalVisuals: PortalVisual[] = [];
  private exitPortalMesh: THREE.Group | null = null;
  private stairRing: THREE.Mesh | null = null;
  private npcVisuals: Array<{ body: THREE.Group; halo: THREE.Mesh; isSpirit: boolean; phase: number }> = [];

  // Entity visual maps
  private builtDungeonKey = '';
  private treeVisuals = new Map<number, TreeVisual>();
  private oreVisuals = new Map<number, THREE.Group>();
  private chestVisuals = new Map<number, ChestVisual>();
  private enemyVisuals = new Map<number, THREE.Group>();
  private pickupVisuals = new Map<number, THREE.Group>();
  private projVisuals = new Map<number, THREE.Group>();
  private infernalChunkGroups = new Map<string, THREE.Group>();
  private shyChunkGroups = new Map<string, THREE.Group>();
  private infernalExitPortal: PortalVisual | null = null;
  private graphicsQuality: GraphicsQuality = 'high';
  private projGeo: THREE.SphereGeometry;
  private projCoreGeo: THREE.SphereGeometry;

  private heroRig: HeroRig;
  private petVisual: THREE.Group | null = null;
  private activePetType: 'wolf' | 'fairy' | null = null;
  private baseTorchLights: THREE.PointLight[] = [];
  private telegraphPool: Array<{
    group: THREE.Group;
    outer: THREE.Mesh;
    fill: THREE.Mesh;
    outerMat: THREE.MeshBasicMaterial;
    fillMat: THREE.MeshBasicMaterial;
  }> = [];
  private weatherPoints: THREE.Points | null = null;
  private weatherPositions: Float32Array | null = null;
  private weatherCount = 220;

  // Zero-GC Instanced 3D particles & atmospheric drifting motes
  private particleInst: THREE.InstancedMesh;
  private maxParticles = 650;
  private ambientInst: THREE.InstancedMesh;
  private maxAmbient = 48;
  private eventGroup: THREE.Group | null = null;
  private activeEventKey = '';
  private tutorialArrow: THREE.Group;

  // Camera state
  public cameraPreset: CameraPreset = 'iso';
  private camPos = new THREE.Vector3(0, 14, 16);
  private camLook = new THREE.Vector3(0, 1, 0);
  private titleOrbitAngle = 0.65;
  private timeAccum = 0;

  // Floating text pool size
  private readonly maxTextLabels = 24;

  constructor(container: HTMLElement) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftware,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setPixelRatio(this.isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftware;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'game-canvas';
    container.appendChild(this.renderer.domElement);

    // Lightweight DOM layer for projected 3D combat numbers (no React re-renders!)
    this.textLayer = document.createElement('div');
    this.textLayer.style.position = 'absolute';
    this.textLayer.style.inset = '0';
    this.textLayer.style.pointerEvents = 'none';
    this.textLayer.style.overflow = 'hidden';
    this.textLayer.style.zIndex = '10';
    container.appendChild(this.textLayer);

    for (let i = 0; i < this.maxTextLabels; i++) {
      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, monospace';
      el.style.fontWeight = '900';
      el.style.textShadow = '0 2px 4px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)';
      el.style.whiteSpace = 'nowrap';
      el.style.display = 'none';
      el.style.willChange = 'transform';
      this.textLayer.appendChild(el);
      this.textPool.push(el);
    }

    this.scene = new THREE.Scene();
    this.scene.background = _skyDay.clone();
    this.scene.fog = new THREE.FogExp2('#8ecae6', 0.014);

    // Studio RoomEnvironment reflection map for metallic swords, gold, and crystals
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.2, 160);
    this.renderer.setSize(w, h);

    // Warm/Cool 3-point lighting rig (rich contrast for sculpted 3D silhouettes)
    this.hemiLight = new THREE.HemisphereLight(0xc2e6ff, 0x354728, 0.62);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1cc, 1.92);
    this.sunLight.position.set(18, 28, 16);
    this.sunLight.castShadow = !this.isSoftware;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 78;
    const sd = 24;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.035;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x7cb0ff, 0.78);
    this.rimLight.position.set(-16, 12, -18);
    this.scene.add(this.rimLight);

    // Player torch / underground halo light
    this.playerTorch = new THREE.PointLight(0xffcb7d, 0, 22, 1.4);
    this.scene.add(this.playerTorch);

    this.textures = createTextureLibrary(this.renderer);
    this.mats = createMaterialLibrary(this.textures, this.isSoftware);
    for (const v of Object.values(this.mats)) {
      if (v instanceof THREE.Material) this.sharedMatSet.add(v);
    }

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound, false);

    this.scene.add(this.envGroup, this.propsGroup, this.dynamicGroup, this.skillVfxGroup);

    // Bounded pool of 4 flickering warm torch/campfire PointLights for survival_base
    for (let i = 0; i < 4; i++) {
      const l = new THREE.PointLight(0xffa94d, 0, 14, 1.5);
      l.visible = false;
      this.scene.add(l);
      this.baseTorchLights.push(l);
    }

    // Reusable 3D Boss Telegraph ground ring pool (zero per-frame allocations)
    const ringOuterGeo = new THREE.RingGeometry(0.91, 1.0, 40);
    ringOuterGeo.rotateX(-Math.PI / 2);
    const fillDiskGeo = new THREE.CircleGeometry(1.0, 36);
    fillDiskGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      group.visible = false;
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const outer = new THREE.Mesh(ringOuterGeo, outerMat);
      const fill = new THREE.Mesh(fillDiskGeo, fillMat);
      fill.position.y = -0.01;
      group.add(fill, outer);
      this.skillVfxGroup.add(group);
      this.telegraphPool.push({ group, outer, fill, outerMat, fillMat });
    }

    // Reusable 3D Dynamic Weather Particle Field (rain / snow / volcanic ember ash)
    const wPos = new Float32Array(this.weatherCount * 3);
    for (let i = 0; i < this.weatherCount; i++) {
      wPos[i * 3] = (Math.random() - 0.5) * 32;
      wPos[i * 3 + 1] = Math.random() * 14;
      wPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
    const wMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.22,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(wGeo, wMat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.weatherPositions = wPos;
    this.scene.add(this.weatherPoints);

    // Initial Hero rig
    this.heroRig = buildHeroRig(
      {
        skinColor: '#fbcfe8',
        hairColor: '#78350f',
        hairStyle: 'lumber',
        shirtColor: '#dc2626',
        pantsColor: '#1e3a8a',
        skinId: 'classic',
      },
      'lumberjack',
      this.mats
    );
    this.dynamicGroup.add(this.heroRig.root);

    this.projGeo = new THREE.SphereGeometry(1, 10, 10);
    this.projCoreGeo = new THREE.SphereGeometry(0.58, 8, 8);

    // Zero-GC Instanced 3D particles (cubes look crisp & stylized!)
    const pGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleInst = new THREE.InstancedMesh(pGeo, pMat, this.maxParticles);
    this.particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInst.frustumCulled = false;
    this.particleInst.count = 0;
    this.scene.add(this.particleInst);

    // Subtle atmospheric fireflies / petals / astral motes floating in air
    const aGeo = new THREE.OctahedronGeometry(0.08, 0);
    const aMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 });
    this.ambientInst = new THREE.InstancedMesh(aGeo, aMat, this.maxAmbient);
    this.ambientInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ambientInst.frustumCulled = false;
    this.scene.add(this.ambientInst);

    // 3D floating tutorial directional arrow (glowing gold chevron)
    this.tutorialArrow = new THREE.Group();
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.3,
    });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.65), arrowMat);
    shaft.position.set(0, 0, -0.35);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 4), arrowMat);
    head.rotation.x = Math.PI / 2;
    head.rotation.y = Math.PI / 4;
    head.position.set(0, 0, 0.24);
    this.tutorialArrow.add(shaft, head);
    this.tutorialArrow.visible = false;
    this.scene.add(this.tutorialArrow);

    this.resize();
    if (!this.isSoftware) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public get domElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public toggleCameraPreset(): CameraPreset {
    this.cameraPreset = this.cameraPreset === 'iso' ? 'close' : 'iso';
    return this.cameraPreset;
  }

  public applyGraphicsQuality(quality: GraphicsQuality) {
    this.graphicsQuality = quality;
    const preset = GRAPHICS_QUALITY_PRESETS[quality];
    const targetPr = this.isSoftware ? Math.min(1, preset.pixelRatioCap) : Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap);
    this.renderer.setPixelRatio(targetPr);
    this.renderer.toneMappingExposure = preset.exposure;
    this.renderer.shadowMap.enabled = !this.isSoftware && preset.shadows;
    this.sunLight.castShadow = !this.isSoftware && preset.shadows;
    this.resize();
  }

  public resize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private showContextLostOverlay(show: boolean) {
    if (show) {
      if (!this.contextLostOverlay) {
        const el = document.createElement('div');
        el.style.position = 'absolute';
        el.style.inset = '0';
        el.style.zIndex = '40';
        el.style.display = 'flex';
        el.style.flexDirection = 'column';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.background = 'rgba(18, 13, 10, 0.92)';
        el.style.color = '#fde68a';
        el.style.fontFamily = 'sans-serif';
        el.style.fontWeight = '700';
        el.style.textAlign = 'center';
        el.style.padding = '24px';
        el.innerHTML = '<div style="font-size:28px;margin-bottom:8px">⚔️</div><div>Restaurando escena 3D...</div><div style="font-size:12px;color:#a8a29e;margin-top:6px">El navegador reinició el contexto gráfico.</div>';
        this.container.appendChild(el);
        this.contextLostOverlay = el;
      }
      this.contextLostOverlay.style.display = 'flex';
    } else if (this.contextLostOverlay) {
      this.contextLostOverlay.style.display = 'none';
    }
  }

  public forceResetView() {
    this.builtDungeonKey = '';
    this.lastBaseSignature = '';
    this.lastRaiderSignature = '';
    this.renderer.toneMappingExposure = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality]?.exposure ?? 1.0;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.013;
    }
    if (!Number.isFinite(this.camPos.x) || !Number.isFinite(this.camPos.y) || !Number.isFinite(this.camPos.z)) {
      this.camPos.set(0, 14, 16);
    }
    if (!Number.isFinite(this.camLook.x) || !Number.isFinite(this.camLook.y) || !Number.isFinite(this.camLook.z)) {
      this.camLook.set(0, 1, 0);
    }
    try {
      this.renderer.renderLists.dispose();
    } catch {
      // Ignore on disposed or software context
    }
  }

  private clearGroup(grp: THREE.Group, disposeUnshared = false) {
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      if (disposeUnshared) {
        child.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            const m = node as THREE.Mesh;
            if (m.geometry && m.geometry !== this.projGeo && m.geometry !== this.projCoreGeo) {
              m.geometry.dispose();
            }
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if (mat && !this.sharedMatSet.has(mat) && mat.userData?.disposableEnv === true) {
                mat.dispose();
              }
            }
          }
        });
      }
    }
  }

  private getWorldHalfPx(world: WorldManager): number {
    if (world.currentDungeonId === 'overworld') return WORLD_SIZE / 2;
    if (world.currentDungeonId === 'survival_base') return BASE_WORLD_WIDTH / 2;
    if (world.currentDungeonId === 'regional_zone') {
      return (world.currentRegionalBlueprint ? world.currentRegionalBlueprint.widthTiles * world.currentRegionalBlueprint.tileSize : WORLD_SIZE) / 2;
    }
    if (world.currentDungeonId === 'infernal_lands') return INFERNAL_CHUNK_SIZE / 2;
    return (world.currentDungeonRoom?.width ?? 18 * TILE_SIZE) / 2;
  }

  private getPackedFloorMaterial(textureUrl: string, fallbackHex: number, repeat = 12): THREE.MeshStandardMaterial {
    const pickSet = () => {
      if (textureUrl.includes('cliff') || textureUrl.includes('slate')) return this.textures.caveFloor;
      if (textureUrl.includes('mansion')) return this.textures.mansionFloor;
      if (textureUrl.includes('cobble') || textureUrl.includes('stone')) {
        return this.textures.cobblestone;
      }
      if (textureUrl.includes('twilight') || textureUrl.includes('astral')) return this.textures.imaginationFloor;
      if (textureUrl.includes('raid') || textureUrl.includes('earth')) return this.textures.dirt;
      if (textureUrl.includes('wood')) return this.textures.woodPlank;
      return this.textures.grass;
    };

    const pbr = pickSet();
    const mapKey = `packed_map_${textureUrl}_${repeat}`;
    const bumpKey = `packed_bump_${textureUrl}_${repeat}`;
    const roughKey = `packed_rough_${textureUrl}_${repeat}`;

    let mapTex = this.loadedTexCache.get(mapKey);
    if (!mapTex) {
      mapTex = pbr.map.clone();
      mapTex.wrapS = THREE.RepeatWrapping;
      mapTex.wrapT = THREE.RepeatWrapping;
      mapTex.repeat.set(repeat, repeat);
      mapTex.needsUpdate = true;
      this.loadedTexCache.set(mapKey, mapTex);
    }

    let bumpTex = this.loadedTexCache.get(bumpKey);
    if (!bumpTex) {
      bumpTex = pbr.bumpMap.clone();
      bumpTex.wrapS = THREE.RepeatWrapping;
      bumpTex.wrapT = THREE.RepeatWrapping;
      bumpTex.repeat.set(repeat, repeat);
      bumpTex.needsUpdate = true;
      this.loadedTexCache.set(bumpKey, bumpTex);
    }

    let roughTex: THREE.Texture | undefined;
    if (pbr.roughnessMap) {
      roughTex = this.loadedTexCache.get(roughKey);
      if (!roughTex) {
        roughTex = pbr.roughnessMap.clone();
        roughTex.wrapS = THREE.RepeatWrapping;
        roughTex.wrapT = THREE.RepeatWrapping;
        roughTex.repeat.set(repeat, repeat);
        roughTex.needsUpdate = true;
        this.loadedTexCache.set(roughKey, roughTex);
      }
    }

    const tint = textureUrl.includes('raid')
      ? 0xb09373
      : textureUrl.includes('cliff')
        ? 0x9aa9bc
        : textureUrl.includes('mansion')
          ? 0xffffff
          : textureUrl.includes('twilight')
            ? 0xd8b4fe
            : textureUrl.includes('meadow')
              ? 0xffffff
              : fallbackHex;

    return new THREE.MeshStandardMaterial({
      color: tint,
      map: mapTex,
      bumpMap: bumpTex,
      bumpScale: 0.11,
      ...(roughTex ? { roughnessMap: roughTex } : {}),
      roughness: 0.88,
      metalness: 0.05,
    });
  }

  private lastHalfPx = WORLD_SIZE / 2;

  public triggerSkillVfx(
    kind: 'whirlwind' | 'frost' | 'dash' | 'ultimate' | 'magic',
    x: number,
    y: number,
    color: string,
    radiusPx = 95
  ) {
    const [wx, wz] = toWorld3D(x, y, this.lastHalfPx || WORLD_SIZE / 2);
    const worldRadius = Math.max(1.2, radiusPx * PX_TO_3D);

    const makeWave = (
      geo: THREE.BufferGeometry,
      matColor: string,
      maxAge: number,
      startScale: number,
      endScale: number,
      yPos: number,
      rotX = -Math.PI / 2,
      spinSpeed = 4
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: matColor,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(wx, yPos, wz);
      mesh.rotation.x = rotX;
      mesh.scale.setScalar(startScale);
      this.skillVfxGroup.add(mesh);
      this.activeSkillVfx.push({ mesh, age: 0, maxAge, startScale, endScale, spinSpeed });
    };

    if (kind === 'whirlwind') {
      makeWave(new THREE.RingGeometry(0.42, 0.98, 28), color, 0.42, 0.6, worldRadius * 1.15, 0.25, -Math.PI / 2, 11);
      makeWave(new THREE.TorusGeometry(0.7, 0.07, 6, 24), '#fde047', 0.36, 0.7, worldRadius * 1.05, 0.85, Math.PI / 2, -14);
    } else if (kind === 'frost') {
      makeWave(new THREE.RingGeometry(0.3, 0.95, 24), '#67e8f9', 0.48, 0.5, worldRadius * 1.2, 0.22, -Math.PI / 2, 6);
      makeWave(new THREE.TorusGeometry(0.65, 0.09, 6, 18), '#e0f2fe', 0.52, 0.6, worldRadius * 0.95, 0.9, Math.PI / 2, -5);
    } else if (kind === 'dash') {
      makeWave(new THREE.RingGeometry(0.4, 0.88, 20), color, 0.3, 0.85, worldRadius * 0.85, 0.3, -Math.PI / 2, 8);
    } else if (kind === 'ultimate') {
      makeWave(new THREE.RingGeometry(0.25, 1.0, 32), color, 0.62, 0.5, worldRadius * 1.35, 0.24, -Math.PI / 2, 9);
      makeWave(new THREE.TorusGeometry(0.75, 0.12, 8, 28), '#ffffff', 0.55, 0.55, worldRadius * 1.15, 0.75, Math.PI / 2, -9);
    } else {
      makeWave(new THREE.RingGeometry(0.35, 0.9, 20), color, 0.32, 0.4, worldRadius * 0.75, 0.35, -Math.PI / 2, 6);
    }
  }

  private rebuildEnvironment(world: WorldManager) {
    this.clearGroup(this.envGroup, true);
    this.clearGroup(this.propsGroup, false);
    this.treeVisuals.clear();
    this.oreVisuals.clear();
    this.chestVisuals.clear();
    this.infernalChunkGroups.clear();
    this.shyChunkGroups.clear();
    this.infernalExitPortal = null;
    this.portalVisuals = [];
    this.npcVisuals = [];
    this.stairRing = null;
    this.forgeAnim = null;
    this.waterSurface = null;
    this.lilyPads = null;
    this.exitPortalMesh = null;
    this.eventGroup = null;
    this.activeEventKey = '';

    const halfPx = this.getWorldHalfPx(world);

    try {
      if (world.currentDungeonId === 'overworld') {
        this.buildOverworldEnv(world, halfPx);
      } else if (world.currentDungeonId === 'survival_base') {
        this.buildSurvivalBaseEnv(world, halfPx);
      } else if (world.currentDungeonId === 'regional_zone' && world.currentRegionalBlueprint) {
        this.buildRegionalZoneEnv(world, world.currentRegionalBlueprint, halfPx);
      } else if (world.currentDungeonId === 'infernal_lands') {
        this.buildInfernalLandsBase(world, halfPx);
      } else if (world.currentDungeonRoom) {
        this.buildDungeonEnv(world, world.currentDungeonRoom, halfPx);
      }
    } catch (err) {
      console.error('[Scene3D] rebuildEnvironment error, applying safe floor fallback', err);
      const fallbackGeo = new THREE.PlaneGeometry(60, 60);
      const fallbackMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
      fallbackMat.userData.disposableEnv = true;
      const fallbackFloor = new THREE.Mesh(fallbackGeo, fallbackMat);
      fallbackFloor.rotation.x = -Math.PI / 2;
      this.envGroup.add(fallbackFloor);
    }

    // Gestión escalable de memoria por paquete de zona (~1 GB catálogo modular)
    const targetPackId = getPackIdForDungeon(world.currentDungeonId);
    assetPackManager.loadPack(targetPackId);
    assetPackManager.enforceBudget([targetPackId]);

    if (world.currentDungeonId !== 'survival_base') {
      this.clearGroup(this.baseStructuresGroup);
      this.baseStructureHandles.clear();
      this.lastBaseSignature = '';
      if (this.buildGhostMesh) this.buildGhostMesh.visible = false;
      if (this.buildGridHelper) this.buildGridHelper.visible = false;
      if (this.buildCellPad) this.buildCellPad.visible = false;
      if (this.buildCellBorder) this.buildCellBorder.visible = false;
    }

    if (world.currentDungeonId !== 'regional_zone') {
      this.clearGroup(this.raiderWallsGroup);
      this.raiderWallHandles.clear();
      this.lastRaiderSignature = '';
    }

    try {
      this.renderer.renderLists.dispose();
    } catch {
      // Ignore renderLists reset error on software context
    }

    this.builtDungeonKey = `${world.currentDungeonId}_${world.currentFloor}_${world.currentDungeonRoom?.id ?? world.currentRegionalBlueprint?.zoneId ?? 'ow'}`;
  }

  public syncBaseStructures(
    structures: BaseStructure[],
    halfPx: number,
    buildGhost: { kind: BaseStructureKind; x: number; y: number; valid: boolean; rotation?: number } | null,
    openDoorIds?: Set<string>,
    dt = 0.016
  ) {
    if (!this.baseStructuresGroup.parent) {
      this.scene.add(this.baseStructuresGroup);
    }
    const sig = structures
      .map((s) => `${s.id}:${s.kind}:${s.tier}:${s.gx}:${s.gy}:${s.rotation}:${s.dyeColor || ''}`)
      .join('|');
    if (sig !== this.lastBaseSignature) {
      this.lastBaseSignature = sig;
      this.clearGroup(this.baseStructuresGroup);
      this.baseStructureHandles.clear();
      for (const s of structures) {
        const handle = buildBaseStructureMesh(s);
        const [wx, wz] = toWorld3D(s.x, s.y, halfPx);
        handle.group.position.set(wx, 0, wz);
        handle.group.scale.setScalar(PX_TO_3D);
        this.baseStructuresGroup.add(handle.group);
        this.baseStructureHandles.set(s.id, handle);
      }
    }

    // Animar fuego de hogueras, brillo del horno y giro automático de puertas
    const doorLerp = Math.min(1, Math.max(0.05, dt * 8));
    for (const [id, handle] of this.baseStructureHandles.entries()) {
      if (handle.flameMesh) {
        const flick = 0.92 + Math.sin(this.timeAccum * 11 + handle.group.position.x) * 0.14;
        handle.flameMesh.scale.set(flick, 0.95 + Math.cos(this.timeAccum * 14) * 0.18, flick);
      }
      if (handle.emberLight) {
        handle.emberLight.intensity = 1.2 + Math.sin(this.timeAccum * 10 + handle.group.position.z) * 0.3;
      }
      if (handle.doorPivot) {
        const targetRot = openDoorIds?.has(id) ? Math.PI * 0.54 : 0;
        handle.doorPivot.rotation.y += (targetRot - handle.doorPivot.rotation.y) * doorLerp;
      }
    }

    // Previsualización holográfica y rejilla táctica 30x30 en modo construcción
    if (!buildGhost) {
      if (this.buildGhostMesh) this.buildGhostMesh.visible = false;
      if (this.buildGridHelper) this.buildGridHelper.visible = false;
      if (this.buildCellPad) this.buildCellPad.visible = false;
      if (this.buildCellBorder) this.buildCellBorder.visible = false;
      return;
    }

    const tile3D = 48 * PX_TO_3D;
    if (!this.buildGridHelper) {
      const gridSize3D = 30 * tile3D;
      this.buildGridHelper = new THREE.GridHelper(gridSize3D, 30, 0x86efac, 0xe7c873);
      this.buildGridHelper.position.set(0, 0.09, 0);
      this.buildGridHelper.renderOrder = 5;
      const gridMats = Array.isArray(this.buildGridHelper.material)
        ? this.buildGridHelper.material
        : [this.buildGridHelper.material];
      for (const gm of gridMats) {
        gm.transparent = true;
        gm.opacity = 0.45;
        gm.depthWrite = false;
      }
      this.scene.add(this.buildGridHelper);
    }
    this.buildGridHelper.visible = true;

    if (!this.buildCellPad) {
      const padGeo = new THREE.PlaneGeometry(tile3D * 0.96, tile3D * 0.96);
      padGeo.rotateX(-Math.PI / 2);
      const padMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      });
      this.buildCellPad = new THREE.Mesh(padGeo, padMat);
      this.buildCellPad.position.y = 0.11;
      this.buildCellPad.renderOrder = 6;
      this.scene.add(this.buildCellPad);

      const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(tile3D * 0.98, 0.14, tile3D * 0.98));
      const borderMat = new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 1 });
      this.buildCellBorder = new THREE.LineSegments(borderGeo, borderMat);
      this.buildCellBorder.position.y = 0.16;
      this.buildCellBorder.renderOrder = 7;
      this.scene.add(this.buildCellBorder);
    }

    if (!this.buildGhostMesh || this.buildGhostKind !== buildGhost.kind) {
      if (this.buildGhostMesh && this.buildGhostMesh.parent) {
        this.buildGhostMesh.parent.remove(this.buildGhostMesh);
      }
      const preview = buildBaseStructureMesh({
        id: 'ghost',
        kind: buildGhost.kind,
        tier: 1,
        gx: 0,
        gy: 0,
        x: 0,
        y: 0,
        rotation: 0,
        hp: 100,
        maxHp: 100,
      });
      preview.group.scale.setScalar(PX_TO_3D);
      preview.group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = new THREE.MeshBasicMaterial({
            color: buildGhost.valid ? 0x22c55e : 0xef4444,
            transparent: true,
            opacity: 0.58,
            depthWrite: false,
          });
          (child as THREE.Mesh).material = mat;
          child.renderOrder = 8;
        }
      });
      this.buildGhostMesh = preview.group;
      this.buildGhostKind = buildGhost.kind;
      this.scene.add(preview.group);
    }
    const [gx3, gz3] = toWorld3D(buildGhost.x, buildGhost.y, halfPx);
    const gColor = buildGhost.valid ? 0x22c55e : 0xef4444;
    const bColor = buildGhost.valid ? 0x4ade80 : 0xf87171;
    this.buildGhostMesh.position.set(gx3, 0.12, gz3);
    this.buildGhostMesh.rotation.y = buildGhost.rotation || 0;
    this.buildGhostMesh.visible = true;
    this.buildGhostMesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (m && m.color) m.color.setHex(gColor);
      }
    });
    this.buildCellPad.position.set(gx3, 0.11, gz3);
    (this.buildCellPad.material as THREE.MeshBasicMaterial).color.setHex(gColor);
    this.buildCellPad.visible = true;
    if (this.buildCellBorder) {
      this.buildCellBorder.position.set(gx3, 0.16, gz3);
      (this.buildCellBorder.material as THREE.LineBasicMaterial).color.setHex(bColor);
      this.buildCellBorder.visible = true;
    }
  }

  public screenToWorldPx(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pickNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pickNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.pickRaycaster.setFromCamera(this.pickNdc, this.camera);
    const hit = this.pickRaycaster.ray.intersectPlane(this.pickGroundPlane, this.pickHitPoint);
    if (!hit) return null;
    const halfPx = this.lastHalfPx || WORLD_SIZE / 2;
    return {
      x: hit.x / PX_TO_3D + halfPx,
      y: hit.z / PX_TO_3D + halfPx,
    };
  }

  private syncRaiderWalls(walls: RegionalBreakableWall[], halfPx: number) {
    if (!this.raiderWallsGroup.parent) {
      this.scene.add(this.raiderWallsGroup);
    }
    const alive = walls.filter((w) => w.hp > 0);
    const sig = alive.map((w) => `${w.id}:${w.tier}:${w.hp}`).join('|');
    if (sig === this.lastRaiderSignature) return;
    this.lastRaiderSignature = sig;
    this.clearGroup(this.raiderWallsGroup);
    this.raiderWallHandles.clear();
    for (const w of alive) {
      const hasVerticalNeighbor = walls.some((o) => o.gx === w.gx && (o.gy === w.gy - 1 || o.gy === w.gy + 1));
      const hasHorizontalNeighbor = walls.some((o) => o.gy === w.gy && (o.gx === w.gx - 1 || o.gx === w.gx + 1));
      const wallRot = hasVerticalNeighbor && !hasHorizontalNeighbor ? Math.PI / 2 : 0;
      const handle = buildBaseStructureMesh({
        id: w.id,
        kind: w.kind,
        tier: w.tier,
        gx: w.gx,
        gy: w.gy,
        x: w.x,
        y: w.y,
        rotation: wallRot,
        hp: w.hp,
        maxHp: w.maxHp,
      });
      const [wx, wz] = toWorld3D(w.x, w.y, halfPx);
      handle.group.position.set(wx, 0, wz);
      handle.group.scale.setScalar(PX_TO_3D);
      this.raiderWallsGroup.add(handle.group);
      this.raiderWallHandles.set(w.id, handle);
    }
  }

  private buildSurvivalBaseEnv(world: WorldManager, halfPx: number) {
    const world3D = BASE_WORLD_WIDTH * PX_TO_3D;
    const meadowMat = this.getPackedFloorMaterial('/textures/packs/tex_forest_meadow.jpg', 0x3b6e3c, Math.max(12, Math.round(world3D / 4.2)));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(world3D, world3D), meadowMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.envGroup.add(floor);

    // Clear central 12x12 warm packed-earth refuge pad around (15,15)
    const padSize = 12 * TILE_SIZE * PX_TO_3D;
    const padRep = Math.max(4, Math.round(padSize / 3.4));
    const padMap = this.textures.dirt.map.clone();
    padMap.wrapS = THREE.RepeatWrapping;
    padMap.wrapT = THREE.RepeatWrapping;
    padMap.repeat.set(padRep, padRep);
    padMap.needsUpdate = true;
    const padBump = this.textures.dirt.bumpMap.clone();
    padBump.wrapS = THREE.RepeatWrapping;
    padBump.wrapT = THREE.RepeatWrapping;
    padBump.repeat.set(padRep, padRep);
    padBump.needsUpdate = true;
    this.textures.dirt.onHydrateCallbacks?.push(() => {
      padMap.needsUpdate = true;
      padBump.needsUpdate = true;
    });
    this.loadedTexCache.set('base_pad_dirt_map', padMap);
    this.loadedTexCache.set('base_pad_dirt_bump', padBump);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: padMap,
      bumpMap: padBump,
      bumpScale: 0.11,
      roughness: 0.92,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(padSize, padSize),
      padMat
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.015, 0);
    pad.receiveShadow = true;
    this.envGroup.add(pad);

    // Corner plot boundary stakes for 30x30 awareness
    const stakeDist = (BASE_PLOT_SIZE * TILE_SIZE * 0.48) * PX_TO_3D;
    const stakeMat = this.mats.bark;
    const lanternMat = this.mats.createOreCrystalMaterial('#fbbf24', 0.9);
    for (const sx of [-stakeDist, stakeDist]) {
      for (const sz of [-stakeDist, stakeDist]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.8, 7), stakeMat);
        post.position.set(sx, 0.9, sz);
        post.castShadow = true;
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat);
        cap.position.set(sx, 1.95, sz);
        this.envGroup.add(post, cap);
      }
    }

    // Perimeter trees & ore veins
    for (const t of world.trees) {
      const [tx, tz] = toWorld3D(t.x, t.y, halfPx);
      const vis = buildTreeModel(t.data.type, this.mats, t.data.id);
      vis.group.position.set(tx, 0, tz);
      this.propsGroup.add(vis.group);
      this.treeVisuals.set(t.data.id, vis);
    }
    for (const ov of world.oreVeins) {
      const [ox, oz] = toWorld3D(ov.x, ov.y, halfPx);
      const vis = buildOreVeinModel(ov.data, this.mats);
      vis.position.set(ox, 0, oz);
      this.propsGroup.add(vis);
      this.oreVisuals.set(ov.data.id, vis);
    }

    // Exit portal back to Aldea Zar Du
    const [ex, ez] = toWorld3D(world.baseExitGate.x, world.baseExitGate.y, halfPx);
    const exitPv = buildPortalArch(
      {
        id: 'overworld',
        name: 'Aldea Zar Du',
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        color: '#22c55e',
        theme: '',
        difficulty: '',
        icon: '',
        bossName: '',
      },
      this.mats,
      this.textures
    );
    exitPv.group.position.set(ex, 0, ez);
    this.envGroup.add(exitPv.group);
    this.exitPortalMesh = exitPv.group;
    this.portalVisuals.push(exitPv);
  }

  private buildRegionalZoneEnv(world: WorldManager, bp: RegionalWorldBlueprint, halfPx: number) {
    const world3D = bp.widthTiles * bp.tileSize * PX_TO_3D;
    const floorRepeat = Math.max(12, Math.round(world3D / 4.2));
    const floorMat = this.getPackedFloorMaterial(bp.groundTextureUrl, 0x334155, floorRepeat);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(world3D, world3D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.envGroup.add(floor);

    // Outer ground apron extending beyond biome edge into fog so there's never a void cut-off
    const apronMat = this.getPackedFloorMaterial(bp.groundTextureUrl, 0x26313d, Math.round(floorRepeat * 1.9));
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(world3D * 1.9, world3D * 1.9), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.04;
    apron.receiveShadow = true;
    this.envGroup.add(apron);

    // Approach trails connecting return gate, campfire, and compound/sanctuary (reuse shared cached textures by theme!)
    const trailSet = bp.theme === 'mansion' || bp.theme === 'cliffs' ? this.textures.cobblestone : this.textures.dirt;
    const trailThemeKey = bp.theme === 'twilight' ? 'twilight' : bp.theme === 'mansion' ? 'mansion' : 'dirt';
    let sharedTrailMap = this.loadedTexCache.get(`shared_trail_map_${trailThemeKey}`);
    let sharedTrailBump = this.loadedTexCache.get(`shared_trail_bump_${trailThemeKey}`);
    if (!sharedTrailMap) {
      sharedTrailMap = trailSet.map.clone();
      sharedTrailMap.wrapS = THREE.RepeatWrapping;
      sharedTrailMap.wrapT = THREE.RepeatWrapping;
      sharedTrailMap.repeat.set(3, 1);
      sharedTrailMap.needsUpdate = true;
      this.loadedTexCache.set(`shared_trail_map_${trailThemeKey}`, sharedTrailMap);
    }
    if (!sharedTrailBump) {
      sharedTrailBump = trailSet.bumpMap.clone();
      sharedTrailBump.wrapS = THREE.RepeatWrapping;
      sharedTrailBump.wrapT = THREE.RepeatWrapping;
      sharedTrailBump.repeat.set(3, 1);
      sharedTrailBump.needsUpdate = true;
      this.loadedTexCache.set(`shared_trail_bump_${trailThemeKey}`, sharedTrailBump);
    }
    const segMat = new THREE.MeshStandardMaterial({
      color: bp.theme === 'twilight' ? 0x9b7bb8 : bp.theme === 'mansion' ? 0x9ca3af : 0xd6bfa2,
      map: sharedTrailMap,
      bumpMap: sharedTrailBump,
      bumpScale: 0.08,
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    segMat.userData.disposableEnv = true;

    for (let i = 0; i < (bp.trailSegments || []).length; i++) {
      const seg = bp.trailSegments[i];
      const [sx0, sz0] = toWorld3D(seg.x0, seg.y0, halfPx);
      const [sx1, sz1] = toWorld3D(seg.x1, seg.y1, halfPx);
      const len = Math.hypot(sx1 - sx0, sz1 - sz0);
      const w3d = seg.width * PX_TO_3D;
      if (!Number.isFinite(len) || len <= 0.05) continue;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(len, w3d), segMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = -Math.atan2(sz1 - sz0, sx1 - sx0);
      strip.position.set((sx0 + sx1) / 2, 0.018 + i * 0.002, (sz0 + sz1) / 2);
      strip.receiveShadow = true;
      this.envGroup.add(strip);
    }

    // Natural Biome Perimeter Rim (boulders, pines, gothic pillars, obsidian spires) replacing flat gray boxes
    const half3D = world3D / 2;
    const stepCount = 22;
    const rimRockMat = bp.theme === 'twilight'
      ? this.mats.createOreCrystalMaterial('#581c87', 0.35)
      : bp.theme === 'mansion'
        ? this.mats.stoneDark
        : bp.theme === 'cliffs'
          ? this.mats.stoneDark
          : this.mats.stoneLight;
    const rimTreeKind: 'pine' | 'oak' | 'mystic' = bp.theme === 'twilight' ? 'mystic' : bp.theme === 'raid' ? 'oak' : 'pine';
    const rockGeo = new THREE.DodecahedronGeometry(1.8, 0);
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i <= stepCount; i++) {
        const t = i / stepCount;
        const coord = -half3D + t * world3D;
        // Leave opening directly behind the southern return gate
        if (side === 1 && Math.abs(coord) < 3.4) continue;
        const jitter = Math.sin(i * 12.9898 + side * 78.233) * 0.85;
        const x = side === 0 || side === 1 ? coord : side === 2 ? half3D + 0.6 + jitter * 0.4 : -half3D - 0.6 + jitter * 0.4;
        const z = side === 2 || side === 3 ? coord : side === 0 ? -half3D - 0.6 + jitter * 0.4 : half3D + 0.6 + jitter * 0.4;

        const boulder = new THREE.Mesh(rockGeo, rimRockMat);
        const s = 0.85 + Math.abs(Math.cos(i * 3.1 + side * 1.7)) * 0.9;
        boulder.scale.set(s * 1.15, s * (bp.theme === 'cliffs' ? 1.8 : 0.82), s);
        boulder.position.set(x, s * (bp.theme === 'cliffs' ? 1.25 : 0.48), z);
        boulder.rotation.set(0.2 * jitter, i * 0.7, 0.1 * jitter);
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        this.envGroup.add(boulder);

        if ((bp.theme === 'forest' || bp.theme === 'twilight' || bp.theme === 'merchant' || bp.theme === 'raid') && i % 3 === 1) {
          const rimTree = buildTreeModel(rimTreeKind, this.mats, 9000 + side * 100 + i);
          rimTree.group.position.set(x + (side === 2 ? 1.8 : side === 3 ? -1.8 : 0), 0, z + (side === 0 ? -1.8 : side === 1 ? 1.8 : 0));
          rimTree.group.scale.setScalar(1.08 + Math.abs(jitter) * 0.2);
          this.envGroup.add(rimTree.group);
        } else if (bp.theme === 'mansion' && i % 4 === 0) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 4.4, 8), this.mats.stoneDark);
          pillar.position.set(x, 2.2, z);
          pillar.castShadow = true;
          this.envGroup.add(pillar);
        }
      }
    }

    // 3D Environmental Landmarks / POIs
    for (const lm of bp.landmarks || []) {
      const [lx, lz] = toWorld3D(lm.x, lm.y, halfPx);
      const lmGroup = new THREE.Group();
      lmGroup.position.set(lx, 0, lz);

      if (lm.kind === 'campfire') {
        const ringGeo = new THREE.DodecahedronGeometry(0.28, 0);
        for (let r = 0; r < 8; r++) {
          const ang = (r / 8) * Math.PI * 2;
          const st = new THREE.Mesh(ringGeo, this.mats.stoneDark);
          st.position.set(Math.cos(ang) * 0.95, 0.14, Math.sin(ang) * 0.95);
          st.scale.set(1.2, 0.75, 1.0);
          lmGroup.add(st);
        }
        const ash = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12), new THREE.MeshStandardMaterial({ color: 0x2a2421, roughness: 0.98 }));
        ash.rotation.x = -Math.PI / 2;
        ash.position.y = 0.03;
        lmGroup.add(ash);

        for (let l = 0; l < 3; l++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.3, 6), this.mats.bark);
          log.rotation.z = Math.PI / 2;
          log.rotation.y = (l / 3) * Math.PI;
          log.position.y = 0.18;
          lmGroup.add(log);
        }
        const flameOuter = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 1.05, 7),
          new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 })
        );
        flameOuter.position.y = 0.58;
        const flameCore = new THREE.Mesh(
          new THREE.ConeGeometry(0.22, 0.65, 6),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        flameCore.position.y = 0.44;
        const fireLight = new THREE.PointLight(0xfb923c, 14, 15, 1.5);
        fireLight.position.set(0, 1.4, 0);
        lmGroup.add(flameOuter, flameCore, fireLight);
        this.forgeAnim = { flameOuter, flameCore, fireLight };
      } else if (lm.kind === 'pond') {
        const pondMat = new THREE.MeshStandardMaterial({
          color: bp.theme === 'mansion' ? 0x1e293b : 0x0ea5e9,
          map: this.textures.water,
          roughness: 0.18,
          metalness: 0.35,
          transparent: true,
          opacity: 0.9,
        });
        const pond = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), pondMat);
        pond.rotation.x = -Math.PI / 2;
        pond.position.y = 0.025;
        lmGroup.add(pond);
        for (let s = 0; s < 9; s++) {
          const ang = (s / 9) * Math.PI * 2;
          const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), this.mats.stoneLight);
          pebble.position.set(Math.cos(ang) * 3.45, 0.16, Math.sin(ang) * 3.45);
          pebble.scale.set(1.3, 0.55, 0.9);
          lmGroup.add(pebble);
        }
      } else if (lm.kind === 'ruin_pillar') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 2.2), this.mats.stoneDark);
        base.position.y = 0.22;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 3.6, 8), this.mats.stoneLight);
        col.position.y = 2.0;
        col.castShadow = true;
        const broken = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 1.3, 7), this.mats.stoneLight);
        broken.position.set(1.3, 0.45, 0.6);
        broken.rotation.z = Math.PI / 2.3;
        const rune = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          this.mats.createOreCrystalMaterial(bp.theme === 'twilight' ? '#e879f9' : '#38bdf8', 0.85)
        );
        rune.position.y = 4.25;
        lmGroup.add(base, col, broken, rune);
      } else if (lm.kind === 'boulder') {
        const big = new THREE.Mesh(new THREE.DodecahedronGeometry(1.85, 1), this.mats.stoneDark);
        big.position.y = 1.1;
        big.scale.set(1.35, 0.88, 1.05);
        big.castShadow = true;
        const sideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), this.mats.stoneLight);
        sideRock.position.set(1.6, 0.55, 0.8);
        sideRock.castShadow = true;
        lmGroup.add(big, sideRock);
      } else if (lm.kind === 'fallen_log') {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 3.8, 8), this.mats.bark);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = 0.4;
        log.position.y = 0.42;
        log.castShadow = true;
        const capMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.7 });
        const shroom1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.25, 7), capMat);
        shroom1.position.set(-0.6, 0.92, 0.2);
        const shroom2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.2, 7), capMat);
        shroom2.position.set(0.4, 0.88, -0.2);
        lmGroup.add(log, shroom1, shroom2);
      } else if (lm.kind === 'crystal_cluster') {
        const colHex = bp.theme === 'twilight' ? '#c084fc' : '#38bdf8';
        const cMat = this.mats.createOreCrystalMaterial(colHex, 0.85);
        for (let k = 0; k < 5; k++) {
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32 + (k % 2) * 0.14, 1.6 + (k % 3) * 0.75, 5), cMat);
          const ang = (k / 5) * Math.PI * 2;
          spire.position.set(Math.cos(ang) * 0.7, 0.75 + (k % 3) * 0.25, Math.sin(ang) * 0.7);
          spire.rotation.z = (k - 2) * 0.18;
          spire.castShadow = true;
          lmGroup.add(spire);
        }
        // Cap extra mobile WebGL PointLights by using an emissive core mesh for crystal clusters
        const glowOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 8, 8),
          new THREE.MeshBasicMaterial({
            color: bp.theme === 'twilight' ? 0xc084fc : 0x38bdf8,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
          })
        );
        (glowOrb.material as THREE.Material).userData.disposableEnv = true;
        glowOrb.position.set(0, 1.4, 0);
        lmGroup.add(glowOrb);
      } else if (lm.kind === 'signpost') {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.9, 6), this.mats.bark);
        post.position.y = 0.95;
        post.castShadow = true;
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.12), new THREE.MeshStandardMaterial({ color: 0x9a6534, roughness: 0.85 }));
        board.position.set(0.28, 1.55, 0);
        board.rotation.y = 0.25;
        board.castShadow = true;
        lmGroup.add(post, board);
      }

      this.envGroup.add(lmGroup);
    }

    // Return gate portal arch back to Base 30x30
    const [gx, gz] = toWorld3D(bp.returnGateX, bp.returnGateY, halfPx);
    const retPv = buildPortalArch(
      {
        id: 'overworld',
        name: 'Base 30×30',
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        color: '#22c55e',
        theme: '',
        difficulty: '',
        icon: '',
        bossName: '',
      },
      this.mats,
      this.textures
    );
    retPv.group.position.set(gx, 0, gz);
    this.envGroup.add(retPv.group);
    this.exitPortalMesh = retPv.group;
    this.portalVisuals.push(retPv);

    // Optional Caravan Market Booths centered inside 42x42 merchant zone
    if (bp.isMerchantZone) {
      const midTile = Math.round(bp.widthTiles / 2);
      const [mx, mz] = toWorld3D(midTile * TILE_SIZE, 16.2 * TILE_SIZE, halfPx);
      const stallBuilt = buildShyPropModel(
        {
          id: 'reg_merchant_stall',
          kind: 'market_stall',
          x: midTile * TILE_SIZE,
          y: 16.2 * TILE_SIZE,
          rotation: 0,
          scale: 1.25,
          collisionRadius: 28,
        },
        this.mats
      );
      stallBuilt.group.position.set(mx, 0, mz);
      this.propsGroup.add(stallBuilt.group);
    }

    // Playable trees, mineral veins, chests, NPCs & breakable raid walls
    for (const t of world.trees) {
      const [tx, tz] = toWorld3D(t.x, t.y, halfPx);
      const vis = buildTreeModel(t.data.type, this.mats, t.data.id);
      vis.group.position.set(tx, 0, tz);
      this.propsGroup.add(vis.group);
      this.treeVisuals.set(t.data.id, vis);
    }
    for (const ov of world.oreVeins) {
      const [ox, oz] = toWorld3D(ov.x, ov.y, halfPx);
      const vis = buildOreVeinModel(ov.data, this.mats);
      vis.position.set(ox, 0, oz);
      this.propsGroup.add(vis);
      this.oreVisuals.set(ov.data.id, vis);
    }
    for (const c of world.chests) {
      const [cx, cz] = toWorld3D(c.x, c.y, halfPx);
      const cv = buildChestModel(this.mats);
      cv.group.position.set(cx, 0, cz);
      this.propsGroup.add(cv.group);
      this.chestVisuals.set(c.data.id, cv);
    }
    world.npcs.forEach((npc, idx) => {
      const [nx, nz] = toWorld3D(npc.x, npc.y, halfPx);
      const nv = buildNpcModel(npc, this.mats);
      nv.group.position.set(nx, 0, nz);
      this.propsGroup.add(nv.group);
      this.npcVisuals.push({
        body: nv.body,
        halo: nv.halo,
        isSpirit: false,
        phase: idx * 1.4,
      });
    });

    this.syncRaiderWalls(world.activeRaiderWalls, halfPx);
  }

  private buildInfernalLandsBase(world: WorldManager, halfPx: number) {
    // Return portal at the sanctuary entrance (0, 0 chunk center)
    const [ex, ez] = toWorld3D(world.infernalExitPortal.x, world.infernalExitPortal.y, halfPx);
    const exitPv = buildPortalArch(
      {
        id: 'overworld',
        name: 'Bosque Esmeralda',
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        color: '#22c55e',
        theme: '',
        difficulty: '',
        icon: '',
        bossName: '',
      },
      this.mats,
      this.textures
    );
    exitPv.group.position.set(ex, 0, ez);
    this.envGroup.add(exitPv.group);
    this.infernalExitPortal = exitPv;
    this.portalVisuals.push(exitPv);

    this.syncInfernalChunks(world, halfPx);
  }

  private buildChunkVisual(chunk: InfernalChunkData, halfPx: number): THREE.Group {
    const cg = new THREE.Group();
    const size3D = INFERNAL_CHUNK_SIZE * PX_TO_3D;
    const [cx3, cz3] = toWorld3D(chunk.originX + INFERNAL_CHUNK_SIZE / 2, chunk.originY + INFERNAL_CHUNK_SIZE / 2, halfPx);

    const isMagmaBiome = chunk.biome === 'dragon_nest' || chunk.biome === 'magma_river';
    const tileSet = isMagmaBiome
      ? this.textures.lavaFloor
      : chunk.biome === 'infernal_castle'
        ? this.textures.stoneWall
        : this.textures.caveFloor;

    const biomeColor =
      chunk.biome === 'sanctuary'
        ? 0x4b4244
        : chunk.biome === 'abandoned_village'
          ? 0x57534e
          : chunk.biome === 'obsidian_wastes'
            ? 0x2e293a
            : chunk.biome === 'infernal_castle'
              ? 0x44333a
              : chunk.biome === 'dragon_nest'
                ? 0x7c2d12
                : chunk.biome === 'magma_river'
                  ? 0x6b2c1a
                  : 0x3b3230; // ash_plains

    const floorMat = new THREE.MeshStandardMaterial({
      color: biomeColor,
      map: tileSet.map,
      bumpMap: tileSet.bumpMap,
      bumpScale: 0.12,
      emissive: isMagmaBiome ? 0xea580c : 0x1c120d,
      ...(isMagmaBiome && tileSet.emissiveMap ? { emissiveMap: tileSet.emissiveMap } : {}),
      emissiveIntensity: isMagmaBiome ? 0.24 : 0.06,
      roughness: chunk.biome === 'obsidian_wastes' ? 0.38 : 0.9,
      metalness: chunk.biome === 'obsidian_wastes' ? 0.28 : 0.06,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size3D, size3D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx3, 0, cz3);
    floor.receiveShadow = true;
    cg.add(floor);

    // Subtle volcanic ash/lava crack accent slab on sanctuary center
    if (chunk.biome === 'sanctuary') {
      const dais = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 4.2, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.72, metalness: 0.18 })
      );
      dais.position.set(cx3, 0.05, cz3);
      dais.receiveShadow = true;
      cg.add(dais);
    }

    // Subtle bridge across magma river chunks
    if (chunk.biome === 'magma_river') {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 6.2), this.mats.stoneDark);
      bridge.position.set(cx3, 0.06, cz3);
      bridge.receiveShadow = true;
      cg.add(bridge);
    }

    // Hazards (molten lava rivers / moats / craters)
    for (const h of chunk.hazards) {
      const [hx, hz] = toWorld3D(h.x + h.width / 2, h.y + h.height / 2, halfPx);
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(h.width * PX_TO_3D, h.height * PX_TO_3D),
        this.mats.lavaPool
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(hx, 0.04, hz);
      cg.add(pool);
    }

    // Composite 3D structures (ruined houses, castles, spires, bones, braziers, geysers)
    for (const st of chunk.structures) {
      const [sx, sz] = toWorld3D(st.x, st.y, halfPx);
      const built = buildInfernalStructureModel(st, this.mats);
      built.group.position.set(sx, 0, sz);
      cg.add(built.group);
    }

    // Warm lava glow point light per landmark/river chunk (capped lightly for perf)
    if (chunk.lavaGlowPoints.length > 0 && !this.isSoftware) {
      const gl = chunk.lavaGlowPoints[0];
      const [gx, gz] = toWorld3D(gl.x, gl.y, halfPx);
      const pl = new THREE.PointLight(0xff5a1f, 8.5 * gl.intensity, 18, 1.5);
      pl.position.set(gx, 2.2, gz);
      cg.add(pl);
    }

    return cg;
  }

  private syncInfernalChunks(world: WorldManager, halfPx: number) {
    // Remove unloaded chunks
    for (const [key, grp] of this.infernalChunkGroups) {
      if (!world.loadedInfernalChunks.has(key)) {
        this.envGroup.remove(grp);
        this.infernalChunkGroups.delete(key);
      }
    }
    // Add newly loaded chunks
    for (const [key, ch] of world.loadedInfernalChunks) {
      if (!this.infernalChunkGroups.has(key)) {
        const grp = this.buildChunkVisual(ch, halfPx);
        this.envGroup.add(grp);
        this.infernalChunkGroups.set(key, grp);
      }
    }
    // Sync ore veins & chests visuals dynamically across streamed chunks
    const liveOreIds = new Set<number>();
    for (const ov of world.oreVeins) {
      liveOreIds.add(ov.data.id);
      if (!this.oreVisuals.has(ov.data.id)) {
        const [ox, oz] = toWorld3D(ov.x, ov.y, halfPx);
        const vis = buildOreVeinModel(ov.data, this.mats);
        vis.position.set(ox, 0, oz);
        this.propsGroup.add(vis);
        this.oreVisuals.set(ov.data.id, vis);
      }
    }
    for (const [id, vis] of this.oreVisuals) {
      if (!liveOreIds.has(id)) {
        this.propsGroup.remove(vis);
        this.oreVisuals.delete(id);
      }
    }

    const liveChestIds = new Set<number>();
    for (const c of world.chests) {
      liveChestIds.add(c.data.id);
      if (!this.chestVisuals.has(c.data.id)) {
        const [cx, cz] = toWorld3D(c.x, c.y, halfPx);
        const cv = buildChestModel(this.mats);
        cv.group.position.set(cx, 0, cz);
        this.propsGroup.add(cv.group);
        this.chestVisuals.set(c.data.id, cv);
      }
    }
    for (const [id, cv] of this.chestVisuals) {
      if (!liveChestIds.has(id)) {
        this.propsGroup.remove(cv.group);
        this.chestVisuals.delete(id);
      }
    }
  }

  private buildShyChunkVisual(chunk: ShyChunkData, halfPx: number): THREE.Group {
    const cg = new THREE.Group();
    const size3D = SHY_CHUNK_SIZE * PX_TO_3D;
    const [cx3, cz3] = toWorld3D(chunk.originX + SHY_CHUNK_SIZE / 2, chunk.originY + SHY_CHUNK_SIZE / 2, halfPx);
    const meta = SHY_BIOME_META[chunk.biome];

    // Skip duplicating base ground plane on central spawn chunks (|cx|<=1,|cy|<=1) because Spawn Village has the unified rich meadow & dirt crossroads
    if (Math.abs(chunk.cx) > 1 || Math.abs(chunk.cy) > 1) {
      const floorMat = new THREE.MeshStandardMaterial({
        color: chunk.biome === 'meadow_plains' || chunk.biome === 'sword_forest' ? 0xd9f2d4 : meta.groundColor,
        map: this.textures.grass.map,
        bumpMap: this.textures.grass.bumpMap,
        bumpScale: 0.08,
        roughness: 0.92,
      });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(size3D, size3D), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(cx3, -0.026, cz3);
      floor.receiveShadow = true;
      cg.add(floor);

      // Stone paved roads crossing village & highway chunks
      if (chunk.hasRoadNS || chunk.hasRoadEW) {
        const roadMat = new THREE.MeshStandardMaterial({
          color: 0xc2b8a8,
          map: this.textures.stoneWall.map,
          bumpMap: this.textures.stoneWall.bumpMap,
          bumpScale: 0.05,
          roughness: 0.88,
        });
        if (chunk.hasRoadNS) {
          const rns = new THREE.Mesh(new THREE.PlaneGeometry(4.2, size3D), roadMat);
          rns.rotation.x = -Math.PI / 2;
          rns.position.set(cx3, 0.004, cz3);
          rns.receiveShadow = true;
          cg.add(rns);
        }
        if (chunk.hasRoadEW) {
          const rew = new THREE.Mesh(new THREE.PlaneGeometry(size3D, 4.2), roadMat);
          rew.rotation.x = -Math.PI / 2;
          rew.position.set(cx3, 0.006, cz3);
          rew.receiveShadow = true;
          cg.add(rew);
        }
      }
    }

    // Place chunk props (houses, altars, gardens, market & potion stalls, castle gates, villagers, sakura/bamboo)
    for (const prop of chunk.props) {
      // Avoid crowding directly over the central Forge stone circle (radius ~165px) or pond/mine on (0,0)
      if (chunk.cx === 0 && chunk.cy === 0) {
        const distCenter = Math.hypot(prop.x - 600, prop.y - 600);
        if (distCenter < 175 && prop.kind !== 'lantern' && prop.kind !== 'flower_patch') continue;
      }
      const [px, pz] = toWorld3D(prop.x, prop.y, halfPx);
      const built = buildShyPropModel(prop, this.mats);
      built.group.position.set(px, 0, pz);
      cg.add(built.group);
    }

    return cg;
  }

  private syncShyChunks(world: WorldManager, halfPx: number) {
    for (const [key, grp] of this.shyChunkGroups) {
      if (!world.loadedShyChunks.has(key)) {
        this.envGroup.remove(grp);
        this.shyChunkGroups.delete(key);
      }
    }
    for (const [key, ch] of world.loadedShyChunks) {
      if (!this.shyChunkGroups.has(key)) {
        const grp = this.buildShyChunkVisual(ch, halfPx);
        this.envGroup.add(grp);
        this.shyChunkGroups.set(key, grp);
      }
    }
  }

  private buildOverworldEnv(world: WorldManager, halfPx: number) {
    const playableSize3D = WORLD_SIZE * PX_TO_3D; // 50m

    // Extended outdoor meadow ground plane (never floating in empty void!)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.grass.map,
      bumpMap: this.textures.grass.bumpMap,
      bumpScale: 0.08,
      roughnessMap: this.textures.grass.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    this.envGroup.add(ground);

    // Distant sculpted mountain ridge silhouette for scenic horizon depth
    const ridgeMat = new THREE.MeshStandardMaterial({
      color: 0x3f625a,
      roughness: 0.94,
      flatShading: true,
    });
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const rad = 68 + (i % 3) * 6;
      const h = 9 + (i % 4) * 4.5;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(8 + (i % 3) * 2.5, h, 5), ridgeMat);
      peak.position.set(Math.cos(ang) * rad, h * 0.42, Math.sin(ang) * rad);
      peak.rotation.y = ang;
      this.envGroup.add(peak);
    }

    // Cross dirt roads meeting at the central forge plaza
    const dirtMatNS = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.dirt.map,
      bumpMap: this.textures.dirt.bumpMap,
      bumpScale: 0.06,
      roughness: 0.95,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dirtMatEW = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.dirtEW.map,
      bumpMap: this.textures.dirtEW.bumpMap,
      bumpScale: 0.06,
      roughness: 0.95,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(5.6, playableSize3D), dirtMatNS);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.y = 0.01;
    roadNS.receiveShadow = true;
    this.envGroup.add(roadNS);

    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(playableSize3D, 5.6), dirtMatEW);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.y = 0.012;
    roadEW.receiveShadow = true;
    this.envGroup.add(roadEW);

    // Rich Cobblestone Village Plaza Ring + Walkways & Perimeter Fence Details
    const stoneTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3cd,
      map: this.textures.cobblestone.map,
      bumpMap: this.textures.cobblestone.bumpMap,
      bumpScale: 0.09,
      roughness: 0.82,
    });
    const plazaRing = new THREE.Mesh(new THREE.CircleGeometry(4.4, 24), stoneTrimMat);
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.set(0, 0.014, 0);
    plazaRing.receiveShadow = true;
    const walkwayN = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 18), stoneTrimMat);
    walkwayN.rotation.x = -Math.PI / 2;
    walkwayN.position.set(0, 0.018, -11);
    walkwayN.receiveShadow = true;
    const walkwayS = walkwayN.clone();
    walkwayS.position.set(0, 0.018, 11);
    const walkwayW = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.4), stoneTrimMat);
    walkwayW.rotation.x = -Math.PI / 2;
    walkwayW.position.set(-11, 0.017, 0);
    walkwayW.receiveShadow = true;
    this.envGroup.add(plazaRing, walkwayN, walkwayS, walkwayW);

    // Timber fence posts & warm plaza trail lanterns for stronger village depth
    const lanternGlassMat = this.mats.createOreCrystalMaterial('#fde047', 1.3);
    const fencePositions: Array<[number, number]> = [
      [-4.6, -5.6], [4.6, -5.6], [-4.6, 5.6], [4.6, 5.6],
      [-6.3, -3.8], [6.3, -3.8], [-6.3, 3.8], [6.3, 3.8],
    ];
    for (const [fx, fz] of fencePositions) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.35, 6), this.mats.bark);
      post.position.set(fx, 0.67, fz);
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternGlassMat);
      cap.position.set(fx, 1.44, fz);
      this.envGroup.add(post, cap);
    }

    // Lush Village Props right around the central Forge (Altar, Houses, Gardens, Market, Potion Stall, Villagers!)
    this.syncShyChunks(world, halfPx);

    // Central Forge Landmark (at 12.5*TILE_SIZE => 0, 0 in 3D!)
    const forge = buildForgeLandmark(this.mats, this.textures);
    forge.group.position.set(0, 0, 0);
    this.envGroup.add(forge.group);
    this.forgeAnim = {
      flameOuter: forge.flameOuter,
      flameCore: forge.flameCore,
      fireLight: forge.fireLight,
    };

    // Mine Entrance
    const [mx, mz] = toWorld3D(world.mineEntrance.x, world.mineEntrance.y, halfPx);
    const mine = buildMineEntrance(this.mats, this.textures);
    mine.position.set(mx, 0, mz);
    this.envGroup.add(mine);

    // Water Pond
    if (world.waterPond) {
      const [wx, wz] = toWorld3D(world.waterPond.x, world.waterPond.y, halfPx);
      const pond = buildWaterPond(
        world.waterPond.radiusX * PX_TO_3D,
        world.waterPond.radiusY * PX_TO_3D,
        this.mats
      );
      pond.group.position.set(wx, 0, wz);
      this.envGroup.add(pond.group);
      this.waterSurface = pond.surface;
      this.lilyPads = pond.lilyPads;
    }

    // 4 Corner Elemental Dungeon Portals
    for (const p of world.portals) {
      const [px, pz] = toWorld3D(p.x, p.y, halfPx);
      const pv = buildPortalArch(p, this.mats, this.textures);
      const lockSeal = new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.08, 6, 20),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.78,
        })
      );
      lockSeal.position.set(0, 1.75, 0.14);
      lockSeal.visible = false;
      pv.group.add(lockSeal);
      pv.group.position.set(px, 0, pz);
      // Angle portal toward center plaza
      pv.group.rotation.y = Math.atan2(-px, -pz);
      this.envGroup.add(pv.group);
      this.portalVisuals.push({ ...pv, id: p.id, lockSeal });
    }

    // Trees
    for (const t of world.trees) {
      const [tx, tz] = toWorld3D(t.x, t.y, halfPx);
      const vis = buildTreeModel(t.data.type, this.mats, t.data.id);
      vis.group.position.set(tx, 0, tz);
      this.propsGroup.add(vis.group);
      this.treeVisuals.set(t.data.id, vis);
    }

    // Surface Ore Veins
    for (const ov of world.oreVeins) {
      const [ox, oz] = toWorld3D(ov.x, ov.y, halfPx);
      const vis = buildOreVeinModel(ov.data, this.mats);
      vis.position.set(ox, 0, oz);
      this.propsGroup.add(vis);
      this.oreVisuals.set(ov.data.id, vis);
    }

    // Treasure Chests
    for (const c of world.chests) {
      const [cx, cz] = toWorld3D(c.x, c.y, halfPx);
      const cv = buildChestModel(this.mats);
      cv.group.position.set(cx, 0, cz);
      this.propsGroup.add(cv.group);
      this.chestVisuals.set(c.data.id, cv);
    }

    // Overworld NPCs (Old Wizard & Fallen Hero)
    world.npcs.forEach((npc, idx) => {
      const [nx, nz] = toWorld3D(npc.x, npc.y, halfPx);
      const nv = buildNpcModel(npc, this.mats);
      nv.group.position.set(nx, 0, nz);
      nv.group.rotation.y = Math.atan2(-nx, -nz);
      this.propsGroup.add(nv.group);
      this.npcVisuals.push({
        body: nv.body,
        halo: nv.halo,
        isSpirit: npc.kind === 'fallen_hero',
        phase: idx * 1.4,
      });
    });
  }

  private buildDungeonEnv(world: WorldManager, room: DungeonRoom, halfPx: number) {
    const size3D = room.width * PX_TO_3D;
    const tileSet =
      room.id === 'lava'
        ? this.textures.lavaFloor
        : room.id === 'fire'
          ? this.textures.fireFloor
          : room.id === 'ice'
            ? this.textures.iceFloor
            : room.id === 'infernal'
              ? this.textures.infernalFloor
              : room.id === 'imagination'
                ? this.textures.imaginationFloor
                : room.id === 'house_interior'
                  ? this.textures.woodPlank
                  : this.textures.caveFloor;

    // Floor slab with organic strata, bump depth & roughness variation (zero flat grid!)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tileSet.map,
      bumpMap: tileSet.bumpMap,
      bumpScale: 0.12,
      ...(tileSet.roughnessMap ? { roughnessMap: tileSet.roughnessMap } : {}),
      emissive: tileSet.emissiveMap ? 0xffffff : 0x000000,
      ...(tileSet.emissiveMap ? { emissiveMap: tileSet.emissiveMap } : {}),
      emissiveIntensity: tileSet.emissiveMap ? 0.85 : 0,
      roughness: room.id === 'ice' ? 0.2 : 0.86,
      metalness: room.id === 'ice' ? 0.14 : 0.08,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size3D, size3D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.envGroup.add(floor);

    // Sculpted circular combat arena dais & natural rock formations for non-house realms
    if (room.id !== 'house_interior' && room.id !== 'castle_interior') {
      const daisOuter = new THREE.Mesh(
        new THREE.RingGeometry(size3D * 0.28, size3D * 0.305, 40),
        new THREE.MeshBasicMaterial({
          color: room.accentColor,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      );
      daisOuter.rotation.x = -Math.PI / 2;
      daisOuter.position.y = 0.025;
      this.envGroup.add(daisOuter);

      const daisInner = new THREE.Mesh(
        new THREE.RingGeometry(size3D * 0.14, size3D * 0.15, 32),
        new THREE.MeshBasicMaterial({
          color: room.accentColor,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        })
      );
      daisInner.rotation.x = -Math.PI / 2;
      daisInner.position.y = 0.024;
      this.envGroup.add(daisInner);

      // Organic rock boulders & biome monument pillars around perimeter for stronger 3D depth
      const rockMat = room.id === 'ice'
        ? this.mats.createOreCrystalMaterial('#7dd3fc', 0.28)
        : room.id === 'infernal'
          ? new THREE.MeshStandardMaterial({ color: 0x3b0764, map: this.textures.infernalFloor.map, roughness: 0.45, metalness: 0.22 })
          : this.mats.stoneDark;
      const clusterCount = room.id === 'lava' || room.id === 'fire' || room.id === 'ice' || room.id === 'infernal' ? 16 : 12;
      for (let i = 0; i < clusterCount; i++) {
        const ang = (i / clusterCount) * Math.PI * 2 + 0.2;
        const rad = size3D * 0.43;
        const boulder = new THREE.Mesh(
          room.id === 'ice'
            ? new THREE.ConeGeometry(0.95 + (i % 3) * 0.25, 2.5 + (i % 2) * 1.1, 6)
            : new THREE.DodecahedronGeometry(1.1 + (i % 3) * 0.45, 0),
          rockMat
        );
        boulder.scale.set(1.15, room.id === 'ice' ? 1.0 : 0.78 + (i % 2) * 0.4, 1.0);
        boulder.position.set(Math.cos(ang) * rad, room.id === 'ice' ? 1.1 : 0.48, Math.sin(ang) * rad);
        boulder.rotation.set(room.id === 'ice' ? 0 : i * 0.4, ang, 0);
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        this.envGroup.add(boulder);
      }

      // Biome-specific architectural landmarks for the 4 main Elemental Arenas
      if (room.id === 'lava' || room.id === 'fire' || room.id === 'ice' || room.id === 'infernal') {
        const accentOrbMat = this.mats.createOreCrystalMaterial(room.accentColor, 1.35);
        // 4 Mid-arena ruined elemental arches framing the boss dais
        const archRadius = size3D * 0.26;
        for (let a = 0; a < 4; a++) {
          const theta = (a / 4) * Math.PI * 2 + Math.PI / 4;
          const px = Math.cos(theta) * archRadius;
          const pz = Math.sin(theta) * archRadius;
          const obelisk = new THREE.Mesh(
            room.id === 'ice'
              ? new THREE.CylinderGeometry(0.28, 0.56, 3.6, 6)
              : new THREE.BoxGeometry(0.95, 3.4, 0.95),
            rockMat
          );
          obelisk.position.set(px, 1.7, pz);
          obelisk.rotation.y = theta;
          obelisk.castShadow = true;
          const runeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), accentOrbMat);
          runeGem.position.set(px, 3.85, pz);
          this.envGroup.add(obelisk, runeGem);
        }
        // Central elevated battle plinth slab
        const battlePlinth = new THREE.Mesh(
          new THREE.CylinderGeometry(3.8, 4.3, 0.14, 18),
          this.mats.stoneDark
        );
        battlePlinth.position.set(0, 0.05, -2.5);
        battlePlinth.receiveShadow = true;
        this.envGroup.add(battlePlinth);

        // Grand entrance walkway braziers framing the 30x30 arena approach
        for (const [bx, bz] of [[-2.6, size3D * 0.34], [2.6, size3D * 0.34], [-4.2, size3D * 0.14], [4.2, size3D * 0.14]]) {
          const brazierBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.5, 6), this.mats.stoneDark);
          brazierBase.position.set(bx, 0.75, bz);
          brazierBase.castShadow = true;
          const flameCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), accentOrbMat);
          flameCrystal.position.set(bx, 1.72, bz);
          this.envGroup.add(brazierBase, flameCrystal);
        }
      }
    }

    // Textured perimeter walls (timber plaster for houses, real cobblestone/basalt masonry for dungeons)
    const wallH = room.id === 'house_interior' ? 3.2 : 4.2;
    const wallT = TILE_SIZE * PX_TO_3D;
    const wallMat =
      room.id === 'house_interior'
        ? this.mats.plasterTimber
        : new THREE.MeshStandardMaterial({
            color: room.wallColor,
            map: this.textures.stoneWall.map,
            bumpMap: this.textures.stoneWall.bumpMap,
            bumpScale: 0.12,
            roughness: 0.84,
            metalness: 0.08,
          });
    const hWallGeo = new THREE.BoxGeometry(size3D + wallT, wallH, wallT);
    const vWallGeo = new THREE.BoxGeometry(wallT, wallH, size3D - wallT);

    const north = new THREE.Mesh(hWallGeo, wallMat);
    north.position.set(0, wallH / 2, -size3D / 2);
    north.castShadow = true;
    north.receiveShadow = true;

    const south = new THREE.Mesh(hWallGeo, wallMat);
    south.position.set(0, wallH / 2, size3D / 2);

    const west = new THREE.Mesh(vWallGeo, wallMat);
    west.position.set(-size3D / 2, wallH / 2, 0);
    west.castShadow = true;
    west.receiveShadow = true;

    const east = new THREE.Mesh(vWallGeo, wallMat);
    east.position.set(size3D / 2, wallH / 2, 0);
    east.castShadow = true;
    east.receiveShadow = true;
    this.envGroup.add(north, south, west, east);

    // Corner sconces / glowing elemental braziers for crisp depth & warm/cool lighting
    if (room.id !== 'house_interior') {
      const accentMat = this.mats.createOreCrystalMaterial(room.accentColor, 1.45);
      let lightAdded = 0;
      for (const sx of [-size3D / 2 + 2.2, size3D / 2 - 2.2]) {
        for (const sz of [-size3D / 2 + 2.2, size3D / 2 - 2.2]) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 2.35, 8), this.mats.stoneDark);
          pillar.position.set(sx, 1.15, sz);
          pillar.castShadow = true;
          const bowl = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.08, 6, 12), this.mats.ironMetal);
          bowl.rotation.x = Math.PI / 2;
          bowl.position.set(sx, 2.32, sz);
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), accentMat);
          crystal.position.set(sx, 2.75, sz);
          this.envGroup.add(pillar, bowl, crystal);
          if (lightAdded < 2 && sz < 0) {
            const pLight = new THREE.PointLight(room.accentColor, 16, 28, 1.35);
            pLight.position.set(sx, 3.3, sz);
            this.envGroup.add(pLight);
            lightAdded++;
          }
        }
      }
    } else {
      // Cozy Minecraft-style House Interior (woven rug, fireplace hearth, bed, bookshelves, crafting table)
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.04, 4.4),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.92 })
      );
      rug.position.set(0, 0.02, 0.4);
      const rugBorder = new THREE.Mesh(
        new THREE.BoxGeometry(6.1, 0.03, 4.9),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.85 })
      );
      rugBorder.position.set(0, 0.01, 0.4);
      this.envGroup.add(rugBorder, rug);

      // Stone Hearth / Fireplace on North wall
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 1.2), this.mats.stoneDark);
      hearth.position.set(0, 1.3, -size3D / 2 + 1.0);
      const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.5), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      firebox.position.set(0, 0.65, -size3D / 2 + 1.45);
      const hearthLight = new THREE.PointLight(0xffad42, 11, 16, 1.4);
      hearthLight.position.set(0, 1.2, -size3D / 2 + 2.2);
      this.envGroup.add(hearth, firebox, hearthLight);

      // Bed on West side
      const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 2.6), this.mats.bark);
      bedFrame.position.set(-size3D / 2 + 2.2, 0.21, -2.5);
      const quilt = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.22, 1.9),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.88 })
      );
      quilt.position.set(-size3D / 2 + 2.2, 0.48, -2.2);
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.18, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
      );
      pillow.position.set(-size3D / 2 + 2.2, 0.5, -3.45);
      this.envGroup.add(bedFrame, quilt, pillow);

      // Bookcase & Workbench on East side
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.4, 2.8), this.mats.woodPlank);
      shelf.position.set(size3D / 2 - 1.5, 1.2, -2.4);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.4), this.mats.woodPlank);
      desk.position.set(size3D / 2 - 2.0, 0.42, 1.6);
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      lantern.position.set(size3D / 2 - 2.0, 1.05, 1.6);
      this.envGroup.add(shelf, desk, lantern);
    }

    // Castle Interior Grand Hall, Throne, Corridors & Secret Eastern Passage
    if (room.id === 'castle_interior') {
      const carpetMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 });
      const goldMat = this.mats.goldMetal;
      const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, size3D - 8), carpetMat);
      carpet.rotation.x = -Math.PI / 2;
      carpet.position.set(0, 0.03, 0);
      this.envGroup.add(carpet);

      // Gold carpet trim & throne dais
      const throneDais = new THREE.Mesh(new THREE.BoxGeometry(8, 0.45, 5), this.mats.stoneDark);
      throneDais.position.set(0, 0.22, -10.5);
      const throne = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 1.6), goldMat);
      throne.position.set(0, 1.8, -11.8);
      this.envGroup.add(throneDais, throne);

      // Corridor colonnade pillars
      for (const z of [-10, -4, 2, 8, 14]) {
        for (const x of [-4.2, 4.2]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 4.2, 8), this.mats.stoneLight);
          col.position.set(x, 2.1, z);
          col.castShadow = true;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), goldMat);
          cap.position.set(x, 4.2, z);
          this.envGroup.add(col, cap);
        }
      }

      // Secret corridor partition wall (gap at north-east leads to hidden treasure chest!)
      const secretWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.6, 22), this.mats.stoneDark);
      secretWall.position.set(11, 1.8, 4);
      secretWall.castShadow = true;
      const secretHint = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), this.mats.createOreCrystalMaterial('#facc15', 1.2));
      secretHint.position.set(11, 2.4, -7.8);
      this.envGroup.add(secretWall, secretHint);
    }

    // Cosmic Void Dimension (Level 100+) starry obelisks & astral ring
    if (room.id === 'cosmic_void') {
      const astralMat = this.mats.createOreCrystalMaterial('#e879f9', 1.35);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(9, 0.25, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xc084fc })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.12, -2);
      this.envGroup.add(ring);

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ob = new THREE.Mesh(new THREE.ConeGeometry(0.75, 5.2, 5), this.mats.stoneDark);
        ob.position.set(Math.cos(a) * 14, 2.6, Math.sin(a) * 14);
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), astralMat);
        star.position.set(Math.cos(a) * 14, 5.8, Math.sin(a) * 14);
        this.envGroup.add(ob, star);
      }
    }

    // Hazards (lava pools, fire vents, spike traps, ice sheets)
    for (const h of room.hazards || []) {
      const [hx, hz] = toWorld3D(h.x + h.width / 2, h.y + h.height / 2, halfPx);
      const hw = h.width * PX_TO_3D;
      const hd = h.height * PX_TO_3D;

      if (h.type === 'lava' || h.type === 'fire_vent') {
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(hw, hd), this.mats.lavaPool);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(hx, 0.04, hz);
        this.envGroup.add(pool);
      } else if (h.type === 'spike_trap') {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(hw, 0.08, hd), this.mats.stoneDark);
        pad.position.set(hx, 0.04, hz);
        this.envGroup.add(pad);
        const spikesX = Math.max(2, Math.floor(hw / 1.1));
        const spikesZ = Math.max(2, Math.floor(hd / 1.1));
        for (let ix = 0; ix < spikesX; ix++) {
          for (let iz = 0; iz < spikesZ; iz++) {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 4), this.mats.ironMetal);
            spike.position.set(
              hx - hw / 2 + 0.55 + (ix / spikesX) * (hw - 0.55),
              0.32,
              hz - hd / 2 + 0.55 + (iz / spikesZ) * (hd - 0.55)
            );
            this.envGroup.add(spike);
          }
        }
      } else if (h.type === 'darkness') {
        const mist = new THREE.Mesh(
          new THREE.PlaneGeometry(hw, hd),
          new THREE.MeshBasicMaterial({ color: 0x3b0764, transparent: true, opacity: 0.48, depthWrite: false })
        );
        mist.rotation.x = -Math.PI / 2;
        mist.position.set(hx, 0.05, hz);
        this.envGroup.add(mist);
      }
    }

    // Exit portal back to overworld
    const [ex, ez] = toWorld3D(room.exitPortal.x, room.exitPortal.y, halfPx);
    const exitPv = buildPortalArch(
      {
        id: 'overworld',
        name: 'Salida',
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        color: '#22c55e',
        theme: '',
        difficulty: '',
        icon: '',
        bossName: '',
      },
      this.mats,
      this.textures
    );
    exitPv.group.position.set(ex, 0, ez);
    this.envGroup.add(exitPv.group);
    this.exitPortalMesh = exitPv.group;
    this.portalVisuals.push(exitPv);

    // Underground & Imagination ore veins
    for (const ov of world.oreVeins) {
      const [ox, oz] = toWorld3D(ov.x, ov.y, halfPx);
      const vis = buildOreVeinModel(ov.data, this.mats);
      vis.position.set(ox, 0, oz);
      this.propsGroup.add(vis);
      this.oreVisuals.set(ov.data.id, vis);
    }

    // Dungeon treasure chests (Floor 5 boss chests & Imagination chest)
    for (const c of world.chests) {
      const [cx, cz] = toWorld3D(c.x, c.y, halfPx);
      const cv = buildChestModel(this.mats);
      cv.group.position.set(cx, 0, cz);
      this.propsGroup.add(cv.group);
      this.chestVisuals.set(c.data.id, cv);
    }

    // Descending staircase to next floor (or final Subterranean Boss)
    if (room.staircaseDown) {
      const [sx, sz] = toWorld3D(room.staircaseDown.x, room.staircaseDown.y, halfPx);
      const sv = buildStaircaseModel(room.staircaseDown.leadsToSubterraneanBoss ? '#c084fc' : room.accentColor, this.mats);
      sv.group.position.set(sx, 0, sz);
      this.envGroup.add(sv.group);
      this.stairRing = sv.ring;
    }

    // Realm NPCs (e.g., Old Wizard & Fallen Hero in Imagination Realm)
    world.npcs.forEach((npc, idx) => {
      const [nx, nz] = toWorld3D(npc.x, npc.y, halfPx);
      const nv = buildNpcModel(npc, this.mats);
      nv.group.position.set(nx, 0, nz);
      nv.group.rotation.y = Math.atan2(-nx, -nz);
      this.propsGroup.add(nv.group);
      this.npcVisuals.push({
        body: nv.body,
        halo: nv.halo,
        isSpirit: npc.kind === 'fallen_hero',
        phase: idx * 1.4,
      });
    });
  }

  public syncAndRender(
    dt: number,
    gameState: GameMode,
    world: WorldManager,
    player: Player,
    enemies: Enemy[],
    pickups: PickupItem[],
    projectiles: Projectile[],
    particles: ParticlePool,
    floatingTexts: FloatingText[],
    cameraTrauma: number,
    activeEvent: WorldEventState | null = null,
    tutorialTarget: { x: number; y: number } | null = null,
    bossTelegraphs: BossTelegraph[] = [],
    weather?: WeatherState,
    openBaseDoorIds?: Set<string>
  ) {
    if (this.contextLost) return;
    this.timeAccum += dt;
    if (!Number.isFinite(player.x) || !Number.isFinite(player.y)) {
      player.x = 720;
      player.y = 720;
    }
    const expectedKey = `${world.currentDungeonId}_${world.currentFloor}_${world.currentDungeonRoom?.id ?? world.currentRegionalBlueprint?.zoneId ?? 'ow'}`;
    if (expectedKey !== this.builtDungeonKey) {
      this.rebuildEnvironment(world);
    }

    const halfPx = this.getWorldHalfPx(world);
    this.lastHalfPx = halfPx;
    if (world.currentDungeonId === 'infernal_lands') {
      this.syncInfernalChunks(world, halfPx);
    } else if (world.currentDungeonId === 'overworld') {
      this.syncShyChunks(world, halfPx);
      this.syncWorldEventVisual(activeEvent, halfPx);
    } else if (world.currentDungeonId === 'survival_base') {
      this.syncWorldEventVisual(null, halfPx);
      this.syncBaseStructures(
        player.stats.baseStructures || [],
        halfPx,
        (player as any).buildGhost || null,
        openBaseDoorIds,
        dt
      );
    } else if (world.currentDungeonId === 'regional_zone') {
      this.syncWorldEventVisual(null, halfPx);
      this.syncRaiderWalls(world.activeRaiderWalls, halfPx);
    } else {
      this.syncWorldEventVisual(null, halfPx);
    }

    // 1. Update Sky, Fog & Day/Night / Subterranean Lighting
    this.updateLighting(world, player, halfPx);

    // 1b. Render 3D Boss Attack Telegraphs (expanding dodge rings/circles on ground)
    for (let i = 0; i < this.telegraphPool.length; i++) {
      const slot = this.telegraphPool[i];
      const tg = bossTelegraphs[i];
      if (!tg) {
        slot.group.visible = false;
        continue;
      }
      slot.group.visible = true;
      const [tx, tz] = toWorld3D(tg.x, tg.y, halfPx);
      const r3d = Math.max(0.6, tg.radius * PX_TO_3D);
      const progress = Math.max(0.05, Math.min(1, tg.elapsed / Math.max(0.05, tg.duration)));
      slot.group.position.set(tx, 0.08, tz);
      slot.outer.scale.set(r3d, 1, r3d);
      slot.fill.scale.set(r3d * progress, 1, r3d * progress);
      slot.outerMat.color.set(tg.color || '#ef4444');
      slot.fillMat.color.set(tg.color || '#ef4444');
      slot.outerMat.opacity = 0.55 + Math.sin(this.timeAccum * 18) * 0.25 + progress * 0.2;
      slot.fillMat.opacity = tg.kind === 'ring' ? 0.18 + progress * 0.28 : 0.16 + progress * 0.34;
    }

    // 1c. Animate 3D Dynamic Weather Particles (rain / storm / snow / volcanic ember ash)
    if (this.weatherPoints && this.weatherPositions) {
      if (!weather || weather.kind === 'clear') {
        this.weatherPoints.visible = false;
      } else {
        this.weatherPoints.visible = true;
        const [wx0, wz0] = toWorld3D(player.x, player.y, halfPx);
        this.weatherPoints.position.set(wx0, 0, wz0);
        const mat = this.weatherPoints.material as THREE.PointsMaterial;
        const isRain = weather.kind === 'rain' || weather.kind === 'storm';
        const isSnow = weather.kind === 'snow';
        if (isRain) {
          mat.color.set(weather.kind === 'storm' ? '#a5b4fc' : '#7dd3fc');
          mat.size = 0.22;
          mat.opacity = 0.65;
        } else if (isSnow) {
          mat.color.set('#e0f2fe');
          mat.size = 0.28;
          mat.opacity = 0.85;
        } else {
          mat.color.set('#fb923c');
          mat.size = 0.26;
          mat.opacity = 0.8;
        }
        const pos = this.weatherPositions;
        const speedY = isRain ? -15.5 : isSnow ? -2.6 : 2.1;
        const driftX = isRain ? -3.2 : isSnow ? Math.sin(this.timeAccum * 1.4) * 1.4 : Math.sin(this.timeAccum * 2.2) * 1.6;
        for (let i = 0; i < this.weatherCount; i++) {
          const idx = i * 3;
          pos[idx] += driftX * dt;
          pos[idx + 1] += speedY * dt;
          if (pos[idx + 1] < 0) pos[idx + 1] = 14;
          else if (pos[idx + 1] > 14) pos[idx + 1] = 0;
          if (pos[idx] < -16) pos[idx] += 32;
          else if (pos[idx] > 16) pos[idx] -= 32;
        }
        (this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;

        if (weather.lightningFlash > 0.05) {
          this.hemiLight.intensity += weather.lightningFlash * 1.1;
          this.sunLight.intensity += weather.lightningFlash * 0.9;
        }
      }
    }

    // 2. Animate environment landmarks
    this.textures.water.offset.x += dt * 0.08;
    this.textures.water.offset.y += dt * 0.04;
    this.textures.lavaPool.offset.x += dt * 0.06;
    this.textures.lavaPool.offset.y += dt * 0.05;

    if (this.forgeAnim) {
      const flicker = 1 + Math.sin(this.timeAccum * 13) * 0.14 + Math.cos(this.timeAccum * 19) * 0.09;
      this.forgeAnim.flameOuter.scale.set(flicker, 0.9 + flicker * 0.18, flicker);
      this.forgeAnim.flameCore.scale.set(0.9 + flicker * 0.1, flicker * 1.08, 0.9 + flicker * 0.1);
      this.forgeAnim.fireLight.intensity = 12 + flicker * 5.5;
    }

    if (this.lilyPads) {
      this.lilyPads.position.y = Math.sin(this.timeAccum * 1.8) * 0.02;
    }

    for (const pv of this.portalVisuals) {
      const isLocked =
        pv.id && pv.id !== 'overworld'
          ? !checkPortalAccess(pv.id as any, player.stats.level).allowed
          : false;
      pv.swirl.rotation.z += dt * (isLocked ? 0.35 : 1.55);
      pv.ring.rotation.z -= dt * (isLocked ? 0.25 : 1.0);
      if (pv.lockSeal) {
        pv.lockSeal.visible = isLocked;
        if (isLocked) {
          const pulse = 0.96 + Math.sin(this.timeAccum * 4) * 0.05;
          pv.lockSeal.scale.set(pulse, pulse, 1);
          pv.beaconLight.intensity = 1.6;
        } else {
          pv.beaconLight.intensity = 5.5;
        }
      }
    }

    if (this.stairRing) {
      this.stairRing.rotation.z += dt * 1.25;
      const sc = 0.95 + Math.sin(this.timeAccum * 3.5) * 0.06;
      this.stairRing.scale.set(sc, sc, 1);
    }

    for (const nv of this.npcVisuals) {
      nv.body.position.y = nv.isSpirit
        ? 0.22 + Math.sin(this.timeAccum * 2.4 + nv.phase) * 0.14
        : Math.sin(this.timeAccum * 1.8 + nv.phase) * 0.04;
      nv.halo.rotation.z += dt * 0.85;
    }

    // 3. Sync Trees
    for (const t of world.trees) {
      const vis = this.treeVisuals.get(t.data.id);
      if (!vis) continue;
      vis.canopy.visible = !t.isFelled;
      vis.stump.visible = t.isFelled;
      if (!t.isFelled && t.data.shakeTime > 0) {
        vis.canopy.rotation.z = Math.sin(t.data.shakeTime * 48) * 0.12;
      } else {
        vis.canopy.rotation.z = 0;
      }
    }

    // 4. Sync Ore Veins
    for (const ov of world.oreVeins) {
      const vis = this.oreVisuals.get(ov.data.id);
      if (!vis) continue;
      vis.visible = !ov.isMined;
    }

    // 5. Sync Chests (smooth hinged lid opening!)
    for (const c of world.chests) {
      const cv = this.chestVisuals.get(c.data.id);
      if (!cv) continue;
      const targetAngle = c.isOpen ? -Math.PI * 0.68 : 0;
      cv.lidPivot.rotation.x = THREE.MathUtils.damp(cv.lidPivot.rotation.x, targetAngle, 8, dt);
      cv.glowCore.visible = c.isOpen;
    }

    // 6. Sync Hero Player Rig
    const [plx, plz] = toWorld3D(player.x, player.y, halfPx);
    this.heroRig.root.position.set(plx, 0, plz);
    // Align forward (+Z) with 2D facingAngle (cos(a)=X, sin(a)=Z)
    this.heroRig.root.rotation.y = Math.atan2(Math.cos(player.facingAngle), Math.sin(player.facingAngle));
    this.heroRig.updateAppearance(player.stats.appearance, player.stats.playerClass);
    const equippedArmor = player.stats.equippedArmorId
      ? ARMORS_DATABASE.find((a) => a.id === player.stats.equippedArmorId) || null
      : null;
    this.heroRig.updateArmor(equippedArmor);
    this.heroRig.updateArmorSet?.(getEquippedArmorPieces(player.stats));
    this.heroRig.updateWeapon(player.activeTool, player.currentSword, player.currentAxe, player.currentPickaxe);

    const speed = Math.hypot(player.vx, player.vy);
    const isMoving = speed > 8;
    const walkSin = Math.sin(player.walkProgress * 12);
    this.heroRig.leftLeg.rotation.x = isMoving ? walkSin * 0.65 : THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, 0, 10, dt);
    this.heroRig.rightLeg.rotation.x = isMoving ? -walkSin * 0.65 : THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, 0, 10, dt);
    this.heroRig.leftArm.rotation.x = isMoving ? -walkSin * 0.55 : THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, 0, 10, dt);
    this.heroRig.bodyGroup.position.y = isMoving ? Math.abs(Math.sin(player.walkProgress * 12)) * 0.1 : Math.sin(this.timeAccum * 2.5) * 0.025;

    // Weapon swing & whirlwind animations
    const isMageStaff = player.stats.playerClass === 'mage' && player.activeTool === 'sword';
    if (player.isWhirlwind) {
      this.heroRig.bodyGroup.rotation.y = player.whirlwindProgress * Math.PI * 8;
      this.heroRig.rightArm.rotation.x = -Math.PI / 2;
      this.heroRig.rightArm.rotation.z = -0.5;
      this.heroRig.weaponMount.rotation.x = Math.PI / 2 - 0.12;
      this.heroRig.whirlwindRing.visible = true;
      this.heroRig.whirlwindRing.rotation.z += dt * 16;
      this.heroRig.slashArc.visible = false;
    } else if (player.isSwinging) {
      this.heroRig.bodyGroup.rotation.y = 0;
      const p = player.swingProgress;
      this.heroRig.rightArm.rotation.x = -1.6 + Math.sin(p * Math.PI) * 0.5;
      this.heroRig.rightArm.rotation.z = -1.2 + p * 2.5;
      this.heroRig.weaponMount.rotation.x = Math.PI / 2 - 0.18;
      this.heroRig.slashArc.visible = true;
      this.heroRig.slashArc.rotation.z = -0.8 + p * 1.4;
      (this.heroRig.slashArc.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.9;
      this.heroRig.whirlwindRing.visible = false;
    } else {
      this.heroRig.bodyGroup.rotation.y = 0;
      this.heroRig.rightArm.rotation.x = isMageStaff
        ? (isMoving ? walkSin * 0.16 - 0.2 : -0.18)
        : (isMoving ? walkSin * 0.36 - 0.2 : -0.18);
      this.heroRig.rightArm.rotation.z = isMageStaff ? -0.16 : -0.1;
      this.heroRig.weaponMount.rotation.x = isMageStaff ? 0.22 : Math.PI / 2 - 0.24;
      this.heroRig.weaponMount.rotation.z = isMageStaff ? 0.1 : 0.08;
      this.heroRig.slashArc.visible = false;
      this.heroRig.whirlwindRing.visible = false;
    }

    this.heroRig.iceShieldMesh.visible = player.stats.iceShieldTimer > 0;
    if (this.heroRig.iceShieldMesh.visible) {
      this.heroRig.iceShieldMesh.rotation.y += dt * 1.2;
    }
    this.heroRig.poisonAura.visible = player.stats.poisonTimer > 0;

    // 7. Sync Pet Companion
    if (player.stats.activePet !== this.activePetType) {
      if (this.petVisual) {
        this.dynamicGroup.remove(this.petVisual);
        this.petVisual = null;
      }
      this.activePetType = player.stats.activePet;
      if (this.activePetType) {
        this.petVisual = buildPetModel(this.activePetType, this.mats);
        this.dynamicGroup.add(this.petVisual);
      }
    }
    if (this.petVisual) {
      const [ptx, ptz] = toWorld3D(player.petX, player.petY, halfPx);
      const bob = this.activePetType === 'fairy' ? 0.95 + Math.sin(this.timeAccum * 4) * 0.22 : 0;
      this.petVisual.position.set(ptx, bob, ptz);
      this.petVisual.rotation.y = this.heroRig.root.rotation.y;
    }

    // 8. Sync Enemies
    const liveEnemyIds = new Set<number>();
    for (const e of enemies) {
      liveEnemyIds.add(e.id);
      let vis = this.enemyVisuals.get(e.id);
      if (!vis) {
        vis = buildEnemyModel(e.config, this.mats);
        this.dynamicGroup.add(vis);
        this.enemyVisuals.set(e.id, vis);
      }
      const [ex, ez] = toWorld3D(e.x, e.y, halfPx);
      vis.position.set(ex, 0, ez);
      vis.rotation.y = Math.atan2(Math.cos(e.facingAngle), Math.sin(e.facingAngle));

      const body = vis.getObjectByName('body');
      if (body) {
        if (e.isDead) {
          const t = Math.min(1, e.deathTimer / 0.45);
          body.rotation.x = t * (Math.PI / 2);
          vis.scale.setScalar(Math.max(0.01, (1 - t) * (e.config.isBoss ? 1.4 : 1.0)));
        } else {
          const isWindingUp =
            e.telegraphTimer > 0 ||
            (!e.config.isPassiveAnimal && e.attackCooldown > 0 && e.attackCooldown < 0.22 && !e.config.isBoss);
          const phasePulse = e.config.isBoss && e.phase >= 2 ? 1 + Math.sin(this.timeAccum * 6) * 0.03 * (e.phase - 1) : 1;
          const hurtRecoil = e.hurtTimer > 0 ? 0.14 : 0;
          body.position.y = Math.abs(Math.sin(e.hopTimer)) * 0.14 + hurtRecoil;
          body.rotation.x = isWindingUp ? 0.24 : e.hurtTimer > 0 ? -0.18 : 0;
          const scaleXZ = (e.hurtTimer > 0 ? 1.18 : isWindingUp ? 1.07 : 1.0) * phasePulse;
          const scaleY = (e.hurtTimer > 0 ? 0.85 : isWindingUp ? 0.94 : 1.0) * phasePulse;
          body.scale.set(scaleXZ, scaleY, scaleXZ);
          const lWing = body.getObjectByName('leftWing');
          const rWing = body.getObjectByName('rightWing');
          if (lWing && rWing) {
            const flap = Math.sin(this.timeAccum * (isWindingUp ? 11 : 6.5) + e.id) * 0.48;
            lWing.rotation.z = flap;
            rWing.rotation.z = -flap;
          }
        }
      }
    }
    for (const [id, vis] of this.enemyVisuals) {
      if (!liveEnemyIds.has(id)) {
        this.dynamicGroup.remove(vis);
        this.enemyVisuals.delete(id);
      }
    }

    // 9. Sync Pickups
    const livePickupIds = new Set<number>();
    for (const p of pickups) {
      livePickupIds.add(p.id);
      let vis = this.pickupVisuals.get(p.id);
      if (!vis) {
        vis = buildPickupModel(p.type, this.mats);
        this.dynamicGroup.add(vis);
        this.pickupVisuals.set(p.id, vis);
      }
      const [px, pz] = toWorld3D(p.x, p.y, halfPx);
      vis.position.set(px, 0, pz);
      const inner = vis.getObjectByName('item');
      if (inner) {
        inner.position.y = 0.42 + Math.sin(p.floatOffset) * 0.14;
        inner.rotation.y += dt * 2.6;
      }
    }
    for (const [id, vis] of this.pickupVisuals) {
      if (!livePickupIds.has(id)) {
        this.dynamicGroup.remove(vis);
        this.pickupVisuals.delete(id);
      }
    }

    // 10. Sync Projectiles (outer translucent shell + radiant inner core)
    const liveProjIds = new Set<number>();
    for (const pr of projectiles) {
      liveProjIds.add(pr.id);
      let g = this.projVisuals.get(pr.id);
      if (!g) {
        g = new THREE.Group();
        const outerMat = new THREE.MeshBasicMaterial({
          color: pr.color,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
        const outer = new THREE.Mesh(this.projGeo, outerMat);
        const coreColor = pr.fromPlayer ? 0xfef08a : 0xffffff;
        const coreMat = new THREE.MeshBasicMaterial({ color: coreColor });
        const core = new THREE.Mesh(this.projCoreGeo, coreMat);
        g.add(outer, core);
        this.dynamicGroup.add(g);
        this.projVisuals.set(pr.id, g);
      }
      const [px, pz] = toWorld3D(pr.x, pr.y, halfPx);
      g.position.set(px, pr.isMeteor ? 1.8 : 0.9, pz);
      const pulse = 1 + Math.sin(this.timeAccum * 18 + pr.id * 5) * 0.1;
      g.scale.setScalar(Math.max(0.2, pr.radius * PX_TO_3D * 1.2) * pulse);
    }
    for (const [id, g] of this.projVisuals) {
      if (!liveProjIds.has(id)) {
        this.dynamicGroup.remove(g);
        g.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            ((child as THREE.Mesh).material as THREE.Material).dispose();
          }
        });
        this.projVisuals.delete(id);
      }
    }

    // 11. Sync Zero-GC Instanced 3D Particles
    const pool = (particles as unknown as { pool: Array<{ active: boolean; x: number; y: number; size: number; alpha: number; color: string; rotation: number }> }).pool;
    let pCount = 0;
    if (pool) {
      for (let i = 0; i < pool.length && pCount < this.maxParticles; i++) {
        const p = pool[i];
        if (!p.active || p.alpha <= 0.02) continue;
        const [wx, wz] = toWorld3D(p.x, p.y, halfPx);
        _vec3.set(wx, 0.35 + (1 - p.alpha) * 1.15, wz);
        _euler.set(p.rotation, p.rotation * 0.7, 0);
        _quat.setFromEuler(_euler);
        const s = Math.max(0.05, p.size * 0.14 * p.alpha);
        _scale.set(s, s, s);
        _mat4.compose(_vec3, _quat, _scale);
        this.particleInst.setMatrixAt(pCount, _mat4);
        _color.set(p.color);
        this.particleInst.setColorAt(pCount, _color);
        pCount++;
      }
    }
    this.particleInst.count = pCount;
    this.particleInst.instanceMatrix.needsUpdate = true;
    if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;

    // 11b. Sync subtle atmospheric fireflies / petals / embers around the player
    const isInfernal = world.currentDungeonId === 'infernal_lands' || world.currentDungeonId === 'lava' || world.currentDungeonId === 'fire';
    const isCosmic = world.currentDungeonId === 'cosmic_void' || world.currentDungeonId === 'imagination';
    const ambientCount = world.currentDungeonId === 'house_interior' ? 0 : this.maxAmbient;
    for (let i = 0; i < ambientCount; i++) {
      const seed = i * 1.73;
      const ox = Math.sin(this.timeAccum * 0.35 + seed * 3.1) * 14;
      const oz = Math.cos(this.timeAccum * 0.28 + seed * 2.3) * 14;
      const oy = 0.8 + ((Math.sin(this.timeAccum * 1.1 + seed) + 1) * 0.5) * 2.6;
      _vec3.set(plx + ox, oy, plz + oz);
      _euler.set(this.timeAccum + seed, seed, 0);
      _quat.setFromEuler(_euler);
      const s = 0.7 + Math.sin(this.timeAccum * 2.4 + seed) * 0.3;
      _scale.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scale);
      this.ambientInst.setMatrixAt(i, _mat4);
      _color.set(isInfernal ? 0xf97316 : isCosmic ? 0xe879f9 : world.isNight ? 0xfde047 : 0xfef3c7);
      this.ambientInst.setColorAt(i, _color);
    }
    this.ambientInst.count = ambientCount;
    this.ambientInst.instanceMatrix.needsUpdate = true;
    if (this.ambientInst.instanceColor) this.ambientInst.instanceColor.needsUpdate = true;

    // 11c. Sync 3D floating tutorial directional arrow orbiting the hero
    if (gameState === 'playing' && tutorialTarget) {
      const [tx, tz] = toWorld3D(tutorialTarget.x, tutorialTarget.y, halfPx);
      const dx = tx - plx;
      const dz = tz - plz;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.4) {
        const angle = Math.atan2(dx, dz);
        const orbitDist = 1.65;
        this.tutorialArrow.position.set(
          plx + Math.sin(angle) * orbitDist,
          1.45 + Math.sin(this.timeAccum * 5.2) * 0.16,
          plz + Math.cos(angle) * orbitDist
        );
        this.tutorialArrow.rotation.set(0, angle, 0);
        this.tutorialArrow.visible = true;
      } else {
        this.tutorialArrow.visible = false;
      }
    } else {
      this.tutorialArrow.visible = false;
    }

    // 11d. Update 3D Skill Shockwaves / Frost Nova / Dash Aura VFX
    for (let i = this.activeSkillVfx.length - 1; i >= 0; i--) {
      const vfx = this.activeSkillVfx[i];
      vfx.age += dt;
      const t = Math.min(1, vfx.age / vfx.maxAge);
      const sc = THREE.MathUtils.lerp(vfx.startScale, vfx.endScale, 1 - Math.pow(1 - t, 2));
      vfx.mesh.scale.setScalar(sc);
      vfx.mesh.rotation.z += dt * vfx.spinSpeed;
      (vfx.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.85);
      if (vfx.age >= vfx.maxAge) {
        this.skillVfxGroup.remove(vfx.mesh);
        vfx.mesh.geometry.dispose();
        (vfx.mesh.material as THREE.Material).dispose();
        this.activeSkillVfx.splice(i, 1);
      }
    }

    // 12. Update Camera (Title Flyover vs Smooth Gameplay Follow)
    this.updateCamera(dt, gameState, plx, plz, cameraTrauma);

    // 12b. NaN guards on camera, fog and exposure before WebGL draw
    if (!Number.isFinite(this.renderer.toneMappingExposure) || this.renderer.toneMappingExposure <= 0) {
      this.renderer.toneMappingExposure = 1.0;
    }
    if (this.scene.fog instanceof THREE.FogExp2 && !Number.isFinite(this.scene.fog.density)) {
      this.scene.fog.density = 0.013;
    }
    if (!Number.isFinite(this.camera.position.x) || !Number.isFinite(this.camera.position.y) || !Number.isFinite(this.camera.position.z)) {
      this.camPos.set(plx, 14, plz + 15);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(plx, 0.85, plz);
    }

    // 13. Render WebGL frame safely
    try {
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      console.error('[Scene3D] render error', err);
      this.builtDungeonKey = '';
    }

    // 14. Project Floating Combat Text Labels
    this.updateFloatingTexts(floatingTexts, halfPx);
  }

  private syncWorldEventVisual(evt: WorldEventState | null, halfPx: number) {
    const key = evt && !evt.completed ? `${evt.id}_${evt.kind}` : '';
    if (key === this.activeEventKey) {
      if (this.eventGroup) {
        const ring = this.eventGroup.getObjectByName('ring');
        if (ring) ring.rotation.z += 0.03;
      }
      return;
    }
    if (this.eventGroup) {
      this.propsGroup.remove(this.eventGroup);
      this.eventGroup = null;
    }
    this.activeEventKey = key;
    if (!evt || evt.completed) return;

    const g = new THREE.Group();
    const [ex, ez] = toWorld3D(evt.x, evt.y, halfPx);
    g.position.set(ex, 0, ez);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.08, 8, 32),
      new THREE.MeshBasicMaterial({ color: evt.color })
    );
    ring.name = 'ring';
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    if (evt.kind === 'rescue') {
      // Captive villager figure + distress crystal beacon above
      const tunic = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.42), new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.7 }));
      tunic.position.y = 0.78;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.46), new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.75 }));
      head.position.y = 1.44;
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), this.mats.createOreCrystalMaterial('#fb7185', 1.25));
      beacon.position.y = 2.45;
      g.add(tunic, head, beacon);
    } else if (evt.kind === 'meteor') {
      const crater = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.25, 10), this.mats.stoneDark);
      crater.position.y = 0.12;
      const crystal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), this.mats.createOreCrystalMaterial('#c084fc', 1.35));
      crystal.position.y = 0.9;
      g.add(crater, crystal);
    } else if (evt.kind === 'caravan') {
      const wagon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.4), this.mats.woodPlank);
      wagon.position.y = 0.75;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.0, 8, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }));
      top.rotation.z = Math.PI / 2;
      top.position.y = 1.32;
      g.add(wagon, top);
    } else {
      const flag = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), this.mats.ironMetal);
      flag.position.y = 1.3;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), this.mats.createOreCrystalMaterial('#38bdf8', 1.2));
      gem.position.y = 2.75;
      g.add(flag, gem);
    }

    this.propsGroup.add(g);
    this.eventGroup = g;
  }

  private updateLighting(world: WorldManager, player: Player, halfPx: number) {
    const [plx, plz] = toWorld3D(player.x, player.y, halfPx);
    this.playerTorch.position.set(plx, 2.5, plz);

    // Ensure survival_base torch lights are disabled outside base
    if (world.currentDungeonId !== 'survival_base') {
      for (const l of this.baseTorchLights) {
        l.visible = false;
        l.intensity = 0;
      }
    }

    if (world.currentDungeonId === 'overworld') {
      const t = world.dayTime;
      let sunIntensity = 1.75;
      let hemiIntensity = 0.68;
      let fogDensity = 0.013;

      if (t >= 0.45 && t < 0.6) {
        const k = (t - 0.45) / 0.15;
        _skyCurr.lerpColors(_skyDay, _skySunset, k);
        this.sunLight.color.lerpColors(_sunDay, _sunSunset, k);
        sunIntensity = THREE.MathUtils.lerp(1.75, 1.25, k);
        hemiIntensity = THREE.MathUtils.lerp(0.68, 0.48, k);
      } else if (t >= 0.6 && t < 0.9) {
        const k = Math.min(1, (t - 0.6) / 0.12);
        _skyCurr.lerpColors(_skySunset, _skyNight, k);
        this.sunLight.color.lerpColors(_sunSunset, _sunNight, k);
        sunIntensity = THREE.MathUtils.lerp(1.25, 0.62, k);
        hemiIntensity = THREE.MathUtils.lerp(0.48, 0.32, k);
        fogDensity = 0.018;
      } else if (t >= 0.9) {
        const k = (t - 0.9) / 0.1;
        _skyCurr.lerpColors(_skyNight, _skyDay, k);
        this.sunLight.color.lerpColors(_sunNight, _sunDay, k);
        sunIntensity = THREE.MathUtils.lerp(0.62, 1.75, k);
        hemiIntensity = THREE.MathUtils.lerp(0.32, 0.68, k);
      } else {
        _skyCurr.copy(_skyDay);
        this.sunLight.color.copy(_sunDay);
      }

      (this.scene.background as THREE.Color).copy(_skyCurr);
      (this.scene.fog as THREE.FogExp2).color.copy(_skyCurr);
      (this.scene.fog as THREE.FogExp2).density = fogDensity;
      this.sunLight.intensity = sunIntensity;
      this.hemiLight.intensity = hemiIntensity;
      this.playerTorch.intensity = world.isNight ? 9 : 0;

      // Sun arc across sky anchored on player
      const sunAngle = t * Math.PI * 2;
      this.sunLight.position.set(plx + Math.cos(sunAngle) * 20, 26, plz + 15);
      this.sunLight.target.position.set(plx, 0, plz);
      this.sunLight.target.updateMatrixWorld();
    } else if (world.currentDungeonId === 'infernal_lands') {
      const fogScale = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].fogDensityScale;
      const bg = new THREE.Color('#230c0a');
      (this.scene.background as THREE.Color).copy(bg);
      (this.scene.fog as THREE.FogExp2).color.copy(bg);
      (this.scene.fog as THREE.FogExp2).density = 0.017 * fogScale;
      this.sunLight.color.set('#ff8f52');
      this.sunLight.intensity = 1.25;
      this.hemiLight.color.set('#ff7b3b');
      this.hemiLight.groundColor.set('#2b0d0a');
      this.hemiLight.intensity = 0.62;
      this.playerTorch.color.set('#ffae42');
      this.playerTorch.intensity = 14;
      this.playerTorch.distance = 24;
      this.sunLight.position.set(plx + 14, 22, plz + 12);
      this.sunLight.target.position.set(plx, 0, plz);
      this.sunLight.target.updateMatrixWorld();
    } else if (world.currentDungeonId === 'survival_base') {
      const t = world.dayTime;
      const fogScale = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].fogDensityScale;
      let sunIntensity = 1.82;
      let hemiIntensity = 0.72;
      let fogDensity = 0.011;
      let firePower = 0;

      if (t >= 0.45 && t < 0.6) {
        const k = (t - 0.45) / 0.15;
        _skyCurr.lerpColors(_skyDay, _skySunset, k);
        this.sunLight.color.lerpColors(_sunDay, _sunSunset, k);
        sunIntensity = THREE.MathUtils.lerp(1.82, 1.18, k);
        hemiIntensity = THREE.MathUtils.lerp(0.72, 0.48, k);
        fogDensity = THREE.MathUtils.lerp(0.011, 0.014, k);
        firePower = k * 0.8;
      } else if (t >= 0.6 && t < 0.9) {
        const k = Math.min(1, (t - 0.6) / 0.12);
        _skyCurr.lerpColors(_skySunset, _skyNight, k);
        this.sunLight.color.lerpColors(_sunSunset, _sunNight, k);
        sunIntensity = THREE.MathUtils.lerp(1.18, 0.54, k);
        hemiIntensity = THREE.MathUtils.lerp(0.48, 0.32, k);
        fogDensity = 0.017;
        firePower = 1.0;
      } else if (t >= 0.9) {
        const k = (t - 0.9) / 0.1;
        _skyCurr.lerpColors(_skyNight, _skyDay, k);
        this.sunLight.color.lerpColors(_sunNight, _sunDay, k);
        sunIntensity = THREE.MathUtils.lerp(0.54, 1.82, k);
        hemiIntensity = THREE.MathUtils.lerp(0.32, 0.72, k);
        fogDensity = THREE.MathUtils.lerp(0.017, 0.011, k);
        firePower = 1.0 - k;
      } else {
        _skyCurr.copy(_skyDay);
        this.sunLight.color.set('#fff3d1');
      }

      (this.scene.background as THREE.Color).copy(_skyCurr);
      (this.scene.fog as THREE.FogExp2).color.copy(_skyCurr);
      (this.scene.fog as THREE.FogExp2).density = fogDensity * fogScale;
      this.sunLight.intensity = sunIntensity;
      this.hemiLight.intensity = hemiIntensity;
      this.playerTorch.color.set('#ffb86c');
      this.playerTorch.intensity = firePower > 0.25 ? 8.5 * firePower : 0;
      this.playerTorch.distance = 20;
      this.sunLight.position.set(plx + 18, 28, plz + 14);
      this.sunLight.target.position.set(plx, 0, plz);
      this.sunLight.target.updateMatrixWorld();

      // Update bounded 4-light torch/campfire pool using nearest placed light sources
      const lightSources = (player.stats.baseStructures || [])
        .filter((s) => s.kind === 'campfire' || s.kind === 'torch' || s.kind === 'furnace')
        .map((s) => ({ s, d: Math.hypot(s.x - player.x, s.y - player.y) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, this.baseTorchLights.length);

      for (let i = 0; i < this.baseTorchLights.length; i++) {
        const pt = this.baseTorchLights[i];
        const entry = lightSources[i];
        if (!entry || firePower < 0.08) {
          pt.visible = false;
          pt.intensity = 0;
          continue;
        }
        const [lx, lz] = toWorld3D(entry.s.x, entry.s.y, halfPx);
        const flicker = 0.88 + Math.sin(this.timeAccum * 11 + i * 2.1) * 0.12 + Math.cos(this.timeAccum * 17 + i) * 0.06;
        pt.visible = true;
        pt.position.set(lx, entry.s.kind === 'torch' ? 2.15 : 1.15, lz);
        pt.color.set(entry.s.kind === 'furnace' ? '#ff8b3d' : '#ffae42');
        pt.distance = entry.s.kind === 'campfire' ? 16 : 12;
        pt.intensity = (entry.s.kind === 'campfire' ? 14 : 9.5) * firePower * flicker;
      }
    } else if (world.currentDungeonId === 'regional_zone' && world.currentRegionalBlueprint) {
      const bp = world.currentRegionalBlueprint;
      const fogScale = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].fogDensityScale;
      const bg = new THREE.Color(bp.skyColor);
      (this.scene.background as THREE.Color).copy(bg);
      (this.scene.fog as THREE.FogExp2).color.set(bp.fogColor);
      (this.scene.fog as THREE.FogExp2).density = (bp.theme === 'mansion' || bp.theme === 'twilight' ? 0.017 : 0.013) * fogScale;
      this.sunLight.color.set(bp.ambientColor);
      this.sunLight.intensity = bp.theme === 'mansion' ? 1.05 : bp.theme === 'twilight' ? 1.25 : 1.72;
      this.hemiLight.color.set(bp.ambientColor);
      this.hemiLight.groundColor.set('#1e293b');
      this.hemiLight.intensity = bp.theme === 'mansion' ? 0.55 : 0.75;
      this.playerTorch.color.set(bp.theme === 'twilight' ? '#c084fc' : '#ffcb7d');
      this.playerTorch.intensity = bp.theme === 'mansion' || bp.theme === 'twilight' ? 12 : 0;
      this.playerTorch.distance = 22;
      this.sunLight.position.set(plx + 16, 26, plz + 14);
      this.sunLight.target.position.set(plx, 0, plz);
      this.sunLight.target.updateMatrixWorld();
    } else if (world.currentDungeonRoom) {
      const room = world.currentDungeonRoom;
      const isDarkMine = room.hasDarkness === true;
      const isDream = room.id === 'imagination';
      const isCosmic = room.id === 'cosmic_void';
      const isCastle = room.id === 'castle_interior';
      const isHouse = room.id === 'house_interior';
      const fogScale = GRAPHICS_QUALITY_PRESETS[this.graphicsQuality].fogDensityScale;
      const bg = new THREE.Color(
        isDarkMine ? '#090b10' : isCosmic ? '#070319' : isDream ? '#2e1065' : isCastle ? '#1c1512' : isHouse ? '#2b1d12' : room.bgColor
      );
      (this.scene.background as THREE.Color).copy(bg);
      (this.scene.fog as THREE.FogExp2).color.copy(bg);
      (this.scene.fog as THREE.FogExp2).density = (isDarkMine ? 0.055 : isHouse ? 0.008 : isCosmic ? 0.011 : isDream ? 0.014 : 0.017) * fogScale;

      this.sunLight.intensity = isDarkMine ? 0.25 : isCosmic ? 1.55 : isDream ? 1.45 : isCastle ? 1.4 : isHouse ? 1.5 : 1.15;
      this.hemiLight.intensity = isDarkMine ? 0.22 : isCosmic ? 0.92 : isDream ? 0.88 : isCastle ? 0.82 : isHouse ? 0.95 : 0.65;
      this.playerTorch.color.set(
        room.id === 'ice' ? 0xbae6fd : room.id === 'infernal' ? 0xd8b4fe : isCosmic ? 0xe879f9 : isCastle || isHouse ? 0xfde047 : isDream ? 0xf472b6 : 0xffcb7d
      );
      this.playerTorch.intensity = isDarkMine ? 26 : isCosmic ? 16 : isHouse ? 8 : 11;
      this.playerTorch.distance = isDarkMine ? 18 : 24;

      this.sunLight.position.set(plx + 12, 24, plz + 10);
      this.sunLight.target.position.set(plx, 0, plz);
      this.sunLight.target.updateMatrixWorld();
    }
  }

  private updateCamera(dt: number, gameState: GameMode, plx: number, plz: number, trauma: number) {
    if (gameState === 'title') {
      // Cinematic slow orbital flyover of the 3D Forge Camp diorama
      this.titleOrbitAngle += dt * 0.16;
      const radius = 14.5;
      const tx = Math.cos(this.titleOrbitAngle) * radius;
      const tz = Math.sin(this.titleOrbitAngle) * radius;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, tx, 3, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, 7.6, 3, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, tz, 3, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, 0, 3, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.5, 3, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, -0.5, 3, dt);
    } else {
      // LDoE-style elevated tilted isometric framing showing full rooms, walls & stations
      const distY = this.cameraPreset === 'close' ? 11.2 : 18.2;
      const distZ = this.cameraPreset === 'close' ? 8.8 : 12.2;
      const shakeMag = trauma * trauma * 0.65;
      const sx = shakeMag > 0.001 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
      const sy = shakeMag > 0.001 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, plx + sx, 7.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, distY + sy, 7.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, plz + distZ, 7.5, dt);

      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, plx, 9, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 0.7, 9, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, plz, 9, dt);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private updateFloatingTexts(texts: FloatingText[], halfPx: number) {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    let used = 0;

    for (let i = 0; i < texts.length && used < this.maxTextLabels; i++) {
      const ft = texts[i];
      const [wx, wz] = toWorld3D(ft.x, ft.y, halfPx);
      const lifeRatio = Math.max(0, ft.life / ft.maxLife);
      _vec3.set(wx, 2.45 + (1 - lifeRatio) * 1.1, wz);
      _vec3.project(this.camera);
      if (_vec3.z < -1 || _vec3.z > 1) continue;

      const sx = (_vec3.x * 0.5 + 0.5) * w;
      const sy = (-_vec3.y * 0.5 + 0.5) * h;
      const el = this.textPool[used++];
      el.textContent = ft.text;
      el.style.color = ft.color;
      el.style.fontSize = `${ft.isCrit ? 18 : 13}px`;
      el.style.opacity = `${lifeRatio.toFixed(2)}`;
      el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      el.style.display = 'block';
    }

    for (let i = used; i < this.maxTextLabels; i++) {
      this.textPool[i].style.display = 'none';
    }
  }

  private pendingTimerId = 0;
  private isDisposed = false;

  public scheduleNextFrame(cb: () => void): void {
    if (this.isDisposed) return;
    if (!this.isSoftware) {
      this.pendingTimerId = requestAnimationFrame(cb);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.pendingTimerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.pendingTimerId = window.setTimeout(cb, 80);
      }
    };
    this.pendingTimerId = window.setTimeout(poll, 5);
  }

  public cancelScheduledFrame(): void {
    if (this.pendingTimerId) {
      cancelAnimationFrame(this.pendingTimerId);
      clearTimeout(this.pendingTimerId);
      this.pendingTimerId = 0;
    }
  }

  public prepareRealmAssets(world: WorldManager, playerLevel: number): void {
    this.rebuildEnvironment(world);
    const halfPx = this.getWorldHalfPx(world);
    if (world.currentDungeonId === 'infernal_lands') {
      this.syncInfernalChunks(world, halfPx);
    } else if (world.currentDungeonId === 'overworld') {
      this.syncShyChunks(world, halfPx);
    }
    for (const pv of this.portalVisuals) {
      if (pv.id && pv.id !== 'overworld' && pv.lockSeal) {
        pv.lockSeal.visible = !checkPortalAccess(pv.id as any, playerLevel).allowed;
      }
    }
    if (!this.isSoftware) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore shader precompile warnings on constrained devices
      }
    }
  }

  public dispose() {
    this.isDisposed = true;
    this.cancelScheduledFrame();
    this.textures.dispose();
    this.mats.dispose();
    disposeBaseStructureCache();
    for (const vfx of this.activeSkillVfx) {
      vfx.mesh.geometry.dispose();
      (vfx.mesh.material as THREE.Material).dispose();
    }
    this.activeSkillVfx = [];
    for (const l of this.baseTorchLights) {
      this.scene.remove(l);
    }
    this.baseTorchLights = [];
    if (this.telegraphPool.length > 0) {
      this.telegraphPool[0].outer.geometry.dispose();
      this.telegraphPool[0].fill.geometry.dispose();
      for (const slot of this.telegraphPool) {
        slot.outerMat.dispose();
        slot.fillMat.dispose();
        this.skillVfxGroup.remove(slot.group);
      }
      this.telegraphPool = [];
    }
    if (this.weatherPoints) {
      this.weatherPoints.geometry.dispose();
      (this.weatherPoints.material as THREE.Material).dispose();
      this.scene.remove(this.weatherPoints);
      this.weatherPoints = null;
      this.weatherPositions = null;
    }
    for (const tex of this.loadedTexCache.values()) {
      tex.dispose();
    }
    this.loadedTexCache.clear();
    this.envMap.dispose();
    this.projGeo.dispose();
    this.projCoreGeo.dispose();
    this.particleInst.geometry.dispose();
    (this.particleInst.material as THREE.Material).dispose();
    this.ambientInst.geometry.dispose();
    (this.ambientInst.material as THREE.Material).dispose();
    this.tutorialArrow.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry.dispose();
        const m = (child as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else m.dispose();
      }
    });
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.heroRig.dispose?.();
    this.renderer.dispose();
    if (this.contextLostOverlay?.parentNode === this.container) {
      this.container.removeChild(this.contextLostOverlay);
    }
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    if (this.textLayer.parentNode === this.container) {
      this.container.removeChild(this.textLayer);
    }
  }
}

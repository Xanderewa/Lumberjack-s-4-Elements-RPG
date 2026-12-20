import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PlayerStats, QuestsState } from '../game/types';
import {
  ARMORS_DATABASE,
  ARTIFACTS_DATABASE,
  AXE_TIERS,
  CLASS_PROFILES,
  FISHING_ROD_TIERS,
  PICKAXE_TIERS,
  SWORDS_DATABASE,
  calculateDefenseReduction,
  calculatePlayerDamage,
  getAscensionTier,
} from '../game/rules';
import { getPlayerRankInfo, getTotalElementalCompleted } from '../game/quests';
import { getCosmicVoidStatus } from '../game/shyWuZar';
import { getCompanionById } from '../game/gacha';
import { HERO_SKINS, getHeroSkinById } from '../game/skins';
import { isBespokeSkinId } from '../game/three/heroSkinRigs';
import { createTextureLibrary } from '../game/three/textures';
import { createMaterialLibrary } from '../game/three/materials';
import { buildHeroRig } from '../game/three/models';
import { isSoftwareGl } from '../game/three/scene3d';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PlayerStats;
  quests: QuestsState;
  onOpenCharacterEdit: () => void;
  onOpenSettings: () => void;
  onOpenQuests: () => void;
}

const RARITY_STYLES: Record<number, { label: string; border: string; text: string; bg: string }> = {
  1: { label: 'Común', border: 'border-neutral-600', text: 'text-neutral-300', bg: 'bg-neutral-800/80' },
  2: { label: 'Poco común', border: 'border-emerald-500/80', text: 'text-emerald-300', bg: 'bg-emerald-950/70' },
  3: { label: 'Rara', border: 'border-sky-500/80', text: 'text-sky-300', bg: 'bg-sky-950/70' },
  4: { label: 'Épica', border: 'border-purple-500/80', text: 'text-purple-300', bg: 'bg-purple-950/70' },
  5: { label: 'Legendaria', border: 'border-amber-400', text: 'text-amber-300', bg: 'bg-amber-950/75' },
};

function getWeaponRarity(tier: number, isLegendary?: boolean): number {
  if (isLegendary || tier >= 10) return 5;
  if (tier >= 7) return 4;
  if (tier >= 5) return 3;
  if (tier >= 3) return 2;
  return 1;
}

const HeroShowcase3D: React.FC<{ stats: PlayerStats; previewSkinId?: string }> = ({
  stats,
  previewSkinId,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ active: false, lastX: 0, yaw: 0.25, targetYaw: 0.25 });
  const effectiveSkinId = previewSkinId || stats.appearance.skinId || 'classic';
  const isBespoke = isBespokeSkinId(effectiveSkinId);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const w = el.clientWidth || 320;
    const h = el.clientHeight || 340;
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const dragYawStart = -0.22;
    dragRef.current.yaw = dragYawStart;
    dragRef.current.targetYaw = dragYawStart;

    const camera = new THREE.PerspectiveCamera(35, w / h, 0.2, 40);
    camera.position.set(0, 1.54, isBespoke ? 6.45 : 5.85);
    camera.lookAt(0, 1.08, 0);

    const hemi = new THREE.HemisphereLight(0xf6ede0, 0x2a2420, 1.08);
    const key = new THREE.DirectionalLight(0xffe9c2, 1.9);
    key.position.set(3.8, 4.8, 4.2);
    const rim = new THREE.DirectionalLight(0x93c5fd, 1.35);
    rim.position.set(-4.2, 3.2, -3.2);
    scene.add(hemi, key, rim);

    const textures = createTextureLibrary(renderer);
    const mats = createMaterialLibrary(textures, isSoftwareGl);

    // Dark-iron medieval pedestal
    const sword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
    const armor = stats.equippedArmorId ? ARMORS_DATABASE.find((a) => a.id === stats.equippedArmorId) || null : null;
    const axe = AXE_TIERS[Math.min(stats.axeTierIndex, AXE_TIERS.length - 1)] || AXE_TIERS[0];
    const pick = PICKAXE_TIERS[Math.min(stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)] || PICKAXE_TIERS[0];
    const skinMeta = getHeroSkinById(effectiveSkinId);

    const accentHex = isBespoke
      ? skinMeta.accentColor
      : armor?.color || sword.glowColor || sword.bladeColor || '#d97706';
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.38, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.42, metalness: 0.68, flatShading: true })
    );
    base.position.y = -0.14;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.036, 8, 36),
      new THREE.MeshBasicMaterial({ color: accentHex })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.02;
    scene.add(base, ring);

    const effectiveAppearance = { ...stats.appearance, skinId: effectiveSkinId };
    const rig = buildHeroRig(effectiveAppearance, stats.playerClass, mats);
    rig.updateAppearance(effectiveAppearance, stats.playerClass);
    if (!isBespoke) {
      rig.updateArmor(armor);
    }
    // Display signature weapon cleanly without double-stacking on bespoke left-hand weapon rigs
    const showcaseTool =
      stats.playerClass === 'dwarf' ? 'pickaxe' : stats.playerClass === 'lumberjack' ? 'axe' : 'sword';
    if (!isBespoke) {
      rig.updateWeapon(showcaseTool, sword, axe, pick);
    } else if (effectiveSkinId === 'dragon_knight' || effectiveSkinId === 'viking') {
      // Greatsword is strapped diagonally on back; keep right hand free for clean turnaround silhouette
      rig.updateWeapon('sword', sword, axe, pick);
      rig.weaponMount.visible = false;
    } else {
      // necromancer / witch_shadow / elf already carry iconic left-hand lantern staff / soul-cage staff / recurve bow
      rig.weaponMount.visible = false;
    }
    rig.root.position.y = 0;
    rig.root.scale.setScalar(1.16);
    if (isBespoke) {
      const hasLeftProp = effectiveSkinId !== 'dragon_knight' && effectiveSkinId !== 'viking';
      rig.leftArm.rotation.x = hasLeftProp ? -0.12 : 0.04;
      rig.leftArm.rotation.z = hasLeftProp ? 0.22 : 0.14;
      rig.rightArm.rotation.x = 0.04;
      rig.rightArm.rotation.z = -0.14;
    } else {
      rig.leftArm.rotation.z = 0.14;
      if (stats.playerClass === 'mage') {
        rig.rightArm.rotation.x = -0.14;
        rig.rightArm.rotation.z = -0.18;
        rig.weaponMount.rotation.set(0.16, 0, 0.12);
      } else {
        rig.rightArm.rotation.x = -0.2;
        rig.rightArm.rotation.z = -0.34;
        rig.weaponMount.rotation.set(0.28, -Math.PI / 2, 0.28);
      }
    }
    scene.add(rig.root);

    let rafId = 0;
    let disposed = false;
    let lastT = performance.now();

    const draw = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      if (!dragRef.current.active) {
        dragRef.current.targetYaw += dt * 0.42;
      }
      dragRef.current.yaw = THREE.MathUtils.damp(dragRef.current.yaw, dragRef.current.targetYaw, 8, dt);
      rig.root.rotation.y = dragRef.current.yaw;
      rig.bodyGroup.position.y = Math.sin(now * 0.0028) * 0.03;
      ring.rotation.z += dt * 0.6;
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        rafId = window.setTimeout(draw, 140);
      } else {
        rafId = requestAnimationFrame(draw);
      }
    };
    draw();

    const onResize = () => {
      if (!el || disposed) return;
      const nw = el.clientWidth || 320;
      const nh = el.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      window.removeEventListener('resize', onResize);
      rig.dispose?.();
      textures.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [
    stats.appearance.skinColor,
    stats.appearance.hairColor,
    stats.appearance.shirtColor,
    stats.appearance.pantsColor,
    stats.appearance.skinId,
    effectiveSkinId,
    isBespoke,
    stats.playerClass,
    stats.equippedSwordId,
    stats.equippedArmorId,
    stats.axeTierIndex,
    stats.pickaxeTierIndex,
  ]);

  return (
    <div
      ref={mountRef}
      className="relative w-full h-full min-h-[240px] cursor-grab active:cursor-grabbing touch-none"
      onPointerDown={(e) => {
        dragRef.current.active = true;
        dragRef.current.lastX = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        dragRef.current.targetYaw += dx * 0.018;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
      title="Arrastra para girar al personaje 360°"
    />
  );
};

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  stats,
  quests,
  onOpenCharacterEdit,
  onOpenSettings,
  onOpenQuests,
}) => {
  const [previewSkinId, setPreviewSkinId] = useState<string>(stats.appearance.skinId || 'classic');

  useEffect(() => {
    if (isOpen) {
      setPreviewSkinId(stats.appearance.skinId || 'classic');
    }
  }, [isOpen, stats.appearance.skinId]);

  if (!isOpen) return null;

  const previewSkin = getHeroSkinById(previewSkinId);
  const previewIsBespoke = isBespokeSkinId(previewSkinId);
  const classProf = CLASS_PROFILES[stats.playerClass];
  const rank = getPlayerRankInfo(stats.level, quests);
  const sword = SWORDS_DATABASE.find((s) => s.id === stats.equippedSwordId) || SWORDS_DATABASE[0];
  const armor = stats.equippedArmorId ? ARMORS_DATABASE.find((a) => a.id === stats.equippedArmorId) || null : null;
  const axe = AXE_TIERS[Math.min(stats.axeTierIndex, AXE_TIERS.length - 1)] || AXE_TIERS[0];
  const pick = PICKAXE_TIERS[Math.min(stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)] || PICKAXE_TIERS[0];
  const rod = FISHING_ROD_TIERS[Math.min(stats.fishingRodTierIndex || 0, FISHING_ROD_TIERS.length - 1)] || FISHING_ROD_TIERS[0];
  const artifact = stats.equippedArtifactId ? ARTIFACTS_DATABASE[stats.equippedArtifactId] : null;
  const dmgInfo = calculatePlayerDamage(stats.equippedSwordId, stats, false, false);
  const defPct = Math.round(calculateDefenseReduction(stats) * 100);
  const elementalDone = getTotalElementalCompleted(quests);
  const rarityIdx = getWeaponRarity(sword.tier, sword.isLegendary);
  const rarity = RARITY_STYLES[rarityIdx] || RARITY_STYLES[1];
  const dungeonsClearedCount = Object.values(stats.dungeonsCleared).filter(Boolean).length;
  const ascension = getAscensionTier(stats.level);
  const cosmicStatus = getCosmicVoidStatus(stats.level);
  const companion = getCompanionById(stats.equippedCompanionId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none">
      <div className="w-full max-w-5xl max-h-[92vh] bg-neutral-950 border border-neutral-700/90 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-neutral-100">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center text-lg shrink-0 ${rarity.border} ${rarity.bg}`}>
              {classProf.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white truncate">
                  {classProf.name}
                </h2>
                <span className="text-xs text-neutral-400">·</span>
                <span className="text-xs font-semibold" style={{ color: rank.color }}>
                  {rank.title}
                </span>
                <span className="text-xs text-neutral-400">·</span>
                <span className="text-xs font-mono tabular-nums text-amber-300">Nivel {stats.level}</span>
              </div>
              <p className="text-[11px] text-neutral-400 truncate">
                Perfil de Aventurero · Arrastra al héroe para inspeccionar armadura y arma
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                onClose();
                onOpenCharacterEdit();
              }}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-100 cursor-pointer whitespace-nowrap"
            >
              Atributos y Aspecto
            </button>
            <button
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-100 cursor-pointer whitespace-nowrap"
            >
              Ajustes
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center text-sm font-bold cursor-pointer"
              aria-label="Cerrar Perfil"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Landscape 2-Column Gacha RPG Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch overflow-y-auto flex-1">
          {/* Left: 3D Equipped Character Stage + Interactive 10-Skin Selector */}
          <div className="md:col-span-5 relative flex flex-col justify-between bg-gradient-to-b from-stone-900 via-stone-950 to-neutral-950 border-b md:border-b-0 md:border-r border-amber-900/40 min-h-[300px]">
            <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between pointer-events-none z-10 text-xs">
              <div className="min-w-0">
                <span className="font-serif font-bold text-amber-200 block truncate">
                  {previewSkin.name}
                </span>
                <span className="text-[10px] text-stone-400">
                  {previewSkin.role} {previewIsBespoke ? '· 3D Angular' : ''}
                </span>
              </div>
              <span className="font-mono tabular-nums text-amber-400 text-[11px] shrink-0">
                {'★'.repeat(rarityIdx)}
              </span>
            </div>

            <div className="flex-1 w-full h-[250px] md:h-auto">
              <HeroShowcase3D stats={stats} previewSkinId={previewSkinId} />
            </div>

            {/* Interactive 3D skin turnaround selector */}
            <div className="px-2.5 py-2 border-t border-amber-900/35 bg-stone-950/90 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px] text-stone-400 uppercase tracking-wider font-semibold">
                <span>Vista previa 3D (10 Skins)</span>
                <span className="text-amber-400/90 font-mono">Arrastra 360°</span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {HERO_SKINS.map((sk) => {
                  const active = previewSkinId === sk.id;
                  const bespoke = isBespokeSkinId(sk.id);
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => setPreviewSkinId(sk.id)}
                      title={`${sk.name} · ${sk.role}${bespoke ? ' (Nuevo 3D Angular)' : ''}`}
                      className={`relative w-8 h-8 rounded-md overflow-hidden border shrink-0 bg-stone-950 cursor-pointer transition-transform ${
                        active ? 'scale-105 border-amber-400 ring-1 ring-amber-400/60' : bespoke ? 'border-amber-700/70 opacity-90 hover:opacity-100' : 'border-stone-700 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={sk.portraitUrl}
                        alt={sk.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Key Combat Readout */}
            <div className="px-4 py-2.5 border-t border-stone-800/80 grid grid-cols-3 gap-2 text-center bg-stone-900/80">
              <div>
                <div className="text-[10px] text-stone-400">Ataque Base</div>
                <div className="text-sm font-mono font-bold tabular-nums text-orange-300">{dmgInfo.damage}</div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-400">Defensa</div>
                <div className="text-sm font-mono font-bold tabular-nums text-sky-300">{defPct}%</div>
              </div>
              <div>
                <div className="text-[10px] text-neutral-400">Vida Máx.</div>
                <div className="text-sm font-mono font-bold tabular-nums text-rose-300">{stats.maxHp}</div>
              </div>
            </div>
          </div>

          {/* Right: Equipped Gear + Battle & Exploration Statistics */}
          <div className="md:col-span-7 p-4 flex flex-col gap-4 overflow-y-auto">
            {/* Gacha Ascension Tier & Cosmic Void Lv. 100 Progress */}
            <section className="rounded-xl border border-neutral-700/80 bg-neutral-900 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs text-neutral-950 shrink-0"
                    style={{ backgroundColor: ascension.color }}
                  >
                    {ascension.badge}
                  </span>
                  <div>
                    <div className="text-xs font-black text-white">
                      Ascensión: <span style={{ color: ascension.color }}>{ascension.name}</span>
                    </div>
                    <div className="text-[10px] text-neutral-400 font-mono">
                      +{Math.round(ascension.atkBonusPct * 100)}% ATQ · +{Math.round(ascension.hpBonusPct * 100)}% HP · XP {Math.round(stats.xp)}/{stats.nextXp}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-purple-300">
                  {cosmicStatus.unlocked ? '🌌 Vacío Cósmico Abierto' : `🔒 Vacío Cósmico Nv.${stats.level}/100`}
                </span>
              </div>
              <div className="w-full h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-sky-400 to-fuchsia-400 rounded-full"
                  style={{ width: `${Math.min(100, (stats.level / cosmicStatus.requiredLevel) * 100)}%` }}
                />
              </div>
            </section>

            {/* Equipped Loadout */}
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                  Equipo Activo
                </h3>
                <span className="text-[11px] text-neutral-400 font-mono tabular-nums">
                  {stats.unlockedWeapons.length} armas · {stats.unlockedArmors.length} armaduras
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div className={`rounded-xl border p-2.5 ${rarity.border} ${rarity.bg}`}>
                  <div className="text-[10px] text-neutral-400">Arma Principal</div>
                  <div className="text-xs font-bold text-white truncate mt-0.5">{sword.name}</div>
                  <div className="text-[10px] text-amber-300 font-mono tabular-nums mt-0.5">
                    Daño {sword.damage} · Crit {Math.round(sword.critChance * 100)}%
                  </div>
                </div>

                <div className={`rounded-xl border p-2.5 ${armor ? 'border-sky-500/70 bg-sky-950/50' : 'border-neutral-800 bg-neutral-900'}`}>
                  <div className="text-[10px] text-neutral-400">Armadura Puesta</div>
                  <div className="text-xs font-bold text-white truncate mt-0.5">
                    {armor ? armor.name : 'Sin armadura'}
                  </div>
                  <div className="text-[10px] text-sky-300 font-mono tabular-nums mt-0.5">
                    {armor ? `-${Math.round(armor.defense * 100)}% daño · +${armor.bonusHp} HP` : 'Forja una en La Forja'}
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5">
                  <div className="text-[10px] text-neutral-400">Artefacto / Reliquia</div>
                  <div className="text-xs font-bold text-white truncate mt-0.5">
                    {artifact ? artifact.name : 'Ninguno'}
                  </div>
                  <div className="text-[10px] text-purple-300 truncate mt-0.5">
                    {artifact ? artifact.description : 'Espacio libre'}
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5">
                  <div className="text-[10px] text-neutral-400">Hacha</div>
                  <div className="text-xs font-bold text-white truncate mt-0.5">{axe.name}</div>
                  <div className="text-[10px] text-emerald-300 font-mono tabular-nums">Nivel {axe.id + 1}/7</div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5">
                  <div className="text-[10px] text-neutral-400">Pico</div>
                  <div className="text-xs font-bold text-white truncate mt-0.5">{pick.name}</div>
                  <div className="text-[10px] text-sky-300 font-mono tabular-nums">Poder {pick.miningPower}</div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5">
                  <div className="text-[10px] text-neutral-400">Caña y Mascota</div>
                  <div className="text-xs font-bold text-white truncate mt-0.5">{rod.name}</div>
                  <div className="text-[10px] text-amber-300 truncate">
                    Mascota: {stats.activePet === 'wolf' ? 'Lobo' : stats.activePet === 'fairy' ? 'Hada' : 'Ninguna'}
                  </div>
                </div>
              </div>

              {companion && (
                <div
                  className="rounded-xl border p-2.5 bg-neutral-900/90 flex items-center justify-between gap-2"
                  style={{ borderColor: companion.color }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg shrink-0">{companion.icon}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">
                        Guardián Gacha: {companion.name} (C{stats.companionStars?.[companion.id] || 0})
                      </div>
                      <div className="text-[10px] text-neutral-300 truncate">{companion.description}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-purple-300 font-bold shrink-0">
                    🌟 {stats.astralShards || 0} Cristales
                  </span>
                </div>
              )}
            </section>

            {/* Battle & Progression Statistics */}
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                  Registro de Combate y Exploración
                </h3>
                <button
                  onClick={() => {
                    onClose();
                    onOpenQuests();
                  }}
                  className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  Ver Misiones ({elementalDone}/80) →
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Monstruos abatidos</div>
                  <div className="text-base font-mono font-bold tabular-nums text-white">{stats.enemiesDefeated}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Veces resucitado</div>
                  <div className="text-base font-mono font-bold tabular-nums text-rose-400">{stats.deathCount}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Jefes derrotados</div>
                  <div className="text-base font-mono font-bold tabular-nums text-amber-300">{stats.bossesDefeated || 0}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Dragones Infernales</div>
                  <div className="text-base font-mono font-bold tabular-nums text-orange-400">{stats.infernalDragonsSlain || 0}</div>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Árboles talados</div>
                  <div className="text-base font-mono font-bold tabular-nums text-emerald-300">{stats.treesFelled}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Rocas minadas</div>
                  <div className="text-base font-mono font-bold tabular-nums text-slate-300">{stats.rocksMined}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Peces pescados</div>
                  <div className="text-base font-mono font-bold tabular-nums text-cyan-300">{stats.fishCaught}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Cofres abiertos</div>
                  <div className="text-base font-mono font-bold tabular-nums text-yellow-300">{stats.chestsOpened}</div>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Chunks infernales</div>
                  <div className="text-base font-mono font-bold tabular-nums text-orange-300">{stats.infernalChunksExplored || 0}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Lugares descubiertos</div>
                  <div className="text-base font-mono font-bold tabular-nums text-amber-200">{stats.infernalLandmarksFound || 0}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Oro total ganado</div>
                  <div className="text-base font-mono font-bold tabular-nums text-yellow-400">{stats.totalGoldEarned || stats.gold}</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Reinos superados</div>
                  <div className="text-base font-mono font-bold tabular-nums text-purple-300">{dungeonsClearedCount}/9</div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Rescates y Eventos</div>
                  <div className="text-base font-mono font-bold tabular-nums text-rose-300">
                    {stats.rescuesCompleted || 0}/{stats.eventsCompleted || 0}
                  </div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Acertijos resueltos</div>
                  <div className="text-base font-mono font-bold tabular-nums text-teal-300">
                    {(stats.riddlesSolved || []).length}
                  </div>
                </div>
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-neutral-400">Cristales Astrales</div>
                  <div className="text-base font-mono font-bold tabular-nums text-fuchsia-300">
                    {stats.astralShards || 0}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

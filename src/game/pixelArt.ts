import { 
  CharacterAppearance, 
  SwordItem, 
  AxeTier, 
  PlayerClass 
} from './types';

export class PixelArtRenderer {
  /**
   * Render Pixel Art Character (Terraria Style)
   * Supports custom classes, skins, bobbing, and tools
   */
  public static renderCharacter(
    ctx: CanvasRenderingContext2D,
    appearance: CharacterAppearance,
    playerClass: PlayerClass = 'lumberjack',
    walkProgress: number,
    facingAngle: number,
    isHurt: boolean = false,
    weaponType: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod' = 'sword',
    weaponData?: any
  ) {
    ctx.save();

    // Facing direction: flipped horizontally if facing left
    const isFacingLeft = Math.cos(facingAngle) < -0.1;
    if (isFacingLeft) {
      ctx.scale(-1, 1);
    }

    // Walking vertical bobbing (Terraria pixel bounce)
    const bob = walkProgress > 0 ? Math.sin(walkProgress * 12) * 2.5 : 0;
    const legSwing = walkProgress > 0 ? Math.sin(walkProgress * 12) * 4 : 0;

    // Hurt red tint flash
    if (isHurt) {
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
    }

    const skinColor = appearance.skinColor || '#fbcfe8';
    let shirtColor = appearance.shirtColor || '#dc2626';
    let pantsColor = appearance.pantsColor || '#1e3a8a';
    const hairColor = appearance.hairColor || '#78350f';

    // Apply class/skin visual overrides
    if (appearance.skinId === 'viking') {
      shirtColor = '#78350f';
      pantsColor = '#3f3f46';
    } else if (appearance.skinId === 'elf') {
      shirtColor = '#15803d';
      pantsColor = '#166534';
    } else if (appearance.skinId === 'dwarf_miner') {
      shirtColor = '#b45309';
      pantsColor = '#475569';
    } else if (appearance.skinId === 'shadow_ninja') {
      shirtColor = '#18181b';
      pantsColor = '#09090b';
    } else if (appearance.skinId === 'necromancer') {
      shirtColor = '#3b0764';
      pantsColor = '#1e1b4b';
    }

    // 1. LEGS (Pixel Shoes & Pants)
    ctx.fillStyle = pantsColor;
    // Left leg
    ctx.fillRect(-7, 4 + bob + legSwing, 5, 8);
    // Right leg
    ctx.fillRect(2, 4 + bob - legSwing, 5, 8);
    // Boots
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(-7, 10 + bob + legSwing, 5, 3);
    ctx.fillRect(2, 10 + bob - legSwing, 5, 3);

    // 2. TORSO & BELT
    ctx.fillStyle = shirtColor;
    ctx.fillRect(-8, -8 + bob, 16, 13);

    // Dwarf wide chest & armor plating
    if (playerClass === 'dwarf' || appearance.skinId === 'dwarf_miner') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-9, -6 + bob, 18, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-2, -5 + bob, 4, 3);
    } else if (playerClass === 'mage' || appearance.skinId === 'necromancer') {
      // Mage robes draping down
      ctx.fillStyle = shirtColor;
      ctx.fillRect(-8, 3 + bob, 16, 5);
      // Mystic rune brooch
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-2, -5 + bob, 4, 4);
    } else {
      // Lumberjack Suspenders & Leather Belt
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-6, -8 + bob, 2, 13);
      ctx.fillRect(4, -8 + bob, 2, 13);
      // Gold Buckle
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-2, 2 + bob, 4, 3);
    }

    // 3. HEAD & FACE
    ctx.fillStyle = skinColor;
    ctx.fillRect(-7, -19 + bob, 14, 12);

    // Eyes (Pixel look forward)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -15 + bob, 3, 3);
    ctx.fillRect(-4, -15 + bob, 3, 3);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, -14 + bob, 2, 2);
    ctx.fillRect(-3, -14 + bob, 2, 2);

    // 4. CLASS HEADWEAR / HAIR / BEARDS
    if (playerClass === 'dwarf' || appearance.skinId === 'dwarf_miner') {
      // Mining Helmet with headlight
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-8, -23 + bob, 16, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(2, -22 + bob, 4, 3);
      // Epic Dwarf Beard
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(-7, -12 + bob, 14, 10);
      ctx.fillRect(-5, -2 + bob, 10, 5);
    } else if (playerClass === 'mage' || appearance.skinId === 'necromancer') {
      // Wizard / Elven Hood
      ctx.fillStyle = shirtColor;
      ctx.fillRect(-8, -23 + bob, 16, 6);
      ctx.fillRect(-9, -20 + bob, 3, 12);
      ctx.fillRect(6, -20 + bob, 3, 12);
      // Long hair strands
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(-8, -13 + bob, 2, 9);
      ctx.fillRect(6, -13 + bob, 2, 9);
    } else {
      // Standard Hair / Beanie
      ctx.fillStyle = hairColor;
      if (appearance.hairStyle === 'warrior') {
        ctx.fillRect(-8, -23 + bob, 16, 5);
        ctx.fillRect(-4, -25 + bob, 8, 3);
      } else if (appearance.hairStyle === 'wild') {
        ctx.fillRect(-9, -23 + bob, 18, 6);
        ctx.fillRect(-8, -17 + bob, 3, 8);
      } else {
        // Lumberjack Toque / Hair
        ctx.fillRect(-8, -22 + bob, 16, 5);
        ctx.fillRect(-8, -17 + bob, 2, 5);
      }
      // Bushy Mustache
      ctx.fillStyle = hairColor;
      ctx.fillRect(-2, -10 + bob, 7, 3);
    }

    // 5. ARMS
    ctx.fillStyle = skinColor;
    // Left arm
    ctx.fillRect(-10, -6 + bob - legSwing * 0.8, 3, 9);
    // Right arm (holding tool)
    ctx.fillRect(7, -6 + bob + legSwing * 0.8, 3, 9);

    ctx.restore();
  }

  /**
   * Render Weapon / Tool Sprite during swing or holding
   */
  public static renderTool(
    ctx: CanvasRenderingContext2D,
    type: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod',
    data: any,
    swingAngle: number
  ) {
    ctx.save();
    ctx.rotate(swingAngle);

    if (type === 'pickaxe') {
      // Miner Pickaxe
      // Handle
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, -30, 4, 34);
      // Pick Head
      ctx.fillStyle = data?.color || '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-16, -26);
      ctx.quadraticCurveTo(0, -34, 16, -26);
      ctx.lineTo(12, -22);
      ctx.quadraticCurveTo(0, -28, -12, -22);
      ctx.closePath();
      ctx.fill();
      // Pointed tips
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-16, -26, 3, 3);
      ctx.fillRect(13, -26, 3, 3);
    } else if (type === 'fishing_rod') {
      // Fishing Rod
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-2, -34, 3, 38);
      // Reel
      ctx.fillStyle = '#facc15';
      ctx.fillRect(2, -6, 4, 4);
      // Line extending out
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(18, -42);
      ctx.stroke();
      // Bobber
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(16, -44, 4, 4);
    } else if (type === 'axe') {
      // Woodcutting Axe
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, -26, 4, 30);
      ctx.fillStyle = data?.bladeColor || '#cbd5e1';
      ctx.fillRect(0, -26, 12, 10);
      ctx.fillStyle = data?.color || '#64748b';
      ctx.fillRect(2, -24, 7, 6);
    } else {
      // 10 Swords System (Terraria Blade Pixel Art)
      const sword: SwordItem = data;
      // Hilt
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, -4, 4, 10);
      // Crossguard
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-7, -6, 14, 3);
      // Blade
      ctx.fillStyle = sword?.bladeColor || '#cbd5e1';
      ctx.fillRect(-3, -32, 6, 26);
      // Tip
      ctx.beginPath();
      ctx.moveTo(-3, -32);
      ctx.lineTo(0, -37);
      ctx.lineTo(3, -32);
      ctx.closePath();
      ctx.fill();

      // Blade fuller / core glow
      ctx.fillStyle = sword?.color || '#94a3b8';
      ctx.fillRect(-1, -29, 2, 20);

      // High tier aura sparkle
      if (sword?.tier && sword.tier >= 6) {
        ctx.fillStyle = sword.glowColor;
        ctx.shadowColor = sword.glowColor;
        ctx.shadowBlur = 8;
        ctx.fillRect(-4, -34, 8, 30);
      }
    }

    ctx.restore();
  }

  /**
   * Render Pet (Lobo / Hada)
   */
  public static renderPet(
    ctx: CanvasRenderingContext2D,
    petType: 'wolf' | 'fairy',
    x: number,
    y: number,
    time: number
  ) {
    ctx.save();
    ctx.translate(x, y);

    if (petType === 'fairy') {
      // Glowing Fairy
      const hoverY = Math.sin(time * 5) * 4;
      const wingFlap = Math.sin(time * 20) * 8;

      ctx.save();
      ctx.translate(0, hoverY);
      // Fairy Aura Glow
      ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Wings
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fillRect(-10, -6 + wingFlap * 0.4, 7, 5);
      ctx.fillRect(3, -6 + wingFlap * 0.4, 7, 5);

      // Body
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    } else {
      // Wolf Companion
      const bounce = Math.sin(time * 8) * 2;
      ctx.save();
      ctx.translate(0, bounce);
      // Body
      ctx.fillStyle = '#71717a';
      ctx.fillRect(-8, -4, 16, 9);
      // Head
      ctx.fillRect(4, -9, 8, 7);
      // Snout
      ctx.fillRect(9, -6, 4, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(11, -6, 2, 2);
      // Ears
      ctx.fillStyle = '#52525b';
      ctx.fillRect(5, -12, 3, 4);
      // Eye
      ctx.fillStyle = '#facc15';
      ctx.fillRect(7, -8, 2, 2);
      // Tail wagging
      const tailAngle = Math.sin(time * 12) * 0.4;
      ctx.save();
      ctx.translate(-8, -2);
      ctx.rotate(tailAngle);
      ctx.fillStyle = '#71717a';
      ctx.fillRect(-6, -4, 6, 3);
      ctx.restore();
      // Legs
      ctx.fillStyle = '#52525b';
      ctx.fillRect(-6, 5, 3, 5);
      ctx.fillRect(3, 5, 3, 5);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Render Mine Entrance (Staircase into Underground)
   */
  public static renderMineEntrance(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number
  ) {
    ctx.save();
    ctx.translate(x, y);

    // Stone Frame
    ctx.fillStyle = '#334155';
    ctx.fillRect(-28, -26, 56, 52);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-24, -22, 48, 44);

    // Dark Staircase Opening
    ctx.fillStyle = '#020617';
    ctx.fillRect(-18, -16, 36, 36);

    // Descending Stone Steps
    ctx.fillStyle = '#475569';
    ctx.fillRect(-16, -6, 32, 5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-14, 1, 28, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-12, 8, 24, 5);

    // Wooden Support Timbers
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(-22, -24, 6, 46);
    ctx.fillRect(16, -24, 6, 46);
    ctx.fillRect(-22, -26, 44, 6);

    // Mine Lantern on support
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-26, -12, 4, 6);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.4)';
    ctx.beginPath();
    ctx.arc(-24, -9, 12, 0, Math.PI * 2);
    ctx.fill();

    // Wooden Signboard "MINA SUBTERRÁNEA"
    ctx.fillStyle = '#a16207';
    ctx.fillRect(-18, -32, 36, 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MINA', 0, -27);

    ctx.restore();
  }

  /**
   * Render Underground Ore Vein / Rock
   */
  public static renderOreVein(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    type: 'rock' | 'coal' | 'iron' | 'gold' | 'diamond' | 'ruby' | 'sapphire' | 'emerald' | 'dream_crystal',
    hpRatio: number = 1.0
  ) {
    ctx.save();
    ctx.translate(x, y);

    // Base Stone Node
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(radius * 0.2, radius * 0.2, radius * 0.7, 0, Math.PI * 2);
    ctx.fill();

    // Mineral Deposits & Crystals
    let crystalColor = '#94a3b8';
    if (type === 'coal') crystalColor = '#1e293b';
    if (type === 'iron') crystalColor = '#e2e8f0';
    if (type === 'gold') crystalColor = '#facc15';
    if (type === 'diamond') crystalColor = '#38bdf8';
    if (type === 'ruby') crystalColor = '#fb7185';
    if (type === 'sapphire') crystalColor = '#60a5fa';
    if (type === 'emerald') crystalColor = '#4ade80';
    if (type === 'dream_crystal') crystalColor = '#f0abfc';

    if (type !== 'rock') {
      ctx.fillStyle = crystalColor;
      ctx.shadowColor = crystalColor;
      ctx.shadowBlur = 6;
      // 3-4 crystalline pixel chunks
      ctx.fillRect(-radius * 0.5, -radius * 0.4, 5, 5);
      ctx.fillRect(radius * 0.2, -radius * 0.3, 6, 6);
      ctx.fillRect(-radius * 0.2, radius * 0.3, 5, 5);
      ctx.fillRect(radius * 0.3, radius * 0.2, 4, 4);

      // Shimmer dot
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-radius * 0.4, -radius * 0.4, 2, 2);
      ctx.fillRect(radius * 0.3, -radius * 0.2, 2, 2);
    }

    // Cracks if damaged
    if (hpRatio < 0.75) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.4, -radius * 0.2);
      ctx.lineTo(0, 0);
      ctx.lineTo(radius * 0.4, radius * 0.3);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Render Water Pond for Fishing
   */
  public static renderWaterPond(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    time: number
  ) {
    ctx.save();
    ctx.translate(x, y);

    // Sandy / Mud Shoreline
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX + 6, radiusY + 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Water Surface
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep water center
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX * 0.65, radiusY * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated Water Ripples
    const ripple1 = (time * 2) % (radiusX * 0.8);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, ripple1, ripple1 * (radiusY / radiusX), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Swimming fish shadows
    const fishX = Math.cos(time * 1.5) * (radiusX * 0.5);
    const fishY = Math.sin(time * 1.5) * (radiusY * 0.5);
    ctx.fillStyle = '#075985';
    ctx.fillRect(fishX - 3, fishY - 1.5, 6, 3);
    ctx.fillRect(fishX - 5, fishY - 2.5, 2, 5); // tail

    ctx.restore();
  }

  /**
   * Render Bosses & Special Enemies
   */
  public static renderEnemy(
    ctx: CanvasRenderingContext2D,
    enemy: any,
    time: number
  ) {
    const type = enemy.config.type;
    const size = enemy.config.size || 16;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    if (enemy.hurtTimer > 0) {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
    }

    if (type === 'zombie') {
      // Zombie: Green skin, tattered clothes, arms outstretched
      const bob = Math.sin(time * 6) * 2;
      ctx.fillStyle = '#15803d'; // green skin
      ctx.fillRect(-6, -16 + bob, 12, 11);
      // Red zombie eyes
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3, -12 + bob, 2, 2);
      ctx.fillRect(2, -12 + bob, 2, 2);
      // Purple tattered rags
      ctx.fillStyle = '#6b21a8';
      ctx.fillRect(-7, -5 + bob, 14, 11);
      // Outstretched arms
      ctx.fillStyle = '#15803d';
      ctx.fillRect(6, -4 + bob, 8, 3);
      ctx.fillRect(6, 0 + bob, 8, 3);
      // Dirty legs
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(-5, 6 + bob, 4, 6);
      ctx.fillRect(1, 6 + bob, 4, 6);
    } else if (type === 'spider' || type === 'spiderling') {
      // Spider: 8 legs, fangs, red eyes
      const legWiggle = Math.sin(time * 18) * 3;
      // Abdomen & Thorax
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(0, -size * 0.4, size * 0.4, 0, Math.PI * 2);
      ctx.fill();
      // Red eyes
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3, -size * 0.6, 2, 2);
      ctx.fillRect(1, -size * 0.6, 2, 2);
      // Fangs
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -size * 0.2, 1.5, 3);
      ctx.fillRect(1, -size * 0.2, 1.5, 3);
      // 8 Legs
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 2;
      for (let side = -1; side <= 1; side += 2) {
        for (let l = 0; l < 4; l++) {
          ctx.beginPath();
          ctx.moveTo(side * 4, -4 + l * 3);
          ctx.lineTo(side * (size + 4), -8 + l * 5 + (l % 2 === 0 ? legWiggle : -legWiggle));
          ctx.stroke();
        }
      }
    } else if (type === 'witch') {
      // Floating Witch with hat & dark orb
      const floatY = Math.sin(time * 4) * 4;
      ctx.translate(0, floatY);
      // Dark Robe
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(-7, -6, 14, 16);
      // Green Witch Face
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(-5, -14, 10, 8);
      // Glowing purple eyes
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(-3, -11, 2, 2);
      ctx.fillRect(2, -11, 2, 2);
      // Pointed Witch Hat
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(-9, -15, 18, 3); // brim
      ctx.beginPath();
      ctx.moveTo(-6, -15);
      ctx.lineTo(0, -26);
      ctx.lineTo(6, -15);
      ctx.closePath();
      ctx.fill();
      // Glowing Floating Orb
      ctx.fillStyle = '#a855f7';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(10, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type.includes('skeleton')) {
      // Skeleton variants (normal, armored, archer)
      const walkBob = Math.sin(time * 10) * 2;
      // Skull
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-6, -16 + walkBob, 12, 10);
      // Eye sockets
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4, -13 + walkBob, 3, 3);
      ctx.fillRect(1, -13 + walkBob, 3, 3);
      // Ribcage
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-5, -6 + walkBob, 10, 8);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-3, -4 + walkBob, 6, 1.5);
      ctx.fillRect(-3, -1 + walkBob, 6, 1.5);
      // Bone Legs
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-4, 3 + walkBob, 2, 7);
      ctx.fillRect(2, 3 + walkBob, 2, 7);

      // Armored Skeleton plate
      if (type === 'skeleton_armored') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-7, -7 + walkBob, 14, 9);
        ctx.fillRect(-7, -19 + walkBob, 14, 4); // helmet
      } else if (type === 'skeleton_archer') {
        // Wooden bow
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(8, -2 + walkBob, 8, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
    } else if (type === 'spider_queen') {
      // Subterranean Boss: Reina de las Arañas
      const queenSize = 34;
      const legWiggle = Math.sin(time * 12) * 5;
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(0, 0, queenSize * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f3f46';
      ctx.beginPath();
      ctx.arc(0, -queenSize * 0.45, queenSize * 0.5, 0, Math.PI * 2);
      ctx.fill();
      // Crown of Chitin
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-10, -queenSize * 0.9, 20, 6);
      ctx.fillRect(-4, -queenSize * 1.1, 8, 8);
      // Multi Glowing Red Eyes
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      ctx.fillRect(-8, -queenSize * 0.6, 4, 3);
      ctx.fillRect(-2, -queenSize * 0.65, 4, 3);
      ctx.fillRect(4, -queenSize * 0.6, 4, 3);
      // Massive venomous fangs
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-6, -queenSize * 0.2, 4, 9);
      ctx.fillRect(2, -queenSize * 0.2, 4, 9);
      // Heavy Spiky Legs
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 4;
      for (let side = -1; side <= 1; side += 2) {
        for (let l = 0; l < 4; l++) {
          ctx.beginPath();
          ctx.moveTo(side * 10, -8 + l * 8);
          ctx.lineTo(side * (queenSize + 12), -15 + l * 12 + (l % 2 === 0 ? legWiggle : -legWiggle));
          ctx.stroke();
        }
      }
    } else if (type === 'lich_king') {
      // Mazmorra Infernal Boss: Rey Liche
      const floatY = Math.sin(time * 3) * 6;
      ctx.translate(0, floatY);
      // Dark Aura
      ctx.fillStyle = 'rgba(88, 28, 135, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      // Flowing Necrotic Mantle
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(-14, -8, 28, 28);
      // Gold & Ruby Crown
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-12, -32, 24, 7);
      ctx.fillRect(-4, -38, 8, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-1, -30, 3, 3);
      // Skull Face
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-10, -24, 20, 16);
      // Glowing Cyan Eye Flames
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.fillRect(-6, -20, 4, 4);
      ctx.fillRect(2, -20, 4, 4);
      // Staff of the Nether
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(18, -35);
      ctx.lineTo(18, 22);
      ctx.stroke();
      ctx.fillStyle = '#c084fc';
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(18, -35, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'cursed_treant') {
      // El Bosque Vivo: Árbol Maldito Mini-Boss
      ctx.fillStyle = '#3b1d11';
      ctx.fillRect(-16, -28, 32, 44);
      // Corrupted Foliage
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(0, -32, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e3a1e';
      ctx.beginPath();
      ctx.arc(0, -38, 18, 0, Math.PI * 2);
      ctx.fill();
      // Glowing Crimson Eyes & Mouth in Trunk
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      ctx.fillRect(-9, -20, 5, 5);
      ctx.fillRect(4, -20, 5, 5);
      ctx.fillRect(-6, -10, 12, 4);
      // Branch Arms
      ctx.fillStyle = '#3b1d11';
      ctx.fillRect(-26, -18, 12, 6);
      ctx.fillRect(14, -18, 12, 6);
    } else {
      // Fallback circular enemy with eye
      ctx.fillStyle = enemy.config.color;
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-size * 0.4, -size * 0.3, size * 0.35, size * 0.35);
      ctx.fillRect(size * 0.1, -size * 0.3, size * 0.35, size * 0.35);
    }

    ctx.restore();
  }
}

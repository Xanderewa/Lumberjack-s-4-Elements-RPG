import { 
  PlayerStats, 
  EnemyConfig, 
  TreeEntity, 
  PickupItem, 
  Projectile, 
  PowerUpType,
  ChestEntity,
  OreVeinEntity,
  WaterPondEntity,
  PlayerClass
} from './types';
import { 
  SWORDS_DATABASE, 
  ARTIFACTS_DATABASE, 
  AXE_TIERS, 
  PICKAXE_TIERS,
  CLASS_PROFILES,
  getDistance, 
  calculatePlayerDamage, 
  calculateMagicDamage,
  calculateMiningPower,
  calculateDefenseReduction
} from './rules';
import { sound } from './sound';
import { ParticlePool } from './particles';
import { PixelArtRenderer } from './pixelArt';
import { getCompanionBonuses } from './gacha';

export class Player {
  public x: number;
  public y: number;
  public vx: number = 0;
  public vy: number = 0;
  public radius: number = 18;
  public facingAngle: number = 0;
  public stats: PlayerStats;

  // Active Tool selection
  public activeTool: 'sword' | 'axe' | 'pickaxe' | 'fishing_rod' = 'sword';

  // Animation states
  public isSwinging: boolean = false;
  public swingProgress: number = 0;
  public swingDuration: number = 0.24;
  public isWhirlwind: boolean = false;
  public whirlwindProgress: number = 0;
  public whirlwindDuration: number = 0.45;
  public whirlwindSecondHitDone: boolean = false;
  public dashDirX: number = 0;
  public dashDirY: number = 0;
  public walkProgress: number = 0;
  public hurtTimer: number = 0;
  public attackCooldownTimer: number = 0;
  public attackBufferTimer: number = 0;

  // Pet companion position
  public petX: number = 0;
  public petY: number = 0;
  private petTime: number = 0;

  // Regen & DoT timers
  private regenTimer: number = 0;
  private poisonTickTimer: number = 0;

  constructor(startX: number, startY: number, initialStats: PlayerStats) {
    this.x = startX;
    this.y = startY;
    this.stats = initialStats;
    this.petX = startX - 25;
    this.petY = startY + 15;
  }

  public get currentSword() {
    return SWORDS_DATABASE.find(s => s.id === this.stats.equippedSwordId) || SWORDS_DATABASE[0];
  }

  public get currentAxe() {
    return AXE_TIERS[Math.min(this.stats.axeTierIndex, AXE_TIERS.length - 1)];
  }

  public get currentPickaxe() {
    return PICKAXE_TIERS[Math.min(this.stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)];
  }

  public get equippedArtifact() {
    return this.stats.equippedArtifactId ? ARTIFACTS_DATABASE[this.stats.equippedArtifactId] : null;
  }

  public update(dt: number, moveX: number, moveY: number, isSlippery: boolean = false) {
    // Buff timers
    if (this.stats.speedBuffTimer > 0) this.stats.speedBuffTimer -= dt;
    if (this.stats.attackBuffTimer > 0) this.stats.attackBuffTimer -= dt;

    if (this.stats.whirlwindCooldown > 0) {
      this.stats.whirlwindCooldown = Math.max(0, this.stats.whirlwindCooldown - dt * 1000);
    }
    if (this.stats.magicCooldown > 0) {
      this.stats.magicCooldown = Math.max(0, this.stats.magicCooldown - dt * 1000);
    }
    if (this.stats.iceShieldCooldown > 0) {
      this.stats.iceShieldCooldown = Math.max(0, this.stats.iceShieldCooldown - dt * 1000);
    }
    if (this.stats.iceShieldTimer > 0) {
      this.stats.iceShieldTimer -= dt;
    }
    if ((this.stats.dashCooldown ?? 0) > 0) {
      this.stats.dashCooldown = Math.max(0, (this.stats.dashCooldown ?? 0) - dt * 1000);
    }
    if ((this.stats.dashTimer ?? 0) > 0) {
      this.stats.dashTimer = Math.max(0, (this.stats.dashTimer ?? 0) - dt);
    }
    if ((this.stats.ultimateCooldown ?? 0) > 0) {
      this.stats.ultimateCooldown = Math.max(0, (this.stats.ultimateCooldown ?? 0) - dt * 1000);
    }

    if (this.attackCooldownTimer > 0) {
      this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - dt * 1000);
    }
    if (this.attackBufferTimer > 0) {
      this.attackBufferTimer = Math.max(0, this.attackBufferTimer - dt);
    }
    if (this.hurtTimer > 0) {
      this.hurtTimer -= dt;
    }

    // Debuff timers
    if (this.stats.curseTimer > 0) {
      this.stats.curseTimer -= dt;
    }
    if (this.stats.poisonTimer > 0) {
      this.stats.poisonTimer -= dt;
      this.poisonTickTimer += dt;
      if (this.poisonTickTimer >= 1.0) {
        this.poisonTickTimer = 0;
        this.stats.hp = Math.max(1, this.stats.hp - 4); // poison tick
      }
    } else {
      this.poisonTickTimer = 0;
    }

    // Passive Artifact & Gacha Companion Regeneration
    const compBonus = getCompanionBonuses(this.stats);
    this.regenTimer += dt;
    if (this.regenTimer >= 1.0) {
      this.regenTimer = 0;
      const totalHpRegen = (this.equippedArtifact?.hpRegen || 0) + Math.round(compBonus.hpRegen);
      if (totalHpRegen > 0 && this.stats.hp < this.stats.maxHp) {
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + totalHpRegen);
      }
      const totalMpRegen = (this.equippedArtifact?.manaRegen || 0) + Math.round(compBonus.mpRegen);
      if (totalMpRegen > 0 && this.stats.mp < this.stats.maxMp) {
        this.stats.mp = Math.min(this.stats.maxMp, this.stats.mp + totalMpRegen);
      }
      // Base natural mana regen
      const classProf = CLASS_PROFILES[this.stats.playerClass];
      const naturalMp = Math.round(2 * classProf.mpMod);
      if (this.stats.mp < this.stats.maxMp) {
        this.stats.mp = Math.min(this.stats.maxMp, this.stats.mp + naturalMp);
      }
    }

    // Pet follower physics (smooth follow behind player)
    this.petTime += dt;
    if (this.stats.activePet) {
      const targetPetX = this.x - Math.cos(this.facingAngle) * 32;
      const targetPetY = this.y - Math.sin(this.facingAngle) * 32 + Math.sin(this.petTime * 3) * 6;
      this.petX += (targetPetX - this.petX) * 0.12;
      this.petY += (targetPetY - this.petY) * 0.12;
    }

    // Movement speed calculations: base + Agilidad + Class + Artifacts + Companion + Buffs
    const classSpeedMod = CLASS_PROFILES[this.stats.playerClass].speedMod;
    let baseSpeed = (160 + this.stats.agilidad * 4) * classSpeedMod;
    if (this.equippedArtifact?.bonusSpeed) {
      baseSpeed += this.equippedArtifact.bonusSpeed;
    }
    if (compBonus.speedBonus > 0) {
      baseSpeed += compBonus.speedBonus;
    }
    if (this.stats.speedBuffTimer > 0) {
      baseSpeed *= 1.35;
    }
    if (this.isWhirlwind) {
      baseSpeed *= 0.65;
    }
    if (this.stats.poisonTimer > 0) {
      baseSpeed *= 0.85; // poison slows slightly
    }

    const mag = Math.sqrt(moveX * moveX + moveY * moveY);
    let targetVx = 0;
    let targetVy = 0;
    if (mag > 0.05) {
      const nx = moveX / mag;
      const ny = moveY / mag;
      targetVx = nx * baseSpeed;
      targetVy = ny * baseSpeed;
      this.facingAngle = Math.atan2(ny, nx);
      this.walkProgress += dt;
    } else {
      this.walkProgress = 0;
    }

    // Friction on normal vs ice (or smooth burst override while dashing)
    if ((this.stats.dashTimer ?? 0) > 0) {
      const dashSpeed = Math.max(460, baseSpeed * 2.85);
      this.vx = this.dashDirX * dashSpeed;
      this.vy = this.dashDirY * dashSpeed;
    } else {
      const hasIceTraction = this.equippedArtifact?.iceTraction ?? false;
      const friction = (isSlippery && !hasIceTraction) ? 0.08 : 0.28;
      this.vx += (targetVx - this.vx) * friction;
      this.vy += (targetVy - this.vy) * friction;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Swing update
    if (this.isSwinging) {
      this.swingProgress += dt / this.swingDuration;
      if (this.swingProgress >= 1) {
        this.isSwinging = false;
        this.swingProgress = 0;
      }
    }

    // Whirlwind update
    if (this.isWhirlwind) {
      this.whirlwindProgress += dt / this.whirlwindDuration;
      if (this.whirlwindProgress >= 1) {
        this.isWhirlwind = false;
        this.whirlwindProgress = 0;
      }
    }
  }

  public startAttack(): boolean {
    if (this.isWhirlwind) return false;
    if (this.attackCooldownTimer > 0) {
      // Queue tap in input buffer so it fires instantaneously on the exact ready frame
      this.attackBufferTimer = 0.16;
      return false;
    }
    const speedMult = this.stats.attackBuffTimer > 0 ? 1.45 : 1.0;
    let cd = Math.min(250, Math.max(140, this.currentSword.attackSpeed * 0.62)) / speedMult;
    if (this.activeTool === 'pickaxe') cd = Math.min(260, this.currentPickaxe.mineSpeed * 0.65);
    if (this.activeTool === 'axe') cd = Math.min(260, this.currentAxe.chopSpeed * 0.65);

    this.attackCooldownTimer = cd;
    this.attackBufferTimer = 0;
    this.swingDuration = Math.max(0.11, (cd * 0.72) / 1000);
    this.isSwinging = true;
    this.swingProgress = 0;
    sound.playAxeSwing();
    return true;
  }

  public startWhirlwind(): boolean {
    if (this.stats.whirlwindCooldown > 0 || this.isWhirlwind) {
      return false;
    }
    this.isWhirlwind = true;
    this.whirlwindProgress = 0;
    this.whirlwindSecondHitDone = false;
    this.stats.whirlwindCooldown = this.stats.whirlwindMaxCooldown;
    sound.playWhirlwind();
    return true;
  }

  public getMagicManaCost(): number {
    const classProf = CLASS_PROFILES[this.stats.playerClass];
    return Math.round(18 * classProf.magicCostMod);
  }

  public castMagic(spawnProjectile: (p: Projectile) => void): boolean {
    const MANA_COST = this.getMagicManaCost();
    if (this.stats.mp < MANA_COST || this.stats.magicCooldown > 0) {
      return false;
    }

    this.stats.mp -= MANA_COST;
    this.stats.magicCooldown = Math.round(this.stats.magicMaxCooldown * (this.stats.playerClass === 'mage' ? 0.7 : 1.0));
    sound.playPortalEnter();

    const swordId = this.currentSword.id;
    const elem =
      this.currentSword.element ??
      (swordId === 'sword_ruby'
        ? 'fire'
        : swordId === 'sword_sapphire'
          ? 'ice'
          : swordId === 'sword_demonic' || swordId === 'sword_obsidian'
            ? 'infernal'
            : undefined);
    const elemMeta =
      elem === 'fire'
        ? { color: '#ef4444', speed: 340, radius: 10, splash: 62, isFire: true, isIce: false, isChill: false }
        : elem === 'lava'
          ? { color: '#f97316', speed: 300, radius: 12, splash: 78, isFire: true, isIce: false, isChill: false }
          : elem === 'ice'
            ? { color: '#38bdf8', speed: 355, radius: 9, splash: 66, isFire: false, isIce: true, isChill: true }
            : elem === 'infernal'
              ? { color: '#a855f7', speed: 345, radius: 11, splash: 74, isFire: false, isIce: false, isChill: false }
              : elem === 'imagination'
                ? { color: '#ec4899', speed: 365, radius: 11, splash: 82, isFire: false, isIce: false, isChill: true }
                : { color: '#facc15', speed: 325, radius: 9, splash: 54, isFire: true, isIce: false, isChill: false };

    const dmg = calculateMagicDamage(this.stats);

    spawnProjectile({
      id: Math.random(),
      x: this.x + Math.cos(this.facingAngle) * 20,
      y: this.y + Math.sin(this.facingAngle) * 20,
      vx: Math.cos(this.facingAngle) * elemMeta.speed,
      vy: Math.sin(this.facingAngle) * elemMeta.speed,
      damage: dmg,
      radius: elemMeta.radius,
      color: elemMeta.color,
      fromPlayer: true,
      life: 2.3,
      isFire: elemMeta.isFire,
      isIce: elemMeta.isIce,
      isChill: elemMeta.isChill,
      isMagicBall: true,
      splashRadius: elemMeta.splash,
      elementTag: elem,
    });
    return true;
  }

  public castIceShield(): boolean {
    const MANA_COST = 25;
    if (this.stats.mp < MANA_COST || this.stats.iceShieldCooldown > 0) {
      return false;
    }
    this.stats.mp -= MANA_COST;
    this.stats.iceShieldCooldown = this.stats.iceShieldMaxCooldown;
    this.stats.iceShieldTimer = 6.0; // 6s damage reduction buff
    this.stats.shield = Math.min(this.stats.maxShield + 15, this.stats.shield + 40);
    sound.playPortalEnter();
    return true;
  }

  public startDash(moveX: number, moveY: number): boolean {
    const MANA_COST = 10;
    const cd = this.stats.dashCooldown ?? 0;
    if (cd > 0 || (this.stats.dashTimer ?? 0) > 0 || this.stats.mp < MANA_COST) {
      return false;
    }
    const mag = Math.hypot(moveX, moveY);
    if (mag > 0.1) {
      this.dashDirX = moveX / mag;
      this.dashDirY = moveY / mag;
      this.facingAngle = Math.atan2(this.dashDirY, this.dashDirX);
    } else {
      this.dashDirX = Math.cos(this.facingAngle);
      this.dashDirY = Math.sin(this.facingAngle);
    }
    this.stats.mp -= MANA_COST;
    this.stats.dashCooldown = this.stats.dashMaxCooldown ?? 3200;
    this.stats.dashTimer = 0.24;
    this.hurtTimer = Math.max(this.hurtTimer, 0.28);
    sound.playDash();
    return true;
  }

  public startUltimate(): boolean {
    const MANA_COST = 35;
    if ((this.stats.ultimateCooldown ?? 0) > 0 || this.stats.mp < MANA_COST) {
      return false;
    }
    this.stats.mp -= MANA_COST;
    this.stats.ultimateCooldown = this.stats.ultimateMaxCooldown ?? 12000;
    sound.playUltimate();
    return true;
  }

  public takeDamage(amount: number): boolean {
    if (this.hurtTimer > 0 || (this.stats.dashTimer ?? 0) > 0) return false;

    let effectiveDmg = amount;
    if (this.stats.iceShieldTimer > 0) {
      effectiveDmg = Math.round(effectiveDmg * 0.5);
    }
    const defRed = calculateDefenseReduction(this.stats);
    if (defRed > 0) {
      effectiveDmg = Math.round(effectiveDmg * (1 - defRed));
    }
    if (this.stats.curseTimer > 0) {
      effectiveDmg = Math.round(effectiveDmg * 1.35);
    }

    if (this.stats.shield > 0) {
      if (this.stats.shield >= effectiveDmg) {
        this.stats.shield -= effectiveDmg;
        effectiveDmg = 0;
      } else {
        effectiveDmg -= this.stats.shield;
        this.stats.shield = 0;
      }
    }

    if (effectiveDmg > 0) {
      this.stats.hp = Math.max(0, this.stats.hp - effectiveDmg);
      this.hurtTimer = 0.78;
      sound.playPlayerHurt();
    }

    return this.stats.hp <= 0;
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Active Ice Shield Aura
    if (this.stats.iceShieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.fill();
      ctx.restore();
    }

    // Poison Bubbles Overlay
    if (this.stats.poisonTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weapon data to render
    let weaponData: any = this.currentSword;
    if (this.activeTool === 'axe') weaponData = this.currentAxe;
    if (this.activeTool === 'pickaxe') weaponData = this.currentPickaxe;

    // Character Pixel Art
    PixelArtRenderer.renderCharacter(
      ctx,
      this.stats.appearance,
      this.stats.playerClass,
      this.walkProgress,
      this.facingAngle,
      this.hurtTimer > 0,
      this.activeTool,
      weaponData
    );

    // Render Equipped Tool in hand / swinging
    ctx.save();
    let swingAngle = this.facingAngle;
    if (this.isSwinging) {
      const swingArc = (this.swingProgress - 0.5) * 2.2;
      swingAngle += swingArc;
    } else if (this.isWhirlwind) {
      swingAngle = this.whirlwindProgress * Math.PI * 4;
    }

    ctx.translate(Math.cos(this.facingAngle) * 8, -4);
    PixelArtRenderer.renderTool(ctx, this.activeTool, weaponData, swingAngle);
    ctx.restore();

    // Whirlwind slice FX circle
    if (this.isWhirlwind) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Render Pet Companion if active
    if (this.stats.activePet) {
      PixelArtRenderer.renderPet(ctx, this.stats.activePet, this.petX, this.petY, this.petTime);
    }
  }
}

export class Enemy {
  public id: number;
  public x: number;
  public y: number;
  public vx: number = 0;
  public vy: number = 0;
  public config: EnemyConfig;
  public hp: number;
  public isDead: boolean = false;
  public elementalStatuses: Partial<Record<'burn' | 'freeze' | 'shock' | 'poison', number>> = {};
  public stunTimer: number = 0;
  public deathTimer: number = 0;
  public hurtTimer: number = 0;
  public telegraphTimer: number = 0;
  public attackCooldown: number = 0;
  public facingAngle: number = 0;
  public hopTimer: number = 0;
  public phase: number = 1;
  public isAggro: boolean = false;

  constructor(id: number, x: number, y: number, config: EnemyConfig) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.config = config;
    this.hp = config.hp;
  }

  public update(
    dt: number, 
    playerX: number, 
    playerY: number, 
    particles: ParticlePool,
    spawnProjectile: (p: Projectile) => void,
    spawnMinion?: (config: EnemyConfig, x: number, y: number) => void
  ) {
    if (this.isDead) {
      this.deathTimer += dt;
      return;
    }

    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.telegraphTimer > 0) this.telegraphTimer -= dt;

    // Tick elemental status durations
    const statusKeys = Object.keys(this.elementalStatuses) as Array<'burn' | 'freeze' | 'shock' | 'poison'>;
    for (const key of statusKeys) {
      const rem = this.elementalStatuses[key];
      if (rem !== undefined) {
        const next = rem - dt;
        if (next <= 0) delete this.elementalStatuses[key];
        else this.elementalStatuses[key] = next;
      }
    }

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.vx *= 0.82;
      this.vy *= 0.82;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      return;
    }

    this.hopTimer += dt * 4;

    const dist = getDistance(this.x, this.y, playerX, playerY);
    const dx = playerX - this.x;
    const dy = playerY - this.y;
    this.facingAngle = Math.atan2(dy, dx);

    // AI Behaviors
    if (this.config.behavior === 'wander') {
      // Peaceful mystical animals roam gently across the realm
      if (this.attackCooldown <= 0) {
        this.attackCooldown = 2.5 + Math.random() * 2.5;
        const a = Math.random() * Math.PI * 2;
        this.vx = Math.cos(a) * this.config.speed * 0.55;
        this.vy = Math.sin(a) * this.config.speed * 0.55;
        this.facingAngle = a;
      } else {
        this.vx *= 0.992;
        this.vy *= 0.992;
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      return;
    } else if (this.config.behavior === 'chase') {
      if (dist < 480 || this.isAggro) {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        this.vx += (nx * this.config.speed - this.vx) * 0.16;
        this.vy += (ny * this.config.speed - this.vy) * 0.16;
      } else {
        this.vx *= 0.9;
        this.vy *= 0.9;
      }
    } else if (this.config.behavior === 'spider') {
      // Spider: fast crawl + leap attack + web spit
      if (dist < 320 && this.attackCooldown <= 0) {
        this.attackCooldown = 2.4;
        this.telegraphTimer = 0.3;
        // Shoot slowing web projectile
        spawnProjectile({
          id: Math.random(),
          x: this.x,
          y: this.y,
          vx: (dx / dist) * 240,
          vy: (dy / dist) * 240,
          damage: 10,
          radius: 7,
          color: '#ffffff',
          fromPlayer: false,
          life: 2.0,
          isWeb: true
        });
      }

      if (this.telegraphTimer > 0) {
        // Quick leap burst
        this.vx = (dx / dist) * this.config.speed * 2.2;
        this.vy = (dy / dist) * this.config.speed * 2.2;
      } else {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        this.vx += (nx * this.config.speed - this.vx) * 0.22;
        this.vy += (ny * this.config.speed - this.vy) * 0.22;
      }
    } else if (this.config.behavior === 'witch') {
      // Witch: floats, kites, teleports when too close, casts dark magic
      const idealDist = 220;
      if (dist < idealDist - 40) {
        // Teleport away!
        if (this.attackCooldown <= 0) {
          this.x += (Math.random() - 0.5) * 240;
          this.y += (Math.random() - 0.5) * 240;
          particles.emitDemonDarkness(this.x, this.y, 16);
          this.attackCooldown = 2.5;
        }
      } else {
        this.vx += (dx / dist * this.config.speed * 0.5 - this.vx) * 0.12;
        this.vy += (dy / dist * this.config.speed * 0.5 - this.vy) * 0.12;
      }

      if (this.attackCooldown <= 0 && dist < 400) {
        this.attackCooldown = 2.2;
        spawnProjectile({
          id: Math.random(),
          x: this.x,
          y: this.y,
          vx: (dx / dist) * 190,
          vy: (dy / dist) * 190,
          damage: this.config.damage,
          radius: 8,
          color: '#c084fc',
          fromPlayer: false,
          life: 2.5
        });
      }
    } else if (this.config.behavior === 'kite') {
      const idealDist = 180;
      if (dist < idealDist - 30) {
        this.vx += (-dx / dist * this.config.speed - this.vx) * 0.15;
        this.vy += (-dy / dist * this.config.speed - this.vy) * 0.15;
      } else if (dist > idealDist + 40 && dist < 450) {
        this.vx += (dx / dist * this.config.speed - this.vx) * 0.15;
        this.vy += (dy / dist * this.config.speed - this.vy) * 0.15;
      }

      if (this.attackCooldown <= 0 && dist < 360) {
        this.attackCooldown = this.config.attackCooldown;
        const isArrow = this.config.type === 'skeleton_archer';
        spawnProjectile({
          id: Math.random(),
          x: this.x,
          y: this.y,
          vx: (dx / dist) * 240,
          vy: (dy / dist) * 240,
          damage: this.config.damage,
          radius: isArrow ? 5 : 7,
          color: isArrow ? '#cbd5e1' : (this.config.type === 'frost_sprite' ? '#38bdf8' : '#f97316'),
          fromPlayer: false,
          life: 2.4,
          isArrow
        });
      }
    } else if (this.config.behavior === 'boss') {
      const hpPct = this.hp / this.config.maxHp;
      if (hpPct < 0.3) {
        this.phase = 3;
      } else if (hpPct < 0.65) {
        this.phase = 2;
      } else {
        this.phase = 1;
      }

      const bossSpeed = this.config.speed * (this.phase === 3 ? 1.4 : 1.0);
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      this.vx += (nx * bossSpeed - this.vx) * 0.1;
      this.vy += (ny * bossSpeed - this.vy) * 0.1;

      if (this.attackCooldown <= 0) {
        this.attackCooldown = this.phase === 3 ? 1.4 : (this.phase === 2 ? 2.0 : 2.8);
        sound.playBossRoar();

        if (this.config.type === 'lich_king') {
          // Rey Liche 3 Phases:
          // Phase 1: Summons zombies
          // Phase 2: Meteor storm
          // Phase 3: Fast teleport & necrotic barrage
          if (this.phase === 1 && spawnMinion) {
            spawnMinion({
              type: 'zombie',
              name: 'Siervo Zombi',
              hp: 55,
              maxHp: 55,
              damage: 12,
              speed: 65,
              color: '#15803d',
              size: 15,
              xpValue: 20,
              goldDrop: 10,
              woodDrop: 0,
              behavior: 'chase',
              attackRange: 22,
              attackCooldown: 1.5
            }, this.x + (Math.random() - 0.5) * 80, this.y + (Math.random() - 0.5) * 80);
          } else if (this.phase === 2) {
            // Meteor Rain
            for (let m = 0; m < 5; m++) {
              spawnProjectile({
                id: Math.random(),
                x: playerX + (Math.random() - 0.5) * 180,
                y: playerY - 200,
                vx: (Math.random() - 0.5) * 50,
                vy: 220,
                damage: 24,
                radius: 11,
                color: '#ef4444',
                fromPlayer: false,
                life: 1.8,
                isMeteor: true
              });
            }
          } else {
            // Phase 3: Teleport & 12-way dark burst
            this.x = playerX + (Math.random() - 0.5) * 160;
            this.y = playerY + (Math.random() - 0.5) * 160;
            particles.emitDemonDarkness(this.x, this.y, 25);
            for (let i = 0; i < 12; i++) {
              const a = (Math.PI * 2 / 12) * i;
              spawnProjectile({
                id: Math.random(),
                x: this.x,
                y: this.y,
                vx: Math.cos(a) * 210,
                vy: Math.sin(a) * 210,
                damage: 22,
                radius: 8,
                color: '#a855f7',
                fromPlayer: false,
                life: 3.0
              });
            }
          }
        } else if (this.config.type === 'spider_queen') {
          // Spider Queen: summons spiderlings & radial venom
          if (spawnMinion && Math.random() < 0.6) {
            spawnMinion({
              type: 'spiderling',
              name: 'Cría de Araña',
              hp: 30,
              maxHp: 30,
              damage: 8,
              speed: 130,
              color: '#27272a',
              size: 11,
              xpValue: 15,
              goldDrop: 8,
              woodDrop: 0,
              behavior: 'spider',
              attackRange: 20,
              attackCooldown: 1.2
            }, this.x + (Math.random() - 0.5) * 60, this.y + (Math.random() - 0.5) * 60);
          }
          // Venom slam
          for (let i = 0; i < 8; i++) {
            const a = (Math.PI * 2 / 8) * i;
            spawnProjectile({
              id: Math.random(),
              x: this.x,
              y: this.y,
              vx: Math.cos(a) * 180,
              vy: Math.sin(a) * 180,
              damage: 18,
              radius: 8,
              color: '#22c55e',
              fromPlayer: false,
              life: 2.5
            });
          }
        } else if (this.config.type === 'prism_chimera') {
          // Imagination Realm Boss: rainbow prism volley + phase burst
          const count = this.phase === 3 ? 14 : this.phase === 2 ? 10 : 7;
          const colors = ['#f472b6', '#38bdf8', '#facc15', '#a855f7', '#4ade80'];
          for (let i = 0; i < count; i++) {
            const a = (Math.PI * 2 / count) * i + this.hopTimer * 0.2;
            spawnProjectile({
              id: Math.random(),
              x: this.x,
              y: this.y,
              vx: Math.cos(a) * 205,
              vy: Math.sin(a) * 205,
              damage: Math.round(this.config.damage * 0.72),
              radius: 9,
              color: colors[i % colors.length],
              fromPlayer: false,
              life: 3.1
            });
          }
        } else {
          // Enhanced Elemental Boss Barrage (scales sharply with phase 1 -> 2 -> 3!)
          const projectileCount = this.phase === 3 ? 14 : (this.phase === 2 ? 9 : 6);
          const elemColor =
            this.config.elementTag === 'lava' ? '#f97316' :
            this.config.elementTag === 'fire' ? '#ef4444' :
            this.config.elementTag === 'ice' ? '#38bdf8' : '#a855f7';
          for (let i = 0; i < projectileCount; i++) {
            const angle = (Math.PI * 2 / projectileCount) * i + (this.phase >= 2 ? this.hopTimer * 0.1 : 0);
            spawnProjectile({
              id: Math.random(),
              x: this.x,
              y: this.y,
              vx: Math.cos(angle) * (this.phase === 3 ? 225 : 190),
              vy: Math.sin(angle) * (this.phase === 3 ? 225 : 190),
              damage: Math.round(this.config.damage * 0.7),
              radius: 8,
              color: elemColor,
              fromPlayer: false,
              life: 3.0
            });
          }
        }
      }
    } else if (this.config.behavior === 'treant') {
      // El Bosque Vivo: Árbol Maldito Mini-Boss
      if (dist < 400 && this.attackCooldown <= 0) {
        this.attackCooldown = 3.2;
        sound.playBossRoar();
        particles.emitWoodChips(this.x, this.y, 20);
        // Root spikes & thorn burst
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 / 8) * i;
          spawnProjectile({
            id: Math.random(),
            x: this.x,
            y: this.y,
            vx: Math.cos(a) * 160,
            vy: Math.sin(a) * 160,
            damage: 22,
            radius: 8,
            color: '#15803d',
            fromPlayer: false,
            life: 2.8
          });
        }
      }
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      this.vx += (nx * this.config.speed - this.vx) * 0.12;
      this.vy += (ny * this.config.speed - this.vy) * 0.12;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  public takeDamage(amount: number, particles: ParticlePool): boolean {
    if (this.isDead) return false;

    let dmg = amount;
    // Armored skeleton takes 50% less physical damage
    if (this.config.type === 'skeleton_armored') {
      dmg = Math.round(dmg * 0.5);
    }

    this.hp -= dmg;
    this.hurtTimer = 0.14;
    sound.playEnemyHit();

    if (this.config.type.includes('skeleton')) {
      particles.emitBoneShards(this.x, this.y, 10);
    } else if (this.config.type === 'zombie' || this.config.type.includes('spider')) {
      particles.emitPoisonSplatter(this.x, this.y, 8);
    } else if (this.config.type === 'cursed_treant') {
      particles.emitWoodChips(this.x, this.y, 12);
    } else if (this.config.type.includes('magma') || this.config.type.includes('fire')) {
      particles.emitFire(this.x, this.y, 8);
    } else {
      particles.emitHitSparks(this.x, this.y, 8);
    }

    if (this.hp <= 0) {
      this.isDead = true;
      this.deathTimer = 0;
      sound.playEnemyDeath();
      return true;
    }
    return false;
  }

  public render(ctx: CanvasRenderingContext2D) {
    if (this.isDead && this.deathTimer > 0.45) return;
    PixelArtRenderer.renderEnemy(ctx, this, this.hopTimer);
  }
}

export class Tree {
  public data: TreeEntity;
  public isFelled: boolean = false;

  constructor(data: TreeEntity) {
    this.data = data;
  }

  public get x() { return this.data.x; }
  public get y() { return this.data.y; }

  public update(dt: number) {
    if (this.data.shakeTime > 0) this.data.shakeTime -= dt;
    if (this.isFelled) {
      this.data.respawnTimer += dt;
      if (this.data.respawnTimer >= this.data.maxRespawnTimer) {
        this.isFelled = false;
        this.data.hp = this.data.maxHp;
        this.data.respawnTimer = 0;
      }
    }
  }

  public takeHit(amount: number, particles: ParticlePool): { felled: boolean } {
    if (this.isFelled) return { felled: false };
    this.data.hp -= amount;
    this.data.shakeTime = 0.18;
    sound.playTreeHit();
    particles.emitWoodChips(this.x, this.y, 8);

    if (this.data.hp <= 0) {
      this.isFelled = true;
      this.data.respawnTimer = 0;
      sound.playTreeFall();
      particles.emitWoodChips(this.x, this.y, 20);
      return { felled: true };
    }
    return { felled: false };
  }

  public render(ctx: CanvasRenderingContext2D) {
    if (this.isFelled) {
      // Tree Stump
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + 4, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.save();
    const shake = this.data.shakeTime > 0 ? Math.sin(this.data.shakeTime * 40) * 4 : 0;
    ctx.translate(this.x + shake, this.y);

    // Trunk
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-6, -4, 12, 18);

    // Foliage layers
    const foliageColor =
      this.data.type === 'ancient'
        ? '#14532d'
        : this.data.type === 'mystic'
          ? '#7e22ce'
          : this.data.type === 'autumn'
            ? '#d97706'
            : this.data.type === 'oak'
              ? '#166534'
              : '#15803d';
    const radius = this.data.type === 'ancient' || this.data.type === 'mystic' ? 30 : (this.data.type === 'oak' || this.data.type === 'autumn' ? 24 : 20);

    ctx.fillStyle = foliageColor;
    ctx.beginPath();
    ctx.arc(0, -18, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e3a1e';
    ctx.beginPath();
    ctx.arc(0, -28, radius * 0.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

export class OreVein {
  public data: OreVeinEntity;
  public isMined: boolean = false;
  private shakeTimer: number = 0;

  constructor(data: OreVeinEntity) {
    this.data = data;
  }

  public get x() { return this.data.x; }
  public get y() { return this.data.y; }

  public update(dt: number) {
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
  }

  public takeHit(power: number, particles: ParticlePool): { mined: boolean } {
    if (this.isMined) return { mined: false };
    this.data.hp -= power;
    this.shakeTimer = 0.16;
    sound.playEnemyHit();

    let mineralColor = '#cbd5e1';
    if (this.data.type === 'coal') mineralColor = '#475569';
    if (this.data.type === 'iron') mineralColor = '#e2e8f0';
    if (this.data.type === 'gold') mineralColor = '#facc15';
    if (this.data.type === 'diamond') mineralColor = '#38bdf8';
    if (this.data.type === 'ruby') mineralColor = '#fb7185';
    if (this.data.type === 'sapphire') mineralColor = '#60a5fa';
    if (this.data.type === 'emerald') mineralColor = '#4ade80';
    if (this.data.type === 'dream_crystal') mineralColor = '#f0abfc';

    particles.emitStoneDust(this.x, this.y, 8, mineralColor);

    if (this.data.hp <= 0) {
      this.isMined = true;
      particles.emitStoneDust(this.x, this.y, 18, mineralColor);
      return { mined: true };
    }
    return { mined: false };
  }

  public render(ctx: CanvasRenderingContext2D) {
    if (this.isMined) return;
    ctx.save();
    const shake = this.shakeTimer > 0 ? Math.sin(this.shakeTimer * 40) * 3 : 0;
    PixelArtRenderer.renderOreVein(
      ctx,
      this.x + shake,
      this.y,
      this.data.radius,
      this.data.type,
      this.data.hp / this.data.maxHp
    );
    ctx.restore();
  }
}

export class Chest {
  public data: ChestEntity;

  constructor(data: ChestEntity) {
    this.data = data;
  }

  public get x() { return this.data.x; }
  public get y() { return this.data.y; }
  public get isOpen() { return this.data.isOpen; }

  public open(): boolean {
    if (this.data.isOpen) return false;
    this.data.isOpen = true;
    this.data.openAnimTimer = 1.0;
    sound.playChestOpen();
    return true;
  }

  public update(dt: number) {
    if (this.data.openAnimTimer > 0) {
      this.data.openAnimTimer -= dt * 2;
    }
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);

    const isLidOpen = this.data.isOpen;
    const bounce = this.data.openAnimTimer > 0 ? Math.sin(this.data.openAnimTimer * Math.PI) * 5 : 0;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chest Box (Wooden base)
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(-14, -6, 28, 16);

    // Gold Trim & Corner Brackets
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(-14, -6, 3, 16);
    ctx.fillRect(11, -6, 3, 16);
    ctx.fillRect(-14, 8, 28, 2);

    // Lock / Keyhole
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-3, 0, 6, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1, 2, 2, 3);

    // Lid (Open or Closed)
    ctx.fillStyle = '#a16207';
    if (isLidOpen) {
      ctx.fillRect(-14, -18 - bounce, 28, 10);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-14, -18 - bounce, 28, 2);
    } else {
      ctx.fillRect(-15, -12, 30, 8);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-15, -6, 30, 2);
    }

    ctx.restore();
  }
}

/**
 * Pooled Particle System with Zero Garbage Collection
 * Pre-allocates fixed ring buffer of particle slots to maintain 60 FPS
 */

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'square' | 'cross' | 'leaf';
  rotation: number;
  vRot: number;
  alpha: number;
}

export class ParticlePool {
  private pool: Particle[];
  private maxParticles: number;
  private nextIndex: number = 0;

  constructor(capacity: number = 650) {
    this.maxParticles = capacity;
    this.pool = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#fff',
        shape: 'circle',
        rotation: 0,
        vRot: 0,
        alpha: 1
      };
    }
  }

  public emit(
    x: number,
    y: number,
    count: number,
    config: {
      color?: string | string[];
      minSpeed?: number;
      maxSpeed?: number;
      minSize?: number;
      maxSize?: number;
      minLife?: number;
      maxLife?: number;
      shape?: 'circle' | 'square' | 'cross' | 'leaf';
      spread?: number;
      angle?: number;
    }
  ) {
    const minSpeed = config.minSpeed ?? 40;
    const maxSpeed = config.maxSpeed ?? 180;
    const minSize = config.minSize ?? 2;
    const maxSize = config.maxSize ?? 5;
    const minLife = config.minLife ?? 0.3;
    const maxLife = config.maxLife ?? 0.7;
    const shape = config.shape ?? 'circle';
    const baseAngle = config.angle ?? 0;
    const spread = config.spread ?? Math.PI * 2;

    for (let i = 0; i < count; i++) {
      const p = this.pool[this.nextIndex];
      this.nextIndex = (this.nextIndex + 1) % this.maxParticles;

      p.active = true;
      p.x = x + (Math.random() * 8 - 4);
      p.y = y + (Math.random() * 8 - 4);

      const a = baseAngle + (Math.random() - 0.5) * spread;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      p.vx = Math.cos(a) * speed;
      p.vy = Math.sin(a) * speed;

      p.size = minSize + Math.random() * (maxSize - minSize);
      p.maxLife = minLife + Math.random() * (maxLife - minLife);
      p.life = p.maxLife;

      if (Array.isArray(config.color)) {
        p.color = config.color[Math.floor(Math.random() * config.color.length)];
      } else {
        p.color = config.color ?? '#fbbf24';
      }

      p.shape = shape;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 8;
      p.alpha = 1;
    }
  }

  public emitWoodChips(x: number, y: number, count: number = 8) {
    this.emit(x, y, count, {
      color: ['#854d0e', '#a16207', '#ca8a04', '#d97706'],
      minSpeed: 60,
      maxSpeed: 190,
      minSize: 3,
      maxSize: 6,
      minLife: 0.3,
      maxLife: 0.6,
      shape: 'square'
    });
  }

  public emitStoneDust(x: number, y: number, count: number = 8, mineralColor?: string) {
    const colors = mineralColor 
      ? [mineralColor, '#94a3b8', '#64748b', '#cbd5e1']
      : ['#64748b', '#94a3b8', '#475569', '#cbd5e1'];
    this.emit(x, y, count, {
      color: colors,
      minSpeed: 40,
      maxSpeed: 160,
      minSize: 2,
      maxSize: 5,
      minLife: 0.3,
      maxLife: 0.55,
      shape: 'square'
    });
  }

  public emitBoneShards(x: number, y: number, count: number = 8) {
    this.emit(x, y, count, {
      color: ['#f8fafc', '#e2e8f0', '#cbd5e1'],
      minSpeed: 70,
      maxSpeed: 180,
      minSize: 2,
      maxSize: 5,
      minLife: 0.3,
      maxLife: 0.6,
      shape: 'square'
    });
  }

  public emitPoisonSplatter(x: number, y: number, count: number = 6) {
    this.emit(x, y, count, {
      color: ['#22c55e', '#84cc16', '#4ade80', '#15803d'],
      minSpeed: 30,
      maxSpeed: 100,
      minSize: 3,
      maxSize: 6,
      minLife: 0.4,
      maxLife: 0.8,
      shape: 'circle'
    });
  }

  public emitWaterSplash(x: number, y: number, count: number = 8) {
    this.emit(x, y, count, {
      color: ['#38bdf8', '#0ea5e9', '#7dd3fc', '#ffffff'],
      minSpeed: 40,
      maxSpeed: 130,
      minSize: 2,
      maxSize: 5,
      minLife: 0.3,
      maxLife: 0.6,
      shape: 'circle'
    });
  }

  public emitPetGlow(x: number, y: number) {
    this.emit(x, y, 2, {
      color: ['#fef08a', '#67e8f9', '#f472b6'],
      minSpeed: 15,
      maxSpeed: 45,
      minSize: 2,
      maxSize: 4,
      minLife: 0.25,
      maxLife: 0.5,
      shape: 'circle'
    });
  }

  public emitHitSparks(x: number, y: number, count: number = 10, color?: string) {
    this.emit(x, y, count, {
      color: color ?? ['#ef4444', '#f97316', '#fbbf24'],
      minSpeed: 80,
      maxSpeed: 240,
      minSize: 2,
      maxSize: 5,
      minLife: 0.2,
      maxLife: 0.4,
      shape: 'circle'
    });
  }

  public emitLevelUp(x: number, y: number) {
    this.emit(x, y, 35, {
      color: ['#fef08a', '#facc15', '#eab308', '#ffffff'],
      minSpeed: 70,
      maxSpeed: 210,
      minSize: 3,
      maxSize: 7,
      minLife: 0.5,
      maxLife: 1.0,
      shape: 'cross'
    });
  }

  public emitHeal(x: number, y: number) {
    this.emit(x, y, 14, {
      color: ['#4ade80', '#22c55e', '#86efac'],
      minSpeed: 30,
      maxSpeed: 110,
      minSize: 3,
      maxSize: 6,
      minLife: 0.4,
      maxLife: 0.8,
      shape: 'cross'
    });
  }

  public emitFrost(x: number, y: number, count: number = 10) {
    this.emit(x, y, count, {
      color: ['#67e8f9', '#38bdf8', '#bae6fd', '#ffffff'],
      minSpeed: 40,
      maxSpeed: 150,
      minSize: 2,
      maxSize: 5,
      minLife: 0.3,
      maxLife: 0.6,
      shape: 'square'
    });
  }

  public emitFire(x: number, y: number, count: number = 12) {
    this.emit(x, y, count, {
      color: ['#ef4444', '#f97316', '#fbbf24', '#e11d48'],
      minSpeed: 50,
      maxSpeed: 180,
      minSize: 3,
      maxSize: 6,
      minLife: 0.25,
      maxLife: 0.5,
      shape: 'circle'
    });
  }

  public emitDemonDarkness(x: number, y: number, count: number = 12) {
    this.emit(x, y, count, {
      color: ['#581c87', '#7e22ce', '#3b0764', '#c084fc'],
      minSpeed: 40,
      maxSpeed: 160,
      minSize: 3,
      maxSize: 7,
      minLife: 0.4,
      maxLife: 0.8,
      shape: 'circle'
    });
  }

  public update(dt: number) {
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rotation += p.vRot * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.pool[i];
      if (!p.active || p.alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.shape === 'square') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else if (p.shape === 'cross') {
        const s = p.size;
        ctx.fillRect(-s / 2, -s / 6, s, s / 3);
        ctx.fillRect(-s / 6, -s / 2, s / 3, s);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
    ctx.restore();
  }
}

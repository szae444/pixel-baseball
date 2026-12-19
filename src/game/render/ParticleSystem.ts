export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  size: 2 | 3;
  color: string;
  twinkle?: boolean;
}

const BAT_SPARK_COLORS = ['#FFFDF0', '#FFE869', '#F7B731', '#FF9F43'];
const DIRT_COLORS = ['#C9905B', '#B07645', '#D9A978', '#8F5B32'];
const FIREWORK_PALETTES = [
  ['#FFF8C4', '#FF595E', '#FF924C'],
  ['#FFF8C4', '#FFCA3A', '#8AC926'],
  ['#FFF8C4', '#1982C4', '#6FFFE9'],
  ['#FFF8C4', '#FF66C4', '#C77DFF'],
];

export class ParticleSystem {
  private particles: PixelParticle[] = [];

  public get count(): number {
    return this.particles.length;
  }

  public clear(): void {
    this.particles.length = 0;
  }

  /**
   * Radial gold/white pixel burst on bat-ball contact.
   * power: ~0.3 (weak/bunt) to 1.0+ (barrel/home run).
   */
  public spawnBatSparks(x: number, y: number, power: number): void {
    const clampedPower = Math.max(0.25, Math.min(1.5, power));
    const count = Math.round(10 + clampedPower * 16);

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = (38 + Math.random() * 88) * clampedPower;
      const isHot = i % 3 === 0;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18 * clampedPower,
        gravity: 165,
        drag: 0.94,
        life: 0,
        maxLife: 0.22 + Math.random() * 0.24,
        size: isHot || clampedPower > 0.85 ? 3 : 2,
        color: BAT_SPARK_COLORS[i % BAT_SPARK_COLORS.length],
        twinkle: isHot,
      });
    }
  }

  /**
   * Warm clay dirt puffs for dives, slides, and ball bounces.
   */
  public spawnDirtPuff(x: number, y: number, count = 8): void {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI; // upward fan
      const speed = 14 + Math.random() * 44;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 3,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.7 - 10,
        gravity: 95,
        drag: 0.9,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.28,
        size: Math.random() < 0.45 ? 3 : 2,
        color: DIRT_COLORS[i % DIRT_COLORS.length],
      });
    }
  }

  /**
   * Colorful 16-bit stadium fireworks in the upper sky on Home Runs!
   */
  public spawnFireworks(canvasW: number, canvasH: number): void {
    const burstCount = 3;
    for (let b = 0; b < burstCount; b++) {
      const cx = canvasW * (0.2 + b * 0.3) + (Math.random() - 0.5) * 36;
      const cy = canvasH * (0.14 + Math.random() * 0.2);
      const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const sparks = 18;

      for (let i = 0; i < sparks; i++) {
        const angle = (Math.PI * 2 * i) / sparks + (Math.random() - 0.5) * 0.2;
        const speed = 26 + Math.random() * 58;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 54,
          drag: 0.96,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          size: i % 2 === 0 ? 3 : 2,
          color: palette[i % palette.length],
          twinkle: true,
        });
      }
    }
  }

  public update(dt: number): void {
    if (dt <= 0 || this.particles.length === 0) return;

    const frameFactor = dt * 60;
    let writeIdx = 0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) continue;

      const damp = Math.pow(p.drag, frameFactor);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      this.particles[writeIdx++] = p;
    }

    this.particles.length = writeIdx;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    if (this.particles.length === 0) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const progress = p.life / p.maxLife;
      // Crisp 16-bit blink-out in final 25% of lifetime
      if (progress > 0.75 && Math.floor(p.life * 28) % 2 === 0) continue;

      ctx.fillStyle = p.twinkle && Math.floor(p.life * 20) % 3 === 0 ? '#FFFFFF' : p.color;
      const half = p.size === 3 ? 1 : 1;
      ctx.fillRect(Math.round(p.x) - half, Math.round(p.y) - half, p.size, p.size);
    }

    ctx.restore();
  }
}

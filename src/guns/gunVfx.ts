import type { WeaponSpec } from '../data/types';
import {
  DEFAULT_GUN_SKIN_ID,
  getSkinConfig,
  type GunSkinId,
  type GunSkinVfxType,
} from './gunSkins';

export interface Vec2 {
  x: number;
  y: number;
}

export interface SpawnSkinVfxOptions {
  skinId: GunSkinId;
  angle?: number;
  intensity?: number;
  overcharge?: boolean;
}

interface VfxEffect {
  active: boolean;
  type: GunSkinVfxType;
  skinId: GunSkinId;
  x: number;
  y: number;
  hitX: number;
  hitY: number;
  angle: number;
  life: number;
  maxLife: number;
  intensity: number;
  overcharge: boolean;
  seed: number;
}

const VFX_POOL_SIZE = 96;

/**
 * Deterministic-friendly jagged lightning bolt helper shared between Void skin,
 * Overcharge arcs, muzzle discharge, and bullet beam visuals.
 */
export function drawProceduralLightning(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
  displace: number,
  seed = 0
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const segs = 9;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jitterA = Math.sin(seed * 17.3 + i * 9.7);
    const jitterB = Math.cos(seed * 13.1 + i * 6.3);
    const px = x1 + (x2 - x1) * t + jitterA * displace * 0.35;
    const py = y1 + (y2 - y1) * t + jitterB * displace;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export class SkinVfxEngine {
  private effects: VfxEffect[] = [];

  constructor() {
    for (let i = 0; i < VFX_POOL_SIZE; i++) {
      this.effects.push({
        active: false,
        type: 'basic',
        skinId: DEFAULT_GUN_SKIN_ID,
        x: 0,
        y: 0,
        hitX: 0,
        hitY: 0,
        angle: 0,
        life: 0,
        maxLife: 0.4,
        intensity: 1,
        overcharge: false,
        seed: i * 1.37,
      });
    }
  }

  public clear(): void {
    for (const fx of this.effects) fx.active = false;
  }

  public spawnSkinVFX(
    type: GunSkinVfxType,
    startPos: Vec2,
    hitPos: Vec2,
    options: SpawnSkinVfxOptions
  ): void {
    const cfg = getSkinConfig(options.skinId);
    const duration =
      type === 'reload_aura'
        ? 1.4
        : type === 'headshot'
        ? 0.85
        : type === 'muzzle_cone'
        ? 0.46
        : type === 'hit'
        ? 0.54
        : 0.36;

    const angle =
      options.angle ??
      Math.atan2(hitPos.y - startPos.y, hitPos.x - startPos.x);

    for (const fx of this.effects) {
      if (!fx.active) {
        fx.active = true;
        fx.type = type;
        fx.skinId = cfg.id;
        fx.x = startPos.x;
        fx.y = startPos.y;
        fx.hitX = hitPos.x;
        fx.hitY = hitPos.y;
        fx.angle = angle;
        fx.life = duration;
        fx.maxLife = duration;
        fx.intensity = options.intensity ?? 1;
        fx.overcharge = Boolean(options.overcharge);
        fx.seed = Math.random() * 100;
        return;
      }
    }
  }

  public update(dt: number): void {
    for (const fx of this.effects) {
      if (!fx.active) continue;
      fx.life -= dt;
      if (fx.life <= 0) {
        fx.active = false;
      }
    }
  }

  public renderWorldEffects(ctx: CanvasRenderingContext2D, elapsed: number): void {
    for (const fx of this.effects) {
      if (!fx.active) continue;
      const p = 1 - fx.life / fx.maxLife;
      const fade = Math.max(0, 1 - p);

      switch (fx.skinId) {
        case 'lava':
          this.renderLavaEffect(ctx, fx, p, fade);
          break;
        case 'sakura':
          this.renderSakuraEffect(ctx, fx, p, fade);
          break;
        case 'void':
          this.renderVoidEffect(ctx, fx, p, fade, elapsed);
          break;
        case 'cryo':
          this.renderCryoEffect(ctx, fx, p, fade);
          break;
        case 'plasma':
        default:
          this.renderPlasmaEffect(ctx, fx, p, fade);
          break;
      }
    }
  }

  /**
   * Renders continuous aura & Q/E Hold-Breath Overcharge VFX around weapon muzzle.
   */
  public renderContinuousWeaponAura(
    ctx: CanvasRenderingContext2D,
    skinId: GunSkinId,
    muzzleX: number,
    muzzleY: number,
    aimAngle: number,
    aiming: boolean,
    holdingBreath: boolean,
    elapsed: number
  ): void {
    const cfg = getSkinConfig(skinId);
    const id = cfg.id;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(muzzleX, muzzleY);

    const activeScale = holdingBreath ? 1.45 : aiming ? 1.0 : 0.72;
    const baseR = 20 * activeScale;

    // Central luminous Overcharge / aiming aura when active
    if (holdingBreath || aiming) {
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, baseR * 1.4);
      aura.addColorStop(0, holdingBreath ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.16)');
      aura.addColorStop(0.55, `rgba(${cfg.accentRgb}, ${holdingBreath ? 0.5 : 0.25})`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (id === 'void') {
      // Orbiting indigo void halo + live procedural lightning arcs
      const count = holdingBreath ? 3 : aiming ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const a = elapsed * (holdingBreath ? 12 : 6) + i * 2.1;
        const r = holdingBreath ? 30 : 18;
        const x2 = Math.cos(a) * r;
        const y2 = Math.sin(a) * r;
        drawProceduralLightning(ctx, -Math.cos(aimAngle) * 24, -Math.sin(aimAngle) * 24, x2, y2, '#e879f9', holdingBreath ? 2.2 : 1.4, holdingBreath ? 12 : 7, elapsed * 14 + i);
        drawProceduralLightning(ctx, -Math.cos(aimAngle) * 24, -Math.sin(aimAngle) * 24, x2, y2, '#ffffff', 0.9, 6, elapsed * 14 + i);
      }
      if (holdingBreath) {
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, elapsed * 4, elapsed * 4 + Math.PI * 1.3);
        ctx.stroke();
      }
    } else if (id === 'sakura') {
      // Drifting sakura petals + golden halo on Overcharge
      const petalCount = holdingBreath ? 6 : aiming ? 4 : 2;
      for (let i = 0; i < petalCount; i++) {
        const a = elapsed * (holdingBreath ? 2.6 : 1.5) + (i * Math.PI * 2) / petalCount;
        const dist = (holdingBreath ? 24 : 15) + Math.sin(elapsed * 3 + i) * 4;
        ctx.save();
        ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist);
        ctx.rotate(a + elapsed * 2);
        ctx.fillStyle = i % 2 === 0 ? '#ff85c0' : '#ffd6eb';
        ctx.beginPath();
        ctx.ellipse(0, 0, holdingBreath ? 4.8 : 3.5, holdingBreath ? 2.4 : 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (holdingBreath) {
        ctx.strokeStyle = '#e8b96a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (id === 'lava') {
      // Rising molten volcanic embers + scorching ember ring during Overcharge
      const emberCount = holdingBreath ? 7 : aiming ? 4 : 2;
      for (let i = 0; i < emberCount; i++) {
        const phase = (elapsed * (holdingBreath ? 2.4 : 1.4) + i * 0.37) % 1;
        const ex = Math.sin(i * 4.1 + elapsed * 3) * (holdingBreath ? 18 : 11);
        const ey = -phase * (holdingBreath ? 34 : 20) + 8;
        ctx.fillStyle = i % 2 === 0 ? '#ffee55' : '#ff5500';
        ctx.globalAlpha = (1 - phase) * (holdingBreath ? 0.95 : 0.72);
        ctx.beginPath();
        ctx.arc(ex, ey, (holdingBreath ? 3.1 : 2.1) * (1 - phase * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (holdingBreath) {
        ctx.strokeStyle = '#ff5500';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.9, -elapsed * 3, -elapsed * 3 + Math.PI * 1.45);
        ctx.stroke();
      }
    } else if (id === 'cryo') {
      // Orbiting geometric diamond ice shards + snowflake shimmer
      const shardCount = holdingBreath ? 5 : aiming ? 3 : 2;
      for (let i = 0; i < shardCount; i++) {
        const a = -elapsed * (holdingBreath ? 3.2 : 1.8) + (i * Math.PI * 2) / shardCount;
        const r = holdingBreath ? 25 : 15;
        ctx.save();
        ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#7df9ff';
        const sz = holdingBreath ? 4.8 : 3.2;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.45, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.45, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if (holdingBreath) {
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, baseR, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Plasma: sleek orbiting cyan motes & Overcharge energy ring
      const count = holdingBreath ? 4 : aiming ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const a = elapsed * (holdingBreath ? 4.2 : 2.4) + (i * Math.PI * 2) / count;
        const r = holdingBreath ? 22 : 12;
        ctx.fillStyle = i === 0 ? '#ffffff' : '#00f0ff';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, holdingBreath ? 2.6 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (holdingBreath) {
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.85, elapsed * 3.5, elapsed * 3.5 + Math.PI * 1.4);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private renderPlasmaEffect(
    ctx: CanvasRenderingContext2D,
    fx: VfxEffect,
    p: number,
    fade: number
  ): void {
    const mult = fx.overcharge ? 1.38 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (fx.type === 'muzzle_cone' || fx.type === 'basic') {
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.angle);
      ctx.globalAlpha = fade;
      // Expanding cyan shockwave ellipse(s)
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.6 * fade + 0.8;
      ctx.beginPath();
      ctx.ellipse(10 + p * 18, 0, 5 + p * 16 * mult, 12 + p * 36 * mult, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (fx.overcharge) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2 * fade;
        ctx.beginPath();
        ctx.ellipse(24 + p * 28, 0, 4 + p * 12, 9 + p * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const reach = 108 * (0.35 + p * 0.7) * mult * fx.intensity;
      const g = ctx.createRadialGradient(4, 0, 2, 4, 0, reach);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, 'rgba(128, 248, 255, 0.85)');
      g.addColorStop(0.7, 'rgba(0, 240, 255, 0.45)');
      g.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, reach, -0.34, 0.34);
      ctx.closePath();
      ctx.fill();
    } else if (fx.type === 'hit' || fx.type === 'headshot') {
      const isHead = fx.type === 'headshot';
      const r = (isHead ? 115 : 58) * (0.25 + p * 0.85) * mult;
      ctx.translate(fx.hitX, fx.hitY);
      ctx.globalAlpha = fade;

      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.35, '#80f8ff');
      rg.addColorStop(0.7, 'rgba(0, 240, 255, 0.5)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isHead ? '#ffffff' : '#00f0ff';
      ctx.lineWidth = isHead ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.stroke();

      if (isHead) {
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.type === 'reload_aura') {
      ctx.translate(fx.x, fx.y - 84);
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = p * Math.PI * 3.5 + (i * Math.PI) / 3;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#00f0ff';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 62, Math.sin(a) * 24, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderLavaEffect(
    ctx: CanvasRenderingContext2D,
    fx: VfxEffect,
    p: number,
    fade: number
  ): void {
    const mult = fx.overcharge ? 1.4 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (fx.type === 'muzzle_cone' || fx.type === 'basic') {
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.angle);
      ctx.globalAlpha = fade;

      const reach = 136 * (0.3 + p * 0.78) * mult * fx.intensity;
      const g = ctx.createRadialGradient(6, 0, 2, 6, 0, reach);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.28, 'rgba(255, 238, 85, 0.92)');
      g.addColorStop(0.62, 'rgba(255, 85, 0, 0.7)');
      g.addColorStop(1, 'rgba(185, 28, 28, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, reach, -0.45, 0.45);
      ctx.closePath();
      ctx.fill();

      // Blazing magma shockwave ring
      ctx.strokeStyle = '#ff5500';
      ctx.lineWidth = 3.2 * fade + 0.8;
      ctx.beginPath();
      ctx.ellipse(12 + p * 18, 0, 6 + p * 18 * mult, 14 + p * 38 * mult, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Erupting lava embers + smoke puffs
      const count = fx.overcharge ? 14 : 9;
      for (let i = 0; i < count; i++) {
        const frac = (i - (count - 1) / 2) / count;
        const dist = reach * (0.35 + ((fx.seed + i * 17) % 65) / 100);
        const ex = Math.cos(frac * 0.95) * dist;
        const ey = Math.sin(frac * 0.95) * dist - p * 22;
        ctx.fillStyle = i % 2 === 0 ? '#ffee55' : '#ff5500';
        ctx.beginPath();
        ctx.arc(ex, ey, 3.2 * fade + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fx.type === 'hit' || fx.type === 'headshot') {
      const isHead = fx.type === 'headshot';
      const r = (isHead ? 132 : 70) * (0.25 + p * 0.86) * mult;
      ctx.translate(fx.hitX, fx.hitY);
      ctx.globalAlpha = fade;

      const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.3, '#ffee55');
      sg.addColorStop(0.65, 'rgba(255, 85, 0, 0.78)');
      sg.addColorStop(1, 'rgba(185, 28, 28, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Volcanic smoke ring + flying lava sparks
      ctx.strokeStyle = isHead ? '#ffee55' : '#ff5500';
      ctx.lineWidth = isHead ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();

      const emberN = isHead ? 16 : 9;
      for (let i = 0; i < emberN; i++) {
        const a = fx.seed + (i * Math.PI * 2) / emberN;
        const d = r * (0.55 + p * 0.7);
        ctx.fillStyle = i % 2 === 0 ? '#ffee55' : '#ff3300';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, Math.sin(a) * d - p * 26, isHead ? 4.2 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fx.type === 'reload_aura') {
      ctx.translate(fx.x, fx.y - 84);
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.strokeStyle = '#ff5500';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 12, 70, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const a = p * Math.PI * 2.5 + (i * Math.PI * 2) / 10;
        const lift = ((p * 2 + i * 0.1) % 1) * 76;
        ctx.fillStyle = i % 2 === 0 ? '#ffee55' : '#ff5500';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 64, 24 - lift, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderSakuraEffect(
    ctx: CanvasRenderingContext2D,
    fx: VfxEffect,
    p: number,
    fade: number
  ): void {
    const mult = fx.overcharge ? 1.38 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (fx.type === 'muzzle_cone' || fx.type === 'basic') {
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.angle);
      ctx.globalAlpha = fade;

      const reach = 132 * (0.3 + p * 0.78) * mult * fx.intensity;
      const g = ctx.createRadialGradient(4, 0, 2, 4, 0, reach);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.28, 'rgba(255, 214, 235, 0.92)');
      g.addColorStop(0.65, 'rgba(255, 102, 178, 0.65)');
      g.addColorStop(1, 'rgba(190, 24, 93, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, reach, -0.44, 0.44);
      ctx.closePath();
      ctx.fill();

      // Rose-gold shockwave ring
      ctx.strokeStyle = '#ff66b2';
      ctx.lineWidth = 2.6 * fade + 0.8;
      ctx.beginPath();
      ctx.ellipse(10 + p * 18, 0, 5 + p * 16 * mult, 13 + p * 36 * mult, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Burst of spinning sakura petals downrange
      const count = fx.overcharge ? 14 : 9;
      for (let i = 0; i < count; i++) {
        const ang = ((i - (count - 1) / 2) / count) * 0.95;
        const d = reach * (0.35 + ((fx.seed + i * 21) % 62) / 100);
        ctx.save();
        ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d);
        ctx.rotate(p * 5 + i);
        ctx.fillStyle = i % 2 === 0 ? '#ff85c0' : '#ffd6eb';
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.2, 3.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (fx.type === 'hit' || fx.type === 'headshot') {
      const isHead = fx.type === 'headshot';
      const r = (isHead ? 132 : 70) * (0.24 + p * 0.88) * mult;
      ctx.translate(fx.hitX, fx.hitY);
      ctx.globalAlpha = fade;

      const bg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.32, '#ffd6eb');
      bg.addColorStop(0.65, 'rgba(255, 102, 178, 0.72)');
      bg.addColorStop(1, 'rgba(190, 24, 93, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Gold filigree blossom ring
      ctx.strokeStyle = '#e8b96a';
      ctx.lineWidth = isHead ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      // Spinning sakura petals bursting outward
      const petalN = isHead ? 14 : 8;
      for (let i = 0; i < petalN; i++) {
        const a = fx.seed + (i * Math.PI * 2) / petalN + p * 1.4;
        const d = r * (0.45 + p * 0.7);
        ctx.save();
        ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
        ctx.rotate(a + p * 4);
        ctx.fillStyle = i % 2 === 0 ? '#ffb7dc' : '#ff66b2';
        ctx.beginPath();
        ctx.ellipse(0, 0, isHead ? 7.5 : 5.4, isHead ? 3.8 : 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (fx.type === 'reload_aura') {
      ctx.translate(fx.x, fx.y - 84);
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.strokeStyle = '#e8b96a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 68, 25, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = p * Math.PI * 2.8 + (i * Math.PI * 2) / 8;
        ctx.save();
        ctx.translate(Math.cos(a) * 68, Math.sin(a) * 25);
        ctx.rotate(a + p * 4);
        ctx.fillStyle = i % 2 === 0 ? '#ffd6eb' : '#ff66b2';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private renderVoidEffect(
    ctx: CanvasRenderingContext2D,
    fx: VfxEffect,
    p: number,
    fade: number,
    elapsed: number
  ): void {
    const mult = fx.overcharge ? 1.42 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (fx.type === 'muzzle_cone' || fx.type === 'basic') {
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.angle);
      ctx.globalAlpha = fade;

      const reach = 148 * (0.3 + p * 0.78) * mult * fx.intensity;
      const g = ctx.createRadialGradient(4, 0, 2, 4, 0, reach);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.28, 'rgba(245, 208, 254, 0.92)');
      g.addColorStop(0.65, 'rgba(147, 51, 234, 0.68)');
      g.addColorStop(1, 'rgba(59, 7, 100, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, reach, -0.4, 0.4);
      ctx.closePath();
      ctx.fill();

      // Void EMP shockwave ellipse
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.8 * fade + 0.8;
      ctx.beginPath();
      ctx.ellipse(12 + p * 18, 0, 6 + p * 18 * mult, 14 + p * 36 * mult, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Procedural jagged lightning forks blasting downrange
      const boltCount = fx.overcharge ? 3 : 2;
      for (let i = 0; i < boltCount; i++) {
        const dy = (i - (boltCount - 1) / 2) * 34;
        drawProceduralLightning(
          ctx,
          4,
          0,
          reach,
          dy,
          i === 0 ? '#ffffff' : '#e879f9',
          i === 0 ? 2.2 : 1.7,
          24 * mult,
          fx.seed + elapsed * 18 + i
        );
      }
    } else if (fx.type === 'hit' || fx.type === 'headshot') {
      const isHead = fx.type === 'headshot';
      const r = (isHead ? 136 : 72) * (0.25 + p * 0.88) * mult;
      ctx.translate(fx.hitX, fx.hitY);
      ctx.globalAlpha = fade;

      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.28, '#f5d0fe');
      rg.addColorStop(0.65, 'rgba(168, 85, 247, 0.78)');
      rg.addColorStop(1, 'rgba(59, 7, 100, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = isHead ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.stroke();

      // Radial Void lightning strikes
      const rays = isHead ? 6 : 4;
      for (let i = 0; i < rays; i++) {
        const a = fx.seed + (i * Math.PI * 2) / rays;
        drawProceduralLightning(
          ctx,
          0,
          0,
          Math.cos(a) * r * 1.15,
          Math.sin(a) * r * 1.15,
          i % 2 === 0 ? '#ffffff' : '#c084fc',
          isHead ? 2.4 : 1.7,
          16,
          fx.seed + elapsed * 15 + i
        );
      }
    } else if (fx.type === 'reload_aura') {
      ctx.translate(fx.x, fx.y - 84);
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 70, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 3; i++) {
        const a = p * Math.PI * 3 + i * 2.1;
        drawProceduralLightning(
          ctx,
          0,
          28,
          Math.cos(a) * 68,
          Math.sin(a) * 26,
          '#e879f9',
          2,
          16,
          elapsed * 20 + i
        );
      }
    }
    ctx.restore();
  }

  private renderCryoEffect(
    ctx: CanvasRenderingContext2D,
    fx: VfxEffect,
    p: number,
    fade: number
  ): void {
    const mult = fx.overcharge ? 1.4 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (fx.type === 'muzzle_cone' || fx.type === 'basic') {
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.angle);
      ctx.globalAlpha = fade;

      const reach = 142 * (0.3 + p * 0.78) * mult * fx.intensity;
      const g = ctx.createRadialGradient(4, 0, 2, 4, 0, reach);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.28, 'rgba(207, 250, 254, 0.92)');
      g.addColorStop(0.65, 'rgba(56, 189, 248, 0.65)');
      g.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, reach, -0.45, 0.45);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#7df9ff';
      ctx.lineWidth = 2.8 * fade + 0.8;
      ctx.beginPath();
      ctx.ellipse(12 + p * 18, 0, 6 + p * 18 * mult, 14 + p * 36 * mult, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Shattering diamond ice shards spraying downrange
      const count = fx.overcharge ? 12 : 8;
      for (let i = 0; i < count; i++) {
        const ang = ((i - (count - 1) / 2) / count) * 0.95;
        const d = reach * (0.38 + ((fx.seed + i * 19) % 60) / 100);
        ctx.save();
        ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d);
        ctx.rotate(ang + p * 4);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#7df9ff';
        const sz = 7.2;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.45, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.45, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (fx.type === 'hit' || fx.type === 'headshot') {
      const isHead = fx.type === 'headshot';
      const r = (isHead ? 132 : 70) * (0.25 + p * 0.88) * mult;
      ctx.translate(fx.hitX, fx.hitY);
      ctx.globalAlpha = fade;

      const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.28, '#cffafe');
      sg.addColorStop(0.65, 'rgba(56, 189, 248, 0.72)');
      sg.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Crystalline starburst + radial diamond frost shards
      const spikes = isHead ? 12 : 8;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = fx.seed + (i * Math.PI) / spikes;
        const len = i % 2 === 0 ? r * 1.08 : r * 0.22;
        const px = Math.cos(a) * len;
        const py = Math.sin(a) * len;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      const shardN = isHead ? 12 : 7;
      for (let i = 0; i < shardN; i++) {
        const a = fx.seed + (i * Math.PI * 2) / shardN;
        const d = r * (0.65 + p * 0.6);
        ctx.save();
        ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#7df9ff';
        const sz = isHead ? 8 : 5.5;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.45, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.45, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (fx.type === 'reload_aura') {
      ctx.translate(fx.x, fx.y - 84);
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.strokeStyle = '#7df9ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 70, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = p * Math.PI * 2.6 + (i * Math.PI) / 3;
        ctx.save();
        ctx.translate(Math.cos(a) * 70, Math.sin(a) * 26);
        ctx.rotate(a + p * 3);
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 3; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(6, 0);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

export const gunVfxEngine = new SkinVfxEngine();

export function spawnSkinVFX(
  type: GunSkinVfxType,
  startPos: Vec2,
  hitPos: Vec2,
  options: SpawnSkinVfxOptions
): void {
  gunVfxEngine.spawnSkinVFX(type, startPos, hitPos, options);
}

/**
 * Renders bullet beam & skin-styled projectile head with Q/E Overcharge amplification.
 */
export function drawEquippedBulletEffects(
  ctx: CanvasRenderingContext2D,
  skinId: GunSkinId,
  trail: Array<{ x: number; y: number }>,
  vx: number,
  vy: number,
  weapon: WeaponSpec,
  elapsed: number,
  _fallbackColor: string,
  overcharge = false
): void {
  if (trail.length < 2) return;
  const cfg = getSkinConfig(skinId);
  const head = trail[trail.length - 1];
  const angle = Math.atan2(vy, vx);
  const mult = overcharge ? 1.42 : 1;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  // Wide outer glow beam
  ctx.strokeStyle = cfg.beamColors[2];
  ctx.lineWidth = (weapon.soundProfile === 'cannon' ? 11.5 : 8.8) * mult;
  ctx.globalAlpha = overcharge ? 0.72 : 0.52;
  ctx.beginPath();
  ctx.moveTo(trail[0].x, trail[0].y);
  for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
  ctx.stroke();

  // Mid vibrant beam
  ctx.strokeStyle = cfg.beamColors[1];
  ctx.lineWidth = (weapon.soundProfile === 'cannon' ? 6.4 : 4.8) * mult;
  ctx.globalAlpha = 0.9;
  ctx.stroke();

  // Blazing white energy core
  ctx.strokeStyle = cfg.beamColors[0];
  ctx.lineWidth = 2.4 * mult;
  ctx.globalAlpha = 1;
  ctx.stroke();

  if (cfg.id === 'void') {
    // Live procedural lightning arc coiling along the bullet path
    drawProceduralLightning(
      ctx,
      trail[0].x,
      trail[0].y,
      head.x,
      head.y,
      '#ffffff',
      overcharge ? 2.6 : 1.9,
      overcharge ? 18 : 11,
      elapsed * 32
    );
  } else if (cfg.id === 'sakura') {
    for (let i = 1; i < trail.length; i += 2) {
      const pt = trail[i];
      ctx.save();
      ctx.translate(pt.x, pt.y + Math.sin(elapsed * 22 + i) * 5);
      ctx.rotate(elapsed * 8 + i);
      ctx.fillStyle = i % 4 === 1 ? '#ffd6eb' : '#ff66b2';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.2 * mult, 2.5 * mult, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (cfg.id === 'lava') {
    for (let i = 1; i < trail.length; i += 2) {
      const pt = trail[i];
      ctx.fillStyle = i % 4 === 1 ? '#ffee55' : '#ff5500';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y + Math.cos(elapsed * 24 + i) * 4, 2.8 * mult, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cfg.id === 'cryo') {
    for (let i = 1; i < trail.length; i += 2) {
      const pt = trail[i];
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(angle);
      ctx.fillStyle = i % 4 === 1 ? '#ffffff' : '#7df9ff';
      ctx.beginPath();
      ctx.moveTo(4 * mult, 0);
      ctx.lineTo(0, -3 * mult);
      ctx.lineTo(-4 * mult, 0);
      ctx.lineTo(0, 3 * mult);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Luminous tip flare
  ctx.translate(head.x, head.y);
  ctx.rotate(angle);
  const hg = ctx.createRadialGradient(0, 0, 1, 0, 0, 18 * mult);
  hg.addColorStop(0, '#ffffff');
  hg.addColorStop(0.45, cfg.accent);
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, 0, 18 * mult, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(14 * mult, 0);
  ctx.lineTo(-4 * mult, -4.2 * mult);
  ctx.lineTo(-8 * mult, 0);
  ctx.lineTo(-4 * mult, 4.2 * mult);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

import {
  OUTFIT_BY_ID,
  SHOE_OPTIONS,
  WEAPON_BY_ID,
  WEAPON_SKIN_BY_ID,
} from '../data/catalog';
import type {
  CharacterConfig,
  HairstyleId,
  OutfitSetId,
} from '../data/types';

export type PreviewAngle = 'front' | 'left45' | 'right45' | 'back';

export type StudioAnimPreset = 'neutral' | 'contrapposto' | 'walk' | 'run' | 'wave';

export interface StudioPoseAngles {
  pelvisY: number;
  waist: number;
  chest: number;
  head: number;
  lShoulder: number;
  rShoulder: number;
  lElbow: number;
  rElbow: number;
  lHip: number;
  rHip: number;
  lKnee: number;
  rKnee: number;
  lAnkle: number;
  rAnkle: number;
}

export type CombatAnimState =
  | 'idle'
  | 'run'
  | 'crouch'
  | 'slide'
  | 'dash'
  | 'jump'
  | 'bolt'
  | 'reload'
  | 'hit'
  | 'ko'
  | 'celebrate';

export interface CombatPoseInput {
  x: number;
  y: number; // feet ground point
  scale?: number;
  facing: 1 | -1;
  aimAngle: number; // world angle in radians
  animState: CombatAnimState;
  aiming: boolean;
  holdingBreath: boolean;
  oneHandShotTimer: number; // > 0 when performing one-handed quick-shot
  recoilKick: number; // 0..1 spring kickback
  boltProgress: number; // 0..1
  reloadProgress: number; // 0..1
  hitFlash: number; // 0..1
  walkPhase: number;
  squashX?: number;
  squashY?: number;
  clothSway?: number; // velocity-driven fabric/hair sway
  time: number;
  showScopeGlint?: boolean;
  expression?: 'focus' | 'recoil' | 'hurt' | 'celebrate';
  isEnemy?: boolean;
}

interface Vec2 {
  x: number;
  y: number;
}

// ---------------------------------------------------------------------------
// Exact math helpers from 2D Anatomy Sketch Studio — Unified Silhouette Edition
// ---------------------------------------------------------------------------
function hash(n: number): number {
  const s = Math.sin((Number(n) || 0) * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
function isFinitePt(p: Vec2 | undefined): p is Vec2 {
  return Boolean(p && Number.isFinite(p.x) && Number.isFinite(p.y));
}
function vAdd(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}
function vSub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}
function vMul(a: Vec2, s: number): Vec2 {
  return { x: a.x * s, y: a.y * s };
}
function vLen(a: Vec2): number {
  const l = Math.hypot(a.x, a.y);
  return l > 1e-5 && Number.isFinite(l) ? l : 1;
}
function vNorm(a: Vec2): Vec2 {
  const l = Math.hypot(a.x, a.y);
  return l > 1e-5 && Number.isFinite(l) ? { x: a.x / l, y: a.y / l } : { x: 0, y: 1 };
}
function vPerp(a: Vec2): Vec2 {
  return { x: -a.y, y: a.x };
}
function rot(x: number, y: number, deg: number): Vec2 {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return { x: x * c - y * s, y: x * s + y * c };
}

/**
 * Computes exact pose angles matching the user's 2D Anatomy Sketch Studio HTML.
 */
export function evaluateStudioPose(preset: StudioAnimPreset, animTime: number): StudioPoseAngles {
  if (preset === 'contrapposto') {
    return {
      pelvisY: 4,
      waist: -6,
      chest: 8,
      head: -5,
      lShoulder: 18,
      rShoulder: -22,
      lElbow: -18,
      rElbow: -32,
      lHip: 1.5,
      rHip: -16,
      lKnee: 2,
      rKnee: 26,
      lAnkle: 0,
      rAnkle: -12,
    };
  }
  if (preset === 'walk') {
    const w = animTime * 4.8;
    const s = Math.sin(w);
    const c = Math.cos(w);
    return {
      pelvisY: -Math.abs(s) * 7 + 2,
      waist: s * 2.5,
      chest: Math.sin(w + 0.4) * 3,
      head: -s * 2,
      lHip: s * 30,
      rHip: -s * 30,
      lKnee: Math.max(2, -c * 38 + 14),
      rKnee: Math.max(2, c * 38 + 14),
      lAnkle: c * 12 - 4,
      rAnkle: -c * 12 - 4,
      lShoulder: -s * 25,
      rShoulder: s * 25,
      lElbow: -14 - Math.max(0, s) * 18,
      rElbow: -14 - Math.max(0, -s) * 18,
    };
  }
  if (preset === 'run') {
    const w = animTime * 8.2;
    const s = Math.sin(w);
    const c = Math.cos(w);
    return {
      pelvisY: -Math.abs(s) * 15 + 4,
      waist: 8,
      chest: 12,
      head: -10,
      lHip: s * 56,
      rHip: -s * 56,
      lKnee: Math.max(12, -c * 68 + 38),
      rKnee: Math.max(12, c * 68 + 38),
      lAnkle: c * 22 - 10,
      rAnkle: -c * 22 - 10,
      lShoulder: -s * 52,
      rShoulder: s * 52,
      lElbow: -68,
      rElbow: -68,
    };
  }
  if (preset === 'wave') {
    const w = animTime * 5.2;
    return {
      pelvisY: 0,
      waist: -2,
      chest: -4,
      head: Math.sin(w * 0.5) * 6,
      lShoulder: 11,
      lElbow: -12,
      rShoulder: -128 + Math.sin(w) * 14,
      rElbow: -38 + Math.sin(w) * 26,
      lHip: 4,
      rHip: -4.5,
      lKnee: 2.5,
      rKnee: 3.5,
      lAnkle: -1,
      rAnkle: 1,
    };
  }
  // neutral with subtle breathing
  const b = Math.sin(animTime * 2.0);
  return {
    pelvisY: b * 1.2,
    waist: -1,
    chest: 1.5 + b * 0.8,
    head: -1 - b * 0.5,
    lShoulder: 11,
    rShoulder: -12,
    lElbow: -12,
    rElbow: -10,
    lHip: 4,
    rHip: -4.5,
    lKnee: 2.5,
    rKnee: 3.5,
    lAnkle: -1,
    rAnkle: 1,
  };
}

/**
 * Continuous Averaged Bisector Normal Limb Builder from Unified Silhouette Edition.
 */
function buildSeamlessLimb(nodes: Vec2[], widthsL: number[], widthsR: number[]): Vec2[] {
  const leftSide: Vec2[] = [];
  const rightSide: Vec2[] = [];
  for (let i = 0; i < nodes.length; i++) {
    let normal: Vec2;
    if (i === 0) {
      normal = vPerp(vNorm(vSub(nodes[1], nodes[0])));
    } else if (i === nodes.length - 1) {
      normal = vPerp(vNorm(vSub(nodes[i], nodes[i - 1])));
    } else {
      const nPrev = vPerp(vNorm(vSub(nodes[i], nodes[i - 1])));
      const nNext = vPerp(vNorm(vSub(nodes[i + 1], nodes[i])));
      normal = vNorm(vAdd(nPrev, nNext));
    }
    leftSide.push(vAdd(nodes[i], vMul(normal, widthsL[i])));
    rightSide.push(vAdd(nodes[i], vMul(normal, -widthsR[i])));
  }
  return leftSide.concat(rightSide.reverse());
}

function tracePoly(ctx: CanvasRenderingContext2D, pts: Vec2[]): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

/**
 * Deterministic Double-Ink Sketch Pass adapted directly from the studio reference.
 */
function doubleInkPoly(
  ctx: CanvasRenderingContext2D,
  pts: Vec2[],
  closed: boolean,
  seed: number,
  weight: number,
  color = 'rgba(10, 14, 24, 0.96)'
): void {
  const len = pts.length;
  if (len < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;

  const drawPass = (jitter: number, alpha: number, lw: number, offset: number) => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      if (!isFinitePt(p)) continue;
      const h1 = hash(seed + offset + i * 5) - 0.5;
      const h2 = hash(seed + offset + i * 5 + 1) - 0.5;
      const px = p.x + h1 * jitter;
      const py = p.y + h2 * jitter;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    if (!started) return;
    if (closed) ctx.closePath();
    ctx.stroke();
  };

  drawPass(0.6, 0.96, weight, 0);
  drawPass(1.4, 0.34, Math.max(0.75, weight * 0.52), 100);
  ctx.restore();
}

function inkLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  weight: number,
  color = 'rgba(10, 14, 24, 0.88)'
): void {
  doubleInkPoly(ctx, [{ x: x1, y: y1 }, { x: x2, y: y2 }], false, seed, weight, color);
}

function inkCurve(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  seed: number,
  weight: number,
  color = 'rgba(10, 14, 24, 0.88)'
): void {
  const pts: Vec2[] = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push({
      x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
      y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
    });
  }
  doubleInkPoly(ctx, pts, false, seed, weight, color);
}

function inkCubic(
  ctx: CanvasRenderingContext2D,
  p0: Vec2,
  p1: Vec2,
  p2: Vec2,
  p3: Vec2,
  seed: number,
  weight: number,
  color = 'rgba(10, 14, 24, 0.88)'
): void {
  const pts: Vec2[] = [];
  const steps = 7;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push({
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
    });
  }
  doubleInkPoly(ctx, pts, false, seed, weight, color);
}

function hatchShade(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  count = 3
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) - 0.5 : 0;
    ctx.moveTo(x + t * rx - 2.2, y - ry);
    ctx.lineTo(x + t * rx + 2.2, y + ry);
  }
  ctx.stroke();
  ctx.restore();
}

function shadeHex(hex: string, factor: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function drawLaurelWreath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(0.8, r * 0.22);
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.68, Math.PI * 1.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI * 0.42, Math.PI * 0.32);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a1 = Math.PI * (0.78 + i * 0.16);
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, r * 0.24, r * 0.12, a1 + 0.5, 0, Math.PI * 2);
    ctx.fill();
    const a2 = Math.PI - a1;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a2) * r, cy + Math.sin(a2) * r, r * 0.24, r * 0.12, a2 - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPavtrosCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  drawLaurelWreath(ctx, 0, 0, size * 0.85, '#d4af37');
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.54, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = Math.max(0.7, size * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(0, size * 0.05, size * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0d77d';
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, -size * 0.56);
  ctx.lineTo(-size * 0.18, -size * 0.88);
  ctx.lineTo(0, -size * 0.68);
  ctx.lineTo(size * 0.18, -size * 0.88);
  ctx.lineTo(size * 0.3, -size * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Hairstyles (Messy Wolf-Cut Mullet, Two-Block Curtain, Crop, Slick Back, Bob)
// ---------------------------------------------------------------------------
function drawHairBack(
  ctx: CanvasRenderingContext2D,
  style: HairstyleId,
  color: string,
  hx: number,
  hy: number,
  s: number,
  view: PreviewAngle | 'side',
  sway = 0
): void {
  ctx.save();
  ctx.fillStyle = shadeHex(color, 0.72);
  ctx.strokeStyle = '#080b14';
  ctx.lineWidth = 1.6 * s;

  if (style === 'wolf_cut') {
    if (view === 'side') {
      ctx.beginPath();
      ctx.moveTo(hx - 14 * s, hy - 8 * s);
      ctx.lineTo(hx - 21 * s + sway * 0.4, hy + 2 * s);
      ctx.lineTo(hx - 16 * s + sway * 0.5, hy + 6 * s);
      ctx.lineTo(hx - 23 * s + sway * 0.8, hy + 17 * s);
      ctx.lineTo(hx - 14 * s + sway * 0.7, hy + 18 * s);
      ctx.lineTo(hx - 17 * s + sway, hy + 28 * s);
      ctx.lineTo(hx - 7 * s + sway * 0.8, hy + 21 * s);
      ctx.lineTo(hx - 2 * s, hy + 10 * s);
      ctx.lineTo(hx - 4 * s, hy - 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hx - 15 * s, hy - 4 * s);
      ctx.quadraticCurveTo(hx - 19 * s + sway * 0.6, hy + 18 * s, hx - 12 * s + sway, hy + 29 * s);
      ctx.lineTo(hx - 6 * s + sway * 0.8, hy + 21 * s);
      ctx.lineTo(hx + sway * 1.1, hy + 32 * s);
      ctx.lineTo(hx + 7 * s + sway * 0.8, hy + 22 * s);
      ctx.lineTo(hx + 13 * s + sway, hy + 28 * s);
      ctx.quadraticCurveTo(hx + 19 * s + sway * 0.5, hy + 14 * s, hx + 15 * s, hy - 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (style === 'layered_bob') {
    ctx.beginPath();
    ctx.moveTo(hx - 18 * s, hy - 6 * s);
    ctx.quadraticCurveTo(hx - 21 * s + sway * 0.5, hy + 14 * s, hx - 15 * s + sway, hy + 24 * s);
    ctx.lineTo(hx + (view === 'side' ? 4 : 15) * s + sway, hy + 24 * s);
    ctx.quadraticCurveTo(hx + (view === 'side' ? 8 : 21) * s + sway * 0.5, hy + 14 * s, hx + 18 * s, hy - 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'two_block_curtain' && (view === 'back' || view === 'side')) {
    ctx.beginPath();
    if (view === 'side') {
      ctx.moveTo(hx - 15 * s, hy + 1 * s);
      ctx.lineTo(hx - 14 * s, hy + 14 * s);
      ctx.lineTo(hx - 6 * s, hy + 18 * s);
      ctx.lineTo(hx - 4 * s, hy + 3 * s);
    } else {
      ctx.moveTo(hx - 13 * s, hy + 2 * s);
      ctx.lineTo(hx - 10 * s, hy + 18 * s);
      ctx.lineTo(hx + 10 * s, hy + 18 * s);
      ctx.lineTo(hx + 13 * s, hy + 2 * s);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHairFront(
  ctx: CanvasRenderingContext2D,
  style: HairstyleId,
  color: string,
  hx: number,
  hy: number,
  s: number,
  view: PreviewAngle | 'side',
  rimColor: string,
  sway = 0
): void {
  ctx.save();
  const baseGrad = ctx.createLinearGradient(hx - 20 * s, hy - 26 * s, hx + 20 * s, hy + 10 * s);
  baseGrad.addColorStop(0, shadeHex(color, 1.35));
  baseGrad.addColorStop(0.5, color);
  baseGrad.addColorStop(1, shadeHex(color, 0.72));
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = '#070a12';
  ctx.lineWidth = 1.65 * s;
  ctx.lineJoin = 'round';

  const shiftX = view === 'left45' ? -3 * s : view === 'right45' ? 3 * s : view === 'side' ? 4 * s : 0;

  if (style === 'wolf_cut') {
    if (view === 'side') {
      ctx.beginPath();
      ctx.moveTo(hx - 19 * s, hy + 2 * s);
      ctx.lineTo(hx - 23 * s, hy - 7 * s);
      ctx.lineTo(hx - 17 * s, hy - 13 * s);
      ctx.lineTo(hx - 21 * s, hy - 20 * s);
      ctx.lineTo(hx - 10 * s, hy - 25 * s);
      ctx.lineTo(hx - 2 * s, hy - 29 * s);
      ctx.lineTo(hx + 5 * s, hy - 25 * s);
      ctx.lineTo(hx + 14 * s, hy - 23 * s);
      ctx.lineTo(hx + 18 * s, hy - 13 * s);
      ctx.lineTo(hx + 22 * s + sway * 0.25, hy - 3 * s);
      ctx.lineTo(hx + 14 * s, hy - 8 * s);
      ctx.lineTo(hx + 14 * s + sway * 0.2, hy + 3 * s);
      ctx.lineTo(hx + 8 * s, hy - 7 * s);
      ctx.lineTo(hx + 2 * s, hy + 10 * s);
      ctx.lineTo(hx - 2 * s, hy - 2 * s);
      ctx.lineTo(hx - 8 * s, hy + 11 * s);
      ctx.lineTo(hx - 12 * s, hy + 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.45 * s;
      ctx.beginPath();
      ctx.moveTo(hx - 20 * s, hy - 18 * s);
      ctx.lineTo(hx - 10 * s, hy - 24 * s);
      ctx.lineTo(hx - 2 * s, hy - 28 * s);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hx - 20 * s, hy + 2 * s);
      ctx.lineTo(hx - 24 * s, hy - 6 * s);
      ctx.lineTo(hx - 18 * s, hy - 14 * s);
      ctx.lineTo(hx - 22 * s, hy - 20 * s);
      ctx.lineTo(hx - 12 * s, hy - 25 * s);
      ctx.lineTo(hx - 4 * s, hy - 31 * s);
      ctx.lineTo(hx + 4 * s, hy - 27 * s);
      ctx.lineTo(hx + 12 * s, hy - 30 * s);
      ctx.lineTo(hx + 20 * s, hy - 21 * s);
      ctx.lineTo(hx + 24 * s, hy - 12 * s);
      ctx.lineTo(hx + 19 * s, hy + 3 * s);
      if (view === 'back') {
        ctx.lineTo(hx + 17 * s + sway * 0.5, hy + 18 * s);
        ctx.lineTo(hx + 9 * s + sway * 0.4, hy + 14 * s);
        ctx.lineTo(hx + sway * 0.6, hy + 22 * s);
        ctx.lineTo(hx - 9 * s + sway * 0.4, hy + 14 * s);
        ctx.lineTo(hx - 17 * s + sway * 0.5, hy + 18 * s);
      } else {
        ctx.lineTo(hx + 14 * s + sway * 0.3, hy + 12 * s);
        ctx.lineTo(hx + 11 * s + shiftX * 0.4, hy - 6 * s);
        ctx.lineTo(hx + 6 * s + shiftX, hy + 1 * s);
        ctx.lineTo(hx + 1 * s + shiftX, hy - 9 * s);
        ctx.lineTo(hx - 4 * s + shiftX, hy + 2 * s);
        ctx.lineTo(hx - 9 * s + shiftX, hy - 6 * s);
        ctx.lineTo(hx - 14 * s + sway * 0.3, hy + 11 * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 232, 255, 0.24)';
      ctx.lineWidth = 1.0 * s;
      ctx.beginPath();
      ctx.moveTo(hx - 10 * s, hy - 20 * s);
      ctx.quadraticCurveTo(hx - 3 * s, hy - 15 * s, hx + 6 * s, hy - 20 * s);
      ctx.stroke();
    }
  } else if (style === 'two_block_curtain') {
    if (view === 'side') {
      ctx.beginPath();
      ctx.moveTo(hx - 18 * s, hy + 2 * s);
      ctx.lineTo(hx - 20 * s, hy - 11 * s);
      ctx.quadraticCurveTo(hx - 17 * s, hy - 24 * s, hx - 3 * s, hy - 27 * s);
      ctx.quadraticCurveTo(hx + 10 * s, hy - 28 * s, hx + 18 * s, hy - 16 * s);
      ctx.lineTo(hx + 22 * s, hy - 6 * s);
      ctx.quadraticCurveTo(hx + 21 * s, hy + 1 * s, hx + 14 * s, hy - 3 * s);
      ctx.lineTo(hx + 11 * s, hy - 11 * s);
      ctx.lineTo(hx + 4 * s, hy - 12 * s);
      ctx.lineTo(hx + 1 * s, hy + 3 * s);
      ctx.lineTo(hx - 4 * s, hy - 2 * s);
      ctx.lineTo(hx - 12 * s, hy + 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 252, 244, 0.25)';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(hx - 12 * s, hy - 18 * s);
      ctx.quadraticCurveTo(hx + 2 * s, hy - 22 * s, hx + 14 * s, hy - 12 * s);
      ctx.stroke();

      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(hx - 19 * s, hy - 11 * s);
      ctx.quadraticCurveTo(hx - 16 * s, hy - 23 * s, hx - 3 * s, hy - 26 * s);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hx - 19 * s, hy - 2 * s);
      ctx.quadraticCurveTo(hx - 23 * s, hy - 19 * s, hx - 9 * s, hy - 27 * s);
      ctx.quadraticCurveTo(hx, hy - 29 * s, hx + 11 * s, hy - 27 * s);
      ctx.quadraticCurveTo(hx + 23 * s, hy - 19 * s, hx + 19 * s, hy - 2 * s);

      if (view === 'back') {
        ctx.quadraticCurveTo(hx + 17 * s, hy + 12 * s, hx + 10 * s, hy + 11 * s);
        ctx.lineTo(hx, hy + 14 * s);
        ctx.lineTo(hx - 10 * s, hy + 11 * s);
        ctx.quadraticCurveTo(hx - 17 * s, hy + 12 * s, hx - 19 * s, hy - 2 * s);
      } else {
        ctx.lineTo(hx + 16 * s, hy + 4 * s);
        ctx.quadraticCurveTo(hx + 12 * s + shiftX, hy - 7 * s, hx + 4 * s + shiftX, hy - 1 * s);
        ctx.quadraticCurveTo(hx + 2 * s + shiftX, hy - 12 * s, hx - 1 * s + shiftX, hy - 16 * s);
        ctx.quadraticCurveTo(hx - 3 * s + shiftX, hy - 10 * s, hx - 6 * s + shiftX, hy - 1 * s);
        ctx.quadraticCurveTo(hx - 13 * s + shiftX, hy - 7 * s, hx - 16 * s, hy + 4 * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 240, 0.22)';
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(hx - 13 * s, hy - 17 * s);
      ctx.quadraticCurveTo(hx - 6 * s, hy - 21 * s, hx - 1 * s, hy - 17 * s);
      ctx.moveTo(hx + 1 * s, hy - 17 * s);
      ctx.quadraticCurveTo(hx + 7 * s, hy - 21 * s, hx + 13 * s, hy - 17 * s);
      ctx.stroke();
    }
  } else if (style === 'textured_crop') {
    ctx.beginPath();
    ctx.moveTo(hx - 18 * s, hy - 5 * s);
    ctx.quadraticCurveTo(hx - 20 * s, hy - 26 * s, hx, hy - 28 * s);
    ctx.quadraticCurveTo(hx + 20 * s, hy - 26 * s, hx + 18 * s, hy - 5 * s);
    if (view === 'back') {
      ctx.lineTo(hx + 14 * s, hy + 9 * s);
      ctx.lineTo(hx - 14 * s, hy + 9 * s);
    } else if (view === 'side') {
      ctx.lineTo(hx + 20 * s, hy - 8 * s);
      ctx.lineTo(hx + 10 * s, hy - 10 * s);
      ctx.lineTo(hx + 2 * s, hy - 3 * s);
      ctx.lineTo(hx - 10 * s, hy + 2 * s);
    } else {
      ctx.lineTo(hx + 12 * s, hy - 9 * s);
      ctx.lineTo(hx + 4 * s, hy - 6 * s);
      ctx.lineTo(hx - 4 * s, hy - 10 * s);
      ctx.lineTo(hx - 12 * s, hy - 6 * s);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'slick_back') {
    ctx.beginPath();
    ctx.moveTo(hx - 17 * s, hy - 6 * s);
    ctx.quadraticCurveTo(hx - 20 * s, hy - 27 * s, hx - 4 * s, hy - 29 * s);
    ctx.lineTo(hx + 8 * s, hy - 27 * s);
    ctx.quadraticCurveTo(hx + 21 * s, hy - 23 * s, hx + 18 * s, hy - 5 * s);
    if (view === 'back') {
      ctx.lineTo(hx + 13 * s, hy + 12 * s);
      ctx.lineTo(hx - 13 * s, hy + 12 * s);
    } else {
      ctx.quadraticCurveTo(hx + 10 * s, hy - 15 * s, hx, hy - 16 * s);
      ctx.quadraticCurveTo(hx - 10 * s, hy - 15 * s, hx - 17 * s, hy - 6 * s);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(hx - 21 * s, hy + 16 * s + sway * 0.4);
    ctx.quadraticCurveTo(hx - 23 * s, hy - 24 * s, hx, hy - 28 * s);
    ctx.quadraticCurveTo(hx + 23 * s, hy - 24 * s, hx + 21 * s, hy + 16 * s + sway * 0.4);
    if (view === 'back') {
      ctx.lineTo(hx - 21 * s, hy + 16 * s + sway * 0.4);
    } else {
      ctx.lineTo(hx + 13 * s, hy + 14 * s);
      ctx.lineTo(hx + 12 * s, hy - 8 * s);
      ctx.lineTo(hx + 2 * s, hy - 1 * s);
      ctx.lineTo(hx - 6 * s, hy - 9 * s);
      ctx.lineTo(hx - 12 * s, hy - 4 * s);
      ctx.lineTo(hx - 13 * s, hy + 14 * s);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawFaceFeatures(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  hx: number,
  hy: number,
  s: number,
  view: PreviewAngle | 'side',
  expression: 'focus' | 'recoil' | 'hurt' | 'celebrate' = 'focus'
): void {
  if (view === 'back') return;
  const shift = view === 'left45' ? -5.0 * s : view === 'right45' ? 5.0 * s : view === 'side' ? 7.5 * s : 0;
  const eyeY = hy - 2.2 * s;
  const eyeSpan = view === 'side' ? 0 : view === 'front' ? 7.2 * s : 6.0 * s;
  const eyeH = expression === 'focus' ? 2.7 * s : expression === 'recoil' ? 1.5 * s : expression === 'hurt' ? 1.2 * s : 3.2 * s;

  const drawEye = (ex: number, ey: number, width: number) => {
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, ey, width, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = char.eyeColor;
    ctx.beginPath();
    ctx.ellipse(ex + (view === 'side' ? 1 * s : 0), ey, Math.min(width * 0.58, 2.2 * s), Math.min(eyeH, 2.2 * s), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(ex + (view === 'side' ? 1.2 * s : 0), ey, 1.0 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 0.7 * s, ey - 0.8 * s, 0.75 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0b0e17';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(ex - width - 0.6 * s, ey - eyeH * 0.4);
    ctx.quadraticCurveTo(ex, ey - eyeH - 0.9 * s, ex + width + 0.6 * s, ey - eyeH * 0.25);
    ctx.stroke();
    ctx.restore();
  };

  if (view === 'side') {
    drawEye(hx + shift - 1 * s, eyeY, 3.2 * s);
  } else {
    drawEye(hx + shift - eyeSpan, eyeY, char.eyeShape === 'almond' ? 3.5 * s : 3.2 * s);
    drawEye(hx + shift + eyeSpan, eyeY, char.eyeShape === 'almond' ? 3.5 * s : 3.2 * s);
  }

  const browTilt = expression === 'focus' || expression === 'recoil' ? 1.6 * s : expression === 'hurt' ? -1.4 * s : 0.2 * s;
  ctx.strokeStyle = shadeHex(char.hairColor, 0.9);
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  if (view === 'side') {
    ctx.moveTo(hx + shift - 4 * s, eyeY - 5.2 * s);
    ctx.lineTo(hx + shift + 3.5 * s, eyeY - 5.2 * s + browTilt * 0.8);
  } else {
    ctx.moveTo(hx + shift - eyeSpan - 3.5 * s, eyeY - 5.5 * s - browTilt * 0.5);
    ctx.lineTo(hx + shift - eyeSpan + 3.4 * s, eyeY - 5.5 * s + browTilt);
    ctx.moveTo(hx + shift + eyeSpan - 3.4 * s, eyeY - 5.5 * s + browTilt);
    ctx.lineTo(hx + shift + eyeSpan + 3.5 * s, eyeY - 5.5 * s - browTilt * 0.5);
  }
  ctx.stroke();

  if (char.faceMark === 'brow_slit') {
    ctx.strokeStyle = char.skinTone;
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(hx + shift + eyeSpan + 1.5 * s, eyeY - 7.5 * s);
    ctx.lineTo(hx + shift + eyeSpan + 0.5 * s, eyeY - 3.5 * s);
    ctx.stroke();
  }

  ctx.strokeStyle = shadeHex(char.skinTone, 0.65);
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  if (view === 'side') {
    ctx.moveTo(hx + shift + 4.5 * s, eyeY + 1.5 * s);
    ctx.lineTo(hx + shift + 6.8 * s, eyeY + 5.6 * s);
    ctx.lineTo(hx + shift + 4.0 * s, eyeY + 6.4 * s);
  } else {
    ctx.moveTo(hx + shift + (view === 'left45' ? -0.8 : 0.8) * s, eyeY + 2 * s);
    ctx.lineTo(hx + shift, eyeY + 6.5 * s);
    ctx.lineTo(hx + shift + (view === 'left45' ? 1.8 : -1.8) * s, eyeY + 7 * s);
  }
  ctx.stroke();

  const my = hy + 9.5 * s;
  ctx.strokeStyle = shadeHex(char.skinTone, 0.55);
  ctx.lineWidth = 1.25 * s;
  ctx.beginPath();
  if (expression === 'recoil' || expression === 'hurt') {
    ctx.fillStyle = '#3b151a';
    ctx.ellipse(hx + shift, my, 3.0 * s, 1.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'celebrate') {
    ctx.moveTo(hx + shift - 4 * s, my + 0.4 * s);
    ctx.quadraticCurveTo(hx + shift + 0.8 * s, my + 2.6 * s, hx + shift + 4.4 * s, my - 1.2 * s);
    ctx.stroke();
  } else if (view === 'side') {
    ctx.moveTo(hx + shift + 0.2 * s, my);
    ctx.lineTo(hx + shift + 5.2 * s, my - 0.5 * s);
    ctx.stroke();
  } else if (char.mouthStyle === 'confident') {
    ctx.moveTo(hx + shift - 3.6 * s, my + 0.2 * s);
    ctx.quadraticCurveTo(hx + shift + 0.8 * s, my + 1.8 * s, hx + shift + 4.0 * s, my - 0.8 * s);
    ctx.stroke();
  } else {
    ctx.moveTo(hx + shift - 3.6 * s, my);
    ctx.lineTo(hx + shift + 3.6 * s, my);
    ctx.stroke();
  }

  if (char.faceMark === 'eye_mole' && view !== 'side') {
    ctx.fillStyle = '#2d1c16';
    ctx.beginPath();
    ctx.arc(hx + shift + eyeSpan + 1.5 * s, eyeY + 4.5 * s, 1.0 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (char.faceMark === 'cheek_scar') {
    ctx.strokeStyle = 'rgba(130, 50, 50, 0.65)';
    ctx.lineWidth = 1.0 * s;
    ctx.beginPath();
    ctx.moveTo(hx + shift - eyeSpan - 1 * s, eyeY + 4.5 * s);
    ctx.lineTo(hx + shift - eyeSpan + 2 * s, eyeY + 9 * s);
    ctx.stroke();
  } else if (char.faceMark === 'under_eye_liner' && view !== 'side') {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.moveTo(hx + shift - eyeSpan - 3 * s, eyeY + eyeH + 1.4 * s);
    ctx.lineTo(hx + shift - eyeSpan + 3 * s, eyeY + eyeH + 1.4 * s);
    ctx.moveTo(hx + shift + eyeSpan - 3 * s, eyeY + eyeH + 1.4 * s);
    ctx.lineTo(hx + shift + eyeSpan + 3 * s, eyeY + eyeH + 1.4 * s);
    ctx.stroke();
  }

  if (
    char.accessory === 'visor_sunglasses' ||
    char.accessory === 'visor_and_chain' ||
    char.accessory === 'sleeve_and_glasses'
  ) {
    ctx.fillStyle = 'rgba(8, 16, 36, 0.88)';
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    if (view === 'side') {
      ctx.rect(hx + shift - 4 * s, eyeY - 3.6 * s, 11 * s, 6.2 * s);
    } else {
      ctx.roundRect(hx + shift - 14.5 * s, eyeY - 3.6 * s, 29 * s, 6.4 * s, 2 * s);
    }
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(hx + shift - 8 * s, eyeY + 2 * s);
    ctx.lineTo(hx + shift - 4 * s, eyeY - 3 * s);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Garment Graphics (PAVTROS Emerald w/ White Shorts, Navy, Aero, Cali, Preppy)
// ---------------------------------------------------------------------------
function drawTopGarmentDetails(
  ctx: CanvasRenderingContext2D,
  style: OutfitSetId,
  torsoPoly: Vec2[],
  chest: Vec2,
  waist: Vec2,
  neck: Vec2,
  tw: number,
  s: number,
  view: PreviewAngle | 'side'
): void {
  const isBack = view === 'back';
  const is3Q = view === 'left45' || view === 'right45';
  const topY = neck.y + 4 * s;
  const botY = waist.y + 24 * s;
  const h = botY - topY;
  const outfit = OUTFIT_BY_ID[style] || OUTFIT_BY_ID.pavtros_navy;

  ctx.save();
  tracePoly(ctx, torsoPoly);
  ctx.clip();

  if (style === 'pavtros_emerald' || style === 'pavtros_navy') {
    const stripeCol = outfit.primaryColor;
    ctx.fillStyle = stripeCol;
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);

    ctx.fillStyle = '#f5f7f9';
    ctx.fillRect(chest.x - tw * 1.8, topY + h * 0.2, tw * 3.6, h * 0.2);
    ctx.fillRect(chest.x - tw * 1.8, topY + h * 0.6, tw * 3.6, h * 0.2);

    ctx.fillStyle = 'rgba(5, 10, 22, 0.16)';
    ctx.fillRect(chest.x + tw * 0.48, topY - 4 * s, tw * 1.2, h + 20 * s);

    if (!isBack && view !== 'side') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(neck.x - 13 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x, neck.y + 13 * s);
      ctx.lineTo(neck.x + 13 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 9 * s, neck.y - 3 * s);
      ctx.lineTo(neck.x - 9 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.0 * s;
      ctx.stroke();

      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(neck.x - 3.6 * s, neck.y + 8 * s, 7.2 * s, 19 * s);
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(neck.x, neck.y + 14 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.arc(neck.x, neck.y + 21 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.fill();

      drawPavtrosCrest(ctx, chest.x - tw * 0.42, topY + h * 0.29, 7.6 * s);

      ctx.fillStyle = '#090a0d';
      ctx.beginPath();
      ctx.ellipse(chest.x + tw * 0.4, topY + h * 0.26, 6.2 * s, 2.7 * s, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4af37';
      ctx.font = `700 ${Math.max(4.5, 4.2 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('NEW YORK', chest.x + tw * 0.41, topY + h * 0.375);

      ctx.fillStyle = '#e5c158';
      ctx.strokeStyle = '#3b2b05';
      ctx.lineWidth = 0.6 * s;
      ctx.font = `700 ${Math.max(7, 13 * s)}px "UnifrakturMaguntia", "Barlow Condensed", serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PAVTROS', chest.x, topY + h * 0.56);

      ctx.fillStyle = '#0a0d14';
      ctx.font = `italic 600 ${Math.max(4, 5.0 * s)}px Georgia, serif`;
      ctx.fillText('dreams set sail.', chest.x + tw * 0.24, topY + h * 0.72);
    } else if (view === 'side') {
      ctx.fillStyle = '#e5c158';
      ctx.font = `700 ${Math.max(6, 9.5 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PAV', chest.x + 2 * s, topY + h * 0.55);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(neck.x - 14 * s, neck.y - 2 * s, 28 * s, 7 * s);
      drawPavtrosCrest(ctx, chest.x, topY + h * 0.34, 6.5 * s);
    }
  } else if (style === 'aero_stealth') {
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);
    ctx.fillStyle = '#f8fafc';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(chest.x + dir * tw * 0.22, neck.y + 4 * s);
      ctx.quadraticCurveTo(chest.x + dir * tw * 0.65, chest.y + 12 * s, chest.x + dir * tw * 1.05, chest.y + 16 * s);
      ctx.lineTo(chest.x + dir * tw * 1.15, chest.y - 4 * s);
      ctx.lineTo(chest.x + dir * tw * 0.35, neck.y + 2 * s);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(chest.x + dir * tw * 0.62, chest.y + 26 * s);
      ctx.quadraticCurveTo(chest.x + dir * tw * 0.42, waist.y - 12 * s, chest.x + dir * tw * 0.48, botY);
      ctx.stroke();
    }
    if (!isBack) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(chest.x - 5 * s, topY + h * 0.32);
      ctx.quadraticCurveTo(chest.x - 3 * s, topY + h * 0.38, chest.x + 8 * s, topY + h * 0.28);
      ctx.stroke();
    }
  } else if (style === 'california_gothic') {
    ctx.fillStyle = '#09090d';
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(chest.x - tw * 0.1, topY, tw * 0.3, h);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.max(8, (view === 'side' ? 10 : 14) * s)}px "UnifrakturMaguntia", serif`;
    ctx.textAlign = 'center';
    ctx.fillText(view === 'side' ? 'Cali' : 'California', chest.x, topY + h * 0.34);
    if (view !== 'side') {
      ctx.fillStyle = 'rgba(241,245,249,0.85)';
      ctx.font = `italic 500 ${Math.max(3.8, 4.8 * s)}px Georgia, serif`;
      ctx.fillText('living in the moment', chest.x, topY + h * 0.48);
    }
  } else if (style === 'motivation_navy') {
    // Deep navy body with subtle shading fold
    ctx.fillStyle = '#0f284f';
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);
    ctx.fillStyle = 'rgba(5, 10, 24, 0.22)';
    ctx.fillRect(chest.x + tw * 0.46, topY - 4 * s, tw * 1.3, h + 20 * s);

    if (!isBack && view !== 'side') {
      // Cream polo collar
      ctx.fillStyle = '#ece4ce';
      ctx.beginPath();
      ctx.moveTo(neck.x - 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x, neck.y + 13 * s);
      ctx.lineTo(neck.x + 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 9 * s, neck.y - 3 * s);
      ctx.lineTo(neck.x - 9 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.9 * s;
      ctx.stroke();

      // Navy placket with dark buttons
      ctx.fillStyle = '#0a1c3a';
      ctx.fillRect(neck.x - 3.6 * s, neck.y + 8 * s, 7.2 * s, 18 * s);
      ctx.fillStyle = '#060c1a';
      ctx.beginPath();
      ctx.arc(neck.x, neck.y + 14 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.arc(neck.x, neck.y + 20.5 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.fill();

      // Oval LIVE emblem on wearer's right chest
      ctx.save();
      ctx.translate(chest.x - tw * 0.42, topY + h * 0.28);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#ece4ce';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.2 * s, 3.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f284f';
      ctx.font = `800 ${Math.max(3.6, 4.4 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LIVE', 0, 0.3 * s);
      ctx.restore();

      // Minimal micro white caption on left chest
      ctx.fillStyle = 'rgba(236, 228, 206, 0.85)';
      ctx.fillRect(chest.x + tw * 0.16, topY + h * 0.24, 13 * s, 1.1 * s);
      ctx.fillRect(chest.x + tw * 0.2, topY + h * 0.275, 10 * s, 1.0 * s);

      // Flowing cream script Motivation across chest
      ctx.fillStyle = '#efe7d2';
      ctx.font = `italic 700 ${Math.max(6.2, (is3Q ? 7.8 : 9.8) * s)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Motivation', chest.x, topY + h * 0.46);
    } else if (view === 'side') {
      ctx.fillStyle = '#ece4ce';
      ctx.fillRect(neck.x - 10 * s, neck.y - 2 * s, 20 * s, 7 * s);
      ctx.fillStyle = '#efe7d2';
      ctx.font = `italic 700 ${Math.max(5.5, 8.2 * s)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Motiv', chest.x + 1.5 * s, topY + h * 0.45);
    } else {
      ctx.fillStyle = '#ece4ce';
      ctx.fillRect(neck.x - 14 * s, neck.y - 2 * s, 28 * s, 7 * s);
    }
  } else if (style === 'ekrtn_stripe') {
    // Classic alternating navy & cream vertical stripes
    ctx.fillStyle = '#efeae0';
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);
    ctx.fillStyle = '#162d57';
    const stripeW = tw * 0.34;
    for (let sx = -tw * 1.7; sx < tw * 1.7; sx += stripeW * 2) {
      ctx.fillRect(chest.x + sx, topY - 4 * s, stripeW, h + 20 * s);
    }
    ctx.fillStyle = 'rgba(5, 10, 22, 0.14)';
    ctx.fillRect(chest.x + tw * 0.46, topY - 4 * s, tw * 1.2, h + 20 * s);

    if (!isBack && view !== 'side') {
      // Solid cream collar & placket
      ctx.fillStyle = '#efeae0';
      ctx.beginPath();
      ctx.moveTo(neck.x - 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x, neck.y + 13 * s);
      ctx.lineTo(neck.x + 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 9 * s, neck.y - 3 * s);
      ctx.lineTo(neck.x - 9 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.9 * s;
      ctx.stroke();

      ctx.fillStyle = '#f5f1e8';
      ctx.fillRect(neck.x - 3.6 * s, neck.y + 8 * s, 7.2 * s, 19 * s);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(neck.x, neck.y + 14 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.arc(neck.x, neck.y + 20.5 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.fill();

      // Tiny navy polo knight emblem on wearer's left chest
      ctx.fillStyle = '#0e1e3c';
      ctx.beginPath();
      ctx.ellipse(chest.x + tw * 0.36, topY + h * 0.3, 3.2 * s, 2.2 * s, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(chest.x + tw * 0.36 - 0.8 * s, topY + h * 0.22, 1.6 * s, 4.5 * s);
    } else {
      ctx.fillStyle = '#efeae0';
      ctx.fillRect(neck.x - 14 * s, neck.y - 2 * s, 28 * s, 7 * s);
      if (isBack) {
        ctx.fillStyle = '#162d57';
        ctx.font = `700 ${Math.max(4, 4.5 * s)}px "Barlow Condensed", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('EKRTN', chest.x, neck.y + 3 * s);
      }
    }
  } else if (style === 'manson_cyber') {
    // Midnight navy cyber jersey with topographic wave lines & cyan splash flanks
    ctx.fillStyle = '#08182e';
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);

    ctx.strokeStyle = 'rgba(14, 165, 233, 0.22)';
    ctx.lineWidth = 1.1 * s;
    for (let wy = 0; wy < 6; wy++) {
      const yy = topY + h * (0.14 + wy * 0.14);
      ctx.beginPath();
      ctx.moveTo(chest.x - tw * 1.4, yy);
      ctx.bezierCurveTo(
        chest.x - tw * 0.4,
        yy - 6 * s,
        chest.x + tw * 0.4,
        yy + 7 * s,
        chest.x + tw * 1.4,
        yy - 2 * s
      );
      ctx.stroke();
    }

    // Cyan grunge splashes along flanks
    ctx.fillStyle = 'rgba(0, 229, 255, 0.32)';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(chest.x + dir * tw * 0.96, botY);
      ctx.lineTo(chest.x + dir * tw * 0.62, topY + h * 0.68);
      ctx.lineTo(chest.x + dir * tw * 0.78, topY + h * 0.52);
      ctx.lineTo(chest.x + dir * tw * 1.15, topY + h * 0.35);
      ctx.lineTo(chest.x + dir * tw * 1.25, botY);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp white vertical hem accent lines
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(chest.x - 2.6 * s, topY + h * 0.68, 1.3 * s, h * 0.36);
    ctx.fillStyle = '#00E5FF';
    ctx.fillRect(chest.x + 1.3 * s, topY + h * 0.68, 1.3 * s, h * 0.36);

    if (!isBack && view !== 'side') {
      // Crisp white collar with dark hash edges
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(neck.x - 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x, neck.y + 13 * s);
      ctx.lineTo(neck.x + 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 9 * s, neck.y - 3 * s);
      ctx.lineTo(neck.x - 9 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#08182e';
      ctx.lineWidth = 1.0 * s;
      ctx.stroke();

      // Cyan shoulder chevrons
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.moveTo(chest.x - tw * 0.85, topY + h * 0.14);
      ctx.lineTo(chest.x - tw * 0.25, topY + h * 0.08);
      ctx.moveTo(chest.x + tw * 0.85, topY + h * 0.14);
      ctx.lineTo(chest.x + tw * 0.25, topY + h * 0.08);
      ctx.stroke();

      // Silver leaf & trident chest marks
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(chest.x - tw * 0.42, topY + h * 0.22);
      ctx.lineTo(chest.x - tw * 0.3, topY + h * 0.27);
      ctx.lineTo(chest.x - tw * 0.45, topY + h * 0.31);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(chest.x + tw * 0.34, topY + h * 0.21);
      ctx.lineTo(chest.x + tw * 0.34, topY + h * 0.32);
      ctx.moveTo(chest.x + tw * 0.28, topY + h * 0.22);
      ctx.lineTo(chest.x + tw * 0.4, topY + h * 0.22);
      ctx.moveTo(chest.x + tw * 0.4, topY + h * 0.22);
      ctx.lineTo(chest.x + tw * 0.4, topY + h * 0.3);
      ctx.stroke();

      // Sharp metallic gothic wordmark Manson
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 0.7 * s;
      ctx.font = `italic 800 ${Math.max(7.0, (is3Q ? 9.4 : 11.8) * s)}px "UnifrakturMaguntia", "Barlow Condensed", serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Manson', chest.x, topY + h * 0.46);
    } else if (view === 'side') {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(neck.x - 10 * s, neck.y - 2 * s, 20 * s, 7 * s);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 ${Math.max(5.5, 8.6 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('MAN', chest.x + 1.5 * s, topY + h * 0.46);
    } else {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(neck.x - 14 * s, neck.y - 2 * s, 28 * s, 7 * s);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `800 ${Math.max(7, 11 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('DRACO', chest.x, topY + h * 0.36);
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(chest.x - tw * 0.38, topY + h * 0.44);
      ctx.lineTo(chest.x + tw * 0.38, topY + h * 0.4);
      ctx.stroke();
    }
  } else if (style === 'accounting_wing') {
    // Deep navy body with subtle geometric grid pattern
    ctx.fillStyle = '#112750';
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.1)';
    ctx.lineWidth = 0.8 * s;
    for (let gy = topY; gy < botY; gy += 11 * s) {
      ctx.beginPath();
      ctx.moveTo(chest.x - tw * 1.3, gy);
      ctx.lineTo(chest.x + tw * 1.3, gy);
      ctx.stroke();
    }

    // Sweeping cream-beige side flame-claw wings
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#dfd5c5';
      ctx.beginPath();
      ctx.moveTo(chest.x + dir * tw * 1.15, botY + 8 * s);
      ctx.lineTo(chest.x + dir * tw * 0.42, botY + 8 * s);
      ctx.quadraticCurveTo(
        chest.x + dir * tw * 0.68,
        topY + h * 0.56,
        chest.x + dir * tw * 0.48,
        topY + h * 0.16
      );
      ctx.lineTo(chest.x + dir * tw * 1.18, topY + h * 0.04);
      ctx.closePath();
      ctx.fill();

      // Inner navy claw cuts at flank bottom
      ctx.fillStyle = '#112750';
      ctx.beginPath();
      ctx.moveTo(chest.x + dir * tw * 0.92, botY + 8 * s);
      ctx.lineTo(chest.x + dir * tw * 0.68, topY + h * 0.66);
      ctx.lineTo(chest.x + dir * tw * 1.05, botY + 8 * s);
      ctx.closePath();
      ctx.fill();
    }

    if (!isBack && view !== 'side') {
      // Crisp V-neck white inner insert + navy collar
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(neck.x - 8 * s, neck.y + 4 * s);
      ctx.lineTo(neck.x, neck.y + 18 * s);
      ctx.lineTo(neck.x + 8 * s, neck.y + 4 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0e2044';
      ctx.beginPath();
      ctx.moveTo(neck.x - 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x - 2 * s, neck.y + 16 * s);
      ctx.lineTo(neck.x - 7 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(neck.x + 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 2 * s, neck.y + 16 * s);
      ctx.lineTo(neck.x + 7 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();

      // WD mark on right chest & crimson/gold shield crest on left chest
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.max(4.6, 5.8 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('WD', chest.x - tw * 0.34, topY + h * 0.28);

      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 0.9 * s;
      ctx.fillRect(chest.x + tw * 0.26, topY + h * 0.2, 6.8 * s, 8.2 * s);
      ctx.strokeRect(chest.x + tw * 0.26, topY + h * 0.2, 6.8 * s, 8.2 * s);

      // Slanted white script wordmark
      ctx.save();
      ctx.translate(chest.x, topY + h * 0.48);
      ctx.rotate(-0.08);
      ctx.fillStyle = '#ffffff';
      ctx.font = `italic 700 ${Math.max(5.8, (is3Q ? 6.6 : 8.6) * s)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Accounting', 0, 0);
      ctx.strokeStyle = '#dfd5c5';
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(-tw * 0.36, 3 * s);
      ctx.quadraticCurveTo(0, 1 * s, tw * 0.36, 2.5 * s);
      ctx.stroke();
      ctx.restore();
    } else if (view === 'side') {
      ctx.fillStyle = '#dfd5c5';
      ctx.font = `700 ${Math.max(5.5, 8.2 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('ACC', chest.x + 1.5 * s, topY + h * 0.46);
    } else {
      ctx.fillStyle = '#0e2044';
      ctx.fillRect(neck.x - 14 * s, neck.y - 2 * s, 28 * s, 7 * s);
      ctx.fillStyle = '#dfd5c5';
      ctx.font = `700 ${Math.max(6.5, 10 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('AC', chest.x, topY + h * 0.36);
    }
  } else if (style === 'crimson_flame') {
    // Rich crimson gradient mesh body
    const cg = ctx.createLinearGradient(chest.x - tw, topY, chest.x + tw, botY);
    cg.addColorStop(0, '#7c111d');
    cg.addColorStop(0.45, '#4c0a12');
    cg.addColorStop(1, '#190306');
    ctx.fillStyle = cg;
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);

    // Silver-grey side panels + black flame overlays with champagne gold piping
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#cbd2dc';
      ctx.fillRect(chest.x + dir * (dir === 1 ? tw * 0.72 : tw * 1.15), topY + h * 0.25, tw * 0.44, h);

      ctx.fillStyle = '#0b0c10';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.25 * s;
      ctx.beginPath();
      ctx.moveTo(chest.x + dir * tw * 0.85, botY + 8 * s);
      ctx.lineTo(chest.x + dir * tw * 0.44, botY + 8 * s);
      ctx.quadraticCurveTo(
        chest.x + dir * tw * 0.62,
        topY + h * 0.64,
        chest.x + dir * tw * 0.56,
        topY + h * 0.36
      );
      ctx.lineTo(chest.x + dir * tw * 0.78, topY + h * 0.42);
      ctx.lineTo(chest.x + dir * tw * 0.92, topY + h * 0.22);
      ctx.lineTo(chest.x + dir * tw * 0.98, botY + 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper curved gold seam
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.0 * s;
      ctx.beginPath();
      ctx.moveTo(chest.x + dir * tw * 0.22, neck.y + 4 * s);
      ctx.quadraticCurveTo(chest.x + dir * tw * 0.64, topY + h * 0.16, chest.x + dir * tw * 0.96, topY + h * 0.32);
      ctx.stroke();
    }

    if (!isBack && view !== 'side') {
      // Textured silver V-neck collar
      ctx.fillStyle = '#d4d9e0';
      ctx.beginPath();
      ctx.moveTo(neck.x - 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x, neck.y + 15 * s);
      ctx.lineTo(neck.x + 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 9 * s, neck.y - 3 * s);
      ctx.lineTo(neck.x - 9 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.85 * s;
      ctx.stroke();
      ctx.fillStyle = '#4c0a12';
      ctx.beginPath();
      ctx.moveTo(neck.x - 4 * s, neck.y + 4 * s);
      ctx.lineTo(neck.x, neck.y + 11 * s);
      ctx.lineTo(neck.x + 4 * s, neck.y + 4 * s);
      ctx.closePath();
      ctx.fill();

      // Right chest white 3-bar athletic mark
      ctx.fillStyle = '#f8fafc';
      for (let bi = 0; bi < 3; bi++) {
        ctx.fillRect(chest.x - tw * 0.42 + bi * 2.8 * s, topY + h * (0.28 - bi * 0.03), 1.8 * s, (3 + bi * 2) * s);
      }
      // Left chest red-gold circular crest
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.0 * s;
      ctx.beginPath();
      ctx.arc(chest.x + tw * 0.34, topY + h * 0.25, 4.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crisp white handwritten signature flourish across chest
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.35 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(chest.x - tw * 0.44, topY + h * 0.42);
      ctx.bezierCurveTo(
        chest.x - tw * 0.16,
        topY + h * 0.33,
        chest.x - tw * 0.08,
        topY + h * 0.52,
        chest.x + tw * 0.08,
        topY + h * 0.39
      );
      ctx.bezierCurveTo(
        chest.x + tw * 0.18,
        topY + h * 0.32,
        chest.x + tw * 0.32,
        topY + h * 0.45,
        chest.x + tw * 0.46,
        topY + h * 0.41
      );
      ctx.stroke();
    } else if (view === 'side') {
      ctx.fillStyle = '#d4d9e0';
      ctx.fillRect(neck.x - 10 * s, neck.y - 2 * s, 20 * s, 7 * s);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(chest.x - 7 * s, topY + h * 0.42);
      ctx.quadraticCurveTo(chest.x, topY + h * 0.35, chest.x + 8 * s, topY + h * 0.43);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#d4d9e0';
      ctx.fillRect(neck.x - 14 * s, neck.y - 2 * s, 28 * s, 7 * s);
    }
  } else {
    // classic_preppy
    ctx.fillStyle = '#f6f8fa';
    ctx.fillRect(chest.x - tw * 1.8, topY - 4 * s, tw * 3.6, h + 20 * s);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
    ctx.fillRect(chest.x + tw * 0.45, topY, tw * 1.2, h + 16 * s);

    if (!isBack) {
      ctx.fillStyle = '#090a0d';
      ctx.beginPath();
      ctx.moveTo(neck.x - 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x, neck.y + 13 * s);
      ctx.lineTo(neck.x + 14 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 9 * s, neck.y - 3 * s);
      ctx.lineTo(neck.x - 9 * s, neck.y - 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9 * s;
      ctx.stroke();

      if (view !== 'side') {
        ctx.fillStyle = '#0a0b0e';
        ctx.fillRect(neck.x - 3.3 * s, neck.y + 8 * s, 6.6 * s, 19 * s);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(neck.x, neck.y + 14 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.arc(neck.x, neck.y + 21 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
        drawLaurelWreath(ctx, chest.x - tw * 0.36, topY + h * 0.31, 5.2 * s, '#0b0c10');
      }
    } else {
      ctx.fillStyle = '#090a0d';
      ctx.fillRect(neck.x - 14 * s, neck.y - 2 * s, 28 * s, 7 * s);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.0 * s;
      ctx.beginPath();
      ctx.moveTo(neck.x - 13 * s, neck.y + 2 * s);
      ctx.lineTo(neck.x + 13 * s, neck.y + 2 * s);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawBottomGarmentDetails(
  ctx: CanvasRenderingContext2D,
  style: OutfitSetId,
  pelvis: Vec2,
  pw: number,
  s: number,
  view: PreviewAngle | 'side'
): void {
  const isBack = view === 'back';
  const yTop = pelvis.y + 1 * s;
  ctx.save();
  if (style === 'pavtros_emerald') {
    ctx.fillStyle = '#055e36';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 4 * s, pw * 1.96, 10 * s);
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.85)';
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(pelvis.x - pw * 0.98, yTop - 4 * s, pw * 1.96, 10 * s);
    if (!isBack) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pelvis.x - 10 * s, yTop - 2.5 * s, 20 * s, 6.8 * s);
      ctx.fillStyle = '#055e36';
      ctx.font = `700 ${Math.max(4, 4.6 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PAVTROS', pelvis.x, yTop + 2.6 * s);
      ctx.strokeStyle = '#ede8d5';
      ctx.lineWidth = 1.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x - 5.2 * s, yTop + 25 * s);
      ctx.moveTo(pelvis.x + 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x + 5.2 * s, yTop + 25 * s);
      ctx.stroke();
    }
  } else if (style === 'pavtros_navy') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 4 * s, pw * 1.96, 10 * s);
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.85)';
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(pelvis.x - pw * 0.98, yTop - 4 * s, pw * 1.96, 10 * s);
    if (!isBack) {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0d1d3b';
      ctx.lineWidth = 0.85 * s;
      ctx.fillRect(pelvis.x - 10 * s, yTop - 2.5 * s, 20 * s, 6.8 * s);
      ctx.strokeRect(pelvis.x - 10 * s, yTop - 2.5 * s, 20 * s, 6.8 * s);
      ctx.fillStyle = '#0d1d3b';
      ctx.font = `700 ${Math.max(4, 4.6 * s)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('PAVTROS', pelvis.x, yTop + 2.6 * s);
      ctx.strokeStyle = '#e8f5dd';
      ctx.lineWidth = 1.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x - 5.2 * s, yTop + 25 * s);
      ctx.moveTo(pelvis.x + 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x + 5.2 * s, yTop + 25 * s);
      ctx.stroke();
    }
  } else if (style === 'california_gothic') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.85)';
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    if (!isBack) {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.7 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x - 5.0 * s, yTop + 24 * s);
      ctx.moveTo(pelvis.x + 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x + 5.0 * s, yTop + 24 * s);
      ctx.stroke();
    }
  } else if (style === 'aero_stealth') {
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 2 * s, pw * 1.96, 8 * s);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
    ctx.lineWidth = 0.9 * s;
    ctx.beginPath();
    ctx.moveTo(pelvis.x - pw * 0.98, yTop + 6 * s);
    ctx.lineTo(pelvis.x + pw * 0.98, yTop + 6 * s);
    ctx.stroke();
  } else if (style === 'classic_preppy') {
    // Tailored dark belt & brushed silver buckle
    ctx.fillStyle = '#111827';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 2 * s, pw * 1.96, 7.5 * s);
    if (!isBack) {
      ctx.strokeStyle = '#dce4f0';
      ctx.lineWidth = 1.2 * s;
      ctx.strokeRect(pelvis.x - 4.2 * s, yTop - 1.2 * s, 8.4 * s, 5.8 * s);
    }
  } else if (style === 'motivation_navy') {
    ctx.fillStyle = '#0f284f';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    ctx.strokeStyle = '#ece4ce';
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    if (!isBack) {
      ctx.strokeStyle = '#ece4ce';
      ctx.lineWidth = 1.7 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x - 5.0 * s, yTop + 23 * s);
      ctx.moveTo(pelvis.x + 3.6 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x + 5.0 * s, yTop + 23 * s);
      ctx.stroke();
    }
  } else if (style === 'ekrtn_stripe') {
    // Tailored navy belt with brass/silver buckle over cream trousers
    ctx.fillStyle = '#162d57';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 2 * s, pw * 1.96, 7.5 * s);
    if (!isBack) {
      ctx.strokeStyle = '#efeae0';
      ctx.lineWidth = 1.2 * s;
      ctx.strokeRect(pelvis.x - 4.2 * s, yTop - 1.2 * s, 8.4 * s, 5.8 * s);
    }
  } else if (style === 'manson_cyber') {
    ctx.fillStyle = '#08182e';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 1.1 * s;
    ctx.strokeRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    if (!isBack) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 3.4 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x - 4.8 * s, yTop + 22 * s);
      ctx.moveTo(pelvis.x + 3.4 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x + 4.8 * s, yTop + 22 * s);
      ctx.stroke();
    }
  } else if (style === 'accounting_wing') {
    ctx.fillStyle = '#112750';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    ctx.strokeStyle = '#dfd5c5';
    ctx.lineWidth = 1.15 * s;
    ctx.strokeRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    if (!isBack) {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 3.4 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x - 4.8 * s, yTop + 22 * s);
      ctx.moveTo(pelvis.x + 3.4 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x + 4.8 * s, yTop + 22 * s);
      ctx.stroke();
    }
  } else if (style === 'crimson_flame') {
    ctx.fillStyle = '#0b0c10';
    ctx.fillRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(pelvis.x - pw * 0.98, yTop - 3 * s, pw * 1.96, 9 * s);
    if (!isBack) {
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(pelvis.x - 3.4 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x - 4.8 * s, yTop + 22 * s);
      ctx.moveTo(pelvis.x + 3.4 * s, yTop + 6 * s);
      ctx.lineTo(pelvis.x + 4.8 * s, yTop + 22 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Sniper Rifle Renderer
// ---------------------------------------------------------------------------
export function drawSniperRifle(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  gripX: number,
  gripY: number,
  angle: number,
  facing: 1 | -1,
  s: number,
  options: {
    recoilBack?: number;
    boltCycle?: number;
    showScopeGlint?: boolean;
    glintIntensity?: number;
    time?: number;
  } = {}
): { muzzleX: number; muzzleY: number; ejectionX: number; ejectionY: number } {
  const weapon = WEAPON_BY_ID[char.weaponId] || WEAPON_BY_ID.bolt_heavy;
  const skin = WEAPON_SKIN_BY_ID[char.weaponSkin] || WEAPON_SKIN_BY_ID.chrome_sapphire;
  const barrelLen = weapon.barrelLength * s * 0.88;
  const recoil = (options.recoilBack || 0) * 14 * s;

  ctx.save();
  ctx.translate(gripX, gripY);
  ctx.rotate(angle);
  if (facing === -1) ctx.scale(1, -1);
  ctx.translate(-recoil, 0);

  ctx.fillStyle = skin.body;
  ctx.strokeStyle = '#070a12';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-36 * s, 2 * s);
  ctx.lineTo(-10 * s, -4 * s);
  ctx.lineTo(-10 * s, 7 * s);
  ctx.lineTo(-34 * s, 9 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skin.body;
  ctx.fillRect(-10 * s, -6 * s, 32 * s, 11 * s);
  ctx.strokeRect(-10 * s, -6 * s, 32 * s, 11 * s);
  ctx.fillStyle = skin.accent;
  ctx.fillRect(-8 * s, -2 * s, 26 * s, 2.2 * s);

  ctx.fillStyle = '#0c0f17';
  ctx.beginPath();
  ctx.moveTo(-6 * s, 5 * s);
  ctx.lineTo(-11 * s, 17 * s);
  ctx.lineTo(-4 * s, 17 * s);
  ctx.lineTo(0, 5 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = skin.metal;
  ctx.fillRect(6 * s, 5 * s, 8 * s, 12 * s);
  ctx.strokeRect(6 * s, 5 * s, 8 * s, 12 * s);

  ctx.fillStyle = '#2c3547';
  ctx.fillRect(22 * s, -4.5 * s, barrelLen, 4.2 * s);
  ctx.strokeRect(22 * s, -4.5 * s, barrelLen, 4.2 * s);
  ctx.fillStyle = 'rgba(0, 229, 255, 0.45)';
  ctx.fillRect(22 * s, -4.2 * s, barrelLen, 1.1 * s);

  const brakeX = 22 * s + barrelLen - 4 * s;
  ctx.fillStyle = skin.metal;
  ctx.fillRect(brakeX, -6.5 * s, 12 * s, 8.2 * s);
  ctx.strokeRect(brakeX, -6.5 * s, 12 * s, 8.2 * s);
  ctx.fillStyle = '#0a0e18';
  ctx.fillRect(brakeX + 3 * s, -5 * s, 2 * s, 5 * s);
  ctx.fillRect(brakeX + 7 * s, -5 * s, 2 * s, 5 * s);

  const boltSlide = Math.sin((options.boltCycle || 0) * Math.PI) * 10 * s;
  ctx.fillStyle = '#dce4f0';
  ctx.beginPath();
  ctx.arc(3 * s - boltSlide, -1 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.fillRect(-1 * s, -15 * s, 26 * s, 6.5 * s);
  ctx.strokeRect(-1 * s, -15 * s, 26 * s, 6.5 * s);
  ctx.fillStyle = skin.body;
  ctx.fillRect(22 * s, -17 * s, 11 * s, 10.5 * s);
  ctx.strokeRect(22 * s, -17 * s, 11 * s, 10.5 * s);
  ctx.fillStyle = skin.scopeGlow;
  ctx.fillRect(32 * s, -16 * s, 2 * s, 8.5 * s);

  if (options.showScopeGlint) {
    const t = options.time || 0;
    const gi = Math.max(0.3, options.glintIntensity ?? 1);
    const pulse = (0.8 + 0.25 * Math.sin(t * 22)) * gi;
    ctx.save();
    ctx.translate(33 * s, -11.5 * s);
    const r = 22 * s * pulse;
    const gg = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
    gg.addColorStop(0, 'rgba(255,255,255,0.95)');
    gg.addColorStop(0.28, skin.scopeGlow);
    gg.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(-r * 1.4, 0);
    ctx.lineTo(r * 1.4, 0);
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(0, r * 0.7);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const mLocalX = brakeX + 12 * s - recoil;
  const mLocalY = (-2.2 * s) * facing;
  const eLocalX = 6 * s - recoil;
  const eLocalY = (-5 * s) * facing;

  return {
    muzzleX: gripX + mLocalX * cos - mLocalY * sin,
    muzzleY: gripY + mLocalX * sin + mLocalY * cos,
    ejectionX: gripX + eLocalX * cos - eLocalY * sin,
    ejectionY: gripY + eLocalX * sin + eLocalY * cos,
  };
}

// ---------------------------------------------------------------------------
// Unified Silhouette Skeleton Rig Helper (shared by Studio Preview & Live Combat)
// ---------------------------------------------------------------------------
function drawSeamlessArmUnified(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  arm: { sh: Vec2; el: Vec2; wr: Vec2; hd: Vec2; side: -1 | 1 },
  chest: Vec2,
  tw: number,
  s: number,
  view: PreviewAngle | 'side',
  seed: number,
  useSleeve: boolean,
  isBack3Q = false
): void {
  const isSide = view === 'side';
  const isBack = view === 'back';
  const side = arm.side;
  const armVec = vSub(arm.el, arm.sh);
  const armLen = vLen(armVec);
  const armDir = vNorm(armVec);
  const armPerp = vPerp(armDir);
  const shR = (isSide ? 13.5 : 12.8) * s;

  const nodes = [arm.sh, arm.el, arm.wr, arm.hd];
  const wL = [11.5 * s, 8.6 * s, 5.8 * s, 6.4 * s];
  const wR = [11.0 * s, 8.2 * s, 5.6 * s, 6.1 * s];
  const contour = buildSeamlessLimb(nodes, wL, wR);

  // Fill skin or compression tactical aim sleeve
  ctx.save();
  tracePoly(ctx, contour);
  ctx.fillStyle = useSleeve ? '#141e35' : char.skinTone;
  ctx.fill();
  ctx.restore();

  // Exact double-ink sketch contour from Unified Silhouette Edition
  doubleInkPoly(ctx, contour, true, seed, 1.9 * s);

  // Short-sleeve garment cap matching equipped top (graphics aligned to arm vector!)
  const topSet = OUTFIT_BY_ID[char.topStyle] || OUTFIT_BY_ID.pavtros_navy;
  const sleeveLen = armLen * 0.62;
  const sleeveEnd = vAdd(arm.sh, vMul(armDir, sleeveLen));
  const sleevePoly = buildSeamlessLimb([arm.sh, sleeveEnd], [13.2 * s, 11.4 * s], [12.6 * s, 11.0 * s]);
  const armAngleRad = Math.atan2(armDir.y, armDir.x) - Math.PI / 2;
  ctx.save();
  tracePoly(ctx, sleevePoly);
  ctx.fillStyle = topSet.primaryColor;
  ctx.fill();
  ctx.clip();
  ctx.translate(arm.sh.x, arm.sh.y);
  ctx.rotate(armAngleRad);
  if (char.topStyle === 'pavtros_emerald' || char.topStyle === 'pavtros_navy') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-16 * s, sleeveLen * 0.36, 32 * s, sleeveLen * 0.38);
    ctx.fillStyle = '#d4af37';
    ctx.font = `700 ${Math.max(4, 4.8 * s)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('VICT', 0, sleeveLen * 0.63);
  } else if (char.topStyle === 'classic_preppy') {
    ctx.fillStyle = '#090a0d';
    ctx.fillRect(-16 * s, sleeveLen - 6 * s, 32 * s, 7 * s);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16 * s, sleeveLen - 3.6 * s, 32 * s, 1.4 * s);
  } else if (char.topStyle === 'aero_stealth') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(side === 1 ? 5 * s : -11 * s, -4 * s, 6 * s, sleeveLen + 8 * s);
  } else if (char.topStyle === 'motivation_navy') {
    ctx.fillStyle = '#ece4ce';
    ctx.fillRect(-16 * s, sleeveLen - 5.2 * s, 32 * s, 3.6 * s);
  } else if (char.topStyle === 'ekrtn_stripe') {
    ctx.fillStyle = '#efeae0';
    ctx.fillRect(-10 * s, -4 * s, 6 * s, sleeveLen + 8 * s);
    ctx.fillRect(4 * s, -4 * s, 6 * s, sleeveLen + 8 * s);
    ctx.fillRect(-16 * s, sleeveLen - 4.8 * s, 32 * s, 5.5 * s);
  } else if (char.topStyle === 'manson_cyber') {
    // Racing white-and-black shoulder stripe + cyan cuff trim
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-3.6 * s, -4 * s, 7.2 * s, sleeveLen + 6 * s);
    ctx.fillStyle = '#08182e';
    ctx.fillRect(-1.2 * s, -4 * s, 2.4 * s, sleeveLen + 6 * s);
    ctx.fillStyle = '#00E5FF';
    ctx.fillRect(-16 * s, sleeveLen - 4.5 * s, 32 * s, 2.6 * s);
  } else if (char.topStyle === 'accounting_wing') {
    ctx.fillStyle = '#dfd5c5';
    ctx.fillRect(-16 * s, sleeveLen * 0.28, 32 * s, sleeveLen * 0.34);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-16 * s, sleeveLen * 0.6, 32 * s, 2.6 * s);
    ctx.fillStyle = '#0e2044';
    ctx.fillRect(-16 * s, sleeveLen - 4.8 * s, 32 * s, 5.4 * s);
  } else if (char.topStyle === 'crimson_flame') {
    ctx.fillStyle = '#0b0c10';
    ctx.fillRect(-16 * s, sleeveLen * 0.45, 32 * s, sleeveLen * 0.35);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-16 * s, sleeveLen * 0.44, 32 * s, 1.5 * s);
    ctx.fillStyle = '#d4d9e0';
    ctx.fillRect(-16 * s, sleeveLen - 4.8 * s, 32 * s, 5.4 * s);
  }
  ctx.restore();
  doubleInkPoly(ctx, sleevePoly, true, seed + 4, 1.55 * s);

  // Tangential Deltoid Cap insertion (~42% down upper arm) & Axillary Fold
  const insT = 0.42;
  const insCenter = vAdd(arm.sh, vMul(armDir, armLen * insT));
  const wLeftAtIns = wL[0] + (wL[1] - wL[0]) * insT;
  const wRightAtIns = wR[0] + (wR[1] - wR[0]) * insT;
  const ptLeftAtIns = vAdd(insCenter, vMul(armPerp, wLeftAtIns));
  const ptRightAtIns = vAdd(insCenter, vMul(armPerp, -wRightAtIns));
  const outerIns = side === 1 ? ptRightAtIns : ptLeftAtIns;
  const outerNorm = side === 1 ? vMul(armPerp, -1) : armPerp;

  const axT = 0.28;
  const axCenter = vAdd(arm.sh, vMul(armDir, armLen * axT));
  const wInnerAtAx = side === 1 ? wL[0] + (wL[1] - wL[0]) * axT : wR[0] + (wR[1] - wR[0]) * axT;
  const innerAtAx = vAdd(axCenter, vMul(outerNorm, -wInnerAtAx));

  if (isSide) {
    const capTop = { x: arm.sh.x, y: arm.sh.y - shR * 0.85 };
    const apex = vAdd(insCenter, vMul(armDir, 4 * s));
    inkCubic(ctx, capTop, { x: arm.sh.x + shR * 1.1, y: arm.sh.y - 2 * s }, vAdd(arm.sh, vAdd(vMul(armDir, armLen * 0.25), { x: shR * 0.85, y: 0 })), apex, seed + 8, 1.3 * s);
    hatchShade(ctx, arm.sh.x - 2 * s, arm.sh.y + 9 * s, 8 * s, 3 * s, 3);
  } else if (!isBack) {
    const capStart = { x: arm.sh.x - side * 4.5 * s, y: arm.sh.y - shR * 0.72 };
    const cp1 = vAdd(arm.sh, vAdd(vMul(outerNorm, shR * (isBack3Q ? 0.85 : 1.08)), { x: 0, y: -3 * s }));
    const cp2 = vAdd(outerIns, vMul(armDir, -10 * s));
    inkCubic(ctx, capStart, cp1, cp2, outerIns, seed + 8, (isBack3Q ? 1.1 : 1.4) * s);
    const pecEdge = { x: chest.x + side * (tw * (isBack3Q ? 0.42 : 0.62)), y: chest.y + 13 * s };
    inkCurve(ctx, pecEdge.x, pecEdge.y, (pecEdge.x + innerAtAx.x) / 2, innerAtAx.y - 2 * s, innerAtAx.x, innerAtAx.y, seed + 14, 1.2 * s);
  }

  // Elbow joint bands & hatch shading from Unified Silhouette Edition
  const elPerp = vPerp(vNorm(vSub(arm.wr, arm.el)));
  inkLine(ctx, arm.el.x - elPerp.x * 7 * s, arm.el.y - elPerp.y * 7 * s - 2 * s, arm.el.x + elPerp.x * 7 * s, arm.el.y + elPerp.y * 7 * s - 2 * s, seed + 20, 1.15 * s);
  inkLine(ctx, arm.el.x - elPerp.x * 6.5 * s, arm.el.y - elPerp.y * 6.5 * s + 3 * s, arm.el.x + elPerp.x * 6.5 * s, arm.el.y + elPerp.y * 6.5 * s + 3 * s, seed + 25, 1.05 * s);
  hatchShade(ctx, arm.el.x, arm.el.y, 9 * s, 2.8 * s, 3);

  // Wrist band & thumb separation inside boxy mitten hand
  inkLine(ctx, arm.wr.x - elPerp.x * 5.6 * s, arm.wr.y - elPerp.y * 5.6 * s, arm.wr.x + elPerp.x * 5.6 * s, arm.wr.y + elPerp.y * 5.6 * s, seed + 30, 1.15 * s);
  const handMid = vAdd(arm.wr, vMul(vSub(arm.hd, arm.wr), 0.52));
  inkLine(ctx, handMid.x, handMid.y, handMid.x + side * 4.5 * s, handMid.y + 6 * s, seed + 35, 1.15 * s);
}

function drawSeamlessLegUnified(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  leg: { hp: Vec2; kn: Vec2; an: Vec2; toe: Vec2; heel: Vec2 },
  side: -1 | 1,
  s: number,
  seed: number,
  darkShade = 1.0,
  isSide = false,
  widthScale = 1.0
): void {
  const bottomSet = OUTFIT_BY_ID[char.bottomStyle] || OUTFIT_BY_ID.pavtros_navy;
  const isLongPants = Boolean(bottomSet?.isLongPants);
  const shoeInfo = SHOE_OPTIONS.find((sh) => sh.id === char.shoeStyle) || SHOE_OPTIONS[0];
  const shortsColor =
    char.bottomStyle === 'pavtros_emerald'
      ? '#f5f6f7'
      : char.bottomStyle === 'crimson_flame'
      ? '#0b0c10'
      : bottomSet.primaryColor;

  // Seamless leg contour cleanly separated from wedge foot so any rotation stays crisp
  const nodes = [leg.hp, leg.kn, leg.an];
  const wL = [14.6 * s * widthScale, 9.2 * s * widthScale, 5.6 * s];
  const wR = [13.8 * s * widthScale, 8.8 * s * widthScale, 5.6 * s];
  const legContour = buildSeamlessLimb(nodes, wL, wR);

  ctx.save();
  tracePoly(ctx, legContour);
  ctx.fillStyle = shadeHex(char.skinTone, darkShade);
  ctx.fill();
  ctx.restore();
  doubleInkPoly(ctx, legContour, true, seed, 1.9 * s);

  const thighVec = vSub(leg.kn, leg.hp);
  const thighDir = vNorm(thighVec);
  const thighLen = vLen(thighVec);
  const hpRoot = vSub(leg.hp, vMul(thighDir, 10 * s));

  if (isLongPants) {
    const pPoly = buildSeamlessLimb(
      [hpRoot, leg.kn, leg.an],
      [16.6 * s * widthScale, 14.8 * s * widthScale, 12.8 * s * widthScale],
      [15.8 * s * widthScale, 14.2 * s * widthScale, 12.4 * s * widthScale]
    );
    ctx.save();
    tracePoly(ctx, pPoly);
    ctx.fillStyle = shadeHex(char.bottomStyle === 'ekrtn_stripe' ? '#e6dfd0' : '#1c2436', darkShade);
    ctx.fill();
    ctx.restore();
    doubleInkPoly(ctx, pPoly, true, seed + 6, 1.8 * s);
    // Crisp trouser crease highlight
    inkLine(ctx, leg.hp.x, leg.hp.y + 8 * s, leg.kn.x, leg.kn.y, seed + 9, 1.0 * s, 'rgba(220,228,240,0.3)');
    inkLine(ctx, leg.kn.x, leg.kn.y, leg.an.x, leg.an.y, seed + 10, 1.0 * s, 'rgba(220,228,240,0.28)');
  } else {
    // Tailored streetwear shorts tucked up into the pelvic saddle and scaled cleanly on 3/4 views
    const shortsMid: Vec2 = {
      x: leg.hp.x + thighDir.x * (thighLen * 0.68),
      y: leg.hp.y + thighDir.y * (thighLen * 0.68),
    };
    const sAngle = Math.atan2(thighDir.y, thighDir.x) - Math.PI / 2;
    const sLen = vLen(vSub(shortsMid, hpRoot));
    const outerTop = 16.0 * s * widthScale;
    const innerTop = 14.8 * s * widthScale;
    const outerHem = 17.2 * s * widthScale;
    const innerHem = 15.8 * s * widthScale;
    const shortsPoly = buildSeamlessLimb(
      [hpRoot, shortsMid],
      [side === -1 ? outerTop : innerTop, side === -1 ? outerHem : innerHem],
      [side === 1 ? outerTop : innerTop, side === 1 ? outerHem : innerHem]
    );
    ctx.save();
    tracePoly(ctx, shortsPoly);
    ctx.fillStyle = shadeHex(shortsColor, darkShade);
    ctx.fill();
    ctx.clip();
    ctx.translate(hpRoot.x, hpRoot.y);
    ctx.rotate(sAngle);
    if (char.bottomStyle === 'aero_stealth') {
      ctx.fillStyle = '#f8fafc';
      const stripeW = 6.5 * s * widthScale;
      ctx.fillRect(side === -1 ? -outerHem : innerHem - stripeW, 0, stripeW, sLen + 8 * s);
    } else if (char.bottomStyle === 'california_gothic' && !isSide) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${Math.max(5.2, 9.2 * s * widthScale)}px "UnifrakturMaguntia", serif`;
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(0, sLen * 0.68);
      ctx.rotate(side * 0.22);
      ctx.fillText(side === -1 ? 'Calif' : 'ornia', 0, 0);
      ctx.restore();
    } else if ((char.bottomStyle === 'pavtros_emerald' || char.bottomStyle === 'pavtros_navy') && !isSide) {
      if (side === 1) {
        drawPavtrosCrest(ctx, 0, sLen * 0.68, 5.8 * s * widthScale);
      } else {
        ctx.fillStyle = char.bottomStyle === 'pavtros_emerald' ? '#09090b' : '#f8fafc';
        ctx.font = `italic 600 ${Math.max(3.8, 4.1 * s * widthScale)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText('dreams', 0, sLen * 0.68);
      }
    } else if (char.bottomStyle === 'motivation_navy') {
      ctx.fillStyle = '#ece4ce';
      ctx.fillRect(-outerHem, sLen - 5 * s, outerHem + innerHem, 3.2 * s);
    } else if (char.bottomStyle === 'manson_cyber') {
      ctx.fillStyle = '#00E5FF';
      const stripeW = 4.2 * s * widthScale;
      ctx.fillRect(side === -1 ? -outerHem : innerHem - stripeW, 0, stripeW, sLen + 8 * s);
    } else if (char.bottomStyle === 'accounting_wing') {
      ctx.fillStyle = '#dfd5c5';
      const wingW = 6.2 * s * widthScale;
      ctx.fillRect(side === -1 ? -outerHem : innerHem - wingW, 0, wingW, sLen + 8 * s);
    } else if (char.bottomStyle === 'crimson_flame') {
      ctx.fillStyle = '#7c111d';
      const panelW = 5.4 * s * widthScale;
      ctx.fillRect(side === -1 ? -outerHem : innerHem - panelW, 0, panelW, sLen + 8 * s);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(side === -1 ? -outerHem + panelW : innerHem - panelW - 1.5 * s, 0, 1.5 * s, sLen + 8 * s);
    }
    ctx.restore();
    doubleInkPoly(ctx, shortsPoly, true, seed + 6, 1.7 * s);

    // Signature Trapezoid Knee Cap & hatch shade directly from the studio reference
    const kw = 8.0 * s * widthScale;
    const kh = 6.0 * s;
    const kneePts: Vec2[] = [
      { x: leg.kn.x - kw, y: leg.kn.y - kh * 0.45 },
      { x: leg.kn.x + kw, y: leg.kn.y - kh * 0.45 },
      { x: leg.kn.x + kw * 0.72, y: leg.kn.y + kh },
      { x: leg.kn.x - kw * 0.72, y: leg.kn.y + kh },
    ];
    doubleInkPoly(ctx, kneePts, true, seed + 18, 1.15 * s, 'rgba(15, 23, 42, 0.55)');
    hatchShade(ctx, leg.kn.x, leg.kn.y + 1.5 * s, 9.0 * s * widthScale, 2.8 * s, 3);

    // Crisp crew sock
    const sockTop = { x: leg.an.x + (leg.kn.x - leg.an.x) * 0.24, y: leg.an.y + (leg.kn.y - leg.an.y) * 0.24 };
    const sockPoly = buildSeamlessLimb([sockTop, leg.an], [6.2 * s, 5.8 * s], [5.9 * s, 5.6 * s]);
    ctx.save();
    tracePoly(ctx, sockPoly);
    ctx.fillStyle = shadeHex('#f1f5f9', darkShade);
    ctx.fill();
    ctx.restore();
    doubleInkPoly(ctx, sockPoly, true, seed + 24, 1.1 * s);
  }

  // Rotation-safe convex trapezoid shoe aligned along heel -> toe vector (never twists/bowties)
  const footDir = vNorm(vSub(leg.toe, leg.heel));
  const collarHalf = 6.2 * s;
  const footPoly: Vec2[] = [
    { x: leg.an.x - footDir.x * collarHalf, y: leg.an.y - footDir.y * collarHalf },
    { x: leg.an.x + footDir.x * collarHalf, y: leg.an.y + footDir.y * collarHalf },
    leg.toe,
    leg.heel,
  ];
  ctx.save();
  tracePoly(ctx, footPoly);
  ctx.fillStyle = shadeHex(shoeInfo.base, darkShade);
  ctx.fill();
  ctx.restore();
  doubleInkPoly(ctx, footPoly, true, seed + 30, 1.5 * s);
  inkCurve(
    ctx,
    leg.heel.x,
    leg.heel.y,
    (leg.heel.x + leg.toe.x) / 2,
    (leg.heel.y + leg.toe.y) / 2 + 1.2 * s,
    leg.toe.x,
    leg.toe.y,
    seed + 34,
    1.25 * s,
    shoeInfo.sole
  );
}

/**
 * Draws a tailored pelvis/hip garment bridge uniting the waistband and both leg openings seamlessly.
 */
function drawPelvisGarmentSaddle(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  pelvis: Vec2,
  lHip: Vec2,
  rHip: Vec2,
  pw: number,
  s: number,
  widthScale = 1.0,
  isSide = false
): void {
  const bottomSet = OUTFIT_BY_ID[char.bottomStyle] || OUTFIT_BY_ID.pavtros_navy;
  const isLongPants = Boolean(bottomSet?.isLongPants);
  const fillCol =
    char.bottomStyle === 'ekrtn_stripe'
      ? '#e6dfd0'
      : isLongPants
      ? '#1c2436'
      : char.bottomStyle === 'pavtros_emerald'
      ? '#f5f6f7'
      : char.bottomStyle === 'crimson_flame'
      ? '#0b0c10'
      : bottomSet.primaryColor;
  const outerPad = (isSide ? 12.5 : 15.2) * s * widthScale;
  const leftHipX = Math.min(lHip.x, rHip.x) - outerPad;
  const rightHipX = Math.max(lHip.x, rHip.x) + outerPad;
  const saddleTopY = pelvis.y + 1 * s;
  const saddleHipY = pelvis.y + 18 * s;
  const saddleCrotchY = pelvis.y + (isLongPants ? 28 : 26) * s;

  const saddlePoly: Vec2[] = [
    { x: pelvis.x - pw * 0.98, y: saddleTopY },
    { x: pelvis.x + pw * 0.98, y: saddleTopY },
    { x: Math.max(rightHipX, pelvis.x + pw * 0.98), y: saddleHipY },
    { x: Math.max(rightHipX, pelvis.x + pw * 0.98) - 2 * s, y: saddleCrotchY },
    { x: pelvis.x, y: saddleCrotchY + 4 * s },
    { x: Math.min(leftHipX, pelvis.x - pw * 0.98) + 2 * s, y: saddleCrotchY },
    { x: Math.min(leftHipX, pelvis.x - pw * 0.98), y: saddleHipY },
  ];

  ctx.save();
  tracePoly(ctx, saddlePoly);
  ctx.fillStyle = fillCol;
  ctx.fill();
  ctx.restore();

  // Outer hip seam ink lines only (keeps thighs flowing seamlessly out of pelvis with no boxed line)
  inkLine(ctx, saddlePoly[1].x, saddlePoly[1].y, saddlePoly[2].x, saddlePoly[2].y, 410, 1.75 * s);
  inkLine(ctx, saddlePoly[0].x, saddlePoly[0].y, saddlePoly[6].x, saddlePoly[6].y, 415, 1.75 * s);
  if (isLongPants && !isSide) {
    // Center fly/pleat seam
    inkLine(ctx, pelvis.x, saddleTopY + 8 * s, pelvis.x, saddleCrotchY + 2 * s, 420, 1.0 * s, 'rgba(220,228,240,0.28)');
  }
}

/**
 * Draws the optional Blueprint Skeleton Rig Overlay from the user's studio reference!
 */
function drawSkeletonRigOverlay(
  ctx: CanvasRenderingContext2D,
  pts: {
    pelvis: Vec2;
    waist: Vec2;
    chest: Vec2;
    neck: Vec2;
    head: Vec2;
    lSh: Vec2;
    rSh: Vec2;
    lArm: { el: Vec2; wr: Vec2; hd: Vec2 };
    rArm: { el: Vec2; wr: Vec2; hd: Vec2 };
    lHip: Vec2;
    rHip: Vec2;
    lLeg: { kn: Vec2; an: Vec2; toe: Vec2 };
    rLeg: { kn: Vec2; an: Vec2; toe: Vec2 };
  },
  s: number
): void {
  const bones: Array<[Vec2, Vec2]> = [
    [pts.pelvis, pts.waist], [pts.waist, pts.chest], [pts.chest, pts.neck], [pts.neck, pts.head],
    [pts.chest, pts.lSh], [pts.lSh, pts.lArm.el], [pts.lArm.el, pts.lArm.wr], [pts.lArm.wr, pts.lArm.hd],
    [pts.chest, pts.rSh], [pts.rSh, pts.rArm.el], [pts.rArm.el, pts.rArm.wr], [pts.rArm.wr, pts.rArm.hd],
    [pts.pelvis, pts.lHip], [pts.lHip, pts.lLeg.kn], [pts.lLeg.kn, pts.lLeg.an], [pts.lLeg.an, pts.lLeg.toe],
    [pts.pelvis, pts.rHip], [pts.rHip, pts.rLeg.kn], [pts.rLeg.kn, pts.rLeg.an], [pts.rLeg.an, pts.rLeg.toe],
  ];
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.85)';
  ctx.lineWidth = Math.max(1.6, 2.2 * s);
  for (const [a, b] of bones) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const dots = [
    pts.pelvis, pts.waist, pts.chest, pts.neck, pts.head,
    pts.lSh, pts.rSh, pts.lArm.el, pts.rArm.el, pts.lArm.wr, pts.rArm.wr,
    pts.lHip, pts.rHip, pts.lLeg.kn, pts.rLeg.kn, pts.lLeg.an, pts.rLeg.an,
  ];
  for (const pt of dots) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(3, 4.4 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Character Creator 4-View Studio Preview (Exact Unified Silhouette Edition!)
// ---------------------------------------------------------------------------
export function drawCharacterStudioPreview(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  cx: number,
  footY: number,
  scale: number,
  view: PreviewAngle,
  time = 0,
  rimColor = 'rgba(0, 229, 255, 0.72)',
  options: { animPreset?: StudioAnimPreset; showRig?: boolean } = {}
): void {
  const s = scale * (char.bodyType === 'tailored_tall' ? 1.04 : char.bodyType === 'lean_f' ? 0.96 : 1.0);
  const preset = options.animPreset || 'neutral';
  const pose = evaluateStudioPose(preset, time);
  const sway = Math.sin(time * 2.1) * 1.8 * s;

  const is3Q = view === 'left45' || view === 'right45';
  const isBack = view === 'back';
  const torsoW = is3Q ? 0.78 : 1.0;
  const tw = 38 * s * torsoW;
  const ww = 24 * s * torsoW;
  const pw = 28 * s * torsoW;
  const nw = 10.4 * s;

  // Ground reflection oval shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0, 123, 255, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 2 * s, 46 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Exact Hierarchical Skeleton from 2D Anatomy Sketch Studio
  const pelvis: Vec2 = { x: cx, y: footY - 180 * s + pose.pelvisY * s };
  const waist: Vec2 = vAdd(pelvis, rot(0, -40 * s, pose.waist));
  const chest: Vec2 = vAdd(waist, rot(0, -44 * s, pose.waist + pose.chest));
  const neck: Vec2 = vAdd(chest, rot(0, -24 * s, pose.waist + pose.chest));
  const head: Vec2 = vAdd(neck, rot(0, -26 * s, pose.waist + pose.chest + pose.head));

  const shSpan = (is3Q ? 27 : 37) * s;
  const lSh: Vec2 = { x: chest.x - shSpan, y: chest.y + 4 * s };
  const rSh: Vec2 = { x: chest.x + shSpan, y: chest.y + 4 * s };

  const makeArm = (sh: Vec2, shDeg: number, elDeg: number, side: -1 | 1) => {
    const base = pose.waist + pose.chest + shDeg;
    const el = vAdd(sh, rot(side * 5 * s, 48 * s, base));
    const wr = vAdd(el, rot(side * 2 * s, 44 * s, base + elDeg));
    const hd = vAdd(wr, rot(0, 21 * s, base + elDeg));
    return { sh, el, wr, hd, side };
  };
  const lArm = makeArm(lSh, pose.lShoulder, pose.lElbow, -1);
  const rArm = makeArm(rSh, pose.rShoulder, pose.rElbow, 1);

  const hipSpan = (is3Q ? 14 : 20) * s;
  const lHip: Vec2 = { x: pelvis.x - hipSpan, y: pelvis.y + 18 * s };
  const rHip: Vec2 = { x: pelvis.x + hipSpan, y: pelvis.y + 18 * s };

  const makeLeg = (hp: Vec2, hDeg: number, kDeg: number, aDeg: number) => {
    const kn = vAdd(hp, rot(0, 74 * s, hDeg));
    const an = vAdd(kn, rot(0, 72 * s, hDeg + kDeg));
    const toe = vAdd(an, rot(16 * s, 16 * s, hDeg + kDeg + aDeg));
    const heel = vAdd(an, rot(-9 * s, 16 * s, hDeg + kDeg + aDeg));
    return { hp, kn, an, toe, heel };
  };
  const lLeg = makeLeg(lHip, pose.lHip, pose.lKnee, pose.lAnkle);
  const rLeg = makeLeg(rHip, pose.rHip, pose.rKnee, pose.rAnkle);

  const hasSleeve = char.accessory === 'tactical_sleeve' || char.accessory === 'sleeve_and_glasses';

  // Back hair layer
  drawHairBack(ctx, char.hairstyle, char.hairColor, head.x, head.y, s, view, sway);

  // Back arm behind torso on 3/4 views
  if (view === 'left45') drawSeamlessArmUnified(ctx, char, rArm, chest, tw, s, view, 800, false, true);
  if (view === 'right45') drawSeamlessArmUnified(ctx, char, lArm, chest, tw, s, view, 700, hasSleeve, true);

  const legWidthScale = is3Q ? 0.8 : 1.0;

  // Legs
  drawSeamlessLegUnified(ctx, char, lLeg, -1, s, 200, 1.0, false, legWidthScale);
  drawSeamlessLegUnified(ctx, char, rLeg, 1, s, 300, 0.96, false, legWidthScale);

  // Unified pelvis saddle uniting both leg openings smoothly beneath the shirt hem
  drawPelvisGarmentSaddle(ctx, char, pelvis, lHip, rHip, pw, s, legWidthScale, false);

  // Exact Studio Seamless Torso / Waist / Pelvis / Thick Neck Contour (ends cleanly at waistband top)
  const torsoContour: Vec2[] = [
    { x: neck.x - nw, y: neck.y },
    { x: neck.x + nw, y: neck.y },
    { x: chest.x + tw, y: chest.y + 2 * s },
    { x: waist.x + ww * 1.15, y: waist.y + 4 * s },
    { x: pelvis.x + pw, y: pelvis.y + 1 * s },
    { x: pelvis.x - pw, y: pelvis.y + 1 * s },
    { x: waist.x - ww * 1.15, y: waist.y + 4 * s },
    { x: chest.x - tw, y: chest.y + 2 * s },
  ];

  // Fill neck skin before shirt clips over it
  ctx.save();
  tracePoly(ctx, torsoContour);
  ctx.fillStyle = char.skinTone;
  ctx.fill();
  ctx.restore();

  drawTopGarmentDetails(ctx, char.topStyle, torsoContour, chest, waist, neck, tw, s, view);
  doubleInkPoly(ctx, torsoContour, true, 500, 2.0 * s);

  // Exposed double waistband, label & drawstrings drawn over the waist/saddle seam
  drawBottomGarmentDetails(ctx, char.bottomStyle, pelvis, pw, s, view);

  // Cyan arena rim highlight along shoulder contour
  ctx.save();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.45 * s;
  ctx.beginPath();
  ctx.moveTo(chest.x - tw, chest.y + 2 * s);
  ctx.lineTo(neck.x - nw, neck.y);
  ctx.stroke();
  ctx.restore();

  // Clavicle V lines above shirt collar
  if (!isBack) {
    inkLine(ctx, neck.x - nw * 0.65, neck.y + 4 * s, chest.x, chest.y + 8 * s, 508, 1.1 * s);
    inkLine(ctx, neck.x + nw * 0.65, neck.y + 4 * s, chest.x, chest.y + 8 * s, 510, 1.1 * s);
  }

  // Champagne gold chain accessory
  if (!isBack && (char.accessory === 'gold_chain' || char.accessory === 'visor_and_chain')) {
    ctx.strokeStyle = '#f0d77d';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(neck.x, neck.y + 4 * s, 10.5 * s, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  // Angular Egg Head Shape from Unified Silhouette Edition
  const hw = 19 * s;
  const hh = 24 * s;
  const headContour: Vec2[] = [
    { x: head.x - hw, y: head.y - 14 * s },
    { x: head.x, y: head.y - hh - 2 * s },
    { x: head.x + hw, y: head.y - 14 * s },
    { x: head.x + hw * 0.92, y: head.y + 8 * s },
    { x: head.x, y: head.y + hh * 0.92 },
    { x: head.x - hw * 0.92, y: head.y + 8 * s },
  ];
  ctx.save();
  tracePoly(ctx, headContour);
  ctx.fillStyle = char.skinTone;
  ctx.fill();
  ctx.restore();
  doubleInkPoly(ctx, headContour, true, 600, 1.9 * s);

  // Angular ears
  inkCurve(ctx, head.x - hw, head.y - 3 * s, head.x - hw - 4.5 * s, head.y + 2 * s, head.x - hw + 1 * s, head.y + 7 * s, 610, 1.35 * s);
  inkCurve(ctx, head.x + hw, head.y - 3 * s, head.x + hw + 4.5 * s, head.y + 2 * s, head.x + hw - 1 * s, head.y + 7 * s, 615, 1.35 * s);

  drawFaceFeatures(ctx, char, head.x, head.y, s, view, preset === 'wave' ? 'celebrate' : 'focus');
  drawHairFront(ctx, char.hairstyle, char.hairColor, head.x, head.y, s, view, rimColor, sway);

  // Front arms
  if (view === 'left45') {
    drawSeamlessArmUnified(ctx, char, lArm, chest, tw, s, view, 700, hasSleeve, false);
  } else if (view === 'right45') {
    drawSeamlessArmUnified(ctx, char, rArm, chest, tw, s, view, 800, false, false);
  } else {
    drawSeamlessArmUnified(ctx, char, lArm, chest, tw, s, view, 700, hasSleeve, false);
    drawSeamlessArmUnified(ctx, char, rArm, chest, tw, s, view, 800, false, false);
  }

  // Optional Blueprint Skeleton Rig Overlay matching the studio file!
  if (options.showRig) {
    drawSkeletonRigOverlay(ctx, { pelvis, waist, chest, neck, head, lSh, rSh, lArm, rArm, lHip, rHip, lLeg, rLeg }, s);
  }
}

// ---------------------------------------------------------------------------
// Live Combat Fighter Renderer (Uses exact Unified Silhouette Edition rig!)
// ---------------------------------------------------------------------------
export function drawCombatFighter(
  ctx: CanvasRenderingContext2D,
  char: CharacterConfig,
  pose: CombatPoseInput,
  rimColor = '#00E5FF'
): { muzzleX: number; muzzleY: number; ejectionX: number; ejectionY: number } {
  const s = (pose.scale ?? 0.44) * (char.bodyType === 'tailored_tall' ? 1.03 : char.bodyType === 'lean_f' ? 0.96 : 1.0);
  const f = pose.facing;
  const sway = (pose.clothSway || 0) * 1.4;
  const sx = pose.squashX ?? 1;
  const sy = pose.squashY ?? 1;
  const isOneHand = pose.oneHandShotTimer > 0;
  const isCrouch = pose.animState === 'crouch';
  const isSlide = pose.animState === 'slide';
  const isRun = pose.animState === 'run';
  const isJump = pose.animState === 'jump';
  const isKO = pose.animState === 'ko';
  const isCelebrate = pose.animState === 'celebrate';

  // Drive exact Unified Silhouette Studio animation angles for run/idle/celebrate!
  const studioAngles: StudioPoseAngles = isRun
    ? evaluateStudioPose('run', pose.walkPhase * 0.14)
    : isCelebrate
    ? evaluateStudioPose('wave', pose.time)
    : isCrouch
    ? {
        pelvisY: 38,
        waist: 8 * f,
        chest: 5 * f,
        head: -8 * f,
        lShoulder: -22 * f,
        rShoulder: -32 * f,
        lElbow: -36 * f,
        rElbow: -36 * f,
        lHip: -52 * f,
        rHip: 20 * f,
        lKnee: 78 * f,
        rKnee: 35 * f,
        lAnkle: -26 * f,
        rAnkle: -55 * f,
      }
    : isSlide
    ? {
        pelvisY: 112,
        waist: -22 * f,
        chest: -14 * f,
        head: 18 * f,
        lShoulder: 18 * f,
        rShoulder: -18 * f,
        lElbow: -20 * f,
        rElbow: -20 * f,
        lHip: -78 * f,
        rHip: 38 * f,
        lKnee: 10 * f,
        rKnee: 52 * f,
        lAnkle: 0,
        rAnkle: 0,
      }
    : isJump
    ? {
        pelvisY: -8,
        waist: 6 * f,
        chest: 6 * f,
        head: -6 * f,
        lShoulder: -20 * f,
        rShoulder: -20 * f,
        lElbow: -40 * f,
        rElbow: -40 * f,
        lHip: -34 * f,
        rHip: 26 * f,
        lKnee: 58 * f,
        rKnee: 46 * f,
        lAnkle: 10 * f,
        rAnkle: 14 * f,
      }
    : {
        // Athletic ready contrapposto stance adapted from studio reference
        pelvisY: Math.sin(pose.time * 2.5) * 1.5,
        waist: 2 * f,
        chest: 3 * f,
        head: -4 * f,
        lShoulder: 10 * f,
        rShoulder: -10 * f,
        lElbow: -14 * f,
        rElbow: -14 * f,
        lHip: -12 * f,
        rHip: 16 * f,
        lKnee: 14 * f,
        rKnee: 8 * f,
        lAnkle: -2 * f,
        rAnkle: -8 * f,
      };

  const torsoW = 0.54; // Exact studio side-profile torso width factor
  const tw = 38 * s * torsoW;
  const ww = 24 * s * torsoW;
  const pw = 28 * s * torsoW;
  const nw = 10.2 * s;

  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.scale(sx, sy);

  if (isKO) {
    ctx.rotate(-f * 1.42);
    ctx.translate(0, -18 * s);
  }

  // Contact shadow on stage
  if (!isKO) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 34 * s + 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mirror the studio angle convention when facing left!
  const waistDeg = isRun ? studioAngles.waist * f : studioAngles.waist;
  const chestDeg = isRun ? studioAngles.chest * f : studioAngles.chest;
  const headDeg = isRun ? studioAngles.head * f : studioAngles.head;
  const lHipDeg = isRun ? studioAngles.lHip * -f : studioAngles.lHip;
  const rHipDeg = isRun ? studioAngles.rHip * -f : studioAngles.rHip;
  const lKneeDeg = isRun ? studioAngles.lKnee * f : studioAngles.lKnee;
  const rKneeDeg = isRun ? studioAngles.rKnee * f : studioAngles.rKnee;
  const lAnkleDeg = isRun ? studioAngles.lAnkle * f : studioAngles.lAnkle;
  const rAnkleDeg = isRun ? studioAngles.rAnkle * f : studioAngles.rAnkle;

  const basePelvisY = isSlide ? -52 * s : isCrouch ? -120 * s : -168 * s + studioAngles.pelvisY * s;
  const pelvis: Vec2 = { x: 0, y: basePelvisY };
  const waist: Vec2 = vAdd(pelvis, rot(0, -40 * s, waistDeg));
  const chest: Vec2 = vAdd(waist, rot(0, -44 * s, waistDeg + chestDeg));
  const neck: Vec2 = vAdd(chest, rot(0, -24 * s, waistDeg + chestDeg));
  const head: Vec2 = vAdd(neck, rot(0, -26 * s, waistDeg + chestDeg + headDeg));

  const hipSpan = 4 * s;
  const makeLeg = (hp: Vec2, hDeg: number, kDeg: number, aDeg: number) => {
    const kn = vAdd(hp, rot(0, 74 * s, hDeg));
    const an = vAdd(kn, rot(0, 72 * s, hDeg + kDeg));
    const toe = vAdd(an, rot(f * 26 * s, 14 * s, hDeg + kDeg + aDeg));
    const heel = vAdd(an, rot(-f * 9 * s, 14 * s, hDeg + kDeg + aDeg));
    return { hp, kn, an, toe, heel };
  };
  const lLeg = makeLeg({ x: pelvis.x - f * hipSpan, y: pelvis.y + 12 * s }, lHipDeg, lKneeDeg, lAnkleDeg);
  const rLeg = makeLeg({ x: pelvis.x + f * hipSpan, y: pelvis.y + 12 * s }, rHipDeg, rKneeDeg, rAnkleDeg);

  // Back hair layer
  drawHairBack(ctx, char.hairstyle, char.hairColor, head.x, head.y, s, 'side', sway * -f);

  // Back & front legs using exact Unified Silhouette limb builder!
  drawSeamlessLegUnified(ctx, char, rLeg, 1, s, 300, 0.85, true, 0.86);
  drawSeamlessLegUnified(ctx, char, lLeg, -1, s, 200, 1.0, true, 0.86);
  drawPelvisGarmentSaddle(ctx, char, pelvis, lLeg.hp, rLeg.hp, pw, s, 0.86, true);

  // Back arm counterbalance during One-Handed Quick-Shot
  const shoulder: Vec2 = { x: chest.x, y: chest.y + 4 * s };
  if (isOneHand && !isCelebrate) {
    const backElbow = { x: shoulder.x - f * 38 * s, y: shoulder.y - 8 * s };
    const backHand = { x: backElbow.x - f * 34 * s, y: backElbow.y + 18 * s };
    drawSeamlessArmUnified(
      ctx,
      char,
      { sh: shoulder, el: backElbow, wr: backHand, hd: vAdd(backHand, { x: -f * 10 * s, y: 8 * s }), side: (-f) as -1 | 1 },
      chest,
      tw,
      s,
      'side',
      700,
      false
    );
  }

  // Exact Studio Seamless Torso / Waist / Pelvis Silhouette (ends cleanly at waistband top)
  const torsoContour: Vec2[] = [
    { x: neck.x - nw, y: neck.y },
    { x: neck.x + nw, y: neck.y },
    { x: chest.x + tw, y: chest.y + 2 * s },
    { x: waist.x + ww * 1.15, y: waist.y + 4 * s },
    { x: pelvis.x + pw, y: pelvis.y + 1 * s },
    { x: pelvis.x - pw, y: pelvis.y + 1 * s },
    { x: waist.x - ww * 1.15, y: waist.y + 4 * s },
    { x: chest.x - tw, y: chest.y + 2 * s },
  ];
  drawTopGarmentDetails(ctx, char.topStyle, torsoContour, chest, waist, neck, tw, s, 'side');
  doubleInkPoly(ctx, torsoContour, true, 500, 1.9 * s);
  drawBottomGarmentDetails(ctx, char.bottomStyle, pelvis, pw, s, 'side');

  // Cyan arena rim highlight along back silhouette
  ctx.save();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.7 * s;
  ctx.beginPath();
  ctx.moveTo(chest.x - f * tw, chest.y + 2 * s);
  ctx.lineTo(neck.x - f * nw, neck.y);
  ctx.stroke();
  ctx.restore();

  // Angular Egg Side-Profile Head & Ears from Unified Silhouette Edition
  ctx.save();
  if (f === -1) {
    ctx.translate(head.x * 2, 0);
    ctx.scale(-1, 1);
  }
  const headContour: Vec2[] = [
    { x: head.x - 16 * s, y: head.y - 12 * s },
    { x: head.x + 1 * s, y: head.y - 24 * s },
    { x: head.x + 15 * s, y: head.y - 11 * s },
    { x: head.x + 16 * s, y: head.y + 4 * s },
    { x: head.x + 11 * s, y: head.y + 20 * s },
    { x: head.x - 4 * s, y: head.y + 21 * s },
    { x: head.x - 14 * s, y: head.y + 8 * s },
  ];
  ctx.save();
  tracePoly(ctx, headContour);
  ctx.fillStyle = char.skinTone;
  ctx.fill();
  ctx.restore();
  doubleInkPoly(ctx, headContour, true, 600, 1.85 * s);
  inkCurve(ctx, head.x - 4 * s, head.y - 2 * s, head.x - 10 * s, head.y + 3 * s, head.x - 4 * s, head.y + 8 * s, 618, 1.4 * s);

  drawFaceFeatures(ctx, char, head.x, head.y, s, 'side', pose.expression || (isCelebrate ? 'celebrate' : 'focus'));
  drawHairFront(ctx, char.hairstyle, char.hairColor, head.x, head.y, s, 'side', rimColor, sway * -1);
  ctx.restore();

  let recoilInfo = { muzzleX: pose.x + f * 40, muzzleY: pose.y - 100 * s, ejectionX: pose.x, ejectionY: pose.y - 100 * s };
  const hasSleeve = char.accessory === 'tactical_sleeve' || char.accessory === 'sleeve_and_glasses';

  if (isCelebrate) {
    // Exact studio Wave / Victory Raise arms!
    const raiseL = { sh: shoulder, el: vAdd(shoulder, rot(-28 * s, -36 * s, -10)), wr: vAdd(shoulder, rot(-40 * s, -72 * s, -12)), hd: vAdd(shoulder, rot(-42 * s, -88 * s, -12)), side: -1 as const };
    const waveDeg = Math.sin(pose.time * 5.2) * 18;
    const raiseR = { sh: shoulder, el: vAdd(shoulder, rot(28 * s, -36 * s, waveDeg * 0.4)), wr: vAdd(shoulder, rot(42 * s, -72 * s, waveDeg)), hd: vAdd(shoulder, rot(44 * s, -88 * s, waveDeg)), side: 1 as const };
    drawSeamlessArmUnified(ctx, char, raiseL, chest, tw, s, 'side', 700, hasSleeve);
    drawSeamlessArmUnified(ctx, char, raiseR, chest, tw, s, 'side', 800, false);
  } else {
    const localAngle = pose.aimAngle - (isOneHand ? f * pose.recoilKick * 0.42 : f * pose.recoilKick * 0.12);
    const gripOffset = isOneHand
      ? { x: Math.cos(localAngle) * 32 * s, y: Math.sin(localAngle) * 32 * s }
      : { x: Math.cos(localAngle) * 20 * s, y: Math.sin(localAngle) * 20 * s - 4 * s };
    const gripPos = { x: shoulder.x + gripOffset.x, y: shoulder.y + gripOffset.y };
    const rElbow = isOneHand
      ? { x: (shoulder.x + gripPos.x) * 0.5, y: (shoulder.y + gripPos.y) * 0.5 + 8 * s }
      : isCrouch
      ? { x: shoulder.x + f * 16 * s, y: shoulder.y + 20 * s }
      : { x: (shoulder.x + gripPos.x) * 0.5 - f * 2 * s, y: (shoulder.y + gripPos.y) * 0.5 + 14 * s };

    drawSeamlessArmUnified(
      ctx,
      char,
      { sh: shoulder, el: rElbow, wr: gripPos, hd: vAdd(gripPos, { x: Math.cos(localAngle) * 9 * s, y: Math.sin(localAngle) * 9 * s }), side: f },
      chest,
      tw,
      s,
      'side',
      800,
      hasSleeve
    );

    const rifleLocal = drawSniperRifle(ctx, char, gripPos.x, gripPos.y, localAngle, f, s, {
      recoilBack: pose.recoilKick,
      boltCycle: pose.boltProgress,
      showScopeGlint: Boolean(pose.showScopeGlint),
      glintIntensity: pose.isEnemy ? 1.15 : 0.78,
      time: pose.time,
    });
    recoilInfo = {
      muzzleX: pose.x + rifleLocal.muzzleX * sx,
      muzzleY: pose.y + rifleLocal.muzzleY * sy,
      ejectionX: pose.x + rifleLocal.ejectionX * sx,
      ejectionY: pose.y + rifleLocal.ejectionY * sy,
    };

    if (!isOneHand) {
      const handguardPos = {
        x: gripPos.x + Math.cos(localAngle) * 28 * s,
        y: gripPos.y + Math.sin(localAngle) * 28 * s,
      };
      ctx.save();
      ctx.fillStyle = char.skinTone;
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.arc(handguardPos.x, handguardPos.y, 4.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  if (pose.hitFlash > 0.05) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, pose.hitFlash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, basePelvisY * 0.52, 28, Math.abs(basePelvisY) * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  return recoilInfo;
}

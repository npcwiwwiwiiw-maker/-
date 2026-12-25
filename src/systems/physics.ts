import type { ArenaCover, HitZoneName, HitboxZones, Rect, WeaponSpec } from '../data/types';

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Collision Matrix Separation Rule:
 * Actor-vs-Actor physical collision is strictly DISABLED.
 * Both fighters can walk, sprint, jump, and dash right through one another.
 */
export const COLLISION_MATRIX = {
  actorVsActor: false,
  bulletVsActor: true,
  bulletVsCover: true,
  bulletVsOwner: false,
} as const;

export function segmentIntersectsAABB(
  p0: Vec2,
  p1: Vec2,
  rect: Rect
): { hit: boolean; t: number; point: Vec2; normal: Vec2 } {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  let tMin = 0;
  let tMax = 1;
  let nx = 0;
  let ny = 0;

  // X slab
  if (Math.abs(dx) < 1e-8) {
    if (p0.x < rect.x || p0.x > rect.x + rect.w) {
      return { hit: false, t: 1, point: p1, normal: { x: 0, y: 0 } };
    }
  } else {
    const invD = 1 / dx;
    let t1 = (rect.x - p0.x) * invD;
    let t2 = (rect.x + rect.w - p0.x) * invD;
    let s = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      s = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      nx = s;
      ny = 0;
    }
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) {
      return { hit: false, t: 1, point: p1, normal: { x: 0, y: 0 } };
    }
  }

  // Y slab
  if (Math.abs(dy) < 1e-8) {
    if (p0.y < rect.y || p0.y > rect.y + rect.h) {
      return { hit: false, t: 1, point: p1, normal: { x: 0, y: 0 } };
    }
  } else {
    const invD = 1 / dy;
    let t1 = (rect.y - p0.y) * invD;
    let t2 = (rect.y + rect.h - p0.y) * invD;
    let s = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      s = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      nx = 0;
      ny = s;
    }
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) {
      return { hit: false, t: 1, point: p1, normal: { x: 0, y: 0 } };
    }
  }

  if (tMin < 0 || tMin > 1) {
    return { hit: false, t: 1, point: p1, normal: { x: 0, y: 0 } };
  }

  return {
    hit: true,
    t: tMin,
    point: { x: p0.x + dx * tMin, y: p0.y + dy * tMin },
    normal: { x: nx, y: ny },
  };
}

export function segmentIntersectsCircle(
  p0: Vec2,
  p1: Vec2,
  cx: number,
  cy: number,
  r: number
): { hit: boolean; t: number; point: Vec2; normal: Vec2 } {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const fx = p0.x - cx;
  const fy = p0.y - cy;

  const a = dx * dx + dy * dy;
  if (a < 1e-8) {
    const inside = fx * fx + fy * fy <= r * r;
    return {
      hit: inside,
      t: 0,
      point: p0,
      normal: { x: 0, y: -1 },
    };
  }

  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  let disc = b * b - 4 * a * c;
  if (disc < 0) {
    return { hit: false, t: 1, point: p1, normal: { x: 0, y: 0 } };
  }

  disc = Math.sqrt(disc);
  const t1 = (-b - disc) / (2 * a);
  const t2 = (-b + disc) / (2 * a);
  const t = t1 >= 0 && t1 <= 1 ? t1 : t2 >= 0 && t2 <= 1 ? t2 : -1;

  if (t < 0) {
    return { hit: false, t: 1, point: p1, normal: { x: 0, y: 0 } };
  }

  const point = { x: p0.x + dx * t, y: p0.y + dy * t };
  const len = Math.hypot(point.x - cx, point.y - cy) || 1;
  return {
    hit: true,
    t,
    point,
    normal: { x: (point.x - cx) / len, y: (point.y - cy) / len },
  };
}

/**
 * Computes anatomical hitboxes (Head, Body, Limbs) for a 7.5-head fashion-model character.
 * Feet rest at (x, y). Height stands ~142px (standing) or ~92px (crouching behind low cover).
 */
export function getActorHitboxes(
  x: number,
  y: number,
  crouching: boolean,
  sliding: boolean,
  facing: 1 | -1
): HitboxZones {
  if (sliding) {
    return {
      head: { cx: x - facing * 18, cy: y - 56, r: 15 },
      body: { x: x - 28, y: y - 48, w: 52, h: 28 },
      limbs: [{ x: x - 16 + facing * 24, y: y - 28, w: 46, h: 24 }],
    };
  }
  if (crouching) {
    return {
      head: { cx: x + facing * 6, cy: y - 80, r: 15.5 },
      body: { x: x - 17, y: y - 66, w: 34, h: 38 },
      limbs: [
        { x: x - 22, y: y - 32, w: 44, h: 32 },
        { x: x + facing * 8 - 10, y: y - 64, w: 22, h: 16 },
      ],
    };
  }
  // Standing 7.5-head proportions (~142px tall)
  return {
    head: { cx: x + facing * 2, cy: y - 128, r: 16 },
    body: { x: x - 17, y: y - 112, w: 34, h: 56 },
    limbs: [
      { x: x - 18, y: y - 58, w: 36, h: 58 }, // legs
      { x: x - 24, y: y - 108, w: 48, h: 22 }, // arms envelope
    ],
  };
}

/**
 * Swept CCD raycast against an actor's anatomical hitboxes.
 * Priority: Head (smallest t, or tie-break in favor of head) -> Body -> Limbs.
 */
export function sweptRayHitActor(
  p0: Vec2,
  p1: Vec2,
  hitboxes: HitboxZones
): { hit: boolean; t: number; zone: HitZoneName; point: Vec2; normal: Vec2 } {
  let bestT = Infinity;
  let bestZone: HitZoneName = 'body';
  let bestPt = p1;
  let bestN = { x: 0, y: -1 };

  const headRes = segmentIntersectsCircle(
    p0,
    p1,
    hitboxes.head.cx,
    hitboxes.head.cy,
    hitboxes.head.r
  );
  if (headRes.hit && headRes.t < bestT) {
    bestT = headRes.t;
    bestZone = 'head';
    bestPt = headRes.point;
    bestN = headRes.normal;
  }

  const bodyRes = segmentIntersectsAABB(p0, p1, hitboxes.body);
  if (bodyRes.hit && bodyRes.t < bestT - 0.015) {
    bestT = bodyRes.t;
    bestZone = 'body';
    bestPt = bodyRes.point;
    bestN = bodyRes.normal;
  }

  for (const limb of hitboxes.limbs) {
    const lRes = segmentIntersectsAABB(p0, p1, limb);
    if (lRes.hit && lRes.t < bestT - 0.02) {
      bestT = lRes.t;
      bestZone = 'limb';
      bestPt = lRes.point;
      bestN = lRes.normal;
    }
  }

  if (bestT <= 1) {
    return { hit: true, t: bestT, zone: bestZone, point: bestPt, normal: bestN };
  }
  return { hit: false, t: 1, zone: 'body', point: p1, normal: { x: 0, y: 0 } };
}

export function calculateDamage(
  weapon: WeaponSpec,
  zone: HitZoneName,
  penetratedFactor: number,
  suddenDeath: boolean
): number {
  const mult =
    zone === 'head'
      ? weapon.headshotMult
      : zone === 'limb'
      ? weapon.limbMult
      : 1.0;
  const sdMult = suddenDeath ? 1.45 : 1.0;
  return Math.max(1, Math.round(weapon.damage * mult * penetratedFactor * sdMult));
}

export function applyDamageToTarget(
  hp: number,
  armor: number,
  incomingDamage: number
): { hp: number; armor: number; absorbed: number; hpLost: number } {
  let remaining = Math.max(0, Math.round(incomingDamage));
  let absorbed = 0;
  if (armor > 0) {
    absorbed = Math.min(armor, remaining);
    armor -= absorbed;
    remaining -= absorbed;
  }
  const hpLost = Math.min(hp, remaining);
  hp = Math.max(0, hp - hpLost);
  return { hp, armor, absorbed, hpLost };
}

export function resolveCoverHit(
  cover: ArenaCover,
  weapon: WeaponSpec,
  currentDamageFactor: number
): { stopBullet: boolean; newDamageFactor: number; coverDestroyed: boolean } {
  if (!cover.destructible) {
    return { stopBullet: true, newDamageFactor: 0, coverDestroyed: false };
  }
  const coverDamage = Math.round(weapon.damage * (weapon.heavyPenetration ? 0.95 : 0.72));
  cover.hp = Math.max(0, cover.hp - coverDamage);
  const coverDestroyed = cover.hp <= 0;

  if (weapon.coverPenetration > 0 && currentDamageFactor > 0.45) {
    return {
      stopBullet: false,
      newDamageFactor: currentDamageFactor * weapon.coverPenetration,
      coverDestroyed,
    };
  }
  return { stopBullet: true, newDamageFactor: 0, coverDestroyed };
}

export function advanceBulletStep(
  pos: Vec2,
  vel: Vec2,
  dt: number,
  gravityPxPerSec2: number,
  gravityScale: number
): { nextPos: Vec2; nextVel: Vec2 } {
  const nextVy = vel.y + gravityPxPerSec2 * gravityScale * dt;
  const nextPos = {
    x: pos.x + vel.x * dt,
    y: pos.y + (vel.y + nextVy) * 0.5 * dt,
  };
  return { nextPos, nextVel: { x: vel.x, y: nextVy } };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPON_BY_ID } from '../data/catalog';
import type { ArenaCover } from '../data/types';
import {
  COLLISION_MATRIX,
  advanceBulletStep,
  applyDamageToTarget,
  calculateDamage,
  getActorHitboxes,
  resolveCoverHit,
  segmentIntersectsAABB,
  sweptRayHitActor,
} from './physics';

test('Collision matrix disables actor-vs-actor collision while keeping bullets lethal', () => {
  assert.equal(COLLISION_MATRIX.actorVsActor, false);
  assert.equal(COLLISION_MATRIX.bulletVsActor, true);
  assert.equal(COLLISION_MATRIX.bulletVsCover, true);
  assert.equal(COLLISION_MATRIX.bulletVsOwner, false);
});

test('Swept CCD catches ultra-fast bullets crossing thin cover without tunneling', () => {
  const thinCover = { x: 500, y: 100, w: 6, h: 120 };
  const res = segmentIntersectsAABB({ x: 100, y: 150 }, { x: 950, y: 150 }, thinCover);
  assert.equal(res.hit, true);
  assert.ok(res.point.x >= 499 && res.point.x <= 501);
  assert.equal(res.normal.x, -1);
});

test('Organ hitboxes return correct multipliers for Head (x2.5), Body (x1.0), and Limb (x0.75)', () => {
  const standBoxes = getActorHitboxes(400, 600, false, false, 1);

  const headHit = sweptRayHitActor(
    { x: 200, y: standBoxes.head.cy },
    { x: 600, y: standBoxes.head.cy },
    standBoxes
  );
  assert.equal(headHit.hit, true);
  assert.equal(headHit.zone, 'head');

  const bodyHit = sweptRayHitActor(
    { x: 200, y: standBoxes.body.y + 20 },
    { x: 600, y: standBoxes.body.y + 20 },
    standBoxes
  );
  assert.equal(bodyHit.hit, true);
  assert.equal(bodyHit.zone, 'body');

  const legHit = sweptRayHitActor(
    { x: 200, y: 585 },
    { x: 600, y: 585 },
    standBoxes
  );
  assert.equal(legHit.hit, true);
  assert.equal(legHit.zone, 'limb');

  const bolt = WEAPON_BY_ID.bolt_heavy;
  assert.equal(calculateDamage(bolt, 'head', 1, false), Math.round(72 * 2.5));
  assert.equal(calculateDamage(bolt, 'body', 1, false), 72);
  assert.equal(calculateDamage(bolt, 'limb', 1, false), Math.round(72 * 0.75));
});

test('Crouching protects actor head beneath a low cover height', () => {
  const stand = getActorHitboxes(400, 600, false, false, 1);
  const crouch = getActorHitboxes(400, 600, true, false, 1);
  // Low cover ~72px tall spans y=528..600 -> crouching head sits lower than standing
  assert.ok(crouch.head.cy > stand.head.cy + 35);
});

test('Destructible cover reduces damage on penetration while permanent cover stops bullets', () => {
  const bolt = WEAPON_BY_ID.bolt_heavy;
  const solid: ArenaCover = {
    id: 'c1',
    x: 0,
    y: 0,
    w: 40,
    h: 100,
    kind: 'full',
    destructible: false,
    maxHp: 9999,
    hp: 9999,
    style: 'concrete',
  };
  const rSolid = resolveCoverHit(solid, bolt, 1.0);
  assert.equal(rSolid.stopBullet, true);
  assert.equal(rSolid.coverDestroyed, false);

  const shield: ArenaCover = {
    id: 's1',
    x: 0,
    y: 0,
    w: 18,
    h: 100,
    kind: 'full',
    destructible: true,
    maxHp: 120,
    hp: 120,
    style: 'crystal_shield',
  };
  const rPen = resolveCoverHit(shield, bolt, 1.0);
  assert.equal(rPen.stopBullet, false);
  assert.ok(rPen.newDamageFactor > 0.45 && rPen.newDamageFactor < 0.65);
  assert.ok(shield.hp < 120);
});

test('Bullet drop applies downward acceleration over long distance and armor absorbs first', () => {
  const step = advanceBulletStep({ x: 0, y: 0 }, { x: 2000, y: 0 }, 0.1, 900, 0.25);
  assert.ok(step.nextPos.x > 190);
  assert.ok(step.nextPos.y > 0);
  assert.ok(step.nextVel.y > 0);

  const dmg = applyDamageToTarget(100, 30, 72);
  assert.equal(dmg.armor, 0);
  assert.equal(dmg.absorbed, 30);
  assert.equal(dmg.hp, 58);
});

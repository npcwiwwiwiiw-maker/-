import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GUN_SKIN_ID,
  GUN_SKIN_ORDER,
  SKIN_CONFIG,
  addShots,
  equipSkin,
  getEconomyState,
  migrateGunSkinId,
  onHeadshot,
  resetEconomyForTest,
  unlockSkin,
} from './index';
import { createDefaultSaveData, loadSaveData, persistSaveData } from '../data/storage';
import { WEAPON_BY_ID } from '../data/catalog';
import { calculateDamage, getActorHitboxes, sweptRayHitActor } from '../systems/physics';
import { InputManager, computeChargeRatio } from '../engine/input';

test('SKIN_CONFIG defines 5 AETHER-X9 skins with 0/4/6/8/10 SHOTS pricing', () => {
  assert.equal(DEFAULT_GUN_SKIN_ID, 'plasma');
  assert.deepEqual(GUN_SKIN_ORDER, ['plasma', 'lava', 'sakura', 'void', 'cryo']);
  assert.equal(SKIN_CONFIG.plasma.price, 0);
  assert.equal(SKIN_CONFIG.lava.price, 4);
  assert.equal(SKIN_CONFIG.sakura.price, 6);
  assert.equal(SKIN_CONFIG.void.price, 8);
  assert.equal(SKIN_CONFIG.cryo.price, 10);
});

test('migrateGunSkinId maps legacy skin IDs cleanly to AETHER-X9 skins', () => {
  assert.equal(migrateGunSkinId('default'), 'plasma');
  assert.equal(migrateGunSkinId('frostwave_vanguard'), 'cryo');
  assert.equal(migrateGunSkinId('crimson_arcana'), 'lava');
  assert.equal(migrateGunSkinId('sakura'), 'sakura');
  assert.equal(migrateGunSkinId('void'), 'void');
  assert.equal(migrateGunSkinId('unknown_skin'), 'plasma');
});

test('onHeadshot grants strictly +1 SHOTS per unique shot and blocks duplicate calls', () => {
  resetEconomyForTest({ shots: 0, unlockedSkins: ['plasma'], equippedSkinId: 'plasma' });

  const first = onHeadshot('bullet-101');
  assert.equal(first.awarded, true);
  assert.equal(first.state.shots, 1);
  assert.equal(first.state.lastShotGain?.amount, 1);

  // Duplicate callback for the exact same bullet must NOT award another SHOTS
  const dup = onHeadshot('bullet-101');
  assert.equal(dup.awarded, false);
  assert.equal(dup.state.shots, 1);

  // Second distinct headshot awards +1 SHOTS -> total 2
  const second = onHeadshot('bullet-102');
  assert.equal(second.awarded, true);
  assert.equal(second.state.shots, 2);
});

test('unlockSkin enforces SHOTS cost and equipSkin enforces unlocked ownership', () => {
  resetEconomyForTest({ shots: 3, unlockedSkins: ['plasma'], equippedSkinId: 'plasma' });

  const failEquipLocked = equipSkin('lava');
  assert.equal(failEquipLocked.ok, false);
  assert.equal(failEquipLocked.reason, 'not_unlocked');
  assert.equal(getEconomyState().equippedSkinId, 'plasma');

  const failUnlockPoor = unlockSkin('lava');
  assert.equal(failUnlockPoor.ok, false);
  assert.equal(failUnlockPoor.reason, 'insufficient_shots');
  assert.equal(getEconomyState().shots, 3);

  // Gain 1 more SHOTS -> 4 -> unlocks lava (4 SHOTS)
  addShots(1);
  const okUnlock = unlockSkin('lava');
  assert.equal(okUnlock.ok, true);
  assert.equal(okUnlock.state.shots, 0);
  assert.ok(okUnlock.state.unlockedSkins.includes('lava'));

  const okEquip = equipSkin('lava');
  assert.equal(okEquip.ok, true);
  assert.equal(okEquip.state.equippedSkinId, 'lava');

  // Cannot double-buy an already unlocked skin; 10 SHOTS unlocks cryo (10 SHOTS)
  addShots(10);
  const dupUnlock = unlockSkin('lava');
  assert.equal(dupUnlock.ok, false);
  assert.equal(dupUnlock.reason, 'already_unlocked');
  assert.equal(getEconomyState().shots, 10);

  const unlockCryo = unlockSkin('cryo');
  assert.equal(unlockCryo.ok, true);
  assert.equal(unlockCryo.state.shots, 0);
  assert.ok(unlockCryo.state.unlockedSkins.includes('cryo'));
});

test('storage roundtrip persists AETHER-X9 skins and migrates legacy save files', () => {
  const mem = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    key(idx: number) {
      return Array.from(mem.keys())[idx] ?? null;
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    setItem(k: string, v: string) {
      mem.set(k, v);
    },
  };

  try {
    const def = createDefaultSaveData();
    assert.equal(def.shots, 0);
    assert.deepEqual(def.unlockedSkins, ['plasma']);
    assert.equal(def.equippedSkinId, 'plasma');

    persistSaveData({
      ...def,
      shots: 28,
      unlockedSkins: ['plasma', 'sakura', 'void'],
      equippedSkinId: 'void',
    });

    const loaded = loadSaveData();
    assert.equal(loaded.shots, 28);
    assert.deepEqual(loaded.unlockedSkins, ['plasma', 'sakura', 'void']);
    assert.equal(loaded.equippedSkinId, 'void');
    assert.equal(loaded.playerCharacter.gunSkinId, 'void');

    // Legacy save JSON migration check
    mem.set(
      'one_shot_one_crown_save_v1',
      JSON.stringify({
        ...def,
        shots: 12,
        unlockedSkins: ['default', 'frostwave_vanguard'],
        equippedSkinId: 'frostwave_vanguard',
        playerCharacter: { ...def.playerCharacter, gunSkinId: 'crimson_arcana' },
      })
    );
    const migrated = loadSaveData();
    assert.equal(migrated.shots, 12);
    assert.deepEqual(migrated.unlockedSkins, ['plasma', 'cryo']);
    assert.equal(migrated.equippedSkinId, 'cryo');
    assert.equal(migrated.playerCharacter.gunSkinId, 'cryo');
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage: Storage }).localStorage = prevStorage;
    }
  }
});

test('sweptRayHitActor sets isHeadshot true on head hit and false on torso hit', () => {
  const boxes = getActorHitboxes(500, 600, false, false, 1);

  const headHit = sweptRayHitActor(
    { x: 350, y: boxes.head.cy },
    { x: 650, y: boxes.head.cy },
    boxes
  );
  assert.equal(headHit.hit, true);
  assert.equal(headHit.zone, 'head');
  assert.equal(headHit.isHeadshot, true);

  const bodyHit = sweptRayHitActor(
    { x: 350, y: boxes.body.y + 38 },
    { x: 650, y: boxes.body.y + 38 },
    boxes
  );
  assert.equal(bodyHit.hit, true);
  assert.equal(bodyHit.zone, 'body');
  assert.equal(bodyHit.isHeadshot, false);
});

test('sweptRayHitActor aligns crouching & standing headshots cleanly without body steals', () => {
  const standBoxes = getActorHitboxes(1200, 620, false, false, 1);
  assert.equal(standBoxes.head.cy, 620 - 132);

  // Standing chin/lower-rim shot (y - 117) must register as head rather than body/arms
  const chinHit = sweptRayHitActor(
    { x: 900, y: 620 - 117 },
    { x: 1250, y: 620 - 117 },
    standBoxes
  );
  assert.equal(chinHit.hit, true);
  assert.equal(chinHit.zone, 'head');
  assert.equal(chinHit.isHeadshot, true);

  // Crouching head center sits at y - 110 (matching rendered s=0.44 rig)
  const crouchBoxes = getActorHitboxes(1200, 620, true, false, -1);
  const crouchHeadHit = sweptRayHitActor(
    { x: 950, y: 620 - 110 },
    { x: 1240, y: 620 - 110 },
    crouchBoxes
  );
  assert.equal(crouchHeadHit.hit, true);
  assert.equal(crouchHeadHit.zone, 'head');
  assert.equal(crouchHeadHit.isHeadshot, true);
});

test('cross-match prefixed shotIds never collide across separate matches', () => {
  resetEconomyForTest({ shots: 0, unlockedSkins: ['plasma'], equippedSkinId: 'plasma' });

  const match1First = onHeadshot('m1-1');
  const match2First = onHeadshot('m2-1');
  assert.equal(match1First.awarded, true);
  assert.equal(match2First.awarded, true);
  assert.equal(match2First.state.shots, 2);
});

test('computeChargeRatio & calculateDamage implement Tap-or-Charge 0..100% power curve', () => {
  assert.equal(computeChargeRatio(0.05), 0);
  assert.equal(computeChargeRatio(0.139), 0);
  assert.ok(computeChargeRatio(0.64) > 0.45 && computeChargeRatio(0.64) < 0.55);
  assert.ok(Math.abs(computeChargeRatio(1.14) - 1) < 1e-9);
  assert.equal(computeChargeRatio(2.0), 1);

  const wep = WEAPON_BY_ID.bolt_heavy;
  const normalDmg = calculateDamage(wep, 'body', 1, false, 0);
  const fullChargeDmg = calculateDamage(wep, 'body', 1, false, 1);
  assert.equal(fullChargeDmg, Math.round(wep.damage * 1.55));
  assert.ok(fullChargeDmg > normalDmg);
});

test('InputManager isolates concurrent multi-touch pointerIds & fires charged touch_fire shots', () => {
  const input = new InputManager(null);

  // Finger 1 holds crouch, Finger 2 holds dash, Finger 3 holds jump, Finger 4 holds fire
  input.setTouchButton('crouch', 101, true);
  input.setTouchButton('dash', 102, true);
  input.setTouchButton('jump', 103, true);
  input.setTouchButton('fire', 104, true);
  input.tickBuffers(0.05);

  assert.equal(input.isCrouchHeld(), true);
  assert.equal(input.isJumpHeld(), true);
  assert.equal(input.consumeBuffer('dash'), true);
  assert.equal(input.getChargeState().holding, true);
  assert.equal(input.getChargeState().charging, false);

  // Release crouch while fire continues charging for 0.65s total
  input.setTouchButton('crouch', 101, false);
  input.tickBuffers(0.6);
  assert.equal(input.isCrouchHeld(), false);
  assert.equal(input.isJumpHeld(), true);
  assert.equal(input.getChargeState().charging, true);
  assert.ok(input.getChargeState().chargeRatio > 0.45);

  // Release fire -> queues a single charged shot event
  input.setTouchButton('fire', 104, false);
  input.tickBuffers(0.016);
  const shots = input.consumeReleasedShots();
  assert.equal(shots.length, 1);
  assert.equal(shots[0].source, 'touch_fire');
  assert.equal(shots[0].charged, true);
  assert.ok(shots[0].chargeRatio > 0.45);
});

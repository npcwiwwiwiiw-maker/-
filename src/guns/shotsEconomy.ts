import {
  DEFAULT_GUN_SKIN_ID,
  GUN_SKIN_ORDER,
  SKIN_CONFIG,
  isGunSkinId,
  migrateGunSkinId,
  type GunSkinId,
} from './gunSkins';

export interface GunEconomyState {
  shots: number;
  unlockedSkins: GunSkinId[];
  equippedSkinId: GunSkinId;
  lastShotGain: { id: number; amount: number } | null;
}

export interface UnlockSkinResult {
  ok: boolean;
  reason?: 'already_unlocked' | 'insufficient_shots' | 'invalid_skin';
  state: GunEconomyState;
}

export interface EquipSkinResult {
  ok: boolean;
  reason?: 'not_unlocked' | 'invalid_skin';
  state: GunEconomyState;
}

const SAVE_STORAGE_KEY = 'one_shot_one_crown_save_v1';
const MAX_TRACKED_SHOT_IDS = 256;

let gainCounter = 1;
const rewardedShotIds = new Set<string>();
const listeners = new Set<(state: GunEconomyState) => void>();

function sanitizeUnlocked(list: unknown): GunSkinId[] {
  const out = new Set<GunSkinId>([DEFAULT_GUN_SKIN_ID]);
  if (Array.isArray(list)) {
    for (const item of list) {
      out.add(migrateGunSkinId(item));
    }
  }
  return GUN_SKIN_ORDER.filter((id) => out.has(id));
}

function readPersistedGunFields(): Partial<GunEconomyState> | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const shots =
      typeof parsed.shots === 'number' && Number.isFinite(parsed.shots)
        ? Math.max(0, Math.floor(parsed.shots))
        : 0;
    const unlockedSkins = sanitizeUnlocked(parsed.unlockedSkins);
    const migratedEquipped = migrateGunSkinId(parsed.equippedSkinId);
    const equippedSkinId = unlockedSkins.includes(migratedEquipped)
      ? migratedEquipped
      : DEFAULT_GUN_SKIN_ID;
    return { shots, unlockedSkins, equippedSkinId };
  } catch {
    return null;
  }
}

function writePersistedGunFields(next: GunEconomyState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return;
    parsed.shots = next.shots;
    parsed.unlockedSkins = [...next.unlockedSkins];
    parsed.equippedSkinId = next.equippedSkinId;
    if (
      parsed.playerCharacter &&
      typeof parsed.playerCharacter === 'object'
    ) {
      (parsed.playerCharacter as Record<string, unknown>).gunSkinId =
        next.equippedSkinId;
    }
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage access errors
  }
}

function createInitialState(): GunEconomyState {
  const persisted = readPersistedGunFields();
  return {
    shots: persisted?.shots ?? 0,
    unlockedSkins: persisted?.unlockedSkins ?? [DEFAULT_GUN_SKIN_ID],
    equippedSkinId: persisted?.equippedSkinId ?? DEFAULT_GUN_SKIN_ID,
    lastShotGain: null,
  };
}

let state: GunEconomyState = createInitialState();

function cloneState(): GunEconomyState {
  return {
    shots: state.shots,
    unlockedSkins: [...state.unlockedSkins],
    equippedSkinId: state.equippedSkinId,
    lastShotGain: state.lastShotGain ? { ...state.lastShotGain } : null,
  };
}

function notify(persist = true): GunEconomyState {
  if (persist) {
    writePersistedGunFields(state);
  }
  const snap = cloneState();
  listeners.forEach((cb) => cb(snap));
  return snap;
}

export function getEconomyState(): GunEconomyState {
  return cloneState();
}

export function subscribeEconomy(
  listener: (state: GunEconomyState) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function hydrateEconomyState(partial: {
  shots?: number;
  unlockedSkins?: Array<GunSkinId | string>;
  equippedSkinId?: GunSkinId | string;
}): GunEconomyState {
  const unlocked = sanitizeUnlocked(partial.unlockedSkins);
  const migratedEquipped = partial.equippedSkinId
    ? migrateGunSkinId(partial.equippedSkinId)
    : DEFAULT_GUN_SKIN_ID;
  const equipped = unlocked.includes(migratedEquipped)
    ? migratedEquipped
    : DEFAULT_GUN_SKIN_ID;
  state = {
    shots:
      typeof partial.shots === 'number' && Number.isFinite(partial.shots)
        ? Math.max(0, Math.floor(partial.shots))
        : state.shots,
    unlockedSkins: unlocked,
    equippedSkinId: equipped,
    lastShotGain: state.lastShotGain,
  };
  return notify(false);
}

export function addShots(amount: number): GunEconomyState {
  const delta = Number.isFinite(amount) ? Math.floor(amount) : 0;
  if (delta <= 0) return cloneState();
  state = {
    ...state,
    shots: state.shots + delta,
    lastShotGain: { id: gainCounter++, amount: delta },
  };
  return notify(true);
}

/**
 * Awards strictly +1 SHOTS per valid headshot.
 * Passing a unique `shotId` prevents duplicate grants for the same fired projectile.
 */
export function onHeadshot(shotId?: string | number): {
  awarded: boolean;
  state: GunEconomyState;
} {
  if (shotId !== undefined && shotId !== null) {
    const key = String(shotId);
    if (rewardedShotIds.has(key)) {
      return { awarded: false, state: cloneState() };
    }
    rewardedShotIds.add(key);
    if (rewardedShotIds.size > MAX_TRACKED_SHOT_IDS) {
      const oldest = rewardedShotIds.values().next().value;
      if (oldest !== undefined) rewardedShotIds.delete(oldest);
    }
  }
  const next = addShots(1);
  return { awarded: true, state: next };
}

export function canUnlockSkin(skinId: GunSkinId): boolean {
  if (!isGunSkinId(skinId)) return false;
  if (state.unlockedSkins.includes(skinId)) return false;
  return state.shots >= SKIN_CONFIG[skinId].price;
}

export function unlockSkin(skinId: GunSkinId): UnlockSkinResult {
  if (!isGunSkinId(skinId)) {
    return { ok: false, reason: 'invalid_skin', state: cloneState() };
  }
  if (state.unlockedSkins.includes(skinId)) {
    return { ok: false, reason: 'already_unlocked', state: cloneState() };
  }
  const cost = SKIN_CONFIG[skinId].price;
  if (state.shots < cost) {
    return { ok: false, reason: 'insufficient_shots', state: cloneState() };
  }
  state = {
    ...state,
    shots: state.shots - cost,
    unlockedSkins: sanitizeUnlocked([...state.unlockedSkins, skinId]),
  };
  return { ok: true, state: notify(true) };
}

export function equipSkin(skinId: GunSkinId): EquipSkinResult {
  if (!isGunSkinId(skinId)) {
    return { ok: false, reason: 'invalid_skin', state: cloneState() };
  }
  if (!state.unlockedSkins.includes(skinId)) {
    return { ok: false, reason: 'not_unlocked', state: cloneState() };
  }
  if (state.equippedSkinId === skinId) {
    return { ok: true, state: cloneState() };
  }
  state = {
    ...state,
    equippedSkinId: skinId,
  };
  return { ok: true, state: notify(true) };
}

export function resetEconomyForTest(
  initial: Partial<{
    shots: number;
    unlockedSkins: Array<GunSkinId | string>;
    equippedSkinId: GunSkinId | string;
  }> = {}
): GunEconomyState {
  rewardedShotIds.clear();
  gainCounter = 1;
  const unlocked = sanitizeUnlocked(initial.unlockedSkins);
  const migratedEquipped = initial.equippedSkinId
    ? migrateGunSkinId(initial.equippedSkinId)
    : DEFAULT_GUN_SKIN_ID;
  const equipped = unlocked.includes(migratedEquipped)
    ? migratedEquipped
    : DEFAULT_GUN_SKIN_ID;
  state = {
    shots:
      typeof initial.shots === 'number' && Number.isFinite(initial.shots)
        ? Math.max(0, Math.floor(initial.shots))
        : 0,
    unlockedSkins: unlocked,
    equippedSkinId: equipped,
    lastShotGain: null,
  };
  return cloneState();
}

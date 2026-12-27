import type { SaveData, CharacterConfig, LeagueState } from './types';
import { DEFAULT_PLAYER_CHARACTER, createDefaultTeams } from './catalog';
import {
  DEFAULT_GUN_SKIN_ID,
  GUN_SKIN_ORDER,
  migrateGunSkinId,
  type GunSkinId,
} from '../guns/gunSkins';
import { createNewLeague } from '../systems/league';

const STORAGE_KEY = 'one_shot_one_crown_save_v1';

function sanitizeSkins(list: unknown): GunSkinId[] {
  const set = new Set<GunSkinId>([DEFAULT_GUN_SKIN_ID]);
  if (Array.isArray(list)) {
    for (const item of list) {
      set.add(migrateGunSkinId(item));
    }
  }
  return GUN_SKIN_ORDER.filter((id) => set.has(id));
}

export function createDefaultSaveData(): SaveData {
  const playerChar = { ...DEFAULT_PLAYER_CHARACTER };
  const teams = createDefaultTeams(playerChar);
  return {
    version: 1,
    playerCharacter: playerChar,
    league: createNewLeague(teams, 2026, 5, false, []),
    audio: {
      muted: false,
      master: 0.85,
      sfx: 0.9,
      crowd: 0.6,
      music: 0.45,
    },
    showTouchControls: 'auto',
    shots: 0,
    unlockedSkins: [DEFAULT_GUN_SKIN_ID],
    equippedSkinId: DEFAULT_GUN_SKIN_ID,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || !parsed.playerCharacter || !parsed.league || !parsed.league.teams) {
      return createDefaultSaveData();
    }
    const defaults = createDefaultSaveData();
    const unlockedSkins = sanitizeSkins(parsed.unlockedSkins);
    const migratedEquipped = migrateGunSkinId(parsed.equippedSkinId);
    const equippedSkinId = unlockedSkins.includes(migratedEquipped)
      ? migratedEquipped
      : DEFAULT_GUN_SKIN_ID;
    const shots =
      typeof parsed.shots === 'number' && Number.isFinite(parsed.shots)
        ? Math.max(0, Math.floor(parsed.shots))
        : 0;
    return {
      version: 1,
      playerCharacter: {
        ...defaults.playerCharacter,
        ...parsed.playerCharacter,
        gunSkinId: equippedSkinId,
      },
      league: parsed.league as LeagueState,
      audio: { ...defaults.audio, ...(parsed.audio || {}) },
      showTouchControls: parsed.showTouchControls || 'auto',
      shots,
      unlockedSkins,
      equippedSkinId,
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function syncPlayerCharIntoLeague(
  league: LeagueState,
  playerChar: CharacterConfig
): LeagueState {
  return {
    ...league,
    teams: league.teams.map((t) =>
      t.isPlayer ? { ...t, character: { ...playerChar } } : t
    ),
  };
}

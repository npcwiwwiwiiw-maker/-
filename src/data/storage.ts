import type { SaveData, CharacterConfig, LeagueState } from './types';
import { DEFAULT_PLAYER_CHARACTER, createDefaultTeams } from './catalog';
import { createNewLeague } from '../systems/league';

const STORAGE_KEY = 'one_shot_one_crown_save_v1';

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
    return {
      version: 1,
      playerCharacter: { ...defaults.playerCharacter, ...parsed.playerCharacter },
      league: parsed.league as LeagueState,
      audio: { ...defaults.audio, ...(parsed.audio || {}) },
      showTouchControls: parsed.showTouchControls || 'auto',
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

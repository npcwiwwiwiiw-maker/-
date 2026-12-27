import type { GunSkinId } from '../guns/gunSkins';

export type { GunSkinId };

export type ScreenId =
  | 'title'
  | 'arena'
  | 'creator'
  | 'league'
  | 'trophy'
  | 'ceremony';

export type WeaponId = 'bolt_heavy' | 'marksman_tactical' | 'antimateriel_long';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  role: string;
  damage: number;
  headshotMult: number;
  limbMult: number;
  muzzleVelocity: number; // px/sec in world coordinates
  gravityScale: number; // bullet drop multiplier
  fireRate: number; // rounds per minute
  boltCycleTime: number; // seconds after shot before next shot (0 if semi-auto)
  magSize: number;
  reloadTime: number; // seconds
  recoilKick: number; // degrees vertical kick
  swayBase: number; // radians/px sway amplitude
  coverPenetration: number; // 0 = cannot pen, 0.55 = retains 55% dmg through destructible cover
  heavyPenetration: boolean;
  barrelLength: number; // visual px
  lengthClass: string;
  audioPitch: number;
  soundProfile: 'heavy' | 'tactical' | 'cannon';
}

export type WeaponSkinId =
  | 'chrome_sapphire'
  | 'obsidian_gold'
  | 'emerald_royal'
  | 'arctic_carbon'
  | 'cobalt_prism';

export interface WeaponSkinSpec {
  id: WeaponSkinId;
  name: string;
  body: string;
  accent: string;
  metal: string;
  scopeGlow: string;
}

export type OutfitSetId =
  | 'pavtros_emerald'
  | 'pavtros_navy'
  | 'aero_stealth'
  | 'california_gothic'
  | 'classic_preppy'
  | 'motivation_navy'
  | 'ekrtn_stripe'
  | 'manson_cyber'
  | 'accounting_wing'
  | 'crimson_flame';

export type TopStyleId = OutfitSetId;
export type BottomStyleId = OutfitSetId;
export type ShoeStyleId =
  | 'white_low_court'
  | 'obsidian_tactical_boot'
  | 'cobalt_runner'
  | 'emerald_suede'
  | 'monochrome_loafer';

export type AccessoryId =
  | 'none'
  | 'visor_sunglasses'
  | 'tactical_sleeve'
  | 'gold_chain'
  | 'visor_and_chain'
  | 'sleeve_and_glasses';

export interface OutfitSetSpec {
  id: OutfitSetId;
  name: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shoeDefault: ShoeStyleId;
  accessoryDefault: AccessoryId;
  skinDefault: WeaponSkinId;
  isLongPants?: boolean;
}

export type HairstyleId =
  | 'wolf_cut'
  | 'two_block_curtain'
  | 'textured_crop'
  | 'slick_back'
  | 'layered_bob';

export interface HairstyleSpec {
  id: HairstyleId;
  name: string;
  subtitle: string;
  defaultColor: string;
}

export type BodyType = 'athletic_m' | 'lean_f' | 'tailored_tall';
export type EyeShape = 'sharp' | 'almond' | 'focused';
export type BrowStyle = 'straight' | 'angled' | 'sharp_arch';
export type FaceMark = 'none' | 'eye_mole' | 'cheek_scar' | 'brow_slit' | 'under_eye_liner';

export interface CharacterConfig {
  name: string;
  callsign: string;
  jerseyNumber: string;
  bodyType: BodyType;
  skinTone: string;
  eyeShape: EyeShape;
  eyeColor: string;
  browStyle: BrowStyle;
  noseStyle: 'refined' | 'sharp';
  mouthStyle: 'neutral' | 'confident' | 'serious';
  faceMark: FaceMark;
  hairstyle: HairstyleId;
  hairColor: string;
  topStyle: TopStyleId;
  bottomStyle: BottomStyleId;
  shoeStyle: ShoeStyleId;
  accessory: AccessoryId;
  weaponId: WeaponId;
  weaponSkin: WeaponSkinId;
  gunSkinId?: GunSkinId;
}

export type AIArchetype =
  | 'anchor'
  | 'aggro_quickscope'
  | 'high_ground'
  | 'counter_peeker'
  | 'balanced';

export interface TeamSpec {
  id: string;
  name: string;
  shortTag: string;
  city: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoMotif: 'crown' | 'prism' | 'horse' | 'wing' | 'crosshair' | 'crest' | 'bolt' | 'laurel';
  archetype: AIArchetype;
  archetypeLabel: string;
  powerRating: number; // 70 - 94 for balanced sim
  aiSkill: number; // 0.35 - 0.92 for in-match AI tuning
  isPlayer: boolean;
  character: CharacterConfig;
}

export interface MatchStatsSide {
  roundsWon: number;
  kills: number;
  deaths: number;
  shotsFired: number;
  shotsHit: number;
  headshots: number;
  damageDealt: number;
  quickShots: number;
}

export interface MatchRecord {
  id: string;
  round: number; // 1..7
  matchIndexInRound: number; // 0..3
  homeTeamId: string;
  awayTeamId: string;
  played: boolean;
  winnerId: string | null;
  homeScore: number;
  awayScore: number;
  homeStats: MatchStatsSide;
  awayStats: MatchStatsSide;
  isPlayerMatch: boolean;
  bestOf: 3 | 5;
}

export interface StandingRow {
  teamId: string;
  played: number;
  wins: number;
  losses: number;
  points: number;
  roundsFor: number;
  roundsAgainst: number;
  roundDiff: number;
  kills: number;
  headshots: number;
  shotsFired: number;
  shotsHit: number;
  accuracyPct: number;
  headshotPct: number;
  damageDealt: number;
  mvpScore: number;
}

export interface HallOfFameEntry {
  seasonYear: number;
  championTeamId: string;
  championName: string;
  championTag: string;
  championColor: string;
  championOutfit: OutfitSetId;
  championHair: HairstyleId;
  championSkin: string;
  points: number;
  record: string;
  mvpScore: number;
  wonByPlayer: boolean;
}

export interface LeagueState {
  seasonYear: number;
  currentRound: number; // 1..7, or 8 when season complete
  bestOf: 3 | 5;
  armorMode: boolean; // optional armor vest (50 extra shield)
  teams: TeamSpec[];
  matches: MatchRecord[];
  hallOfFame: HallOfFameEntry[];
  seasonComplete: boolean;
  championTeamId: string | null;
}

export interface AudioSettings {
  muted: boolean;
  master: number;
  sfx: number;
  crowd: number;
  music: number;
}

export interface SaveData {
  version: number;
  playerCharacter: CharacterConfig;
  league: LeagueState;
  audio: AudioSettings;
  showTouchControls: 'auto' | 'on' | 'off';
  shots: number;
  unlockedSkins: GunSkinId[];
  equippedSkinId: GunSkinId;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CoverKind = 'low' | 'full' | 'platform';

export interface ArenaCover extends Rect {
  id: string;
  kind: CoverKind;
  destructible: boolean;
  maxHp: number;
  hp: number;
  style: 'concrete' | 'crystal_shield' | 'steel_plate' | 'stage_step' | 'glass_rail';
  label?: string;
}

export interface HitboxZones {
  head: { cx: number; cy: number; r: number };
  body: Rect;
  limbs: Rect[];
}

export type HitZoneName = 'head' | 'body' | 'limb';

export interface HUDMatchSnapshot {
  phase: 'intro' | 'live' | 'round_end' | 'match_end' | 'paused';
  roundNumber: number;
  bestOf: 3 | 5;
  roundsToWin: number;
  timerSec: number;
  suddenDeath: boolean;
  playerName: string;
  playerTag: string;
  playerColor: string;
  enemyName: string;
  enemyTag: string;
  enemyColor: string;
  enemyArchetype: string;
  playerHp: number;
  playerMaxHp: number;
  playerArmor: number;
  playerMaxArmor: number;
  playerRounds: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyArmor: number;
  enemyMaxArmor: number;
  enemyRounds: number;
  ammo: number;
  magSize: number;
  reloading: boolean;
  reloadProgress: number;
  boltCycling: boolean;
  boltProgress: number;
  breath: number; // 0..100
  holdingBreath: boolean;
  charging?: boolean;
  chargeRatio?: number; // 0..1
  dashCooldown: number; // 0..1
  weaponName: string;
  weaponId: WeaponId;
  aiming: boolean;
  crouching: boolean;
  stanceLabel: string;
  lastBanner: {
    text: string;
    subtext: string;
    accent: 'cyan' | 'gold' | 'red' | 'platinum';
    id: number;
  } | null;
  hitMarker: {
    type: 'none' | 'body' | 'limb' | 'head' | 'kill';
    timer: number;
  };
  damageFeed: Array<{ id: number; text: string; color: string; ttl: number }>;
  playerStats: MatchStatsSide;
  enemyStats: MatchStatsSide;
  matchWinner: 'player' | 'enemy' | null;
  muted: boolean;
  shots: number;
  unlockedSkins: GunSkinId[];
  equippedSkinId: GunSkinId;
  lastShotGain: { id: number; amount: number } | null;
}

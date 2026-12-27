export type GunSkinId = 'plasma' | 'lava' | 'sakura' | 'void' | 'cryo';

export const DEFAULT_GUN_SKIN_ID: GunSkinId = 'plasma';

export type GunSkinVfxType =
  | 'basic'
  | 'hit'
  | 'headshot'
  | 'reload_aura'
  | 'muzzle_cone';

export interface GunSkinConfig {
  id: GunSkinId;
  name: string;
  thaiName: string;
  price: number;
  subtitle: string;
  vfxSummary: string;
  badgeText: string;
  accent: string;
  accentRgb: string;
  accent2: string;
  bg: [string, string, string];
  chassis: [string, string, string, string];
  dark: [string, string, string];
  metal: [string, string, string, string];
  core: [string, string, string, string];
  ebar: [string, string, string];
  lens: [string, string, string];
  beamColors: [string, string, string];
  sound: {
    type: OscillatorType;
    fStart: number;
    fPeak: number;
    fEnd: number;
  };
  palette: {
    body: string;
    secondary: string;
    accent: string;
    metal: string;
    glow: string;
    tracerCore: string;
    tracerOuter: string;
    vfxPrimary: string;
    vfxSecondary: string;
  };
}

export const GUN_SKIN_ORDER: GunSkinId[] = [
  'plasma',
  'lava',
  'sakura',
  'void',
  'cryo',
];

export const SKIN_CONFIG: Record<GunSkinId, GunSkinConfig> = {
  plasma: {
    id: 'plasma',
    name: 'Default Plasma',
    thaiName: 'พลาสมาต้นแบบ',
    price: 0,
    subtitle: 'โครงสร้างโลหะรมดำ · แกนพลาสมาไอซ์ไซแอน · ลำแสงเรลกันความเร็วสูง',
    vfxSummary: 'แกนพลาสมาไซแอน · ช็อกเวฟคู่ · อนุภาคประจุพลังงาน',
    badgeText: 'AETHER-X9',
    accent: '#00f0ff',
    accentRgb: '0, 240, 255',
    accent2: '#0284c7',
    bg: ['#0c1d36', '#060f1e', '#03060d'],
    chassis: ['#4e5c70', '#2c3544', '#151b26', '#0b0f17'],
    dark: ['#313b4b', '#161c26', '#090c12'],
    metal: ['#263040', '#6d7f96', '#2a3444', '#0d121a'],
    core: ['#ffffff', '#80f8ff', '#00f0ff', '#0284c7'],
    ebar: ['#ffffff', '#00f0ff', '#0369a1'],
    lens: ['#ffffff', '#00f0ff', '#082f49'],
    beamColors: ['#ffffff', '#80f8ff', '#00f0ff'],
    sound: { type: 'sawtooth', fStart: 180, fPeak: 960, fEnd: 65 },
    palette: {
      body: '#2c3544',
      secondary: '#151b26',
      accent: '#00f0ff',
      metal: '#6d7f96',
      glow: '#00f0ff',
      tracerCore: '#ffffff',
      tracerOuter: '#00f0ff',
      vfxPrimary: '#00f0ff',
      vfxSecondary: '#80f8ff',
    },
  },
  lava: {
    id: 'lava',
    name: 'Inferno Magma',
    thaiName: 'อัคคีลาวา',
    price: 4,
    subtitle: 'เกราะออบซิเดียนภูเขาไฟ · รอยแตกลาวาหลอมเหลว · ลำแสงอัคคีเผาผลาญ',
    vfxSummary: 'รอยแตกแมกมา · สะเก็ดไฟภูเขาไฟ · ควันความร้อน & ช็อกเวฟอัคคี',
    badgeText: 'MAGMA VFX',
    accent: '#ff5500',
    accentRgb: '255, 85, 0',
    accent2: '#b91c1c',
    bg: ['#2a100c', '#150807', '#080303'],
    chassis: ['#36201e', '#221414', '#140c0d', '#090506'],
    dark: ['#2b1815', '#160c0b', '#090404'],
    metal: ['#3d231a', '#7c4a32', '#2b1612', '#100706'],
    core: ['#ffffff', '#ffee55', '#ff6600', '#b91c1c'],
    ebar: ['#ffee55', '#ff5500', '#991b1b'],
    lens: ['#ffee55', '#ff4400', '#450a0a'],
    beamColors: ['#ffffff', '#ffee55', '#ff3300'],
    sound: { type: 'sawtooth', fStart: 95, fPeak: 420, fEnd: 40 },
    palette: {
      body: '#221414',
      secondary: '#140c0d',
      accent: '#ff5500',
      metal: '#7c4a32',
      glow: '#ff5500',
      tracerCore: '#ffffff',
      tracerOuter: '#ff3300',
      vfxPrimary: '#ff5500',
      vfxSecondary: '#ffee55',
    },
  },
  sakura: {
    id: 'sakura',
    name: 'Imperial Sakura',
    thaiName: 'ซากุระจักรพรรดิ',
    price: 6,
    subtitle: 'ตัวถังขาวมุกประดับทองโรสโกลด์ · กลีบซากุระโปรยปราย · ลำแสงบุปผาสวรรค์',
    vfxSummary: 'เถาทองลายดอกซากุระ · พายุกลีบดอกไม้ · วงแหวนบุปผากระทบเป้า',
    badgeText: 'SAKURA VFX',
    accent: '#ff66b2',
    accentRgb: '255, 102, 178',
    accent2: '#e8b96a',
    bg: ['#2b1324', '#160a14', '#090409'],
    chassis: ['#fbf7f9', '#ebe2e8', '#cfc2cc', '#9c8c98'],
    dark: ['#d6c5ce', '#a892a0', '#695763'],
    metal: ['#f7df9c', '#e8b96a', '#c88d55', '#784c26'],
    core: ['#ffffff', '#ffd6eb', '#ff66b2', '#be185d'],
    ebar: ['#ffffff', '#ffb7dc', '#db2777'],
    lens: ['#ffffff', '#ff85c0', '#831843'],
    beamColors: ['#ffffff', '#ffd6eb', '#ff66b2'],
    sound: { type: 'triangle', fStart: 320, fPeak: 1280, fEnd: 180 },
    palette: {
      body: '#f7f1f5',
      secondary: '#cfc2cc',
      accent: '#ff66b2',
      metal: '#e8b96a',
      glow: '#ff85c0',
      tracerCore: '#ffffff',
      tracerOuter: '#ff66b2',
      vfxPrimary: '#ff66b2',
      vfxSecondary: '#ffd6eb',
    },
  },
  void: {
    id: 'void',
    name: 'Void Lightning',
    thaiName: 'สายฟ้าวอยด์',
    price: 8,
    subtitle: 'โครงสร้างมิดไนท์อินดิโก้ · ประจุสายฟ้าแรงสูง · ลำแสง EMP ทะลวงมิติ',
    vfxSummary: 'วงแหวนรูนไม่เสถียร · สายฟ้าฟาดเรียลไทม์ · ลำแสงสายฟ้าทะลวง',
    badgeText: 'VOID ARC VFX',
    accent: '#c084fc',
    accentRgb: '192, 132, 252',
    accent2: '#9333ea',
    bg: ['#1d1033', '#0e071c', '#05020b'],
    chassis: ['#342854', '#22193b', '#140f24', '#090612'],
    dark: ['#261d42', '#130e24', '#070510'],
    metal: ['#3b2a66', '#8b6bc2', '#2d1e52', '#110a24'],
    core: ['#ffffff', '#f5d0fe', '#a855f7', '#6b21a8'],
    ebar: ['#ffffff', '#e879f9', '#7e22ce'],
    lens: ['#ffffff', '#d946ef', '#3b0764'],
    beamColors: ['#ffffff', '#e879f9', '#9333ea'],
    sound: { type: 'square', fStart: 240, fPeak: 1450, fEnd: 85 },
    palette: {
      body: '#22193b',
      secondary: '#140f24',
      accent: '#c084fc',
      metal: '#8b6bc2',
      glow: '#e879f9',
      tracerCore: '#ffffff',
      tracerOuter: '#9333ea',
      vfxPrimary: '#c084fc',
      vfxSecondary: '#f5d0fe',
    },
  },
  cryo: {
    id: 'cryo',
    name: 'Cryo Frost',
    thaiName: 'คริสตัลเยือกแข็ง',
    price: 10,
    subtitle: 'เกราะน้ำแข็งกลาเซียร์ · ผลึกคริสตัลเยือกแข็ง · ลำแสงเลเซอร์จุดเยือกแข็ง',
    vfxSummary: 'ผลึกคริสตัลน้ำแข็ง · เกล็ดหิมะ & หมอกเย็น · ระเบิดเศษน้ำแข็ง',
    badgeText: 'CRYO SHARD VFX',
    accent: '#7df9ff',
    accentRgb: '125, 249, 255',
    accent2: '#0ea5e9',
    bg: ['#0e293b', '#071624', '#030a12'],
    chassis: ['#e8f6fc', '#b7d8eb', '#6e9ec0', '#2c5270'],
    dark: ['#8ab6d4', '#467496', '#1c3b54'],
    metal: ['#d8eef8', '#ffffff', '#7bb3d4', '#274c6b'],
    core: ['#ffffff', '#cffafe', '#7df9ff', '#0284c7'],
    ebar: ['#ffffff', '#a5f3fc', '#0284c7'],
    lens: ['#ffffff', '#7df9ff', '#0c4a6e'],
    beamColors: ['#ffffff', '#cffafe', '#38bdf8'],
    sound: { type: 'sine', fStart: 420, fPeak: 1620, fEnd: 220 },
    palette: {
      body: '#b7d8eb',
      secondary: '#467496',
      accent: '#7df9ff',
      metal: '#ffffff',
      glow: '#7df9ff',
      tracerCore: '#ffffff',
      tracerOuter: '#38bdf8',
      vfxPrimary: '#7df9ff',
      vfxSecondary: '#cffafe',
    },
  },
};

export function isGunSkinId(value: unknown): value is GunSkinId {
  return (
    value === 'plasma' ||
    value === 'lava' ||
    value === 'sakura' ||
    value === 'void' ||
    value === 'cryo'
  );
}

export function migrateGunSkinId(value: unknown): GunSkinId {
  if (isGunSkinId(value)) return value;
  if (value === 'default') return 'plasma';
  if (value === 'frostwave_vanguard') return 'cryo';
  if (value === 'crimson_arcana') return 'lava';
  return DEFAULT_GUN_SKIN_ID;
}

export function getSkinConfig(skinId?: GunSkinId | string | null): GunSkinConfig {
  const resolved = migrateGunSkinId(skinId);
  return SKIN_CONFIG[resolved] || SKIN_CONFIG.plasma;
}

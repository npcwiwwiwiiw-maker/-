import type { ArenaCover } from '../data/types';

export const ARENA_WIDTH = 4200;
export const GROUND_Y = 720;
export const CEILING_Y = 60;

export function createArenaCovers(): ArenaCover[] {
  return [
    // LEFT WING: Elevated Sniper Nest + Ramp/Steps
    { id: 'plat_l_step1', x: 240, y: 635, w: 170, h: 20, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step' },
    { id: 'plat_l_nest', x: 430, y: 545, w: 460, h: 24, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step', label: 'รังฝั่งซ้าย' },
    { id: 'low_l_nest', x: 780, y: 472, w: 72, h: 73, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'shield_l_nest', x: 640, y: 455, w: 16, h: 90, kind: 'full', destructible: true, maxHp: 130, hp: 130, style: 'crystal_shield' },

    // Left ground spawn area cover
    { id: 'full_l_pillar', x: 320, y: 560, w: 44, h: 160, kind: 'full', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'low_l_spawn', x: 620, y: 644, w: 105, h: 76, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'plate_l_mid', x: 960, y: 575, w: 18, h: 145, kind: 'full', destructible: true, maxHp: 150, hp: 150, style: 'steel_plate' },

    // Left-Mid Bridge & Cover lane
    { id: 'low_lm_1', x: 1180, y: 646, w: 115, h: 74, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'plat_lm_bridge', x: 1040, y: 500, w: 300, h: 20, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step' },
    { id: 'shield_lm_top', x: 1270, y: 410, w: 16, h: 90, kind: 'full', destructible: true, maxHp: 120, hp: 120, style: 'crystal_shield' },
    { id: 'full_lm_pillar', x: 1450, y: 550, w: 48, h: 170, kind: 'full', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'low_lm_2', x: 1660, y: 646, w: 96, h: 74, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },

    // CENTER STAGE: Trophy Terrace + Symmetrical Flanking Positions
    { id: 'plat_c_left', x: 1580, y: 550, w: 230, h: 20, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step' },
    { id: 'plat_c_main', x: 1860, y: 485, w: 480, h: 24, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step', label: 'เวทีกลาง' },
    { id: 'shield_c_left', x: 1872, y: 395, w: 16, h: 90, kind: 'full', destructible: true, maxHp: 120, hp: 120, style: 'crystal_shield' },
    { id: 'shield_c_right', x: 2312, y: 395, w: 16, h: 90, kind: 'full', destructible: true, maxHp: 120, hp: 120, style: 'crystal_shield' },
    { id: 'low_c_ground_l', x: 1900, y: 648, w: 98, h: 72, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'low_c_ground_r', x: 2202, y: 648, w: 98, h: 72, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'plate_c_mid', x: 2091, y: 590, w: 18, h: 130, kind: 'full', destructible: true, maxHp: 110, hp: 110, style: 'steel_plate' },

    // Right-Mid Bridge & Cover lane (Mirrored)
    { id: 'plat_c_right', x: 2390, y: 550, w: 230, h: 20, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step' },
    { id: 'low_rm_2', x: 2444, y: 646, w: 96, h: 74, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'full_rm_pillar', x: 2702, y: 550, w: 48, h: 170, kind: 'full', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'plat_rm_bridge', x: 2860, y: 500, w: 300, h: 20, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step' },
    { id: 'shield_rm_top', x: 2914, y: 410, w: 16, h: 90, kind: 'full', destructible: true, maxHp: 120, hp: 120, style: 'crystal_shield' },
    { id: 'low_rm_1', x: 2905, y: 646, w: 115, h: 74, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },

    // RIGHT WING: Elevated Sniper Nest + Spawn Cover
    { id: 'plate_r_mid', x: 3222, y: 575, w: 18, h: 145, kind: 'full', destructible: true, maxHp: 150, hp: 150, style: 'steel_plate' },
    { id: 'low_r_spawn', x: 3475, y: 644, w: 105, h: 76, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'full_r_pillar', x: 3836, y: 560, w: 44, h: 160, kind: 'full', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'plat_r_nest', x: 3310, y: 545, w: 460, h: 24, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step', label: 'รังฝั่งขวา' },
    { id: 'low_r_nest', x: 3348, y: 472, w: 72, h: 73, kind: 'low', destructible: false, maxHp: 9999, hp: 9999, style: 'concrete' },
    { id: 'shield_r_nest', x: 3544, y: 455, w: 16, h: 90, kind: 'full', destructible: true, maxHp: 130, hp: 130, style: 'crystal_shield' },
    { id: 'plat_r_step1', x: 3790, y: 635, w: 170, h: 20, kind: 'platform', destructible: false, maxHp: 9999, hp: 9999, style: 'stage_step' },
  ];
}

export const TACTICAL_COVER_SPOTS = [
  { x: 565, y: GROUND_Y, elevated: false },
  { x: 720, y: 545, elevated: true },
  { x: 1120, y: GROUND_Y, elevated: false },
  { x: 1200, y: 500, elevated: true },
  { x: 1390, y: GROUND_Y, elevated: false },
  { x: 1765, y: GROUND_Y, elevated: false },
  { x: 1960, y: 485, elevated: true },
  { x: 2240, y: 485, elevated: true },
  { x: 2420, y: GROUND_Y, elevated: false },
  { x: 2810, y: GROUND_Y, elevated: false },
  { x: 2990, y: 500, elevated: true },
  { x: 3075, y: GROUND_Y, elevated: false },
  { x: 3480, y: 545, elevated: true },
  { x: 3630, y: GROUND_Y, elevated: false },
];

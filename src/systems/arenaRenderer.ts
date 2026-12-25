import type { ArenaCover } from '../data/types';
import { ARENA_WIDTH, GROUND_Y } from '../engine/arenaMap';
import { drawChampionshipTrophy } from './trophyRenderer';

/**
 * Draws the Grand Esports Arena backdrop (Faceted Crystal Diamond Prism LED Wings,
 * V-truss steel arch with ice-blue & champagne gold strips, hanging LED rain curtains,
 * volumetric god rays, moving spotlights, cheering crowd silhouettes, and glossy black
 * reflective stage with X/chevron LED floor strips).
 */
let cachedBackdrop: HTMLCanvasElement | null = null;
let cachedKey = '';

function getStaticArenaBackdrop(
  viewW: number,
  viewH: number,
  theme: 'esports' | 'ceremony'
): HTMLCanvasElement {
  const key = `${Math.round(viewW)}x${Math.round(viewH)}_${theme}`;
  if (cachedBackdrop && cachedKey === key) return cachedBackdrop;

  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(viewW));
  off.height = Math.max(1, Math.round(viewH));
  const ctx = off.getContext('2d')!;

  const isGold = theme === 'ceremony';
  const primary = isGold ? '#D4AF37' : '#007BFF';
  const glow = isGold ? '#F0D77D' : '#00E5FF';
  const centerX = viewW * 0.5;
  const horizonY = viewH * 0.64;

  // 1. Midnight Arena Sky / Void
  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  bg.addColorStop(0, isGold ? '#130e04' : '#030611');
  bg.addColorStop(0.55, isGold ? '#1f1506' : '#050b1f');
  bg.addColorStop(1, '#02040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  // 2. Massive Faceted Crystal / Shattered Diamond Prism LED Wings
  for (const dir of [-1, 1] as const) {
    const wingTopX = centerX + dir * viewW * 0.52;
    const wingInnerX = centerX + dir * viewW * 0.08;
    const wingTopY = viewH * 0.14;
    const wingBotY = horizonY - viewH * 0.1;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wingInnerX, viewH * 0.28);
    ctx.lineTo(wingTopX, wingTopY);
    ctx.lineTo(wingTopX - dir * viewW * 0.06, wingBotY - viewH * 0.05);
    ctx.quadraticCurveTo(
      centerX + dir * viewW * 0.32,
      wingBotY - viewH * 0.14,
      wingInnerX,
      wingBotY
    );
    ctx.closePath();
    ctx.clip();

    const wg = ctx.createLinearGradient(wingInnerX, wingTopY, wingTopX, wingBotY);
    wg.addColorStop(0, isGold ? '#6d4c10' : '#042c75');
    wg.addColorStop(0.5, isGold ? '#b8861e' : '#0066dd');
    wg.addColorStop(1, isGold ? '#2a1b04' : '#03153a');
    ctx.fillStyle = wg;
    ctx.fillRect(Math.min(wingInnerX, wingTopX) - 20, wingTopY, viewW * 0.56, viewH * 0.55);

    // Tightly interlocking shattered-crystal diamond prism facets
    const rows = 4;
    const cols = 7;
    const xStart = wingInnerX;
    const xEnd = wingTopX;
    const yStart = wingTopY;
    const yEnd = wingBotY;
    const pts: Array<Array<{ x: number; y: number }>> = [];
    for (let r = 0; r <= rows; r++) {
      const rowPts: Array<{ x: number; y: number }> = [];
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const v = r / rows;
        const jx = (r > 0 && r < rows && c > 0 && c < cols) ? Math.sin(r * 13.7 + c * 29.3) * 24 : 0;
        const jy = (r > 0 && r < rows && c > 0 && c < cols) ? Math.cos(r * 17.1 + c * 11.9) * 18 : 0;
        rowPts.push({
          x: xStart + (xEnd - xStart) * u + jx,
          y: yStart + (yEnd - yStart) * v + jy,
        });
      }
      pts.push(rowPts);
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p00 = pts[r][c];
        const p10 = pts[r][c + 1];
        const p01 = pts[r + 1][c];
        const p11 = pts[r + 1][c + 1];
        const seed1 = (r * 7 + c * 13) % 10;
        const seed2 = (r * 11 + c * 5) % 10;

        const facetColor = (sd: number) => {
          if (isGold) {
            if (sd < 2) return 'rgba(255, 244, 198, 0.55)';
            if (sd < 5) return 'rgba(212, 175, 55, 0.42)';
            if (sd < 8) return 'rgba(138, 98, 20, 0.48)';
            return 'rgba(22, 14, 4, 0.55)';
          }
          if (sd < 2) return 'rgba(175, 242, 255, 0.58)';
          if (sd < 5) return 'rgba(0, 170, 255, 0.45)';
          if (sd < 8) return 'rgba(4, 65, 185, 0.52)';
          return 'rgba(3, 14, 42, 0.65)';
        };

        // Upper triangle
        ctx.fillStyle = facetColor(seed1);
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isGold ? 'rgba(255,232,160,0.28)' : 'rgba(140,232,255,0.28)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Lower triangle
        ctx.fillStyle = facetColor(seed2);
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Sweeping V-truss curved bottom rail with Champagne Gold accent line
    ctx.strokeStyle = isGold ? '#f0d77d' : '#d4af37';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wingInnerX, wingBotY);
    ctx.quadraticCurveTo(
      centerX + dir * viewW * 0.32,
      wingBotY - viewH * 0.14,
      wingTopX - dir * viewW * 0.06,
      wingBotY - viewH * 0.05
    );
    ctx.stroke();

    // Hanging LED Rain Curtain base strands
    for (let s = 0; s < 24; s++) {
      const t = s / 23;
      const sx = wingInnerX + (wingTopX - dir * viewW * 0.06 - wingInnerX) * t;
      const sy = wingBotY - Math.sin(t * Math.PI) * viewH * 0.06;
      const len = viewH * (0.1 + 0.08 * (((s * 37) % 10) / 10));
      ctx.strokeStyle = isGold ? 'rgba(240,215,125,0.28)' : 'rgba(180,235,255,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + len);
      ctx.stroke();
    }
  }

  // 3. Static Volumetric God Rays base glow
  const rayCount = 12;
  for (let i = 0; i < rayCount; i++) {
    const spread = (i / (rayCount - 1) - 0.5) * 1.45;
    const ang = -Math.PI / 2 + spread;
    const len = viewH * 0.92;
    const grad = ctx.createLinearGradient(
      centerX,
      horizonY - viewH * 0.05,
      centerX + Math.cos(ang) * len,
      horizonY + Math.sin(ang) * len
    );
    grad.addColorStop(0, isGold ? 'rgba(240,215,125,0.22)' : 'rgba(0,229,255,0.2)');
    grad.addColorStop(0.55, isGold ? 'rgba(212,175,55,0.06)' : 'rgba(0,123,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(centerX, horizonY - viewH * 0.04);
    ctx.lineTo(centerX + Math.cos(ang - 0.045) * len, horizonY + Math.sin(ang - 0.045) * len);
    ctx.lineTo(centerX + Math.cos(ang + 0.045) * len, horizonY + Math.sin(ang + 0.045) * len);
    ctx.closePath();
    ctx.fill();
  }

  // Huge V-Truss Steel Center Arch framing the trophy portal
  const apexY = viewH * 0.07;
  const archW = viewW * 0.24;
  ctx.fillStyle = '#070b18';
  ctx.beginPath();
  ctx.moveTo(centerX, apexY);
  ctx.lineTo(centerX + archW, horizonY);
  ctx.lineTo(centerX + archW - 22, horizonY);
  ctx.lineTo(centerX, apexY + 34);
  ctx.lineTo(centerX - archW + 22, horizonY);
  ctx.lineTo(centerX - archW, horizonY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = glow;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner champagne gold chevron trim inside the V-arch
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(centerX - archW * 0.65, horizonY - viewH * 0.08);
  ctx.lineTo(centerX, apexY + 72);
  ctx.lineTo(centerX + archW * 0.65, horizonY - viewH * 0.08);
  ctx.stroke();

  // Midground Crowd Tier Silhouettes
  ctx.fillStyle = '#040711';
  ctx.fillRect(0, horizonY - 12, viewW, viewH - horizonY + 12);
  for (let i = 0; i < 64; i++) {
    const cxCrowd = i * (viewW / 63);
    const cyCrowd = horizonY + 24 + (i % 3) * 14;
    ctx.fillStyle = '#070e20';
    ctx.beginPath();
    ctx.arc(cxCrowd, cyCrowd, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cxCrowd - 8, cyCrowd + 6, 16, 20);
  }

  // Horizon floor LED seam glow
  const floorLine = ctx.createLinearGradient(0, horizonY - 2, 0, horizonY + 20);
  floorLine.addColorStop(0, primary);
  floorLine.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = floorLine;
  ctx.fillRect(0, horizonY - 2, viewW, 22);

  cachedBackdrop = off;
  cachedKey = key;
  return off;
}

/**
 * Draws the Grand Esports Arena backdrop using the cached static crystal wings
 * plus lightweight animated moving head spotlights, twinkling rain dots, and central trophy.
 */
export function drawGrandArenaBackground(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  time: number,
  theme: 'esports' | 'ceremony' = 'esports',
  flashIntensity = 0
): void {
  const isGold = theme === 'ceremony';
  const backdrop = getStaticArenaBackdrop(viewW, viewH, theme);
  const normCam = camX / ARENA_WIDTH - 0.5;
  const shiftX = -normCam * viewW * 0.08;
  const centerX = viewW * 0.5 + shiftX;
  const horizonY = viewH * 0.64;

  ctx.fillStyle = '#030611';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.drawImage(backdrop, shiftX, 0, viewW, viewH);

  // Moving Head Spotlights (lightweight semi-transparent fills, no heavy blend modes)
  for (let i = 0; i < 4; i++) {
    const lx = viewW * (0.14 + i * 0.24);
    const sweep = Math.sin(time * (0.65 + i * 0.14) + i * 1.4) * 0.34;
    ctx.fillStyle = isGold ? 'rgba(255,235,160,0.065)' : 'rgba(120,220,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(lx - 4, 0);
    ctx.lineTo(lx + 4, 0);
    ctx.lineTo(lx + sweep * viewW * 0.42 + 64, horizonY + 30);
    ctx.lineTo(lx + sweep * viewW * 0.42 - 64, horizonY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8f7ff';
    ctx.beginPath();
    ctx.arc(lx, 8, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated LED Rain sparkle dots
  ctx.fillStyle = isGold ? '#f0d77d' : '#d8f5ff';
  for (let s = 0; s < 16; s++) {
    const dir = s < 8 ? -1 : 1;
    const idx = s % 8;
    const t = idx / 7;
    const sx = centerX + dir * viewW * (0.1 + t * 0.36);
    const sy = horizonY - viewH * 0.1 - Math.sin(t * Math.PI) * viewH * 0.05;
    const drop = ((time * 0.28 + s * 0.19) % 1) * viewH * 0.14;
    ctx.beginPath();
    ctx.arc(sx, sy + drop, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Background Trophy Monument inside the central portal
  drawChampionshipTrophy(ctx, {
    x: centerX,
    y: horizonY - 54,
    scale: Math.max(0.42, Math.min(0.76, viewH / 1060)),
    yaw: time * 0.42,
    sheenTime: time,
    showPlinth: false,
    showGlow: false,
  });

  // Subtle ambient camera flash bursts (e.g. on headshots/kills)
  if (flashIntensity > 0.02) {
    ctx.fillStyle = `rgba(220, 240, 255, ${Math.min(0.32, flashIntensity)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

/**
 * Draws the Glossy Reflective Black Combat Stage Floor with glowing X-Shape
 * and Chevron LED strips mapped to world space.
 */
export function drawArenaStageFloor(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  theme: 'esports' | 'ceremony' = 'esports'
): void {
  const glow = theme === 'ceremony' ? '#F0D77D' : '#00E5FF';
  const cobalt = theme === 'ceremony' ? '#D4AF37' : '#007BFF';

  // Glossy black deck base
  const fg = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 260);
  fg.addColorStop(0, '#091124');
  fg.addColorStop(0.18, '#050814');
  fg.addColorStop(1, '#010206');
  ctx.fillStyle = fg;
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 320);

  // Bright LED floor horizon edge
  ctx.fillStyle = glow;
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 3);
  ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
  ctx.fillRect(0, GROUND_Y + 3, ARENA_WIDTH, 10);

  // Repeating Chevron / X-shape LED inlaid floor markings
  const startTile = Math.max(0, Math.floor((camX - 200) / 300) * 300);
  const endTile = Math.min(ARENA_WIDTH, camX + viewW + 400);
  ctx.save();
  ctx.strokeStyle = cobalt;
  ctx.lineWidth = 2;
  for (let tx = startTile; tx < endTile; tx += 300) {
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.moveTo(tx + 20, GROUND_Y + 24);
    ctx.lineTo(tx + 150, GROUND_Y + 62);
    ctx.lineTo(tx + 280, GROUND_Y + 24);
    ctx.stroke();

    // Subtle distance marker label
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#dce4f0';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const meters = Math.round((tx - ARENA_WIDTH / 2) / 35);
    const label = meters === 0 ? 'CENTER' : `${meters > 0 ? '+' : ''}${meters}M`;
    ctx.fillText(label, tx + 150, GROUND_Y + 20);
  }
  ctx.restore();

  // Broadcast desk silhouettes in foreground bottom margin
  ctx.save();
  ctx.fillStyle = '#03060f';
  ctx.fillRect(0, GROUND_Y + 95, ARENA_WIDTH, 220);
  for (let bx = startTile; bx < endTile; bx += 220) {
    ctx.fillStyle = '#0b1630';
    ctx.fillRect(bx + 18, GROUND_Y + 106, 48, 22);
    ctx.fillStyle = theme === 'ceremony' ? 'rgba(240,215,125,0.45)' : 'rgba(0,229,255,0.4)';
    ctx.fillRect(bx + 22, GROUND_Y + 110, 40, 14);
  }
  ctx.restore();

  // Left & right arena boundary laser walls
  ctx.save();
  for (const bx of [0, ARENA_WIDTH - 10]) {
    ctx.fillStyle = '#0c1428';
    ctx.fillRect(bx, 0, 10, GROUND_Y);
    ctx.fillStyle = glow;
    ctx.fillRect(bx === 0 ? 10 : ARENA_WIDTH - 12, 0, 2, GROUND_Y);
  }
  ctx.restore();
}

/**
 * Draws arena covers (platforms, low concrete barriers, full pillars,
 * destructible crystal energy shields & thin steel plates with damage cracks).
 */
export function drawArenaCovers(
  ctx: CanvasRenderingContext2D,
  covers: ArenaCover[],
  time: number
): void {
  for (const c of covers) {
    if (c.destructible && c.hp <= 0) continue;

    ctx.save();
    if (c.kind === 'platform') {
      // Sleek floating esports steel truss bridge
      const pg = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
      pg.addColorStop(0, '#1e2c4d');
      pg.addColorStop(1, '#091024');
      ctx.fillStyle = pg;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = '#00E5FF';
      ctx.fillRect(c.x, c.y, c.w, 2.5);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(c.x + 10, c.y + c.h - 2, c.w - 20, 2);
      // Truss supports beneath
      ctx.strokeStyle = 'rgba(0, 123, 255, 0.25)';
      ctx.lineWidth = 1.5;
      for (let rx = c.x + 24; rx < c.x + c.w - 24; rx += 56) {
        ctx.beginPath();
        ctx.moveTo(rx, c.y + c.h);
        ctx.lineTo(rx + 28, c.y + c.h + 12);
        ctx.lineTo(rx + 56, c.y + c.h);
        ctx.stroke();
      }
      if (c.label) {
        ctx.fillStyle = 'rgba(220,228,240,0.65)';
        ctx.font = '700 10px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.label, c.x + c.w / 2, c.y + 14);
      }
    } else if (c.style === 'crystal_shield') {
      const ratio = c.hp / c.maxHp;
      const pulse = 0.72 + 0.18 * Math.sin(time * 4 + c.x * 0.02);
      const sg = ctx.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h);
      sg.addColorStop(0, `rgba(0, 229, 255, ${0.42 * ratio * pulse + 0.12})`);
      sg.addColorStop(0.5, `rgba(0, 123, 255, ${0.35 * ratio + 0.08})`);
      sg.addColorStop(1, `rgba(220, 248, 255, ${0.38 * ratio + 0.1})`);
      ctx.fillStyle = sg;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = ratio < 0.4 ? '#f59e0b' : '#00E5FF';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      // Fracture crack lines when damaged
      if (ratio < 0.85) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(c.x + c.w * 0.5, c.y + c.h * 0.35);
        ctx.lineTo(c.x, c.y + c.h * 0.52);
        ctx.moveTo(c.x + c.w * 0.5, c.y + c.h * 0.35);
        ctx.lineTo(c.x + c.w, c.y + c.h * 0.6);
        if (ratio < 0.5) {
          ctx.moveTo(c.x + c.w * 0.2, c.y + c.h * 0.15);
          ctx.lineTo(c.x + c.w, c.y + c.h * 0.85);
        }
        ctx.stroke();
      }
      // Subtle shield HP bar at base
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(c.x - 10, c.y - 8, c.w + 20, 4);
      ctx.fillStyle = ratio < 0.4 ? '#f59e0b' : '#00E5FF';
      ctx.fillRect(c.x - 10, c.y - 8, (c.w + 20) * ratio, 4);
    } else if (c.style === 'steel_plate') {
      const ratio = c.hp / c.maxHp;
      ctx.fillStyle = '#334155';
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = ratio < 0.4 ? '#f97316' : '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      // Hazard diagonal stripes
      ctx.fillStyle = 'rgba(212, 175, 55, 0.55)';
      ctx.fillRect(c.x, c.y, c.w, 8);
      ctx.fillRect(c.x, c.y + c.h - 8, c.w, 8);
      if (ratio < 0.8) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c.x + 2, c.y + c.h * 0.4);
        ctx.lineTo(c.x + c.w - 2, c.y + c.h * 0.62);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(c.x - 10, c.y - 8, c.w + 20, 4);
      ctx.fillStyle = ratio < 0.4 ? '#f97316' : '#d4af37';
      ctx.fillRect(c.x - 10, c.y - 8, (c.w + 20) * ratio, 4);
    } else {
      // Permanent architectural cover (Low barrier or Full pillar)
      const cg = ctx.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h);
      cg.addColorStop(0, '#1c263f');
      cg.addColorStop(1, '#0b1020');
      ctx.fillStyle = cg;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = '#334873';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      // Electric cobalt accent bevel strip
      ctx.fillStyle = '#007BFF';
      ctx.fillRect(c.x, c.y, c.w, 4);
      ctx.fillStyle = '#00E5FF';
      ctx.fillRect(c.x + 6, c.y + 1, Math.max(8, c.w - 12), 2);
      if (c.kind === 'low') {
        ctx.fillStyle = 'rgba(220,228,240,0.22)';
        ctx.fillRect(c.x + 8, c.y + c.h - 10, c.w - 16, 2);
      } else {
        ctx.strokeStyle = 'rgba(212,175,55,0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(c.x + 6, c.y + 14, c.w - 12, c.h - 28);
      }
    }
    ctx.restore();
  }
}

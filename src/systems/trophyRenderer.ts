/**
 * Ultra-Detailed Championship Trophy Renderer
 * Models the mirror-polished chrome silver crown bowl, brushed champagne gold crescent wings,
 * faceted sapphire blue gemstones (round top medallion, center hexagonal shield, wing gems,
 * collar gems), sculpted crown wing handles, octagonal tiered pedestal with circular emblems,
 * glossy black square plinth, and dynamic 360° yaw rotation + specular sheen sweep.
 */
export interface TrophyRenderOptions {
  x: number;
  y: number; // bottom center of pedestal
  scale?: number;
  yaw?: number; // radians for 360 rotation
  sheenTime?: number;
  engraveName?: string;
  engraveYear?: string;
  showPlinth?: boolean;
  showGlow?: boolean;
}

function makeChromeGrad(ctx: CanvasRenderingContext2D, x0: number, x1: number, sheenShift: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  const s = (v: number) => Math.max(0, Math.min(1, v));
  g.addColorStop(0.0, '#64748b');
  g.addColorStop(s(0.16 + sheenShift * 0.12), '#e2e8f0');
  g.addColorStop(s(0.32 + sheenShift * 0.14), '#ffffff');
  g.addColorStop(s(0.46 + sheenShift * 0.12), '#8899b0');
  g.addColorStop(s(0.62 + sheenShift * 0.08), '#2f3d54');
  g.addColorStop(s(0.76 + sheenShift * 0.08), '#f1f5f9');
  g.addColorStop(0.9, '#cbd5e1');
  g.addColorStop(1.0, '#475569');
  return g;
}

function makeGoldGrad(ctx: CanvasRenderingContext2D, x0: number, x1: number, sheenShift: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  const s = (v: number) => Math.max(0, Math.min(1, v));
  g.addColorStop(0.0, '#8a6918');
  g.addColorStop(s(0.28 + sheenShift * 0.15), '#f5de89');
  g.addColorStop(0.5, '#d4af37');
  g.addColorStop(s(0.74 - sheenShift * 0.1), '#9c781d');
  g.addColorStop(1.0, '#f3d87a');
  return g;
}

function drawFacetedSapphire(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  shape: 'circle' | 'hex' | 'diamond',
  time: number
): void {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 0.78, 0);
    ctx.lineTo(0, r * 1.15);
    ctx.lineTo(-r * 0.78, 0);
    ctx.closePath();
  }

  const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.08, 0, 0, r * 1.1);
  grad.addColorStop(0, '#60d6ff');
  grad.addColorStop(0.32, '#007bff');
  grad.addColorStop(0.72, '#0a2b8c');
  grad.addColorStop(1, '#040e38');
  ctx.fillStyle = grad;
  ctx.fill();

  // Outer bezel shadow
  ctx.lineWidth = Math.max(1.2, r * 0.14);
  ctx.strokeStyle = '#d8e2f0';
  ctx.stroke();

  // Internal facets
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(0, 229, 255, 0.32)';
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.52, -r * 0.2);
  ctx.lineTo(0, 0);
  ctx.lineTo(-r * 0.52, -r * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  const sparkle = 0.5 + 0.5 * Math.sin(time * 2.8 + cx * 0.05);
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, -r * 0.48);
  ctx.lineTo(-r * 0.1, -r * 0.72);
  ctx.lineTo(-r * 0.18, -r * 0.12);
  ctx.closePath();
  ctx.fill();

  // Sharp glint diamond
  ctx.fillStyle = `rgba(255,255,255,${0.55 + sparkle * 0.4})`;
  ctx.beginPath();
  ctx.ellipse(-r * 0.25, -r * 0.35, r * 0.16, r * 0.07, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Lower dark facet
  ctx.fillStyle = 'rgba(2, 8, 35, 0.55)';
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, r * 0.2);
  ctx.lineTo(0, r * 0.95);
  ctx.lineTo(r * 0.7, r * 0.2);
  ctx.lineTo(0, r * 0.05);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function drawChampionshipTrophy(
  ctx: CanvasRenderingContext2D,
  opts: TrophyRenderOptions
): void {
  const {
    x,
    y,
    scale = 1,
    yaw = 0,
    sheenTime = 0,
    engraveName = '',
    engraveYear = '',
    showPlinth = true,
    showGlow = true,
  } = opts;

  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  const sheenShift = Math.sin(sheenTime * 1.15 + yaw * 0.8) * 0.7;
  // Determine which decorative face is frontmost (4-fold symmetry like the real cup)
  const faceAngle = ((yaw % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
  const frontOffset = (faceAngle > Math.PI / 4 ? faceAngle - Math.PI / 2 : faceAngle) / (Math.PI / 4); // -1..1
  const frontScaleX = Math.max(0.28, Math.cos(frontOffset * 0.72));

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ambient sapphire aura behind cup
  if (showGlow) {
    const aura = ctx.createRadialGradient(0, -175, 16, 0, -175, 170);
    aura.addColorStop(0, 'rgba(0, 229, 255, 0.26)');
    aura.addColorStop(0.5, 'rgba(0, 123, 255, 0.14)');
    aura.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -175, 170, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Glossy Black Square Plinth
  const plinthTopY = -36;
  if (showPlinth) {
    ctx.save();
    ctx.fillStyle = '#070b14';
    ctx.beginPath();
    ctx.moveTo(-98, plinthTopY + 6);
    ctx.lineTo(98, plinthTopY + 6);
    ctx.lineTo(106, 0);
    ctx.lineTo(-106, 0);
    ctx.closePath();
    ctx.fill();

    // Specular reflection on plinth front
    const pGrad = ctx.createLinearGradient(-100, plinthTopY, 100, 0);
    pGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
    pGrad.addColorStop(0.3 + sheenShift * 0.15, 'rgba(0,229,255,0.16)');
    pGrad.addColorStop(0.55, 'rgba(255,255,255,0.04)');
    pGrad.addColorStop(1, 'rgba(212,175,55,0.12)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(-98, plinthTopY + 6, 196, 30);

    // Top bevel edge
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-88, plinthTopY - 6);
    ctx.lineTo(88, plinthTopY - 6);
    ctx.lineTo(98, plinthTopY + 6);
    ctx.lineTo(-98, plinthTopY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,228,240,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Engraved champion plaque when provided
    if (engraveName) {
      ctx.fillStyle = '#131722';
      ctx.fillRect(-58, plinthTopY + 12, 116, 19);
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1;
      ctx.strokeRect(-58, plinthTopY + 12, 116, 19);
      ctx.fillStyle = '#f0d77d';
      ctx.font = '700 8px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(engraveName.toUpperCase(), 0, plinthTopY + 21);
      if (engraveYear) {
        ctx.fillStyle = '#dce4f0';
        ctx.font = '600 6.5px "JetBrains Mono", monospace';
        ctx.fillText(`CHAMPION · ${engraveYear}`, 0, plinthTopY + 28.5);
      }
    }
    ctx.restore();
  }

  const baseBottomY = showPlinth ? plinthTopY - 2 : 0;

  // 2. Octagonal Tiered Chrome & Gold Pedestal
  const chromePed = makeChromeGrad(ctx, -78, 78, sheenShift);
  const goldPed = makeGoldGrad(ctx, -70, 70, sheenShift);

  // Lower flared octagonal base
  ctx.fillStyle = chromePed;
  ctx.beginPath();
  ctx.moveTo(-80, baseBottomY);
  ctx.lineTo(80, baseBottomY);
  ctx.lineTo(66, baseBottomY - 46);
  ctx.lineTo(-66, baseBottomY - 46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Faceted bevel ridges on pedestal
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-42, baseBottomY);
  ctx.lineTo(-34, baseBottomY - 46);
  ctx.moveTo(42, baseBottomY);
  ctx.lineTo(34, baseBottomY - 46);
  ctx.stroke();

  // Side octagonal emblem silhouettes (rotating perspective)
  [-56, 56].forEach((sideX) => {
    const px = sideX + frontOffset * 12;
    ctx.save();
    ctx.translate(px, baseBottomY - 21);
    ctx.scale(0.38, 0.9);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  });

  // Central Circular Geometric Emblem on pedestal front
  const medX = frontOffset * 26;
  ctx.save();
  ctx.translate(medX, baseBottomY - 21);
  ctx.scale(frontScaleX, 1);
  ctx.fillStyle = goldPed;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = chromePed;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1228';
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  // Diagonal geometric emblem slash inside medallion
  ctx.strokeStyle = '#f0d77d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-5, 5);
  ctx.lineTo(5, -5);
  ctx.stroke();
  ctx.strokeStyle = '#dce4f0';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-5.5, -5.5, 11, 11);
  ctx.restore();

  // Stepped collar rings between pedestal and stem
  const collarY = baseBottomY - 46;
  ctx.fillStyle = chromePed;
  ctx.beginPath();
  ctx.moveTo(-58, collarY);
  ctx.lineTo(58, collarY);
  ctx.lineTo(44, collarY - 14);
  ctx.lineTo(-44, collarY - 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 3. Sculpted Stem & Sapphire Collar Gems
  const stemBot = collarY - 14;
  const stemTop = stemBot - 82;
  ctx.fillStyle = makeChromeGrad(ctx, -38, 38, sheenShift);
  ctx.beginPath();
  ctx.moveTo(-36, stemBot);
  ctx.quadraticCurveTo(-18, stemBot - 36, -24, stemTop + 14);
  ctx.lineTo(-32, stemTop);
  ctx.lineTo(32, stemTop);
  ctx.lineTo(24, stemTop + 14);
  ctx.quadraticCurveTo(18, stemBot - 36, 36, stemBot);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Gold accent bands on stem
  ctx.fillStyle = goldPed;
  ctx.fillRect(-26, stemBot - 22, 52, 6);
  ctx.fillRect(-21, stemTop + 26, 42, 5);

  // Small sapphire gems around stem collar
  [-22, 0, 22].forEach((gx) => {
    const rotGx = gx * Math.cos(frontOffset * 0.6);
    drawFacetedSapphire(ctx, rotGx, stemBot - 19, gx === 0 ? 5.8 : 4.5, 'hex', sheenTime);
  });

  // Upper ornate neck ring
  ctx.fillStyle = goldPed;
  ctx.beginPath();
  ctx.ellipse(0, stemTop + 2, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = chromePed;
  ctx.beginPath();
  ctx.ellipse(0, stemTop - 3, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Symmetrical Crown Wing Handles (Outer Sweeping Sculpted Silver & Gold)
  const bowlBot = stemTop - 4;
  const bowlTop = bowlBot - 118;
  const wingSpread = 1 + Math.abs(sinYaw) * 0.08;

  for (const dir of [-1, 1] as const) {
    ctx.save();
    ctx.scale(dir * wingSpread, 1);

    // Outer silver wing arm
    ctx.fillStyle = makeChromeGrad(ctx, 20, 118, sheenShift * dir);
    ctx.beginPath();
    ctx.moveTo(28, bowlBot - 8);
    ctx.bezierCurveTo(68, bowlBot - 16, 108, bowlBot - 52, 112, bowlTop + 14);
    ctx.lineTo(98, bowlTop - 6);
    ctx.bezierCurveTo(90, bowlTop + 20, 72, bowlTop + 42, 64, bowlBot - 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner gold crescent vane on wing
    ctx.fillStyle = makeGoldGrad(ctx, 56, 106, sheenShift);
    ctx.beginPath();
    ctx.moveTo(64, bowlBot - 38);
    ctx.quadraticCurveTo(96, bowlBot - 68, 94, bowlTop + 14);
    ctx.quadraticCurveTo(80, bowlTop + 40, 62, bowlBot - 54);
    ctx.closePath();
    ctx.fill();

    // Wing sapphire gems
    drawFacetedSapphire(ctx, 97, bowlTop + 16, 9, 'diamond', sheenTime);
    drawFacetedSapphire(ctx, 84, bowlBot - 48, 7.5, 'hex', sheenTime);

    ctx.restore();
  }

  // 5. Main Mirror-Polished Crown Bowl
  const bowlChrome = makeChromeGrad(ctx, -84, 84, sheenShift);
  ctx.fillStyle = bowlChrome;
  ctx.beginPath();
  ctx.moveTo(-28, bowlBot);
  ctx.bezierCurveTo(-68, bowlBot - 18, -88, bowlTop + 44, -84, bowlTop + 4);
  ctx.lineTo(-56, bowlTop - 16);
  ctx.lineTo(-32, bowlTop + 6);
  ctx.lineTo(0, bowlTop - 22);
  ctx.lineTo(32, bowlTop + 6);
  ctx.lineTo(56, bowlTop - 16);
  ctx.lineTo(84, bowlTop + 4);
  ctx.bezierCurveTo(88, bowlTop + 44, 68, bowlBot - 18, 28, bowlBot);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Sharp inner bevel reflections on bowl
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(-58, bowlTop + 10);
  ctx.lineTo(-38, bowlTop + 62);
  ctx.lineTo(-18, bowlBot - 16);
  ctx.lineTo(-32, bowlBot - 10);
  ctx.lineTo(-68, bowlTop + 34);
  ctx.closePath();
  ctx.fill();

  // 6. Front Crest Shield, Brushed Champagne Gold Crescent Wings & Faceted Sapphires
  ctx.save();
  ctx.translate(frontOffset * 32, 0);
  ctx.scale(frontScaleX, 1);

  // Outer sculpted chevron armor plate
  ctx.fillStyle = makeChromeGrad(ctx, -56, 56, sheenShift);
  ctx.beginPath();
  ctx.moveTo(0, bowlBot - 6);
  ctx.lineTo(-56, bowlTop + 46);
  ctx.lineTo(-42, bowlTop + 18);
  ctx.lineTo(0, bowlTop + 38);
  ctx.lineTo(42, bowlTop + 18);
  ctx.lineTo(56, bowlTop + 46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Brushed Champagne Gold crescent wings framing top medallion
  ctx.fillStyle = makeGoldGrad(ctx, -40, 40, sheenShift);
  for (const dir of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(dir * 12, bowlTop + 36);
    ctx.quadraticCurveTo(dir * 42, bowlTop + 32, dir * 32, bowlTop + 4);
    ctx.quadraticCurveTo(dir * 24, bowlTop + 22, dir * 6, bowlTop + 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#785a14';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Lower gold shield accents flanking hexagonal sapphire
    ctx.beginPath();
    ctx.moveTo(dir * 18, bowlBot - 44);
    ctx.quadraticCurveTo(dir * 40, bowlBot - 30, dir * 24, bowlBot - 16);
    ctx.quadraticCurveTo(dir * 28, bowlBot - 32, dir * 12, bowlBot - 38);
    ctx.closePath();
    ctx.fill();
  }

  // Engraved metallic filigree lines
  ctx.strokeStyle = '#dce4f0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-22, bowlTop + 56);
  ctx.lineTo(0, bowlTop + 46);
  ctx.lineTo(22, bowlTop + 56);
  ctx.stroke();

  // Top chrome ring medallion + Large Round Sapphire Gemstone
  ctx.fillStyle = chromePed;
  ctx.beginPath();
  ctx.arc(0, bowlTop + 10, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawFacetedSapphire(ctx, 0, bowlTop + 10, 14.5, 'circle', sheenTime);

  // Center Hexagonal Sapphire Gemstone
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const px = Math.cos(a) * 19;
    const py = bowlBot - 38 + Math.sin(a) * 17;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  drawFacetedSapphire(ctx, 0, bowlBot - 38, 15.5, 'hex', sheenTime + 0.7);

  ctx.restore();

  // Moving diagonal spotlight sheen flash across bowl
  const beamX = Math.sin(sheenTime * 0.9) * 110;
  ctx.save();
  const beam = ctx.createLinearGradient(beamX - 24, bowlTop - 20, beamX + 24, bowlBot);
  beam.addColorStop(0, 'rgba(255,255,255,0)');
  beam.addColorStop(0.5, 'rgba(220,245,255,0.22)');
  beam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-70, bowlTop);
  ctx.lineTo(70, bowlTop);
  ctx.lineTo(35, bowlBot);
  ctx.lineTo(-35, bowlBot);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

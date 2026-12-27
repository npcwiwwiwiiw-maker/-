import type { WeaponSpec } from '../data/types';
import { getSkinConfig, type GunSkinId } from './gunSkins';

export interface CustomRifleDrawParams {
  skinId: GunSkinId;
  weapon: WeaponSpec;
  s: number;
  recoil: number;
  boltCycle: number;
  showScopeGlint: boolean;
  glintIntensity: number;
  time: number;
  holdingBreath?: boolean;
  reloading?: boolean;
}

/**
 * Renders the reworked AETHER-X9 futuristic sniper rifle silhouette inside the
 * local fighter grip coordinate frame (translated to grip, rotated to aimAngle,
 * mirrored by facing, recoil-offset). Supports all 5 skins, their SVG overlays,
 * dynamic core filament, bolt cycle, scope glint, and Q/E Overcharge glow.
 */
export function drawCustomRifleSkin(
  ctx: CanvasRenderingContext2D,
  params: CustomRifleDrawParams
): { brakeX: number } {
  const {
    skinId,
    weapon,
    s,
    boltCycle,
    showScopeGlint,
    glintIntensity,
    time,
    holdingBreath = false,
  } = params;

  const cfg = getSkinConfig(skinId);
  const resolvedId = cfg.id;
  const barrelLen = weapon.barrelLength * s * 0.88;
  const brakeX = 22 * s + barrelLen - 4 * s;
  const u = s * 0.132;
  const baseMidX = 658;
  const handguardSvgStart = 644;
  const frontScale = Math.max(0.75, (brakeX - (handguardSvgStart - 385) * u) / ((1062 - handguardSvgStart) * u));

  const mx = (svgX: number) => {
    if (svgX <= baseMidX) return (svgX - 385) * u;
    return (baseMidX - 385) * u + (svgX - baseMidX) * u * frontScale;
  };
  const my = (svgY: number) => (svgY - 232) * u;

  const overPulse = holdingBreath
    ? 0.92 + 0.14 * Math.sin(time * 22)
    : 0.78 + 0.22 * Math.sin(time * 3.8);

  // Back ambient aura (stronger during Q/E Overcharge)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const auraR = (holdingBreath ? 58 : 38) * s;
  const aura = ctx.createRadialGradient(mx(535), my(223), 2 * s, mx(535), my(223), auraR);
  aura.addColorStop(
    0,
    holdingBreath ? `rgba(${cfg.accentRgb}, 0.56)` : `rgba(${cfg.accentRgb}, 0.22)`
  );
  aura.addColorStop(0.55, `rgba(${cfg.accentRgb}, ${holdingBreath ? 0.24 : 0.08})`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(mx(620), my(223), auraR * 1.45, auraR * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const chassisGrad = ctx.createLinearGradient(0, my(175), 0, my(350));
  chassisGrad.addColorStop(0, cfg.chassis[0]);
  chassisGrad.addColorStop(0.28, cfg.chassis[1]);
  chassisGrad.addColorStop(0.7, cfg.chassis[2]);
  chassisGrad.addColorStop(1, cfg.chassis[3]);

  const darkGrad = ctx.createLinearGradient(0, my(175), 0, my(385));
  darkGrad.addColorStop(0, cfg.dark[0]);
  darkGrad.addColorStop(0.5, cfg.dark[1]);
  darkGrad.addColorStop(1, cfg.dark[2]);

  const metalGrad = ctx.createLinearGradient(0, my(100), 0, my(240));
  metalGrad.addColorStop(0, cfg.metal[0]);
  metalGrad.addColorStop(0.28, cfg.metal[1]);
  metalGrad.addColorStop(0.58, cfg.metal[2]);
  metalGrad.addColorStop(1, cfg.metal[3]);

  const rimOutline = resolvedId === 'sakura' || resolvedId === 'cryo' ? '#1e293b' : '#060910';

  // =========================================================================
  // 1. HEAVY FLUTED BARREL & 3-PORT MUZZLE BRAKE
  // =========================================================================
  ctx.fillStyle = metalGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1.15 * s;
  ctx.beginPath();
  ctx.moveTo(mx(935), my(204));
  ctx.lineTo(mx(1064), my(206));
  ctx.lineTo(mx(1064), my(227));
  ctx.lineTo(mx(935), my(229));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Contoured gas block
  ctx.fillStyle = darkGrad;
  ctx.beginPath();
  ctx.roundRect(mx(945), my(196), mx(982) - mx(945), my(238) - my(196), 2.5 * s);
  ctx.fill();
  ctx.stroke();

  // Glowing barrel flute
  ctx.fillStyle = '#06090f';
  ctx.fillRect(mx(988), my(212.5), mx(1056) - mx(988), my(220.5) - my(212.5));
  ctx.strokeStyle = cfg.accent;
  ctx.lineWidth = 1.3 * s;
  ctx.beginPath();
  ctx.moveTo(mx(990), my(216.5));
  ctx.lineTo(mx(1054), my(216.5));
  ctx.stroke();

  // Sculpted Multi-Port Muzzle Brake
  ctx.fillStyle = chassisGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(mx(1062), my(202));
  ctx.quadraticCurveTo(mx(1105), my(197), mx(1138), my(198));
  ctx.quadraticCurveTo(mx(1156), my(201), mx(1158), my(216.5));
  ctx.quadraticCurveTo(mx(1156), my(232), mx(1138), my(235));
  ctx.quadraticCurveTo(mx(1105), my(236), mx(1062), my(231));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3 glowing exhaust ports + tip plasma aperture
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ports = [1078, 1100, 1122];
  ports.forEach((px, idx) => {
    ctx.fillStyle = idx === 2 ? '#ffffff' : cfg.accent;
    ctx.globalAlpha = holdingBreath ? 0.98 : 0.85;
    ctx.beginPath();
    ctx.moveTo(mx(px), my(207));
    ctx.lineTo(mx(px + 11), my(207));
    ctx.lineTo(mx(px + 5), my(226));
    ctx.lineTo(mx(px - 6), my(226));
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(mx(1156), my(216.5), 1.4 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // =========================================================================
  // 2. TAPERED VENTILATED HANDGUARD & FOLDED TACTICAL BIPOD
  // =========================================================================
  // Folded bipod under handguard
  ctx.fillStyle = metalGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath();
  ctx.moveTo(mx(892), my(254));
  ctx.quadraticCurveTo(mx(810), my(270), mx(724), my(274));
  ctx.lineTo(mx(722), my(262));
  ctx.quadraticCurveTo(mx(810), my(256), mx(888), my(248));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Handguard main body
  ctx.fillStyle = chassisGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(mx(644), my(184));
  ctx.quadraticCurveTo(mx(790), my(182), mx(926), my(191));
  ctx.quadraticCurveTo(mx(956), my(197), mx(954), my(218));
  ctx.quadraticCurveTo(mx(951), my(243), mx(912), my(249));
  ctx.quadraticCurveTo(mx(780), my(258), mx(644), my(260));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top rail
  ctx.fillStyle = darkGrad;
  ctx.beginPath();
  ctx.moveTo(mx(650), my(182));
  ctx.lineTo(mx(922), my(189));
  ctx.lineTo(mx(908), my(203));
  ctx.lineTo(mx(650), my(202));
  ctx.closePath();
  ctx.fill();

  // Side recessed slot + 6 glowing cooling vents
  ctx.fillStyle = '#060a12';
  ctx.beginPath();
  ctx.roundRect(mx(666), my(208), mx(920) - mx(666), my(236) - my(208), 2 * s);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const vx = 682 + i * 36;
    ctx.fillStyle = i === 5 ? '#ffffff' : cfg.accent;
    ctx.globalAlpha = overPulse * (0.82 + i * 0.03);
    ctx.beginPath();
    ctx.moveTo(mx(vx), my(212));
    ctx.lineTo(mx(vx + 16), my(212));
    ctx.lineTo(mx(vx + 8), my(230));
    ctx.lineTo(mx(vx - 8), my(230));
    ctx.closePath();
    ctx.fill();
  }
  // Flowing lower energy conduit
  ctx.strokeStyle = cfg.accent;
  ctx.lineWidth = (holdingBreath ? 2.1 : 1.4) * s;
  ctx.globalAlpha = holdingBreath ? 0.96 : 0.72;
  ctx.beginPath();
  ctx.moveTo(mx(648), my(245));
  ctx.quadraticCurveTo(mx(785), my(243), mx(922), my(236));
  ctx.stroke();
  ctx.restore();

  // =========================================================================
  // 3. CURVED FUTURISTIC MAGAZINE WITH SEGMENTED ENERGY GAUGE
  // =========================================================================
  ctx.fillStyle = darkGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1.15 * s;
  ctx.beginPath();
  ctx.moveTo(mx(502), my(262));
  ctx.lineTo(mx(580), my(260));
  ctx.quadraticCurveTo(mx(588), my(325), mx(594), my(374));
  ctx.quadraticCurveTo(mx(552), my(388), mx(503), my(380));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mag gauge slot + 4 glowing cells
  ctx.fillStyle = '#050910';
  ctx.fillRect(mx(537), my(282), mx(556) - mx(537), my(360) - my(282));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const gy = 288 + i * 17;
    ctx.fillStyle = i === 3 ? '#ffffff' : cfg.accent;
    ctx.globalAlpha = overPulse;
    ctx.fillRect(mx(540 + i * 1.4), my(gy), mx(551) - mx(540), my(gy + 12) - my(gy));
  }
  ctx.restore();

  // =========================================================================
  // 4. CONTOURED PISTOL GRIP & TRIGGER GUARD
  // =========================================================================
  ctx.fillStyle = chassisGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  ctx.moveTo(mx(416), my(266));
  ctx.quadraticCurveTo(mx(432), my(310), mx(454), my(312));
  ctx.quadraticCurveTo(mx(482), my(312), mx(498), my(264));
  ctx.lineTo(mx(486), my(264));
  ctx.quadraticCurveTo(mx(475), my(298), mx(453), my(299));
  ctx.quadraticCurveTo(mx(436), my(298), mx(426), my(266));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pistol grip body
  ctx.fillStyle = darkGrad;
  ctx.beginPath();
  ctx.moveTo(mx(372), my(258));
  ctx.lineTo(mx(420), my(268));
  ctx.quadraticCurveTo(mx(402), my(315), mx(403), my(372));
  ctx.quadraticCurveTo(mx(375), my(388), mx(335), my(380));
  ctx.quadraticCurveTo(mx(348), my(315), mx(372), my(258));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // =========================================================================
  // 5. SKELETAL ERGONOMIC STOCK & CHEEK REST
  // =========================================================================
  ctx.fillStyle = chassisGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  // Outer stock contour
  ctx.moveTo(mx(94), my(216));
  ctx.quadraticCurveTo(mx(220), my(194), mx(376), my(206));
  ctx.lineTo(mx(372), my(266));
  ctx.quadraticCurveTo(mx(310), my(286), mx(274), my(328));
  ctx.quadraticCurveTo(mx(190), my(354), mx(90), my(342));
  ctx.quadraticCurveTo(mx(82), my(280), mx(94), my(216));
  ctx.closePath();
  // Inner thumbhole cutout (even-odd)
  ctx.moveTo(mx(130), my(258));
  ctx.quadraticCurveTo(mx(210), my(250), mx(276), my(258));
  ctx.quadraticCurveTo(mx(264), my(306), mx(222), my(316));
  ctx.quadraticCurveTo(mx(152), my(324), mx(130), my(316));
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.stroke();

  // Raised cheek rest & shoulder buttpad
  ctx.fillStyle = darkGrad;
  ctx.beginPath();
  ctx.roundRect(mx(118), my(192), mx(288) - mx(118), my(226) - my(192), 3 * s);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(mx(74), my(216), mx(98) - mx(74), my(344) - my(216), 2 * s);
  ctx.fill();
  ctx.stroke();

  // Inner stock cutout accent glow
  ctx.strokeStyle = cfg.accent;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(mx(138), my(260));
  ctx.quadraticCurveTo(mx(204), my(257), mx(270), my(262));
  ctx.stroke();

  // =========================================================================
  // 6. SCULPTED RECEIVER & PLASMA ENERGY CORE CHAMBER
  // =========================================================================
  ctx.fillStyle = chassisGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(mx(372), my(198));
  ctx.quadraticCurveTo(mx(415), my(178), mx(474), my(177));
  ctx.lineTo(mx(648), my(179));
  ctx.quadraticCurveTo(mx(658), my(182), mx(658), my(198));
  ctx.lineTo(mx(656), my(258));
  ctx.quadraticCurveTo(mx(652), my(269), mx(636), my(269));
  ctx.lineTo(mx(416), my(270));
  ctx.quadraticCurveTo(mx(378), my(268), mx(368), my(258));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top armored plate
  ctx.fillStyle = darkGrad;
  ctx.beginPath();
  ctx.moveTo(mx(388), my(190));
  ctx.quadraticCurveTo(mx(445), my(180), mx(498), my(180));
  ctx.lineTo(mx(646), my(182));
  ctx.lineTo(mx(642), my(196));
  ctx.lineTo(mx(388), my(206));
  ctx.closePath();
  ctx.fill();

  // Energy Core Chamber housing
  ctx.fillStyle = '#040812';
  ctx.strokeStyle = cfg.accent;
  ctx.lineWidth = 1.25 * s;
  ctx.beginPath();
  ctx.roundRect(mx(460), my(200), mx(594) - mx(460), my(247) - my(200), 4.2 * s);
  ctx.fill();
  ctx.stroke();

  // Glowing Energy Core Plasma + dynamic jagged filament
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const coreGrad = ctx.createRadialGradient(
    mx(526),
    my(223),
    1 * s,
    mx(526),
    my(223),
    (holdingBreath ? 14 : 10) * s
  );
  coreGrad.addColorStop(0, cfg.core[0]);
  coreGrad.addColorStop(0.35, cfg.core[1]);
  coreGrad.addColorStop(0.75, cfg.core[2]);
  coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreGrad;
  ctx.globalAlpha = overPulse;
  ctx.beginPath();
  ctx.ellipse(mx(526), my(223), (mx(584) - mx(468)) * 0.52, (holdingBreath ? 4.4 : 3.2) * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Containment ribs over energy core
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = darkGrad;
  for (const rx of [494, 524, 554]) {
    ctx.fillRect(mx(rx), my(200), mx(rx + 9) - mx(rx), my(247) - my(200));
  }

  // Animated jagged filament inside chamber
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = (holdingBreath ? 1.85 : 1.25) * s;
  ctx.beginPath();
  ctx.moveTo(mx(472), my(223));
  const amp = holdingBreath ? 11.5 : 5.5;
  const freq = holdingBreath ? 42 : 16;
  for (let i = 1; i < 6; i++) {
    const fx = 472 + (108 / 6) * i;
    const fy = 223 + Math.sin(time * freq + i * 2.3) * amp;
    ctx.lineTo(mx(fx), my(fy));
  }
  ctx.lineTo(mx(580), my(223));
  ctx.stroke();
  ctx.restore();

  // Bolt cycle visual indicator on upper receiver
  const boltSlide = Math.sin(boltCycle * Math.PI) * 9 * s;
  ctx.fillStyle = cfg.metal[1];
  ctx.beginPath();
  ctx.arc(mx(432) - boltSlide, my(194), 2.1 * s, 0, Math.PI * 2);
  ctx.fill();

  // =========================================================================
  // 7. SLEEK SNIPER OPTIC SCOPE & CANTILEVERED MOUNTS
  // =========================================================================
  ctx.fillStyle = darkGrad;
  ctx.fillRect(mx(410), my(172), mx(624) - mx(410), my(180) - my(172));
  ctx.fillStyle = chassisGrad;
  ctx.fillRect(mx(456), my(148), mx(478) - mx(456), my(174) - my(148));
  ctx.fillRect(mx(562), my(148), mx(584) - mx(562), my(174) - my(148));

  // Main tube & ocular / objective bells
  ctx.fillStyle = metalGrad;
  ctx.strokeStyle = rimOutline;
  ctx.lineWidth = 1.05 * s;
  ctx.fillRect(mx(434), my(114), mx(598) - mx(434), my(140) - my(114));
  ctx.strokeRect(mx(434), my(114), mx(598) - mx(434), my(140) - my(114));

  ctx.beginPath();
  ctx.moveTo(mx(382), my(106));
  ctx.lineTo(mx(436), my(112));
  ctx.lineTo(mx(436), my(142));
  ctx.lineTo(mx(382), my(148));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(mx(596), my(112));
  ctx.lineTo(mx(674), my(98));
  ctx.lineTo(mx(668), my(156));
  ctx.lineTo(mx(596), my(142));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Turret + rings + status indicator line
  ctx.fillStyle = chassisGrad;
  ctx.fillRect(mx(508), my(98), mx(535) - mx(508), my(114) - my(98));
  ctx.fillStyle = darkGrad;
  ctx.fillRect(mx(456), my(108), mx(478) - mx(456), my(146) - my(108));
  ctx.fillRect(mx(562), my(108), mx(584) - mx(562), my(146) - my(108));

  ctx.fillStyle = cfg.lens[1];
  ctx.fillRect(mx(668), my(103), 2.3 * s, my(151) - my(103));
  ctx.strokeStyle = cfg.accent;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(mx(612), my(126));
  ctx.lineTo(mx(650), my(124));
  ctx.stroke();

  // =========================================================================
  // 8. UNIQUE SKIN OVERLAYS (PLASMA / LAVA / SAKURA / VOID / CRYO)
  // =========================================================================
  ctx.save();
  if (resolvedId === 'plasma') {
    ctx.strokeStyle = cfg.accent;
    ctx.lineWidth = 1.0 * s;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(mx(184), my(212));
    ctx.lineTo(mx(242), my(212));
    ctx.lineTo(mx(254), my(220));
    ctx.moveTo(mx(412), my(192));
    ctx.lineTo(mx(456), my(192));
    ctx.lineTo(mx(466), my(198));
    ctx.moveTo(mx(676), my(194));
    ctx.lineTo(mx(748), my(194));
    ctx.lineTo(mx(760), my(201));
    ctx.lineTo(mx(840), my(201));
    ctx.stroke();
  } else if (resolvedId === 'lava') {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ff5500';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(mx(122), my(234));
    ctx.lineTo(mx(188), my(232));
    ctx.lineTo(mx(254), my(236));
    ctx.moveTo(mx(384), my(214));
    ctx.lineTo(mx(452), my(212));
    ctx.moveTo(mx(596), my(208));
    ctx.lineTo(mx(654), my(206));
    ctx.moveTo(mx(684), my(194));
    ctx.lineTo(mx(784), my(196));
    ctx.lineTo(mx(888), my(198));
    ctx.stroke();
    ctx.strokeStyle = '#ffee55';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.moveTo(mx(464), my(202));
    ctx.lineTo(mx(496), my(190));
    ctx.lineTo(mx(532), my(198));
    ctx.lineTo(mx(584), my(202));
    ctx.stroke();
  } else if (resolvedId === 'sakura') {
    ctx.strokeStyle = '#e8b96a';
    ctx.lineWidth = 1.45 * s;
    ctx.beginPath();
    ctx.moveTo(mx(142), my(222));
    ctx.quadraticCurveTo(mx(198), my(204), mx(282), my(216));
    ctx.moveTo(mx(382), my(226));
    ctx.quadraticCurveTo(mx(418), my(202), mx(446), my(226));
    ctx.moveTo(mx(664), my(196));
    ctx.quadraticCurveTo(mx(790), my(182), mx(916), my(196));
    ctx.stroke();

    // 3 sculpted 5-petal sakura blossoms (stock, receiver, handguard)
    const blossoms = [
      { bx: mx(210), by: my(214), r: 3.1 * s },
      { bx: mx(422), by: my(224), r: 3.8 * s },
      { bx: mx(744), by: my(198), r: 3.4 * s },
    ];
    for (const b of blossoms) {
      for (let pIdx = 0; pIdx < 5; pIdx++) {
        const a = (pIdx * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.fillStyle = pIdx % 2 === 0 ? '#ffb7dc' : '#ff66b2';
        ctx.beginPath();
        ctx.ellipse(
          b.bx + Math.cos(a) * b.r * 0.65,
          b.by + Math.sin(a) * b.r * 0.65,
          b.r * 0.62,
          b.r * 0.36,
          a,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = '#fff0c2';
      ctx.beginPath();
      ctx.arc(b.bx, b.by, b.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (resolvedId === 'void') {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 1.25 * s;
    ctx.setLineDash([4 * s, 2.5 * s]);
    ctx.beginPath();
    ctx.ellipse(mx(526), my(223), 10.5 * s, 4.4 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Cyber runes
    ctx.beginPath();
    ctx.moveTo(mx(392), my(212));
    ctx.lineTo(mx(404), my(204));
    ctx.lineTo(mx(404), my(222));
    ctx.lineTo(mx(416), my(214));
    ctx.moveTo(mx(678), my(196));
    ctx.lineTo(mx(696), my(189));
    ctx.lineTo(mx(690), my(202));
    ctx.lineTo(mx(714), my(194));
    ctx.moveTo(mx(156), my(218));
    ctx.lineTo(mx(176), my(212));
    ctx.lineTo(mx(170), my(225));
    ctx.lineTo(mx(194), my(218));
    ctx.stroke();

    // Live crackling Void lightning arc across handguard
    if (holdingBreath || Math.sin(time * 19) > 0.2) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (holdingBreath ? 1.4 : 0.9) * s;
      ctx.beginPath();
      ctx.moveTo(mx(526), my(223));
      for (let i = 1; i <= 5; i++) {
        const lx = 526 + (i / 5) * 560;
        const ly = 219 + Math.sin(time * 47 + i * 7.1) * (holdingBreath ? 14 : 7);
        ctx.lineTo(mx(lx), my(ly));
      }
      ctx.stroke();
    }
  } else if (resolvedId === 'cryo') {
    // Protruding sharp crystalline ice shards atop scope, handguard, stock, muzzle
    ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.85 * s;
    const clusters: Array<[number, number, number, number, number, number]> = [
      [526, 98, 542, 72, 560, 100],
      [716, 184, 744, 154, 770, 186],
      [848, 188, 874, 162, 886, 188],
      [148, 198, 166, 174, 180, 196],
      [1096, 198, 1118, 176, 1126, 198],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of clusters) {
      ctx.beginPath();
      ctx.moveTo(mx(x1), my(y1));
      ctx.lineTo(mx(x2), my(y2));
      ctx.lineTo(mx(x3), my(y3));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Frost fracture lines
    ctx.beginPath();
    ctx.moveTo(mx(384), my(220));
    ctx.lineTo(mx(408), my(214));
    ctx.lineTo(mx(424), my(226));
    ctx.lineTo(mx(444), my(218));
    ctx.moveTo(mx(684), my(200));
    ctx.lineTo(mx(716), my(195));
    ctx.lineTo(mx(734), my(205));
    ctx.lineTo(mx(774), my(198));
    ctx.stroke();
  }
  ctx.restore();

  // =========================================================================
  // 9. SCOPE GLINT / OVERCHARGE LENS FLARE
  // =========================================================================
  if (showScopeGlint || holdingBreath) {
    const gi = Math.max(0.45, glintIntensity) * (holdingBreath ? 1.35 : 1);
    const flarePulse = (0.85 + 0.2 * Math.sin(time * 22)) * gi;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(mx(674), my(126));
    const r = 18 * s * flarePulse;
    const gg = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
    gg.addColorStop(0, '#ffffff');
    gg.addColorStop(0.32, cfg.accent);
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(-r * 1.35, 0);
    ctx.lineTo(r * 1.35, 0);
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(0, r * 0.65);
    ctx.stroke();
    ctx.restore();
  }

  return { brakeX };
}

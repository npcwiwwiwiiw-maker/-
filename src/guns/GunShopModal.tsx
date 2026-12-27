import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crosshair,
  Flame,
  Lock,
  Move3d,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { audioEngine } from '../audio/sound';
import { WEAPON_BY_ID } from '../data/catalog';
import type { WeaponId } from '../data/types';
import { GUN_SKIN_ORDER, SKIN_CONFIG, migrateGunSkinId, type GunSkinId } from './gunSkins';
import { equipSkin, unlockSkin } from './shotsEconomy';

interface GunShopModalProps {
  open: boolean;
  shots: number;
  unlockedSkins: GunSkinId[];
  equippedSkinId: GunSkinId;
  weaponId: WeaponId;
  onClose: () => void;
  onNotice?: (message: string) => void;
}

interface ArmoryParticle {
  kind: 'petal' | 'shard' | 'snowflake' | 'mist' | 'smoke' | 'ember' | 'spark';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot?: number;
  vrot?: number;
  size: number;
  color: string;
  life: number;
  decay: number;
}

interface ArmoryShockwave {
  x: number;
  y: number;
  rx: number;
  ry: number;
  alpha: number;
  speed: number;
  color: string;
}

const MAX_ARMORY_PARTICLES = 75;

export function GunShopModal({
  open,
  shots,
  unlockedSkins,
  equippedSkinId,
  weaponId,
  onClose,
  onNotice,
}: GunShopModalProps) {
  const [previewSkinId, setPreviewSkinId] = useState<GunSkinId>(() =>
    migrateGunSkinId(equippedSkinId)
  );
  const [overcharge, setOvercharge] = useState(false);
  const [tiltEnabled, setTiltEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [recoiling, setRecoiling] = useState(false);
  const [sweepKey, setSweepKey] = useState(0);
  const [sweepVisible, setSweepVisible] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rigRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const filamentRef = useRef<SVGPathElement | null>(null);

  const runtimeRef = useRef({
    skinId: previewSkinId,
    overcharge: false,
    tiltEnabled: true,
    soundEnabled: true,
    isFiring: false,
    beamAlpha: 0,
    targetRotX: 0,
    targetRotY: 0,
    curRotX: 0,
    curRotY: 0,
    particles: [] as ArmoryParticle[],
    shockwaves: [] as ArmoryShockwave[],
  });

  // Sync preview skin when modal opens
  useEffect(() => {
    if (open) {
      const migrated = migrateGunSkinId(equippedSkinId);
      setPreviewSkinId(migrated);
      runtimeRef.current.skinId = migrated;
      runtimeRef.current.particles.length = 0;
      runtimeRef.current.shockwaves.length = 0;
      runtimeRef.current.beamAlpha = 0;
      runtimeRef.current.curRotX = 0;
      runtimeRef.current.curRotY = 0;
      runtimeRef.current.targetRotX = 0;
      runtimeRef.current.targetRotY = 0;
    }
  }, [open, equippedSkinId]);

  useEffect(() => {
    runtimeRef.current.skinId = previewSkinId;
    runtimeRef.current.particles.length = 0;
  }, [previewSkinId]);

  useEffect(() => {
    if (sweepKey <= 0) return;
    setSweepVisible(true);
    const t = window.setTimeout(() => setSweepVisible(false), 430);
    return () => window.clearTimeout(t);
  }, [sweepKey]);

  useEffect(() => {
    runtimeRef.current.overcharge = overcharge;
  }, [overcharge]);

  useEffect(() => {
    runtimeRef.current.tiltEnabled = tiltEnabled;
  }, [tiltEnabled]);

  useEffect(() => {
    runtimeRef.current.soundEnabled = soundEnabled;
  }, [soundEnabled]);

  const svgToStage = useCallback((svgX: number, svgY: number) => {
    const svg = svgRef.current;
    const stage = stageRef.current;
    if (!svg || !stage) return { x: 640, y: 360 };
    const sr = svg.getBoundingClientRect();
    const cr = stage.getBoundingClientRect();
    return {
      x: sr.left - cr.left + (svgX / 1200) * sr.width,
      y: sr.top - cr.top + (svgY / 450) * sr.height,
    };
  }, []);

  const firePreviewWeapon = useCallback(() => {
    const rt = runtimeRef.current;
    if (rt.isFiring) return;
    rt.isFiring = true;

    if (rt.soundEnabled) {
      audioEngine.playArmoryTestShot(rt.skinId, rt.overcharge);
    }

    window.setTimeout(() => {
      const s = SKIN_CONFIG[rt.skinId];
      rt.beamAlpha = rt.overcharge ? 1.35 : 1.0;
      setRecoiling(true);

      const muzzle = svgToStage(1158, 216);
      rt.shockwaves.push({
        x: muzzle.x,
        y: muzzle.y,
        rx: 5,
        ry: 14,
        alpha: 0.95,
        speed: 7,
        color: s.accent,
      });
      if (rt.overcharge) {
        rt.shockwaves.push({
          x: muzzle.x + 26,
          y: muzzle.y,
          rx: 3,
          ry: 10,
          alpha: 0.85,
          speed: 10,
          color: '#ffffff',
        });
      }

      const burstCount = rt.overcharge ? 42 : 26;
      for (let i = 0; i < burstCount; i++) {
        if (rt.particles.length >= MAX_ARMORY_PARTICLES) rt.particles.shift();
        const ang = (Math.random() - 0.5) * 1.1;
        const spd = 4 + Math.random() * (rt.overcharge ? 15 : 10);
        let kind: ArmoryParticle['kind'] = 'spark';
        if (rt.skinId === 'sakura' && i % 2 === 0) kind = 'petal';
        if (rt.skinId === 'cryo' && i % 2 === 0) kind = 'shard';
        rt.particles.push({
          kind,
          x: muzzle.x,
          y: muzzle.y + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.25,
          size: kind === 'spark' ? 2 + Math.random() * 2.8 : 5.5 + Math.random() * 5.5,
          color: s.beamColors[i % s.beamColors.length],
          life: 1,
          decay: 0.022 + Math.random() * 0.02,
        });
      }

      // Cooling vent mist from handguard
      for (let i = 0; i < 9; i++) {
        if (rt.particles.length >= MAX_ARMORY_PARTICLES) rt.particles.shift();
        const vp = svgToStage(685 + Math.random() * 195, 220);
        rt.particles.push({
          kind: 'mist',
          x: vp.x,
          y: vp.y,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -(1.0 + Math.random() * 1.5),
          size: 11 + Math.random() * 12,
          color: s.accent,
          life: 0.85,
          decay: 0.02,
        });
      }

      window.setTimeout(() => setRecoiling(false), 95);
      window.setTimeout(() => {
        rt.isFiring = false;
      }, 360);
    }, 75);
  }, [svgToStage]);

  // Space to Test Fire, Escape to close while modal is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        firePreviewWeapon();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, firePreviewWeapon, onClose]);

  // 60fps Showcase Canvas & 3D Tilt + Energy Filament loop (only active when modal is open)
  useEffect(() => {
    if (!open) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = stage.clientWidth || 1200;
    let height = stage.clientHeight || 700;
    let frameCount = 0;

    const resize = () => {
      width = stage.clientWidth || window.innerWidth;
      height = stage.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawLightning = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      lw: number,
      displace: number
    ) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const segs = 9;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * displace * 0.35;
        const py = y1 + (y2 - y1) * t + (Math.random() - 0.5) * displace;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const spawnAmbient = () => {
      const rt = runtimeRef.current;
      if (rt.particles.length >= MAX_ARMORY_PARTICLES) return;
      const key = rt.skinId;
      const anchors = [
        { x: 526, y: 223 },
        { x: 780, y: 220 },
        { x: 920, y: 218 },
        { x: 1120, y: 216 },
      ];
      const pick = anchors[Math.floor(Math.random() * anchors.length)];
      const pos = svgToStage(
        pick.x + (Math.random() - 0.5) * 140,
        pick.y + (Math.random() - 0.5) * 44
      );

      if (key === 'sakura') {
        rt.particles.push({
          kind: Math.random() < 0.72 ? 'petal' : 'spark',
          x: pos.x + (Math.random() - 0.5) * 140,
          y: pos.y - 36 + (Math.random() - 0.5) * 80,
          vx: 0.4 + Math.random() * 0.9,
          vy: 0.35 + Math.random() * 0.7,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.08,
          size: 5 + Math.random() * 5,
          color: Math.random() < 0.65 ? '#ff85c0' : '#ffd6eb',
          life: 1,
          decay: 0.009 + Math.random() * 0.007,
        });
      } else if (key === 'lava') {
        const isSmoke = Math.random() < 0.28;
        rt.particles.push({
          kind: isSmoke ? 'smoke' : 'ember',
          x: pos.x,
          y: pos.y + 10,
          vx: (Math.random() - 0.5) * 1.1,
          vy: -(0.9 + Math.random() * 1.8),
          size: isSmoke ? 13 + Math.random() * 14 : 1.6 + Math.random() * 2.6,
          color: Math.random() < 0.5 ? '#ff5500' : '#ffee55',
          life: 1,
          decay: isSmoke ? 0.011 : 0.016 + Math.random() * 0.014,
        });
      } else if (key === 'cryo') {
        const isMist = Math.random() < 0.35;
        rt.particles.push({
          kind: isMist ? 'mist' : 'snowflake',
          x: pos.x,
          y: pos.y,
          vx: (Math.random() - 0.5) * 0.6,
          vy: isMist ? 0.3 + Math.random() * 0.5 : 0.2 + Math.random() * 0.6,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.04,
          size: isMist ? 14 + Math.random() * 14 : 2.6 + Math.random() * 3.2,
          color: '#cffafe',
          life: 1,
          decay: 0.01 + Math.random() * 0.008,
        });
      } else {
        rt.particles.push({
          kind: 'spark',
          x: pos.x,
          y: pos.y,
          vx: (Math.random() - 0.35) * 1.2,
          vy: -(0.3 + Math.random() * 1.1),
          size: 1.4 + Math.random() * 2.3,
          color: SKIN_CONFIG[key].accent,
          life: 1,
          decay: 0.015 + Math.random() * 0.014,
        });
      }
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      frameCount++;
      const rt = runtimeRef.current;

      // 1. Smooth 3D perspective tilt
      if (rt.tiltEnabled) {
        rt.curRotX += (rt.targetRotX - rt.curRotX) * 0.08;
        rt.curRotY += (rt.targetRotY - rt.curRotY) * 0.08;
      } else {
        rt.curRotX += (0 - rt.curRotX) * 0.08;
        rt.curRotY += (0 - rt.curRotY) * 0.08;
      }
      if (rigRef.current) {
        rigRef.current.style.transform = `rotateX(${rt.curRotX.toFixed(2)}deg) rotateY(${rt.curRotY.toFixed(2)}deg)`;
      }

      // 2. Jagged animated energy filament inside receiver chamber
      if (filamentRef.current && frameCount % (rt.overcharge ? 2 : 5) === 0) {
        const amp = rt.overcharge ? 11 : 6;
        let d = 'M 474 223';
        for (let i = 1; i < 6; i++) {
          const px = 474 + (104 / 6) * i;
          const py = 223 + (Math.random() - 0.5) * amp * 2;
          d += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
        }
        filamentRef.current.setAttribute('d', d + ' L 578 223');
      }

      // 3. Clear & spawn ambient VFX
      ctx.clearRect(0, 0, width, height);
      const rate = rt.overcharge ? 0.62 : 0.3;
      if (Math.random() < rate) spawnAmbient();

      // Void real-time crackling lightning across chassis
      if (
        rt.skinId === 'void' &&
        Math.random() < (rt.overcharge ? 0.52 : 0.25)
      ) {
        const p1 = svgToStage(
          480 + Math.random() * 240,
          220 + (Math.random() - 0.5) * 30
        );
        const p2 = svgToStage(
          740 + Math.random() * 380,
          216 + (Math.random() - 0.5) * 26
        );
        drawLightning(p1.x, p1.y, p2.x, p2.y, '#e879f9', 1.9, 22);
        drawLightning(p1.x, p1.y, p2.x, p2.y, '#ffffff', 0.95, 14);
      }

      // 4. Test-Fire Beam & Flash
      if (rt.beamAlpha > 0.02) {
        const muzzle = svgToStage(1158, 216);
        const beamLen = Math.max(width - muzzle.x + 120, 420);
        const s = SKIN_CONFIG[rt.skinId];
        const a = Math.min(1, rt.beamAlpha);
        const thick = rt.overcharge ? 44 : 28;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createLinearGradient(
          muzzle.x,
          muzzle.y - thick,
          muzzle.x,
          muzzle.y + thick
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.5, s.beamColors[2]);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.85 * a;
        ctx.fillStyle = grad;
        ctx.fillRect(muzzle.x, muzzle.y - thick * a, beamLen, thick * 2 * a);

        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(
          muzzle.x,
          muzzle.y - (rt.overcharge ? 8 : 4.5) * a,
          beamLen,
          (rt.overcharge ? 16 : 9) * a
        );

        if (rt.skinId === 'void') {
          drawLightning(
            muzzle.x,
            muzzle.y,
            muzzle.x + beamLen,
            muzzle.y,
            '#ffffff',
            2.4,
            32
          );
        }

        const flash = ctx.createRadialGradient(
          muzzle.x,
          muzzle.y,
          2,
          muzzle.x,
          muzzle.y,
          78 * a
        );
        flash.addColorStop(0, '#ffffff');
        flash.addColorStop(0.4, s.accent);
        flash.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = flash;
        ctx.beginPath();
        ctx.arc(muzzle.x, muzzle.y, 78 * a, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        rt.beamAlpha *= 0.84;
      }

      // 5. Shockwaves
      for (let i = rt.shockwaves.length - 1; i >= 0; i--) {
        const sw = rt.shockwaves[i];
        sw.rx += sw.speed * 0.45;
        sw.ry += sw.speed * 1.1;
        sw.alpha *= 0.88;
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.alpha;
        ctx.lineWidth = 2.4 * sw.alpha;
        ctx.beginPath();
        ctx.ellipse(sw.x, sw.y, sw.rx, sw.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (sw.alpha < 0.03) rt.shockwaves.splice(i, 1);
      }

      // 6. Particles
      for (let i = rt.particles.length - 1; i >= 0; i--) {
        const p = rt.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.rot !== undefined && p.vrot !== undefined) p.rot += p.vrot;
        p.life -= p.decay;
        if (p.life <= 0) {
          rt.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        if (p.kind === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot || 0);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'shard') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot || 0);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.45, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.45, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'snowflake') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot || 0);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.1;
          for (let k = 0; k < 3; k++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(-p.size, 0);
            ctx.lineTo(p.size, 0);
            ctx.stroke();
          }
        } else if (p.kind === 'mist' || p.kind === 'smoke') {
          const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size);
          g.addColorStop(
            0,
            p.kind === 'smoke' ? 'rgba(30,20,20,0.4)' : p.color
          );
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = p.life * 0.25;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [open, svgToStage]);

  if (!open) return null;

  const skin = SKIN_CONFIG[previewSkinId];
  const weapon = WEAPON_BY_ID[weaponId] || WEAPON_BY_ID.bolt_heavy;
  const isUnlocked = unlockedSkins.includes(previewSkinId);
  const isEquipped = equippedSkinId === previewSkinId;
  const canAfford = shots >= skin.price;

  const handleSelectPreview = (skinId: GunSkinId) => {
    setPreviewSkinId(skinId);
    setSweepKey((k) => k + 1);
  };

  const handleUnlock = (skinId: GunSkinId) => {
    audioEngine.unlock();
    const res = unlockSkin(skinId);
    if (res.ok) {
      equipSkin(skinId);
      audioEngine.playSkinUnlock();
      onNotice?.(`ปลดล็อคและสวมใส่ ${SKIN_CONFIG[skinId].thaiName} แล้ว`);
    } else if (res.reason === 'insufficient_shots') {
      onNotice?.('SHOTS ไม่เพียงพอ — ยิงเฮดช็อตในแมตช์เพื่อสะสม SHOTS');
    }
  };

  const handleEquip = (skinId: GunSkinId) => {
    audioEngine.unlock();
    const res = equipSkin(skinId);
    if (res.ok) {
      audioEngine.playSkinEquip();
      onNotice?.(`สวมใส่ ${SKIN_CONFIG[skinId].thaiName} แล้ว`);
    }
  };

  return (
    <div
      data-testid="gun-shop-modal"
      data-hud-interactive="true"
      role="dialog"
      aria-modal="true"
      aria-label="คลังอาวุธ AETHER-X9 SKIN / ARMORY"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4"
    >
      <div
        ref={stageRef}
        onMouseMove={(e) => {
          const stage = stageRef.current;
          if (!stage) return;
          const r = stage.getBoundingClientRect();
          const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
          runtimeRef.current.targetRotY = nx * 9;
          runtimeRef.current.targetRotX = -ny * 6;
        }}
        onMouseLeave={() => {
          runtimeRef.current.targetRotX = 0;
          runtimeRef.current.targetRotY = 0;
        }}
        className="relative w-full max-w-[1260px] h-[min(92vh,820px)] overflow-hidden chamfer-card border-2 flex flex-col justify-between shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
        style={{
          borderColor: `rgba(${skin.accentRgb}, 0.55)`,
          background: `radial-gradient(ellipse at 50% 44%, ${skin.bg[0]} 0%, ${skin.bg[1]} 54%, ${skin.bg[2]} 100%)`,
        }}
      >
        {/* Tactical Blueprint Grid & Floor Glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(rgba(${skin.accentRgb}, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(${skin.accentRgb}, 0.06) 1px, transparent 1px)`,
            backgroundSize: '42px 42px',
          }}
        />
        <div
          className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 w-[80%] h-44"
          style={{
            background: `radial-gradient(ellipse at center, rgba(${skin.accentRgb}, ${
              overcharge ? 0.28 : 0.16
            }) 0%, transparent 72%)`,
          }}
        />

        {/* Energy-Sweep Skin Change Flash */}
        {sweepVisible && (
          <div
            key={sweepKey}
            className="pointer-events-none absolute inset-0 z-20 animate-armory-sweep"
            style={{
              background: `linear-gradient(105deg, transparent 32%, rgba(${skin.accentRgb}, 0.22) 48%, rgba(255,255,255,0.45) 50%, rgba(${skin.accentRgb}, 0.22) 52%, transparent 68%)`,
            }}
          />
        )}

        {/* 1. Top Armory Header */}
        <div className="relative z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b border-white/10 bg-[#050a14]/72">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full animate-pulse"
                style={{
                  backgroundColor: skin.accent,
                  boxShadow: `0 0 10px ${skin.accent}`,
                }}
              />
              <span
                className="font-mono text-[11px] font-bold tracking-[0.2em] uppercase"
                style={{ color: skin.accent }}
              >
                AETHER-X9 ARMORY · {weapon.shortName}
              </span>
            </div>
            <h2
              data-testid="armory-skin-title"
              className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-wide mt-0.5 truncate"
            >
              {skin.thaiName} ({skin.name})
            </h2>
            <p className="text-xs text-slate-300/85 hidden sm:block truncate">
              {skin.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              data-testid="armory-shots-balance"
              className="flex items-center gap-2 bg-[#060C1E] border border-[#FDE68A]/65 px-3.5 py-2 chamfer-slant"
            >
              <Crosshair className="w-4 h-4 text-[#FDE68A]" />
              <span className="font-mono text-lg font-extrabold text-[#FDE68A] tabular-nums">
                {shots}
              </span>
              <span className="text-xs font-bold tracking-wider text-white">
                SHOTS
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง SKIN / ARMORY"
              className="w-10 h-10 flex items-center justify-center bg-[#081229] border border-white/25 hover:border-white text-slate-200 hover:text-white chamfer-sm transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Large Center 3D Interactive Stage */}
        <div
          className="relative z-10 flex-1 flex items-center justify-center px-4 py-2 overflow-hidden"
          style={{ perspective: '1400px' }}
        >
          <div
            ref={rigRef}
            data-testid="armory-3d-rig"
            className="w-[min(94%,1040px)] aspect-[1200/450] will-change-transform"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div
              className="w-full h-full transition-transform"
              style={{
                transform: recoiling
                  ? 'translate3d(-32px, -5px, 0) rotate(-2deg)'
                  : 'translate3d(0, 0, 0) rotate(0deg)',
                transitionDuration: recoiling ? '45ms' : '300ms',
              }}
            >
              <svg
                ref={svgRef}
                data-testid="aether-x9-armory-svg"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 1200 450"
                className="w-full h-full block overflow-visible"
                style={{
                  filter: overcharge
                    ? `drop-shadow(0 22px 34px rgba(0,0,0,0.85)) drop-shadow(0 0 18px rgba(${skin.accentRgb}, 0.55))`
                    : 'drop-shadow(0 22px 30px rgba(0,0,0,0.85))',
                }}
              >
                <defs>
                  <filter
                    id="armory-energy-glow"
                    x="-40%"
                    y="-40%"
                    width="180%"
                    height="180%"
                  >
                    <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b1" />
                    <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="b2" />
                    <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b3" />
                    <feMerge>
                      <feMergeNode in="b3" />
                      <feMergeNode in="b2" />
                      <feMergeNode in="b1" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  <filter id="armory-soft-glow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b" />
                    <feMerge>
                      <feMergeNode in="b" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  <linearGradient id="armory-grad-chassis" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={skin.chassis[0]} />
                    <stop offset="22%" stopColor={skin.chassis[1]} />
                    <stop offset="68%" stopColor={skin.chassis[2]} />
                    <stop offset="100%" stopColor={skin.chassis[3]} />
                  </linearGradient>

                  <linearGradient id="armory-grad-dark" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={skin.dark[0]} />
                    <stop offset="48%" stopColor={skin.dark[1]} />
                    <stop offset="100%" stopColor={skin.dark[2]} />
                  </linearGradient>

                  <linearGradient id="armory-grad-metal" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={skin.metal[0]} />
                    <stop offset="26%" stopColor={skin.metal[1]} />
                    <stop offset="54%" stopColor={skin.metal[2]} />
                    <stop offset="100%" stopColor={skin.metal[3]} />
                  </linearGradient>

                  <linearGradient id="armory-grad-rim" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.08" />
                    <stop offset="45%" stopColor="#e0f7ff" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
                  </linearGradient>

                  <radialGradient id="armory-grad-core" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={skin.core[0]} />
                    <stop offset="32%" stopColor={skin.core[1]} />
                    <stop offset="68%" stopColor={skin.core[2]} />
                    <stop offset="100%" stopColor={skin.core[3]} stopOpacity="0" />
                  </radialGradient>

                  <linearGradient id="armory-grad-ebar" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={skin.ebar[0]} />
                    <stop offset="38%" stopColor={skin.ebar[1]} />
                    <stop offset="100%" stopColor={skin.ebar[2]} />
                  </linearGradient>

                  <linearGradient id="armory-grad-lens" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={skin.lens[0]} />
                    <stop offset="35%" stopColor={skin.lens[1]} />
                    <stop offset="100%" stopColor={skin.lens[2]} />
                  </linearGradient>

                  <radialGradient id="armory-grad-aura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={skin.accent} stopOpacity={overcharge ? 0.36 : 0.22} />
                    <stop offset="60%" stopColor={skin.accent2} stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>

                  <linearGradient id="armory-grad-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff0c2" />
                    <stop offset="45%" stopColor="#e8b96a" />
                    <stop offset="100%" stopColor="#a86d35" />
                  </linearGradient>

                  <linearGradient id="armory-grad-ice" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#7df9ff" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#0284c7" stopOpacity="0.45" />
                  </linearGradient>
                </defs>

                {/* Back Aura */}
                <path
                  d="M 160 225 C 240 120, 920 120, 1080 225 C 920 330, 240 330, 160 225 Z"
                  fill="url(#armory-grad-aura)"
                />

                {/* 7. Heavy Barrel & 3-Port Muzzle Brake */}
                <g id="armory-part-barrel">
                  <path
                    d="M 935 204 C 976 204, 1022 205, 1064 206 L 1064 227 C 1022 228, 976 229, 935 229 Z"
                    fill="url(#armory-grad-metal)"
                  />
                  <path
                    d="M 946 196 C 958 195, 974 196, 982 201 L 982 234 C 974 239, 958 240, 946 238 C 942 226, 942 208, 946 196 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M 988 213 C 1012 213, 1036 213.5, 1056 214 C 1058 214, 1058 219, 1056 219 C 1036 219.5, 1012 220, 988 220 C 985 220, 985 213, 988 213 Z"
                    fill="#06090f"
                  />
                  <path
                    d="M 990 216.5 C 1012 216.5, 1035 216.5, 1054 216.5"
                    stroke={skin.accent}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    filter="url(#armory-soft-glow)"
                  />
                  <path
                    d="M 1062 202 C 1078 198, 1106 197, 1134 198 C 1144 199, 1152 203, 1156 210 C 1158 214, 1158 219, 1156 223 C 1152 230, 1144 234, 1134 235 C 1106 236, 1078 235, 1062 231 Z"
                    fill="url(#armory-grad-chassis)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.9"
                  />
                  <g filter="url(#armory-energy-glow)">
                    <path
                      d="M 1078 208 C 1082 207, 1087 207, 1090 208 L 1084 225 C 1080 226, 1075 226, 1072 225 Z"
                      fill={skin.accent}
                      opacity="0.9"
                    />
                    <path
                      d="M 1100 207 C 1104 206, 1109 206, 1112 207 L 1106 226 C 1102 227, 1097 227, 1094 226 Z"
                      fill={skin.accent}
                      opacity="0.94"
                    />
                    <path
                      d="M 1122 207 C 1126 206, 1131 206, 1134 207 L 1128 226 C 1124 227, 1119 227, 1116 226 Z"
                      fill="#ffffff"
                      opacity="0.96"
                    />
                  </g>
                  <path
                    d="M 1155 208 C 1160 212, 1160 221, 1155 225 C 1153 221, 1153 212, 1155 208 Z"
                    fill={skin.accent}
                    filter="url(#armory-energy-glow)"
                  />
                </g>

                {/* 6. Tapered Ventilated Handguard & Folded Bipod */}
                <g id="armory-part-handguard">
                  <path
                    d="M 874 246 C 888 246, 904 246, 914 250 C 917 254, 915 262, 908 265 L 876 264 C 871 261, 870 251, 874 246 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M 892 259 C 852 267, 796 273, 738 276 C 728 277, 722 274, 720 269 C 719 264, 724 260, 734 259 C 790 257, 842 253, 886 250 Z"
                    fill="url(#armory-grad-metal)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.5"
                  />
                  <path
                    d="M 644 184 C 722 182, 826 185, 924 191 C 940 192, 950 197, 954 205 C 956 212, 956 223, 953 231 C 947 241, 934 247, 912 249 C 838 255, 742 259, 644 260 Z"
                    fill="url(#armory-grad-chassis)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.9"
                  />
                  <path
                    d="M 650 182 C 726 180, 824 183, 918 189 C 930 190, 938 194, 942 200 L 908 204 C 824 202, 734 201, 650 202 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M 672 208 C 740 207, 838 208, 916 210 C 922 211, 924 218, 920 224 C 915 230, 906 232, 894 233 C 824 235, 740 237, 672 236 C 665 235, 663 227, 664 219 C 665 212, 668 208, 672 208 Z"
                    fill="#060a12"
                  />
                  <g filter="url(#armory-energy-glow)">
                    <path d="M 684 212 L 700 212 L 692 231 L 676 231 Z" fill={skin.accent} opacity="0.9" />
                    <path d="M 720 212 L 736 212 L 728 231 L 712 231 Z" fill={skin.accent} opacity="0.92" />
                    <path d="M 756 212 L 772 212 L 764 230 L 748 230 Z" fill={skin.accent} opacity="0.94" />
                    <path d="M 792 212 L 808 212 L 800 229 L 784 229 Z" fill={skin.accent} opacity="0.95" />
                    <path d="M 828 213 L 844 213 L 836 229 L 820 229 Z" fill={skin.accent} opacity="0.96" />
                    <path d="M 864 213 L 880 213 L 872 228 L 856 228 Z" fill="#ffffff" opacity="0.96" />
                  </g>
                  <path
                    d="M 648 245 C 736 244, 832 241, 922 236"
                    fill="none"
                    stroke={skin.accent}
                    strokeWidth="2"
                    opacity="0.7"
                    filter="url(#armory-soft-glow)"
                  />
                </g>

                {/* 4. Magazine */}
                <g id="armory-part-magazine">
                  <path
                    d="M 502 262 L 580 260 C 584 298, 588 336, 594 372 C 595 378, 590 383, 582 384 C 556 387, 530 386, 510 382 C 504 380, 501 376, 501 370 C 501 334, 501 298, 502 262 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.85"
                  />
                  <path
                    d="M 536 282 C 542 281, 548 281, 553 282 C 556 308, 558 334, 561 360 C 555 361, 549 361, 543 360 C 540 334, 538 308, 536 282 Z"
                    fill="#050910"
                  />
                  <g filter="url(#armory-energy-glow)">
                    <path d="M 540 288 L 550 288 L 551 300 L 541 300 Z" fill="url(#armory-grad-ebar)" />
                    <path d="M 541 305 L 551 305 L 553 317 L 542 317 Z" fill="url(#armory-grad-ebar)" />
                    <path d="M 543 322 L 553 322 L 555 334 L 544 334 Z" fill="url(#armory-grad-ebar)" />
                    <path d="M 545 339 L 555 339 L 557 353 L 546 353 Z" fill="#ffffff" />
                  </g>
                </g>

                {/* 2. Pistol Grip & Trigger */}
                <g id="armory-part-grip">
                  <path
                    d="M 416 266 C 421 294, 432 310, 449 313 C 468 316, 484 307, 494 288 L 501 264 L 487 264 C 480 284, 470 298, 452 299 C 438 299, 430 285, 426 266 Z"
                    fill="url(#armory-grad-chassis)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.7"
                  />
                  <path
                    d="M 460 265 C 458 277, 455 287, 448 293 C 446 295, 450 297, 453 294 C 461 288, 466 277, 468 265 Z"
                    fill="url(#armory-grad-metal)"
                  />
                  <path
                    d="M 372 258 C 389 260, 410 263, 420 268 C 416 285, 408 298, 404 310 C 400 325, 399 344, 403 367 C 404 374, 399 380, 391 382 C 376 386, 355 387, 342 383 C 335 381, 333 376, 335 368 C 342 343, 349 316, 356 291 C 360 278, 365 266, 372 258 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.85"
                  />
                </g>

                {/* 1. Skeletal Stock & Cheek Rest */}
                <g id="armory-part-stock">
                  <path
                    d="M 96 216 C 130 204, 192 197, 266 197 C 308 197, 344 202, 376 206 L 372 266 C 344 271, 316 286, 292 309 C 274 327, 254 340, 224 345 C 178 352, 128 350, 94 344 C 87 342, 83 336, 83 328 C 83 290, 86 252, 90 222 C 91 219, 93 217, 96 216 Z M 130 259 C 128 284, 128 304, 132 317 C 160 321, 196 321, 226 316 C 249 311, 266 294, 282 274 C 287 267, 284 259, 273 257 C 228 252, 174 252, 137 254 C 132 254, 130 256, 130 259 Z"
                    fill="url(#armory-grad-chassis)"
                    fillRule="evenodd"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.95"
                  />
                  <path
                    d="M 138 260 C 178 258, 226 258, 270 262"
                    fill="none"
                    stroke={skin.accent}
                    strokeWidth="1.3"
                    opacity="0.85"
                    filter="url(#armory-soft-glow)"
                  />
                  <path
                    d="M 120 206 C 152 192, 214 188, 264 192 C 278 194, 287 201, 288 211 C 289 219, 284 225, 274 226 C 222 228, 166 229, 123 227 C 114 226, 113 211, 120 206 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.85"
                  />
                  <path
                    d="M 94 215 C 85 216, 78 219, 76 228 C 72 260, 71 296, 74 332 C 76 340, 83 345, 94 345 C 97 345, 99 340, 98 334 C 95 296, 96 259, 100 223 C 101 218, 98 215, 94 215 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.7"
                  />
                </g>

                {/* 3. Sculpted Receiver & Energy Core Chamber */}
                <g id="armory-part-receiver">
                  <path
                    d="M 372 198 C 394 183, 430 177, 474 177 L 642 179 C 653 179, 658 186, 658 196 L 656 258 C 654 266, 648 269, 637 269 L 582 269 C 554 271, 518 272, 492 270 L 416 270 C 396 270, 381 267, 369 260 C 364 241, 366 218, 372 198 Z"
                    fill="url(#armory-grad-chassis)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="1"
                  />
                  <path
                    d="M 388 190 C 418 182, 456 180, 498 180 L 646 182 L 642 196 L 480 196 C 442 196, 410 199, 388 208 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.65"
                  />
                  <path
                    d="M 472 203 C 498 198, 554 198, 582 203 C 590 205, 595 213, 595 223 C 595 234, 590 242, 580 245 C 552 250, 498 250, 472 245 C 462 242, 457 234, 457 223 C 457 213, 462 205, 472 203 Z"
                    fill="#040812"
                    stroke={skin.accent}
                    strokeWidth="1.2"
                    strokeOpacity="0.7"
                  />
                  <g filter="url(#armory-energy-glow)">
                    <path
                      d="M 468 223 C 482 208, 504 205, 526 205 C 548 205, 570 208, 584 223 C 570 238, 548 241, 526 241 C 504 241, 482 238, 468 223 Z"
                      fill="url(#armory-grad-core)"
                    />
                    <path
                      d="M 484 223 C 496 216, 512 214, 526 214 C 540 214, 556 216, 568 223 C 556 230, 540 232, 526 232 C 512 232, 496 230, 484 223 Z"
                      fill="#ffffff"
                    />
                  </g>
                  <g fill="url(#armory-grad-dark)" stroke="url(#armory-grad-rim)" strokeWidth="0.55">
                    <path d="M 494 200 C 499 200, 502 200, 505 200 L 500 247 C 497 247, 493 247, 489 247 Z" />
                    <path d="M 524 199 C 529 199, 532 199, 535 199 L 530 248 C 527 248, 523 248, 519 248 Z" />
                    <path d="M 554 200 C 559 200, 562 200, 565 200 L 560 247 C 557 247, 553 247, 549 247 Z" />
                  </g>
                  <path
                    ref={filamentRef}
                    d="M 474 223 L 500 216 L 526 229 L 554 218 L 578 223"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={overcharge ? '2.2' : '1.6'}
                    strokeLinecap="round"
                    filter="url(#armory-energy-glow)"
                  />
                  <g
                    fill="none"
                    stroke={skin.accent}
                    strokeWidth="1.15"
                    strokeLinecap="round"
                    filter="url(#armory-soft-glow)"
                    opacity="0.85"
                  >
                    <path d="M 388 229 L 420 229 L 434 219 L 453 219" />
                    <path d="M 398 242 L 432 242 L 446 234 L 456 234" />
                    <path d="M 598 219 L 622 219 L 636 210 L 652 210" />
                    <path d="M 598 235 L 626 235 L 639 245 L 652 245" />
                  </g>
                </g>

                {/* 5. Sniper Optic Scope */}
                <g id="armory-part-scope">
                  <path
                    d="M 414 172 C 468 170, 564 170, 622 172 L 628 180 L 408 180 Z"
                    fill="url(#armory-grad-dark)"
                  />
                  <path
                    d="M 454 148 L 480 148 L 476 174 L 458 174 Z"
                    fill="url(#armory-grad-chassis)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.65"
                  />
                  <path
                    d="M 560 148 L 586 148 L 582 174 L 564 174 Z"
                    fill="url(#armory-grad-chassis)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.65"
                  />
                  <path d="M 436 114 L 598 114 L 598 140 L 436 140 Z" fill="url(#armory-grad-metal)" />
                  <path
                    d="M 382 106 C 398 104, 417 106, 436 112 L 436 142 C 417 148, 398 150, 382 148 C 377 141, 377 113, 382 106 Z"
                    fill="url(#armory-grad-metal)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.75"
                  />
                  <path
                    d="M 596 112 C 618 104, 646 98, 672 98 C 679 98, 681 103, 679 110 L 668 154 C 666 159, 661 161, 654 159 C 630 155, 612 149, 596 142 Z"
                    fill="url(#armory-grad-metal)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.85"
                  />
                  <path
                    d="M 674 102 C 680 110, 677 142, 666 156 C 661 147, 664 114, 674 102 Z"
                    fill="url(#armory-grad-lens)"
                    filter="url(#armory-energy-glow)"
                  />
                  <path
                    d="M 508 98 C 515 95, 528 95, 535 98 L 537 114 L 506 114 Z"
                    fill="url(#armory-grad-chassis)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.6"
                  />
                  <path
                    d="M 456 109 C 463 107, 471 107, 478 109 L 478 145 C 471 147, 463 147, 456 145 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.7"
                  />
                  <path
                    d="M 562 109 C 569 107, 577 107, 584 109 L 584 145 C 577 147, 569 147, 562 145 Z"
                    fill="url(#armory-grad-dark)"
                    stroke="url(#armory-grad-rim)"
                    strokeWidth="0.7"
                  />
                  <path
                    d="M 612 126 L 650 124"
                    stroke={skin.accent}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    filter="url(#armory-soft-glow)"
                  />
                </g>

                {/* Skin-Specific Overlays */}
                {previewSkinId === 'plasma' && (
                  <g fill="none" stroke="#00f0ff" strokeWidth="0.95" opacity="0.82" filter="url(#armory-soft-glow)">
                    <path d="M 184 212 L 242 212 L 254 220" />
                    <path d="M 412 192 L 456 192 L 466 198" />
                    <path d="M 676 194 L 748 194 L 760 201 L 840 201" />
                    <path d="M 484 126 L 552 126" strokeDasharray="4 4" />
                  </g>
                )}

                {previewSkinId === 'lava' && (
                  <g>
                    <g fill="none" stroke="#ff5500" strokeWidth="1.8" strokeLinecap="round" filter="url(#armory-energy-glow)">
                      <path d="M 122 234 C 148 228, 162 240, 188 232 C 210 226, 224 242, 254 236" />
                      <path d="M 162 235 L 176 248 M 212 232 L 228 218" stroke="#ffee55" strokeWidth="1" />
                      <path d="M 384 214 C 406 206, 424 222, 452 212 M 410 214 L 424 238 L 444 252" />
                      <path d="M 596 208 C 618 202, 636 218, 654 206 M 618 208 L 634 232 L 650 248" />
                      <path d="M 684 194 C 718 188, 742 204, 784 196 C 818 190, 846 204, 888 198" />
                      <path d="M 490 120 C 516 116, 536 130, 560 122 M 612 116 C 632 110, 646 124, 662 116" stroke="#ffaa00" strokeWidth="1.3" />
                    </g>
                    <path
                      d="M 464 204 C 474 194, 488 198, 496 190 C 504 198, 520 192, 532 198 C 548 190, 566 198, 584 202"
                      fill="none"
                      stroke="#ffee55"
                      strokeWidth="1.6"
                      filter="url(#armory-energy-glow)"
                    />
                  </g>
                )}

                {previewSkinId === 'sakura' && (
                  <g>
                    <g fill="none" stroke="url(#armory-grad-gold)" strokeWidth="1.6" strokeLinecap="round">
                      <path d="M 142 222 C 166 206, 198 206, 222 222 C 240 234, 266 232, 282 216" />
                      <path d="M 382 226 C 402 204, 428 204, 446 226 C 432 246, 404 248, 392 238" />
                      <path d="M 664 196 C 704 184, 748 208, 796 194 C 836 184, 876 204, 916 196" />
                      <path d="M 488 126 C 512 114, 538 138, 558 124" />
                    </g>
                    <g filter="url(#armory-soft-glow)">
                      {[
                        'translate(422, 224) scale(0.9)',
                        'translate(744, 198) scale(0.75) rotate(22)',
                        'translate(210, 214) scale(0.7) rotate(-18)',
                      ].map((tf, idx) => (
                        <g key={idx} transform={tf}>
                          <path d="M 0 -12 C 5 -12, 8 -5, 0 0 C -8 -5, -5 -12, 0 -12 Z" fill="#ffb7dc" />
                          <path d="M 11 -4 C 13 1, 7 6, 0 0 C 3 -8, 10 -8, 11 -4 Z" fill="#ff85c0" />
                          <path d="M 7 10 C 2 13, -4 8, 0 0 C 8 2, 10 8, 7 10 Z" fill="#ffb7dc" />
                          <path d="M -7 10 C -10 8, -8 2, 0 0 C 4 8, -2 13, -7 10 Z" fill="#ff85c0" />
                          <path d="M -11 -4 C -10 -8, -3 -8, 0 0 C -7 6, -13 1, -11 -4 Z" fill="#ffb7dc" />
                          <path d="M 0 -2 C 2 -2, 2 2, 0 2 C -2 2, -2 -2, 0 -2 Z" fill="#fff0c2" />
                        </g>
                      ))}
                    </g>
                  </g>
                )}

                {previewSkinId === 'void' && (
                  <g fill="none" stroke="#e879f9" strokeWidth="1.35" filter="url(#armory-energy-glow)">
                    <path
                      d="M 454 223 C 472 190, 580 190, 598 223 C 580 256, 472 256, 454 223 Z"
                      strokeDasharray="14 8"
                    />
                    <path d="M 392 212 L 404 204 L 404 222 L 416 214 M 418 238 L 430 230 L 430 248" />
                    <path d="M 678 196 L 696 189 L 690 202 L 714 194 L 732 200" />
                    <path d="M 812 198 L 832 192 L 826 204 L 852 197" />
                    <path d="M 156 218 L 176 212 L 170 225 L 194 218" />
                  </g>
                )}

                {previewSkinId === 'cryo' && (
                  <g>
                    <g fill="url(#armory-grad-ice)" stroke="#ffffff" strokeWidth="0.8" filter="url(#armory-soft-glow)">
                      <path d="M 526 98 L 542 74 L 550 96 L 566 80 L 562 106 L 534 108 Z" />
                      <path d="M 624 102 L 642 78 L 652 98 Z" />
                      <path d="M 716 184 L 742 156 L 752 182 L 774 166 L 768 186 Z" />
                      <path d="M 848 188 L 874 164 L 882 188 Z" />
                      <path d="M 148 198 L 166 176 L 178 194 Z" />
                      <path d="M 1096 198 L 1118 178 L 1122 198 Z" />
                    </g>
                    <g fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.82" filter="url(#armory-soft-glow)">
                      <path d="M 384 220 L 408 214 L 424 226 L 444 218" />
                      <path d="M 684 200 L 716 195 L 734 205 L 774 198" />
                      <path d="M 136 226 L 168 220 L 186 232" />
                    </g>
                  </g>
                )}
              </svg>
            </div>
          </div>
        </div>

        {/* Real-time 60fps VFX Overlay Canvas inside Stage */}
        <canvas
          ref={canvasRef}
          data-testid="armory-vfx-canvas"
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
        />

        {/* 3. Bottom Armory Selector Dock + Interactive Showcase Controls */}
        <div className="relative z-30 border-t border-white/12 bg-[#050a14]/82 px-3 py-3 sm:px-5 sm:py-3.5 space-y-2.5">
          {/* 5-Skin Switcher Bar */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {GUN_SKIN_ORDER.map((id) => {
              const s = SKIN_CONFIG[id];
              const active = previewSkinId === id;
              const unlocked = unlockedSkins.includes(id);
              const equipped = equippedSkinId === id;

              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`skin-card-${id}`}
                  aria-label={`เลือกดูสกิน ${s.thaiName}`}
                  onClick={() => handleSelectPreview(id)}
                  className="rounded-xl px-2 py-2 sm:px-3 sm:py-2.5 flex flex-col sm:flex-row items-center justify-between gap-1.5 border transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? `rgba(${s.accentRgb}, 0.18)` : 'rgba(15, 23, 42, 0.72)',
                    borderColor: active ? s.accent : 'rgba(255,255,255,0.12)',
                    boxShadow: active ? `0 0 18px rgba(${s.accentRgb}, 0.3)` : 'none',
                  }}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{
                        background: `radial-gradient(circle, #ffffff, ${s.accent})`,
                        boxShadow: `0 0 8px ${s.accent}`,
                      }}
                    />
                    <span className="text-[11px] sm:text-xs font-semibold text-white truncate">
                      {s.thaiName}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      equipped
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : unlocked
                        ? 'bg-sky-500/20 text-sky-200'
                        : 'bg-amber-500/20 text-amber-200'
                    }`}
                  >
                    {equipped ? 'สวมใส่อยู่' : unlocked ? 'ปลดล็อคแล้ว' : `${s.price} SHOTS`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Action Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="armory-test-fire"
                onClick={firePreviewWeapon}
                className="rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-[#040914] flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: skin.accent,
                  boxShadow: `0 0 20px rgba(${skin.accentRgb}, 0.45)`,
                }}
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>ยิงทดสอบ</span>
                <span className="hidden sm:inline font-mono text-[10px] bg-black/25 text-white px-1.5 py-0.5 rounded">
                  SPACE
                </span>
              </button>

              <button
                type="button"
                data-testid="armory-overcharge-toggle"
                onClick={() => setOvercharge((v) => !v)}
                aria-pressed={overcharge}
                className="rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer"
                style={{
                  backgroundColor: overcharge ? `rgba(${skin.accentRgb}, 0.22)` : 'rgba(12, 22, 38, 0.78)',
                  borderColor: overcharge ? skin.accent : 'rgba(255,255,255,0.2)',
                  color: overcharge ? '#ffffff' : '#cbd5e1',
                }}
              >
                <Flame className="w-3.5 h-3.5" style={{ color: skin.accent }} />
                <span>โอเวอร์ชาร์จ (Q/E)</span>
              </button>

              <button
                type="button"
                data-testid="armory-tilt-toggle"
                onClick={() => setTiltEnabled((v) => !v)}
                aria-pressed={tiltEnabled}
                className={`rounded-xl px-3 py-2 text-xs font-semibold hidden sm:flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  tiltEnabled
                    ? 'bg-white/10 border-white/40 text-white'
                    : 'bg-[#0c1626] border-white/15 text-slate-400'
                }`}
              >
                <Move3d className="w-3.5 h-3.5" />
                <span>เอียง 3D</span>
              </button>

              <button
                type="button"
                data-testid="armory-sound-toggle"
                onClick={() => setSoundEnabled((v) => !v)}
                aria-pressed={soundEnabled}
                className={`rounded-xl px-3 py-2 text-xs font-semibold hidden sm:flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  soundEnabled
                    ? 'bg-white/10 border-white/40 text-white'
                    : 'bg-[#0c1626] border-white/15 text-slate-400'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>เสียง</span>
              </button>
            </div>

            {/* Equip / Unlock Primary Decision Button */}
            <div>
              {isEquipped ? (
                <button
                  type="button"
                  disabled
                  data-testid={`skin-action-${previewSkinId}`}
                  className="rounded-xl px-5 py-2 bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 font-display text-sm sm:text-base font-bold tracking-wider inline-flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>EQUIPPED · กำลังใช้งาน</span>
                </button>
              ) : isUnlocked ? (
                <button
                  type="button"
                  data-testid={`skin-action-${previewSkinId}`}
                  onClick={() => handleEquip(previewSkinId)}
                  className="rounded-xl px-5 py-2 bg-[#1D4ED8] hover:bg-[#2563EB] border border-white/75 text-white font-display text-sm sm:text-base font-bold tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#FDE68A]" />
                  <span>EQUIP · สวมใส่สกินนี้</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford}
                  data-testid={`skin-action-${previewSkinId}`}
                  onClick={() => handleUnlock(previewSkinId)}
                  className={`rounded-xl px-5 py-2 border font-display text-sm sm:text-base font-bold tracking-wider inline-flex items-center gap-2 transition-colors ${
                    canAfford
                      ? 'bg-[#D4AF37] hover:bg-[#F0D77D] border-white text-[#071024] cursor-pointer shadow-[0_0_18px_rgba(212,175,55,0.45)]'
                      : 'bg-[#0F172A] border-white/15 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {canAfford
                      ? `ปลดล็อคและสวมใส่ (${skin.price} SHOTS)`
                      : `ต้องการ ${skin.price} SHOTS · ยังไม่พอ`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

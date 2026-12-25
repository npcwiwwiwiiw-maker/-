import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import type { LeagueState } from '../data/types';
import { drawChampionshipTrophy } from '../systems/trophyRenderer';
import { DiamondFrame, RibbonTag, RosetteBadge } from './TacticalUI';
import { TeamLogo } from './TeamLogo';

interface TrophyShowcaseProps {
  league: LeagueState;
  onBack: () => void;
}

export function TrophyShowcase({ league, onBack }: TrophyShowcaseProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [yaw, setYaw] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const yawRef = useRef(0);
  const autoRef = useRef(true);

  useEffect(() => {
    autoRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    yawRef.current = yaw;
  }, [yaw]);

  const latestChamp = league.hallOfFame[0] || null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : 640;
      const h = parent ? parent.clientHeight : 480;
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (ts: number) => {
      const dt = Math.min((ts - last) / 1000, 0.05);
      last = ts;
      elapsed += dt;

      if (autoRef.current && !dragRef.current.active) {
        yawRef.current = (yawRef.current + dt * 0.65) % (Math.PI * 2);
      }

      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 480;
      ctx.clearRect(0, 0, w, h);

      // Luxury dark exhibition spotlight backdrop
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      bg.addColorStop(0, '#132859');
      bg.addColorStop(0.45, '#07112b');
      bg.addColorStop(1, '#040710');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sweeping exhibition spotlight cone
      ctx.save();
      const sx = w * 0.5 + Math.sin(elapsed * 0.6) * w * 0.16;
      const cone = ctx.createLinearGradient(sx, 0, w * 0.5, h * 0.85);
      cone.addColorStop(0, 'rgba(180,235,255,0.18)');
      cone.addColorStop(1, 'rgba(0,123,255,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(sx - 18, 0);
      ctx.lineTo(sx + 18, 0);
      ctx.lineTo(w * 0.5 + 165, h * 0.88);
      ctx.lineTo(w * 0.5 - 165, h * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Mirror stage disc beneath trophy
      ctx.save();
      ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.86, 155, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      const scale = Math.max(0.65, Math.min(1.18, h / 430));
      drawChampionshipTrophy(ctx, {
        x: w * 0.5,
        y: h * 0.855,
        scale,
        yaw: yawRef.current,
        sheenTime: elapsed,
        engraveName: latestChamp ? latestChamp.championName : 'ONE SHOT CROWN',
        engraveYear: latestChamp ? String(latestChamp.seasonYear) : String(league.seasonYear),
        showPlinth: true,
        showGlow: true,
      });

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [latestChamp, league.seasonYear]);

  return (
    <div className="min-h-screen esports-grid-bg text-[#DCE4F0] flex flex-col">
      {/* Compact Screen Header */}
      <header className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/15 bg-[#070E22]/95">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold bg-[#0B1530] border border-white/25 hover:border-[#38BDF8] text-white chamfer-sm transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับ</span>
        </button>
        <div className="flex items-center gap-2.5">
          <RibbonTag label={`ฤดูกาล ${league.seasonYear}`} tone="gold" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white">
            ถ้วยแชมป์ประจำฤดูกาล
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setYaw(0);
            setAutoSpin(false);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#0B1530] border border-[#D4AF37]/60 hover:border-[#FDE68A] text-[#FDE68A] chamfer-sm transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>รีเซ็ตมุมมอง</span>
        </button>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 max-w-[1440px] w-full mx-auto">
        {/* Interactive 360° Trophy Stage */}
        <section className="lg:col-span-8 flex flex-col p-4 sm:p-6">
          <div
            className="relative flex-1 min-h-[380px] sm:min-h-[500px] border border-slate-800 chamfer-card overflow-hidden cursor-grab active:cursor-grabbing touch-none"
            onPointerDown={(e) => {
              dragRef.current = { active: true, lastX: e.clientX };
              setAutoSpin(false);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lastX;
              dragRef.current.lastX = e.clientX;
              const next = (yawRef.current + dx * 0.012 + Math.PI * 2) % (Math.PI * 2);
              yawRef.current = next;
              setYaw(next);
            }}
            onPointerUp={(e) => {
              dragRef.current.active = false;
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
          >
            <canvas ref={canvasRef} data-testid="trophy-canvas" className="w-full h-full block" />
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-xs text-slate-300 tracking-wide bg-[#050814]/80 px-3 py-1 border border-slate-700/70">
              ลากซ้าย-ขวาเพื่อหมุนชมรอบด้าน 360°
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 bg-[#081229]/95 border border-white/18 chamfer-sm px-4 py-3">
            <label htmlFor="trophy-yaw" className="text-xs text-white font-bold whitespace-nowrap">
              มุมหมุน
            </label>
            <input
              id="trophy-yaw"
              type="range"
              min={0}
              max={Math.PI * 2}
              step={0.02}
              value={yaw}
              onChange={(e) => {
                setAutoSpin(false);
                setYaw(parseFloat(e.target.value));
              }}
              className="flex-1 min-w-[140px] tactical-range"
            />
            <span className="font-mono text-xs font-bold tabular-nums text-[#38BDF8] w-12 text-right">
              {Math.round((yaw * 180) / Math.PI)}°
            </span>
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              className={`px-3 py-1.5 text-xs font-bold border chamfer-sm transition-colors whitespace-nowrap ${
                autoSpin
                  ? 'bg-[#1D4ED8] border-white/80 text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                  : 'bg-[#0B142B] border-white/25 text-slate-300 hover:border-[#38BDF8]'
              }`}
            >
              {autoSpin ? 'หมุนอัตโนมัติ: เปิด' : 'หมุนอัตโนมัติ: ปิด'}
            </button>
          </div>
        </section>

        {/* Trophy Specifications & Hall of Fame */}
        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-800/80 p-5 sm:p-6 flex flex-col gap-6 bg-[#070d20]/70">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-[#F0D77D] mb-2">
              มงกุฎแห่งราชาสไนเปอร์
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              ถ้วยรางวัลโครมเงินขัดเงาสะท้อนแสง ประดับปีกเสี้ยวทองแชมเปญขัดด้าน อัญมณีแซฟไฟร์เจียระไน และฐานแปดเหลี่ยมสีดำเงาสลักชื่อแชมป์
            </p>
            <dl className="mt-4 divide-y divide-slate-800 text-xs">
              <div className="flex justify-between py-2">
                <dt className="text-slate-400">โลหะหลัก</dt>
                <dd className="text-white font-medium">โครมเงินเงากระจก</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-400">ชิ้นงานประดับ</dt>
                <dd className="text-[#F0D77D] font-medium">ทองแชมเปญขัดด้าน</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-400">อัญมณี</dt>
                <dd className="text-[#00E5FF] font-medium">คริสตัลแซฟไฟร์เจียระไน</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-400">ฐานถ้วย</dt>
                <dd className="text-white font-medium">ฐานดำเงาสลักชื่อแชมป์</dd>
              </div>
            </dl>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <RosetteBadge size={42} tone="gold">
                <Trophy className="w-4 h-4 text-[#FDE68A]" />
              </RosetteBadge>
              <h3 className="font-display text-xl font-bold tracking-wide text-white">
                หอเกียรติยศ
              </h3>
            </div>
            {league.hallOfFame.length === 0 ? (
              <div className="border border-dashed border-white/25 bg-[#081229]/75 p-4 text-xs text-slate-300 leading-relaxed chamfer-sm">
                ยังไม่มีชื่อแชมป์สลักไว้ แข่งขันให้ครบทั้ง 7 รอบของฤดูกาล {league.seasonYear} เพื่อคว้าสิทธิ์จารึกชื่อลงบนถ้วยรางวัล
              </div>
            ) : (
              <div className="space-y-2.5">
                {league.hallOfFame.map((h) => {
                  const tm = league.teams.find((t) => t.id === h.championTeamId);
                  return (
                    <div
                      key={h.seasonYear}
                      className="flex items-center justify-between gap-3 bg-[#0C1633] border border-[#D4AF37]/50 chamfer-sm p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DiamondFrame size={38} accent="gold" active>
                          <TeamLogo motif={tm?.logoMotif || 'crown'} color={h.championColor} size={20} />
                        </DiamondFrame>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">{h.championName}</div>
                          <div className="text-[11px] text-[#FDE68A] tabular-nums">
                            {h.seasonYear} · {h.record} · {h.points} แต้ม
                          </div>
                        </div>
                      </div>
                      <RibbonTag label="MVP" value={h.mvpScore} tone="cobalt" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

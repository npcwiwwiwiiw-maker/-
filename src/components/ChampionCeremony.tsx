import { useEffect, useRef } from 'react';
import { Award, RotateCcw, Trophy } from 'lucide-react';
import { audioEngine } from '../audio/sound';
import type { LeagueState } from '../data/types';
import { drawGrandArenaBackground } from '../systems/arenaRenderer';
import { drawCombatFighter } from '../systems/characterRenderer';
import { calculateStandings } from '../systems/league';
import { drawChampionshipTrophy } from '../systems/trophyRenderer';
import { DiamondFrame, RibbonTag, RosetteBadge } from './TacticalUI';
import { TeamLogo } from './TeamLogo';

interface ChampionCeremonyProps {
  league: LeagueState;
  onStartNewSeason: () => void;
  onBackToMenu: () => void;
  onViewTrophy: () => void;
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vRot: number;
}

export function ChampionCeremony({
  league,
  onStartNewSeason,
  onBackToMenu,
  onViewTrophy,
}: ChampionCeremonyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const standings = calculateStandings(league.teams, league.matches);
  const champId = league.championTeamId || standings[0]?.teamId;
  const champTeam = league.teams.find((t) => t.id === champId) || league.teams[0];
  const champRow = standings.find((r) => r.teamId === champTeam.id) || standings[0];

  useEffect(() => {
    audioEngine.playChampionFanfare();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const colors = ['#D4AF37', '#F0D77D', '#00E5FF', '#007BFF', '#FFFFFF'];
    const confetti: Confetti[] = Array.from({ length: 130 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight - window.innerHeight * 0.4,
      vx: (Math.random() - 0.5) * 60,
      vy: 85 + Math.random() * 145,
      size: 4 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
    }));

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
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

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      drawGrandArenaBackground(ctx, w, h, 2100, elapsed, 'ceremony', Math.max(0, Math.sin(elapsed * 2) * 0.08));

      const stageY = h * 0.78;
      // Mirror stage floor
      const fg = ctx.createLinearGradient(0, stageY, 0, h);
      fg.addColorStop(0, '#1c1506');
      fg.addColorStop(0.2, '#0b0803');
      fg.addColorStop(1, '#040301');
      ctx.fillStyle = fg;
      ctx.fillRect(0, stageY, w, h - stageY);
      ctx.fillStyle = '#F0D77D';
      ctx.fillRect(0, stageY, w, 3);

      // Celebrating Champion hoisting the Trophy overhead
      const scale = Math.max(0.55, Math.min(0.95, h / 780));
      drawCombatFighter(
        ctx,
        champTeam.character,
        {
          x: w * 0.5,
          y: stageY,
          scale,
          facing: 1,
          aimAngle: 0,
          animState: 'celebrate',
          aiming: false,
          holdingBreath: false,
          oneHandShotTimer: 0,
          recoilKick: 0,
          boltProgress: 0,
          reloadProgress: 0,
          hitFlash: 0,
          walkPhase: 0,
          clothSway: Math.sin(elapsed * 2.4) * 3,
          time: elapsed,
          expression: 'celebrate',
        },
        '#F0D77D'
      );

      // Floating Trophy lifted just above raised hands
      drawChampionshipTrophy(ctx, {
        x: w * 0.5,
        y: stageY - 148 * scale + Math.sin(elapsed * 2.2) * 5,
        scale: scale * 0.44,
        yaw: elapsed * 0.9,
        sheenTime: elapsed,
        showPlinth: false,
        showGlow: true,
      });

      // Gold & Cyan Confetti Rain
      for (const c of confetti) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vRot * dt;
        if (c.y > h + 20) {
          c.y = -20;
          c.x = Math.random() * w;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [champTeam]);

  return (
    <div className="relative w-full h-screen min-h-[600px] overflow-hidden bg-[#050814] select-none">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/85" />

      <main className="relative z-10 h-full flex flex-col items-center justify-between px-4 py-8 text-center">
        <div className="flex flex-col items-center">
          <div className="mb-2">
            <RibbonTag label={`แชมป์ประจำปี · ฤดูกาล ${league.seasonYear}`} tone="gold" />
          </div>
          <div className="flex items-center gap-3.5">
            <RosetteBadge size={62} tone="gold">
              <TeamLogo motif={champTeam.logoMotif} color="#FDE68A" size={30} />
            </RosetteBadge>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-wide text-white drop-shadow-[0_4px_24px_rgba(212,175,55,0.5)]">
              {champTeam.name}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[#DCE4F0]/90">
            {champTeam.isPlayer ? 'ขอแสดงความยินดี! คุณพิชิตบัลลังก์แชมป์ลีกสำเร็จแล้ว' : 'ถ้วยแชมป์ตกเป็นของทีมคู่แข่งในฤดูกาลนี้'}
          </p>
        </div>

        <div className="w-full max-w-xl flex flex-col items-center gap-4">
          <div className="grid grid-cols-3 gap-3 w-full bg-[#081229]/92 border-2 border-[#D4AF37]/60 p-4 chamfer-card shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
            <div className="flex flex-col items-center">
              <DiamondFrame size={36} accent="white">
                <span className="font-mono text-[10px] font-bold text-white">W-L</span>
              </DiamondFrame>
              <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                {champRow?.wins || 0}-{champRow?.losses || 0}
              </div>
            </div>
            <div className="flex flex-col items-center">
              <DiamondFrame size={36} accent="gold">
                <span className="font-mono text-[10px] font-bold text-[#FDE68A]">PTS</span>
              </DiamondFrame>
              <div className="font-mono text-2xl font-bold text-[#FDE68A] tabular-nums mt-1">
                {champRow?.points || 0}
              </div>
            </div>
            <div className="flex flex-col items-center">
              <DiamondFrame size={36} accent="cyan">
                <span className="font-mono text-[10px] font-bold text-[#38BDF8]">MVP</span>
              </DiamondFrame>
              <div className="font-mono text-2xl font-bold text-[#38BDF8] tabular-nums mt-1">
                {champRow?.mvpScore || 0}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartNewSeason}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#D4AF37] hover:bg-[#ebd06d] border border-white/80 text-[#050814] font-display text-xl font-bold tracking-wide chamfer-slant"
            >
              <RotateCcw className="w-4 h-4" />
              <span>เริ่มฤดูกาล {league.seasonYear + 1}</span>
            </button>
            <button
              type="button"
              onClick={onViewTrophy}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#1D4ED8] hover:bg-[#2563EB] border border-white/75 text-white font-display text-lg font-bold tracking-wide chamfer-slant"
            >
              <Trophy className="w-4 h-4" />
              <span>ชมถ้วยแชมป์</span>
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="px-5 py-3 bg-[#081229]/95 hover:bg-[#10204A] border border-white/30 text-white font-display text-lg font-bold tracking-wide chamfer-slant"
            >
              หน้าหลัก
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

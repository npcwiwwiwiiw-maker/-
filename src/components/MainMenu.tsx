import { useEffect, useRef } from 'react';
import { Award, Calendar, SlidersHorizontal, Sparkles, Trophy, UserRound, Volume2, VolumeX } from 'lucide-react';
import type { AudioSettings, CharacterConfig, LeagueState, ScreenId } from '../data/types';
import { drawArenaStageFloor, drawGrandArenaBackground } from '../systems/arenaRenderer';
import { drawCombatFighter } from '../systems/characterRenderer';
import { GROUND_Y } from '../engine/arenaMap';
import { getNextPlayerMatch } from '../systems/league';
import { DiamondFrame, RibbonTag, RoundStepStrip, ShotsCurrencyBadge } from './TacticalUI';

interface MainMenuProps {
  playerChar: CharacterConfig;
  league: LeagueState;
  audio: AudioSettings;
  shots: number;
  paused?: boolean;
  onNavigate: (screen: ScreenId) => void;
  onPlayMatch: () => void;
  onToggleMute: () => void;
  onOpenAudio: () => void;
  onOpenArmory: () => void;
}

export function MainMenu({
  playerChar,
  league,
  audio,
  shots,
  paused = false,
  onNavigate,
  onPlayMatch,
  onToggleMute,
  onOpenAudio,
  onOpenArmory,
}: MainMenuProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nextMatch = getNextPlayerMatch(league);
  const rivalTeam = nextMatch
    ? league.teams.find((t) =>
        t.id === nextMatch.homeTeamId ? !t.isPlayer : t.id === nextMatch.awayTeamId && !t.isPlayer
      )
    : league.teams[1];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let startTs = performance.now();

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
      if (!paused) {
        raf = requestAnimationFrame(draw);
      }
      if (ts - lastFrameTs < 48 && lastFrameTs !== 0) return;
      lastFrameTs = ts;
      const t = (ts - startTs) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const camX = 2100 + Math.sin(t * 0.22) * 320;

      ctx.clearRect(0, 0, w, h);
      drawGrandArenaBackground(ctx, w, h, camX, t, 'esports', 0);

      // Subtle glossy foreground stage line with duelists facing off
      const stageY = h * 0.78;
      ctx.save();
      ctx.translate(0, stageY - GROUND_Y);
      drawArenaStageFloor(ctx, 1400, w, 'esports');
      ctx.restore();

      const scale = Math.max(0.45, Math.min(0.95, h / 820));
      const leftFighterX = w * 0.19;
      const rightFighterX = w * 0.81;

      if (w >= 640) {
        drawCombatFighter(
          ctx,
          playerChar,
          {
            x: leftFighterX,
            y: stageY + 4,
            scale,
            facing: 1,
            aimAngle: -0.06 + Math.sin(t * 1.1) * 0.025,
            animState: 'idle',
            aiming: true,
            holdingBreath: false,
            oneHandShotTimer: 0,
            recoilKick: 0,
            boltProgress: 0,
            reloadProgress: 0,
            hitFlash: 0,
            walkPhase: 0,
            clothSway: Math.sin(t * 1.9) * 3.5,
            time: t,
            showScopeGlint: true,
            expression: 'focus',
          },
          '#00E5FF'
        );

        const oppChar = rivalTeam?.character || playerChar;
        drawCombatFighter(
          ctx,
          oppChar,
          {
            x: rightFighterX,
            y: stageY + 4,
            scale,
            facing: -1,
            aimAngle: Math.PI + 0.05 + Math.cos(t * 1.0) * 0.025,
            animState: 'crouch',
            aiming: true,
            holdingBreath: false,
            oneHandShotTimer: 0,
            recoilKick: 0,
            boltProgress: 0,
            reloadProgress: 0,
            hitFlash: 0,
            walkPhase: 0,
            clothSway: Math.cos(t * 1.7) * 3,
            time: t,
            showScopeGlint: true,
            expression: 'focus',
            isEnemy: true,
          },
          '#D4AF37'
        );
      }
    };

    let lastFrameTs = 0;
    if (paused) {
      draw(startTs);
    } else {
      raf = requestAnimationFrame(draw);
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [playerChar, rivalTeam, paused]);

  // Enter / Space launches straight into the match
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (league.seasonComplete) {
          onNavigate('ceremony');
        } else {
          onPlayMatch();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [league.seasonComplete, onNavigate, onPlayMatch, paused]);

  return (
    <div className="relative w-full h-screen min-h-[600px] overflow-hidden bg-[#050814] select-none">
      {/* Live Animated Esports Arena Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="title-arena-canvas"
        className="absolute inset-0 w-full h-full block"
      />

      {/* Measured contrast scrim behind upper typography */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050814]/82 via-transparent to-[#050814]/92" />

      {/* Minimal Top Utility Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <ShotsCurrencyBadge shots={shots} />
        <button
          type="button"
          onClick={onOpenArmory}
          data-testid="menu-armory-btn"
          aria-label="เปิดร้านสกินปืน SKIN / ARMORY"
          className="h-10 px-3 flex items-center gap-1.5 bg-[#081229]/92 border border-[#38BDF8]/65 hover:border-white hover:bg-[#0F214C] text-white text-xs font-display font-bold tracking-wider chamfer-slant transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FDE68A]" />
          <span>SKIN / ARMORY</span>
        </button>
        <button
          type="button"
          onClick={onOpenAudio}
          aria-label="เปิดการตั้งค่าเสียง"
          className="w-10 h-10 flex items-center justify-center bg-[#081229]/90 border border-white/25 text-[#DCE4F0] hover:border-[#38BDF8] hover:text-white chamfer-sm transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={audio.muted ? 'เปิดเสียง' : 'ปิดเสียง'}
          className="w-10 h-10 flex items-center justify-center bg-[#081229]/90 border border-white/25 text-[#DCE4F0] hover:border-[#38BDF8] hover:text-white chamfer-sm transition-colors"
        >
          {audio.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#38BDF8]" />}
        </button>
      </div>

      {/* Main Title Lockup & Menu Actions */}
      <main className="relative z-10 flex flex-col items-center justify-between h-full px-4 pt-6 pb-5 sm:pt-8">
        <div className="flex flex-col items-center text-center max-w-2xl">
          {/* Bespoke Crystalline Crown Inline SVG Title Lockup (English cover logo preserved) */}
          <svg
            viewBox="0 0 540 176"
            className="w-[min(92vw,500px)] h-auto"
            aria-label="ONE SHOT: ONE CROWN"
          >
            {/* Shattered Sapphire Crown Crest */}
            <g transform="translate(270, 32)">
              <polygon points="-44,12 -32,-18 -14,-2 0,-28 14,-2 32,-18 44,12" fill="#0d1f4d" stroke="#38BDF8" strokeWidth="2.2" />
              <polygon points="-14,-2 0,-28 14,-2 0,10" fill="#1D4ED8" />
              <polygon points="-4,-6 0,-18 4,-6 0,2" fill="#FFFFFF" />
              <line x1="-110" y1="2" x2="-58" y2="2" stroke="#D4AF37" strokeWidth="2" />
              <line x1="58" y1="2" x2="110" y2="2" stroke="#D4AF37" strokeWidth="2" />
              <polygon points="0,12 6,18 0,24 -6,18" fill="#F4F7FC" />
            </g>
            {/* Display Lockup */}
            <text
              x="270"
              y="118"
              textAnchor="middle"
              fill="#FFFFFF"
              stroke="#050814"
              strokeWidth="4"
              style={{ paintOrder: 'stroke fill', fontFamily: '"Barlow Condensed", sans-serif', fontWeight: 800, fontSize: '64px', letterSpacing: '0.06em' }}
            >
              ONE SHOT
            </text>
            <line x1="115" y1="132" x2="425" y2="132" stroke="#38BDF8" strokeWidth="1.5" opacity="0.85" />
            <text
              x="270"
              y="160"
              textAnchor="middle"
              fill="#F0D77D"
              style={{ fontFamily: '"Barlow Condensed", sans-serif', fontWeight: 700, fontSize: '26px', letterSpacing: '0.32em' }}
            >
              ONE CROWN
            </text>
          </svg>

          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
            <RibbonTag label={`ฤดูกาล ${league.seasonYear}`} value="8 ทีม" tone="white" />
            <RoundStepStrip
              label="รอบ"
              total={7}
              active={Math.min(league.currentRound, 7)}
              completedUpTo={Math.max(0, league.currentRound - 1)}
            />
          </div>
        </div>

        {/* Center-Lower Primary Start CTA & Diamond Navigation Buttons */}
        <div className="flex flex-col items-center gap-2.5 w-full max-w-2xl mb-2 mt-auto">
          <button
            type="button"
            data-start="true"
            onClick={() => (league.seasonComplete ? onNavigate('ceremony') : onPlayMatch())}
            className="w-full max-w-xs py-3.5 px-8 bg-[#1D4ED8] hover:bg-[#2563EB] active:scale-[0.99] text-white font-display text-2xl font-bold tracking-[0.06em] chamfer-slant border-2 border-white/85 shadow-[0_0_28px_rgba(37,99,235,0.65)] transition-all whitespace-nowrap"
          >
            {league.seasonComplete ? 'พิธีมอบถ้วยแชมป์' : `เล่นรอบที่ ${league.currentRound}`}
          </button>

          {!league.seasonComplete && rivalTeam && (
            <p className="text-xs text-[#DCE4F0] tracking-wide bg-[#081229]/90 px-4 py-1 border border-white/20 chamfer-slant">
              นัดถัดไป: <span className="font-semibold text-white">{playerChar.callsign}</span> ปะทะ{' '}
              <span className="font-semibold text-[#FDE68A]">{rivalTeam.name}</span>
              <span className="text-slate-300"> · {rivalTeam.archetypeLabel}</span>
            </p>
          )}

          {/* Primary Menu Hub Links Styled with Reference Diamond Crests */}
          <nav aria-label="เมนูหลัก" className="grid grid-cols-3 gap-2.5 w-full mt-1">
            <button
              type="button"
              onClick={() => onNavigate('creator')}
              className="group flex flex-col sm:flex-row items-center justify-center gap-2 py-2 px-3 bg-[#081229]/92 hover:bg-[#0F214C] border border-white/20 hover:border-[#38BDF8] text-[#DCE4F0] hover:text-white text-xs sm:text-sm font-bold chamfer-slant transition-colors whitespace-nowrap"
            >
              <DiamondFrame size={34} accent="white">
                <UserRound className="w-3.5 h-3.5 text-[#38BDF8]" />
              </DiamondFrame>
              <span>ตัวละครและแฟชั่น</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('league')}
              className="group flex flex-col sm:flex-row items-center justify-center gap-2 py-2 px-3 bg-[#081229]/92 hover:bg-[#0F214C] border border-white/20 hover:border-[#38BDF8] text-[#DCE4F0] hover:text-white text-xs sm:text-sm font-bold chamfer-slant transition-colors whitespace-nowrap"
            >
              <DiamondFrame size={34} accent="cobalt">
                <Calendar className="w-3.5 h-3.5 text-white" />
              </DiamondFrame>
              <span>ตารางลีก</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('trophy')}
              className="group flex flex-col sm:flex-row items-center justify-center gap-2 py-2 px-3 bg-[#081229]/92 hover:bg-[#0F214C] border border-white/20 hover:border-[#D4AF37] text-[#DCE4F0] hover:text-white text-xs sm:text-sm font-bold chamfer-slant transition-colors whitespace-nowrap"
            >
              <DiamondFrame size={34} accent="gold">
                {league.seasonComplete ? (
                  <Award className="w-3.5 h-3.5 text-[#FDE68A]" />
                ) : (
                  <Trophy className="w-3.5 h-3.5 text-[#FDE68A]" />
                )}
              </DiamondFrame>
              <span>ถ้วยแชมป์</span>
            </button>
          </nav>
        </div>

        {/* Single flat control hint line */}
        <p className="text-[11px] sm:text-xs text-[#94a3b8] tracking-wide text-center">
          A/D เดิน · W/Space กระโดด · S/C หมอบ · Shift แดช/สไลด์ · คลิกขวา เล็ง · คลิกซ้าย ยิง · F ยิงมือเดียว · Q/E กลั้นหายใจ · R รีโหลด · Esc พัก
        </p>
      </main>
    </div>
  );
}

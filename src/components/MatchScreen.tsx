import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../audio/sound';
import type { HUDMatchSnapshot, MatchStatsSide, TeamSpec } from '../data/types';
import { SniperArenaEngine } from '../engine/gameEngine';
import { GunShopModal } from '../guns';
import {
  ArcBreathGauge,
  DiamondActionCluster,
  DiamondFrame,
  PipMeter,
  RadialAmmoRing,
  RibbonTag,
  RoundStepStrip,
  ShieldCrest,
  ShotsCurrencyBadge,
} from './TacticalUI';
import { TeamLogo } from './TeamLogo';

interface MatchScreenProps {
  playerTeam: TeamSpec;
  enemyTeam: TeamSpec;
  bestOf: 3 | 5;
  armorMode: boolean;
  showTouchMode: 'auto' | 'on' | 'off';
  onToggleMute: () => void;
  onExitToLeague: () => void;
  onMatchComplete: (result: {
    winner: 'player' | 'enemy';
    playerRounds: number;
    enemyRounds: number;
    playerStats: MatchStatsSide;
    enemyStats: MatchStatsSide;
  }) => void;
}

export function MatchScreen({
  playerTeam,
  enemyTeam,
  bestOf,
  armorMode,
  showTouchMode,
  onToggleMute,
  onExitToLeague,
  onMatchComplete,
}: MatchScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SniperArenaEngine | null>(null);
  const completeCbRef = useRef(onMatchComplete);
  completeCbRef.current = onMatchComplete;
  const playerTeamRef = useRef(playerTeam);
  playerTeamRef.current = playerTeam;
  const enemyTeamRef = useRef(enemyTeam);
  enemyTeamRef.current = enemyTeam;

  const [hud, setHud] = useState<HUDMatchSnapshot | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shotGainPop, setShotGainPop] = useState<number | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const lastSeenGainIdRef = useRef<number>(0);

  // Track independent multi-touch joystick pointers
  const moveStickRef = useRef<{ pointerId: number | null; startX: number; knobX: number }>({
    pointerId: null,
    startX: 0,
    knobX: 0,
  });
  const [stickKnob, setStickKnob] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateTouch = () => {
      setIsTouchDevice(
        'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900
      );
    };
    updateTouch();
    window.addEventListener('resize', updateTouch);
    return () => window.removeEventListener('resize', updateTouch);
  }, []);

  // Mount isolated 60Hz Canvas Engine once per matchup (never tears down on live skin changes)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    document.body.dataset.state = 'playing';

    const engine = new SniperArenaEngine(
      canvas,
      playerTeamRef.current,
      enemyTeamRef.current,
      bestOf,
      armorMode,
      {
        onHudUpdate: (snap) => setHud(snap),
        onMatchFinish: (res) => completeCbRef.current(res),
      }
    );
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [playerTeam.id, enemyTeam.id, bestOf, armorMode]);

  useEffect(() => {
    if (!hud?.lastShotGain) return;
    if (hud.lastShotGain.id === lastSeenGainIdRef.current) return;
    lastSeenGainIdRef.current = hud.lastShotGain.id;
    setShotGainPop(hud.lastShotGain.amount);
    const timer = window.setTimeout(() => setShotGainPop(null), 1300);
    return () => window.clearTimeout(timer);
  }, [hud?.lastShotGain]);

  useEffect(() => {
    if (!shopNotice) return;
    const timer = window.setTimeout(() => setShopNotice(null), 2200);
    return () => window.clearTimeout(timer);
  }, [shopNotice]);

  const toggleShop = (nextOpen: boolean) => {
    setShopOpen(nextOpen);
    engineRef.current?.setModalPaused(nextOpen);
  };

  const showTouch =
    showTouchMode === 'on' || (showTouchMode === 'auto' && isTouchDevice);

  const setTouchFlag = (
    key: 'crouch' | 'jump' | 'dash' | 'fire' | 'quickShot' | 'holdBreath' | 'reload' | 'aimingActive',
    pointerId: number,
    val: boolean
  ) => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.input.setTouchButton(key, pointerId, val);
  };

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, '0')}`;
  };

  const winsNeeded = Math.ceil(bestOf / 2);

  return (
    <div
      className="relative w-full h-screen overflow-hidden bg-[#050814] select-none touch-none"
      onPointerDownCapture={() => audioEngine.unlock()}
    >
      {/* Isolated Live 60Hz Combat Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="arena-canvas"
        className="w-full h-full block cursor-crosshair"
      />

      {/* Pointer-events-none Reference-Matched Tactical HUD (>85% Center Clear) */}
      {hud && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4">
          {/* Top Row: Left Diamond Portrait + Center Shield Scoreboard + Right Diamond Portrait */}
          <div className="flex items-start justify-between gap-2">
            {/* Player Diamond Crest + Stacked Slanted Pip Meters */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 max-w-[33vw]">
              <DiamondFrame size={54} accent="white" active>
                <TeamLogo motif={playerTeam.logoMotif} color="#38BDF8" size={26} />
              </DiamondFrame>
              <div className="flex flex-col gap-1.5 w-[112px] sm:w-[168px]">
                <PipMeter
                  value={hud.playerHp}
                  max={hud.playerMaxHp}
                  tone="cobalt"
                  align="left"
                  height={11}
                  icon={<Heart className="w-3 h-3 text-[#38BDF8]" />}
                  label={hud.playerTag}
                  readout={`${hud.playerHp}`}
                />
                {hud.playerMaxArmor > 0 && (
                  <PipMeter
                    value={hud.playerArmor}
                    max={hud.playerMaxArmor}
                    tone="white"
                    align="left"
                    height={7}
                    icon={<Shield className="w-2.5 h-2.5 text-slate-300" />}
                    readout={`${hud.playerArmor}/${hud.playerMaxArmor}`}
                  />
                )}
              </div>
            </div>

            {/* Center Shield-Banner Scoreboard + Round Step Strip */}
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="flex items-center drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
                {/* Left White Chevron + Player Rounds */}
                <div className="hidden sm:flex items-center bg-[#F4F7FC] text-[#071024] text-[10px] font-extrabold px-2.5 py-1.5 chamfer-slant -mr-1.5 z-10">
                  {hud.playerTag}
                </div>
                <div className="flex items-center gap-2 bg-[#081229]/95 border border-white/25 pl-3 pr-2 py-1.5">
                  <span className="font-mono text-lg sm:text-xl font-extrabold text-[#38BDF8] tabular-nums leading-none">
                    {hud.playerRounds}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">/{winsNeeded}</span>
                </div>

                {/* Central White Shield Emblem */}
                <div className="-mb-2 z-20 mx-0.5">
                  <ShieldCrest
                    topText={`R${hud.roundNumber}`}
                    tone={hud.suddenDeath ? 'red' : 'white'}
                    icon={
                      <span className="text-[9px] font-extrabold text-[#1D4ED8] leading-none">
                        {hud.suddenDeath ? 'SD' : `BO${bestOf}`}
                      </span>
                    }
                  />
                </div>

                {/* Right Enemy Rounds + Clock Panel */}
                <div className="flex items-center gap-2 bg-[#081229]/95 border border-white/25 pl-2 pr-3 py-1.5">
                  <span className="text-[10px] text-slate-400 font-mono">/{winsNeeded}</span>
                  <span className="font-mono text-lg sm:text-xl font-extrabold text-rose-400 tabular-nums leading-none">
                    {hud.enemyRounds}
                  </span>
                </div>
                <div
                  className={`hidden sm:flex items-center gap-1.5 text-[11px] font-mono font-extrabold px-2.5 py-1.5 chamfer-slant -ml-1.5 z-10 tabular-nums ${
                    hud.suddenDeath
                      ? 'bg-rose-500 text-white'
                      : 'bg-[#F4F7FC] text-[#071024]'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  <span>{hud.suddenDeath ? 'เสมอตายไว' : formatTime(hud.timerSec)}</span>
                </div>
              </div>

              {/* Compact Round Pip Strip (Reference Style) */}
              <div className="hidden md:flex">
                <RoundStepStrip
                  label="รอบ"
                  total={bestOf}
                  active={Math.min(hud.roundNumber, bestOf)}
                  completedUpTo={Math.max(0, hud.roundNumber - 1)}
                />
              </div>
              <div
                className={`sm:hidden inline-flex items-center gap-1 px-2 py-0.5 bg-[#F4F7FC] text-[#071024] font-mono text-[10px] font-extrabold tabular-nums chamfer-sm ${
                  hud.suddenDeath ? 'bg-rose-500 text-white' : ''
                }`}
              >
                <Clock className="w-2.5 h-2.5" />
                <span>{hud.suddenDeath ? 'เสมอตายไว' : formatTime(hud.timerSec)}</span>
              </div>
            </div>

            {/* Enemy Diamond Crest + Utility Buttons */}
            <div className="flex items-start gap-2 max-w-[36vw]">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex flex-col gap-1.5 w-[108px] sm:w-[160px]">
                  <PipMeter
                    value={hud.enemyHp}
                    max={hud.enemyMaxHp}
                    tone="red"
                    align="right"
                    height={11}
                    icon={<Heart className="w-3 h-3 text-rose-400" />}
                    label={hud.enemyTag}
                    readout={`${hud.enemyHp}`}
                  />
                  {hud.enemyMaxArmor > 0 && (
                    <PipMeter
                      value={hud.enemyArmor}
                      max={hud.enemyMaxArmor}
                      tone="white"
                      align="right"
                      height={7}
                      icon={<Shield className="w-2.5 h-2.5 text-slate-300" />}
                      readout={`${hud.enemyArmor}/${hud.enemyMaxArmor}`}
                    />
                  )}
                </div>
                <DiamondFrame size={54} accent="red" active>
                  <TeamLogo motif={enemyTeam.logoMotif} color="#FB7185" size={26} />
                </DiamondFrame>
              </div>

              <div data-hud-interactive="true" className="pointer-events-auto flex flex-col sm:flex-row items-end sm:items-center gap-1.5 mt-1">
                <ShotsCurrencyBadge shots={hud.shots} gainDelta={shotGainPop} compact />
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="open-armory-btn"
                  aria-label="เปิดร้านสกินปืน SKIN / ARMORY"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleShop(true);
                  }}
                  className="h-9 px-2.5 flex items-center gap-1.5 bg-[#081229]/95 border border-[#38BDF8]/70 hover:bg-[#0F214C] hover:border-white text-white text-[11px] font-display font-bold tracking-wider chamfer-slant transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FDE68A]" />
                  <span>SKIN / ARMORY</span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={hud.muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  className="w-9 h-9 flex items-center justify-center bg-[#081229]/92 border border-white/25 hover:border-[#38BDF8] text-slate-100 chamfer-sm transition-colors"
                >
                  {hud.muted ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#38BDF8]" />
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="พักการแข่งขัน"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.togglePause();
                  }}
                  className="w-9 h-9 flex items-center justify-center bg-[#081229]/92 border border-white/25 hover:border-[#38BDF8] text-slate-100 chamfer-sm transition-colors"
                >
                  <Pause className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Center Transient Banner (Round / Headshot / Sudden Death) */}
          {hud.lastBanner && hud.phase !== 'paused' && hud.phase !== 'match_end' && (
            <div className="self-center -mt-12 text-center">
              <div
                className={`inline-block font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-[0.08em] drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)] ${
                  hud.lastBanner.accent === 'gold'
                    ? 'text-[#FDE68A]'
                    : hud.lastBanner.accent === 'red'
                    ? 'text-rose-400'
                    : 'text-[#38BDF8]'
                }`}
              >
                {hud.lastBanner.text}
              </div>
              <div className="mt-0.5">
                <RibbonTag
                  label={hud.lastBanner.subtext}
                  tone={hud.lastBanner.accent === 'gold' ? 'gold' : 'cobalt'}
                />
              </div>
            </div>
          )}

          {/* Bottom Row: Radial Ammo Wheel + Curved Arc Breath Gauge + 3-Diamond Cluster */}
          <div className="flex items-end justify-between gap-3">
            {/* Bottom-Left: Segmented Radial Ammo Ring (with interactive R reload on touch) */}
            <RadialAmmoRing
              ammo={hud.ammo}
              magSize={hud.magSize}
              reloading={hud.reloading}
              reloadProgress={hud.reloadProgress}
              weaponName={hud.weaponName}
              stanceLabel={hud.stanceLabel}
              interactive={showTouch && hud.phase === 'live'}
              onReload={(pointerId, down) => setTouchFlag('reload', pointerId, down)}
            />

            {/* Bottom-Center: Curved Arc Gauge + 3 Teardrop Status Nodes (shown above touch pads on mobile while charging/holding breath) */}
            <div
              className={`${
                hud.charging || hud.holdingBreath
                  ? 'fixed left-1/2 -translate-x-1/2 bottom-[218px] md:static md:translate-x-0 flex scale-90 md:scale-100'
                  : 'hidden md:flex'
              } flex-col items-center`}
            >
              <ArcBreathGauge
                breathPct={hud.breath}
                holdingBreath={hud.holdingBreath}
                charging={Boolean(hud.charging)}
                chargeRatio={hud.chargeRatio ?? 0}
                dashReady={hud.dashCooldown <= 0.02}
                aiming={hud.holdingBreath}
                reloading={hud.reloading}
                labelValue={`${hud.breath}`}
              />
            </div>

            {/* Bottom-Right: Compact Damage Feed + Unified Diamond Action Cluster */}
            <div className="flex items-end gap-3">
              {!showTouch && (
                <div className="hidden sm:flex flex-col items-end gap-1 pb-1">
                  {hud.damageFeed.slice(-3).map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#081229]/90 border border-white/15 chamfer-sm px-2.5 py-1 text-[11px] font-mono font-semibold"
                      style={{ color: item.color }}
                    >
                      {item.text}
                    </div>
                  ))}
                </div>
              )}
              <DiamondActionCluster
                dashReady={hud.dashCooldown <= 0.02}
                dashPct={Math.max(0, 1 - hud.dashCooldown)}
                quickReady={!hud.reloading && hud.ammo > 0}
                holdingBreath={hud.holdingBreath}
                breathPct={hud.breath}
                interactive={showTouch && hud.phase === 'live'}
                onPress={(key, pointerId, down) => setTouchFlag(key, pointerId, down)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Left Analog Move Pad only (old right-side 2x2 square buttons removed; unified DiamondActionCluster handles all actions) */}
      {showTouch && hud && hud.phase === 'live' && (
        <div
          data-hud-interactive="true"
          className="fixed left-4 bottom-24 z-20 pointer-events-none"
        >
          <div
            data-testid="touch-move-stick"
            className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#060C1E]/75 border-2 border-[#38BDF8]/65 shadow-[0_0_20px_rgba(14,165,233,0.3)] flex items-center justify-center touch-none"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore capture errors
              }
              moveStickRef.current = { pointerId: e.pointerId, startX: e.clientX, knobX: 0 };
            }}
            onPointerMove={(e) => {
              if (moveStickRef.current.pointerId !== e.pointerId) return;
              const dx = Math.max(-40, Math.min(40, e.clientX - moveStickRef.current.startX));
              moveStickRef.current.knobX = dx;
              setStickKnob(dx);
              if (engineRef.current) engineRef.current.input.touch.moveX = dx / 40;
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              if (moveStickRef.current.pointerId !== e.pointerId) return;
              moveStickRef.current = { pointerId: null, startX: 0, knobX: 0 };
              setStickKnob(0);
              if (engineRef.current) engineRef.current.input.touch.moveX = 0;
            }}
            onPointerCancel={(e) => {
              e.stopPropagation();
              if (moveStickRef.current.pointerId !== e.pointerId) return;
              moveStickRef.current = { pointerId: null, startX: 0, knobX: 0 };
              setStickKnob(0);
              if (engineRef.current) engineRef.current.input.touch.moveX = 0;
            }}
            onLostPointerCapture={(e) => {
              if (moveStickRef.current.pointerId !== e.pointerId) return;
              moveStickRef.current = { pointerId: null, startX: 0, knobX: 0 };
              setStickKnob(0);
              if (engineRef.current) engineRef.current.input.touch.moveX = 0;
            }}
          >
            <div
              className="w-11 h-11 rounded-full bg-[#1D4ED8] border-2 border-white shadow-[0_0_12px_rgba(56,189,248,0.6)]"
              style={{ transform: `translateX(${stickKnob}px)` }}
            />
          </div>
        </div>
      )}

      {/* Skin / Armory Notice Toast */}
      {shopNotice && (
        <div className="pointer-events-none fixed top-20 right-4 z-[60] bg-[#081229]/95 border border-[#FDE68A]/70 text-[#FDE68A] text-xs font-bold px-3.5 py-2 chamfer-slant shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
          {shopNotice}
        </div>
      )}

      {/* Skin / Armory Shop Modal (updates equipped gun & VFX live without page reload) */}
      {hud && (
        <GunShopModal
          open={shopOpen}
          shots={hud.shots}
          unlockedSkins={hud.unlockedSkins}
          equippedSkinId={hud.equippedSkinId}
          weaponId={hud.weaponId}
          onClose={() => toggleShop(false)}
          onNotice={setShopNotice}
        />
      )}

      {/* Pause Modal (Reference Diamond-Crest Styling) */}
      {hud && hud.phase === 'paused' && !shopOpen && (
        <div
          data-hud-interactive="true"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="relative w-full max-w-sm esports-grid-bg border-2 border-white/30 chamfer-card px-6 pb-6 pt-10 text-center shadow-[0_18px_48px_rgba(0,0,0,0.75)]">
            <div className="absolute -top-7 left-1/2 -translate-x-1/2">
              <ShieldCrest topText={`R${hud.roundNumber}`} icon={<Pause className="w-3.5 h-3.5" />} />
            </div>
            <h2 className="font-display text-3xl font-bold tracking-wide text-white mb-5">
              พักการแข่งขัน
            </h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="w-full py-3 bg-[#1D4ED8] hover:bg-[#2563EB] border border-white/70 text-white font-display text-xl font-bold tracking-wide chamfer-slant inline-flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(37,99,235,0.5)]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>เล่นต่อ</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartMatch()}
                className="w-full py-2.5 bg-[#0F1C3F] hover:bg-[#172B5E] border border-white/25 text-white text-sm font-semibold tracking-wide chamfer-sm inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>เริ่มแมตช์ใหม่</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  onExitToLeague();
                }}
                className="w-full py-2.5 border border-white/15 hover:border-rose-400 text-slate-300 hover:text-rose-300 text-sm font-semibold tracking-wide chamfer-sm"
              >
                กลับไปหน้าตารางลีก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Complete Modal */}
      {hud && hud.phase === 'match_end' && (
        <div
          data-hud-interactive="true"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4"
        >
          <div className="relative w-full max-w-md esports-grid-bg border-2 border-[#D4AF37]/70 chamfer-card px-6 pb-6 pt-10 text-center shadow-[0_18px_48px_rgba(0,0,0,0.8)]">
            <div className="absolute -top-7 left-1/2 -translate-x-1/2">
              <ShieldCrest
                topText={`${hud.playerRounds}:${hud.enemyRounds}`}
                tone={hud.matchWinner === 'player' ? 'gold' : 'red'}
              />
            </div>
            <div className="mb-1">
              <RibbonTag
                label="ผลการแข่งขัน"
                tone={hud.matchWinner === 'player' ? 'gold' : 'cobalt'}
              />
            </div>
            <h2 className="font-display text-4xl font-extrabold tracking-wide text-white mt-2">
              {hud.matchWinner === 'player' ? 'ชัยชนะ!' : 'พ่ายแพ้'}
            </h2>
            <div className="grid grid-cols-3 gap-2 my-5 bg-[#060C1E]/90 border border-white/15 p-3 text-xs chamfer-sm">
              <div>
                <div className="text-slate-400">เฮดช็อต</div>
                <div className="font-mono text-xl font-bold text-[#FDE68A] tabular-nums">
                  {hud.playerStats.headshots}
                </div>
              </div>
              <div>
                <div className="text-slate-400">ความแม่นยำ</div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">
                  {hud.playerStats.shotsFired > 0
                    ? Math.round((hud.playerStats.shotsHit / hud.playerStats.shotsFired) * 100)
                    : 0}
                  %
                </div>
              </div>
              <div>
                <div className="text-slate-400">ดาเมจรวม</div>
                <div className="font-mono text-xl font-bold text-[#38BDF8] tabular-nums">
                  {hud.playerStats.damageDealt}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitToLeague}
              className="w-full py-3.5 bg-[#1D4ED8] hover:bg-[#2563EB] border border-white/75 text-white font-display text-xl font-bold tracking-wide chamfer-slant shadow-[0_0_20px_rgba(37,99,235,0.5)]"
            >
              ไปต่อในลีก
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

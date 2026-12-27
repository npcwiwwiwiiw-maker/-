import type { PointerEvent, ReactNode } from 'react';
import { ChevronsDown, ChevronsUp, Crosshair, Droplet, Flame, Shield, Wind, Zap } from 'lucide-react';

/**
 * 45-degree rotated white-beveled diamond avatar/logo frame matching the reference sheet.
 */
export function DiamondFrame({
  children,
  size = 52,
  accent = 'white',
  active = false,
  className = '',
}: {
  children: ReactNode;
  size?: number;
  accent?: 'white' | 'cobalt' | 'cyan' | 'red' | 'gold';
  active?: boolean;
  className?: string;
}) {
  const outerMap = {
    white: 'bg-[#F1F5F9] border-white/90',
    cobalt: 'bg-[#1D4ED8] border-[#60A5FA]',
    cyan: 'bg-[#0EA5E9] border-[#7DD3FC]',
    red: 'bg-[#E11D48] border-[#FDA4AF]',
    gold: 'bg-[#D4AF37] border-[#FDE68A]',
  };
  const glowMap = {
    white: 'shadow-[0_0_16px_rgba(226,232,240,0.28)]',
    cobalt: 'shadow-[0_0_18px_rgba(37,99,235,0.55)]',
    cyan: 'shadow-[0_0_18px_rgba(0,229,255,0.5)]',
    red: 'shadow-[0_0_18px_rgba(244,63,94,0.45)]',
    gold: 'shadow-[0_0_18px_rgba(212,175,55,0.5)]',
  };
  const box = Math.round(size * 0.72);

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className={`absolute rotate-45 border-2 ${outerMap[accent]} ${active ? glowMap[accent] : 'shadow-[0_2px_10px_rgba(0,0,0,0.5)]'}`}
        style={{ width: box, height: box }}
      >
        <div className="w-full h-full bg-[#091229] border border-[#050814]/80" />
      </div>
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
}

/**
 * White scalloped rosette crest badge (matches reference circular rank/season seal).
 */
export function RosetteBadge({
  children,
  size = 56,
  tone = 'white',
}: {
  children: ReactNode;
  size?: number;
  tone?: 'white' | 'cyan' | 'cobalt' | 'gold';
}) {
  const strokeColor =
    tone === 'cyan' ? '#38BDF8' : tone === 'cobalt' ? '#3B82F6' : tone === 'gold' ? '#F0D77D' : '#F1F5F9';
  const innerBg =
    tone === 'cyan' ? '#0C4A6E' : tone === 'cobalt' ? '#1E3A8A' : tone === 'gold' ? '#3B2C08' : '#0B1328';

  // Build subtle scalloped starburst outer path
  const teeth = 20;
  const rOut = 48;
  const rIn = 42;
  const points: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? rOut : rIn;
    points.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
  }

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 w-full h-full drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
        aria-hidden="true"
      >
        <polygon points={points.join(' ')} fill={strokeColor} stroke="#050814" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="35" fill="#0B1633" stroke={strokeColor} strokeWidth="2.5" />
        <circle cx="50" cy="50" r="30" fill={innerBg} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      </svg>
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
}

/**
 * Blue/white swallow-tail ribbon flag tag (inspired by reference XP / ROUND ribbon).
 */
export function RibbonTag({
  label,
  value,
  tone = 'cobalt',
}: {
  label: string;
  value?: string | number;
  tone?: 'cobalt' | 'white' | 'gold' | 'cyan';
}) {
  const palette = {
    cobalt: 'bg-[#1D4ED8] text-white border-[#60A5FA]/70',
    white: 'bg-[#F1F5F9] text-[#0A1228] border-white',
    gold: 'bg-[#D4AF37] text-[#050814] border-[#FDE68A]',
    cyan: 'bg-[#0284C7] text-white border-[#7DD3FC]/70',
  };
  return (
    <div className="inline-flex items-center gap-0 shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
      <span
        className={`px-3 py-1 text-[11px] font-bold tracking-wide border chamfer-ribbon-l whitespace-nowrap ${palette[tone]}`}
      >
        {label}
      </span>
      {value !== undefined && (
        <span className="px-2.5 py-1 text-xs font-mono font-bold tabular-nums bg-[#0A132C] text-[#38BDF8] border border-l-0 border-[#38BDF8]/50 chamfer-ribbon-r whitespace-nowrap">
          {value}
        </span>
      )}
    </div>
  );
}

/**
 * Central white shield-banner crest (matches top-center reference scoreboard crest).
 */
export function ShieldCrest({
  topText,
  icon,
  tone = 'white',
}: {
  topText: string | number;
  icon?: ReactNode;
  tone?: 'white' | 'gold' | 'red';
}) {
  const bg = tone === 'gold' ? '#FDE68A' : tone === 'red' ? '#FECDD3' : '#F4F7FC';
  const border = tone === 'gold' ? '#D4AF37' : tone === 'red' ? '#F43F5E' : '#FFFFFF';
  return (
    <div
      className="relative w-12 h-14 sm:w-14 sm:h-16 flex flex-col items-center justify-center shrink-0 drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
      style={{
        clipPath: 'polygon(0 0, 100% 0, 100% 68%, 50% 100%, 0 68%)',
        backgroundColor: border,
      }}
    >
      <div
        className="w-[calc(100%-4px)] h-[calc(100%-4px)] flex flex-col items-center justify-center pt-0.5 pb-2"
        style={{
          clipPath: 'polygon(0 0, 100% 0, 100% 67%, 50% 99%, 0 67%)',
          backgroundColor: bg,
        }}
      >
        <span className="font-mono text-sm sm:text-base font-extrabold leading-none text-[#071024] tabular-nums">
          {topText}
        </span>
        {icon && <div className="mt-1 text-[#1D4ED8]">{icon}</div>}
      </div>
    </div>
  );
}

/**
 * Slanted energy/health bar with glowing white vertical leading pip (signature reference motif).
 */
export function PipMeter({
  value,
  max,
  tone = 'cobalt',
  align = 'left',
  height = 12,
  label,
  readout,
  icon,
}: {
  value: number;
  max: number;
  tone?: 'cobalt' | 'cyan' | 'white' | 'red' | 'gold';
  align?: 'left' | 'right';
  height?: number;
  label?: string;
  readout?: string;
  icon?: ReactNode;
}) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const fillGrad = {
    cobalt: 'linear-gradient(90deg, #1E3A8A 0%, #2563EB 60%, #38BDF8 100%)',
    cyan: 'linear-gradient(90deg, #0284C7 0%, #0EA5E9 55%, #67E8F9 100%)',
    white: 'linear-gradient(90deg, #64748B 0%, #CBD5E1 65%, #FFFFFF 100%)',
    red: 'linear-gradient(90deg, #881337 0%, #E11D48 60%, #FB7185 100%)',
    gold: 'linear-gradient(90deg, #92400E 0%, #D4AF37 60%, #FEF08A 100%)',
  }[tone];

  const pipLeft = align === 'left' ? `${ratio * 100}%` : `${(1 - ratio) * 100}%`;

  return (
    <div className="w-full min-w-0">
      {(label || readout || icon) && (
        <div
          className={`flex items-center justify-between gap-2 text-[11px] font-bold leading-none mb-1 ${
            align === 'right' ? 'flex-row-reverse' : ''
          }`}
        >
          <span className="inline-flex items-center gap-1 text-[#DCE4F0] truncate">
            {icon}
            {label && <span>{label}</span>}
          </span>
          {readout && (
            <span className="font-mono text-xs font-extrabold text-white tabular-nums shrink-0">
              {readout}
            </span>
          )}
        </div>
      )}
      <div
        className="relative w-full bg-[#091124]/95 border border-white/15 overflow-visible"
        style={{
          height,
          transform: align === 'left' ? 'skewX(-16deg)' : 'skewX(16deg)',
        }}
      >
        <div
          className="absolute inset-y-0 transition-all duration-100"
          style={{
            width: `${ratio * 100}%`,
            left: align === 'left' ? 0 : undefined,
            right: align === 'right' ? 0 : undefined,
            background: fillGrad,
          }}
        />
        {ratio > 0.015 && (
          <div
            className="absolute -top-[3px] -bottom-[3px] w-[3px] bg-white shadow-[0_0_8px_#FFFFFF,0_0_14px_#38BDF8]"
            style={{ left: `calc(${pipLeft} - 1.5px)` }}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Exact reference-style ROUND step strip: white chevron label + numbered boxes with glowing active step.
 */
export function RoundStepStrip({
  label = 'รอบ',
  total,
  active,
  completedUpTo = 0,
  onSelect,
}: {
  label?: string;
  total: number;
  active: number;
  completedUpTo?: number;
  onSelect?: (round: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 bg-[#060C1E]/88 border border-white/15 p-1 shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
      <span className="bg-[#F4F7FC] text-[#071024] text-[10px] sm:text-[11px] font-extrabold tracking-wider px-2.5 py-1 chamfer-slant whitespace-nowrap">
        {label}
      </span>
      <div className="flex items-center gap-1">
        {Array.from({ length: total }).map((_, idx) => {
          const n = idx + 1;
          const isAct = n === active;
          const isDone = n <= completedUpTo && !isAct;
          const baseCls =
            'min-w-[24px] h-[24px] px-1.5 inline-flex items-center justify-center font-mono text-[11px] font-bold tabular-nums border transition-colors';
          const stateCls = isAct
            ? 'bg-[#1D4ED8] border-[#7DD3FC] text-white shadow-[0_0_12px_rgba(56,189,248,0.65)]'
            : isDone
            ? 'bg-[#0E2148] border-[#D4AF37]/60 text-[#FDE68A]'
            : 'bg-[#0B142B] border-white/12 text-slate-400 hover:text-white';
          return onSelect ? (
            <button
              key={n}
              type="button"
              onClick={() => onSelect(n)}
              className={`${baseCls} ${stateCls}`}
            >
              {n}
            </button>
          ) : (
            <span key={n} className={`${baseCls} ${stateCls}`}>
              {n}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Curved bottom arc gauge with glowing white pip & 3 teardrop state indicators (signature reference widget).
 */
export function ArcBreathGauge({
  breathPct,
  holdingBreath,
  charging = false,
  chargeRatio = 0,
  dashReady,
  aiming,
  reloading,
  labelValue,
}: {
  breathPct: number;
  holdingBreath: boolean;
  charging?: boolean;
  chargeRatio?: number;
  dashReady: boolean;
  aiming: boolean;
  reloading: boolean;
  labelValue: string | number;
}) {
  const chargePctNum = Math.max(0, Math.min(100, Math.round(chargeRatio * 100)));
  const clamped = charging
    ? Math.max(0, Math.min(1, chargeRatio))
    : Math.max(0, Math.min(1, breathPct / 100));
  const displayLabel = charging ? `${chargePctNum}%` : labelValue;

  // Shallow concave arc from (24,18) curving down through (110,48) to (196,18)
  const pathD = 'M 24 18 Q 110 56 196 18';
  const totalLen = 186;
  const dashOffset = totalLen * (1 - clamped);
  // Point along quadratic curve at t = clamped for glowing white needle marker
  const t = clamped;
  const mt = 1 - t;
  const pipX = mt * mt * 24 + 2 * mt * t * 110 + t * t * 196;
  const pipY = mt * mt * 18 + 2 * mt * t * 56 + t * t * 18;

  const droplets = [
    { x: 64, y: 45, active: dashReady, color: '#0EA5E9', title: 'แดชพร้อม' },
    { x: 110, y: 52, active: aiming || holdingBreath || charging, color: charging ? '#F59E0B' : '#2563EB', title: 'โฟกัสเล็ง' },
    { x: 156, y: 45, active: !reloading, color: '#F8FAFC', title: 'กระสุนพร้อม' },
  ];

  return (
    <div
      data-testid="arc-breath-charge-gauge"
      data-charging={charging ? 'true' : 'false'}
      data-charge-pct={chargePctNum}
      className="relative w-[220px] h-[64px] flex flex-col items-center justify-end pointer-events-none select-none"
    >
      <svg viewBox="0 0 220 66" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="arcBreathGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={charging ? '#F59E0B' : '#0EA5E9'} />
            <stop offset="55%" stopColor={charging || holdingBreath ? '#FDE047' : '#2563EB'} />
            <stop offset="100%" stopColor={charging ? '#FFFFFF' : '#67E8F9'} />
          </linearGradient>
          <filter id="whitePipGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle outer orbital hairline */}
        <path d="M 10 18 Q 110 64 210 18" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
        {/* Track */}
        <path d={pathD} fill="none" stroke="#091229" strokeWidth="10" strokeLinecap="round" />
        <path d={pathD} fill="none" stroke="rgba(226,232,240,0.28)" strokeWidth="10" strokeLinecap="round" opacity="0.2" />
        {/* Active Arc */}
        <path
          d={pathD}
          fill="none"
          stroke="url(#arcBreathGrad)"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={totalLen}
          strokeDashoffset={dashOffset}
        />
        {/* Glowing leading pip */}
        {clamped > 0.02 && (
          <circle
            cx={pipX}
            cy={pipY}
            r="4.2"
            fill="#FFFFFF"
            filter="url(#whitePipGlow)"
          />
        )}
        {/* Readout pill centered above arc curve */}
        <rect
          x="84"
          y="4"
          width="52"
          height="20"
          rx="3"
          fill="#071024"
          fillOpacity="0.92"
          stroke={charging ? 'rgba(253,224,71,0.8)' : 'rgba(241,245,249,0.4)'}
          strokeWidth="1"
        />
        <text
          x="110"
          y="18"
          textAnchor="middle"
          fill={charging ? '#FDE047' : '#FFFFFF'}
          fontSize="12"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {displayLabel}
        </text>
        {/* 3 signature teardrop indicators */}
        {droplets.map((d, i) => (
          <g key={i} transform={`translate(${d.x}, ${d.y})`}>
            <path
              d="M 0 -7 C 4.5 -1, 5.5 4.5, 0 6.5 C -5.5 4.5, -4.5 -1, 0 -7 Z"
              fill={d.active ? d.color : '#1E293B'}
              stroke={d.active ? '#FFFFFF' : 'rgba(148,163,184,0.35)'}
              strokeWidth="0.9"
              opacity={d.active ? 1 : 0.45}
            />
          </g>
        ))}
      </svg>
      {charging ? (
        <span
          data-testid="hud-charge-active"
          className="absolute -top-4 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#FDE047] text-[#071024] font-mono text-[9px] font-extrabold tracking-widest uppercase chamfer-sm shadow-[0_0_12px_rgba(253,224,71,0.75)] whitespace-nowrap"
        >
          {chargePctNum >= 99 ? 'MAX CHARGE' : `CHARGING ${chargePctNum}%`}
        </span>
      ) : (
        holdingBreath && (
          <span
            data-testid="hud-overcharge-active"
            className="absolute -top-4 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#FDE047] text-[#071024] font-mono text-[9px] font-extrabold tracking-widest uppercase chamfer-sm shadow-[0_0_12px_rgba(253,224,71,0.75)] whitespace-nowrap"
          >
            OVERCHARGE
          </span>
        )
      )}
    </div>
  );
}

/**
 * Segmented radial magazine ring with flanking circular action badges (matches middle-right reference wheel).
 */
export function RadialAmmoRing({
  ammo,
  magSize,
  reloading,
  reloadProgress,
  weaponName,
  stanceLabel,
  interactive = false,
  onReload,
}: {
  ammo: number;
  magSize: number;
  reloading: boolean;
  reloadProgress: number;
  weaponName: string;
  stanceLabel: string;
  interactive?: boolean;
  onReload?: (pointerId: number, down: boolean) => void;
}) {
  const segCount = Math.max(1, magSize);
  const r = 27;
  const circ = 2 * Math.PI * r;
  const gap = 5;
  const segLen = Math.max(4, (circ - segCount * gap) / segCount);

  return (
    <div className="flex items-center gap-2.5 bg-[#060C1E]/90 border border-white/18 chamfer-sm px-2.5 sm:px-3 py-2 shadow-[0_6px_22px_rgba(0,0,0,0.55)]">
      {/* Flanking badge: Reload (R) — interactive button on touch devices */}
      <div
        data-hud-interactive={interactive ? 'true' : undefined}
        className={`${interactive ? 'flex' : 'hidden sm:flex'} flex-col items-center gap-0.5`}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="รีโหลด [R]"
          disabled={!interactive}
          onPointerDown={
            interactive && onReload
              ? (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors
                  }
                  onReload(e.pointerId, true);
                }
              : undefined
          }
          onPointerUp={
            interactive && onReload
              ? (e) => {
                  e.stopPropagation();
                  onReload(e.pointerId, false);
                }
              : undefined
          }
          onPointerCancel={
            interactive && onReload
              ? (e) => {
                  e.stopPropagation();
                  onReload(e.pointerId, false);
                }
              : undefined
          }
          onLostPointerCapture={
            interactive && onReload
              ? (e) => {
                  onReload(e.pointerId, false);
                }
              : undefined
          }
          className={`${interactive ? 'w-9 h-9 pointer-events-auto active:scale-95 touch-none' : 'w-7 h-7 pointer-events-none'} rounded-full flex items-center justify-center border-2 transition-transform ${
            reloading
              ? 'bg-[#D4AF37]/25 border-[#FDE047] text-[#FDE047]'
              : 'bg-[#0C1733] border-white/45 text-white shadow-[0_0_10px_rgba(56,189,248,0.28)]'
          }`}
        >
          <Flame className={interactive ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
        </button>
        <span className="font-mono text-[9px] font-bold text-slate-300">R</span>
      </div>

      {/* Center Segmented Radial Ring */}
      <div className="relative w-[68px] h-[68px] flex items-center justify-center shrink-0">
        <svg viewBox="0 0 72 72" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="36" cy="36" r="32" fill="#09132B" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          <circle cx="36" cy="36" r="20" fill="#0B1A3D" stroke="rgba(56,189,248,0.45)" strokeWidth="1" />
          {Array.from({ length: segCount }).map((_, idx) => {
            const filled = reloading ? idx / segCount < reloadProgress : idx < ammo;
            const offset = -(idx * (segLen + gap));
            return (
              <circle
                key={idx}
                cx="36"
                cy="36"
                r={r}
                fill="none"
                stroke={reloading ? (filled ? '#FDE047' : '#1E293B') : filled ? (idx === ammo - 1 ? '#FFFFFF' : '#38BDF8') : '#1E293B'}
                strokeWidth="5.5"
                strokeDasharray={`${segLen} ${circ - segLen}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="relative z-10 text-center leading-none">
          {reloading ? (
            <div className="font-mono text-xs font-extrabold text-[#FDE047] tabular-nums">
              {Math.round(reloadProgress * 100)}%
            </div>
          ) : (
            <div className="font-mono text-base font-extrabold text-white tabular-nums">
              {ammo}
              <span className="text-[10px] text-slate-400">/{magSize}</span>
            </div>
          )}
        </div>
      </div>

      {/* Weapon meta + flanking shield/stance badge */}
      <div className="flex flex-col justify-center min-w-[96px]">
        <div className="text-[11px] font-bold text-white leading-tight truncate">{weaponName}</div>
        <div className="text-[10px] font-semibold text-[#38BDF8] mt-0.5 truncate">{stanceLabel}</div>
        <div className="flex items-center gap-1 mt-1.5">
          <Droplet className="w-3 h-3 text-[#38BDF8]" />
          <span className="text-[10px] font-mono text-slate-300 tabular-nums">
            {reloading ? 'กำลังรีโหลด' : `เหลือ ${ammo} นัด`}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Iconic stacked 3-diamond tactical action cluster from the right column of the reference sheet.
 * Top white diamond = Dash (Shift), Left royal-cobalt = Quick-Shot (F), Right ice-cyan = Breath (Q/E).
 */
export function DiamondActionCluster({
  dashReady,
  dashPct,
  quickReady,
  holdingBreath,
  breathPct,
  interactive = false,
  onPress,
}: {
  dashReady: boolean;
  dashPct: number;
  quickReady: boolean;
  holdingBreath: boolean;
  breathPct: number;
  interactive?: boolean;
  onPress?: (
    key: 'dash' | 'quickShot' | 'holdBreath' | 'fire' | 'jump' | 'crouch',
    pointerId: number,
    down: boolean
  ) => void;
}) {
  const makeHandlers = (k: 'dash' | 'quickShot' | 'holdBreath' | 'fire' | 'jump' | 'crouch') =>
    interactive && onPress
      ? {
          onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
            e.preventDefault();
            e.stopPropagation();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore capture errors
            }
            onPress(k, e.pointerId, true);
          },
          onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
            e.stopPropagation();
            onPress(k, e.pointerId, false);
          },
          onPointerCancel: (e: PointerEvent<HTMLButtonElement>) => {
            e.stopPropagation();
            onPress(k, e.pointerId, false);
          },
          onLostPointerCapture: (e: PointerEvent<HTMLButtonElement>) => {
            onPress(k, e.pointerId, false);
          },
        }
      : {};

  // Unified touch layout: new 4-diamond tactical pad + flanking circular F / Q-E badges
  if (interactive) {
    const dCls =
      'w-12 h-12 rotate-45 flex items-center justify-center border-2 transition-transform pointer-events-auto active:scale-95 touch-none';
    const circleCls =
      'w-10 h-10 rounded-full flex flex-col items-center justify-center border-2 pointer-events-auto active:scale-95 transition-transform touch-none';

    return (
      <div data-hud-interactive="true" className="flex items-end gap-2 select-none">
        {/* Flanking circular tactical icons (reference radial motif) */}
        <div className="flex flex-col items-center gap-2 pb-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="ยิงมือเดียว [F]"
            {...makeHandlers('quickShot')}
            className={`${circleCls} ${
              quickReady
                ? 'bg-[#0C1D42]/95 border-[#60A5FA] text-[#93C5FD] shadow-[0_0_12px_rgba(37,99,235,0.45)]'
                : 'bg-[#0B1429]/85 border-slate-700 text-slate-500'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="font-mono text-[8px] font-extrabold leading-none mt-0.5">F</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="กลั้นหายใจ [Q/E]"
            {...makeHandlers('holdBreath')}
            className={`${circleCls} ${
              holdingBreath
                ? 'bg-[#FDE047] border-white text-[#071024] shadow-[0_0_14px_rgba(253,224,71,0.65)]'
                : breathPct > 20
                ? 'bg-[#0B1F3F]/95 border-[#38BDF8] text-[#BAE6FD] shadow-[0_0_12px_rgba(14,165,233,0.4)]'
                : 'bg-[#0B1429]/85 border-slate-700 text-slate-500'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span className="font-mono text-[7px] font-extrabold leading-none mt-0.5">Q/E</span>
          </button>
        </div>

        {/* Unified 4-Diamond Tactical Pad (non-overlapping exact 45-deg geometry) */}
        <div className="relative w-[152px] h-[152px] shrink-0">
          {/* Top White Diamond: Jump */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="กระโดด"
            {...makeHandlers('jump')}
            className={`${dCls} absolute bg-[#F4F7FC] border-white text-[#0B1633] shadow-[0_0_16px_rgba(255,255,255,0.45)]`}
            style={{ left: 52, top: 13 }}
          >
            <div className="-rotate-45 flex flex-col items-center leading-none">
              <ChevronsUp className="w-4 h-4 stroke-[2.6]" />
              <span className="text-[8px] font-extrabold">โดด</span>
            </div>
          </button>

          {/* Left Royal-Cobalt Diamond: Fire */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="ยิง"
            {...makeHandlers('fire')}
            className={`${dCls} absolute ${
              quickReady
                ? 'bg-[#1D4ED8] border-[#93C5FD] text-white shadow-[0_0_18px_rgba(37,99,235,0.7)]'
                : 'bg-[#1E293B] border-slate-600 text-slate-400'
            }`}
            style={{ left: 13, top: 52 }}
          >
            <div className="-rotate-45 flex flex-col items-center leading-none">
              <Crosshair className="w-4 h-4 stroke-[2.4]" />
              <span className="text-[8px] font-extrabold mt-0.5">ยิง</span>
            </div>
          </button>

          {/* Right Ice-Cyan Diamond: Dash */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="แดช"
            {...makeHandlers('dash')}
            className={`${dCls} absolute ${
              dashReady
                ? 'bg-[#0EA5E9] border-[#BAE6FD] text-white shadow-[0_0_16px_rgba(14,165,233,0.6)]'
                : 'bg-[#0F1B36] border-slate-600 text-slate-400'
            }`}
            style={{ left: 91, top: 52 }}
          >
            <div className="-rotate-45 flex flex-col items-center leading-none">
              <Zap className="w-4 h-4" />
              <span className="font-mono text-[8px] font-extrabold mt-0.5 tabular-nums">
                {dashReady ? 'แดช' : `${Math.round(dashPct * 100)}%`}
              </span>
            </div>
          </button>

          {/* Bottom Obsidian/White Diamond: Crouch */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="หมอบ"
            {...makeHandlers('crouch')}
            className={`${dCls} absolute bg-[#081229]/95 border-white/80 text-white shadow-[0_0_12px_rgba(0,0,0,0.55)]`}
            style={{ left: 52, top: 91 }}
          >
            <div className="-rotate-45 flex flex-col items-center leading-none">
              <ChevronsDown className="w-4 h-4 stroke-[2.6]" />
              <span className="text-[8px] font-extrabold">หมอบ</span>
            </div>
          </button>

          {/* Center Shield Crest Pip */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#060C1E] border border-white/65 flex items-center justify-center shadow-[0_0_10px_rgba(56,189,248,0.45)]">
            <Shield className="w-3 h-3 text-[#38BDF8]" />
          </div>
        </div>
      </div>
    );
  }

  // Desktop reference 3-diamond tactical status stack (SHIFT / F / Q-E)
  const diamondStyle =
    'w-11 h-11 rotate-45 flex items-center justify-center border-2 transition-colors pointer-events-none';

  return (
    <div className="relative w-[132px] h-[108px] shrink-0 select-none">
      {/* Top White Diamond: Dash [Shift] */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="แดช [Shift]"
        className={`${diamondStyle} absolute ${
          dashReady
            ? 'bg-[#F4F7FC] border-white text-[#0B1633] shadow-[0_0_16px_rgba(255,255,255,0.5)]'
            : 'bg-[#0F1B36] border-slate-600 text-slate-400'
        }`}
        style={{ left: 44, top: 10 }}
      >
        <div className="-rotate-45 flex flex-col items-center leading-none">
          <ChevronsUp className="w-4 h-4 stroke-[2.5]" />
          <span className="font-mono text-[7.5px] font-extrabold mt-0.5 tabular-nums">
            {dashReady ? 'SHIFT' : `${Math.round(dashPct * 100)}%`}
          </span>
        </div>
      </button>

      {/* Left Royal-Cobalt Diamond: One-Hand Quick-Shot [F] */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="ยิงมือเดียว [F]"
        className={`${diamondStyle} absolute ${
          quickReady
            ? 'bg-[#1D4ED8] border-[#93C5FD] text-white shadow-[0_0_14px_rgba(37,99,235,0.6)]'
            : 'bg-[#0F1B36] border-slate-700 text-slate-400'
        }`}
        style={{ left: 8, top: 46 }}
      >
        <div className="-rotate-45 flex flex-col items-center leading-none">
          <Crosshair className="w-4 h-4" />
          <span className="font-mono text-[8px] font-extrabold mt-0.5">F</span>
        </div>
      </button>

      {/* Right Ice-Cyan Diamond: Hold Breath [Q/E] */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="กลั้นหายใจ [Q/E]"
        className={`${diamondStyle} absolute ${
          holdingBreath
            ? 'bg-[#FDE047] border-white text-[#071024] shadow-[0_0_18px_rgba(253,224,71,0.7)]'
            : breathPct > 20
            ? 'bg-[#0EA5E9] border-[#BAE6FD] text-white shadow-[0_0_14px_rgba(14,165,233,0.55)]'
            : 'bg-[#0F1B36] border-slate-700 text-slate-400'
        }`}
        style={{ left: 80, top: 46 }}
      >
        <div className="-rotate-45 flex flex-col items-center leading-none">
          <Shield className="w-4 h-4" />
          <span className="font-mono text-[8px] font-extrabold mt-0.5">Q/E</span>
        </div>
      </button>

      {/* Center Shield Pip */}
      <div className="pointer-events-none absolute left-1/2 top-[68px] -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#060C1E] border border-white/55 flex items-center justify-center">
        <Wind className="w-2.5 h-2.5 text-[#38BDF8]" />
      </div>
    </div>
  );
}

export function ShotsCurrencyBadge({
  shots,
  gainDelta,
  compact = false,
}: {
  shots: number;
  gainDelta?: number | null;
  compact?: boolean;
}) {
  return (
    <div className="relative inline-flex items-center gap-1.5 bg-[#081229]/95 border border-[#FDE68A]/55 px-2.5 py-1.5 chamfer-slant shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
      <Crosshair className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
      <span
        data-testid="shots-balance-value"
        className={`font-mono font-extrabold text-[#FDE68A] tabular-nums leading-none ${
          compact ? 'text-xs' : 'text-sm'
        }`}
      >
        {shots}
      </span>
      <span className="text-[10px] font-bold tracking-wider text-slate-200 leading-none">
        SHOTS
      </span>
      {gainDelta && gainDelta > 0 && (
        <span className="absolute -bottom-6 right-0 px-2 py-0.5 bg-[#D4AF37] text-[#071024] font-mono text-[10px] font-extrabold chamfer-sm shadow-[0_0_12px_rgba(253,230,138,0.8)] animate-bounce whitespace-nowrap">
          +{gainDelta} SHOTS
        </span>
      )}
    </div>
  );
}


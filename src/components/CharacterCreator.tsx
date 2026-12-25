import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bone, Check, Crosshair, Palette, Play, Shirt, Square, UserRound } from 'lucide-react';
import {
  ACCESSORY_OPTIONS,
  EYE_COLORS,
  HAIRSTYLES,
  HAIR_COLORS,
  OUTFIT_SETS,
  SHOE_OPTIONS,
  SKIN_TONES,
  WEAPONS,
  WEAPON_SKINS,
} from '../data/catalog';
import type { CharacterConfig, OutfitSetId } from '../data/types';
import {
  type PreviewAngle,
  type StudioAnimPreset,
  drawCharacterStudioPreview,
} from '../systems/characterRenderer';
import { DiamondFrame, RibbonTag } from './TacticalUI';

interface CharacterCreatorProps {
  character: CharacterConfig;
  onSave: (next: CharacterConfig) => void;
  onBack: () => void;
}

type CreatorTab = 'identity' | 'hair' | 'fashion' | 'weapon';

export function CharacterCreator({ character, onSave, onBack }: CharacterCreatorProps) {
  const [draft, setDraft] = useState<CharacterConfig>({ ...character });
  const [tab, setTab] = useState<CreatorTab>('fashion');
  const [singleAngle, setSingleAngle] = useState<PreviewAngle | 'sheet'>('sheet');
  const [animPreset, setAnimPreset] = useState<StudioAnimPreset>('contrapposto');
  const [showRig, setShowRig] = useState(false);
  const [playingAnim, setPlayingAnim] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draftRef = useRef(draft);
  const angleRef = useRef(singleAngle);
  const animPresetRef = useRef(animPreset);
  const showRigRef = useRef(showRig);
  const playingAnimRef = useRef(playingAnim);
  const animClockRef = useRef(0);

  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    draftRef.current = draft;
    redrawRef.current?.();
  }, [draft]);

  useEffect(() => {
    angleRef.current = singleAngle;
    redrawRef.current?.();
  }, [singleAngle]);

  useEffect(() => {
    animPresetRef.current = animPreset;
    redrawRef.current?.();
  }, [animPreset]);

  useEffect(() => {
    showRigRef.current = showRig;
    redrawRef.current?.();
  }, [showRig]);

  useEffect(() => {
    playingAnimRef.current = playingAnim;
    redrawRef.current?.();
  }, [playingAnim]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTs = performance.now();

    const draw = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.12);
      lastTs = now;
      if (playingAnimRef.current) {
        animClockRef.current += dt;
      }
      const elapsed = animClockRef.current;
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 520;
      ctx.clearRect(0, 0, w, h);

      // Clean fashion studio arena backdrop with subtle cyan floor rim
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070f26');
      bg.addColorStop(0.75, '#0b1636');
      bg.addColorStop(1, '#040814');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Studio hairline grid
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }

      const mode = angleRef.current;
      const currentChar = draftRef.current;
      const studioOpts = {
        animPreset: animPresetRef.current,
        showRig: showRigRef.current,
      };

      if (mode === 'sheet') {
        // 4-View Character Model Sheet (Front, Left 45°, Right 45°, Back)
        const views: Array<{ key: PreviewAngle; label: string }> = [
          { key: 'front', label: 'หน้าตรง' },
          { key: 'left45', label: 'ซ้าย 45°' },
          { key: 'right45', label: 'ขวา 45°' },
          { key: 'back', label: 'ด้านหลัง' },
        ];
        const cols = w < 600 ? 2 : 4;
        const rows = w < 600 ? 2 : 1;
        const cellW = w / cols;
        const cellH = h / rows;
        const strideScale =
          studioOpts.animPreset === 'run' ? 0.78 : studioOpts.animPreset === 'walk' ? 0.88 : 1.0;
        const sc = Math.max(0.32, Math.min(1.06, Math.min(cellW / 124, cellH / 415))) * strideScale;

        views.forEach((v, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const cx = col * cellW + cellW / 2;
          const footY = row * cellH + cellH * 0.86;

          // Subtle pedestal ring
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.2)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(cx, footY + 3, 52 * sc, 9 * sc, 0, 0, Math.PI * 2);
          ctx.stroke();

          drawCharacterStudioPreview(
            ctx,
            currentChar,
            cx,
            footY,
            sc,
            v.key,
            elapsed + (studioOpts.animPreset === 'walk' || studioOpts.animPreset === 'run' ? 0 : idx * 0.25),
            'rgba(0, 229, 255, 0.72)',
            studioOpts
          );

          ctx.fillStyle = '#94a3b8';
          ctx.font = '700 12px "Noto Sans Thai", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(v.label, cx, row * cellH + cellH - 12);

          if (col > 0) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
            ctx.beginPath();
            ctx.moveTo(col * cellW, row * cellH + 16);
            ctx.lineTo(col * cellW, (row + 1) * cellH - 16);
            ctx.stroke();
          }
        });
      } else {
        const sc = Math.max(0.7, Math.min(1.22, h / 420));
        const cx = w * 0.5;
        const footY = h * 0.87;
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, footY + 4, 88 * sc, 14 * sc, 0, 0, Math.PI * 2);
        ctx.stroke();
        drawCharacterStudioPreview(
          ctx,
          currentChar,
          cx,
          footY,
          sc,
          mode,
          elapsed,
          'rgba(0, 229, 255, 0.72)',
          studioOpts
        );
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : 640;
      const h = parent ? parent.clientHeight : 520;
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    redrawRef.current = draw;
    resize();
    window.addEventListener('resize', resize);

    let timerId = 0;
    let disposed = false;
    const scheduleNext = () => {
      if (disposed) return;
      const isStatic =
        !playingAnimRef.current ||
        animPresetRef.current === 'neutral' ||
        animPresetRef.current === 'contrapposto';
      timerId = window.setTimeout(() => {
        if (disposed) return;
        const start = performance.now();
        draw();
        const renderMs = performance.now() - start;
        const baseDelay = isStatic ? 240 : 60;
        // Yield at least 1.5x render time on software Canvas2D so clicks & paint stay snappy
        const nextDelay = Math.max(baseDelay, renderMs * 1.5);
        timerId = window.setTimeout(scheduleNext, Math.min(nextDelay, 400));
      }, isStatic ? 180 : 32);
    };
    scheduleNext();

    return () => {
      disposed = true;
      redrawRef.current = null;
      window.clearTimeout(timerId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const equipSet = (id: OutfitSetId) => {
    const spec = OUTFIT_SETS.find((o) => o.id === id);
    if (!spec) return;
    setDraft((prev) => ({
      ...prev,
      topStyle: id,
      bottomStyle: id,
      shoeStyle: spec.shoeDefault,
      accessory: spec.accessoryDefault,
      weaponSkin: spec.skinDefault,
    }));
  };

  const handleConfirmSave = () => {
    onSave(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  const activeWeapon = WEAPONS.find((w) => w.id === draft.weaponId) || WEAPONS[0];

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden esports-grid-bg text-[#DCE4F0] flex flex-col">
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-white/15 bg-[#070E22]/95">
        <button
          type="button"
          onClick={() => {
            onSave(draft);
            onBack();
          }}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold bg-[#0B1530] border border-white/25 hover:border-[#38BDF8] text-white chamfer-sm transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับ</span>
        </button>
        <div className="flex items-center gap-2.5">
          <RibbonTag label={`#${draft.jerseyNumber || '07'}`} tone="white" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white">
            สร้างตัวละครและแฟชั่น
          </h1>
        </div>
        <button
          type="button"
          onClick={handleConfirmSave}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold tracking-wide bg-[#1D4ED8] hover:bg-[#2563EB] border border-white/80 text-white chamfer-slant shadow-[0_0_16px_rgba(37,99,235,0.45)] transition-colors whitespace-nowrap"
        >
          <Check className="w-4 h-4" />
          <span>{savedNotice ? 'บันทึกแล้ว' : 'บันทึกชุด'}</span>
        </button>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 max-w-[1480px] w-full mx-auto">
        {/* Left Live 4-View Turnaround Studio */}
        <section className="lg:col-span-7 min-h-0 flex flex-col p-4 sm:p-5 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <DiamondFrame size={38} accent="white" active>
                <span className="font-mono text-[11px] font-extrabold text-[#38BDF8]">
                  #{draft.jerseyNumber || '07'}
                </span>
              </DiamondFrame>
              <div>
                <div className="font-display text-xl font-bold text-white tracking-wide leading-tight">
                  {draft.name || 'ผู้เข้าแข่งขันไร้ชื่อ'}
                </div>
                <div className="text-xs text-[#38BDF8]">
                  {draft.callsign} · {activeWeapon.shortName}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 bg-[#060C1E]/95 border border-white/18 p-1">
              {(
                [
                  ['sheet', '4 มุมมอง'],
                  ['front', 'หน้าตรง'],
                  ['left45', 'ซ้าย 45°'],
                  ['right45', 'ขวา 45°'],
                  ['back', 'ด้านหลัง'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSingleAngle(k)}
                  className={`px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    singleAngle === k
                      ? 'bg-[#F4F7FC] text-[#071024] chamfer-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex-1 min-h-[380px] lg:min-h-0 border border-slate-800 chamfer-card overflow-hidden">
            <canvas ref={canvasRef} data-testid="creator-canvas" className="w-full h-full block" />
          </div>

          {/* Studio Animation Presets & Skeleton Rig Overlay Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#060C1E]/95 border border-white/18 p-2 chamfer-sm">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['neutral', 'ยืนตรง'],
                  ['contrapposto', 'ยืนพักขา'],
                  ['walk', 'ท่าเดิน'],
                  ['run', 'ท่าวิ่ง'],
                  ['wave', 'โบกมือ'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setAnimPreset(k);
                    setPlayingAnim(true);
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-bold border transition-colors whitespace-nowrap ${
                    animPreset === k
                      ? 'bg-[#1D4ED8] border-[#7DD3FC] text-white shadow-[0_0_10px_rgba(56,189,248,0.45)]'
                      : 'bg-[#0B142B] border-white/15 text-slate-300 hover:text-white hover:border-[#38BDF8]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlayingAnim((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-[#0B142B] border border-white/25 text-white hover:border-[#38BDF8] transition-colors whitespace-nowrap"
              >
                {playingAnim ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{playingAnim ? 'หยุด' : 'เล่น'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRig((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold border transition-colors whitespace-nowrap ${
                  showRig
                    ? 'bg-[#F4F7FC] border-white text-[#071024]'
                    : 'bg-[#0B142B] border-white/25 text-slate-200 hover:border-[#38BDF8] hover:text-white'
                }`}
              >
                <Bone className="w-3.5 h-3.5" />
                <span>โครงกระดูก</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Wardrobe & Customization Controls */}
        <aside className="lg:col-span-5 min-h-0 border-t lg:border-t-0 lg:border-l border-slate-800/80 bg-[#070d20]/80 flex flex-col">
          {/* Category Tabs */}
          <div className="grid grid-cols-4 border-b border-slate-800">
            {(
              [
                ['fashion', 'แฟชั่น', Shirt],
                ['hair', 'ทรงผม', Palette],
                ['identity', 'ตัวตน', UserRound],
                ['weapon', 'สไนเปอร์', Crosshair],
              ] as const
            ).map(([k, lbl, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`flex items-center justify-center gap-1.5 py-3.5 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  tab === k
                    ? 'border-[#00E5FF] text-[#00E5FF] bg-[#007BFF]/10'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lbl}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {tab === 'fashion' && (
              <>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wide text-white mb-2.5">
                    ชุดซิกเนเจอร์ (คลิกเดียวสวมใส่)
                  </h2>
                  <div className="space-y-2">
                    {OUTFIT_SETS.map((set) => {
                      const active = draft.topStyle === set.id && draft.bottomStyle === set.id;
                      return (
                        <button
                          key={set.id}
                          type="button"
                          onClick={() => equipSet(set.id)}
                          className={`w-full text-left flex items-center justify-between gap-3 p-3 border transition-colors ${
                            active
                              ? 'bg-[#0d1f47] border-[#00E5FF]'
                              : 'bg-[#0a1228] border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-7 h-7 shrink-0 border border-white/25 flex"
                              aria-hidden="true"
                            >
                              <span className="flex-1" style={{ backgroundColor: set.primaryColor }} />
                              <span className="flex-1" style={{ backgroundColor: set.secondaryColor }} />
                              <span className="w-1.5" style={{ backgroundColor: set.accentColor }} />
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">{set.name}</div>
                              <div className="text-[11px] text-slate-400 truncate">{set.subtitle}</div>
                            </div>
                          </div>
                          {active && <span className="text-[11px] font-bold text-[#00E5FF] shrink-0">ใส่อยู่</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="mix-top" className="block text-xs font-semibold text-slate-300 mb-1.5">
                      มิกซ์แอนด์แมตช์เสื้อ
                    </label>
                    <select
                      id="mix-top"
                      value={draft.topStyle}
                      onChange={(e) => setDraft({ ...draft, topStyle: e.target.value as OutfitSetId })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-xs text-white px-3 py-2.5"
                    >
                      {OUTFIT_SETS.map((o) => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="mix-bottom" className="block text-xs font-semibold text-slate-300 mb-1.5">
                      มิกซ์แอนด์แมตช์กางเกง
                    </label>
                    <select
                      id="mix-bottom"
                      value={draft.bottomStyle}
                      onChange={(e) => setDraft({ ...draft, bottomStyle: e.target.value as OutfitSetId })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-xs text-white px-3 py-2.5"
                    >
                      {OUTFIT_SETS.map((o) => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="mix-shoe" className="block text-xs font-semibold text-slate-300 mb-1.5">
                      รองเท้า
                    </label>
                    <select
                      id="mix-shoe"
                      value={draft.shoeStyle}
                      onChange={(e) => setDraft({ ...draft, shoeStyle: e.target.value as CharacterConfig['shoeStyle'] })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-xs text-white px-3 py-2.5"
                    >
                      {SHOE_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="mix-acc" className="block text-xs font-semibold text-slate-300 mb-1.5">
                      เครื่องประดับ
                    </label>
                    <select
                      id="mix-acc"
                      value={draft.accessory}
                      onChange={(e) => setDraft({ ...draft, accessory: e.target.value as CharacterConfig['accessory'] })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-xs text-white px-3 py-2.5"
                    >
                      {ACCESSORY_OPTIONS.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {tab === 'hair' && (
              <>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wide text-white mb-2.5">
                    ทรงผม
                  </h2>
                  <div className="space-y-2">
                    {HAIRSTYLES.map((h) => {
                      const active = draft.hairstyle === h.id;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setDraft({ ...draft, hairstyle: h.id, hairColor: h.defaultColor })}
                          className={`w-full text-left p-3 border transition-colors ${
                            active
                              ? 'bg-[#0d1f47] border-[#00E5FF]'
                              : 'bg-[#0a1228] border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-bold text-white">{h.name}</span>
                            {active && <span className="text-[11px] font-bold text-[#00E5FF]">เลือกอยู่</span>}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{h.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">สีผม</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {HAIR_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setDraft({ ...draft, hairColor: c.hex })}
                        className={`flex items-center gap-2 p-2 border text-[11px] transition-colors ${
                          draft.hairColor === c.hex
                            ? 'border-[#00E5FF] bg-[#0d1f47] text-white'
                            : 'border-slate-800 bg-[#0a1228] text-slate-300'
                        }`}
                      >
                        <span className="w-4 h-4 shrink-0 border border-white/25" style={{ backgroundColor: c.hex }} />
                        <span className="truncate">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'identity' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="char-name" className="block text-xs font-semibold text-slate-300 mb-1">
                      ชื่อนักแข่ง
                    </label>
                    <input
                      id="char-name"
                      type="text"
                      maxLength={20}
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-sm text-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="char-tag" className="block text-xs font-semibold text-slate-300 mb-1">
                      ฉายา / โค้ดเนม
                    </label>
                    <input
                      id="char-tag"
                      type="text"
                      maxLength={10}
                      value={draft.callsign}
                      onChange={(e) => setDraft({ ...draft, callsign: e.target.value.toUpperCase() })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-sm font-mono text-white px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="char-num" className="block text-xs font-semibold text-slate-300 mb-1">
                      หมายเลขเสื้อ
                    </label>
                    <input
                      id="char-num"
                      type="text"
                      maxLength={2}
                      value={draft.jerseyNumber}
                      onChange={(e) => setDraft({ ...draft, jerseyNumber: e.target.value.replace(/\D/g, '') })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-sm font-mono text-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="char-body" className="block text-xs font-semibold text-slate-300 mb-1">
                      รูปร่าง
                    </label>
                    <select
                      id="char-body"
                      value={draft.bodyType}
                      onChange={(e) => setDraft({ ...draft, bodyType: e.target.value as CharacterConfig['bodyType'] })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-sm text-white px-3 py-2"
                    >
                      <option value="athletic_m">นักกีฬาสมส่วน</option>
                      <option value="tailored_tall">สูงเพรียวนายแบบ</option>
                      <option value="lean_f">คล่องตัวปราดเปรียว</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">สีผิว</div>
                  <div className="grid grid-cols-6 gap-2">
                    {SKIN_TONES.map((st) => (
                      <button
                        key={st.hex}
                        type="button"
                        aria-label={`สีผิว ${st.name}`}
                        onClick={() => setDraft({ ...draft, skinTone: st.hex })}
                        className={`h-8 border-2 transition-transform ${
                          draft.skinTone === st.hex ? 'border-[#00E5FF] scale-105' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: st.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">สีตา</div>
                  <div className="grid grid-cols-3 gap-2">
                    {EYE_COLORS.map((ec) => (
                      <button
                        key={ec.hex}
                        type="button"
                        onClick={() => setDraft({ ...draft, eyeColor: ec.hex })}
                        className={`flex items-center gap-2 p-2 border text-[11px] ${
                          draft.eyeColor === ec.hex
                            ? 'border-[#00E5FF] bg-[#0d1f47] text-white'
                            : 'border-slate-800 bg-[#0a1228] text-slate-300'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: ec.hex }} />
                        <span className="truncate">{ec.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="char-mark" className="block text-xs font-semibold text-slate-300 mb-1">
                      เอกลักษณ์บนใบหน้า
                    </label>
                    <select
                      id="char-mark"
                      value={draft.faceMark}
                      onChange={(e) => setDraft({ ...draft, faceMark: e.target.value as CharacterConfig['faceMark'] })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-xs text-white px-3 py-2"
                    >
                      <option value="none">ผิวเรียบเนียน</option>
                      <option value="brow_slit">รอยบากคิ้วสตรีท</option>
                      <option value="eye_mole">ไฝเสน่ห์ใต้ตา</option>
                      <option value="cheek_scar">รอยแผลเป็นแก้ม</option>
                      <option value="under_eye_liner">อายไลเนอร์แฟชั่น</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="char-mouth" className="block text-xs font-semibold text-slate-300 mb-1">
                      สีหน้าประจำตัว
                    </label>
                    <select
                      id="char-mouth"
                      value={draft.mouthStyle}
                      onChange={(e) => setDraft({ ...draft, mouthStyle: e.target.value as CharacterConfig['mouthStyle'] })}
                      className="w-full bg-[#0a1228] border border-slate-700 text-xs text-white px-3 py-2"
                    >
                      <option value="confident">ยิ้มมุมปากมั่นใจ</option>
                      <option value="serious">จริงจังมุ่งมั่น</option>
                      <option value="neutral">นิ่งสงบ</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {tab === 'weapon' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wide text-white mb-2.5">
                    ปืนสไนเปอร์หลัก
                  </h2>
                  <div className="space-y-2.5">
                    {WEAPONS.map((w) => {
                      const active = draft.weaponId === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setDraft({ ...draft, weaponId: w.id })}
                          className={`w-full text-left p-3.5 border transition-colors ${
                            active
                              ? 'bg-[#0d1f47] border-[#00E5FF]'
                              : 'bg-[#0a1228] border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-sm font-bold text-white">{w.name}</span>
                            <span className="font-mono text-xs text-[#F0D77D] tabular-nums">{w.damage} ดาเมจ</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 mb-2.5">{w.role}</div>
                          <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-300 font-mono tabular-nums">
                            <div>ความเร็ว {w.muzzleVelocity}</div>
                            <div>แม็ก {w.magSize} · {w.reloadTime} วิ</div>
                            <div>เจาะ {Math.round(w.coverPenetration * 100)}%</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-300 mb-2">ลวดลายผิวปืน</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {WEAPON_SKINS.map((sk) => (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, weaponSkin: sk.id })}
                        className={`flex items-center gap-2.5 p-2.5 border text-xs ${
                          draft.weaponSkin === sk.id
                            ? 'border-[#00E5FF] bg-[#0d1f47] text-white'
                            : 'border-slate-800 bg-[#0a1228] text-slate-300'
                        }`}
                      >
                        <span className="w-5 h-5 shrink-0 flex border border-white/25">
                          <span className="flex-1" style={{ backgroundColor: sk.body }} />
                          <span className="w-2" style={{ backgroundColor: sk.accent }} />
                        </span>
                        <span className="truncate">{sk.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

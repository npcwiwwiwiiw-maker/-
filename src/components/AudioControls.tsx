import { Volume2, VolumeX, X } from 'lucide-react';
import type { AudioSettings } from '../data/types';
import { ShieldCrest } from './TacticalUI';

interface AudioControlsProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings) => void;
  onClose: () => void;
}

export function AudioControls({ settings, onChange, onClose }: AudioControlsProps) {
  const sliders: Array<{ key: 'master' | 'sfx' | 'crowd' | 'music'; label: string }> = [
    { key: 'master', label: 'เสียงหลัก' },
    { key: 'sfx', label: 'เสียงปืนและการต่อสู้' },
    { key: 'crowd', label: 'เสียงกองเชียร์อารีน่า' },
    { key: 'music', label: 'ดนตรีประกอบถ่ายทอดสด' },
  ];

  return (
    <div
      data-hud-interactive="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="ตั้งค่าเสียง"
        className="relative w-full max-w-sm esports-grid-bg border-2 border-white/30 chamfer-card px-6 pb-6 pt-10 shadow-[0_18px_48px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-7 left-1/2 -translate-x-1/2">
          <ShieldCrest
            topText="FX"
            icon={settings.muted ? <VolumeX className="w-3.5 h-3.5 text-rose-600" /> : <Volume2 className="w-3.5 h-3.5" />}
          />
        </div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-bold tracking-wide text-white">
            มิกเซอร์เสียง
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดการตั้งค่าเสียง"
            className="w-9 h-9 flex items-center justify-center bg-[#0B1530] border border-white/25 text-white hover:border-[#38BDF8] chamfer-sm transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onChange({ ...settings, muted: !settings.muted })}
          className={`w-full mb-5 flex items-center justify-center gap-2 py-2.5 text-sm font-bold border chamfer-slant transition-colors ${
            settings.muted
              ? 'bg-rose-500/20 border-rose-400/70 text-rose-200'
              : 'bg-[#1D4ED8] border-white/75 text-white shadow-[0_0_16px_rgba(37,99,235,0.45)]'
          }`}
        >
          {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{settings.muted ? 'ปิดเสียงอยู่' : 'เปิดเสียงอยู่'}</span>
        </button>

        <div className="space-y-4">
          {sliders.map((s) => (
            <div key={s.key}>
              <div className="flex items-center justify-between text-xs text-slate-200 font-semibold mb-2">
                <label htmlFor={`audio-${s.key}`}>{s.label}</label>
                <span className="font-mono font-bold tabular-nums text-[#38BDF8]">
                  {Math.round(settings[s.key] * 100)}%
                </span>
              </div>
              <input
                id={`audio-${s.key}`}
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings[s.key]}
                onChange={(e) => onChange({ ...settings, [s.key]: parseFloat(e.target.value) })}
                className="w-full tactical-range cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

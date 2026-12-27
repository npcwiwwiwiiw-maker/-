import type { AudioSettings, GunSkinId, WeaponSpec } from '../data/types';
import { getSkinConfig } from '../guns/gunSkins';

class ArenaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings = {
    muted: false,
    master: 0.85,
    sfx: 0.9,
    crowd: 0.6,
    music: 0.45,
  };
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private crowdBedGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicActive = false;
  private musicStep = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.crowdGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createHallImpulse(this.ctx, 1.8, 2.4);
      const reverbMix = this.ctx.createGain();
      reverbMix.gain.value = 0.36;

      this.sfxGain.connect(this.masterGain);
      this.sfxGain.connect(this.reverbNode);
      this.reverbNode.connect(reverbMix);
      reverbMix.connect(this.masterGain);

      this.crowdGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.5);
      this.applySettings(this.settings);
      this.startCrowdBed();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public applySettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.crowdGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(next.muted ? 0 : next.master, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(next.sfx, now, 0.03);
    this.crowdGain.gain.setTargetAtTime(next.crowd, now, 0.05);
    this.musicGain.gain.setTargetAtTime(next.music * 0.45, now, 0.05);
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private createHallImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  private startCrowdBed(): void {
    if (!this.ctx || !this.noiseBuffer || !this.crowdGain || this.crowdSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.85;

    const bed = this.ctx.createGain();
    bed.gain.value = 0.08;

    src.connect(filter);
    filter.connect(bed);
    bed.connect(this.crowdGain);
    src.start();

    this.crowdSource = src;
    this.crowdFilter = filter;
    this.crowdBedGain = bed;
  }

  public swellCrowd(intensity: number, duration = 1.6): void {
    if (!this.ctx || !this.crowdBedGain || !this.crowdFilter || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.1, Math.min(1, intensity));
    this.crowdBedGain.gain.cancelScheduledValues(now);
    this.crowdBedGain.gain.setTargetAtTime(0.08 + clamped * 0.42, now, 0.08);
    this.crowdBedGain.gain.setTargetAtTime(0.08, now + duration * 0.45, 0.55);
    this.crowdFilter.frequency.cancelScheduledValues(now);
    this.crowdFilter.frequency.setTargetAtTime(520 + clamped * 680, now, 0.12);
    this.crowdFilter.frequency.setTargetAtTime(520, now + duration * 0.45, 0.55);
  }

  public playSniperShot(
    weapon: WeaponSpec,
    pan = 0,
    isQuickShot = false,
    skinId: GunSkinId = 'plasma',
    overcharge = false,
    chargeRatio = 0
  ): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const clampedCharge = Math.max(0, Math.min(1, chargeRatio));
    const chargeBoost = 1 + clampedCharge * 0.28;
    const pitchJitter = 1 + (Math.random() - 0.5) * 0.08;
    const basePitch = weapon.audioPitch * pitchJitter;

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const dest: AudioNode = panner || this.sfxGain;
    if (panner) {
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(this.sfxGain);
    }

    // 1. Sub-bass chest thump
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = weapon.soundProfile === 'cannon' ? 'sawtooth' : 'triangle';
    thump.frequency.setValueAtTime(165 * basePitch, now);
    thump.frequency.exponentialRampToValueAtTime(
      34 * basePitch,
      now + (weapon.soundProfile === 'cannon' ? 0.38 : 0.24)
    );
    thumpGain.gain.setValueAtTime(
      (weapon.soundProfile === 'cannon' ? 0.9 : 0.65) * (overcharge ? 1.15 : 1) * chargeBoost,
      now
    );
    thumpGain.gain.exponentialRampToValueAtTime(
      0.001,
      now + (weapon.soundProfile === 'cannon' ? 0.42 : 0.28)
    );
    thump.connect(thumpGain);
    thumpGain.connect(dest);
    thump.start(now);
    thump.stop(now + 0.45);

    // 2. High-energy supersonic crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(950 * basePitch, now);
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(
      (weapon.soundProfile === 'cannon' ? 0.95 : 0.72) * (overcharge ? 1.12 : 1) * chargeBoost,
      now
    );
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    crack.connect(hp);
    hp.connect(crackGain);
    crackGain.connect(dest);
    crack.start(now);
    crack.stop(now + 0.16);

    // 3. Booming arena tail
    const tail = this.ctx.createBufferSource();
    tail.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(
      (weapon.soundProfile === 'cannon' ? 2400 : 1850) * basePitch,
      now
    );
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.65);
    const tailGain = this.ctx.createGain();
    tailGain.gain.setValueAtTime((isQuickShot ? 0.36 : 0.44) * chargeBoost, now + 0.02);
    tailGain.gain.exponentialRampToValueAtTime(
      0.001,
      now + (weapon.soundProfile === 'cannon' ? 0.95 : 0.65)
    );
    tail.connect(lp);
    lp.connect(tailGain);
    tailGain.connect(dest);
    tail.start(now);
    tail.stop(now + 1.0);

    // 4. AETHER-X9 5-skin WebAudio Synth signature layer (from reference synth spec)
    this.triggerAetherSynthLayer(dest, skinId, overcharge, now, chargeBoost);
  }

  public playChargeMax(skinId: GunSkinId = 'plasma'): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const cfg = getSkinConfig(skinId);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(420, cfg.sound.fPeak * 0.9), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(880, cfg.sound.fPeak * 1.45), now + 0.12);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playArmoryTestShot(skinId: GunSkinId, overcharge = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.triggerAetherSynthLayer(this.sfxGain, skinId, overcharge, now, 1.35);
  }

  private triggerAetherSynthLayer(
    dest: AudioNode,
    skinId: GunSkinId,
    overcharge: boolean,
    now: number,
    gainScale = 1
  ): void {
    if (!this.ctx) return;
    const cfg = getSkinConfig(skinId);
    const s = cfg.sound;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = s.type;
    const mult = overcharge ? 1.25 : 1;
    osc.frequency.setValueAtTime(s.fStart * mult, now);
    osc.frequency.exponentialRampToValueAtTime(s.fPeak * mult, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(s.fEnd, now + 0.48);

    const peakGain = (overcharge ? 0.22 : 0.15) * gainScale;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playBoltCycle(pan = 0): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const dest: AudioNode = panner || this.sfxGain;
    if (panner) {
      panner.pan.value = Math.max(-0.7, Math.min(0.7, pan));
      panner.connect(this.sfxGain);
    }

    // Two-stage metallic clack-slide
    const freqs = [1650, 2100];
    const times = [0, 0.17];
    times.forEach((dt, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freqs[idx], now + dt);
      osc.frequency.exponentialRampToValueAtTime(freqs[idx] * 0.45, now + dt + 0.06);
      g.gain.setValueAtTime(0.08, now + dt);
      g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.075);
      osc.connect(g);
      g.connect(dest);
      osc.start(now + dt);
      osc.stop(now + dt + 0.08);
    });
  }

  public playCasingBounce(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const f = 4100 + Math.random() * 900;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 0.045);
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playBulletWhiz(pan = 0): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2800, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + 0.18);
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    src.connect(bp);
    bp.connect(g);
    if (panner) {
      panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      g.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      g.connect(this.sfxGain);
    }
    src.start(now);
    src.stop(now + 0.2);
  }

  public playHitConfirm(
    zone: 'head' | 'body' | 'limb',
    isKill: boolean,
    skinId: GunSkinId = 'plasma'
  ): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    if (zone === 'head') {
      // Crisp metallic headshot ding + skin harmonic accent
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o1.type = skinId === 'cryo' ? 'sine' : skinId === 'void' ? 'square' : 'triangle';
      o2.type = 'sine';
      const f1 =
        skinId === 'cryo'
          ? 1820
          : skinId === 'sakura'
          ? 1620
          : skinId === 'void'
          ? 1420
          : skinId === 'lava'
          ? 1240
          : 1520;
      o1.frequency.setValueAtTime(f1, now);
      o2.frequency.setValueAtTime(f1 * 2, now);
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      o1.connect(g);
      o2.connect(g);
      g.connect(this.sfxGain);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 0.3);
      o2.stop(now + 0.3);
      this.swellCrowd(isKill ? 1.0 : 0.72, isKill ? 2.4 : 1.3);
    } else {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(zone === 'body' ? 520 : 380, now);
      o.frequency.exponentialRampToValueAtTime(180, now + 0.08);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.1);
      if (isKill) this.swellCrowd(0.95, 2.2);
    }
  }

  public playCoverImpact(shattered: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = shattered ? 'highpass' : 'bandpass';
    bp.frequency.setValueAtTime(shattered ? 1800 : 1200, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(shattered ? 0.35 : 0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (shattered ? 0.35 : 0.12));
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.38);
  }

  public playFootstep(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340 + Math.random() * 140;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.06);
  }

  public playDash(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.19);
  }

  public playReloadClick(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(980, now);
    o.frequency.exponentialRampToValueAtTime(420, now + 0.05);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(now);
    o.stop(now + 0.07);
  }

  public playChampionFanfare(): void {
    this.unlock();
    if (!this.ctx || !this.musicGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    // Regal brass chord progression in D major/minor esports style
    const chord = [293.66, 369.99, 440, 587.33]; // D4, F#4, A4, D5
    chord.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.18, now + idx * 0.06 + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.musicGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + 2.7);
    });
    this.swellCrowd(1.0, 3.8);
  }

  public startEsportsBGM(mode: 'menu' | 'ceremony'): void {
    if (this.musicActive) return;
    this.musicActive = true;
    const notes =
      mode === 'ceremony'
        ? [146.83, 185.0, 220.0, 293.66, 220.0, 185.0, 164.81, 220.0]
        : [110.0, 110.0, 130.81, 146.83, 110.0, 98.0, 130.81, 123.47];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.settings.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const f = notes[this.musicStep % notes.length];
      this.musicStep++;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      lp.frequency.exponentialRampToValueAtTime(160, now + 0.38);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.45);
    }, 480);
  }

  public stopEsportsBGM(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playSkinUnlock(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      g.gain.setValueAtTime(0.16, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.3);
    });
  }

  public playSkinEquip(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.08);
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }
}

export const audioEngine = new ArenaAudioEngine();

export type ContactQuality = 'BARREL' | 'SOLID' | 'WEAK' | 'BUNT';

// Note frequencies (Hz)
const NOTE = {
  G3: 196.0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  C6: 1046.5,
} as const;

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private _muted = false;

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(value: boolean) {
    this._muted = value;
  }

  public setMuted(value: boolean): void {
    this._muted = value;
  }

  public toggleMute(): boolean {
    this._muted = !this._muted;
    return this._muted;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Ignore autoplay rejection until next user gesture
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTone(
    ctx: AudioContext,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    startTime: number,
    duration: number,
    gainPeak: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playNoise(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    gainPeak: number,
    attack = 0.005
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  public playBatCrack(quality: ContactQuality): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (quality === 'BUNT') {
      this.playNoise(ctx, now, 0.055, 'bandpass', 750, 320, 2.2, 0.16);
      this.playTone(ctx, 'triangle', 260, 120, now, 0.06, 0.14);
      return;
    }

    if (quality === 'WEAK') {
      this.playNoise(ctx, now, 0.075, 'bandpass', 1100, 420, 2.0, 0.2);
      this.playTone(ctx, 'triangle', 380, 140, now, 0.075, 0.16);
      return;
    }

    if (quality === 'SOLID') {
      this.playNoise(ctx, now, 0.095, 'bandpass', 1800, 520, 1.5, 0.3);
      this.playTone(ctx, 'square', 520, 160, now, 0.07, 0.18);
      this.playTone(ctx, 'triangle', 240, 90, now, 0.09, 0.22);
      return;
    }

    // BARREL: unmistakable 16-bit thunderous wood crack + sweet-spot ping!
    this.playNoise(ctx, now, 0.13, 'bandpass', 2400, 620, 1.2, 0.38);
    this.playTone(ctx, 'square', 720, 180, now, 0.085, 0.22);
    this.playTone(ctx, 'triangle', 320, 95, now, 0.12, 0.28);
    this.playTone(ctx, 'sine', 1240, 880, now + 0.01, 0.09, 0.1);
  }

  public playMittPop(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playNoise(ctx, now, 0.065, 'bandpass', 620, 220, 1.6, 0.24);
    this.playTone(ctx, 'sine', 185, 58, now, 0.075, 0.26);
  }

  public playSwingWhiff(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playNoise(ctx, now, 0.14, 'bandpass', 950, 280, 2.4, 0.18, 0.02);
  }

  public playStrikeCall(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playTone(ctx, 'square', NOTE.E4, NOTE.E4, now, 0.085, 0.13);
    this.playTone(ctx, 'square', NOTE.C4, NOTE.C4, now + 0.09, 0.15, 0.14);
  }

  public playBallCall(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playTone(ctx, 'triangle', NOTE.G3, NOTE.G3 * 0.96, now, 0.11, 0.15);
  }

  public playOutCall(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playTone(ctx, 'square', NOTE.G4, NOTE.G4, now, 0.08, 0.12);
    this.playTone(ctx, 'square', NOTE.E4, NOTE.E4, now + 0.085, 0.08, 0.12);
    this.playTone(ctx, 'square', NOTE.C4, NOTE.C4, now + 0.17, 0.18, 0.14);
  }

  public playSafeCall(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playTone(ctx, 'square', NOTE.C5, NOTE.C5, now, 0.08, 0.12);
    this.playTone(ctx, 'square', NOTE.G5, NOTE.G5, now + 0.085, 0.16, 0.14);
  }

  /**
   * Classic C-major ballpark organ "CHARGE!" riff: G4 - C5 - E5 - G5 - E5 - G5
   */
  public playOrganCharge(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const seq: Array<{ freq: number; t: number; dur: number }> = [
      { freq: NOTE.G4, t: 0.0, dur: 0.11 },
      { freq: NOTE.C5, t: 0.12, dur: 0.11 },
      { freq: NOTE.E5, t: 0.24, dur: 0.11 },
      { freq: NOTE.G5, t: 0.36, dur: 0.22 },
      { freq: NOTE.E5, t: 0.60, dur: 0.10 },
      { freq: NOTE.G5, t: 0.72, dur: 0.42 },
    ];

    for (const n of seq) {
      // Dual-oscillator 16-bit ballpark organ timbre (triangle + soft detuned square)
      this.playTone(ctx, 'triangle', n.freq, n.freq, now + n.t, n.dur, 0.15);
      this.playTone(ctx, 'square', n.freq * 1.003, n.freq * 1.003, now + n.t, n.dur, 0.055);
      this.playTone(ctx, 'sine', n.freq * 2, n.freq * 2, now + n.t, n.dur, 0.04);
    }
  }

  /**
   * Upbeat 16-bit Home Run fanfare + firework pops + crowd swell!
   */
  public playHomeRunFanfare(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const melody: Array<{ freq: number; t: number; dur: number }> = [
      { freq: NOTE.C5, t: 0.0, dur: 0.11 },
      { freq: NOTE.E5, t: 0.11, dur: 0.11 },
      { freq: NOTE.G5, t: 0.22, dur: 0.11 },
      { freq: NOTE.C6, t: 0.34, dur: 0.24 },
      { freq: NOTE.G5, t: 0.60, dur: 0.11 },
      { freq: NOTE.C6, t: 0.72, dur: 0.46 },
    ];

    for (const m of melody) {
      this.playTone(ctx, 'square', m.freq, m.freq, now + m.t, m.dur, 0.13);
      this.playTone(ctx, 'triangle', m.freq * 0.5, m.freq * 0.5, now + m.t, m.dur, 0.12);
    }

    // Firework pops
    const popTimes = [0.28, 0.54, 0.82];
    for (const pt of popTimes) {
      this.playNoise(ctx, now + pt, 0.14, 'bandpass', 1400, 320, 1.4, 0.2, 0.004);
      this.playTone(ctx, 'sine', 160, 48, now + pt, 0.12, 0.16);
    }

    // Stadium crowd swell
    this.playNoise(ctx, now + 0.05, 1.35, 'bandpass', 720, 1150, 0.9, 0.16, 0.22);
  }

  public playCrowdCheer(): void {
    if (this._muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playNoise(ctx, now, 0.95, 'bandpass', 680, 1050, 0.85, 0.15, 0.16);
    this.playNoise(ctx, now + 0.08, 0.8, 'highpass', 1200, 1600, 0.7, 0.05, 0.18);
  }
}

import type { HornType } from '../types/game';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private volume = 0.75;
  private muted = false;
  private paused = false;
  private unlocked = false;

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended' && !this.paused) {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Engine synth
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 340;
      this.engineFilter.Q.value = 2.2;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;

      this.engineSub = this.ctx.createOscillator();
      this.engineSub.type = 'triangle';
      this.engineSub.frequency.value = 27.5;

      this.engineOsc.connect(this.engineFilter);
      this.engineSub.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.turboOsc = this.ctx.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboOsc.frequency.value = 650;
      this.turboGain = this.ctx.createGain();
      this.turboGain.gain.value = 0;
      this.turboOsc.connect(this.turboGain);
      this.turboGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineSub.start();
      this.turboOsc.start();
      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  setVolume(vol: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted || this.paused ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(paused || this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  updateEngine(
    rpm: number,
    throttle: number,
    active: boolean,
    hasTurbo: boolean,
    inTunnel: boolean,
    shiftCutActive = false,
  ): void {
    if (!this.unlocked || !this.ctx || !this.engineOsc || !this.engineSub || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active || this.paused || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.turboGain) this.turboGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const baseFreq = 42 + (rpm / 5800) * 145;
    const cutGain = shiftCutActive ? 0.55 : 1.0;
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.045);
    this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.045);
    this.engineFilter.frequency.setTargetAtTime(inTunnel ? 580 : 280 + throttle * 260 + rpm * 0.04, now, 0.055);
    this.engineFilter.Q.setTargetAtTime(inTunnel ? 4.5 : 1.8, now, 0.06);
    this.engineGain.gain.setTargetAtTime((0.055 + throttle * 0.045) * cutGain, now, 0.04);

    if (this.turboOsc && this.turboGain) {
      const whine = hasTurbo && rpm > 2600 && !shiftCutActive ? ((rpm - 2600) / 3400) * 0.022 : 0;
      this.turboOsc.frequency.setTargetAtTime(900 + rpm * 0.35, now, 0.05);
      this.turboGain.gain.setTargetAtTime(whine, now, 0.05);
    }
  }

  playGearShift(direction: 'up' | 'down' | 'mode', hasTurbo: boolean): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;

    // Soft mechanical automatic shifter click/thunk
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const startF = direction === 'up' ? 230 : direction === 'down' ? 190 : 260;
    const endF = direction === 'up' ? 115 : direction === 'down' ? 135 : 150;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.055);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);

    // Subtle turbo blow-off "pssh" on upshift for Sarı Fırtına Turbo
    if (hasTurbo && direction === 'up') {
      const len = Math.floor(this.ctx.sampleRate * 0.11);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(950, now + 0.11);
      filter.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.045, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      noise.connect(filter);
      filter.connect(ng);
      ng.connect(this.masterGain);
      noise.start(now);
    }
  }

  playHorn(type: HornType): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    const freqs =
      type === 'air' ? [293, 370, 440] : type === 'dual' ? [392, 494] : [415];
    const dur = type === 'air' ? 0.38 : 0.24;

    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = type === 'air' ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(type === 'air' ? 0.06 : 0.08, now + 0.02);
      gain.gain.setValueAtTime(type === 'air' ? 0.06 : 0.08, now + dur - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  playTone(freq: number, dur = 0.12, wave: OscillatorType = 'triangle', gainAmt = 0.12): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainAmt, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playTaksimetreBeep(): void {
    this.playTone(1320, 0.09, 'square', 0.07);
    setTimeout(() => this.playTone(1760, 0.11, 'square', 0.06), 110);
  }

  playCashChime(): void {
    this.playTone(587, 0.11, 'triangle', 0.12);
    setTimeout(() => this.playTone(880, 0.14, 'triangle', 0.12), 90);
    setTimeout(() => this.playTone(1174, 0.22, 'triangle', 0.1), 190);
  }

  playNearMiss(): void {
    this.playTone(520, 0.09, 'sawtooth', 0.06);
    setTimeout(() => this.playTone(760, 0.12, 'triangle', 0.08), 55);
  }

  playCrash(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playRadarFlash(): void {
    this.playTone(1900, 0.06, 'square', 0.09);
    setTimeout(() => this.playTone(1100, 0.12, 'sawtooth', 0.08), 80);
  }

  playClick(): void {
    this.playTone(680, 0.05, 'triangle', 0.06);
  }

  playRadioRing(): void {
    this.playTone(880, 0.08, 'sine', 0.09);
    setTimeout(() => this.playTone(660, 0.08, 'sine', 0.09), 110);
    setTimeout(() => this.playTone(990, 0.14, 'sine', 0.08), 220);
  }

  playDoorOpen(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    // High mechanical latch click
    const latch = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(780, now);
    latch.frequency.exponentialRampToValueAtTime(420, now + 0.055);
    lg.gain.setValueAtTime(0.001, now);
    lg.gain.linearRampToValueAtTime(0.09, now + 0.008);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    latch.connect(lg);
    lg.connect(this.masterGain);
    latch.start(now);
    latch.stop(now + 0.075);

    // Subtle soft air/hinge burst
    const len = Math.floor(this.ctx.sampleRate * 0.12);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.Q.value = 1.2;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.045, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  playDoorClose(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || this.paused) return;
    const now = this.ctx.currentTime;
    // Deep satisfying car-door thump
    const thump = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(135, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.22, now + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.16);

    // Tiny metallic latch snap
    const snap = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(520, now + 0.015);
    snap.frequency.exponentialRampToValueAtTime(240, now + 0.05);
    sg.gain.setValueAtTime(0.001, now + 0.015);
    sg.gain.linearRampToValueAtTime(0.04, now + 0.02);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    snap.connect(sg);
    sg.connect(this.masterGain);
    snap.start(now + 0.015);
    snap.stop(now + 0.06);
  }

  dispose(): void {
    try {
      this.ctx?.close();
    } catch {
      // Ignore close errors
    }
    this.ctx = null;
    this.unlocked = false;
  }
}

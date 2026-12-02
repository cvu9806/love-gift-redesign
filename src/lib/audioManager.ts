/**
 * DMCA-Safe Procedural Cinematic Ambient Audio Engine (Web Audio API)
 * Includes:
 * - Warm chord progressions per theme
 * - Real-time AnalyserNode energy readout for Audio-Reactive 3D visuals
 * - Celebratory harp/bell Bloom Chime on wax-seal break
 * - Smooth automatic Audio Ducking when user videos play
 */

const TRACK_CHORDS: Record<string, number[][]> = {
  moonlight_rose: [
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [261.63, 329.63, 392.0, 493.88],
    [196.0, 246.94, 293.66, 392.0],
  ],
  golden_wish: [
    [261.63, 329.63, 392.0, 523.25],
    [293.66, 349.23, 440.0, 523.25],
    [196.0, 246.94, 329.63, 392.0],
    [261.63, 329.63, 392.0, 493.88],
  ],
  warm_hearth: [
    [196.0, 246.94, 293.66, 369.99],
    [164.81, 196.0, 246.94, 293.66],
    [261.63, 329.63, 392.0, 493.88],
    [293.66, 369.99, 440.0, 523.25],
  ],
  emerald_serene: [
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 349.23],
    [164.81, 196.0, 246.94, 329.63],
    [220.0, 261.63, 329.63, 392.0],
  ],
  starlight_horizon: [
    [233.08, 293.66, 349.23, 440.0],
    [261.63, 329.63, 392.0, 466.16],
    [174.61, 220.0, 261.63, 349.23],
    [196.0, 233.08, 293.66, 349.23],
  ],
};

class AmbientAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;
  private intervalId: number | null = null;
  private chordIndex = 0;
  private isPlaying = false;
  private isMuted = false;
  private isDucked = false;
  private currentTrack = 'moonlight_rose';

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.001;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 64;
        this.analyser.smoothingTimeConstant = 0.82;
        this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return true;
    } catch {
      return false;
    }
  }

  private getTargetVolume(): number {
    if (this.isMuted) return 0.0001;
    return this.isDucked ? 0.025 : 0.16;
  }

  private updateGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.getTargetVolume(), now, 0.35);
  }

  private triggerChord(): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const chords = TRACK_CHORDS[this.currentTrack] ?? TRACK_CHORDS.moonlight_rose;
    const freqs = chords[this.chordIndex % chords.length];
    this.chordIndex += 1;
    const now = this.ctx.currentTime;

    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);

      noteGain.gain.setValueAtTime(0.0001, now + idx * 0.12);
      noteGain.gain.linearRampToValueAtTime(0.24 / freqs.length, now + idx * 0.12 + 0.75);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.12 + 4.4);

      osc.connect(noteGain);
      noteGain.connect(this.masterGain);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 4.6);
    });
  }

  /** Shimmering arpeggio chime triggered when the wax seal breaks open */
  playBloomChime(): void {
    if (this.isMuted || !this.ensureContext() || !this.ctx || !this.masterGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);
      g.gain.setValueAtTime(0.0001, now + idx * 0.075);
      g.gain.linearRampToValueAtTime(0.16, now + idx * 0.075 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.075 + 1.8);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 1.9);
    });
  }

  /** Returns smoothed normalized audio energy [0..1] for Audio-Reactive 3D shaders/glows */
  getEnergyLevel(): number {
    if (!this.isPlaying || this.isMuted || !this.analyser || !this.freqBuffer) {
      return 0;
    }
    try {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      let sum = 0;
      const len = Math.min(16, this.freqBuffer.length);
      for (let i = 0; i < len; i++) {
        sum += this.freqBuffer[i];
      }
      return Math.min(1, sum / (len * 180));
    } catch {
      return 0;
    }
  }

  start(trackId: string): void {
    this.currentTrack = trackId || 'moonlight_rose';
    if (!this.ensureContext()) return;
    this.stop();
    this.isPlaying = true;
    this.chordIndex = 0;
    this.updateGain();
    this.triggerChord();
    this.intervalId = window.setInterval(() => this.triggerChord(), 4200);
  }

  stop(): void {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.updateGain();
  }

  setDucked(ducked: boolean): void {
    this.isDucked = ducked;
    this.updateGain();
  }
}

export const audioManager = new AmbientAudioManager();

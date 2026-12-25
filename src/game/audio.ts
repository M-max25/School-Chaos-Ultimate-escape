import type { SoundCue } from './types';

class SchoolAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  play(cue: SoundCue): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    switch (cue) {
      case 'pickup':
        this.tone(587.3, 932.3, 0.11, 'triangle', 0.13, now);
        this.tone(932.3, 1244.5, 0.08, 'sine', 0.09, now + 0.05);
        break;
      case 'powerup':
        this.tone(440, 660, 0.11, 'triangle', 0.15, now);
        this.tone(660, 880, 0.11, 'triangle', 0.15, now + 0.08);
        this.tone(880, 1320, 0.18, 'sine', 0.16, now + 0.16);
        break;
      case 'lane':
        this.tone(360, 520, 0.06, 'sine', 0.08, now);
        break;
      case 'jump':
        this.tone(250, 620, 0.14, 'triangle', 0.12, now);
        break;
      case 'slide':
        this.tone(340, 145, 0.16, 'sawtooth', 0.07, now);
        break;
      case 'hit':
        this.tone(175, 58, 0.22, 'sawtooth', 0.18, now);
        this.noise(0.14, 0.13, now);
        break;
      case 'shield_break':
        this.tone(760, 320, 0.15, 'square', 0.11, now);
        this.tone(1040, 1380, 0.09, 'sine', 0.09, now + 0.04);
        break;
      case 'boss_hit':
        this.tone(240, 620, 0.1, 'square', 0.14, now);
        this.tone(460, 140, 0.18, 'sawtooth', 0.13, now + 0.06);
        break;
      case 'boss_alert':
        this.tone(440, 290, 0.2, 'sawtooth', 0.14, now);
        this.tone(440, 290, 0.2, 'sawtooth', 0.14, now + 0.24);
        this.tone(587, 392, 0.28, 'sawtooth', 0.16, now + 0.48);
        break;
      case 'event':
        this.tone(523.25, 783.99, 0.11, 'square', 0.1, now);
        this.tone(783.99, 1046.5, 0.16, 'square', 0.1, now + 0.1);
        break;
      case 'level_clear':
        this.tone(523.25, 523.25, 0.1, 'triangle', 0.15, now);
        this.tone(659.25, 659.25, 0.1, 'triangle', 0.15, now + 0.1);
        this.tone(783.99, 1046.5, 0.24, 'triangle', 0.17, now + 0.2);
        break;
      case 'victory':
        this.tone(523.25, 523.25, 0.11, 'triangle', 0.16, now);
        this.tone(659.25, 659.25, 0.11, 'triangle', 0.16, now + 0.11);
        this.tone(783.99, 783.99, 0.11, 'triangle', 0.16, now + 0.22);
        this.tone(1046.5, 1318.5, 0.34, 'triangle', 0.18, now + 0.33);
        break;
      case 'gameover':
        this.tone(330, 260, 0.17, 'sawtooth', 0.14, now);
        this.tone(260, 195, 0.19, 'sawtooth', 0.14, now + 0.18);
        this.tone(195, 110, 0.34, 'sawtooth', 0.15, now + 0.37);
        break;
    }
  }

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private noise(duration: number, volume: number, startTime: number): void {
    if (!this.ctx) return;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(startTime);
  }
}

export const gameAudio = new SchoolAudioEngine();

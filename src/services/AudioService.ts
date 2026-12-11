import type { ChimeTone } from '../utils/types';

export interface AudioPlayResult {
  ok: boolean;
  error?: string;
}

class AudioServiceImpl {
  private ctx: AudioContext | null = null;
  private loopHandle: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public async unlock(): Promise<AudioPlayResult> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return { ok: false, error: 'Web Audio API is not supported in this browser.' };
    }
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      return { ok: ctx.state === 'running' };
    } catch {
      return { ok: false, error: 'Audio playback requires a tap to unlock sound.' };
    }
  }

  public async playToneOnce(tone: ChimeTone): Promise<AudioPlayResult> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return { ok: false, error: 'Web Audio API is not supported in this browser.' };
    }
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx.state !== 'running') {
        return { ok: false, error: 'Browser blocked autoplay. Click Enable Sound to hear the chime.' };
      }
      this.schedulePattern(ctx, tone);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not start audio playback.' };
    }
  }

  public async startRingLoop(tone: ChimeTone): Promise<AudioPlayResult> {
    this.stopRing();
    const first = await this.playToneOnce(tone);
    this.loopHandle = window.setInterval(() => {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'running') {
        this.schedulePattern(ctx, tone);
      }
    }, 1800);
    return first;
  }

  public stopRing(): void {
    if (this.loopHandle !== null) {
      window.clearInterval(this.loopHandle);
      this.loopHandle = null;
    }
  }

  private schedulePattern(ctx: AudioContext, tone: ChimeTone): void {
    const now = ctx.currentTime;
    const sequences: Record<ChimeTone, Array<{ freq: number; start: number; dur: number; type: OscillatorType }>> = {
      dawn: [
        { freq: 523.25, start: 0, dur: 0.35, type: 'sine' },
        { freq: 659.25, start: 0.22, dur: 0.38, type: 'sine' },
        { freq: 783.99, start: 0.44, dur: 0.55, type: 'triangle' },
      ],
      pulse: [
        { freq: 880, start: 0, dur: 0.14, type: 'triangle' },
        { freq: 880, start: 0.22, dur: 0.14, type: 'triangle' },
        { freq: 1174.66, start: 0.44, dur: 0.26, type: 'triangle' },
      ],
      chime: [
        { freq: 587.33, start: 0, dur: 0.45, type: 'sine' },
        { freq: 880, start: 0.3, dur: 0.65, type: 'sine' },
      ],
    };

    for (const note of sequences[tone]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + note.start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  }
}

export const AudioService = new AudioServiceImpl();

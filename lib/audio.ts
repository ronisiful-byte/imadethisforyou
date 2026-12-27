/**
 * A deliberately small Web Audio layer: a low pad and soft pentatonic chimes.
 * Nothing is created until the listener turns sound on.
 */
const PENTATONIC = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
const PAD_NOTES = [146.83, 220.0, 293.66];

export class SceneAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private chimeTimer: number | null = null;
  private padNodes: OscillatorNode[] = [];
  private disposed = false;

  async enable(): Promise<boolean> {
    if (typeof window === "undefined" || typeof window.AudioContext === "undefined") {
      return false;
    }
    if (this.ctx) {
      try {
        await this.ctx.resume();
        return true;
      } catch {
        return false;
      }
    }

    try {
      const ctx = new AudioContext();
      this.ctx = ctx;
      await ctx.resume();

      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.4);
      this.master = master;

      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 820;
      padFilter.Q.value = 0.4;
      padFilter.connect(master);

      PAD_NOTES.forEach((frequency, index) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = frequency;
        osc.detune.value = index % 2 === 0 ? -4 : 5;

        const gain = ctx.createGain();
        gain.gain.value = 0.04 / (index + 1);

        // A very slow swell keeps the pad from sounding static.
        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 0.06 + index * 0.017;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.012 / (index + 1);
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);

        osc.connect(gain);
        gain.connect(padFilter);
        osc.start();
        lfo.start();
        this.padNodes.push(osc, lfo);
      });

      this.chimeTimer = window.setInterval(() => this.chime(), 2900);
      return true;
    } catch {
      this.dispose();
      return false;
    }
  }

  /** Plays one or two soft bell-like notes. Safe to call before enable(). */
  chime(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || ctx.state !== "running") return;

    const now = ctx.currentTime + 0.02;
    const count = Math.random() > 0.55 ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      const start = now + i * 0.24;
      const frequency = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = frequency;

      const shimmer = ctx.createOscillator();
      shimmer.type = "triangle";
      shimmer.frequency.value = frequency * 2.003;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.055, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 3.4);

      const shimmerGain = ctx.createGain();
      shimmerGain.gain.value = 0.1;

      osc.connect(gain);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(gain);
      gain.connect(master);

      osc.start(start);
      shimmer.start(start);
      osc.stop(start + 3.6);
      shimmer.stop(start + 3.6);
    }
  }

  private dispose(): void {
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    this.padNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Already stopped.
      }
      try {
        node.disconnect();
      } catch {
        // Already disconnected.
      }
    });
    this.padNodes = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
    }
    this.ctx = null;
    this.master = null;
  }

  disable(): void {
    if (this.disposed) return;
    this.disposed = true;
    const ctx = this.ctx;
    const master = this.master;
    if (ctx && master) {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      } catch {
        // Closing immediately is fine if the ramp fails.
      }
    }
    window.setTimeout(() => this.dispose(), 260);
  }
}

import type { AudioCue } from "./types";

export class GlitchAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private drone: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private tension: OscillatorNode | null = null;
  private tensionGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;

  get alive(): boolean {
    return this.ctx !== null;
  }

  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.18;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 640;
    filter.Q.value = 0.7;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.08;
    const drone = ctx.createOscillator();
    drone.type = "sine";
    drone.frequency.value = 98;
    const tensionGain = ctx.createGain();
    tensionGain.gain.value = 0;
    const tension = ctx.createOscillator();
    tension.type = "triangle";
    tension.frequency.value = 104;
    drone.connect(droneGain);
    tension.connect(tensionGain);
    droneGain.connect(filter);
    tensionGain.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);
    drone.start();
    tension.start();
    this.ctx = ctx;
    this.master = master;
    this.drone = drone;
    this.droneGain = droneGain;
    this.tension = tension;
    this.tensionGain = tensionGain;
    this.filter = filter;
    void ctx.resume();
  }

  stop(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.drone = null;
    this.droneGain = null;
    this.tension = null;
    this.tensionGain = null;
    this.filter = null;
    void ctx.close();
  }

  react(cue: AudioCue | null): void {
    if (!cue || !this.ctx || !this.drone || !this.filter || !this.tension || !this.tensionGain || !this.master) return;
    if (document.hidden) return;
    const now = this.ctx.currentTime;
    const freq = 86 + Math.min(220, cue.tapeMean * 3) + Math.min(40, cue.live * 1.4);
    this.drone.frequency.setTargetAtTime(freq, now, 0.08);
    this.filter.frequency.setTargetAtTime(380 + cue.live * 46, now, 0.1);
    const tense = cue.shield < 42 ? 0.05 : 0;
    this.tension.frequency.setTargetAtTime(freq + (cue.shield < 42 ? 7 : 0.4), now, 0.08);
    this.tensionGain.gain.setTargetAtTime(tense, now, 0.1);
    if (cue.kind === "birth" && cue.births > 0) this.ping(520 + cue.births * 18, 0.07, "sine", 0.09);
    if (cue.kind === "rewrite") {
      if (cue.decision === "improved" || cue.decision === "admitted") {
        this.ping(440, 0.12, "sine", 0.08);
        this.ping(660, 0.16, "triangle", 0.05);
      } else if (cue.decision === "exploring") {
        this.ping(190, 0.09, "sawtooth", 0.04);
      }
    }
    if (cue.kind === "restore") {
      this.ping(220, 0.22, "sine", 0.1);
      this.ping(330, 0.28, "sine", 0.06);
    }
    if (cue.kind === "refuse") this.ping(140, 0.14, "square", 0.04);
    if (cue.kind === "wound") this.ping(90, 0.1, "sawtooth", 0.05);
  }

  private ping(freq: number, dur: number, type: OscillatorType, gain: number): void {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
}

export const glitchAudio = new GlitchAudio();

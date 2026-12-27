/** Knocked off your feet: you go over, it all goes dark, and you wake up somewhere else. Only the timing; main.ts moves you. */
const FALL = 0.45, DARK = 1.1, WAKE = 2.4, LIGHT = 3.9, OVER = 5;
const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export class Knocked {
  private t = OVER;
  get on() { return this.t < OVER; }
  /** Still on the ground where it happened. */
  get lying() { return this.t < WAKE; }
  start() { if (!this.on) this.t = 0; }
  /** True once: this is the moment to wake up somewhere else. */
  update(dt: number): boolean { if (!this.on) return false; const was = this.t; this.t += Math.min(dt, 0.1); return was < WAKE && this.t >= WAKE; }
  /** How far over you have gone, 0 to 1. */
  get over() { return this.lying ? ease(this.t / FALL) : 0; }
  /** How dark it is, 0 to 1. */
  get dark() { return !this.on ? 0 : this.lying ? ease((this.t - FALL) / (DARK - FALL)) : 1 - ease((this.t - LIGHT) / (OVER - LIGHT)); }
}

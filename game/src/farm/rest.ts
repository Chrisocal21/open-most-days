/** What somebody does with nothing to do: stands a moment, sits down, and then just sits there, looking into the distance or at their phone. No looks in here. */

/** Seconds they stand before they sit down, and take to get up again. */
export const SETTLE = 4, RISE = 0.8;
/** Seconds of looking about, then of looking at the phone, over and over. */
export const STARE = 45, SCROLL = 35;

/** Whether somebody who has waited `t` seconds is on their phone. `seed` keeps two of them from doing everything together. */
export const scrolling = (t: number, seed: number) => (((t + seed) % (STARE + SCROLL)) + STARE + SCROLL) % (STARE + SCROLL) >= STARE;

export class Rest {
  private still = 0;
  private rising = 0;
  sitting = false;
  constructor(private readonly seed = 0) {}
  get phone() { return this.sitting && scrolling(this.still, this.seed); }
  /** `dt` more seconds with nothing to do, at the place where they wait. */
  wait(dt: number): 'idle' | 'sit' { this.still += dt; this.rising = 0; this.sitting = this.still >= SETTLE; return this.sitting ? 'sit' : 'idle'; }
  /** There is something to do. True while they are still getting up. */
  rise(dt: number): boolean {
    if (this.sitting) this.rising = RISE;
    this.sitting = false; this.still = 0;
    if (this.rising <= 0) return false;
    this.rising -= dt;
    return this.rising > 0;
  }
}

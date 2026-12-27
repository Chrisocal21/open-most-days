/**
 * Rod fishing, with nothing about how it looks: cast, wait through the nibbles, strike when it goes under, then play the fish.
 * Reel while it is calm and let go while it runs, or the line snaps. The wait, the nibbles and the strike are from Chris's Least Concern.
 */
import type { FishId } from './kitchen';

export type Phase = 'idle' | 'flying' | 'waiting' | 'bite' | 'fight' | 'landed';
export type Heard = 'splash' | 'nibble' | 'bite' | 'away' | 'snapped' | 'landed';
/** Shortest and longest cast (m), and the water it needs. */
export const NEAR = 4, FAR = 14, WATER = 0.4;
export const FLY = 0.6, WINDOW = 1.1, SHOW = 2.6;
/** How fast you reel, how fast it runs (m/s), and how near it must come to be lifted out. */
const REEL = 2.2, RUN = 1.3, LIFT = 1.8;
/** How common, how strong, and how long its runs are (s). */
export const KINDS: Record<FishId, { common: number; pull: number; run: number }> = { bluegill: { common: 7, pull: 1.2, run: 0.8 }, pike: { common: 3, pull: 1.35, run: 1.5 } };

export class Fishing {
  phase: Phase = 'idle';
  /** Seconds in this phase. */
  t = 0;
  /** How far out the line is (m), and how near it is to breaking: 1 snaps it. */
  dist = 0; tension = 0;
  running = false;
  fish: FishId = 'bluegill';
  /** Seconds since the last nibble. */
  nibbled = 9;
  private left = 0; private next = 0; private cast0 = 0;
  constructor(private readonly rand: () => number = Math.random) {}

  private go(p: Phase) { this.phase = p; this.t = 0; }
  cast(dist: number): boolean {
    if (this.phase !== 'idle') return false;
    this.cast0 = this.dist = Math.min(FAR, Math.max(NEAR, dist)); this.tension = 0; this.running = false; this.nibbled = 9;
    this.go('flying');
    return true;
  }
  /** Pull on the line: hooks a fish that is biting. Too soon, and the line just comes in. */
  strike(): 'hooked' | 'early' | null {
    if (this.phase === 'bite') {
      const all = Object.entries(KINDS) as [FishId, (typeof KINDS)[FishId]][];
      let r = this.rand() * all.reduce((n, [, k]) => n + k.common, 0);
      this.fish = (all.find(([, k]) => (r -= k.common) < 0) ?? all[0])[0];
      this.tension = 0.3; this.running = false; this.next = 1 + this.rand();
      this.go('fight');
      return 'hooked';
    }
    if (this.phase !== 'waiting') return null;
    this.stop();
    return 'early';
  }
  stop() { this.go('idle'); }

  /** Let `dt` seconds pass. Returns what just happened, if anything. */
  step(dt: number, reeling: boolean): Heard | null {
    this.t += dt; this.nibbled += dt;
    switch (this.phase) {
      case 'flying':
        if (this.t < FLY) return null;
        this.go('waiting'); this.left = 4 + this.rand() * 7; this.next = 0.8 + this.rand() * 1.2;
        return 'splash';
      case 'waiting':
        if ((this.left -= dt) <= 0) { this.go('bite'); return 'bite'; }
        if ((this.next -= dt) <= 0 && this.left > 0.6) { this.next = 1.1 + this.rand() * 1.6; this.nibbled = 0; return 'nibble'; }
        return null;
      case 'bite':
        if (this.t < WINDOW) return null;
        this.stop();
        return 'away';
      case 'fight': {
        const k = KINDS[this.fish];
        if ((this.next -= dt) <= 0) { this.running = !this.running; this.next = this.running ? k.run * (0.7 + this.rand() * 0.6) : 1.4 + this.rand() * 1.6; }
        const pull = reeling ? (this.running ? k.pull : 0.45) : this.running ? 0.5 : 0.1;
        this.tension += (pull - this.tension) * (1 - Math.exp(-dt * 1.6));
        if (this.tension >= 1) { this.stop(); return 'snapped'; }
        if (reeling && !this.running) this.dist -= REEL * dt;
        else if (this.running && !reeling) this.dist = Math.min(this.cast0 + 5, this.dist + RUN * dt);
        if (this.dist > LIFT) return null;
        this.go('landed');
        return 'landed';
      }
      case 'landed': if (this.t >= SHOW) this.stop(); return null;
      default: return null;
    }
  }
}

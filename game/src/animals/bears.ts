/**
 * A bear's temper, in numbers. It lets you hear it first. When it notices you it stands up and growls, and you have a moment to back
 * away. Stay, or come closer, and it charges. How it thinks is in herds.ts, with the other animals.
 */
import type { Animal } from './herds';

export const BEAR = {
  /** Heard from this far off when it is going about its day (m). */
  heard: 95,
  /** Standing up it waits this long (s); then it comes if you are nearer than `near`, or at once if you are nearer than `close`. Past `backed` it settles (m). */
  waits: 4, near: 23, close: 9, backed: 32,
  /** A charge lasts this long (s), and never this far from where it eats or sleeps (m). It is a little faster than you can run. */
  gives: 8, leash: 100,
  /** It swings from here, and the blow lands this far (m); when in the swing that is, and how long the whole of it takes (s). */
  reach: 2.1, lands: 2.9, swing: 0.5, swat: 1.2,
  /** An arrow slows it for this long (s). Left alone, one arrow heals in this long (s). */
  reels: 0.8, heals: 60,
  /** Seconds it lets you be after it gives up a charge, and after it has knocked you down. */
  sulks: 12, done: 40,
};
export const angry = (s: Animal['state']) => s === 'warn' || s === 'charge' || s === 'swat';

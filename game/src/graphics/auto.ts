/**
 * Which graphics quality a computer gets when the player has not chosen one. A quick test of the graphics chip picks it on the
 * first visit (probe.ts), then real play corrects it. No drawing in here.
 */
import type { QualityChoice, Tier } from '../land';

/** The graphics chip's speed: 1 is Chris's laptop (AMD Radeon 680M), which holds 60 fps on Low and about 26 to 46 on Medium. */
export type Score = { pixels: number; shapes: number };
export type Pick = {
  tier: Tier;
  /** The chip it was picked for: another chip gets a fresh test. */
  chip: string;
  score: Score | null;
  why: string;
  /** A quality that was tried and ran badly, so it is never picked again on this chip. */
  tooHeavy?: Tier;
};

const ORDER: readonly Tier[] = ['low', 'medium', 'high'];
/** How many times faster than Chris's laptop a chip must be. Medium takes about 3.3 times the work of Low there, High about 5. */
export const NEEDS = { medium: 3.6, high: 6 };
/** The window those numbers were measured in (pixels). */
const MEASURED = 1523 * 711;

/** One number out of the two, held down by the slower one, and lower for a bigger window. */
export function speed(s: Score, pixels: number): number {
  const both = 2 / (1 / Math.max(1e-6, s.pixels) + 1 / Math.max(1e-6, s.shapes));
  return both / (0.5 + 0.5 * Math.max(0.5, pixels / MEASURED));
}
export function firstPick(score: Score | null, pixels: number, chip: string): Pick {
  if (!score) return { tier: 'low', chip, score, why: 'the graphics chip could not be tested, so it starts on the lightest' };
  const v = speed(score, pixels), tier = v >= NEEDS.high ? 'high' : v >= NEEDS.medium ? 'medium' : 'low';
  return { tier, chip, score, why: `the quick test at the start: ${v.toFixed(1)} times the speed of the laptop the game is made on` };
}

/** A few seconds of real play: the middle frame's working time (ms), and how sharp the picture was (1 is full). */
export type Reading = { cost: number; scale: number };
/** Working times (ms) that say a quality is too much even at its blurriest, or so light that the next one up would fit. */
export const HEAVY = 20, EASY: Partial<Record<Tier, number>> = { low: 5, medium: 9 };
/** The quality this reading asks for. The same one back means it is fine. */
export function better(p: Pick, r: Reading, least: number): Tier {
  const i = ORDER.indexOf(p.tier);
  if (!Number.isFinite(r.cost)) return p.tier;
  if (i > 0 && r.cost > HEAVY && r.scale <= least + 0.05) return r.cost > 40 ? 'low' : ORDER[i - 1];
  const next = ORDER[i + 1], easy = EASY[p.tier];
  if (next && easy && r.cost < easy && r.scale > 0.98 && (!p.tooHeavy || i + 1 < ORDER.indexOf(p.tooHeavy))) return next;
  return p.tier;
}
export function moveTo(p: Pick, tier: Tier, r: Reading): Pick {
  const down = ORDER.indexOf(tier) < ORDER.indexOf(p.tier);
  return { ...p, tier, tooHeavy: down ? ORDER[ORDER.indexOf(tier) + 1] : p.tooHeavy, why: `${p.tier} ran ${down ? 'too slowly' : 'with room to spare'}: ${r.cost.toFixed(1)} ms a frame at ${Math.round(r.scale * 100)}% sharp` };
}

const SECONDS = 3, IN_PLAY = 5, BEFORE = 2;
/** Watches real frames and answers once, when several readings in a row agree the quality should change. */
export class Watch {
  private t = 0; private run = 0; private wants: Tier; private over = false;
  constructor(private pick: Pick, private least: number) { this.wants = pick.tier; }
  /** `playing` is false behind the start screen, where a change costs nothing, so it makes up its mind sooner. */
  frame(dt: number, r: Reading, playing: boolean): Pick | null {
    if (this.over || (this.t += dt) < SECONDS) return null;
    this.t = 0;
    const want = better(this.pick, r, this.least);
    this.run = want === this.wants ? this.run + 1 : 1;
    this.wants = want;
    if (want === this.pick.tier || this.run < (playing ? IN_PLAY : BEFORE)) return null;
    this.over = true;
    return moveTo(this.pick, want, r);
  }
}

const isTier = (v: unknown): v is Tier => ORDER.includes(v as Tier);
/** What is remembered can be anything. */
export const readChoice = (v: unknown): QualityChoice => (isTier(v) ? v : 'auto');
export function readPick(v: unknown, chip: string): Pick | null {
  const p = v as Pick | null;
  return p && typeof p === 'object' && isTier(p.tier) && p.chip === chip ? { ...p, tooHeavy: isTier(p.tooHeavy) ? p.tooHeavy : undefined, why: String(p.why ?? '') } : null;
}

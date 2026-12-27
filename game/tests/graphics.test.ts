import { describe, expect, it } from 'vitest';
import { Watch, better, firstPick, moveTo, readChoice, readPick, type Pick } from '../src/graphics/auto';

const PX = 1523 * 711, at = (n: number) => firstPick({ pixels: n, shapes: n }, PX, 'chip').tier;
const pick = (tier: Pick['tier'], more: Partial<Pick> = {}): Pick => ({ tier, chip: 'chip', score: null, why: '', ...more });
const slow = { cost: 38, scale: 0.7 }, easy = { cost: 3, scale: 1 };

describe('automatic graphics', () => {
  it('starts slow chips on low, and fast ones higher', () => {
    expect([0.3, 1, 2, 4, 9].map(at)).toEqual(['low', 'low', 'low', 'medium', 'high']);
    expect(firstPick(null, PX, 'chip').tier).toBe('low');
  });
  it('asks more of the chip for a bigger window, and is held down by its weak side', () => {
    expect(firstPick({ pixels: 7, shapes: 7 }, PX * 4, 'chip').tier).toBe('low');
    expect(firstPick({ pixels: 30, shapes: 1 }, PX, 'chip').tier).toBe('low');
  });
  it('steps down when a quality is slow even at its blurriest, and up when there is lots of room', () => {
    expect(better(pick('medium'), slow, 0.7)).toBe('low');
    expect(better(pick('high'), slow, 0.7)).toBe('medium');
    expect(better(pick('high'), { cost: 53, scale: 0.7 }, 0.7)).toBe('low');
    expect(better(pick('high'), { cost: 38, scale: 1 }, 0.7)).toBe('high'); // the picture can still get softer first
    expect(better(pick('low'), slow, 0.6)).toBe('low');
    expect(better(pick('low'), easy, 0.6)).toBe('medium');
    expect(better(pick('low'), { cost: 13, scale: 1 }, 0.6)).toBe('low');
    expect(better(pick('medium'), { cost: NaN, scale: 1 }, 0.7)).toBe('medium');
  });
  it('never goes back to one that was too much', () => {
    const p = moveTo(pick('medium'), 'low', slow);
    expect(p.tooHeavy).toBe('medium');
    expect(better(p, easy, 0.6)).toBe('low');
  });
  it('waits for several readings that agree, and answers once', () => {
    const run = (w: Watch, seconds: number, r: typeof slow, playing: boolean) => { for (let t = 0; t < seconds; t += 0.05) { const a = w.frame(0.05, r, playing); if (a) return a; } return null; };
    const w = new Watch(pick('medium'), 0.7);
    expect(run(w, 10, slow, true)).toBeNull();
    expect(run(w, 4, { cost: 12, scale: 1 }, true)).toBeNull();
    expect(run(w, 10, slow, true)).toBeNull();
    expect(run(w, 10, slow, true)?.tier).toBe('low');
    expect(run(w, 60, slow, true)).toBeNull();
    expect(run(new Watch(pick('high'), 0.7), 7, slow, false)?.tier).toBe('medium');
  });
  it('reads junk as automatic, and tests a new chip again', () => {
    expect([null, 4, 'ultra', 'high'].map(readChoice)).toEqual(['auto', 'auto', 'auto', 'high']);
    expect(readPick(pick('high'), 'chip')?.tier).toBe('high');
    for (const v of [null, 7, {}, { tier: 'ultra', chip: 'chip' }]) expect(readPick(v, 'chip')).toBeNull();
    expect(readPick(pick('high'), 'another')).toBeNull();
  });
});

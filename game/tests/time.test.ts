import { describe, expect, it } from 'vitest';
import { CROPS, DRY_HOURS, SLOW, dig, live, newGarden, plant, water } from '../src/farm/garden';
import { stock } from '../src/farm/stand';
import { Pace, RATES } from '../src/farm/time';
import { DEFAULT_SPEED, ValleyClock } from '../src/land/world/clock';

describe('time', () => {
  it('goes one step slower or faster, and stops at the ends', () => {
    const set: number[] = [], p = new Pace((r) => set.push(r));
    for (let i = 0; i < 9; i++) p.step(1);
    expect(p.rate).toBe(15);
    for (let i = 0; i < 9; i++) p.step(-1);
    expect(p.rate).toBe(0);
    p.to(2); expect(set.at(-1)).toBe(2);
  });
  it('stands still when paused, and never runs backwards', () => {
    const c = new ValleyClock(), p = new Pace((r) => { c.speed = DEFAULT_SPEED * r; });
    for (const r of RATES) { const was = c.hours; p.to(r); c.update(60); expect(c.hours - was).toBeCloseTo(r); }
  });
  it('is slow in the soil, and at its own pace at the market', () => {
    const g = newGarden(); dig(g, 0, 0); plant(g, 0, 0, 'corn'); water(g, 0, 0, 9); stock(g.stand, 'corn', 5);
    const b = g.beds.get('0,0')!;
    live(g, 3); expect(b.plant!.grown).toBeCloseTo(3 / SLOW); expect(b.wet).toBeCloseTo(1 - 3 / SLOW / DRY_HOURS); expect(g.hours).toBe(3);
    expect(g.stand.shelf.corn).toBe(0);
    const { first, ripening } = CROPS.corn; expect((first + ripening) * SLOW).toBeGreaterThan(36); // corn takes well over a day
  });
  it('comes to the same thing in one long step or many short ones', () => {
    const grow = (n: number) => { const g = newGarden(); dig(g, 0, 0); plant(g, 0, 0, 'tomato'); water(g, 0, 0, 9); for (let i = 0; i < n; i++) live(g, 60 / n); return g.beds.get('0,0')!; };
    expect(grow(1).plant!.grown).toBeCloseTo(grow(500).plant!.grown, 6); expect(grow(500).plant!.grown).toBeCloseTo(DRY_HOURS, 6);
  });
});

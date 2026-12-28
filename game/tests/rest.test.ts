import { describe, expect, it } from 'vitest';
import { Farmhand } from '../src/farm/farmhand';
import { newGarden } from '../src/farm/garden';
import { RISE, Rest, SETTLE, SCROLL, STARE, scrolling } from '../src/farm/rest';
import { PLACES, ROUND, seatOf } from '../src/farm/seats';

describe('resting', () => {
  it('stands a moment, sits, and gets up before going anywhere', () => {
    const r = new Rest(); expect(r.wait(SETTLE - 0.1)).toBe('idle'); expect(r.wait(0.2)).toBe('sit'); expect(r.sitting).toBe(true);
    let up = 0; while (r.rise(0.05)) up += 0.05;
    expect(up).toBeGreaterThan(RISE - 0.15); expect(up).toBeLessThan(RISE + 0.05); expect(r.sitting).toBe(false); expect(r.wait(0.1)).toBe('idle'); expect(r.rise(0.05)).toBe(false);
  });
  it('is on the phone part of the time, and not everybody at once', () => {
    let on = 0, both = 0; for (let t = 0; t < 8000; t++) { if (scrolling(t, 0)) on++; if (scrolling(t, 0) && scrolling(t, 31)) both++; }
    expect(on / 8000).toBeCloseTo(SCROLL / (SCROLL + STARE), 1); expect(both).toBeLessThan(on);
  });
  it('sits a farmhand with no job down at his place, and he stays put', () => {
    const g = newGarden(), man = new Farmhand(g, () => {}); for (const j in g.hand.jobs) g.hand.jobs[j as keyof typeof g.hand.jobs] = false;
    man.x += 0.7; for (let i = 0; i < 20 * 12; i++) man.update(0.05);
    expect(man.move).toBe('sit'); expect(Math.hypot(man.x - PLACES[0].x, man.z - PLACES[0].z)).toBeLessThan(0.06); expect(Math.abs(man.yaw - PLACES[0].yaw)).toBeLessThan(0.02);
    let phone = 0; for (let i = 0; i < 20 * 160; i++) { man.update(0.05); expect(man.move).toBe('sit'); if (man.phone) phone++; }
    expect(phone).toBeGreaterThan(20 * 50); expect(phone).toBeLessThan(20 * 90);
  });
  it('has a seat for each of them, clear of where the others stand', () => {
    expect(PLACES).toHaveLength(7); for (const p of PLACES) for (const q of PLACES) { const s = seatOf(q); if (p !== q) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(ROUND + 0.4); }
  });
});

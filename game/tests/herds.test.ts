import { beforeAll, describe, expect, it } from 'vitest';
import { AWAKE, HERDS, Herds, feeding, type Place } from '../src/animals/herds';
import { sightRange, stepNoise, type You } from '../src/animals/senses';
import { generateValley } from '../src/land/valley/generate';
import { createValley } from '../src/land/valley/valley';
import { pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';

let place: Place;
beforeAll(() => {
  const land = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...createWorks(land).solids];
  place = { ...land, wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return null; } };
});
const you = (o: Partial<You>): You => ({ x: 0, z: 0, crouching: false, running: false, moving: true, ...o });
const run = (h: Herds, s: number, hour: number, eye: { x: number; z: number }, y: You | null, each?: () => void) => { for (let t = 0; t < s; t += 1 / 30) { h.update(1 / 30, hour, eye, y); each?.(); } };

describe('the deer', () => {
  it('notice a runner sooner than a walker, and a sneak last', () => {
    const see = (o: Partial<You>) => sightRange(you(o), false, false, 0);
    expect(see({ running: true })).toBeGreaterThan(see({}));
    expect(see({ crouching: true })).toBeLessThan(see({}) / 2);
    expect(sightRange(you({}), true, true, 1)).toBeLessThan(see({}) / 2);
    expect(stepNoise(you({ moving: false }))).toBe(0);
  });
  it('start on open ground at any hour', () => {
    for (const hour of [7, 12, 17, 23]) { const h = new Herds(place, hour, hour); for (const d of h.animals) expect(h.open(d.x, d.z), `${HERDS[d.herd].name} at ${hour}`).toBe(true); }
  });
  it('stay out of water, walls, trunks and yards while they wander, and near their spot', () => {
    for (const [i, s] of HERDS.entries()) {
      const h = new Herds(place, 17, 5 + i), mine = h.animals.filter((d) => d.herd === i), start = mine.map((d) => ({ x: d.x, z: d.z }));
      let went = 0;
      run(h, 90, 17, s.feed, null, () => mine.forEach((d, k) => { went = Math.max(went, Math.hypot(d.x - start[k].x, d.z - start[k].z)); if (!h.open(d.x, d.z)) throw new Error(`${s.name}: ${d.x}, ${d.z}`); }));
      expect(went, s.name).toBeGreaterThan(5);
      for (const d of mine) expect(Math.hypot(d.x - s.feed.x, d.z - s.feed.z), s.name).toBeLessThan(s.feed.r * 3 + 5);
    }
  });
  it('run when you walk up, all of them, and get well away', () => {
    for (const [i, s] of HERDS.entries()) {
      if (s.kind === 'bear') continue; // it does not run: see bears.test.ts
      const h = new Herds(place, 17, 9 + i), mine = h.animals.filter((d) => d.herd === i), c = mine[0], y = you({ x: c.x + 6, z: c.z });
      run(h, 3, 17, y, y);
      expect(mine.filter((d) => d.state === 'flee').length, s.name).toBeGreaterThanOrEqual(mine.length - 1);
      run(h, 14, 17, y, y, () => { for (const d of mine) if (!h.open(d.x, d.z)) throw new Error(`${s.name}: ${d.x}, ${d.z}`); });
      expect(Math.hypot(c.x - y.x, c.z - y.z), s.name).toBeGreaterThan(45);
    }
  });
  it('let a still, crouching watcher be at 30 m', () => {
    const h = new Herds(place, 17, 3), d = h.animals[3], y = you({ x: d.x + 30, z: d.z, crouching: true, moving: false });
    run(h, 2, 17, y, y);
    expect(d.state).not.toBe('flee');
  });
  it('go from the field to the woods when their hours change', () => {
    const h = new Herds(place, 17, 4), s = HERDS[0], mine = h.animals.filter((d) => d.herd === 0);
    expect(feeding(12)).toBe(false);
    run(h, 150, 12, s.feed, null);
    for (const d of mine) expect(Math.hypot(d.x - s.cover.x, d.z - s.cover.z)).toBeLessThan(s.cover.r + 24);
    // the ones nobody is near are just there
    h.update(1 / 30, 17, { x: 0, z: 790 }, null);
    for (const d of mine) expect(Math.hypot(d.x - s.feed.x, d.z - s.feed.z)).toBeLessThan(s.feed.r * 3);
    expect(Math.hypot(s.feed.x, s.feed.z - 790)).toBeGreaterThan(AWAKE);
  });
});

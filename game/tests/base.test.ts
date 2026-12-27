import { describe, expect, it } from 'vitest';
import { BUILDS, BUILD_IDS, COVER, has, raise } from '../src/farm/base';
import { Farmhand } from '../src/farm/farmhand';
import { STRIPS, stripBeds } from '../src/farm/field';
import { newGarden, dig, plant, bedKey } from '../src/farm/garden';
import { HARVESTER, TRAILER, TRUCK, cutLegs, drivePath, inYard, towLegs, truckLegs } from '../src/farm/machines';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { ROADS } from '../src/world/plan';

const again = (g: ReturnType<typeof newGarden>) => JSON.parse(JSON.stringify(pack(g, new Date('2026-12-27T12:00:00Z')))) as SaveFile;
describe('the home base', () => {
  it('takes the money once, and only if you have it', () => {
    for (const id of BUILD_IDS) {
      const g = newGarden(), { price } = BUILDS[id];
      g.stand.cash = price - 1; expect(raise(g, id)).toBe(false); expect([g.stand.cash, g.built.length]).toEqual([price - 1, 0]);
      g.stand.cash = price + 7; expect(raise(g, id)).toBe(true); expect(g.stand.cash).toBe(7);
      g.stand.cash = price * 2; expect(raise(g, id)).toBe(false); expect(g.stand.cash).toBe(price * 2); expect(g.built).toEqual([id]);
    }
  });
  it('is still there when you come back, and older farms start with the spots empty', () => {
    const g = newGarden(); g.stand.cash = 5000; raise(g, 'cover'); expect(has(unpack(again(g)), 'cover')).toBe(true);
    const { built: _, ...old } = again(g), back = unpack({ ...old, version: 15 } as SaveFile); expect(back.built).toEqual([]); expect(back.stand.cash).toBe(4500);
    expect(unpack({ ...again(g), built: ['cover', 'cover', 'castle'] } as unknown as SaveFile).built).toEqual(['cover']);
  });
  it('stands clear of everything the machines do, and covers the three of them', () => {
    const { posts, corners, sign } = BUILDS.cover, spots = [...posts, ...corners, { x: sign.x - 0.8, z: sign.z }, { x: sign.x + 0.8, z: sign.z }];
    const clear = (path: { x: number; z: number }[], half: number) => { for (const s of spots) expect(Math.min(...path.map((p) => Math.hypot(p.x - s.x, p.z - s.z)))).toBeGreaterThan(half + 0.6); };
    for (const way of [STRIPS, STRIPS.slice(1), ...STRIPS.map((z) => [z])]) { clear(cutLegs(way).flatMap((l) => l.path), 2.4); clear(drivePath(way), 1.8); }
    clear(truckLegs().flatMap((l) => l.path), 1.36); clear(towLegs().flatMap((l) => l.path), 1.5);
    for (const [m, back, front, half] of [[HARVESTER, 3.6, 4.2, 2.4], [TRUCK, 4, 3.5, 1.36], [TRAILER, 1.9, 3.4, 1.24]] as const) { const { west, south } = inYard(m); expect(west - back).toBeGreaterThan(COVER.west0 - 0.7); expect(west + front).toBeLessThan(COVER.west1 + 0.7); expect(south - half).toBeGreaterThan(COVER.south0); expect(south + half).toBeLessThan(COVER.south1); }
    // the whole roof is on one side of the lane, clear of its ruts
    const lane = ROADS.find((r) => r.name === 'Bridge lane')!; for (const c of corners) for (const [i, b] of lane.points.slice(1).entries()) { const a = lane.points[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz))); expect(Math.hypot(a.x + dx * t - c.x, a.z + dz * t - c.z)).toBeGreaterThan(lane.half + 2.5); }
  });
  it('gets the harvest in sooner', () => {
    const time = (cover: boolean) => {
      const g = newGarden(); if (cover) g.built.push('cover');
      for (const s of stripBeds(STRIPS[2])) { dig(g, s.x, s.z); plant(g, s.x, s.z, 'corn'); g.beds.get(bedKey(s.x, s.z))!.plant!.grown = 40; }
      g.hand.jobs.harvest = true; const h = new Farmhand(g, () => {}); let t = 0;
      do { h.update(0.05); t += 0.05; } while (t < 3000 && (g.stand.shelf.corn === 0 || h.job));
      expect(g.stand.shelf.corn).toBeGreaterThan(500); return t;
    };
    const slow = time(false), fast = time(true); expect(fast).toBeLessThan(slow * 0.97); expect(fast).toBeGreaterThan(slow * 0.8);
  });
});

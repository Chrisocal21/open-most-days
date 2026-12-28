import { describe, expect, it } from 'vitest';
import { BENCH, BUILDS, CLEARED, BAY, GARAGE, VEG_BIN, WORKBENCH, atGarage, has, raise } from '../src/farm/base';
import { SIZE } from '../src/farm/car';
import { HOME, walkTo } from '../src/farm/farmhand';
import { TUNES, TUNE_IDS, nextTune, pace, tune } from '../src/farm/garage';
import { newGarden } from '../src/farm/garden';
import { atShed, bringLegs, haulLegs } from '../src/farm/machines';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { STAND } from '../src/farm/stand';
import { pushOutOf } from '../src/world/farmyard';

const COST = TUNE_IDS.reduce((n, id) => n + TUNES[id].price, 0);
const built = (cash = COST) => { const g = newGarden(); g.stand.cash = BUILDS.garage.price + cash; raise(g, 'garage'); return g; };
const hits = (p: { x: number; z: number }, r: number) => [...BUILDS.garage.walls!, ...BUILDS.garage.round!.map((q) => ({ ...q, yaw: 0, solid: { round: q.r } }))].some((w) => pushOutOf(w, p.x, p.z, r));

describe('the garage', () => {
  it('is paid for once', () => { const g = built(0); expect([g.stand.cash, has(g, 'garage'), raise(g, 'garage')]).toEqual([0, true, false]); });
  it('does each bench job once, in order, for its price', () => {
    const g = built(COST + 5), did = [];
    for (let i = 0; i < 9; i++) { const id = tune(g); if (id) did.push(id); }
    expect(did).toEqual(TUNE_IDS); expect(g.stand.cash).toBe(5); expect(nextTune(g)).toBeNull();
  });
  it('takes nothing without the garage or the money', () => {
    const none = newGarden(); none.stand.cash = 1000; expect([tune(none), none.stand.cash, none.tuned]).toEqual([null, 1000, []]);
    const poor = built(TUNES.hoe.price - 1); expect([tune(poor), poor.stand.cash]).toEqual([null, TUNES.hoe.price - 1]);
  });
  it('makes only that tool quicker', () => { const g = built(); expect(pace(g, 'hoe')).toBe(1); tune(g); expect(pace(g, 'hoe')).toBe(TUNES.hoe.pace); expect(pace(g, 'can')).toBe(1); });
  it('is kept in a save, and an older save has none', () => {
    const g = built(); tune(g); tune(g); const file = pack(g, new Date()); expect(unpack(file).tuned).toEqual(['hoe', 'can']);
    const { tuned: _, ...old } = file; expect(unpack({ ...old, version: 18, built: ['storage'] } as unknown as SaveFile)).toMatchObject({ tuned: [], built: ['storage'] });
    expect(unpack({ ...file, tuned: ['can', 'can', 'x'] } as unknown as SaveFile).tuned).toEqual(['can']);
  });
  it('lets you walk in to the bench, and leaves the other bay open for the car', () => {
    for (let out = 7; out > WORKBENCH.out + 0.9; out -= 0.1) expect(hits(atGarage(WORKBENCH.x, out), 0.35)).toBe(false);
    expect(hits(atGarage(0, GARAGE.deep), 0.35)).toBe(true); expect(hits(atGarage(BAY.x, 0), 1.3)).toBe(false); expect(hits(atGarage(GARAGE.half, 0), 0.35)).toBe(true);
    expect(BAY.out + SIZE.front).toBeLessThan(GARAGE.deep); expect(BAY.out + SIZE.back).toBeGreaterThan(GARAGE.wall - GARAGE.deep);
  });
  it('is out of the way of the machines and the farmhand', () => {
    for (const l of [...bringLegs(), ...haulLegs()]) for (const p of l.path) expect(hits(p, 2)).toBe(false);
    const ends = [HOME, atShed(VEG_BIN.x, 10.1), atShed(BENCH.x, 10.15), { x: STAND.x - 2.4, z: STAND.z + 1.1 }];
    for (const a of ends) for (const b of ends) { const way = [a, ...walkTo(a, b)]; for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.01) expect(hits({ x: way[i - 1].x + (way[i].x - way[i - 1].x) * t, z: way[i - 1].z + (way[i].z - way[i - 1].z) * t }, 0.35)  , JSON.stringify([way, i])).toBe(false); }
    expect(CLEARED.some((c) => [GARAGE, atGarage(0, 10)].every((p) => p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1))).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { BUILDS, BUILD_IDS, CHANNELS, CLEARED, GLASS, PACK, atGlass, raise } from '../src/farm/base';
import { HOME, walkTo } from '../src/farm/farmhand';
import { STRIPS } from '../src/farm/field';
import { BASKET, CROPS, SLOW, away, live, newGarden, pass, ripeness, total, type Garden } from '../src/farm/garden';
import { COLLECTS, CRATE_HOLDS, LONG, ROWS, again, crateValue, crated, pickHydro, takeCrate } from '../src/farm/hydro';
import { atShed, bringLegs, cutLegs, haulLegs, towLegs, truckLegs } from '../src/farm/machines';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { STAND } from '../src/farm/stand';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { FIELDS, LONE_TREES, ROADS } from '../src/world/plan';
import { sales } from '../src/phone/home';

const built = (send = false) => { const g = newGarden(); g.stand.cash = BUILDS.hydro.price; raise(g, 'hydro'); g.hydro.send = send; return g; };
const spots = (g: Garden) => g.hydro.rows.flat().reduce((n, p) => n + p.set.length, 0);
const { walls, round } = BUILDS.hydro, solid = [...walls!, ...round!.map((p) => ({ ...p, yaw: 0, solid: { round: p.r } }))];
const hits = (p: { x: number; z: number }, r: number) => solid.some((w) => pushOutOf(w, p.x, p.z, r));

describe('the hydroponic house', () => {
  it('plants itself once it is built, and not before', () => {
    const none = newGarden(); live(none, 100); expect(none.hydro).toEqual({ ...newGarden().hydro });
    const g = built(); live(g, 0.01); expect(g.hydro.rows.map((r) => [r.length, r[0].crop])).toEqual(ROWS.map((c) => [LONG, c])); expect(crated(g)).toBe(0);
  });
  it('gives every crop, over and over, faster than soil', () => {
    const g = built(true); live(g, 60); expect(g.hydro.sold).toBeGreaterThan(0); const own = built(); live(own, 40); for (const c of ROWS) expect(own.hydro.crate[c], c).toBeGreaterThan(0);
    for (const p of g.hydro.rows.flat()) { expect(p.grown).toBeCloseTo((60 / SLOW) * 1.25, 6); for (const s of p.set) expect(s).toBeLessThanOrEqual(p.grown + again(p.crop) + CROPS[p.crop].last); }
  });
  it('comes to the same thing in one long step as in many', () => { const a = built(true), b = built(true); live(a, 0.01); live(b, 0.01); live(a, 5.4); for (let i = 0; i < 54; i++) live(b, 0.1); expect(a.hydro.crate).toEqual(b.hydro.crate); for (let i = 0; i < 40; i++) live(a, 0.5); for (let i = 0; i < 400; i++) live(b, 0.05); expect(a.hydro.sold + crated(a)).toBe(b.hydro.sold + crated(b)); expect(a.hydro.rows[0][0].grown).toBeCloseTo(b.hydro.rows[0][0].grown, 6); });
  it('stops at a full crate, keeps what is ripe, and never bursts out after', () => {
    const g = built(); for (let i = 0; i < 300; i++) live(g, 1); expect(crated(g)).toBe(CRATE_HOLDS); const ripe = g.hydro.rows.flat().reduce((n, p) => n + p.set.filter((_, i) => ripeness(p, i) >= 1).length, 0); expect(ripe).toBe(spots(g));
    let got = 0; while (crated(g)) { got += takeCrate(g); g.basket = newGarden().basket; } expect(got).toBe(CRATE_HOLDS); live(g, 0.1); expect(crated(g)).toBeLessThanOrEqual(CRATE_HOLDS); expect(crated(g)).toBeLessThanOrEqual(spots(g));
  });
  it('is paid once for what the store takes, and shows it on the money page', () => {
    const g = built(true); live(g, 0.01); g.hydro.crate.lettuce = 10; g.hydro.crate.tomato = 5; const cash = g.stand.cash, worth = crateValue(g); expect(worth).toBe(25);
    away(g, COLLECTS); expect(g.stand.cash).toBe(cash + 25); expect([crated(g), g.hydro.sold, g.hydro.earned]).toEqual([0, 15, 25]); away(g, COLLECTS * 3); expect(g.stand.cash).toBe(cash + 25);
    expect(sales(g).lines.find((l) => l.id === 'hydro')).toMatchObject({ sold: 15, earned: 25 }); expect(g.hydro.next).toBeGreaterThan(0); expect(g.hydro.next).toBeLessThanOrEqual(COLLECTS);
  });
  it('leaves the crate alone when the store is told not to come, and nothing grows while the game is closed', () => { const g = built(); live(g, 0.01); g.hydro.crate.strawberry = 7; const grown = g.hydro.rows[0][0].grown; away(g, 50); expect(crated(g)).toBe(7); expect(g.hydro.rows[0][0].grown).toBe(grown); });
  it('lets you pick by hand, only what is ripe and only what you can carry', () => {
    const g = built(); live(g, 0.01); const p = g.hydro.rows[2][0]; expect(pickHydro(g, p, 0)).toBe(false); p.grown = p.set[0] + CROPS.tomato.ripening + 0.1; expect(pickHydro(g, p, 0)).toBe(true); expect(g.basket.tomato).toBe(1); expect(pickHydro(g, p, 0)).toBe(false); expect(pickHydro(g, p, 99)).toBe(false);
    const l = g.hydro.rows[0][0]; l.grown = 20; g.basket.corn = BASKET - 1; expect(pickHydro(g, l, 1)).toBe(false); expect(total(g.basket)).toBe(BASKET); g.basket.corn = 0; expect(pickHydro(g, l, 1)).toBe(true); expect(l.set[1]).toBeCloseTo(l.grown + CROPS.lettuce.first, 6);
  });
  it('is kept in a save, and an older save has an empty one', () => {
    const g = built(); live(g, 40); g.hydro.sold = 12; g.hydro.earned = 20; const file = JSON.parse(JSON.stringify(pack(g, new Date('2026-12-27T12:00:00Z')))) as SaveFile, back = unpack(file);
    expect(back.hydro.crate).toEqual(g.hydro.crate); expect([back.hydro.send, back.hydro.sold, back.hydro.earned]).toEqual([false, 12, 20]); back.hydro.rows.flat().forEach((p, i) => { const q = g.hydro.rows.flat()[i]; expect(p.crop).toBe(q.crop); expect(p.grown).toBeCloseTo(q.grown, 2); p.set.forEach((s, k) => expect(s).toBeCloseTo(q.set[k], 2)); });
    const { hydro: _, ...old } = file, was = unpack({ ...old, version: 21, built: ['fishing'] } as unknown as SaveFile); expect(was.hydro).toEqual(newGarden().hydro); expect(was.built).toEqual(['fishing']);
    const bad = unpack({ ...file, hydro: { crate: { tomato: 9999, lettuce: 9999 }, rows: [[{ grown: 'x' }], null, []], next: -4 } } as unknown as SaveFile).hydro; expect(total(bad.crate)).toBe(CRATE_HOLDS); expect(bad.rows.flat()).toHaveLength(3 * LONG); pass(back, 1);
  });
  it('lets you in at the door, down both sides and to the crates', () => {
    for (let out = 10; out > 3.4; out -= 0.1) expect(hits(atGlass(0, out), 0.35)).toBe(false);
    for (const x of [(CHANNELS[0].x + CHANNELS[1].x) / 2 + 0.15, (CHANNELS[1].x + CHANNELS[2].x) / 2]) for (let out = 3.4; out > GLASS.back + 0.6; out -= 0.1) expect(hits(atGlass(x, out), 0.35), `${x} ${out}`).toBe(false);
    for (let x = 0; x > PACK.x + PACK.wide / 2 + 0.4; x -= 0.1) expect(hits(atGlass(x, PACK.z), 0.35)).toBe(false);
  });
  it('stands on clear ground, away from everything', () => {
    for (const w of [...BUILDS.hydro.corners, ...solid]) for (const b of FARMYARD) expect(pushOutOf(b, w.x, w.z, 4)).toBeNull();
    for (const id of BUILD_IDS) if (id !== 'hydro') for (const p of BUILDS[id].corners) expect(Math.hypot(p.x - GLASS.x, p.z - GLASS.z)).toBeGreaterThan(14);
    for (const t of LONE_TREES) expect(Math.hypot(t.x - GLASS.x, t.z - GLASS.z)).toBeGreaterThan(12);
    const p = FIELDS.find((f) => f.crop === 'pasture' && f.owner === 'Home')!; for (const c of BUILDS.hydro.corners) expect(c.x).toBeLessThan(p.x0 - 3);
    for (const l of [...bringLegs(), ...haulLegs(), ...truckLegs(), ...towLegs(), ...cutLegs(STRIPS)]) for (const q of l.path) expect(hits(q, 2)).toBe(false);
    for (const r of ROADS) for (const [i, b] of r.points.slice(1).entries()) { const a = r.points[i]; if (Math.max(a.x, b.x) < -260 || Math.min(a.x, b.x) > -60) continue; for (let t = 0; t <= 1; t += 0.002) expect(hits({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, r.half + 1)).toBe(false); }
    const ends = [HOME, atShed(0, 10.1), { x: STAND.x - 2.4, z: STAND.z + 1.1 }]; for (const a of ends) for (const b of ends) { const way = [a, ...walkTo(a, b)]; for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.005) expect(hits({ x: way[i - 1].x + (way[i].x - way[i - 1].x) * t, z: way[i - 1].z + (way[i].z - way[i - 1].z) * t }, 0.35)).toBe(false); }
    expect(CLEARED.some((c) => BUILDS.hydro.corners.every((q) => q.x >= c.x0 && q.x <= c.x1 && q.z >= c.z0 && q.z <= c.z1))).toBe(true);
  });
});

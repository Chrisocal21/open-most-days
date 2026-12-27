import { describe, expect, it } from 'vitest';
import { BUILDS, BUILD_IDS, CLEAN, CLEARED, FISH_SHED, ICE, atFishShed, raise } from '../src/farm/base';
import { HOME, walkTo } from '../src/farm/farmhand';
import { STRIPS } from '../src/farm/field';
import { CLEANING, ICE_HOLDS, TRAYS, bagged, clean, layOnIce, nextFish, onIce, roomOnIce, takeFish, takeTrays, trays } from '../src/farm/fishShed';
import { newGarden, pass, type Garden } from '../src/farm/garden';
import { FILLETS, FILLET_IDS, FISH, FOOD, GRILLS, SMOKES, STRINGER, carriedFish } from '../src/farm/kitchen';
import { atShed, bringLegs, cutLegs, haulLegs, towLegs, truckLegs } from '../src/farm/machines';
import { handOver } from '../src/farm/clerk';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { STAND } from '../src/farm/stand';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { ROADS } from '../src/world/plan';

const built = (bluegill = 0, pike = 0) => { const g = newGarden(); g.stand.cash = BUILDS.fishing.price; raise(g, 'fishing'); g.kitchen.fish = { bluegill, pike }; return g; };
/** Every fish there is, whole or cleaned, and the one on the table. */
const count = (g: Garden, f: (typeof FISH)[number]) => { const s = g.fishShed, t = FILLETS[f]; return g.kitchen.fish[f] + g.kitchen.out[f] + g.kitchen.sold[f] + s.ice[f] + s.out[t] + s.bag[t] + g.kitchen.out[t] + g.kitchen.sold[t] + Number(s.on === f); };
const { walls, posts, thick, yaw } = BUILDS.fishing, solid = [...walls!, ...posts.map((p) => ({ ...p, yaw, solid: { box: [-thick / 2, -thick / 2, thick / 2, thick / 2] as [number, number, number, number] } }))];
const hits = (p: { x: number; z: number }, r: number) => solid.some((w) => pushOutOf(w, p.x, p.z, r));

describe('the fishing shed', () => {
  it('cleans what you carry, the dearest first, onto the ice', () => {
    const g = built(2, 1); expect(nextFish(g)).toBe('pike');
    expect(clean(g, CLEANING.pike)).toBe(1); expect(g.fishShed.out).toEqual({ bluegillfillet: 0, pikefillet: 1 });
    expect(clean(g, CLEANING.bluegill / 2)).toBe(0); expect(g.fishShed.on).toBe('bluegill'); expect(clean(g, 99)).toBe(2);
    expect(g.fishShed).toMatchObject({ on: null, part: 0, out: { bluegillfillet: 2, pikefillet: 1 }, made: { bluegillfillet: 2, pikefillet: 1 } }); expect(nextFish(g)).toBeNull(); expect(clean(g, 5)).toBe(0);
  });
  it('takes the same time in one go as in many', () => { const a = built(5, 5), b = built(5, 5); clean(a, 11.3); for (let i = 0; i < 113; i++) clean(b, 0.1); expect(a.fishShed.out).toEqual(b.fishShed.out); expect(a.fishShed.part).toBeCloseTo(b.fishShed.part, 6); });
  it('pays more than whole fish, and less than cooking or smoking it', () => { for (const f of FISH) { const n = FOOD[FILLETS[f]].price; expect(n).toBeGreaterThan(FOOD[f].price); expect(n).toBeLessThan(FOOD[GRILLS[f]].price); expect(n).toBeLessThan(FOOD[SMOKES[f]].price); } });
  it('never loses or makes a fish, and never holds or hands you too much', () => {
    const g = built(); const had = { bluegill: 0, pike: 0 };
    for (let i = 0; i < 4000; i++) {
      const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, f = FISH[i % 2];
      if (r < 0.4) { if (carriedFish(g.kitchen) < STRINGER) { g.kitchen.fish[f]++; had[f]++; } } else if (r < 0.6) layOnIce(g); else if (r < 0.65) takeFish(g); else if (r < 0.9) clean(g, r * 4); else if (r < 0.93) takeTrays(g.fishShed); else if (r < 0.94) handOver(g); else if (r < 0.95) pass(g, 1);
      const s = g.fishShed; expect(onIce(s) + trays(s) + Number(!!s.on)).toBeLessThanOrEqual(ICE_HOLDS); expect(bagged(s)).toBeLessThanOrEqual(TRAYS); expect(carriedFish(g.kitchen)).toBeLessThanOrEqual(STRINGER);
      for (const q of FISH) expect(count(g, q)).toBe(had[q]);
    }
    expect(g.kitchen.sold.pikefillet).toBeGreaterThan(0);
  });
  it('says when it is full, and still cleans what is on ice', () => {
    const g = built(20); for (let i = 0; i < 3; i++) { g.kitchen.fish.bluegill = 20; layOnIce(g); } expect(onIce(g.fishShed)).toBe(ICE_HOLDS);
    g.kitchen.fish.pike = 1; expect(roomOnIce(g.fishShed)).toBe(0); expect(layOnIce(g)).toBe(0); expect(nextFish(g)).toBe('bluegill'); clean(g, 999); expect(trays(g.fishShed)).toBe(ICE_HOLDS); expect(nextFish(g)).toBeNull(); expect(g.kitchen.fish.pike).toBe(1);
  });
  it('does nothing until it is built', () => { const g = newGarden(); g.kitchen.fish.pike = 3; expect([clean(g, 99), layOnIce(g), g.kitchen.fish.pike]).toEqual([0, 0, 3]); });
  it('is kept in a save, and an older save has an empty one', () => {
    const g = built(8, 6); layOnIce(g); clean(g, 14); takeTrays(g.fishShed); clean(g, 4); g.kitchen.out.pikefillet = 3;
    const file = JSON.parse(JSON.stringify(pack(g, new Date('2026-12-27T12:00:00Z')))) as SaveFile, back = unpack(file); expect(back.fishShed.on).toBe(g.fishShed.on); expect(back.fishShed.part).toBeCloseTo(g.fishShed.part, 3); expect({ ...back.fishShed, part: 0 }).toEqual({ ...g.fishShed, part: 0 }); expect(back.kitchen.out.pikefillet).toBe(3);
    const { fishShed: _, ...old } = file, out = { ...file.kitchen.out } as Record<string, number>; for (const id of FILLET_IDS) delete out[id];
    const was = unpack({ ...old, version: 20, built: ['hunting'], kitchen: { ...file.kitchen, out } } as unknown as SaveFile); expect(was.fishShed).toEqual(newGarden().fishShed); expect(was.kitchen.out.pikefillet).toBe(0); expect(was.built).toEqual(['hunting']);
    const bad = unpack({ ...file, fishShed: { on: 'whale', ice: { bluegill: 900, pike: 900 }, out: { pikefillet: 50 } } } as unknown as SaveFile).fishShed; expect(bad.on).toBeNull(); expect(onIce(bad) + trays(bad)).toBe(ICE_HOLDS);
  });
  it('lets you walk in to the table and the ice', () => {
    for (let out = 7; out > CLEAN.z + CLEAN.deep / 2 + 0.4; out -= 0.1) expect(hits(atFishShed(CLEAN.x, out), 0.35)).toBe(false);
    for (let out = 7; out > ICE.z + ICE.deep / 2 + 0.4; out -= 0.1) expect(hits(atFishShed(ICE.x, out), 0.35)).toBe(false);
  });
  it('is clear of the buildings, the drive, the machines and everyone\'s way', () => {
    for (const w of [...BUILDS.fishing.corners, ...solid]) for (const b of FARMYARD) expect(pushOutOf(b, w.x, w.z, 3)).toBeNull();
    for (const id of BUILD_IDS) if (id !== 'fishing') for (const p of BUILDS[id].corners) expect(Math.hypot(p.x - FISH_SHED.x, p.z - FISH_SHED.z)).toBeGreaterThan(12);
    for (const l of [...bringLegs(), ...haulLegs(), ...truckLegs(), ...towLegs(), ...cutLegs(STRIPS)]) for (const p of l.path) expect(hits(p, 2)).toBe(false);
    for (const r of ROADS) for (const [i, b] of r.points.slice(1).entries()) { const a = r.points[i]; if (Math.max(a.x, b.x) < -260 || Math.min(a.x, b.x) > -60) continue; for (let t = 0; t <= 1; t += 0.002) expect(hits({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, r.half + 1)).toBe(false); }
    const ends = [HOME, atShed(0, 10.1), { x: STAND.x - 2.4, z: STAND.z + 1.1 }]; for (const a of ends) for (const b of ends) { const way = [a, ...walkTo(a, b)]; for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.005) expect(hits({ x: way[i - 1].x + (way[i].x - way[i - 1].x) * t, z: way[i - 1].z + (way[i].z - way[i - 1].z) * t }, 0.35)).toBe(false); }
    expect(CLEARED.some((c) => BUILDS.fishing.corners.every((p) => p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1))).toBe(true);
  });
});

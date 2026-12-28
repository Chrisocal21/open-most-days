import { describe, expect, it } from 'vitest';
import { BUILDS, BUILD_IDS, CLEARED, COOP, FEEDER, NESTS, YARD, atCoop, raise } from '../src/farm/base';
import { handOver } from '../src/farm/clerk';
import { EGG_BASKET, EVERY, FEEDER_HOLDS, GATHER, HENS, LEAVE, NESTS_HOLD, PER_CORN, SACK, STARTER, feed, feedLeft, gather, henWork, tend, trade } from '../src/farm/coop';
import { Farmhand, GATE_AT, HOME, walkTo } from '../src/farm/farmhand';
import { STRIPS } from '../src/farm/field';
import { away, live, newGarden, type Garden } from '../src/farm/garden';
import { BED, Flock, UP, inYard } from '../src/farm/hens';
import { atShed, bringLegs, cutLegs, haulLegs, towLegs, truckLegs } from '../src/farm/machines';
import { inStock, onYou, putOut } from '../src/farm/market';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { STAND } from '../src/farm/stand';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { FIELDS, LONE_TREES, ROADS } from '../src/world/plan';
import { notes } from '../src/phone/home';

const built = () => { const g = newGarden(); g.stand.cash = BUILDS.coop.price; raise(g, 'coop'); return g; };
const { walls, round } = BUILDS.coop, solid = [...walls!, ...round!.map((p) => ({ ...p, yaw: 0, solid: { round: p.r } }))], hits = (p: { x: number; z: number }, r: number) => solid.some((w) => pushOutOf(w, p.x, p.z, r));
const eggsIn = (g: Garden) => g.coop.nests + g.coop.bag + g.coop.load + g.kitchen.out.egg + g.kitchen.sold.egg, cornIn = (g: Garden) => g.basket.corn + g.stand.shelf.corn + g.silos.corn + g.coop.sack + g.coop.meals / PER_CORN;
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('the chicken coop', () => {
  it('lays nothing until it is built, then an egg every so often for as long as there is corn', () => {
    const none = newGarden(); live(none, 50); expect(none.coop).toEqual(newGarden().coop);
    const g = built(); live(g, EVERY * 0.9); expect(g.coop.nests).toBe(0); live(g, EVERY * 0.2); expect(g.coop.nests).toBe(1); let got = 0; for (let i = 0; i < 100; i++) { live(g, 1); got += gather(g); g.coop.bag = 0; } expect(got).toBe(STARTER * PER_CORN); expect(g.coop.meals).toBe(0); expect(g.coop.laid).toBe(got);
  });
  it('comes to the same thing in one long step as in many', () => { const a = built(), b = built(); live(a, 7.33); for (let i = 0; i < 733; i++) live(b, 0.01); expect([a.coop.nests, a.coop.meals]).toEqual([b.coop.nests, b.coop.meals]); expect(a.coop.part).toBeCloseTo(b.coop.part, 6); });
  it('stops at full nests or an empty feeder, and does not burst out after', () => {
    const g = built(); g.coop.meals = 160; live(g, 500); expect(g.coop.nests).toBe(NESTS_HOLD); gather(g); live(g, EVERY / 2); expect(g.coop.nests).toBe(0);
    const h = built(); h.coop.meals = 0; live(h, 500); h.basket.corn = 5; expect(feed(h)).toBe(5); live(h, EVERY / 2); expect(h.coop.nests).toBe(0); live(h, EVERY); expect(h.coop.nests).toBe(1);
  });
  it('takes only as much corn as fits, and gives only as many eggs as you can carry', () => {
    const g = built(); g.basket.corn = 50; expect(feed(g)).toBe(FEEDER_HOLDS - STARTER); expect(g.basket.corn).toBe(20); expect(feed(g)).toBe(0); expect(feedLeft(g.coop)).toBe(FEEDER_HOLDS);
    g.coop.nests = 30; g.coop.bag = EGG_BASKET - 10; expect(gather(g)).toBe(10); expect(g.coop.nests).toBe(20); expect(gather(g)).toBe(0);
    const none = newGarden(); none.basket.corn = 5; none.coop.nests = 5; expect([feed(none), gather(none)]).toEqual([0, 0]);
  });
  it('sells the eggs at the market, once each', () => { const g = built(); g.coop.bag = 7; expect(onYou(g, 'egg')).toBe(7); expect(putOut(g, 'egg', 3)).toBe(3); expect(handOver(g).goods).toBe(4); expect([g.coop.bag, inStock(g, 'egg')]).toEqual([0, 7]); g.stand.box = 0; away(g, 60); expect(inStock(g, 'egg')).toBe(0); expect(g.stand.box).toBe(14); });
  it('tells you on the phone when they need you, unless the farmhand has it', () => {
    const g = built(), says = () => notes(g).map((n) => n.title).filter((t) => /hens|nests/.test(t)); expect(says()).toEqual([]); g.coop.meals = 0; expect(says()).toEqual(['The hens are out of corn']); g.coop.nests = NESTS_HOLD; expect(says()).toHaveLength(2); g.hand.jobs.hens = true; expect(says()).toEqual([]);
  });
  it('is kept in a save, and an older save has none', () => {
    const g = built(); Object.assign(g.coop, { meals: 33, part: 0.12, nests: 9, bag: 4, load: 3, sack: 11, laid: 77 }); g.kitchen.out.egg = 6; const file = JSON.parse(JSON.stringify(pack(g, new Date('2026-12-27T12:00:00Z')))) as SaveFile, back = unpack(file); expect(back.coop).toEqual(g.coop); expect(back.kitchen.out.egg).toBe(6);
    const { coop: _, ...old } = file, was = unpack({ ...old, version: 22, built: ['hydro'] } as unknown as SaveFile); expect(was.coop).toEqual(newGarden().coop); expect(was.built).toEqual(['hydro']);
    expect(unpack({ ...file, coop: { meals: 1e9, part: -3, nests: 'x', bag: 1e9 } } as unknown as SaveFile).coop).toEqual({ meals: FEEDER_HOLDS * PER_CORN, part: 0, nests: 0, bag: EGG_BASKET, load: 0, sack: 0, laid: 0 });
  });
});
describe('the farmhand and the hens', () => {
  it('knows when they need him, and moves corn and eggs without losing any', () => {
    const g = built(); expect(henWork(newGarden())).toBeNull(); expect(henWork(g)).toBeNull(); g.coop.nests = GATHER; expect(henWork(g)).toBe('coop'); g.coop.meals = 0; g.stand.shelf.corn = LEAVE + 12; g.silos.corn = 100;
    const corn = cornIn(g), eggs = eggsIn(g); tend(g); expect([g.coop.load, g.coop.nests]).toEqual([GATHER, 0]); expect(henWork(g)).toBe('market'); trade(g); expect(g.stand.shelf.corn).toBe(LEAVE); expect(g.coop.sack).toBe(SACK); expect(inStock(g, 'egg')).toBe(GATHER); expect(henWork(g)).toBe('coop'); tend(g); expect(feedLeft(g.coop)).toBe(SACK); expect(henWork(g)).toBeNull(); expect(cornIn(g)).toBe(corn); expect(eggsIn(g)).toBe(eggs);
  });
  it('never keeps him running when there is no corn to bring', () => { const g = built(); g.coop.meals = 0; g.stand.shelf.corn = LEAVE; expect(henWork(g)).toBeNull(); });
  it('keeps them fed and sells the eggs by himself, through the gate and round the fence', () => {
    const g = built(), hand = new Farmhand(g, () => {}); g.hand.jobs.hens = true; g.silos.corn = 200; g.coop.meals = 0;
    let bad = 0; for (let i = 0; i < 12000; i++) { live(g, 0.1 / 60); hand.update(0.1); if (hits(hand, 0.2) || pushOutOf(COOP, hand.x, hand.z, 0.2)) bad++; }
    expect(bad).toBe(0); expect(g.coop.laid).toBeGreaterThan(20); expect(inStock(g, 'egg') + g.kitchen.sold.egg).toBeGreaterThan(10); expect(eggsIn(g)).toBe(g.coop.laid); expect(g.silos.corn).toBeLessThan(200);
  });
});
describe('the hens', () => {
  it('stay in their yard, off everything in it, whatever you do', () => {
    const f = new Flock(dice(7)); f.settle(12); let moved = 0; const wrong: object[] = [], you = { x: 0, z: 5 };
    for (let i = 0; i < 12000; i++) { you.x = Math.sin(i / 90) * 3; you.z = 5 + Math.cos(i / 140) * 3; f.update(0.05, 12, true, i % 4000 < 2000 ? you : null); for (const h of f.hens) { moved += h.speed * 0.05; if (h.inside || !(Math.abs(h.x) < YARD.half - 0.2 && h.z > YARD.back + 0.2 && h.z < YARD.front - 0.2 && Math.hypot(h.x - FEEDER.x, h.z - FEEDER.z) > FEEDER.r && Number.isFinite(h.yaw)) || (Math.abs(h.x - NESTS.x) < NESTS.wide / 2 && h.z < NESTS.out + NESTS.deep / 2)) wrong.push({ ...h }); } }
    expect(wrong).toEqual([]);
    expect(moved).toBeGreaterThan(60); expect(f.hens).toHaveLength(HENS.length);
  });
  it('all go to bed when it gets dark and come out in the morning', () => {
    for (const seed of [3, 11, 42]) { const f = new Flock(dice(seed)); f.settle(12); for (let i = 0; i < 6000; i++) f.update(0.05, BED + 0.1, true, null); expect(f.hens.every((h) => h.inside)).toBe(true); for (let i = 0; i < 4000; i++) f.update(0.05, UP + 0.1, true, null); expect(f.hens.some((h) => h.inside)).toBe(false); }
    const g = new Flock(dice(5)); g.settle(23); expect(g.hens.every((h) => h.inside)).toBe(true); expect(inYard({ x: 99, z: -99 }).x).toBeLessThan(YARD.half);
  });
});
describe('the coop yard', () => {
  it('lets you in at the gate and up to the feeder, the nests and the water', () => { for (let o = 10.5; o > 5; o -= 0.05) expect(hits(atCoop(0, o), 0.35), `${o}`).toBe(false); expect(hits(atCoop(-1.3, 5), 0.35)).toBe(false); for (let o = 5; o > 3; o -= 0.05) expect(hits(atCoop(1, o), 0.35)).toBe(false); expect(hits(atCoop(YARD.half, 5), 0.3)).toBe(true); });
  it('stands on clear ground, away from everything', () => {
    for (const w of [...BUILDS.coop.corners, GATE_AT]) { for (const b of FARMYARD) if (b !== COOP) expect(pushOutOf(b, w.x, w.z, 4)).toBeNull(); for (const id of BUILD_IDS) if (id !== 'coop') for (const p of BUILDS[id].corners) expect(Math.hypot(p.x - w.x, p.z - w.z)).toBeGreaterThan(8); const f = FIELDS[0]; expect(w.x).toBeGreaterThan(f.x1 + 2); }
    for (const t of LONE_TREES) expect(Math.hypot(t.x - COOP.x, t.z - COOP.z)).toBeGreaterThan(12);
    for (const l of [...bringLegs(), ...haulLegs(), ...truckLegs(), ...towLegs(), ...cutLegs(STRIPS)]) for (const q of l.path) expect(hits(q, 2)).toBe(false);
    for (const z of STRIPS) for (const way of [[z], STRIPS.filter((s) => s <= z)]) for (const l of cutLegs(way)) for (const q of l.path) expect(hits(q, 2)).toBe(false);
    for (const r of ROADS) for (const [i, b] of r.points.slice(1).entries()) { const a = r.points[i]; if (Math.max(a.x, b.x) < -300 || Math.min(a.x, b.x) > -60) continue; for (let t = 0; t <= 1; t += 0.002) expect(hits({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, r.half + 1)).toBe(false); }
    const ends = [HOME, atShed(0, 10.1), { x: STAND.x - 2.4, z: STAND.z + 1.1 }, atCoop(NESTS.x, NESTS.out + 0.8), { x: -223, z: -109 }, { x: -217, z: -98 }];
    for (const a of ends) for (const b of ends) { const way = [a, ...walkTo(a, b)]; for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.005) { const p = { x: way[i - 1].x + (way[i].x - way[i - 1].x) * t, z: way[i - 1].z + (way[i].z - way[i - 1].z) * t }; expect(hits(p, 0.25), JSON.stringify([a, b, p])).toBe(false); expect(pushOutOf(COOP, p.x, p.z, 0.25)).toBeNull(); } }
    expect(CLEARED.some((c) => { const p = atCoop(0, 5), q = atCoop(0, 9); return c.inside?.(p.x, p.z) && !c.inside(q.x, q.z); })).toBe(true);
  });
});

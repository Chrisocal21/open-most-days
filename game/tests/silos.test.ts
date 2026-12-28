import { describe, expect, it } from 'vitest';
import { BUILDS, COVER, raise } from '../src/farm/base';
import { Farmhand } from '../src/farm/farmhand';
import { STRIPS, stripBeds } from '../src/farm/field';
import { BASKET, bedKey, dig, newGarden, pass, plant, type Garden } from '../src/farm/garden';
import { CLIMB, PITS, TRAILER, TRUCK, cutLegs, drainLegs, drivePath, inYard, storeLegs, towLegs, truckLegs } from '../src/farm/machines';
import { needs } from '../src/farm/needs';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { PRICE_LASTS, SILO_HOLDS, centsOn, hatch, keeping, market, offer, sellCorn, store } from '../src/farm/silos';
import { sales } from '../src/phone/home';

const farm = (silos = true) => { const g = newGarden(); g.stand.cash = BUILDS.silos.price; if (silos) raise(g, 'silos'); return g; };
const run = (g: Garden, h: Farmhand, seconds: number, until?: () => boolean) => { for (let t = 0; t < seconds && !until?.(); t += 0.05) { pass(g, 1 / 1200); h.update(0.05); } };
/** Every ear there is, wherever it is. */
const ears = (g: Garden) => { const { tank, truck, trailer } = g.hand.grain; return tank.corn + truck.corn + trailer.corn + g.silos.corn + g.silos.sold + g.stand.shelf.corn + g.stand.sold.corn + g.hand.load.corn + g.basket.corn; };

describe('the grain silos', () => {
  it('hold so much and no more, and nothing at all until they are built', () => {
    const g = farm(false); expect(store(g, 50)).toBe(0); expect(keeping(g)).toBe(false);
    raise(g, 'silos'); expect(store(g, 50)).toBe(50); expect(store(g, 1e6)).toBe(SILO_HOLDS - 50); expect(store(g, 1)).toBe(0); expect(g.silos.corn).toBe(SILO_HOLDS); expect(keeping(g)).toBe(false);
  });
  it('sell to the grain buyer at a price that moves, and is never foolish', () => {
    const cents = Array.from({ length: 400 }, (_, d) => centsOn(d)); expect(Math.min(...cents)).toBeGreaterThanOrEqual(60); expect(Math.max(...cents)).toBeLessThanOrEqual(140); expect(Math.max(...cents) - Math.min(...cents)).toBeGreaterThan(60);
    const g = farm(); store(g, 2500); const { now, next, left } = market(g); expect(left).toBe(PRICE_LASTS);
    expect(sellCorn(g, 1000)).toBe(now * 10); expect(g.silos).toMatchObject({ corn: 1500, sold: 1000, earned: now * 10 }); expect(g.stand.cash).toBe(now * 10);
    pass(g, PRICE_LASTS); expect(market(g).now).toBe(next); const last = offer(g, 9999); expect(sellCorn(g, 9999)).toBe(last); expect(last).toBe(next * 15); expect(sellCorn(g, 5)).toBe(0);
    expect(sales(g)).toMatchObject({ earned: g.stand.cash, sold: 2500 });
  });
  it('take corn from your basket at the hatch, and give it back', () => {
    const g = farm(); g.basket.corn = 12; g.basket.tomato = 3; expect(hatch(g)).toBe(12); expect(g.basket).toMatchObject({ corn: 0, tomato: 3 });
    store(g, 100); expect(hatch(g)).toBe(-(BASKET - 3)); expect(g.basket.corn).toBe(BASKET - 3); expect(g.silos.corn).toBe(112 - BASKET + 3);
  });
  it('fill from the field by themselves, and what is not corn still goes to the market', () => {
    const g = farm(), h = new Farmhand(g, () => {});
    for (const s of stripBeds(STRIPS[2])) { dig(g, s.x, s.z); plant(g, s.x, s.z, 'corn'); g.beds.get(bedKey(s.x, s.z))!.plant!.grown = 40; }
    g.hand.grain.trailer.corn = 70; g.hand.grain.trailer.potato = 30; g.hand.jobs.harvest = true;
    const all = needs(g).count.corn + 70, how = new Set<string>(); g.stand.shelf.corn = 2000; // the market has plenty already, so it gets none of this first
    run(g, h, 1500, () => { if (h.flow?.on) how.add(h.flow.how); return g.silos.corn === all && !h.job; });
    expect(g.silos.corn).toBe(all); expect(ears(g)).toBe(all + 2000); expect(g.stand.shelf.potato + g.stand.sold.potato).toBe(30); expect([...how].sort()).toEqual(['chute', 'pipe', 'tip']);
    expect(h.truck).toMatchObject(TRUCK); expect(h.trailer).toMatchObject(TRAILER);
  }, 30_000);
  it('leave the corn to the market when switched off or full, and lose none on the way', () => {
    for (const full of [false, true]) {
      const g = farm(), h = new Farmhand(g, () => {}); g.hand.jobs.harvest = true; g.hand.grain.truck.corn = 300; g.stand.shelf.corn = 2000; // the market has plenty already, so it gets none of this first
      if (full) g.silos.corn = SILO_HOLDS - 120; else g.silos.keep = false;
      const was = ears(g), kept = g.silos.corn;
      run(g, h, 400, () => { expect(ears(g)).toBe(was); return !g.hand.grain.truck.corn && !h.job; });
      expect(g.silos.corn).toBe(full ? SILO_HOLDS : kept); expect(g.stand.shelf.corn + g.stand.sold.corn - 2000).toBe(full ? 180 : 300);
    }
  }, 30_000);
  it('are still there when you come back, and older farms start without them', () => {
    const g = farm(); store(g, 700); sellCorn(g, 200); g.silos.keep = false;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile; expect(unpack(file).silos).toEqual(g.silos);
    const { silos: _, ...old } = file; expect(unpack({ ...old, version: 16, built: ['cover'] } as unknown as SaveFile)).toMatchObject({ built: ['cover'], silos: { corn: 0, keep: true, sold: 0, earned: 0 } });
    expect(unpack({ ...file, silos: { corn: 1e9, keep: 'x', sold: -3 } } as unknown as SaveFile).silos).toEqual({ corn: SILO_HOLDS, keep: true, sold: 0, earned: 0 });
  });
  it('stand clear of the machines and the cover, with the pits under what pours', () => {
    const { posts, corners, sign, round } = BUILDS.silos, walls = [...posts.map((p) => ({ ...p, r: 0.8 })), ...round!, ...corners.map((p) => ({ ...p, r: 0 })), { x: sign.x, z: sign.z, r: 0.9 }];
    const clear = (path: { x: number; z: number }[], half: number) => { for (const w of walls) expect(Math.min(...path.map((p) => Math.hypot(p.x - w.x, p.z - w.z)))).toBeGreaterThan(half + 0.4 + w.r); };
    for (const way of [STRIPS, ...STRIPS.map((z) => [z])]) { clear(cutLegs(way).flatMap((l) => l.path), 2.4); clear(drivePath(way), 1.8); }
    for (const legs of [truckLegs(), towLegs(), storeLegs()]) clear(legs.flatMap((l) => l.path), 1.5);
    for (const r of round!) { const { west, south } = inYard(r); expect(south - r.r > COVER.south1 + 0.7 || west + r.r < COVER.west0 - 0.7).toBe(true); }
    const tail = inYard(storeLegs()[0].path.at(-1)!), pit = inYard(PITS[0]); expect(tail.west - 4 - pit.west).toBeLessThan(1); expect(Math.abs(tail.south - pit.south)).toBeLessThan(0.1);
    expect(drainLegs()[0].path[0]).toEqual(CLIMB.trailer);
  });
});

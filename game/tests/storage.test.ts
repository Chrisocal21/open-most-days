import { describe, expect, it } from 'vitest';
import { AWNING, BUILDS, raise } from '../src/farm/base';
import { Farmhand, HOME, WAY, walkTo } from '../src/farm/farmhand';
import { STRIPS, stripBeds } from '../src/farm/field';
import { BASKET, CROP_IDS, away, bedKey, dig, newGarden, pass, plant, total, type CropId, type Garden } from '../src/farm/garden';
import { HOPPER, SHED, TRAILER, TRUCK, bringLegs, deliverLegs, haulLegs } from '../src/farm/machines';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { CRATEFUL, KEPT, LOW, STOCKED, STORAGE_HOLDS, VISITS, bin, crateMoney, crateWorth, held, nextCrate, packCrate, putAway, runningOut, saving, waiting, wantsTruck } from '../src/farm/storage';
import { sales } from '../src/phone/home';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';

const farm = (built = true) => { const g = newGarden(); g.stand.cash = BUILDS.storage.price; if (built) raise(g, 'storage'); return g; };
const run = (g: Garden, h: Farmhand, seconds: number, until?: () => boolean) => { for (let t = 0; t < seconds && !until?.(); t += 0.05) { pass(g, 1 / 1200); h.update(0.05); } };
/** Every one of a crop there is, wherever it is. */
const all = (g: Garden, c: CropId) => { const { tank, truck, trailer } = g.hand.grain; return tank[c] + truck[c] + trailer[c] + g.storage.loose[c] + g.storage.crates[c] * CRATEFUL + g.stand.shelf[c] + g.stand.sold[c] + g.hand.load[c] + g.basket[c]; };

describe('the farm storage', () => {
  it('holds so much and no more, and nothing until it is built. Corn stays out', () => {
    expect([...KEPT, 'corn'].sort()).toEqual([...CROP_IDS].sort());
    const g = farm(false), load = { ...g.basket, potato: 30, corn: 9 }; expect(putAway(g, load)).toBe(0); expect(saving(g)).toBe(false); expect(nextCrate(g)).toBeNull();
    raise(g, 'storage'); expect(putAway(g, load)).toBe(30); expect(load).toMatchObject({ potato: 0, corn: 9 }); load.carrot = 1e6; expect(putAway(g, load)).toBe(STORAGE_HOLDS - 30); expect(held(g)).toBe(STORAGE_HOLDS); expect(saving(g)).toBe(false);
  });
  it('takes what you carry at the bin and gives it back', () => {
    const g = farm(); Object.assign(g.basket, { onion: 12, corn: 5 }); expect(bin(g)).toBe(12); expect(g.basket).toMatchObject({ onion: 0, corn: 5 });
    g.storage.loose.potato = 90; expect(bin(g)).toBe(-(BASKET - 5)); expect(g.basket.potato).toBe(BASKET - 5); expect(g.storage.loose.potato).toBe(90 - BASKET + 5);
  });
  it('packs a crate of whatever there is the most of, worth more than the same sold loose', () => {
    const g = farm(); Object.assign(g.storage.loose, { potato: 45, lettuce: 25, carrot: 19 });
    expect([packCrate(g), packCrate(g), packCrate(g)]).toEqual(['potato', 'potato', 'lettuce']);
    expect(packCrate(g)).toBeNull(); expect(g.storage.loose).toMatchObject({ potato: 5, lettuce: 5, carrot: 19 }); expect(crateWorth('potato')).toBe(25); expect(crateWorth('lettuce')).toBe(50); expect(crateMoney(g)).toBe(100);
  });
  it('is paid when the store comes round, also while you are away, and in one long step or many short ones', () => {
    for (const go of [(g: Garden) => pass(g, VISITS + 1), (g: Garden) => { for (let i = 0; i < 700; i++) pass(g, 0.01); }, (g: Garden) => away(g, VISITS + 1)]) {
      const g = farm(); g.storage.crates.potato = 3; pass(g, VISITS - 1); expect(waiting(g)).toBe(3); g.storage.next = VISITS; go(g);
      expect(g.storage).toMatchObject({ sold: 3, earned: 75 }); expect(waiting(g)).toBe(0); expect(g.stand.cash).toBe(75); expect(g.storage.next).toBeCloseTo(VISITS - 1, 5); expect(sales(g).earned).toBe(75);
      pass(g, VISITS * 3); expect(g.stand.cash).toBe(75);
    }
  });
  it('fills from the field by itself, by truck and by trailer, and he packs it', () => {
    const g = farm(), h = new Farmhand(g, () => {});
    for (const s of stripBeds(STRIPS[2])) { dig(g, s.x, s.z); plant(g, s.x, s.z, 'potato'); g.beds.get(bedKey(s.x, s.z))!.plant!.grown = 40; }
    g.hand.grain.trailer.onion = 70; g.hand.grain.trailer.corn = 30; g.hand.jobs.harvest = true; g.stand.shelf.potato = 2000; // the market has plenty already, so it gets none of this first
    const ripe = stripBeds(STRIPS[2]).length * 10, did = new Set<string>();
    run(g, h, 1500, () => { did.add(h.doing); return held(g) === ripe + 70 && !h.job; });
    expect(g.storage.loose).toMatchObject({ potato: ripe, onion: 70 }); expect(all(g, 'corn')).toBe(30); expect(g.stand.shelf.corn + g.stand.sold.corn).toBe(30);
    expect([...did]).toEqual(expect.arrayContaining(['Driving the harvest to the storage', 'Hauling the trailer to the storage'])); expect(h.truck).toMatchObject(TRUCK); expect(h.trailer).toMatchObject(TRAILER);
    g.hand.jobs.harvest = false; g.hand.jobs.pack = true; run(g, h, 120, () => g.storage.sold + waiting(g) >= 5); expect(g.storage.sold + waiting(g)).toBeGreaterThanOrEqual(5);
  }, 30_000);
  it('leaves it to the market when switched off or full, and loses none on the way', () => {
    for (const full of [false, true]) {
      const g = farm(), h = new Farmhand(g, () => {}); g.hand.jobs.harvest = true; g.hand.grain.truck.carrot = 300; g.stand.shelf.carrot = 2000; // the market has plenty already, so it gets none of this first
      if (full) g.storage.loose.potato = STORAGE_HOLDS - 120; else g.storage.keep = false;
      run(g, h, 500, () => { expect(all(g, 'carrot')).toBe(2300); return !g.hand.grain.truck.carrot && !h.job; });
      expect(g.storage.loose.carrot).toBe(full ? 120 : 0); expect(g.stand.shelf.carrot + g.stand.sold.carrot - 2000).toBe(full ? 180 : 300);
    }
  }, 30_000);
  it('keeps the market from running out, and does not carry the same thing back and forth', () => {
    const g = farm(), h = new Farmhand(g, () => {}); g.hand.jobs.stand = true; g.storage.loose.potato = 100; expect(runningOut(g)).toEqual(['potato']);
    g.storage.loose.potato = 50; run(g, h, 300, () => g.stand.shelf.potato >= 10); expect(g.stand.shelf.potato + g.stand.sold.potato).toBe(CRATEFUL); expect(g.storage.loose.potato).toBe(30); expect(runningOut(g)).toEqual([]);
    // the market has plenty, so what he has in hand is put away
    g.stand.shelf.onion = 400; g.hand.load.onion = 30; g.stand.shelf.potato = 400; run(g, h, 200, () => !g.hand.load.onion); expect(g.storage.loose.onion).toBe(30); expect(all(g, 'potato')).toBeGreaterThan(400);
  });
  it('fills the market up by the truckload before it runs out, loses nothing, and does not go for a handful', () => {
    const g = farm(), h = new Farmhand(g, () => {}), had = { potato: 2000, carrot: 900, tomato: 30 }, crops = Object.keys(had) as (keyof typeof had)[], did = new Set<string>(); g.hand.jobs.stand = true; Object.assign(g.storage.loose, had); g.stand.shelf.onion = 500;
    expect(wantsTruck(g)).toBe(true);
    run(g, h, 400, () => { did.add(h.doing); for (const c of crops) if (all(g, c) !== had[c]) throw new Error(`${c} went missing`); return g.stand.shelf.potato > LOW && !h.job; });
    expect([...did]).toContain('Taking a truckload to the market'); expect(h.truck).toMatchObject(TRUCK); expect(g.hand.grain.truck.potato).toBe(0);
    for (const c of ['potato', 'carrot'] as const) { expect(g.stand.shelf[c]).toBeGreaterThan(LOW); expect(g.stand.shelf[c]).toBeLessThanOrEqual(STOCKED); }
    expect(wantsTruck(g)).toBe(false);
    // it stays stocked while both keep selling, for two hours of play
    let bare = 0; run(g, h, 1800, () => { if (!g.stand.shelf.potato || !g.stand.shelf.carrot) bare++; return false; }); expect(bare).toBe(0);
    const f = farm(); f.storage.loose.potato = 40; expect(wantsTruck(f)).toBe(false); f.storage.loose.potato = 900; f.stand.held.push('potato'); expect(wantsTruck(f)).toBe(false);
  }, 30_000);
  it('loses nothing when the game is closed with a truckload on the way, whoever is left to bring it', () => {
    let g = farm(), h = new Farmhand(g, () => {}); g.hand.jobs.stand = true; g.storage.loose.potato = 1500; run(g, h, 400, () => total(g.hand.grain.truck) > 0); expect(g.hand.grain.truck.potato).toBeGreaterThan(0);
    g = unpack(JSON.parse(JSON.stringify(pack(g, new Date())))); h = new Farmhand(g, () => {}); expect(all(g, 'potato')).toBe(1500);
    run(g, h, 400, () => g.stand.shelf.potato > LOW && !h.job); expect(g.hand.grain.truck.potato).toBe(0); expect(g.stand.shelf.potato).toBeGreaterThan(LOW); expect(all(g, 'potato')).toBe(1500);
  }, 30_000);
  it('the harvest stops at a market that is short on its way to the storage and the silos', () => {
    const g = farm(), h = new Farmhand(g, () => {}); g.stand.cash = BUILDS.silos.price; raise(g, 'silos'); g.hand.jobs.harvest = true; Object.assign(g.hand.grain.truck, { corn: 3000, potato: 2000 });
    run(g, h, 900, () => !total(g.hand.grain.truck) && !h.job); expect(g.stand.shelf.corn + g.stand.sold.corn).toBeGreaterThan(300); expect(g.storage.loose.potato).toBeGreaterThan(1500); expect(g.silos.corn).toBeGreaterThan(2500);
    expect(g.silos.corn + g.stand.shelf.corn + g.stand.sold.corn).toBe(3000); expect(all(g, 'potato')).toBe(2000);
  }, 30_000);
  it('is still there when you come back, and older farms start without it', () => {
    const g = farm(); Object.assign(g.storage, { keep: false, next: 2.5, sold: 4, earned: 100 }); g.storage.loose.potato = 700; g.storage.crates.onion = 6;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile; expect(unpack(file).storage).toEqual(g.storage);
    const { storage: _, ...old } = file; const back = unpack({ ...old, version: 17, built: ['cover'] } as unknown as SaveFile); expect(back.built).toEqual(['cover']); expect(back.storage).toMatchObject({ keep: true, next: VISITS, sold: 0 }); expect(held(back)).toBe(0);
    const bad = unpack({ ...file, storage: { loose: { potato: 1e9, onion: 50 }, next: -4, crates: 'x' } } as unknown as SaveFile); expect(held(bad)).toBe(STORAGE_HOLDS); expect(bad.storage.next).toBe(0); expect(waiting(bad)).toBe(0);
  });
  it('stands clear of the machines, the buildings and the ways on foot', () => {
    const { walls, posts, thick } = BUILDS.storage, solid = [...FARMYARD, ...walls!, ...posts.map((p) => ({ ...p, yaw: SHED.yaw, solid: { box: [-thick / 2, -thick / 2, thick / 2, thick / 2] as [number, number, number, number] } }))];
    const clear = (path: { x: number; z: number }[], r: number) => { for (const p of path) for (const w of solid) expect(pushOutOf(w, p.x, p.z, r)).toBeNull(); };
    clear(bringLegs().flatMap((l) => l.path), 1.75); clear(deliverLegs().flatMap((l) => l.path), 1.75); clear(haulLegs().flatMap((l) => l.path), 1.75);
    const walk = (at: { x: number; z: number }[]) => at.slice(1).flatMap((b, i) => Array.from({ length: 40 }, (_, k) => ({ x: at[i].x + ((b.x - at[i].x) * k) / 40, z: at[i].z + ((b.z - at[i].z) * k) / 40 })));
    for (const from of [HOME, WAY[4], { x: -225, z: -150 }, { x: -216, z: -96 }, { x: -243, z: -87 }, TRUCK]) for (const to of [{ x: HOPPER.x + 2.2, z: -128.6 }, { x: HOPPER.x + 2.85, z: -123 }]) { clear(walk([from, ...walkTo(from, to)]), 0.3); clear(walk([to, ...walkTo(to, from)]), 0.3); }
    expect(AWNING.out).toBeLessThan(11.4); // the trailer goes by in front of it
    // the truck's tail is at the grate, and the trailer is over it
    const [, back] = bringLegs(), tail = back.path.at(-1)!; expect(Math.abs(tail.x + 4 - HOPPER.x)).toBeLessThan(1); expect(Math.abs(tail.z - HOPPER.z)).toBeLessThan(0.1);
  });
});

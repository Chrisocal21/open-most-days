import { describe, expect, it } from 'vitest';
import { FULL_LOAD, crops } from '../src/farm/cargo';
import { PICKUP } from '../src/farm/trucks';
import { Farmhand, HOME, walkTo } from '../src/farm/farmhand';
import { PARK, drivePath, onTrack } from '../src/farm/machines';
import { BASKET, BY_HAND, CROP_IDS, MOST_BEDS, dig, newGarden, none, pass, plant, total, type CropId, type Garden } from '../src/farm/garden';
import { FIELD_BEDS, HEADS, OLD_CORNER, STRIPS, WEST, movedOver, stripBeds, stripOf } from '../src/farm/field';
import { JOBS, PATCH, needs, report } from '../src/farm/needs';
import { hookups, placeBarrel, placeBox } from '../src/farm/planters';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { BETWEEN, OUT, PRICE, STORE, collect, newStand, onCounter, sell, sellWhileAway, stock, stored } from '../src/farm/stand';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { FIELDS } from '../src/world/plan';

describe('the stand', () => {
  const SHELF = 60, full = () => { const s = newStand(); stock(s, 'tomato', SHELF); return s; };
  it('fills the counter first, keeps the rest in storage, and stops at a million', () => {
    const s = newStand();
    expect(stock(s, 'tomato', 25)).toBe(25); expect([onCounter(s, 'tomato'), stored(s, 'tomato')]).toEqual([25, 0]);
    stock(s, 'tomato', 100); expect([onCounter(s, 'tomato'), stored(s, 'tomato')]).toEqual([OUT, 125 - OUT]);
    sell(s, BETWEEN * 5); expect([onCounter(s, 'tomato'), stored(s, 'tomato')]).toEqual([OUT, 120 - OUT]);
    expect(stock(s, 'corn', 2 * STORE)).toBe(STORE); expect(stock(s, 'corn', 1)).toBe(0);
    expect(stock(s, 'tomato', 3)).toBe(3);
  });
  it('sells one at a time', () => {
    const s = full();
    expect(sell(s, BETWEEN * 0.9)).toBe(0);
    expect(sell(s, BETWEEN * 0.2)).toBe(1);
    expect(s).toMatchObject({ shelf: { tomato: SHELF - 1 }, box: PRICE.tomato });
    expect(collect(s)).toBe(PRICE.tomato);
    expect(s).toMatchObject({ box: 0, cash: PRICE.tomato });
  });
  it('sells corn beside the tomatoes, at its own price', () => {
    const s = newStand();
    expect(stock(s, 'corn', 10)).toBe(10); stock(s, 'tomato', 3);
    expect(sell(s, BETWEEN * 5.5)).toBe(8);
    expect(s).toMatchObject({ shelf: { ...none(), tomato: 0, corn: 5 }, box: 5 * PRICE.corn + 3 * PRICE.tomato });
  });
  it('comes to the same in one long step or many short ones', () => {
    const a = full(), b = full();
    sell(a, 3.05);
    for (let i = 0; i < 305; i++) sell(b, 0.01);
    expect(b.shelf).toEqual(a.shelf);
    expect(b.box).toBe(a.box);
  });
  it('sells while you are gone: an hour, a week, an empty shelf, a clock that went backwards', () => {
    const minute = 60_000, s = full();
    sellWhileAway(s, 2 * minute);
    expect(s.box).toBe(Math.floor(2 / BETWEEN) * PRICE.tomato);
    for (const ms of [60 * minute, 7 * 24 * 60 * minute]) { const t = full(); sellWhileAway(t, ms); expect(t).toMatchObject({ shelf: { ...none(), tomato: 0, corn: 0 }, box: SHELF * PRICE.tomato }); }
    for (const ms of [-1, -1e12, NaN]) { const t = full(); expect(sellWhileAway(t, ms)).toBe(0); expect(t.shelf.tomato).toBe(SHELF); }
    const bare = newStand(); sellWhileAway(bare, 1e12); expect(bare).toEqual(newStand());
  });
});

/** Play for this many game hours (a real minute each), 20 frames a second. */
const play = (g: Garden, h: Farmhand, hours: number, each?: () => void) => { for (let i = 0; i < hours * 1200; i++) { pass(g, 1 / 1200); h.update(0.05); each?.(); } };
const all = (g: Garden, ...jobs: (typeof JOBS)[number][]) => { for (const j of jobs) g.hand.jobs[j] = true; };

describe('the farmhand', () => {
  it('takes only full loads to the market, and the last of it once nothing is left growing', () => {
    const g = newGarden(), loads: number[] = []; let was = '', most = 0; const h = new Farmhand(g, () => {});
    for (const b of PATCH.slice(0, 52)) { dig(g, b.x, b.z); plant(g, b.x, b.z, 'potato'); g.beds.get(`${b.x},${b.z}`)!.plant!.grown = 20; }
    const due = needs(g).count.potato; expect(due).toBeGreaterThan(FULL_LOAD); all(g, 'pick', 'stand');
    play(g, h, 24, () => { if (h.doing !== was) { was = h.doing; if (was.startsWith('Driving')) loads.push(crops(g.cargo.pickup)); } most = Math.max(most, g.cargo.pickup.length); expect(g.stand.shelf.potato + g.stand.sold.potato + g.hand.load.potato + crops(g.cargo.pickup) + [...g.beds.values()].reduce((n, b) => n + (b.plant ? b.plant.set.filter((s) => s < 1e8).length : 0), 0)).toBe(due); });
    expect(most).toBe(6); expect(loads.length).toBeGreaterThan(1); for (const n of loads.slice(0, -1)) expect(n).toBe(FULL_LOAD);
    expect(g.stand.shelf.potato + g.stand.sold.potato).toBe(due); expect(h.yard.road.pickup).toMatchObject({ ...PICKUP, open: false });
  });
  it('does nothing until he is told to', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    play(g, h, 1);
    expect(g.beds.size).toBe(0);
    expect(h.doing).toBe('Waiting for a job');
  });
  it('runs the whole farm by himself, from bare soil to cash, and every tomato is accounted for', () => {
    const g = newGarden(); let picked = 0, stocked = 0, got = 0;
    const h = new Farmhand(g, (d) => { if (d.what === 'picked') picked += d.n!; if (d.what === 'stocked') stocked += d.n!; if (d.what === 'collected') got += d.n!; });
    all(g, 'dig', 'plant', 'water', 'pick', 'stand');
    play(g, h, 60, () => { expect(total(g.hand.load)).toBeLessThanOrEqual(BASKET); });
    expect(g.beds.size).toBeGreaterThan(PATCH.length * 0.8); // alone, he digs the last of the corner between picking and selling
    expect(g.beds.size - needs(g).planted).toBeLessThanOrEqual(2);
    expect(picked).toBeGreaterThan(60);
    expect(picked).toBe(stocked + g.hand.load.tomato + crops(g.cargo.pickup));
    expect(stocked * PRICE.tomato).toBe((g.stand.shelf.tomato * PRICE.tomato) + g.stand.box + g.stand.cash);
    expect(got).toBe(g.stand.cash);
    expect(g.stand.cash).toBeGreaterThan(20);
    expect(g.basket.tomato).toBe(0); // yours is never touched
  }, 30_000);
  it('only does the jobs that are on', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    all(g, 'dig');
    play(g, h, 8);
    expect(g.beds.size).toBe(PATCH.length);
    expect(needs(g).planted).toBe(0);
    g.hand.jobs.dig = false; all(g, 'plant');
    play(g, h, 8);
    expect(needs(g)).toMatchObject({ planted: PATCH.length });
    expect(needs(g).dry.length).toBe(PATCH.length);
    expect(report(g).water).toEqual({ text: `${PATCH.length} plants dry`, wants: true });
  });
  it('plows the whole field, parks, seeds it with the seeder, and the sprinklers grow it to the last bed', () => {
    const g = newGarden(), h = new Farmhand(g, () => {}); let seeded = 0;
    for (const z of [-120, -118, -113, -111, -106, -104]) for (let x = -270; x <= -261; x++) dig(g, x, z); // the beds an older farm already has
    all(g, 'plow');
    play(g, h, 6);
    for (const z of STRIPS) for (const s of stripBeds(z)) expect(g.beds.has(`${s.x},${s.z}`)).toBe(true);
    expect(h.tractor).toMatchObject({ ...PARK, driving: false });
    expect(needs(g)).toMatchObject({ strips: [], drill: [], blocked: 0 });
    all(g, 'corn', 'potato');
    play(g, h, 6, () => { if (h.tractor.seeding) seeded++; });
    expect(seeded).toBeGreaterThan(200);
    const field = [...g.beds.values()].filter((b) => stripOf(b) >= 0);
    expect(field.length).toBe(FIELD_BEDS);
    expect(field.every((b) => b.plant?.crop === (stripOf(b) % 2 ? 'potato' : 'corn'))).toBe(true);
    play(g, h, 3); // nobody carries a can: the water job is off
    expect(field.every((b) => b.wet > 0.5)).toBe(true); expect(needs(g).dry.filter((b) => stripOf(b) >= 0)).toEqual([]);
    const was = field.map((b) => b.plant!.grown); pass(g, 0.5);
    for (let i = 0; i < 30; i++) pass(g, 0.5);
    field.forEach((b, i) => expect(b.plant!.grown - was[i]).toBeCloseTo(15.5)); // not an hour lost to dry soil
    expect(needs(g).ripe.length).toBeGreaterThan(FIELD_BEDS * 0.9);
    all(g, 'plant', 'dig', 'pick');
    h.update(0.05); expect(h.tractor.driving).toBe(false); // nothing left for the tractor
  }, 60_000);
  it('leaves a strip alone while a planter stands in it, and says so', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    expect(placeBox(g, -250, STRIPS[2])).toBe(true);
    all(g, 'plow', 'corn');
    expect(needs(g).strips).toEqual(STRIPS.filter((_, i) => i !== 2)); expect(report(g).plow.text).toContain('A planter is in the way of 1');
    play(g, h, 13);
    expect([...g.beds.values()].filter((b) => stripOf(b) === 2).length).toBe(1);
    expect(needs(g)).toMatchObject({ strips: [], drill: [] });
  }, 60_000);
  it('goes on working a field from before the strips grew, and plows, seeds and waters the rest', () => {
    const g = newGarden(), h = new Farmhand(g, () => {}), old = STRIPS.flatMap((z) => [z - 2, z, z + 2].filter((r) => r <= -97).flatMap((r) => Array.from({ length: (z > -120 ? -239 : -225) + 276 }, (_, i) => ({ x: -275 + i, z: r }))));
    for (const s of old) { dig(g, s.x, s.z); plant(g, s.x, s.z, 'corn'); }
    pass(g, 0.1); expect(g.sprinklers).toHaveLength(8); for (let i = 0; i < 40; i++) pass(g, 0.5); expect(needs(g).dry).toEqual([]); expect(needs(g).cut).toEqual(STRIPS); // still watered, still cut
    all(g, 'plow', 'corn', 'harvest'); play(g, h, 17);
    expect([...g.beds.values()].filter((b) => stripOf(b) >= 0 && b.plant).length).toBe(FIELD_BEDS); expect(g.stand.shelf.corn + g.stand.sold.corn).toBe(old.length * 6);
  }, 60_000);
  it('fills the whole field, right up to the hens, and keeps it filled: bare ground is seeded before the harvest is driven off', () => {
    for (const z of STRIPS) expect(stripBeds(z).some((s) => s.x === -223)).toBe(true);
    const g = newGarden(), h = new Farmhand(g, () => {}); let bare = 0, hours = 0;
    for (const z of STRIPS) for (const s of stripBeds(z)) dig(g, s.x, s.z);
    all(g, 'corn', 'carrot', 'potato', 'onion', 'harvest', 'plow'); play(g, h, 8);
    expect([...g.beds.values()].filter((b) => !b.plant)).toEqual([]);
    for (let i = 0; i < 60; i++) { play(g, h, 1); hours++; bare += [...g.beds.values()].filter((b) => !b.plant).length / FIELD_BEDS; }
    expect(bare / hours).toBeLessThan(0.3); expect(total(g.stand.sold) + total(g.stand.shelf)).toBeGreaterThan(5000);
  }, 60_000);
  it('moves what an older farm grew by hand in the corner to the garden by the lane, planters, barrels and all', () => {
    const g = newGarden(); dig(g, -227, -108); plant(g, -227, -108, 'tomato'); g.beds.get('-227,-108')!.plant!.grown = 9; dig(g, -250, -104); plant(g, -250, -104, 'corn');
    placeBarrel(g, -230, -110); placeBox(g, -231, -110); plant(g, -231, -110, 'strawberry'); g.barrels.get('-230,-110')!.crate.strawberry = 7;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile, back = unpack({ ...file, version: 28 });
    expect(back.beds.size).toBe(3); expect(back.beds.get('-205,-43')!.plant).toEqual(g.beds.get('-227,-108')!.plant); expect(back.beds.get('-250,-104')!.plant!.crop).toBe('corn');
    expect(back.beds.get('-209,-45')).toMatchObject({ box: true, plant: { crop: 'strawberry' } }); expect(back.barrels.get('-208,-45')!.crate.strawberry).toBe(7); expect(hookups(back).size).toBe(1);
    expect(needs(back).blocked).toBe(0); expect(unpack(JSON.parse(JSON.stringify(pack(back, new Date())))).beds).toEqual(back.beds); // once, and never again
    const soil = FIELDS.filter((f) => f.crop === 'garden')[1];
    for (const b of [...PATCH, ...[OLD_CORNER.x0, -218].flatMap((x) => [OLD_CORNER.z0, -97].map((z) => movedOver({ x, z })))]) { expect(b.x + 0.5).toBeGreaterThan(soil.x0 + 1.5); expect(b.x + 0.5).toBeLessThan(soil.x1 - 1.5); expect(b.z + 0.25).toBeGreaterThan(soil.z0 + 1.5); expect(b.z + 0.25).toBeLessThan(soil.z1 - 1.5); expect(onTrack(b.x, b.z)).toBe(false); }
  });
  it('lets you dig, plant and pick every square of the home field by hand', () => {
    const g = newGarden(); let n = 0; for (let x = -283; x < -217; x++) for (let z = -148; z < -97; z++) { expect(dig(g, x, z)).toBe(true); expect(plant(g, x, z, 'carrot')).toBe(true); n++; }
    expect(g.beds.size).toBe(n); expect(n).toBeGreaterThan(3300); expect(n).toBeLessThanOrEqual(MOST_BEDS);
  });
  it('saves and loads the whole field', () => {
    const g = newGarden(); for (const z of STRIPS) for (const s of stripBeds(z)) dig(g, s.x, s.z);
    for (let i = 0; i < BY_HAND; i++) expect(dig(g, i, 500)).toBe(true);
    expect(dig(g, 0, 501)).toBe(false); expect(g.beds.size).toBe(MOST_BEDS);
    expect(unpack(JSON.parse(JSON.stringify(pack(g, new Date())))).beds).toEqual(g.beds);
  });
  it('brings in a whole corn harvest: every ear and dollar adds up, and the beds are sown again', () => {
    const g = newGarden(), beds = stripBeds(STRIPS[2]).slice(0, 8); let picked = 0, sown = 0;
    const h = new Farmhand(g, (d) => { if (d.what === 'picked') picked += d.n!; if (d.what === 'planted') sown++; });
    for (const b of beds) dig(g, b.x, b.z);
    all(g, 'corn', 'water', 'pick', 'stand');
    play(g, h, 26);
    expect(picked).toBe(beds.length * 6);
    expect(sown).toBe(beds.length * 2);
    expect(picked * PRICE.corn).toBe((g.stand.shelf.corn + g.hand.load.corn + crops(g.cargo.pickup)) * PRICE.corn + g.stand.box + g.stand.cash);
    expect(g.stand.shelf.tomato).toBe(0);
  }, 30_000);
  it('has room for every crop at once: a strip each in the field, side by side in the garden, and all of them reach the stand', () => {
    const g = newGarden(), seen = new Set<CropId>(), h = new Farmhand(g, (d) => { if (d.what === 'planted') seen.add(d.bed!.plant!.crop); });
    for (const z of STRIPS.slice(0, 4)) for (const b of stripBeds(z).filter((q) => q.x < WEST + 2 && (q.z - z) % 2 === 0)) dig(g, b.x, b.z);
    for (const b of PATCH.slice(0, 12)) dig(g, b.x, b.z);
    all(g, 'plant', 'lettuce', 'strawberry', 'corn', 'carrot', 'potato', 'onion', 'water', 'pick', 'stand');
    const sold = new Set<CropId>();
    play(g, h, 90, () => { for (const c of CROP_IDS) if (g.stand.shelf[c]) sold.add(c); });
    expect(seen.size).toBe(CROP_IDS.length); expect(sold.size).toBe(CROP_IDS.length);
  }, 60_000);
  it('shares the field between the crops that are on, a strip each, and brings in every carrot and potato', () => {
    const g = newGarden(); let picked = 0;
    const h = new Farmhand(g, (d) => { if (d.what === 'picked') picked += d.n!; });
    for (const z of STRIPS.slice(0, 3)) for (const b of stripBeds(z).slice(0, 4)) dig(g, b.x, b.z);
    expect([needs(g).empty.corn.length, report(g).carrot.wants]).toEqual([12, true]);
    all(g, 'corn'); expect(needs(g).empty.corn.length).toBe(12); expect(report(g).carrot).toEqual({ text: 'Turn on to give it a share of the field', wants: false });
    all(g, 'carrot', 'potato', 'water', 'pick', 'stand');
    expect(['corn', 'carrot', 'potato'].map((c) => needs(g).empty[c as 'corn'].length)).toEqual([4, 4, 4]);
    play(g, h, 20);
    const { shelf, box, cash } = g.stand, { load } = g.hand, sum = (c: CropId) => shelf[c] + load[c] + g.cargo.pickup.reduce((n, s) => n + s.basket![c], 0);
    expect(picked).toBeGreaterThan(4 * 6 + 4 * 10);
    const left = CROP_IDS.reduce((n, c) => n + sum(c), 0);
    expect(box + cash).toBeGreaterThanOrEqual(picked - left); // everything not here was sold, and nothing sells for less than a dollar
    for (const [i, c] of (['corn', 'carrot', 'potato'] as const).entries()) for (const b of stripBeds(STRIPS[i]).slice(0, 4)) { const p = g.beds.get(`${b.x},${b.z}`)!.plant; if (p) expect(p.crop).toBe(c); }
  }, 30_000);
  it('does not run back and forth with a full basket when there is no room for it', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    all(g, 'stand'); g.hand.load.corn = BASKET; g.stand.shelf.corn = STORE;
    play(g, h, 0.5);
    expect(h.doing).toBe('All caught up');
    play(g, h, 14);
    expect(total(g.hand.load)).toBe(0);
  });
  it('stops at the most beds you can dig, and the field still has room', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    for (let i = 0; i < MOST_BEDS; i++) dig(g, i, 500);
    all(g, 'dig');
    play(g, h, 0.5);
    expect(g.beds.size).toBe(BY_HAND);
    expect(needs(g).strips).toEqual(STRIPS); // the field keeps its own room
  });
  it('never walks or drives through a building', () => {
    const ways = [walkTo(HOME, { x: -170, z: -1.5 }), walkTo({ x: -170, z: -1.5 }, { x: -223, z: -109 })];
    let at = HOME;
    for (const w of ways) for (const p of w) { for (let k = 0; k <= 1; k += 0.02) for (const b of FARMYARD) expect(pushOutOf(b, at.x + (p.x - at.x) * k, at.z + (p.z - at.z) * k, 0.3)).toBeNull(); at = p; }
    for (const strips of [STRIPS, STRIPS.slice(1), STRIPS.slice(2), [STRIPS[1], STRIPS[5]], [STRIPS[3], STRIPS[4], STRIPS[5], STRIPS[6]], ...STRIPS.map((z) => [z])]) {
      const path = drivePath(strips);
      for (const [i, p] of path.entries()) {
        expect(p.x).toBeGreaterThan(-291); expect(p.x).toBeLessThan(-211); expect(p.z).toBeGreaterThan(-150); expect(p.z).toBeLessThan(-84);
        if (i) expect(Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z)).toBeLessThan(0.6);
        for (const b of FARMYARD) expect(pushOutOf(b, p.x, p.z, 1.6)).toBeNull();
        for (const d of HEADS) expect(Math.hypot(p.x - d.x, p.z - d.z)).toBeGreaterThan(2);
      }
    }
  });
  it('is saved with his jobs, his basket and the money, and a save from before him still loads', () => {
    const g = newGarden();
    all(g, 'water', 'stand'); g.hand.load = { ...none(), tomato: 7, corn: 2 }; Object.assign(g.stand, { shelf: { ...none(), tomato: 9, corn: 4 }, box: 4, cash: 31, since: { ...none(), tomato: 0.05, corn: 0.01 } });
    const back = unpack(JSON.parse(JSON.stringify(pack(g, new Date()))));
    expect(back.hand).toEqual(g.hand); expect(back.stand).toEqual(g.stand);
    const { stand: _s, hand: _h, ...old } = pack(g, new Date());
    const was = unpack({ ...old, version: 1 } as SaveFile);
    expect(was.stand).toEqual(newStand()); expect(was.hand.jobs.water).toBe(false);
  });
  it('loads a save from before corn, with nothing lost', () => { // do not edit this file: it stands for saves people already have
    const old = { version: 2, savedAt: '2026-12-26T20:30:00.000Z', hours: 40, basket: { tomato: 3 }, stand: { shelf: 22, box: 9, cash: 140, since: 0.04 }, hand: { jobs: { water: true, pick: false, plant: true, dig: false, plow: false, stand: true }, load: 11 },
      squares: { '0,0': { beds: [{ x: -270, z: -120, wet: 0.5, plant: { crop: 'tomato', planted: 2, grown: 13, set: [7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 11] } }] } } };
    const g = unpack(old as unknown as SaveFile);
    expect(g.stand).toEqual({ shelf: { ...none(), tomato: 22, corn: 0 }, box: 9, cash: 140, since: { ...none(), tomato: 0.04, corn: 0 }, sold: none(), held: [] });
    expect(g.hand).toEqual({ grain: { tank: none(), truck: none(), trailer: none() }, load: { ...none(), tomato: 11, corn: 0 }, jobs: { water: true, harvest: false, pick: false, plant: true, corn: true, carrot: false, potato: false, onion: false, lettuce: false, strawberry: false, dig: false, plow: false, stand: true, pack: false, hens: false }, strips: STRIPS.map(() => true) });
    expect(g.basket).toEqual({ ...none(), tomato: 3, corn: 0 });
    expect(g.beds.get('-270,-120')!.plant).toMatchObject({ crop: 'tomato', grown: 13 }); // tomatoes already in the field stay
  });
});

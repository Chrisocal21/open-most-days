import { describe, expect, it } from 'vitest';
import { Farmhand, HOME, PARK, drivePath, walkTo } from '../src/farm/farmhand';
import { BASKET, CROP_IDS, MOST_BEDS, dig, newGarden, none, pass, total, type CropId, type Garden } from '../src/farm/garden';
import { JOBS, PATCH, STRIPS, needs, report, stripBeds } from '../src/farm/needs';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { BETWEEN, OUT, PRICE, STORE, collect, newStand, onCounter, sell, sellWhileAway, stock, stored } from '../src/farm/stand';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';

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
    play(g, h, 30, () => { expect(total(g.hand.load)).toBeLessThanOrEqual(BASKET); });
    expect(g.beds.size).toBe(PATCH.length);
    expect(needs(g).planted).toBe(PATCH.length);
    expect(picked).toBeGreaterThan(60);
    expect(picked).toBe(stocked + g.hand.load.tomato);
    expect(stocked * PRICE.tomato).toBe((g.stand.shelf.tomato * PRICE.tomato) + g.stand.box + g.stand.cash);
    expect(got).toBe(g.stand.cash);
    expect(g.stand.cash).toBeGreaterThan(20);
    expect(g.basket.tomato).toBe(0); // yours is never touched
  }, 30_000);
  it('only does the jobs that are on', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    all(g, 'dig');
    play(g, h, 3);
    expect(g.beds.size).toBe(PATCH.length);
    expect(needs(g).planted).toBe(0);
    g.hand.jobs.dig = false; all(g, 'plant');
    play(g, h, 3);
    expect(needs(g)).toMatchObject({ planted: PATCH.length });
    expect(needs(g).dry.length).toBe(PATCH.length);
    expect(report(g).water).toEqual({ text: '12 plants dry', wants: true });
  });
  it('plows the field with the tractor, parks it, and then keeps up with the bigger farm', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    all(g, 'plow');
    let drove = 0;
    play(g, h, 3, () => { if (h.tractor.driving) drove++; });
    expect(drove).toBeGreaterThan(200);
    for (const z of STRIPS) for (const s of stripBeds(z)) expect(g.beds.has(`${s.x},${s.z}`)).toBe(true);
    expect(h.tractor).toMatchObject({ ...PARK, driving: false });
    all(g, 'plant', 'corn', 'water', 'pick', 'stand');
    play(g, h, 8);
    expect([...g.beds.values()].every((b) => b.plant?.crop === 'corn')).toBe(true);
    play(g, h, 14);
    const n = needs(g);
    expect(n.planted + n.empty.corn.length).toBe(STRIPS.length * 20); // some are picked clean and waiting for seed
    expect(n.planted).toBeGreaterThan(40);
    expect(n.ripe.length).toBeGreaterThan(10);
    expect(n.dry.length).toBeLessThan(15);
  }, 30_000);
  it('brings in a whole corn harvest: every ear and dollar adds up, and the beds are sown again', () => {
    const g = newGarden(), beds = stripBeds(STRIPS[0]).slice(0, 8); let picked = 0, sown = 0;
    const h = new Farmhand(g, (d) => { if (d.what === 'picked') picked += d.n!; if (d.what === 'planted') sown++; });
    for (const b of beds) dig(g, b.x, b.z);
    all(g, 'corn', 'water', 'pick', 'stand');
    play(g, h, 26);
    expect(picked).toBe(beds.length * 6);
    expect(sown).toBe(beds.length * 2);
    expect(picked * PRICE.corn).toBe((g.stand.shelf.corn + g.hand.load.corn) * PRICE.corn + g.stand.box + g.stand.cash);
    expect(g.stand.shelf.tomato).toBe(0);
  }, 30_000);
  it('has room for every crop at once: a row each in the field, side by side in the garden, and all of them reach the stand', () => {
    const g = newGarden(), seen = new Set<CropId>(), h = new Farmhand(g, (d) => { if (d.what === 'planted') seen.add(d.bed!.plant!.crop); });
    for (const z of STRIPS) for (const b of stripBeds(z).filter((q) => q.x < -267)) dig(g, b.x, b.z);
    all(g, 'dig', 'plant', 'lettuce', 'strawberry', 'corn', 'carrot', 'potato', 'onion', 'water', 'pick', 'stand');
    const sold = new Set<CropId>();
    play(g, h, 40, () => { for (const c of CROP_IDS) if (g.stand.shelf[c]) sold.add(c); });
    expect(seen.size).toBe(CROP_IDS.length); expect(sold.size).toBe(CROP_IDS.length);
  }, 60_000);
  it('shares the field between the crops that are on, a strip each, and brings in every carrot and potato', () => {
    const g = newGarden(); let picked = 0;
    const h = new Farmhand(g, (d) => { if (d.what === 'picked') picked += d.n!; });
    for (const z of STRIPS) for (const b of stripBeds(z).slice(0, 4)) dig(g, b.x, b.z);
    expect([needs(g).empty.corn.length, report(g).carrot.wants]).toEqual([12, true]);
    all(g, 'corn'); expect(needs(g).empty.corn.length).toBe(12); expect(report(g).carrot).toEqual({ text: 'Turn on to give it a share of the field', wants: false });
    all(g, 'carrot', 'potato', 'water', 'pick', 'stand');
    expect(['corn', 'carrot', 'potato'].map((c) => needs(g).empty[c as 'corn'].length)).toEqual([4, 4, 4]);
    play(g, h, 20);
    const { shelf, box, cash } = g.stand, { load } = g.hand, sum = (c: CropId) => shelf[c] + load[c];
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
  it('stops at the most beds a garden can have', () => {
    const g = newGarden(), h = new Farmhand(g, () => {});
    for (let i = 0; i < MOST_BEDS; i++) dig(g, i, 500);
    all(g, 'plow', 'dig');
    play(g, h, 0.5);
    expect(g.beds.size).toBe(MOST_BEDS);
    expect(h.tractor.driving).toBe(false);
  });
  it('never walks or drives through a building', () => {
    const ways = [walkTo(HOME, { x: -170, z: -1.5 }), walkTo({ x: -170, z: -1.5 }, { x: -223, z: -109 })];
    let at = HOME;
    for (const w of ways) for (const p of w) { for (let k = 0; k <= 1; k += 0.02) for (const b of FARMYARD) expect(pushOutOf(b, at.x + (p.x - at.x) * k, at.z + (p.z - at.z) * k, 0.3)).toBeNull(); at = p; }
    for (const strips of [STRIPS, STRIPS.slice(1), STRIPS.slice(2)]) {
      const path = drivePath(strips);
      for (const [i, p] of path.entries()) {
        expect(p.x).toBeGreaterThan(-285); expect(p.x).toBeLessThan(-226); expect(p.z).toBeGreaterThan(-150); expect(p.z).toBeLessThan(-84);
        if (i) expect(Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z)).toBeLessThan(0.6);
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
    expect(g.hand).toEqual({ load: { ...none(), tomato: 11, corn: 0 }, jobs: { water: true, pick: false, plant: true, corn: true, carrot: false, potato: false, onion: false, lettuce: false, strawberry: false, cook: false, dig: false, plow: false, stand: true } });
    expect(g.basket).toEqual({ ...none(), tomato: 3, corn: 0 });
    expect(g.beds.get('-270,-120')!.plant).toMatchObject({ crop: 'tomato', grown: 13 }); // tomatoes already in the field stay
  });
});

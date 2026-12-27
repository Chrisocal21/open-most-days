import { describe, expect, it } from 'vitest';
import { Farmhand, HOME, PARK, drivePath, walkTo } from '../src/farm/farmhand';
import { BASKET, MOST_BEDS, dig, newGarden, pass, ripeCount, type Garden } from '../src/farm/garden';
import { JOBS, PATCH, STRIPS, needs, report, stripBeds } from '../src/farm/needs';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { BETWEEN, PRICE, SHELF, collect, newStand, sell, sellWhileAway, stock } from '../src/farm/stand';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';

describe('the stand', () => {
  const full = () => { const s = newStand(); stock(s, 999); return s; };
  it('holds only so many, and sells one at a time', () => {
    const s = full();
    expect(s.shelf).toBe(SHELF);
    expect(sell(s, BETWEEN * 0.9)).toBe(0);
    expect(sell(s, BETWEEN * 0.2)).toBe(1);
    expect(s).toMatchObject({ shelf: SHELF - 1, box: PRICE });
    expect(collect(s)).toBe(PRICE);
    expect(s).toMatchObject({ box: 0, cash: PRICE });
  });
  it('comes to the same in one long step or many short ones', () => {
    const a = full(), b = full();
    sell(a, 3.05);
    for (let i = 0; i < 305; i++) sell(b, 0.01);
    expect(b.shelf).toBe(a.shelf);
    expect(b.box).toBe(a.box);
  });
  it('sells while you are gone: an hour, a week, an empty shelf, a clock that went backwards', () => {
    const minute = 60_000, s = full();
    sellWhileAway(s, 2 * minute);
    expect(s.box).toBe(Math.floor(2 / BETWEEN) * PRICE);
    for (const ms of [60 * minute, 7 * 24 * 60 * minute]) { const t = full(); sellWhileAway(t, ms); expect(t).toMatchObject({ shelf: 0, box: SHELF * PRICE }); }
    for (const ms of [-1, -1e12, NaN]) { const t = full(); expect(sellWhileAway(t, ms)).toBe(0); expect(t.shelf).toBe(SHELF); }
    const none = newStand(); sellWhileAway(none, 1e12); expect(none).toEqual(newStand());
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
    play(g, h, 30, () => { expect(g.hand.load).toBeLessThanOrEqual(BASKET); });
    expect(g.beds.size).toBe(PATCH.length);
    expect(needs(g).planted).toBe(PATCH.length);
    expect(picked).toBeGreaterThan(60);
    expect(picked).toBe(stocked + g.hand.load);
    expect(stocked * PRICE).toBe((g.stand.shelf * PRICE) + g.stand.box + g.stand.cash);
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
    all(g, 'plant', 'water', 'pick', 'stand');
    play(g, h, 25);
    const n = needs(g);
    expect(n.planted).toBe(STRIPS.length * 20);
    expect([...g.beds.values()].filter((b) => ripeCount(b.plant!)).length).toBeGreaterThan(20);
    expect(n.dry.length).toBeLessThan(15);
  }, 30_000);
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
    all(g, 'water', 'stand'); g.hand.load = 7; Object.assign(g.stand, { shelf: 9, box: 4, cash: 31, since: 0.05 });
    const back = unpack(JSON.parse(JSON.stringify(pack(g, new Date()))));
    expect(back.hand).toEqual(g.hand); expect(back.stand).toEqual(g.stand);
    const { stand: _s, hand: _h, ...old } = pack(g, new Date());
    const was = unpack({ ...old, version: 1 } as SaveFile);
    expect(was.stand).toEqual(newStand()); expect(was.hand.jobs.water).toBe(false);
  });
});

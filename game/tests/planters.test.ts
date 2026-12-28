import { describe, expect, it } from 'vitest';
import { crops } from '../src/farm/cargo';
import { Farmhand } from '../src/farm/farmhand';
import { PARK, onTrack } from '../src/farm/machines';
import { BASKET, bedKey, dig, newGarden, pass, pick, plant, ripeCount, total, water, type Garden } from '../src/farm/garden';
import { STRIPS, stripBeds } from '../src/farm/field';
import { PATCH, needs, report } from '../src/farm/needs';
import { CRATE, MOST_BARRELS, MOST_BOXES, hookups, placeBarrel, placeBox, takeBarrel, takeBox, unload } from '../src/farm/planters';
import { pack, unpack, type SaveFile } from '../src/farm/save';

const X = -224, Z = -135;
/** A barrel with `n` tomato planters in a line after it. */
const row = (n: number): Garden => { const g = newGarden(); placeBarrel(g, X, Z); for (let i = 1; i <= n; i++) { placeBox(g, X + i, Z); plant(g, X + i, Z, 'tomato'); } return g; };
const crate = (g: Garden) => g.barrels.get(bedKey(X, Z))!;

describe('planters', () => {
  it('go on open soil or an empty bed, and come away again when empty', () => {
    const g = newGarden();
    expect(placeBox(g, 1, 1)).toBe(true); expect(placeBox(g, 1, 1)).toBe(false);
    dig(g, 2, 1); expect(placeBox(g, 2, 1)).toBe(true);
    dig(g, 3, 1); plant(g, 3, 1, 'corn'); expect(placeBox(g, 3, 1)).toBe(false); expect(placeBarrel(g, 3, 1)).toBe(false);
    expect(placeBarrel(g, 4, 1)).toBe(true); expect(dig(g, 4, 1)).toBe(false); expect(placeBox(g, 4, 1)).toBe(false);
    expect(plant(g, 1, 1, 'corn')).toBe(false); expect(plant(g, 1, 1, 'tomato')).toBe(true);
    expect(takeBox(g, 1, 1)).toBe(false); expect(takeBox(g, 2, 1)).toBe(true); expect(takeBox(g, 3, 1)).toBe(false);
    expect(takeBarrel(g, 4, 1)).toBe(true); expect(g.barrels.size).toBe(0);
    for (let i = 0; i < 99; i++) { placeBox(g, i, 50); placeBarrel(g, i, 60); }
    expect([...g.beds.values()].filter((b) => b.box).length).toBe(MOST_BOXES); expect(g.barrels.size).toBe(MOST_BARRELS);
  });
  it('hook up when they touch, round corners too, and not across a gap or through a dug bed', () => {
    const g = newGarden(); placeBarrel(g, 0, 0);
    for (const [x, z] of [[1, 0], [2, 0], [2, 1], [4, 0], [-1, -1]]) placeBox(g, x, z);
    dig(g, 3, 0);
    expect([...hookups(g).keys()].map((b) => bedKey(b.x, b.z)).sort()).toEqual(['1,0', '2,0', '2,1']);
    placeBox(g, 3, 0); expect(hookups(g).size).toBe(5);
    takeBox(g, 1, 0); expect(hookups(g).size).toBe(0);
  });
  it('water and pick themselves for days with nobody there; without a barrel they wait', () => {
    const g = row(4); placeBox(g, 50, 50); plant(g, 50, 50, 'tomato');
    for (let i = 0; i < 400; i++) pass(g, 0.05);
    expect(total(crate(g).crate)).toBeGreaterThan(40);
    expect(g.beds.get(bedKey(X + 4, Z))!.wet).toBe(1);
    expect(g.beds.get('50,50')!.plant!.grown).toBe(0);
    for (let i = 0; i < 400; i++) pass(g, 0.05);
    expect(total(crate(g).crate)).toBe(CRATE); // full, so the rest hang on the plants
    expect(needs(g).ripe.length).toBe(4);
  });
  it('come to the same in one long step or many short ones', () => {
    const a = row(2), b = row(2);
    for (let i = 0; i < 8; i++) pass(a, 3);
    for (let i = 0; i < 2400; i++) pass(b, 0.01);
    expect(crate(a).crate.tomato).toBe(crate(b).crate.tomato); expect(crate(a).crate.tomato).toBeGreaterThan(20);
  });
  it('leave ripe ones hanging for a while, so you can pick by hand', () => {
    const g = row(1), bed = g.beds.get(bedKey(X + 1, Z))!; let seen = 0;
    for (let i = 0; i < 300; i++) { pass(g, 0.05); seen = Math.max(seen, ripeCount(bed.plant!)); }
    expect(seen).toBeGreaterThan(0);
    const spot = bed.plant!.set.findIndex((_, i) => pick(g, bed.x, bed.z, i));
    if (spot >= 0) expect(g.basket.tomato).toBe(1);
  });
  it('fill a basket from the crate, and no more than fits', () => {
    const g = row(1); crate(g).crate.tomato = 70; g.basket.corn = 5;
    expect(unload(crate(g), g.basket)).toBe(BASKET - 5); expect(crate(g).crate.tomato).toBe(35 + 0); expect(takeBarrel(g, X, Z)).toBe(false);
  });
  it('are planted and emptied by the farmhand, who takes it all to the stand', () => {
    const g = newGarden(); let picked = 0;
    placeBarrel(g, X, Z); for (let i = 1; i <= 4; i++) placeBox(g, X + i, Z);
    const h = new Farmhand(g, (d) => { if (d.what === 'picked') picked += d.n!; });
    for (const j of ['plant', 'water', 'pick', 'stand'] as const) g.hand.jobs[j] = true;
    for (let i = 0; i < 30 * 1200; i++) { pass(g, 1 / 1200); h.update(0.05); }
    expect(needs(g).planted).toBe(4); expect(picked).toBeGreaterThan(40);
    expect(g.stand.box + g.stand.cash + g.stand.shelf.tomato + g.hand.load.tomato + crops(g.cargo.pickup)).toBe(picked);
    expect(report(g).water.text).toBe('Every plant has water');
  }, 30_000);
  it('stay off the tractor\'s way, and leave the whole garden free', () => {
    for (const z of STRIPS) for (const b of stripBeds(z)) expect(onTrack(b.x, b.z)).toBe(true);
    expect(onTrack(Math.floor(PARK.x), Math.floor(PARK.z))).toBe(true);
    for (const b of PATCH) expect(onTrack(b.x, b.z)).toBe(false);
    for (let x = -216; x < -195; x++) for (let z = -57; z < -31; z++) expect(onTrack(x, z)).toBe(false);
  });
  it('are saved, and a save from before them still loads', () => {
    const g = row(3); crate(g).crate.tomato = 12; water(g, X + 1, Z, 1);
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile, back = unpack(file);
    expect(back.barrels).toEqual(g.barrels); expect([...back.beds.values()].map((b) => b.box)).toEqual([true, true, true]); expect(hookups(back).size).toBe(3);
    const old = { ...file, version: 3, squares: { '0,0': { beds: [{ x: 1, z: 2, wet: 0.5, plant: null }] } } } as unknown as SaveFile, was = unpack(old);
    expect(was.barrels.size).toBe(0); expect(was.beds.get('1,2')).toEqual({ x: 1, z: 2, wet: 0.5, plant: null });
  });
});

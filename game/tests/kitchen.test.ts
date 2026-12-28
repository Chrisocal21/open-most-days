import { describe, expect, it } from 'vitest';
import { Keeper, POST } from '../src/farm/clerk';
import { HALF } from '../src/farm/stand';
import { FAR, Fishing, KINDS, NEAR, type Heard } from '../src/farm/fishing';
import { newGarden, none, pass } from '../src/farm/garden';
import { BOWLS, COOK, FOOD, KEEP, MEALS, SALAD, canLay, cook, ladle, lay, makeSalad, missing, ready, sellFood, serve, startStew, takeOff } from '../src/farm/kitchen';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { PRICE } from '../src/farm/stand';

describe('the kitchen', () => {
  it('grills corn, potatoes and fish: three of each at a time, half a minute, and onto the stand', () => {
    const g = newGarden();
    g.basket.corn = 5; g.stand.shelf.potato = 2; g.kitchen.fish.pike = 1;
    expect(canLay(g, 'corn')).toBe(3);
    while (lay(g, 'corn')); while (lay(g, 'potato')); while (lay(g, 'fish'));
    expect([g.basket.corn, g.stand.shelf.potato, g.kitchen.fish.pike]).toEqual([2, 0, 0]);
    expect(takeOff(g)).toBe(0);
    pass(g, COOK / 2); expect(g.kitchen.grill.some(ready)).toBe(false);
    pass(g, 5); // nothing burns
    expect(takeOff(g, 'corn')).toBe(3); expect(takeOff(g)).toBe(3);
    expect(g.kitchen.out).toMatchObject({ roastcorn: 3, roastpotato: 2, grilledpike: 1 });
  });
  it('sells a salad and a pot of stew you made, and the money reaches the box', () => {
    const g = newGarden(); Object.assign(g.basket, { lettuce: 1, tomato: 2, carrot: 2, onion: 2, potato: 2 }); g.hunt.cuts.meat = 2;
    expect(makeSalad(g)).toBe(true); expect(startStew(g)).toBe(true); g.kitchen.pot!.done = COOK; expect(ladle(g.kitchen)).toBe(BOWLS);
    cook(g, 1); expect([g.kitchen.out.salad, g.kitchen.out.stew]).toEqual([0, 0]); expect([g.kitchen.sold.salad, g.kitchen.sold.stew]).toEqual([1, BOWLS]); expect(g.stand.box).toBe(FOOD.salad.price + BOWLS * FOOD.stew.price);
  });
  it('chops a salad only when everything is there', () => {
    const g = newGarden();
    Object.assign(g.basket, { lettuce: 1, tomato: 1, carrot: 1, onion: 1 });
    expect(missing(g)).toEqual(['tomato']); expect(makeSalad(g)).toBe(false); expect(g.basket.lettuce).toBe(1);
    g.stand.shelf.tomato = 1;
    expect(makeSalad(g)).toBe(true); expect(g.basket).toEqual(none()); expect(g.stand.shelf.tomato).toBe(0); expect(g.kitchen.out.salad).toBe(1);
  });
  it('earns about twice what goes in, and one long sale is the same as many short ones', () => {
    expect(FOOD.salad.price).toBe(2 * Object.entries(SALAD).reduce((n, [c, k]) => n + PRICE[c as 'corn'] * k!, 0));
    expect([FOOD.roastcorn.price, FOOD.roastpotato.price, FOOD.grilledpike.price, FOOD.grilledbluegill.price]).toEqual([PRICE.corn * 2, PRICE.potato * 2, FOOD.pike.price * 2, FOOD.bluegill.price * 2]);
    const a = newGarden(), b = newGarden();
    for (const g of [a, b]) for (const f of MEALS) serve(g.kitchen, f, 20);
    sellFood(a.kitchen, a.stand, 1.53); for (let i = 0; i < 153; i++) sellFood(b.kitchen, b.stand, 0.01);
    expect(a.kitchen.out).toEqual(b.kitchen.out); expect(a.stand.box).toBe(b.stand.box); expect(a.stand.box).toBe(15 * MEALS.reduce((n, f) => n + FOOD[f].price, 0));
  });
  it('is saved, and an older save opens with an empty one', () => {
    const g = newGarden();
    g.kitchen.fish.pike = 2; g.kitchen.grill[4] = { what: 'roastpotato', done: 0.2 }; g.kitchen.out.salad = 6; g.kitchen.since.salad = 0.03;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile;
    expect(unpack(file).kitchen).toEqual(g.kitchen);
    const { kitchen: _, ...old } = file;
    expect(unpack({ ...old, version: 6 } as SaveFile).kitchen).toEqual(newGarden().kitchen);
  });
  it('is run by Hal, who leaves some of each crop to sell raw and never takes from your hands', () => {
    const g = newGarden(), hand = new Keeper(g, () => {});
    g.basket.corn = 9; g.kitchen.fish.pike = 1;
    Object.assign(g.stand.shelf, { corn: 200, potato: 200, lettuce: 200, tomato: 200, carrot: 200, onion: 200 }); g.kitchen.out.bluegill = 3;
    const seen = new Set<string>();
    for (let t = 0; t < 300; t += 1 / 20) { pass(g, 1 / 1200); hand.update(1 / 20); for (const f of MEALS) if (g.kitchen.out[f]) seen.add(f); }
    expect([...seen].sort()).toEqual(['roastcorn', 'roastpotato', 'salad'].concat(seen.has('grilledbluegill') ? ['grilledbluegill'] : []).sort());
    expect([g.basket.corn, g.kitchen.fish.pike]).toEqual([9, 1]);
    const low = newGarden(), other = new Keeper(low, () => {});
    Object.assign(low.stand.shelf, { corn: KEEP, potato: KEEP });
    for (let t = 0; t < 60; t += 0.05) other.update(0.05);
    expect([other.x, other.z]).toEqual([POST.x, POST.z]); // nothing to cook: he stays at his counter
    const off = newGarden(), idle = new Keeper(off, () => {}); off.clerk.cooks = false; Object.assign(off.stand.shelf, { corn: 200 }); for (let t = 0; t < 60; t += 0.05) idle.update(0.05); expect(off.stand.shelf.corn).toBe(200);
    const cuts = newGarden(), chef = new Keeper(cuts, () => {}); Object.assign(cuts.kitchen.out, { backstrap: 40, meat: 40 }); Object.assign(cuts.stand.shelf, { potato: 50, carrot: 50, onion: 50 }); const seenCuts = new Set<string>(); for (let t = 0; t < 120; t += 0.05) { pass(cuts, 1 / 1200); chef.update(0.05); for (const f of MEALS) if (cuts.kitchen.out[f]) seenCuts.add(f); } expect([...seenCuts]).toEqual(expect.arrayContaining(['steak', 'stew'])); // meat goes on the grill and in the pot
    expect(low.stand.shelf.corn).toBe(KEEP); expect(low.kitchen.grill.every((s) => !s)).toBe(true);
  });
  it('has Hal go back to his counter when the cooking is done, and never cut through the counter', () => {
    const g = newGarden(), hal = new Keeper(g, () => {}), corners = new Set<string>(), step = (s: number, on: () => void = () => {}) => { for (let t = 0; t < s; t += 0.05) { const x = hal.x, z = hal.z; hal.update(0.05); pass(g, 0.05 / 60); on(); if (hal.x !== x || hal.z !== z) corners.add(`${Math.sign(Math.round((hal.x - x) * 1e6))},${Math.sign(Math.round((hal.z - z) * 1e6))}`); } };
    const behind = () => expect(hal.z > -0.7 && hal.z < 0.35 && Math.abs(hal.x + 0.44) > 0.05 && hal.x < HALF, `${hal.x} ${hal.z}`).toBe(false); // where the counter is
    const away = () => { expect([hal.x, hal.z]).not.toEqual([POST.x, POST.z]); };
    Object.assign(g.stand.shelf, { corn: 40 }); step(20, behind); away();
    g.stand.shelf.corn = 0; g.kitchen.grill.fill(null); step(40, behind);
    expect([hal.x, hal.z, hal.yaw, hal.doing]).toEqual([POST.x, POST.z, 0, 'Selling at the market']);
    // he keeps changing his mind on the way
    for (let i = 0; i < 60; i++) { g.stand.shelf.corn = i % 2 ? 0 : 40; g.kitchen.grill.fill(null); step(1 + (i % 7) * 0.9, behind); }
    expect(corners.size).toBeGreaterThan(2);
    g.stand.shelf.corn = 0; g.kitchen.grill.fill(null); step(40, behind); expect([hal.x, hal.z]).toEqual([POST.x, POST.z]);
  });
});

describe('fishing', () => {
  /** Play one cast, reeling when `reel` says so. */
  const play = (seed: number, reel: (f: Fishing) => boolean, strikes = true) => {
    let s = seed;
    const f = new Fishing(() => ((s = (s * 16807) % 2147483647) / 2147483647)), heard: Heard[] = [];
    f.cast(9);
    for (let i = 0; i < 60 * 120 && f.phase !== 'idle'; i++) { if (strikes && f.phase === 'bite' && f.t > 0.4) f.strike(); const h = f.step(1 / 60, reel(f)); if (h) heard.push(h); }
    return { heard, fish: f.fish, end: heard[heard.length - 1] };
  };
  const seeds = Array.from({ length: 60 }, (_, i) => 1000 + i * 7919);
  it('lands every fish if you let go when it runs, a third of a second late', () => {
    const all = seeds.map((s) => { let ran = 0; return play(s, (f) => { ran = f.running ? ran + 1 / 60 : 0; return ran < 0.33; }); });
    expect(all.every((r) => r.end === 'landed')).toBe(true);
    expect(new Set(all.map((r) => r.fish)).size).toBe(Object.keys(KINDS).length);
    expect(all.filter((r) => r.fish === 'bluegill').length).toBeGreaterThan(all.length / 2);
  });
  it('snaps the line on most pike if you never let go, and loses the bite if you do not strike', () => {
    const hard = seeds.map((s) => play(s, () => true)).filter((r) => r.fish === 'pike');
    expect(hard.filter((r) => r.end === 'snapped').length).toBeGreaterThan(hard.length / 2);
    expect(play(5, () => false, false).end).toBe('away');
  });
  it('comes in empty if you strike too soon, and keeps a cast within reach', () => {
    const f = new Fishing(() => 0.5);
    f.cast(99); expect(f.dist).toBe(FAR); expect(f.cast(5)).toBe(false);
    for (let i = 0; i < 60; i++) f.step(1 / 60, false);
    expect(f.strike()).toBe('early'); expect(f.phase).toBe('idle');
    f.cast(0); expect(f.dist).toBe(NEAR);
  });
});

import { describe, expect, it } from 'vitest';
import { carrying, handOver } from '../src/farm/clerk';
import { away, newGarden, pass, type Garden } from '../src/farm/garden';
import { FOOD, GRILLS, SMOKABLE, SMOKED, SMOKES } from '../src/farm/kitchen';
import { onYou, priceOf } from '../src/farm/market';
import { boxAhead } from '../src/farm/reach';
import { VERSION, pack, unpack, type SaveFile } from '../src/farm/save';
import { FIREBOX, HANGERS, LOG, SMOKERY, SMOKE_BAG, SMOKING, WOODPILE, bagged, fireOut, hangUp, hanging, smokeBusy, split, stoke, takeSmoked, toSmoke } from '../src/farm/smokehouse';
import { hire, sum } from '../src/farm/supply';
import { supplyLine } from '../src/farm/supplyLine';
import { dots, nextUp, notes, sales } from '../src/phone/home';

const again = (g: Garden) => JSON.parse(JSON.stringify(pack(g, new Date('2026-12-26T12:00:00Z')))) as SaveFile;
const staffed = () => { const g = newGarden(); g.stand.cash = 1000; expect(hire(SMOKERY, g.smoke, g.stand)).toBe(true); return g; };
/** Every piece of one kind, raw or smoked, wherever it is, sold or not. */
const pieces = (g: Garden, f: (typeof SMOKABLE)[number]) => g.kitchen.out[f] + g.kitchen.sold[f] + g.kitchen.out[SMOKES[f]] + g.kitchen.sold[SMOKES[f]] + g.smoke.bag[SMOKES[f]] + g.smoke.hooks.filter((h) => h?.what === f).length + onYou(g, f);

describe('the smokehouse', () => {
  it('makes everything worth more than twice what it was raw, and more than the grill does', () => {
    expect(new Set(SMOKED).size).toBe(SMOKABLE.length);
    for (const f of SMOKABLE) { expect(FOOD[SMOKES[f]].price).toBeGreaterThan(2 * FOOD[f].price); if (f in GRILLS) expect(FOOD[SMOKES[f]].price).toBeGreaterThan(FOOD[GRILLS[f as keyof typeof GRILLS]].price); }
  });
  it('by hand: hang, light, wait, take down, sell', () => {
    const g = newGarden(), s = g.smoke; g.hunt.cuts.roast = 2; g.hunt.cuts.backstrap = 1; g.kitchen.fish.pike = 1;
    expect(toSmoke(g)).toBe(3); expect(hangUp(g)).toBe(3); expect([toSmoke(g), g.hunt.cuts.backstrap]).toEqual([0, 1]); expect(s.hooks[0]?.what).toBe('pike');
    pass(g, 5); expect(hanging(s)).toMatchObject({ all: 3, done: 0, next: SMOKING }); expect(fireOut(s)).toBe(true); // no fire, no smoke
    const wood = s.wood; while (stoke(s)); expect(s.wood).toBe(wood - FIREBOX / LOG); pass(g, SMOKING - 0.1); expect(takeSmoked(s)).toBe(0);
    pass(g, 0.2); expect(s.fire).toBe(0); expect(takeSmoked(s)).toBe(3); expect(s.made).toMatchObject({ smokedroast: 2, smokedpike: 1 }); expect(carrying(g)).toBe(4); handOver(g); pass(g, 1);
    expect(g.stand.box).toBe(2 * priceOf('smokedroast') + priceOf('smokedpike') + priceOf('backstrap')); expect(bagged(s)).toBe(0);
  });
  it('burns wood only while something needs it, and loses nothing when it goes out', () => {
    const g = newGarden(), s = g.smoke; stoke(s); pass(g, 9); expect(s.fire).toBe(LOG); g.hunt.cuts.ribs = 1; hangUp(g); pass(g, 50); expect(s.hooks[0]?.done).toBeCloseTo(LOG); expect(s.fire).toBe(0);
    while (s.fire < FIREBOX) { split(s); if (!stoke(s)) break; } pass(g, 50); expect(hanging(s).done).toBe(1); expect(s.fire).toBeCloseTo(FIREBOX - (SMOKING - LOG)); pass(g, 500); expect(hanging(s).done).toBe(1);
    while (split(s)); expect(s.wood).toBe(WOODPILE);
  });
  it('fills only the hooks there are and the bag you have', () => {
    const g = newGarden(), s = g.smoke; g.hunt.cuts.meat = 20; expect(hangUp(g)).toBe(HANGERS); expect(g.hunt.cuts.meat).toBe(20 - HANGERS); expect(hangUp(g)).toBe(0);
    for (const h of s.hooks) h!.done = SMOKING; s.bag.jerky = SMOKE_BAG - 5; expect(takeSmoked(s)).toBe(5); expect(bagged(s)).toBe(SMOKE_BAG); expect(hanging(s).all).toBe(HANGERS - 5);
  });
  it('can be run by somebody you pay once, who leaves alone what you say', () => {
    const poor = newGarden(); poor.stand.cash = SMOKERY.fee - 1; expect(hire(SMOKERY, poor.smoke, poor.stand)).toBe(false);
    const g = staffed(); g.smoke.skip = ['belly']; g.stand.held = ['roast']; for (const f of SMOKABLE) g.kitchen.out[f] = 2; g.kitchen.out.backstrap = 2; const wood = g.smoke.wood;
    pass(g, 0.001); expect(g.kitchen.out).toMatchObject({ belly: 2, roast: 2, backstrap: 2, ribs: 0, pike: 0 }); expect(hanging(g.smoke).all).toBe(12);
    pass(g, 60); expect(g.smoke.wood).toBe(wood); expect(sum(g.smoke.made)).toBe(12); expect(g.kitchen.sold).toMatchObject({ belly: 2, bacon: 0, smokedribs: 2 }); expect(g.kitchen.out.roast).toBe(2); expect(smokeBusy(g)).toBe(false);
    g.smoke.works = false; g.kitchen.out.ribs = 1; g.stand.held = ['ribs']; pass(g, 9); expect(g.kitchen.out.ribs).toBe(1);
  });
  it('loses and makes nothing, whatever the steps, and works while you are away', () => {
    const run = (go: (g: Garden) => void) => { const g = staffed(); for (const f of SMOKABLE) g.kitchen.out[f] = 5; go(g); return g; };
    const long = run((g) => away(g, 300)), short = run((g) => { for (let i = 0; i < 6000; i++) away(g, 0.05); }), playing = run((g) => { for (let i = 0; i < 6000; i++) pass(g, 0.05); });
    for (const g of [long, short, playing]) { for (const f of SMOKABLE) expect(pieces(g, f)).toBe(5); expect(smokeBusy(g)).toBe(false); expect(sum(g.smoke.made)).toBeGreaterThanOrEqual(HANGERS); expect(g.stand.box).toBe(sales(g).earned); expect(Math.abs(g.stand.box - long.stand.box) / long.stand.box).toBeLessThan(0.05); }
    for (const h of [0, -3, NaN]) expect(run((g) => away(g, h)).kitchen.out.ribs).toBe(5);
  });
  it('by hand, one long wait and many short ones come to the same thing', () => {
    const run = (n: number) => { const g = newGarden(); g.hunt.cuts.chop = 3; hangUp(g); stoke(g.smoke); stoke(g.smoke); for (let i = 0; i < n; i++) pass(g, 1.5 / n); return g.smoke; };
    const a = run(1), b = run(1000); expect(a.fire).toBeCloseTo(b.fire); expect(a.hooks[2]!.done).toBeCloseTo(b.hooks[2]!.done);
  });
});

describe('the smokehouse on the phone', () => {
  it('marks its own app when it needs you, and says why', () => {
    const g = newGarden(), s = g.smoke; g.hunt.hunter.jobs.deer = true; g.hand.jobs.plant = true; expect(dots(notes(g)).size).toBe(0);
    g.hunt.cuts.ribs = 2; hangUp(g); expect(nextUp(notes(g))).toMatchObject({ app: 'smoke', title: 'The smokehouse fire is out', detail: 'Put wood in the firebox.' }); s.wood = 0; expect(nextUp(notes(g)).detail).toContain('Split');
    s.fire = FIREBOX; expect(dots(notes(g)).size).toBe(0); pass(g, SMOKING); expect(nextUp(notes(g))).toMatchObject({ app: 'smoke', title: '2 smoked things are ready' });
    takeSmoked(s); expect(nextUp(notes(g))).toMatchObject({ app: 'supply', title: 'You are carrying 2 things to sell' }); handOver(g); pass(g, 1); expect(dots(notes(g))).toEqual(new Set());
    expect(supplyLine(g).lines.find((l) => l.id === 'smokedribs')).toMatchObject({ made: 2, sold: 2, earned: 2 * FOOD.smokedribs.price });
  });
  it('is quiet when somebody runs it', () => { const g = staffed(); g.kitchen.out.ribs = 3; pass(g, 0.1); expect(supplyLine(g).stops.map((s) => s.id)).toEqual(['woods', 'butcher', 'racks', 'smoke', 'market']); expect(supplyLine(g).stops[3].tone).toBe('going'); expect(dots(notes(g)).has('smoke')).toBe(false); });
});

describe('saves with the smokehouse', () => {
  it('keeps everything in it', () => { const g = staffed(); g.smoke.skip = ['pike']; g.smoke.bag.bacon = 3; g.hunt.cuts.chop = 4; hangUp(g); pass(g, 1.25); const file = again(g), back = unpack(file); expect(file.version).toBe(VERSION); expect(back.smoke).toEqual(g.smoke); expect(again(back)).toEqual(file); });
  it('opens an older save with a new smokehouse and nothing lost', () => {
    const g = newGarden(); g.stand.cash = 88; g.kitchen.out.chop = 6; g.kitchen.sold.steak = 2; const { smoke: _, ...file } = again(g); for (const id of SMOKED) { delete (file.kitchen.out as Partial<typeof file.kitchen.out>)[id]; delete (file.kitchen.sold as Partial<typeof file.kitchen.sold>)[id]; }
    expect(unpack({ ...file, version: 12 } as SaveFile)).toEqual(g);
  });
  it('shrugs off a damaged one', () => {
    const file = again(newGarden()) as unknown as Record<string, unknown>; file.smoke = { wood: -4, fire: 'x', hooks: [{ what: 'shoe', done: 1 }, { what: 'pike', done: 99 }, 7], bag: 5, works: true, skip: 'pike' };
    const { smoke: s } = unpack(file as unknown as SaveFile); expect([s.wood, s.fire, s.works, s.skip]).toEqual([0, 0, false, []]); expect(s.hooks.slice(0, 3)).toEqual([null, { what: 'pike', done: SMOKING }, null]); expect(s.hooks.length).toBe(HANGERS);
  });
});

describe('looking at things', () => { it('finds a box ahead, and not one behind or too far off', () => { const eye = { x: 0, y: 1.6, z: 0 }, ahead = { x: 0, y: 0, z: -1 }; expect(boxAhead(eye, ahead, 3, 0, 1.5, -2, 1, 1, 1)).toBeCloseTo(1.5); expect(boxAhead(eye, ahead, 1, 0, 1.5, -2, 1, 1, 1)).toBeNull(); expect(boxAhead(eye, ahead, 3, 0, 1.5, 2, 1, 1, 1)).toBeNull(); expect(boxAhead(eye, ahead, 3, 2, 1.5, -2, 1, 1, 1)).toBeNull(); }); });

import { describe, expect, it } from 'vitest';
import { KINDS, NATURE, type Kind } from '../src/animals/kinds';
import { BUTCHERY, DRYING, HOOKS, PARTS, busy, cutUp, cutsReady, drop, hang, isDry, nextPart, passButcher, takeDown } from '../src/farm/butcher';
import { carrying, handOver } from '../src/farm/clerk';
import { away, newGarden, pass, type Garden } from '../src/farm/garden';
import { SPARE, noFurs } from '../src/farm/hunt';
import { BOWLS, COOK, CUT_IDS, DRIED, FOOD, GRILLS, GRILLABLE, RAW, STEW, kitchenWork, ladle, lay, missingStew, nextToGrill, startStew, takeOff, workKitchen, type CutId } from '../src/farm/kitchen';
import { onYou, putOut } from '../src/farm/market';
import { VERSION, pack, unpack, type SaveFile } from '../src/farm/save';
import { PRICE } from '../src/farm/stand';
import { begin, hire, sum } from '../src/farm/supply';
import { supplyLine } from '../src/farm/supplyLine';

const NOW = new Date('2026-12-26T12:00:00Z'), again = (g: Garden) => JSON.parse(JSON.stringify(pack(g, NOW))) as SaveFile;
const worth = (k: Kind) => BUTCHERY.steps[k].reduce((n, p) => n + (p === 'hide' ? NATURE[k].price : p === 'fat' || p === 'bones' ? 0 : FOOD[p].price), 0);
const staffed = () => { const g = newGarden(); g.stand.cash = 500; hire(BUTCHERY, g.butcher, g.stand); return g; };

describe('the butcher shop', () => {
  it('takes an animal apart a step at a time: the hide first, and every cut once', () => {
    const g = newGarden(); g.hunt.game = { deer: 1, rabbit: 0, boar: 0, bear: 0 };
    expect(drop(g, g.hunt.game)).toBe(1); expect(g.hunt.game).toEqual(noFurs()); expect(begin(g.butcher)).toBe('deer'); expect(nextPart(g.butcher)).toEqual({ part: 'hide', step: 0, of: BUTCHERY.steps.deer.length });
    expect(cutUp(g, 0.6).came).toEqual([]); expect(cutUp(g, 0.6).came).toEqual([{ part: 'hide', kind: 'deer' }]); expect(g.hunt.furs.deer).toBe(1);
    let n = 1; for (let i = 0; i < 400; i++) n += cutUp(g, 0.1).came.length;
    expect(n).toBe(BUTCHERY.steps.deer.length); expect(g.butcher.on).toBeNull(); expect(g.butcher.used.deer).toBe(1);
    expect(g.butcher.out).toMatchObject({ hide: 0, backstrap: 2, roast: 2, meat: 2, ground: 2, fat: 1, bones: 1, chop: 0 });
    expect(cutUp(g, 5)).toEqual({ came: [], left: 5 });
  });
  it('makes different cuts at different prices, and an animal is worth more cut up than it was as plain meat', () => {
    expect(new Set(KINDS.flatMap((k) => BUTCHERY.steps[k])).size).toBe(PARTS.length);
    expect(new Set(CUT_IDS.map((c) => FOOD[c].price)).size).toBeGreaterThan(5);
    for (const k of KINDS) expect(worth(k)).toBeGreaterThan(NATURE[k].meat * 5 + NATURE[k].price);
    for (const k of KINDS) expect(FOOD[RAW[k]].price).toBe(NATURE[k].price);
  });
  it('dries hides for twice the money, and loses none', () => {
    const g = newGarden(); g.hunt.furs = { deer: 5, rabbit: 4, boar: 0, bear: 0 };
    while (hang(g)); expect(g.butcher.rack.filter(Boolean).length).toBe(HOOKS); expect(sum(g.hunt.furs)).toBe(3);
    pass(g, DRYING / 2); expect(takeDown(g, () => {})).toBe(0); pass(g, DRYING); expect(g.butcher.rack.every(isDry)).toBe(true);
    const got = noFurs(); expect(takeDown(g, (k) => { got[k]++; })).toBe(HOOKS); expect(sum(got) + sum(g.hunt.furs)).toBe(9); expect(g.butcher.rack.every((h) => h === null)).toBe(true);
    for (const k of KINDS) expect(FOOD[DRIED[k]].price).toBe(2 * FOOD[RAW[k]].price);
    g.hunt.furs = { deer: SPARE, rabbit: 0, boar: 0, bear: 0 }; expect(hang(g, SPARE)).toBeNull();
  });
  it('can be run by somebody you pay once, and costs nothing you do not have', () => {
    const g = newGarden(); g.stand.cash = BUTCHERY.fee - 1;
    expect(hire(BUTCHERY, g.butcher, g.stand)).toBe(false); expect(g.stand.cash).toBe(BUTCHERY.fee - 1);
    g.stand.cash += 11; expect(hire(BUTCHERY, g.butcher, g.stand)).toBe(true); expect(hire(BUTCHERY, g.butcher, g.stand)).toBe(false); expect(g.stand.cash).toBe(10);
    g.butcher.in.deer = 3; for (let i = 0; i < 4000; i++) passButcher(g, 0.001);
    expect(g.butcher.used.deer).toBe(3); expect(cutsReady(g.butcher)).toBe(0); expect(g.kitchen.out).toMatchObject({ backstrap: 6, roast: 6, meat: 6, ground: 6 }); expect(g.hunt.furs.deer).toBe(3); expect(g.butcher.out).toMatchObject({ bones: 3, fat: 3 });
    g.hunt.furs.deer = SPARE + 2; passButcher(g, 0.01); expect(g.hunt.furs.deer).toBe(SPARE); passButcher(g, DRYING); passButcher(g, 0.01); expect(g.kitchen.out.drydeer).toBe(2);
    g.butcher.works = false; g.butcher.in.boar = 1; passButcher(g, 5); expect(g.butcher.in.boar).toBe(1);
  });
  it('one long wait makes and earns the same as many short ones, and nothing sells before it was cut', () => {
    const run = (go: (g: Garden) => void) => { const g = staffed(); g.butcher.in = { deer: 12, rabbit: 5, boar: 9, bear: 0 }; go(g); return g; };
    const a = run((g) => away(g, 200)), b = run((g) => { for (let i = 0; i < 20_000; i++) away(g, 0.01); });
    for (const g of [a, b]) { expect(sum(g.butcher.used)).toBe(26); expect(CUT_IDS.every((c) => g.kitchen.sold[c] === g.butcher.made[c] && !g.kitchen.out[c])).toBe(true); expect(busy(g)).toBe(false); }
    expect(a.stand.box).toBe(b.stand.box); expect(a.butcher.made).toEqual(b.butcher.made);
    const short = run((g) => away(g, 1)); expect(short.kitchen.sold.backstrap).toBeLessThanOrEqual(short.butcher.made.backstrap); expect(sum(short.butcher.used)).toBeLessThan(4);
    for (const h of [0, -5, NaN]) { const g = run((q) => away(q, h)); expect(g.stand.box).toBe(0); expect(g.butcher.in.deer).toBe(12); }
  });
});

describe('cooking the cuts', () => {
  it('each meal needs its own cut and earns about twice as much', () => {
    for (const c of ['backstrap', 'ribs', 'ground'] as const) {
      const g = newGarden(); g.hunt.cuts[c] = 1; expect(nextToGrill(g)).toBe(c); expect(lay(g, 'fish')).toBe(true); expect(lay(g, 'fish')).toBe(false); expect(g.hunt.cuts[c]).toBe(0);
      pass(g, COOK); expect(takeOff(g)).toBe(1); expect(g.kitchen.out[GRILLS[c]]).toBe(1); expect(FOOD[GRILLS[c]].price).toBe(2 * FOOD[c].price);
    }
    const parts = STEW.meat * FOOD.meat.price + Object.entries(STEW.crops).reduce((n, [c, k]) => n + PRICE[c as 'corn'] * k!, 0);
    expect(FOOD.stew.price * BOWLS).toBe(2 * parts);
  });
  it('grills what you brought first, then evens out the dishes', () => {
    const g = newGarden(); g.kitchen.out.ribs = 9; g.kitchen.out.ground = 9; g.kitchen.out.backstrap = 9; g.hunt.cuts.ground = 1;
    for (let i = 0; i < 3; i++) lay(g, 'fish');
    expect(g.kitchen.grill.slice(6).map((s) => s?.what).sort()).toEqual(['burger', 'ribplate', 'steak']); expect(g.kitchen.grill[6]?.what).toBe('burger'); expect(g.hunt.cuts.ground).toBe(0); expect(g.kitchen.out.ground).toBe(9);
  });
  it('makes stew from stew meat and vegetables, two bowls to a pot', () => {
    const g = newGarden(); expect(missingStew(g)).toEqual(['meat', 'potato', 'carrot', 'onion']); expect(startStew(g)).toBe(false);
    g.hunt.cuts.meat = 1; g.kitchen.out.meat = 4; Object.assign(g.basket, { potato: 2, carrot: 1 }); g.stand.shelf.onion = 1; g.stand.held = ['meat'];
    expect(startStew(g)).toBe(true); expect(startStew(g)).toBe(false); expect([g.hunt.cuts.meat, g.kitchen.out.meat, g.basket.potato, g.stand.shelf.onion]).toEqual([0, 3, 0, 0]);
    expect(ladle(g.kitchen)).toBe(0); g.kitchen.pot!.done = COOK; expect(ladle(g.kitchen)).toBe(BOWLS); expect(g.kitchen.pot).toBeNull(); expect(g.kitchen.out.stew).toBe(BOWLS);
  });
  it('the farmhand cooks them too, but leaves some cuts to sell raw and none of yours', () => {
    const g = newGarden(); g.hunt.cuts.ribs = 5; for (const c of ['backstrap', 'ribs', 'ground', 'meat'] as CutId[]) g.kitchen.out[c] = 10;
    expect(kitchenWork(g)).toEqual({ off: 0, on: 0, salads: 0 }); g.kitchen.out.ribs = 12; Object.assign(g.stand.shelf, { potato: 30, carrot: 30, onion: 30 }); g.kitchen.out.meat = 20;
    expect(workKitchen(g)).toBe(true); expect(g.kitchen.out.ribs).toBe(10); expect(g.kitchen.pot).not.toBeNull(); expect(g.hunt.cuts.ribs).toBe(5);
    expect(GRILLABLE.every((f) => f in FOOD)).toBe(true);
  });
});

describe('selling hides', () => {
  it('the store worker takes dried hides and spare raw ones, but keeps enough for clothes', () => {
    const g = newGarden(); g.hunt.furs = { deer: SPARE + 3, rabbit: 2, boar: 0, bear: 0 }; g.hunt.dry.boar = 4;
    expect(carrying(g)).toBe(7); expect(handOver(g).goods).toBe(7); expect(g.hunt.furs).toEqual({ deer: SPARE, rabbit: 2, boar: 0, bear: 0 }); expect(g.kitchen.out).toMatchObject({ deerhide: 3, dryboar: 4 });
    expect(putOut(g, 'rabbitfur')).toBe(2); expect(onYou(g, 'rabbitfur')).toBe(0); // by hand you can sell the lot
  });
});

describe('the supply line page', () => {
  it('says the one thing to do next, all the way down the line', () => {
    const g = newGarden(), next = () => supplyLine(g).next;
    expect(next()).toMatchObject({ tone: 'wait', action: 'hunter' });
    g.hunt.game.deer = 1; expect(next().detail).toContain('rail');
    drop(g, g.hunt.game); expect(next()).toMatchObject({ tone: 'stuck', title: '1 animal waiting to be cut', action: 'hire' });
    while (cutUp(g, 1).came.length); expect(next().title).toContain('cuts waiting');
    for (const c of CUT_IDS) { g.hunt.cuts[c] = g.butcher.out[c]; g.butcher.out[c] = 0; } expect(next().title).toContain('8 things to sell');
    handOver(g); g.hunt.hunter.jobs.deer = true; expect(next().tone).toBe('going');
    pass(g, 5); const s = supplyLine(g); expect(s).toMatchObject({ used: 1, sold: 8, earned: 58, saved: [['Bones', 1], ['Fat', 1]] }); expect(s.earned).toBe(g.stand.box); expect(s.lines.find((l) => l.id === 'backstrap')).toEqual({ id: 'backstrap', name: 'backstrap', made: 2, here: 0, sold: 2, earned: 24 });
  });
  it('is happy when the hunter and the butcher run it', () => {
    const g = staffed(); g.hunt.hunter.jobs.boar = true; g.butcher.in.boar = 2; pass(g, 0.2);
    expect(supplyLine(g).next).toMatchObject({ tone: 'going', detail: 'This line is running without you.' });
    g.stand.held = ['chop']; pass(g, 1); expect(supplyLine(g).stops.find((s) => s.id === 'market')!.tone).toBe('wait');
  });
});

describe('saves with the butcher shop', () => {
  it('keeps everything in it', () => {
    const g = staffed(); g.butcher.in.boar = 2; g.butcher.in.deer = 1; pass(g, 0.33); g.hunt.furs.deer = 3; hang(g); pass(g, 0.1); g.hunt.cuts.chop = 4; g.kitchen.pot = { done: 0.2 };
    const file = again(g), back = unpack(file); expect(again(back)).toEqual(file); expect(back.hunt).toEqual(g.hunt); expect(back.butcher).toMatchObject({ on: g.butcher.on, step: g.butcher.step, in: g.butcher.in, out: g.butcher.out, made: g.butcher.made, hired: true, works: true }); expect(back.kitchen.out).toEqual(g.kitchen.out);
  });
  it('opens an older save with every piece of meat and every fur still there', () => {
    const g = newGarden(); g.stand.cash = 77; const file = again(g) as unknown as Record<string, any>;
    delete file.butcher; delete file.kitchen.pot; delete file.kitchen.sold; file.version = 10; file.kitchen.out = { meat: 6, steak: 2 }; file.kitchen.since = {}; file.stand.held = ['meat'];
    file.hunt = { meat: 7, furs: { deer: 2, rabbit: 0, boar: 1 }, made: ['hat'], wear: ['hat'], hunter: { jobs: { deer: true, rabbit: false, boar: false, sell: true }, meat: 5, furs: { deer: 1, rabbit: 0, boar: 0 } } };
    const old = unpack(file as unknown as SaveFile);
    expect(old.hunt.cuts.meat).toBe(7); expect(old.kitchen.out).toMatchObject({ meat: 11, steak: 2, backstrap: 0 }); expect(old.hunt.furs).toEqual({ deer: 3, rabbit: 0, boar: 1, bear: 0 });
    expect(old.hunt.hunter).toEqual({ jobs: { deer: true, rabbit: false, boar: false, sell: true }, game: noFurs() }); expect(old.hunt.made).toEqual(['hat']); expect(old.stand).toMatchObject({ cash: 77, held: ['meat'] }); expect(old.butcher).toEqual(newGarden().butcher);
    expect(again(old).version).toBe(VERSION);
  });
  it('shrugs off a damaged one', () => {
    const file = again(staffed()) as unknown as Record<string, any>;
    file.butcher = { in: { deer: -4, wolf: 9 }, on: 'wolf', step: 99, rack: [{ kind: 'deer', done: 'x' }, 5, { kind: 'cat' }], works: true };
    const g = unpack(file as unknown as SaveFile); expect(g.butcher.in).toEqual(noFurs()); expect(g.butcher.on).toBeNull(); expect(g.butcher.works).toBe(false); expect(g.butcher.rack).toEqual([{ kind: 'deer', done: 0 }, null, null, null, null, null]);
    for (const k of KINDS) { file.butcher = { on: k, step: 99, hired: true }; const h = unpack(file as unknown as SaveFile); pass(h, 1); expect(h.butcher.on).toBeNull(); }
  });
});

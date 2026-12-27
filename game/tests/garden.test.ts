import { placeBarrel, placeBox } from '../src/farm/planters';
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { BASKET, DRY_HOURS, MOST_BEDS, POUR_SECONDS, SPOTS, carried, dig, middleOf, newGarden, pass, pick, plant, ripeCount, ripeness, sizeOf, squareAt, water, type Garden } from '../src/farm/garden';
import { VERSION, loadFarm, pack, saveFarm, unpack, type SaveFile } from '../src/farm/save';

const start = (): Garden => { const g = newGarden(); dig(g, 3, -4); plant(g, 3, -4, 'tomato'); return g; };
const bed = (g: Garden) => g.beds.get('3,-4')!;
/** Keep it watered for this many hours. */
const tend = (g: Garden, hours: number) => { for (let h = 0; h < hours; h += 0.5) { water(g, 3, -4, 9); pass(g, 0.5); } };

describe('the garden', () => {
  it('digs a square once, and plants one thing in it', () => {
    const g = newGarden();
    expect(plant(g, 0, 0, 'tomato')).toBe(false);
    expect(dig(g, 0, 0)).toBe(true);
    expect(dig(g, 0, 0)).toBe(false);
    expect(plant(g, 0, 0, 'tomato')).toBe(true);
    expect(plant(g, 0, 0, 'tomato')).toBe(false);
    for (let i = 1; i < MOST_BEDS + 5; i++) dig(g, i, 0);
    expect(g.beds.size).toBe(MOST_BEDS);
  });
  it('finds the square you point at', () => {
    for (const q of [{ x: -240, z: -121 }, { x: 0, z: 0 }]) { const m = middleOf(q); for (const [dx, dz] of [[0, 0], [0.49, 0.49], [-0.49, -0.49]]) expect(squareAt(m.x + dx, m.z + dz)).toEqual(q); }
  });
  it('soaks in about a second and dries over 11 hours', () => {
    const g = start();
    water(g, 3, -4, POUR_SECONDS / 2);
    expect(bed(g).wet).toBeCloseTo(0.5);
    water(g, 3, -4, 5);
    expect(bed(g).wet).toBe(1);
    pass(g, DRY_HOURS - 0.1);
    expect(bed(g).wet).toBeGreaterThan(0);
    pass(g, 0.2);
    expect(bed(g).wet).toBe(0);
  });
  it('only waits when dry: it never dies and never shrinks', () => {
    const g = start();
    pass(g, 500);
    expect(bed(g).plant!.grown).toBe(0);
    water(g, 3, -4, 9);
    pass(g, 500);
    expect(bed(g).plant!.grown).toBeCloseTo(DRY_HOURS);
  });
  it('comes to the same thing in one long step or many short ones', () => {
    const a = start(), b = start();
    for (const g of [a, b]) water(g, 3, -4, 9);
    pass(a, 14);
    for (let i = 0; i < 1400; i++) pass(b, 0.01);
    expect(bed(b).plant!.grown).toBeCloseTo(bed(a).plant!.grown, 6);
    expect(b.hours).toBeCloseTo(a.hours, 6);
  });
  it('ripens from 12 to 18 damp hours after planting', () => {
    const g = start();
    tend(g, 12);
    expect(sizeOf(bed(g).plant!)).toBe(1);
    expect(ripeCount(bed(g).plant!)).toBe(0);
    tend(g, 1.5);
    expect(ripeCount(bed(g).plant!)).toBeGreaterThan(0);
    tend(g, 4.5);
    expect(ripeCount(bed(g).plant!)).toBe(SPOTS);
  });
  it('gives one tomato for one pick, and grows another in its place', () => {
    const g = start(), p = bed(g).plant!;
    expect(pick(g, 3, -4, 0)).toBe(false);
    tend(g, 18);
    expect(pick(g, 3, -4, 0)).toBe(true);
    expect(pick(g, 3, -4, 0)).toBe(false);
    expect(pick(g, 3, -4, SPOTS)).toBe(false);
    expect(ripeness(p, 0)).toBe(0);
    expect([ripeCount(p), carried(g)]).toEqual([SPOTS - 1, 1]);
    tend(g, 7);
    expect(ripeCount(p)).toBe(SPOTS);
  });
  it('stops at a full basket and leaves the rest on the vine', () => {
    const g = start();
    g.basket.tomato = BASKET - 1;
    tend(g, 18);
    expect(pick(g, 3, -4, 1)).toBe(true);
    expect(pick(g, 3, -4, 2)).toBe(false);
    expect([carried(g), ripeCount(bed(g).plant!)]).toEqual([BASKET, SPOTS - 1]);
  });
});

describe('corn', () => {
  it('grows six ears in 14 to 16 damp hours, gives one harvest, and frees its bed', () => {
    const g = newGarden(); dig(g, 3, -4); plant(g, 3, -4, 'corn');
    const p = bed(g).plant!;
    tend(g, 13);
    expect([sizeOf(p), ripeCount(p)]).toEqual([1, 0]);
    tend(g, 3);
    expect(ripeCount(p)).toBe(6);
    for (let i = 0; i < 6; i++) { expect(bed(g).plant).toBe(p); expect(pick(g, 3, -4, i)).toBe(true); expect(pick(g, 3, -4, i)).toBe(false); }
    expect(g.basket).toMatchObject({ tomato: 0, corn: 6 });
    expect(bed(g).plant).toBeNull();
    expect(plant(g, 3, -4, 'corn')).toBe(true);
  });
  it('shares the basket with the tomatoes', () => {
    const g = newGarden(); dig(g, 3, -4); plant(g, 3, -4, 'corn'); tend(g, 16);
    g.basket.tomato = BASKET - 1;
    expect([pick(g, 3, -4, 0), pick(g, 3, -4, 1), carried(g)]).toEqual([true, false, BASKET]);
  });
  it('is saved half picked, and comes back the same', () => {
    const g = newGarden(); dig(g, 3, -4); plant(g, 3, -4, 'corn'); tend(g, 16); pick(g, 3, -4, 2);
    const back = unpack(JSON.parse(JSON.stringify(pack(g, new Date()))));
    expect([ripeCount(bed(back).plant!), back.basket.corn, bed(back).plant!.crop]).toEqual([5, 1, 'corn']);
    tend(back, 50);
    expect(ripeCount(bed(back).plant!)).toBe(5);
  });
});

describe('carrots and potatoes', () => {
  for (const [crop, hours, many] of [['carrot', 9.6, 6], ['potato', 13.1, 10]] as const) it(`${crop}: ${many} from a bed, once, in open ground only, and saved half pulled`, () => {
    const g = newGarden(); dig(g, 3, -4); expect(plant(g, 3, -4, crop)).toBe(true);
    const b = bed(g), p = b.plant!;
    tend(g, hours - 3); expect(ripeCount(p)).toBe(0);
    tend(g, 3); expect(ripeCount(p)).toBe(many);
    expect(pick(g, 3, -4, 0)).toBe(true);
    const back = unpack(JSON.parse(JSON.stringify(pack(g, new Date()))));
    expect([back.basket[crop], ripeCount(bed(back).plant!)]).toEqual([1, many - 1]);
    for (let i = 1; i < many; i++) expect(pick(g, 3, -4, i)).toBe(true);
    expect([g.basket[crop], b.plant]).toEqual([many, null]);
    const box = newGarden(); placeBox(box, 1, 1); expect(plant(box, 1, 1, crop)).toBe(false);
  });
});

describe('onions, lettuce and strawberries', () => {
  for (const [crop, hours, many] of [['onion', 11.1, 6], ['lettuce', 7.1, 4]] as const) it(`${crop}: ${many} from a bed, once`, () => {
    const g = newGarden(); dig(g, 3, -4); expect(plant(g, 3, -4, crop)).toBe(true);
    tend(g, hours); expect(ripeCount(bed(g).plant!)).toBe(many);
    for (let i = 0; i < many; i++) expect(pick(g, 3, -4, i)).toBe(true);
    expect([g.basket[crop], bed(g).plant]).toEqual([many, null]);
  });
  it('strawberries keep coming', () => {
    const g = newGarden(); dig(g, 3, -4); plant(g, 3, -4, 'strawberry'); tend(g, 14.1);
    expect(ripeCount(bed(g).plant!)).toBe(15);
    pick(g, 3, -4, 0); expect(ripeCount(bed(g).plant!)).toBe(14); tend(g, 7.1); expect(ripeCount(bed(g).plant!)).toBe(15);
  });
  it('lettuce and strawberries grow in planters, onions do not, and a cut planter is free again', () => {
    const g = newGarden(); for (const x of [1, 2, 3]) placeBox(g, x, 1); placeBarrel(g, 4, 1);
    expect([plant(g, 1, 1, 'lettuce'), plant(g, 2, 1, 'strawberry'), plant(g, 3, 1, 'onion')]).toEqual([true, true, false]);
    pass(g, 30);
    const { crate } = g.barrels.get('4,1')!;
    expect(crate.lettuce).toBe(4); expect(crate.strawberry).toBeGreaterThan(15); expect(g.beds.get('1,1')!.plant).toBeNull();
  });
});

describe('the save', () => {
  it('brings the garden back just as it was', async () => {
    expect(await loadFarm()).toBeNull();
    const g = start();
    tend(g, 15.5);
    pick(g, 3, -4, 0);
    dig(g, 9, 9);
    await saveFarm(g);
    const back = (await loadFarm())!;
    expect(pack(back, new Date(0))).toEqual(pack(g, new Date(0)));
    expect(back.beds.get('3,-4')!.plant!.grown).toBeCloseTo(15.5);
  });
  it('still loads the very first format', () => { // do not edit this file: it stands for saves people already have
    const old = { version: 1, savedAt: '2026-12-26T12:00:00.000Z', hours: 20, basket: { tomato: 7 }, squares: { '0,0': { beds: [{ x: -250, z: -120, wet: 0.5, plant: { crop: 'tomato', planted: 2, grown: 13, set: [7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 11] } }, { x: -249, z: -120, wet: 0, plant: null }] } } };
    const g = unpack(old as unknown as SaveFile);
    expect([g.beds.size, g.basket.tomato, ripeCount(g.beds.get('-250,-120')!.plant!)]).toEqual([2, 7, 2]);
  });
  it('refuses a save from a newer game, and mends odd numbers', () => {
    expect(() => unpack({ ...pack(start(), new Date()), version: VERSION + 1 })).toThrow(/newer/);
    const f = pack(start(), new Date());
    f.squares['0,0'].beds[0].wet = NaN;
    f.basket.tomato = 1e6;
    const g = unpack(f);
    expect([bed(g).wet, g.basket.tomato]).toEqual([0, BASKET]);
  });
});

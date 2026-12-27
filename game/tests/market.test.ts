import { describe, expect, it } from 'vitest';
import { BASKET, newGarden, none, pass } from '../src/farm/garden';
import { PRODUCT_IDS, SECTIONS, inStock, onYou, priceOf, putOut, sectionAt, selling, setSelling, takeBack, trays } from '../src/farm/market';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { AISLE, CASH, HALF } from '../src/farm/stand';

const NOW = new Date('2026-12-26T12:00:00Z');
describe('the market', () => {
  it('has a place, a price and a tray for everything there is to sell, once each', () => {
    expect(SECTIONS.flatMap((s) => s.products).sort()).toEqual([...PRODUCT_IDS].sort());
    for (const s of SECTIONS) { const shown = new Set(trays(s).map((t) => t.id)); for (const p of s.products) { expect(shown.has(p)).toBe(true); expect(priceOf(p)).toBeGreaterThan(0); } }
  });
  it('fits inside its walls, with nothing in the way in and nothing overlapping', () => {
    for (const row of [SECTIONS.filter((s) => s.kind === 'fridge' || s.kind === 'shelf'), SECTIONS.filter((s) => s.kind === 'bins' || s.kind === 'counter')]) {
      const at = row.map((s) => [s.x - s.wide / 2, s.x + s.wide / 2]).sort((a, b) => a[0] - b[0]);
      expect(at[0][0]).toBeGreaterThanOrEqual(-HALF); expect(at[at.length - 1][1]).toBeLessThanOrEqual(HALF);
      for (let i = 1; i < at.length; i++) expect(at[i][0]).toBeGreaterThanOrEqual(at[i - 1][1] - 1e-9);
    }
    for (const s of SECTIONS) if (s.kind === 'bins' || s.kind === 'counter') { expect(Math.abs(s.x - AISLE) - s.wide / 2).toBeGreaterThan(0.95); expect(s.x + s.wide / 2).toBeLessThanOrEqual(CASH - 0.34); }
  });
  it('moves goods between you and the shelf without losing or making any', () => {
    const g = newGarden();
    g.basket.corn = 30; g.kitchen.fish.pike = 4; g.hunt.cuts.meat = 7; g.hunt.furs.deer = 2; g.hunt.dry.boar = 5; g.kitchen.out.salad = 3;
    for (const id of PRODUCT_IDS) {
      const all = inStock(g, id) + onYou(g, id);
      putOut(g, id); expect(onYou(g, id)).toBe(0); expect(inStock(g, id)).toBe(all);
      const got = takeBack(g, id, 3); expect(got).toBe(id === 'salad' ? 0 : Math.min(3, all)); expect(inStock(g, id) + onYou(g, id)).toBe(all);
    }
  });
  it('never gives you more than you can carry', () => {
    const g = newGarden(); g.stand.shelf.corn = 100; g.basket.tomato = BASKET - 2;
    expect(takeBack(g, 'corn', 10)).toBe(2); expect(takeBack(g, 'corn', 10)).toBe(0); expect(g.stand.shelf.corn).toBe(98);
  });
  it('sells by itself, but not what you hold back', () => {
    const g = newGarden(); g.stand.shelf = { ...none(), corn: 5, onion: 5 }; g.kitchen.out.meat = 5; g.kitchen.out.steak = 5;
    expect(PRODUCT_IDS.every((p) => selling(g, p))).toBe(true);
    setSelling(g, 'corn', false); setSelling(g, 'meat', false); setSelling(g, 'corn', false);
    pass(g, 2);
    expect([inStock(g, 'corn'), inStock(g, 'onion'), inStock(g, 'meat'), inStock(g, 'steak')]).toEqual([5, 0, 5, 0]);
    expect(g.stand.box).toBe(5 * priceOf('onion') + 5 * priceOf('steak'));
    setSelling(g, 'corn', true); pass(g, 2); expect(inStock(g, 'corn')).toBe(0);
  });
  it('remembers what you hold back, and a save from before the market sells everything', () => {
    const g = newGarden(); g.stand.shelf.corn = 12; g.stand.cash = 40; g.kitchen.out.meat = 6; setSelling(g, 'meat', false);
    const file = JSON.parse(JSON.stringify(pack(g, NOW))) as SaveFile;
    expect(unpack(file).stand.held).toEqual(['meat']);
    const { held, ...before } = file.stand; expect(held).toEqual(['meat']);
    const old = unpack({ ...file, version: 8, stand: before } as SaveFile);
    expect(old.stand).toMatchObject({ held: [], cash: 40, shelf: { corn: 12 } }); expect(old.kitchen.out.meat).toBe(6);
    expect(unpack({ ...file, stand: { ...file.stand, held: ['meat', 'gone'] as never } }).stand.held).toEqual(['meat']);
  });
  it('knows which section you are looking at', () => {
    const eye = { x: AISLE, y: 1.55, z: 2 }, to = (x: number, y: number, z: number) => { const d = [x - eye.x, y - eye.y, z - eye.z], l = Math.hypot(...d); return { x: d[0] / l, y: d[1] / l, z: d[2] / l }; };
    expect(sectionAt(eye, to(-3, 0.9, 0.3))?.id).toBe('veggies'); expect(sectionAt(eye, to(1.4, 0.9, 0.3))?.id).toBe('fruit'); expect(sectionAt(eye, to(3.3, 1, 0.3))?.id).toBe('hot');
    const inside = { ...eye, z: -0.6 }; expect(sectionAt(inside, { x: -0.35, y: -0.1, z: -0.93 })?.id).toBe('meat'); expect(sectionAt(inside, { x: 0.35, y: -0.1, z: -0.93 })?.id).toBe('fish'); expect(sectionAt({ ...eye, x: -3.9, z: -0.9 }, { x: 0, y: -0.2, z: -0.98 })?.id).toBe('hides');
    expect(sectionAt(eye, { x: 0, y: 0, z: 1 })).toBeNull(); expect(sectionAt({ ...eye, z: 9 }, { x: 0, y: 0, z: -1 })).toBeNull();
  });
});

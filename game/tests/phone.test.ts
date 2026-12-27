import { describe, expect, it } from 'vitest';
import { newGarden, pass, type Garden } from '../src/farm/garden';
import { PRODUCT_IDS, priceOf, sellFur } from '../src/farm/market';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { APPS, SUNRISE, SUNSET, WORTH_IT, clockText, dots, nextUp, notes, sales, weather } from '../src/phone/home';
import { ICONS } from '../src/phone/icons';

const bed = (g: Garden, wet: number, grown = 1) => { g.beds.set('1,2', { x: 1, z: 2, wet, plant: { crop: 'corn', planted: 0, grown, set: Array(15).fill(500) } }); };
const calm = { dirX: 1, dirZ: 0, strength: 0.5 };

describe('the phone', () => {
  it('has one app of each, each with its icon', () => {
    expect(new Set(APPS.map((a) => a.id)).size).toBe(APPS.length); expect(Object.keys(ICONS).sort()).toEqual(APPS.map((a) => a.id).sort());
  });
  it('on a new farm only has ideas, and marks no app', () => {
    const all = notes(newGarden()); expect(all.length).toBeGreaterThan(0); expect(all.every((n) => n.tone === 'wait')).toBe(true); expect(dots(all).size).toBe(0); expect(nextUp(all).app).toBe('jobs');
  });
  it('marks the app that needs you, and stops when somebody has the job', () => {
    const g = newGarden(); bed(g, 0); expect(dots(notes(g))).toEqual(new Set(['jobs'])); expect(nextUp(notes(g)).title).toBe('1 plant is dry');
    g.hand.jobs.water = true; expect(dots(notes(g)).size).toBe(0);
    g.stand.box = WORTH_IT; expect(dots(notes(g))).toEqual(new Set(['money'])); g.hand.jobs.stand = true; expect(dots(notes(g)).size).toBe(0);
    g.hunt.game.deer = 1; expect(nextUp(notes(g))).toMatchObject({ app: 'supply', tone: 'stuck' }); g.hunt.game.deer = 0;
    g.hunt.furs.rabbit = 4; expect(dots(notes(g))).toEqual(new Set(['clothes'])); g.hunt.made.push('hat'); expect(dots(notes(g)).size).toBe(0);
    g.hunt.hunter.jobs.deer = true; expect(nextUp(notes(g))).toMatchObject({ tone: 'going', title: 'All good' }); expect(nextUp(notes(g)).app).toBeUndefined();
  });
  it('counts every dollar that came in, crops and food and furs', () => {
    const g = newGarden(); g.stand.shelf.corn = 20; g.stand.shelf.tomato = 5; g.kitchen.out.steak = 3; g.hunt.furs.deer = 1;
    expect(sales(g)).toMatchObject({ earned: 0, lines: [], out: 28, worth: 20 * 2 + 5 + 3 * 24 }); pass(g, 50); sellFur(g, 'deer');
    const s = sales(g); expect(s.earned).toBe(g.stand.box + g.stand.cash); expect([s.sold, s.out]).toEqual([29, 0]);
    expect(s.lines.map((l) => l.id)).toEqual(['steak', 'corn', 'deerhide', 'tomato']);
    for (const l of s.lines) if (l.id !== 'silos' && l.id !== 'crates' && l.id !== 'hydro') expect(l.earned).toBe(l.sold * priceOf(l.id)); expect(PRODUCT_IDS.length).toBeGreaterThan(s.lines.length);
  });
  it('keeps the crops sold in the save, and an older save opens with none and nothing lost', () => {
    const g = newGarden(); g.stand.shelf.corn = 9; pass(g, 0.45); g.stand.since.corn = 0; const sold = g.stand.sold.corn; expect(sold).toBeGreaterThan(0);
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile; expect(unpack(file).stand).toEqual(g.stand);
    const { sold: _, ...stand } = file.stand, old = unpack({ ...file, version: 11, stand } as SaveFile);
    expect(old.stand.sold.corn).toBe(0); expect({ ...old.stand, sold: g.stand.sold }).toEqual(g.stand);
  });
  it('tells the time', () => { expect([0, 0.5, 9.25, 12, 13.5, 23.999, 24].map(clockText)).toEqual(['12:00 AM', '12:30 AM', '9:15 AM', '12:00 PM', '1:30 PM', '11:59 PM', '12:00 AM']); });
  it('knows the sky and which way the wind comes from', () => {
    expect(SUNRISE).toBeGreaterThan(3); expect(SUNRISE).toBeLessThan(5); expect(SUNRISE + SUNSET).toBeCloseTo(24, 1);
    expect(weather(12, calm)).toMatchObject({ day: true, sky: 'Clear and sunny', wind: 'Steady, from the west' }); expect(weather(24 * 3 + 1, calm).day).toBe(false);
    expect(weather(SUNSET - 2, calm).sun).toBe('Sunset in about 2 hours'); expect(weather(23, calm).sun).toMatch(/^Sunrise in about [56] hours$/);
    expect(weather(12, { dirX: 0, dirZ: 1, strength: 0.3 }).wind).toBe('Light, from the north'); expect(weather(12, { dirX: 1, dirZ: -1, strength: 0.65 }).wind).toBe('Strong, from the southwest');
  });
});

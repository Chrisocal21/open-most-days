import { describe, expect, it } from 'vitest';
import { Farmhand, Yard, type Self } from '../src/farm/farmhand';
import { STRIPS, stripBeds, stripOf } from '../src/farm/field';
import { CROP_IDS, dig, newGarden, pass, plant, total, type CropId, type Garden } from '../src/farm/garden';
import { GOOD_AT, JOBS, MATE_IDS, everyone, needs, type MateId } from '../src/farm/needs';
import { raise } from '../src/farm/base';
import { hirePerson, needsBed, roster } from '../src/farm/roster';
import { pack, unpack, type SaveFile } from '../src/farm/save';

/** Eli and the two you hire, all on the farm, sharing the machines. */
const crew = (g: Garden) => {
  const yard = new Yard(), eli = new Farmhand(g, () => {}, yard), self = (id: MateId): Self => ({ who: (f) => f.mates[id], from: { x: eli.x + 3, z: eli.z }, ...GOOD_AT[id] });
  for (const id of MATE_IDS) g.mates[id].hired = true;
  return [eli, ...MATE_IDS.map((id) => new Farmhand(g, () => {}, yard, self(id)))];
};
const play = (g: Garden, all: Farmhand[], minutes: number, each?: () => void) => { for (let i = 0; i < minutes * 1200; i++) { pass(g, 1 / 1200); for (const h of all) h.update(0.05); each?.(); } };
const sown = (crop: CropId, strips = STRIPS) => { const g = newGarden(); for (const z of strips) for (const s of stripBeds(z)) { dig(g, s.x, s.z); plant(g, s.x, s.z, crop); } return g; };

/** Beds dug by hand, away from the field and its sprinklers. */
const garden = (n: number) => { const g = newGarden(); for (let i = 0; i < n; i++) dig(g, -238 + (i % 12), -119 + Math.floor(i / 12)); expect(g.beds.size).toBe(n); return g; };

describe('Owen and Tess', () => {
  it('need the bunkhouse, then cost once', () => {
    const g = newGarden(); g.stand.cash = 1000;
    expect(needsBed(g, 'owen')).toBe(true); expect(hirePerson(g, 'owen')).toBe(false); expect(g.stand.cash).toBe(1000);
    g.built.push('bunkhouse'); expect(hirePerson(g, 'owen')).toBe(true); expect(g.stand.cash).toBe(700); expect(hirePerson(g, 'owen')).toBe(false);
    expect(hirePerson(g, 'tess')).toBe(true); expect(g.stand.cash).toBe(300);
    expect(roster(g, { farmhand: '' }).filter((p) => p.id === 'owen' || p.id === 'tess').map((p) => [p.hired, p.on])).toEqual([[true, false], [true, false]]);
  });
  it('are never at the same bed as anybody else, and get more watered than one alone', () => {
    const wet = (n: number) => {
      const g = garden(120), all = crew(g).slice(0, n); for (const b of g.beds.values()) { plant(g, b.x, b.z, 'potato'); b.wet = 0; }
      for (const w of [g.hand, g.mates.owen, g.mates.tess]) w.jobs.water = true;
      play(g, all, 1.5, () => { const at = all.filter((h) => h.move === 'water').map((h) => `${h.x.toFixed(1)},${h.z.toFixed(1)}`); expect(new Set(at).size).toBe(at.length); });
      return [...g.beds.values()].filter((b) => b.wet > 0).length;
    };
    const one = wet(1), three = wet(3); expect(one).toBeGreaterThan(5); expect(three).toBeGreaterThan(one * 2);
  });
  it('take turns with the machines, and lose nothing of the harvest', () => {
    const g = sown('corn'); for (const b of g.beds.values()) b.plant!.grown = 20;
    const due = needs(g).count.corn, all = crew(g); let drove = 0;
    for (const w of [g.hand, g.mates.owen, g.mates.tess]) w.jobs.harvest = true;
    play(g, all, 12, () => { const n = all.filter((h) => h.riding).length; if (n > 1) throw new Error('two in the cabs'); drove += n; });
    expect(drove).toBeGreaterThan(0);
    expect(g.stand.shelf.corn + g.stand.sold.corn).toBe(due);
  }, 60_000);
  it('do every job a farmhand has, whoever is asked, and split up so the small ones are not left for last', () => {
    const farm = () => { const g = sown('potato'); g.stand.cash = 1e6; for (const b of ['cover', 'storage', 'coop', 'bunkhouse'] as const) raise(g, b); for (const b of g.beds.values()) b.plant!.grown = 20; g.storage.loose.carrot = 4000; g.stand.shelf.corn = 60; g.stand.box = 50; g.coop.nests = 5; return g; };
    // one alone, with only the small jobs
    for (const id of MATE_IDS) {
      const g = farm(), all = crew(g).filter((_, i) => i === MATE_IDS.indexOf(id) + 1), did = new Set<string>(); for (const j of ['stand', 'pack', 'hens'] as const) g.mates[id].jobs[j] = true;
      play(g, all, 8, () => did.add(all[0].doing)); for (const t of ['Taking a truckload to the market', 'Packing crates', 'Looking after the hens', 'Fetching the cash from the stand']) expect([...did], id).toContain(t);
    }
    // all three on everything, with a field to bring in
    const g = farm(), all = crew(g), did = new Set<string>(); for (const w of [g.hand, g.mates.owen, g.mates.tess]) for (const j of JOBS) w.jobs[j] = true;
    play(g, all, 8, () => all.forEach((h) => did.add(h.doing)));
    for (const t of ['Taking a truckload to the market', 'Packing crates', 'Looking after the hens', 'Harvesting the field']) expect([...did]).toContain(t);
  }, 90_000);
  it('can plow and drive the truck at the same time, but never share one machine', () => {
    const g = newGarden(), all = crew(g); g.stand.cash = 1e6; raise(g, 'storage'); g.storage.loose.potato = 4000; g.hand.jobs.plow = true; g.mates.owen.jobs.stand = true; g.mates.tess.jobs.harvest = true; let both = 0;
    play(g, all, 4, () => { const out = all.filter((h) => h.riding); if (out.length > 1) both++; for (const [i, a] of out.entries()) for (const b of out.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 3) throw new Error('they ran into each other'); });
    expect(both).toBeGreaterThan(0); expect(g.stand.shelf.potato).toBeGreaterThan(100);
  }, 60_000);
  it('keep to their own strips of the field', () => {
    const g = sown('potato'), [, owen] = crew(g), left = () => STRIPS.map((_, i) => [...g.beds.values()].filter((b) => stripOf(b) === i && b.plant).length), full = left(); for (const b of g.beds.values()) b.plant!.grown = 20;
    g.mates.owen.jobs.pick = true; g.mates.owen.strips = STRIPS.map((_, i) => i === 1);
    expect(needs(g, g.mates.owen).ripe.every((b) => stripOf(b) === 1)).toBe(true); expect(needs(g).ripe.length).toBeGreaterThan(needs(g, g.mates.owen).ripe.length); expect(needs(g, g.mates.owen).ripe.length).toBeGreaterThan(0);
    play(g, [owen], 1.5); left().forEach((n, i) => (i === 1 ? expect(n).toBeLessThan(full[i]) : expect(n).toBe(full[i])));
  });
  it('are what they are said to be: Owen carries more, Tess plants faster', () => {
    const g = sown('potato', STRIPS.slice(0, 2)); for (const b of g.beds.values()) b.plant!.grown = 20;
    const [eli, owen, tess] = crew(g); let most = [0, 0]; g.hand.jobs.pick = g.mates.owen.jobs.pick = true;
    play(g, [eli, owen], 3, () => { most = [Math.max(most[0], total(g.hand.load)), Math.max(most[1], total(g.mates.owen.load))]; });
    expect(most).toEqual([40, 50]);
    const beds = (h: Farmhand, who: 'eli' | 'tess') => { const f = garden(120); f.mates.tess.hired = true; (who === 'eli' ? f.hand : f.mates.tess).jobs.plant = true; const w = new Farmhand(f, () => {}, new Yard(), who === 'eli' ? undefined : { who: (x) => x.mates.tess, ...GOOD_AT.tess }); play(f, [w], 1.5); return [...f.beds.values()].filter((b) => b.plant).length; };
    expect(beds(tess, 'tess')).toBeGreaterThan(beds(eli, 'eli'));
  });
  it('are saved with their jobs, baskets and strips, and an old save has Eli as he was', () => {
    const g = newGarden(), o = g.mates.owen; o.hired = true; o.jobs.water = true; o.load.corn = 48; o.strips[2] = false; g.hand.jobs.pick = true; g.hand.strips[0] = false;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))), back = unpack(file); expect(back.mates).toEqual(g.mates); expect(back.hand).toEqual(g.hand);
    const { mates: _, ...rest } = file, { strips: _s, ...hand } = rest.hand, old = unpack({ ...rest, version: 23, hand } as unknown as SaveFile);
    expect(old.mates).toEqual(newGarden().mates); expect(old.hand.jobs.pick).toBe(true); expect(old.hand.strips.every(Boolean)).toBe(true);
  });
  it('count for the notes: a job is taken care of if anybody has it', () => {
    const g = newGarden(); g.mates.tess.jobs.water = true; expect(everyone(g).jobs.water).toBe(false); g.mates.tess.hired = true; expect(everyone(g).jobs.water).toBe(true);
    for (const j of JOBS) if (j !== 'water') expect(everyone(g).jobs[j]).toBe(false); for (const c of CROP_IDS) expect(everyone(g).load[c]).toBe(0);
  });
});

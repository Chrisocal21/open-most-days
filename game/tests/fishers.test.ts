import { beforeAll, describe, expect, it } from 'vitest';
import type { Place } from '../src/animals/herds';
import { raise } from '../src/farm/base';
import { passSites, putDown } from '../src/farm/blueprint';
import { BANKS, COUNTER, Fisher, RANGE, REST, gateOf, tableOf, walkable, type FisherDid } from '../src/farm/fisher';
import { FISHES_WELL, caught, sellCatch, stacked } from '../src/farm/fishers';
import { ICE_HOLDS, TRAYS, clean, layOnIce } from '../src/farm/fishShed';
import { newGarden, type Garden } from '../src/farm/garden';
import { FILLETS, FISH } from '../src/farm/kitchen';
import { hirePerson } from '../src/farm/roster';
import { createRoutes, type Routes } from '../src/farm/route';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { generateValley } from '../src/land/valley/generate';
import { createValley } from '../src/land/valley/valley';
import { pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';

const GATE = gateOf(newGarden()), TABLE_AT = tableOf(newGarden());
let place: Place, routes: Routes, open: (x: number, z: number) => boolean;
beforeAll(() => {
  const land = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...createWorks(land).solids];
  place = { ...land, wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return null; } };
  open = walkable(place); routes = createRoutes(open, RANGE); routes.prepare(1e6);
});
const set = (shed = false) => {
  const g = newGarden(), did: FisherDid[] = []; g.stand.cash = 9000; raise(g, 'bunkhouse'); if (shed) raise(g, 'fishing'); hirePerson(g, 'earl');
  let n = 0; const rand = () => Math.abs(Math.sin(++n * 12.9898) * 43758.5453) % 1;
  return { g, did, work: g.fishers.earl, man: new Fisher(g, routes, (d) => did.push(d), { who: (q) => q.fishers.earl, ...FISHES_WELL.earl }, rand) };
};
const run = (man: Fisher, minutes: number, each?: () => void) => { for (let i = 0; i < minutes * 1200; i++) { man.update(0.05); each?.(); } };
/** Every fish there is, whole or cleaned. */
const all = (g: Garden) => { const s = g.fishShed, w = g.fishers.earl; return caught(w) + stacked(w) + Number(!!s.on) + FISH.reduce((n, f) => n + s.ice[f] + s.out[FILLETS[f]] + g.kitchen.out[f] + g.kitchen.out[FILLETS[f]], 0); };
const count = (did: FisherDid[], what: string) => did.filter((d) => d.what === what).length;

describe('Earl', () => {
  it('has dry places to stand, deep water in front of each, and a way between all of them', () => {
    for (const { at, bob } of BANKS) { expect(place.waterDepthAt(at.x, at.z)).toBe(0); expect(place.waterDepthAt(bob.x, bob.z)).toBeGreaterThan(0.4); expect(open(at.x, at.z), `${at.x}, ${at.z}`).toBe(true); }
    const ends = [REST, COUNTER, GATE, ...BANKS.map((b) => b.at)]; for (const a of ends) for (const b of ends) if (a !== b) expect(routes.route(a, b), `${a.x}, ${a.z} to ${b.x}, ${b.z}`).not.toBeNull();
    expect(place.wallPush(COUNTER.x, COUNTER.z, 0.3)).toBeNull();
  });
  it('fishes, sells full baskets, loses and doubles nothing, and never walks through water or a wall', () => {
    const { g, did, work, man } = set(); let most = 0;
    run(man, 30, () => { most = Math.max(most, caught(work)); expect(place.waterDepthAt(man.x, man.z)).toBeLessThan(0.1); expect(place.wallPush(man.x, man.z, 0.25)).toBeNull(); });
    expect(count(did, 'landed')).toBeGreaterThan(40); expect(all(g)).toBe(count(did, 'landed')); expect(most).toBe(FISHES_WELL.earl.holds); expect(count(did, 'sold')).toBeGreaterThan(3);
    expect(g.kitchen.out.bluegill + g.kitchen.out.pike).toBe(count(did, 'sold') * FISHES_WELL.earl.holds); expect(g.kitchen.out.pike).toBeGreaterThan(0);
  });
  it('cleans the catch at the shed, and sells only fillets', () => {
    const { g, did, work, man } = set(true); work.jobs.clean = true; run(man, 30);
    expect(all(g)).toBe(count(did, 'landed')); expect(g.kitchen.out.bluegillfillet + g.kitchen.out.pikefillet).toBeGreaterThan(20); expect(g.kitchen.out.bluegill + g.kitchen.out.pike).toBe(0);
  });
  it('cleans what you laid on ice, even a full chest, but never takes what is in your hands', () => {
    const { g, work, man } = set(true); Object.assign(work.jobs, { fish: false, clean: true });
    for (let i = 0; i < 3; i++) { g.kitchen.fish.pike = 20; layOnIce(g); } g.kitchen.fish.pike = 7; work.fish.bluegill = 12; expect(all(g)).toBe(ICE_HOLDS + 12);
    run(man, 25); expect(g.kitchen.out.pikefillet).toBe(ICE_HOLDS); expect(g.kitchen.out.bluegillfillet).toBe(12); expect(g.kitchen.fish.pike).toBe(7); expect(man.doing).toBe('Waiting for a job'); expect(Math.hypot(man.x - REST.x, man.z - REST.z)).toBeLessThan(0.1);
  });
  it('a chest full of trays does not stop the work', () => {
    const { g, work, man } = set(true); Object.assign(work.jobs, { fish: false, clean: true }); g.fishShed.out.bluegillfillet = ICE_HOLDS; work.fish.pike = 12;
    run(man, 20); expect(g.kitchen.out).toMatchObject({ bluegillfillet: ICE_HOLDS, pikefillet: 12 });
  });
  it('told to stop, brings in what is in the basket and goes home, wherever that finds him', () => {
    for (const minutes of [0.5, 2, 4, 5.4, 6, 7]) { const { g, did, work, man } = set(true); work.jobs.clean = true; run(man, minutes); work.jobs.fish = work.jobs.clean = false; run(man, 8); expect(caught(work) + stacked(work)).toBe(0); expect(all(g)).toBe(count(did, 'landed')); expect(Math.hypot(man.x - REST.x, man.z - REST.z)).toBeLessThan(0.1); }
  });
  it('finds the shed wherever you put it, and again when you move it', () => {
    const { g, work, man } = set(); g.stand.cash = 1000; Object.assign(work.jobs, { fish: false, clean: true });
    const own = createRoutes(walkable(place, g), RANGE), his = new Fisher(g, own, () => {}, { who: (q) => q.fishers.earl, ...FISHES_WELL.earl }); expect(man.doing).toBeTruthy();
    for (const [i, at] of [{ x: -160, z: -40, yaw: 0 }, { x: -172.5, z: -112, yaw: -Math.PI / 2 }].entries()) {
      expect(putDown(g, 'fishing', at)).toBe(true); expect(g.stand.cash).toBe(550); passSites(g, 9); own.forget(); own.prepare(1e6); his.moved();
      expect(own.route(REST, gateOf(g))).not.toBeNull(); g.fishShed.ice.pike = 3; let there = false;
      run(his, 5, () => { const t = tableOf(g); there ||= Math.hypot(his.x - t.x, his.z - t.z) < 0.1; }); expect(there, `place ${i}`).toBe(true); expect(g.kitchen.out.pikefillet).toBe(3 * (i + 1));
    }
  });
  it('can always get out of the shed again', () => { const { g, work, man } = set(true); Object.assign(work.jobs, { fish: false, clean: true }); g.fishShed.ice.pike = 5; let in_ = false; run(man, 3, () => { in_ ||= Math.hypot(man.x - TABLE_AT.x, man.z - TABLE_AT.z) < 0.1; }); expect(in_).toBe(true); expect(all(g)).toBe(5); });
  it('works at the table with you without making or losing a fish', () => {
    const { g, work, man } = set(true); Object.assign(work.jobs, { fish: false, clean: true }); g.fishShed.ice.bluegill = 30; g.kitchen.fish.pike = 9; let mine = 0;
    run(man, 6, () => { mine += clean(g, 0.02); }); expect(mine).toBeGreaterThan(0); expect(all(g) + g.kitchen.fish.pike).toBe(39);
  });
  it('is hired once, for $350, with a bed, and fishes right away', () => {
    const g = newGarden(); g.stand.cash = 400; expect(hirePerson(g, 'earl')).toBe(false); g.built.push('bunkhouse'); expect(hirePerson(g, 'earl')).toBe(true); expect(hirePerson(g, 'earl')).toBe(false); expect(g.stand.cash).toBe(50); expect(g.fishers.earl.jobs).toEqual({ fish: true, clean: false });
  });
  it('is kept in a save with the basket, an older save has nobody, and a bad one cannot make fish', () => {
    const { g, work } = set(); work.fish.pike = 3; work.trays.bluegillfillet = 4; work.jobs = { fish: false, clean: true };
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile; expect(unpack(file).fishers).toEqual(g.fishers);
    const { fishers: _, ...old } = file; expect(unpack({ ...old, version: 27 } as unknown as SaveFile).fishers).toEqual(newGarden().fishers); expect(unpack({ ...old, version: 27 } as unknown as SaveFile).stand.cash).toBe(g.stand.cash);
    const bad = unpack({ ...file, fishers: { earl: { hired: true, fish: { bluegill: 900, pike: 900 }, trays: { pikefillet: 900 } } } } as unknown as SaveFile).fishers.earl; expect(caught(bad)).toBe(FISHES_WELL.earl.holds); expect(stacked(bad)).toBe(TRAYS); expect(bad.jobs.fish).toBe(true);
  });
  it('sells it all in one go', () => { const { g, work } = set(); work.fish = { bluegill: 2, pike: 1 }; work.trays.pikefillet = 3; expect(sellCatch(g, work)).toBe(6); expect(g.kitchen.out).toMatchObject({ bluegill: 2, pike: 1, pikefillet: 3 }); expect(sellCatch(g, work)).toBe(0); });
});

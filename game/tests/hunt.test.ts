import { beforeAll, describe, expect, it } from 'vitest';
import { BACK, HERDS, Herds, type Place } from '../src/animals/herds';
import { KINDS, NATURE } from '../src/animals/kinds';
import { newGarden, pass } from '../src/farm/garden';
import { CLOTHES, GAME_BAG, GARMENTS, SPARE, deliver, heft, lacking, make, shoulder, wear, worn } from '../src/farm/hunt';
import { sellFur } from '../src/farm/market';
import { CAMP, GROUND, HAUL_WAY, Hunter, type HunterDid } from '../src/farm/hunter';
import { BUTCHERY } from '../src/farm/butcher';
import { hire } from '../src/farm/supply';
import { createRoutes } from '../src/farm/route';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { generateValley } from '../src/land/valley/generate';
import { createValley } from '../src/land/valley/valley';
import { pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';

let place: Place;
beforeAll(() => {
  const land = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...createWorks(land).solids];
  place = { ...land, wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return null; } };
});
const AWAY = { x: 700, z: 700 };

describe('hunting', () => {
  it('an arrow through the body counts, over the back does not', () => {
    const h = new Herds(place, 17, 2);
    for (const k of KINDS) {
      const a = h.animals.find((d) => d.kind === k)!, n = NATURE[k];
      a.down = 0;
      expect(h.hit(a.x, a.y + n.high * a.size, a.z)).toBe(a);
      expect(h.hit(a.x, a.y + n.high * a.size + n.thick + 0.3, a.z)).toBeNull();
    }
  });
  it('a dead one lies there, is not hit or scared again, and another comes back while you are away', () => {
    const h = new Herds(place, 17, 2), a = h.animals[0];
    h.kill(a); h.scare(a, 40);
    const at = { x: a.x, z: a.z };
    for (let i = 0; i < 30; i++) h.update(0.1, 17, a, null);
    expect(a.state).toBe('dead'); expect({ x: a.x, z: a.z }).toEqual(at); expect(h.hit(a.x, a.y + 0.8, a.z)).not.toBe(a);
    expect(h.animals.filter((d) => d.herd === a.herd && d !== a).some((d) => d.state === 'flee')).toBe(true);
    a.taken = true;
    const { cover } = HERDS[a.herd];
    for (let i = 0; i < BACK * 60 + 5; i++) h.update(1, 17, cover, null);
    expect(a.state).toBe('dead'); // not in front of you
    h.update(1, 17, AWAY, null);
    expect(a.state).not.toBe('dead'); expect(a.taken).toBe(false); expect(h.open(a.x, a.z)).toBe(true);
  });
  it('lets you carry whole animals, up to a weight', () => {
    const { hunt } = newGarden();
    for (let i = 0; i < 9; i++) shoulder(hunt, 'boar');
    expect(hunt.game.boar).toBe(GAME_BAG / NATURE.boar.meat); expect(heft(hunt.game)).toBe(GAME_BAG); expect(shoulder(hunt, 'rabbit')).toBe(false); expect(hunt.game.rabbit).toBe(0);
  });
  it('makes clothes from furs, once each, and they only help while worn', () => {
    const { hunt } = newGarden();
    expect(make(hunt, 'coat')).toBe(false);
    for (const g of GARMENTS.filter((c) => c !== 'suit')) { for (const k of KINDS) hunt.furs[k] += CLOTHES[g].needs[k] ?? 0; expect(lacking(hunt, g)).toEqual([]); expect(make(hunt, g)).toBe(true); expect(make(hunt, g)).toBe(false); }
    expect(hunt.furs).toEqual({ deer: 0, rabbit: 0, boar: 0, bear: 0 });
    const w = worn(hunt); expect(w.shows).toBeLessThan(1); expect(w.sounds).toBeLessThan(1); expect(w.draw).toBeLessThan(1);
    hunt.furs.bear = 2; expect(make(hunt, 'suit')).toBe(true); expect(hunt.wear).toEqual(['suit']); expect(worn(hunt).shows).toBeGreaterThan(1); // it goes over everything, and other animals run from it
    wear(hunt, 'hat', true); expect(hunt.wear).toEqual(['hat']); expect(hunt.made).toHaveLength(GARMENTS.length);
    for (const g of GARMENTS) wear(hunt, g, false);
    expect(worn(hunt)).toEqual({ shows: 1, sounds: 1, draw: 1 });
  });
  it('furs sell for cash', () => {
    const g = newGarden();
    g.hunt.furs.deer = 1; expect(sellFur(g, 'deer')).toBe(true); expect(sellFur(g, 'deer')).toBe(false); expect(g.stand.cash).toBe(NATURE.deer.price);
  });
  it('the hunter leaves the furs for you, and sells only the spare ones, only if told to', () => {
    const g = newGarden(), { hunter } = g.hunt;
    hunter.game = { deer: 2, rabbit: 1, boar: 0, bear: 0 }; g.hunt.furs.deer = 8;
    expect(deliver(g)).toBe(0); expect(g.butcher.in).toEqual({ deer: 2, rabbit: 1, boar: 0, bear: 0 }); expect(heft(hunter.game)).toBe(0); expect(g.hunt.furs.deer).toBe(8);
    hunter.jobs.sell = true; expect(deliver(g)).toBe(2); expect(g.hunt.furs.deer).toBe(SPARE); expect(g.stand.box).toBe(2 * NATURE.deer.price);
  });
  it('is saved, and an older save opens without it', () => {
    const g = newGarden();
    Object.assign(g.hunt, { game: { deer: 1, rabbit: 0, boar: 2, bear: 0 }, furs: { deer: 1, rabbit: 2, boar: 3, bear: 0 }, dry: { deer: 0, rabbit: 4, boar: 0, bear: 0 }, made: ['coat', 'hat'], wear: ['hat'] }); g.hunt.hunter.jobs.deer = true; g.hunt.hunter.game.deer = 1; g.hunt.cuts.ribs = 3;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile;
    expect(unpack(file).hunt).toEqual(g.hunt);
    const { hunt: _, ...old } = file;
    expect(unpack({ ...old, version: 7 } as SaveFile).hunt).toEqual(newGarden().hunt);
  });
});

describe('the hunter', () => {
  const set = (seed: number) => { const g = newGarden(), h = new Herds(place, 17, seed), did: HunterDid[] = [], man = new Hunter(g, h, createRoutes((x, z) => h.open(x, z), GROUND), (d) => did.push(d)); return { g, h, did, man }; };
  it('can walk from his camp to every herd he hunts, and to the butcher shop', () => {
    const { h, man } = set(1), routes = createRoutes((x, z) => h.open(x, z), GROUND);
    expect(h.open(CAMP.x, CAMP.z)).toBe(true);
    for (const n of ['Home garden', 'Home hay', 'Home rabbits', 'Home boar']) { const s = HERDS.find((q) => q.name === n)!; for (const p of [s.feed, s.cover]) if (routes.inside(p)) expect(routes.route(CAMP, p), n).not.toBeNull(); }
    for (const k of KINDS) if (k !== 'bear') expect(man.about(k), k).toBeGreaterThan(0);
    for (let i = 0; i + 1 < HAUL_WAY.length; i++) for (let t = 0; t <= 1; t += 0.02) { const a = HAUL_WAY[i], b = HAUL_WAY[i + 1], x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; expect(place.wallPush(x, z, 0.3), `${x}, ${z}`).toBeNull(); }
  });
  it('does nothing until he is told to', () => { const { man, did } = set(1); for (let i = 0; i < 2000; i++) man.update(0.05); expect(did).toEqual([]); expect(man.doing).toBe('Waiting for a job'); });
  it('hunts, skins and delivers on his own, never through a tree, and only what he was told to', () => {
    const { g, h, man, did } = set(4);
    g.hunt.hunter.jobs.deer = g.hunt.hunter.jobs.rabbit = true; g.stand.cash = 1000; expect(hire(BUTCHERY, g.butcher, g.stand)).toBe(true);
    let sold = 0, fastest = 0;
    for (let i = 0; i < 30 * 60 * 20; i++) {
      const x = man.x, z = man.z;
      pass(g, 1 / 1200); h.update(0.05, 17, AWAY, null); man.update(0.05);
      fastest = Math.max(fastest, Math.hypot(man.x - x, man.z - z) / 0.05); sold += g.stand.box; g.stand.box = 0;
    }
    const n = (w: string) => did.filter((d) => d.what === w).length;
    expect(n('delivered')).toBeGreaterThan(2); expect(n('skinned')).toBe(n('shot')); expect(sold).toBeGreaterThan(60); expect(fastest).toBeLessThan(4);
    expect(g.hunt.furs.deer).toBeGreaterThan(2); expect(g.hunt.furs.boar).toBe(0);
    console.info(`half an hour: ${n('shot')} shot, ${n('delivered')} trips, $${sold}`);
  });
  it('leaves an animal you skinned first, and goes home when told to stop', () => {
    const { g, h, man } = set(6);
    g.hunt.hunter.jobs.boar = true;
    for (let i = 0; i < 20000 && !man.doing.startsWith('Fetching'); i++) man.update(0.05);
    for (const a of h.animals) if (a.state === 'dead') a.taken = true;
    g.hunt.hunter.jobs.boar = false;
    for (let i = 0; i < 6000; i++) man.update(0.05);
    expect(heft(g.hunt.hunter.game)).toBe(0); expect(Math.hypot(man.x - CAMP.x, man.z - CAMP.z)).toBeLessThan(1); expect(man.doing).toBe('Waiting for a job');
  });
});

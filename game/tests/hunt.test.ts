import { beforeAll, describe, expect, it } from 'vitest';
import { BACK, HERDS, Herds, type Place } from '../src/animals/herds';
import { KINDS, NATURE } from '../src/animals/kinds';
import { newGarden, pass } from '../src/farm/garden';
import { CLOTHES, GAME_BAG, GARMENTS, HUNTER_IDS, HUNTS_WELL, HUNT_JOBS, SPARE, deliver, heft, lacking, make, shoulder, wear, worn } from '../src/farm/hunt';
import { sellFur } from '../src/farm/market';
import { CAMP, GROUND, HAUL_WAY, Hunter, SHED_GATE, SHED_IN, SHED_OUT, TO_TABLE, underShed, type HunterDid } from '../src/farm/hunter';
import { BUILDS, raise } from '../src/farm/base';
import { hunterCuts, uncut } from '../src/farm/huntShed';
import { CUT_IDS } from '../src/farm/kitchen';
import { sum } from '../src/farm/supply';
import { supplyLine } from '../src/farm/supplyLine';
import { BUTCHERY } from '../src/farm/butcher';
import { hire } from '../src/farm/supply';
import { createRoutes } from '../src/farm/route';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { hirePerson } from '../src/farm/roster';
import { MATES } from '../src/farm/cast';
import { generateValley } from '../src/land/valley/generate';
import { createValley } from '../src/land/valley/valley';
import { pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';
import { COOLER, RAIL, TABLE } from '../src/farm/cutPlace';
import { BLOCK, FIRE, MARKET_YARD, RACKS, SHOP, SHOP_YARD, SMOKE, SMOKE_YARD, STAND, TENDS } from '../src/farm/stand';

let place: Place;
beforeAll(() => {
  const land = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...createWorks(land).solids];
  place = { ...land, wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return null; } };
});
const AWAY = { x: 700, z: 700 };

describe('the butcher shop and the smokehouse', () => {
  it('stand apart from the market and each other, on level open ground, with no tree in the way', () => {
    for (const [a, b] of [[MARKET_YARD, SHOP_YARD], [SHOP_YARD, SMOKE_YARD]]) expect(b.x0 - a.x1).toBeGreaterThan(2); expect(SHOP.x - STAND.x).toBeGreaterThan(60);
    for (const y of [SHOP_YARD, SMOKE_YARD]) { const up: number[] = []; for (let x = y.x0; x <= y.x1; x += 0.8) for (let z = y.z0; z <= y.z1 - 1; z += 0.8) { up.push(place.heightAt(x, z)); expect(place.trunksNear(x, z, 0.5).length, `tree at ${x}, ${z}`).toBe(0); } expect(Math.max(...up) - Math.min(...up)).toBeLessThan(0.35); }
  });
  it('can be walked into from the highway, to everything you use there', () => {
    const walk = (way: [number, number][], p: { x: number; z: number }) => { for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.02) { const x = p.x + way[i - 1][0] + (way[i][0] - way[i - 1][0]) * t, z = p.z + way[i - 1][1] + (way[i][1] - way[i - 1][1]) * t; expect(place.wallPush(x, z, 0.3), `${x - p.x}, ${z - p.z}`).toBeNull(); } };
    const door = RAIL.x + 0.6; walk([[door, 6], [door, 0.4], [RAIL.x, RAIL.z + 0.9]], SHOP); walk([[door, 6], [door, 0.4], [TABLE.x, TABLE.z + 1], [COOLER.x, 0.2], [COOLER.x, COOLER.z + 0.9]], SHOP); for (const r of RACKS) walk([[r.x, 6], [r.x, r.z + 1.2]], SHOP);
    walk([[0, 6], [0, 0]], SMOKE); walk([[FIRE.x + 0.6, 6], [FIRE.x + 0.4, FIRE.z + 1.4]], SMOKE); walk([[BLOCK.x, 6], [BLOCK.x, BLOCK.z + 0.8]], SMOKE); walk([[BLOCK.x - 0.7, 0], [TENDS.x, TENDS.z]], SMOKE);
  });
});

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
  const set = (seed: number) => { const g = newGarden(), h = new Herds(place, 17, seed), did: HunterDid[] = [], man = new Hunter(g, h, createRoutes((x, z) => h.open(x, z) && !underShed(x, z), GROUND), (d) => did.push(d)); return { g, h, did, man }; };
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
      const x = man.x, z = man.z, cab = /^(Driving|Unloading)/.test(man.doing);
      pass(g, 1 / 1200); h.update(0.05, 17, AWAY, null); man.update(0.05);
      if (!cab && !man.riding) fastest = Math.max(fastest, Math.hypot(man.x - x, man.z - z) / 0.05); sold += g.stand.box; g.stand.box = 0;
    }
    const n = (w: string) => did.filter((d) => d.what === w).length;
    expect(n('delivered')).toBeGreaterThan(1); expect(n('loaded')).toBeGreaterThan(n('delivered')); expect(n('skinned')).toBe(n('shot')); expect(sold).toBeGreaterThan(60); expect(fastest).toBeLessThan(4);
    expect(g.hunt.furs.deer).toBeGreaterThan(2); expect(g.hunt.furs.boar).toBe(0);
    console.info(`half an hour: ${n('shot')} shot, ${n('delivered')} trips, $${sold}`);
  });
  const withShed = (seed: number) => { const s = set(seed); s.g.stand.cash = BUILDS.hunting.price + BUTCHERY.fee; expect(raise(s.g, 'hunting')).toBeTruthy(); return s; };
  it('can walk into your hunting shed and out again, clear of everything', () => {
    const { h } = set(1), routes = createRoutes((x, z) => h.open(x, z) && !underShed(x, z), GROUND), { walls, posts, thick, yaw } = BUILDS.hunting;
    const solid = [...walls!, ...posts.map((p) => ({ ...p, yaw, solid: { box: [-thick / 2, -thick / 2, thick / 2, thick / 2] as [number, number, number, number] } }))];
    const there = routes.route(CAMP, SHED_GATE), back = routes.route(SHED_GATE, CAMP); expect(there).not.toBeNull(); expect(back).not.toBeNull();
    for (const n of ['Home garden', 'Home hay', 'Home rabbits', 'Home boar']) { const s = HERDS.find((q) => q.name === n)!; if (routes.inside(s.cover)) expect(routes.route(s.cover, SHED_GATE), n).not.toBeNull(); }
    const way = [CAMP, ...there!, ...SHED_IN, ...TO_TABLE, ...SHED_OUT, ...back!];
    for (let i = 0; i + 1 < way.length; i++) for (let t = 0; t <= 1; t += 0.02) { const a = way[i], b = way[i + 1], x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; expect(place.wallPush(x, z, 0.25), `${x}, ${z}`).toBeNull(); expect(place.trunksNear(x, z, 0.1).length, `tree ${x}, ${z}`).toBe(0); expect(solid.some((w) => pushOutOf(w, x, z, 0.25)), `shed ${x}, ${z}`).toBe(false); }
  });
  it('uses your hunting shed once it is up, cuts there himself, and nothing is lost or doubled', () => {
    for (const walt of [false, true]) {
      const { g, h, man, did } = withShed(4), all = { sold: 0 };
      if (walt) hire(BUTCHERY, g.butcher, g.stand);
      g.hunt.hunter.jobs.deer = g.hunt.hunter.jobs.rabbit = g.hunt.hunter.jobs.boar = true;
      for (let i = 0; i < 30 * 60 * 20; i++) { pass(g, 1 / 1200); h.update(0.05, 17, AWAY, null); man.update(0.05); all.sold += g.stand.box; g.stand.box = 0; }
      const skinned = did.filter((d) => d.what === 'skinned').length;
      expect(did.filter((d) => d.what === 'delivered').length).toBeGreaterThan(1); expect(sum(g.butcher.used) + sum(g.butcher.in)).toBe(0);
      expect(sum(g.shed.used) + uncut(g) + sum(g.hunt.hunter.game) + g.cargo.hunters.length).toBe(skinned); expect(sum(g.shed.used)).toBeGreaterThan(5);
      for (const c of CUT_IDS) expect(g.shed.out[c] + g.kitchen.out[c] + g.kitchen.sold[c]).toBe(g.shed.made[c]);
      const hung = [...g.shed.rack, ...g.butcher.rack].filter(Boolean).length; expect(sum(g.hunt.furs) + hung + g.shed.cured + g.butcher.cured).toBe(g.shed.made.hide);
      if (walt) expect(all.sold).toBeGreaterThan(60); else expect(all.sold).toBe(0);
      console.info(`with the shed${walt ? ' and Walt' : ''}: ${skinned} skinned, ${sum(g.shed.used)} cut, $${all.sold}`);
    }
  });
  it('finishes what is waiting in the shed, but only when he has a hunt on, and changes over in the middle of a trip', () => {
    const { g, h, man } = withShed(2); g.shed.in.deer = 1;
    for (const a of h.animals) { a.state = 'dead'; a.taken = true; }
    for (let i = 0; i < 4000; i++) man.update(0.05); expect(uncut(g)).toBe(1); expect(supplyLine(g).next.tone).toBe('stuck');
    g.hunt.hunter.jobs.deer = true; expect(supplyLine(g).next.tone).toBe('going');
    for (let i = 0; i < 4000; i++) man.update(0.05); expect(uncut(g)).toBe(0); expect(g.shed.used.deer).toBe(1); expect(man.doing).toBe('Waiting for the woods to settle');
    const s = set(2); for (const a of s.h.animals) { a.state = 'dead'; a.taken = true; } // the shed goes up while he is on his way to the butcher shop
    s.g.hunt.hunter.game.deer = 2; for (let i = 0; i < 6000 && !s.man.doing.startsWith('Driving the hunt'); i++) s.man.update(0.05); expect(s.g.cargo.hunters.length).toBe(2); s.g.stand.cash = 5000; raise(s.g, 'hunting');
    for (let i = 0; i < 6000; i++) s.man.update(0.05); expect(s.g.butcher.in.deer).toBe(2); expect(s.g.hunt.hunter.game.deer).toBe(0);
    s.g.hunt.hunter.game.deer = 1; for (let i = 0; i < 6000; i++) s.man.update(0.05); expect(s.g.butcher.in.deer).toBe(2); expect(s.g.shed.used.deer).toBe(1);
  });
  it('hangs up only the hides you do not need for clothes', () => {
    const { g } = withShed(1); g.hunt.furs.deer = SPARE; g.shed.in.deer = 2; hunterCuts(g, 9999); expect(g.hunt.furs.deer).toBe(SPARE); expect(g.shed.rack.filter(Boolean)).toHaveLength(2);
  });
  it('hunts with Reed and Mae: never two after one animal, one at the table, and nothing lost or doubled', () => {
    for (const shed of [false, true]) {
      const { g, h, did } = shed ? withShed(4) : set(4), routes = createRoutes((x, z) => h.open(x, z) && !underShed(x, z), GROUND), party: Hunter[] = [], did2: HunterDid[] = [];
      const dale = new Hunter(g, h, routes, (d) => did2.push(d), undefined, party); did.length = 0;
      for (const id of HUNTER_IDS) { g.hunt.more[id].hired = true; new Hunter(g, h, routes, (d) => did2.push(d), { who: (f) => f.hunt.more[id], from: { x: -190, z: -58 }, camp: { x: CAMP.x + (id === 'reed' ? 2.3 : -2.2), z: CAMP.z + 0.7 }, ...HUNTS_WELL[id] }, party); }
      expect(party.length).toBe(3); expect(party[0]).toBe(dale);
      for (const w of [g.hunt.hunter, ...HUNTER_IDS.map((id) => g.hunt.more[id])]) for (const j of HUNT_JOBS) w.jobs[j] = j !== 'sell';
      let two = 0, out = 0;
      for (let i = 0; i < 30 * 60 * 20; i++) {
        pass(g, 1 / 1200); h.update(0.05, 17, AWAY, null); for (const m of party) m.update(0.05);
        two = Math.max(two, party.filter((m) => m.move === 'cut').length); out = Math.max(out, party.filter((m) => m.hunting).length);
      }
      const n = (w: string) => did2.filter((d) => d.what === w).length, shop = shed ? g.shed : g.butcher;
      expect(n('shot') - n('skinned')).toBeGreaterThanOrEqual(0); expect(n('shot') - n('skinned')).toBeLessThanOrEqual(3); expect(n('shot')).toBeGreaterThan(10); expect(out).toBeGreaterThan(1); expect(two).toBe(Number(shed));
      expect(g.cargo.hunters.length + sum(shop.in) + sum(shop.used) + Number(!!shop.on) + party.reduce((a, m) => a + sum(m.work.game), 0)).toBe(n('skinned'));
      console.info(`three hunters${shed ? ' with the shed' : ''}: ${n('shot')} shot in half an hour`);
    }
  });
  it('walks up from the bunkhouse clear of everything, and stops on open ground', () => {
    const { h } = set(1); for (const id of HUNTER_IDS) { const { x, z } = MATES[id], camp = { x: CAMP.x + (id === 'reed' ? 2.3 : -2.2), z: CAMP.z + (id === 'reed' ? 0.9 : 0.6) }, man = new Hunter(newGarden(), h, createRoutes((a, b) => h.open(a, b), GROUND), () => {}, { who: (g) => g.hunt.more[id], from: { x, z }, camp }); expect(place.trunksNear(camp.x, camp.z, 0.3).length).toBe(0);
      for (let i = 0; i < 4000; i++) { man.update(0.05); expect(place.wallPush(man.x, man.z, 0.25), `${id} ${man.x}, ${man.z}`).toBeNull(); } expect(Math.hypot(man.x - camp.x, man.z - camp.z)).toBeLessThan(0.1); }
  });
  it('is hired once, for the price, with a bed, and is kept in a save; an older save has nobody new', () => {
    const g = newGarden(); g.stand.cash = 1000; expect(hirePerson(g, 'reed')).toBe(false); g.built.push('bunkhouse'); expect(hirePerson(g, 'reed')).toBe(true); expect(hirePerson(g, 'reed')).toBe(false); expect(g.stand.cash).toBe(550); expect(hirePerson(g, 'mae')).toBe(true); expect(hirePerson(newGarden(), 'mae')).toBe(false); expect(g.stand.cash).toBe(50);
    g.hunt.more.mae.jobs.boar = true; g.hunt.more.mae.game.boar = 2; g.hunt.hunter.jobs.deer = true; const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile, back = unpack(file); expect(back.hunt).toEqual(g.hunt);
    const { more: _, ...hunt } = file.hunt, old = unpack({ ...file, version: 24, hunt } as unknown as SaveFile); expect(old.hunt.more).toEqual(newGarden().hunt.more); expect(old.hunt.hunter.jobs.deer).toBe(true);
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

import { describe, expect, it } from 'vitest';
import { CAR_BED, FARM_BED, FULL_LOAD, HUNT_BED, animals, cannot, choices, crops, fillBaskets, handle, hangUp, layIn, packed, restow, sellBasket, spotFor, stow, takes, type Stowed } from '../src/farm/cargo';
import { BASKET, newGarden, none, total } from '../src/farm/garden';
import { noFurs } from '../src/farm/hunt';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { HUNT_TRUCK, PICKUP, sellLegs, shedLegs, shopLegs } from '../src/farm/trucks';
import { smooth, truckLegs } from '../src/farm/machines';
import { GRATE } from '../src/farm/machines';
import { HALF, MARKET_LOTS, MARKET_SITE, MARKET_YARD, STAND } from '../src/farm/stand';
import { TO_MARKET, WAY } from '../src/farm/farmhand';
import { TAILGATE, CAB, CAMP } from '../src/farm/hunter';
import { BUILDS } from '../src/farm/base';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { generateValley } from '../src/land/valley/generate';
import { createValley } from '../src/land/valley/valley';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';

const used = (all: Stowed[]) => all.flatMap((s) => takes(CAR_BED, s, s.at)!);
describe('the bed of a truck', () => {
  it('gives everything a place of its own, and says when it is full', () => {
    const all: Stowed[] = []; expect(stow(CAR_BED, all, { animal: 'deer' })).toBe(true); expect(stow(CAR_BED, all, { animal: 'rabbit' })).toBe(true);
    let n = 0; while (stow(CAR_BED, all, { basket: { ...none(), corn: 5 } })) n++;
    expect(n).toBe(5); expect(new Set(used(all)).size).toBe(9); expect(used(all).length).toBe(9);
    for (const what of [{ animal: 'deer' }, { animal: 'rabbit' }, { animal: 'bear' }] as const) expect(spotFor(CAR_BED, all, what)).toBe(-1);
    const bear: Stowed[] = []; expect(stow(CAR_BED, bear, { animal: 'bear' })).toBe(true); expect(stow(CAR_BED, bear, { animal: 'rabbit' })).toBe(false);
    const b: Stowed[] = []; for (let i = 0; i < 9; i++) stow(FARM_BED, b, { basket: none() }); expect(b.length).toBe(6);
  });
  it('lets you set down and take out your basket and your animals, and loses nothing', () => {
    const g = newGarden(); g.basket.tomato = 25; g.basket.corn = 10; g.hunt.game.deer = 2; g.hunt.game.bear = 1;
    expect(choices(g)).toEqual([{ put: 'basket' }, { put: 'deer' }, { put: 'bear' }]);
    expect(handle(g, { put: 'basket' })).toBe(true); expect(total(g.basket)).toBe(0); expect(crops(g.cargo.car)).toBe(35); expect(handle(g, { put: 'basket' })).toBe(false);
    expect(handle(g, { put: 'deer' })).toBe(true); expect(handle(g, { put: 'deer' })).toBe(true); expect(handle(g, { put: 'deer' })).toBe(false); expect(g.hunt.game.deer).toBe(0); expect(animals(g.cargo.car).deer).toBe(2);
    expect(cannot(g, { put: 'bear' })).toContain('no room'); expect(g.hunt.game.bear).toBe(1);
    g.basket.potato = BASKET - 5; expect(handle(g, { take: 'basket' })).toBe(true); expect(total(g.basket)).toBe(BASKET); expect(crops(g.cargo.car)).toBe(30); expect(handle(g, { take: 'basket' })).toBe(false); // what does not fit stays there
    g.hunt.game.deer = 4; expect(cannot(g, { take: 'deer' })).toContain('carry any more'); g.hunt.game.bear = 0; expect(handle(g, { take: 'deer' })).toBe(true); expect(g.hunt.game.deer).toBe(5); expect(animals(g.cargo.car).deer).toBe(1);
  });
  it('of the farm pickup takes six full baskets, each full before the next', () => {
    const g = newGarden(), load = { ...none(), carrot: 30, onion: 25 }; expect(fillBaskets(g, load)).toBe(55); expect(g.cargo.pickup.map((s) => total(s.basket!)).sort()).toEqual([15, 40]);
    const lots = { ...none(), corn: 500 }; expect(fillBaskets(g, lots)).toBe(FULL_LOAD - 55); expect(total(lots)).toBe(500 - FULL_LOAD + 55); expect(fillBaskets(g, lots)).toBe(0);
    let sold = 0; for (let n = 1; n; sold += n) n = sellBasket(g, g.cargo.pickup); expect(sold).toBe(FULL_LOAD); expect(g.cargo.pickup).toEqual([]); expect(g.stand.shelf).toMatchObject({ carrot: 30, onion: 25, corn: FULL_LOAD - 55 });
  });
  it('of the hunters\' pickup takes three big ones and one on the rack, and gives up every one of them once', () => {
    const g = newGarden(), game = { ...noFurs(), deer: 3, boar: 2, rabbit: 4 }; expect(layIn(g, game)).toBe(4); expect(game).toEqual({ ...noFurs(), deer: 1, rabbit: 4 }); expect(packed(g)).toBe(true); expect(g.cargo.hunters.some((s) => s.at === 9)).toBe(true);
    expect(hangUp(g, g.butcher)).toBe(4); expect(g.butcher.in).toEqual({ ...noFurs(), deer: 2, boar: 2 }); expect(hangUp(g, g.butcher)).toBe(0); expect(spotFor(HUNT_BED, [], { animal: 'bear' })).toBe(0);
  });
  it('is kept in a save just as it was, an older save has empty ones, and nonsense does no harm', () => {
    const g = newGarden(); g.basket.lettuce = 12; g.hunt.game.boar = 1; g.hunt.game.rabbit = 1; handle(g, { put: 'basket' }); handle(g, { put: 'boar' }); handle(g, { put: 'rabbit' }); fillBaskets(g, { ...none(), corn: 90 }); layIn(g, { ...noFurs(), deer: 2 });
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile; expect(unpack(file).cargo).toEqual(g.cargo);
    const { cargo: _, ...old } = file; expect(unpack({ ...old, version: 26 } as unknown as SaveFile).cargo).toEqual({ car: [], pickup: [], hunters: [] });
    expect(restow(CAR_BED, [{ at: 0, animal: 'deer' }, { at: 1, animal: 'deer' }, { at: 'x', basket: { corn: 1e9 } }, null, { at: 2 }, 7])).toEqual([{ at: 0, animal: 'deer' }, { at: 3, animal: 'deer' }, { at: 6, basket: { ...none(), corn: BASKET } }]);
    expect(restow(CAR_BED, 'x')).toEqual([]);
  });
});

describe('the new market lot and the ways the pickups drive', () => {
  const land = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...FARMYARD, ...createWorks(land).solids, ...Object.values(BUILDS).flatMap((b) => [...(b.walls ?? []), ...b.posts.map((p) => ({ ...p, yaw: b.yaw, solid: { box: [-0.2, -0.2, 0.2, 0.2] as [number, number, number, number] } }))])];
  const cleared = (x: number, z: number) => x > MARKET_SITE.x0 && x < MARKET_SITE.x1 && z > MARKET_SITE.z0 && z < MARKET_SITE.z1;
  const clear = (what: string, path: { x: number; z: number }[], r: number) => { for (const p of path) { const hit = walls.find((b) => Math.abs(b.x - p.x) < 45 && Math.abs(b.z - p.z) < 45 && pushOutOf(b, p.x, p.z, r)); expect(hit, `${what} at ${p.x}, ${p.z}`).toBeUndefined(); if (!cleared(p.x, p.z)) expect(land.trunksNear(p.x, p.z, r).length, `tree, ${what} at ${p.x}, ${p.z}`).toBe(0); } };
  it('is level, has room to grow, and is west of the drive', () => {
    const up: number[] = []; for (let x = STAND.x - HALF - 1; x < STAND.x + HALF + 5; x++) for (let z = STAND.z - 5; z < 0; z++) up.push(land.heightAt(x, z)); expect(Math.max(...up) - Math.min(...up)).toBeLessThan(0.4);
    expect(MARKET_YARD.x0 - MARKET_SITE.x0).toBeGreaterThan(20); expect(MARKET_SITE.x1 - MARKET_YARD.x1).toBeGreaterThan(20); expect(MARKET_SITE.x1).toBeLessThan(-190);
    expect(MARKET_LOTS.some((l) => GRATE.x > l.x0 + 2 && GRATE.x < l.x1 - 2 && GRATE.z > l.z0 && GRATE.z < l.z1)).toBe(true);
  });
  it('are clear of every wall, post and tree, and end where they begin', () => {
    for (const [name, legs, home] of [['market', sellLegs(), PICKUP], ['butcher', shopLegs(), HUNT_TRUCK], ['shed', shedLegs(), HUNT_TRUCK]] as const) {
      legs.forEach((l, i) => { clear(`${name} ${i}`, l.path, 1.25); if (i) expect(Math.hypot(l.path[0].x - legs[i - 1].path.at(-1)!.x, l.path[0].z - legs[i - 1].path.at(-1)!.z)).toBeLessThan(0.01); });
      const end = legs.at(-1)!.path.at(-1)!; expect(Math.hypot(end.x - home.x, end.z - home.z)).toBeLessThan(0.01);
    }
    for (const l of truckLegs()) clear('grain truck', l.path.filter((p) => p.z > -60), 1.45);
  });
  it('can be reached on foot from the garden and the camp', () => {
    clear('to the market', smooth([WAY[0], WAY[1]]).concat(smooth([WAY[1], ...TO_MARKET, { x: STAND.x - 2.4, z: STAND.z + 1.1 }])), 0.35);
    for (const p of [TAILGATE, CAB]) clear('to the pickup', smooth([CAMP, p]), 0.3);
  });
});

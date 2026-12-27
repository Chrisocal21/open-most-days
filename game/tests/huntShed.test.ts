import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/animals/kinds';
import { BUILDS, CLEARED, HUNT_SHED, atHuntShed, has, raise } from '../src/farm/base';
import { BUTCHERY, DRYING, cutUp, cutsReady, drop, hang, isDry, takeDown } from '../src/farm/butcher';
import { HOME, walkTo } from '../src/farm/farmhand';
import { away, newGarden, pass, type Garden } from '../src/farm/garden';
import { GAME_BAG, heft } from '../src/farm/hunt';
import { CAMP, HAUL_WAY } from '../src/farm/hunter';
import { ROUND, canTake, passShed, shedBusy, takeBack } from '../src/farm/huntShed';
import { CUT_IDS } from '../src/farm/kitchen';
import { bringLegs, cutLegs, haulLegs, towLegs, truckLegs } from '../src/farm/machines';
import { STRIPS } from '../src/farm/field';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { RAIL, TABLE } from '../src/farm/cutPlace';
import { STAND } from '../src/farm/stand';
import { hire, sum } from '../src/farm/supply';
import { supplyLine } from '../src/farm/supplyLine';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { ROADS } from '../src/world/plan';

const NOW = new Date('2026-12-27T12:00:00Z');
const built = (walt = false) => { const g = newGarden(); g.stand.cash = BUILDS.hunting.price + (walt ? BUTCHERY.fee : 0); raise(g, 'hunting'); if (walt) hire(BUTCHERY, g.butcher, g.stand); return g; };
const { walls, posts, thick, yaw } = BUILDS.hunting, solid = [...walls!, ...posts.map((p) => ({ ...p, yaw, solid: { box: [-thick / 2, -thick / 2, thick / 2, thick / 2] as [number, number, number, number] } }))];
const hits = (p: { x: number; z: number }, r: number) => solid.some((w) => pushOutOf(w, p.x, p.z, r));
const total = (g: Garden, c: (typeof CUT_IDS)[number]) => g.shed.out[c] + g.kitchen.out[c] + g.kitchen.sold[c];

describe('the hunting shed', () => {
  it('cuts by the butcher shop\'s rules, and leaves the butcher shop alone', () => {
    const g = built(), shop = JSON.stringify(g.butcher); g.hunt.game.deer = 2;
    expect(drop(g, g.hunt.game, g.shed)).toBe(2); expect(sum(g.hunt.game)).toBe(0);
    cutUp(g, 99, g.shed); expect(g.shed.used.deer).toBe(2); expect(cutsReady(g.shed)).toBe(16); expect(g.hunt.furs.deer).toBe(2); expect(g.shed.out.hide).toBe(0);
    expect(hang(g, 0, g.shed)).toBe('deer'); pass(g, DRYING); expect(isDry(g.shed.rack[0])).toBe(true);
    expect(takeDown(g, (k) => { g.hunt.dry[k]++; }, g.shed)).toBe(1); expect(g.hunt.dry.deer).toBe(1); expect(JSON.stringify(g.butcher)).toBe(shop);
  });
  it('gives back what you hung, and never more than you can carry', () => {
    const g = built(); g.shed.in = { deer: 5, rabbit: 9, boar: 1, bear: 1 }; const all = heft(g.shed.in);
    takeBack(g); expect(heft(g.hunt.game)).toBeLessThanOrEqual(GAME_BAG); expect(g.hunt.game.bear).toBe(1); expect(heft(g.hunt.game) + heft(g.shed.in)).toBe(all); expect(canTake(g)).toBe(false);
  });
  it('keeps everything there until you come, unless you hired the butcher', () => {
    const g = built(); g.shed.in.boar = 1; cutUp(g, 99, g.shed); const n = cutsReady(g.shed); pass(g, 50); expect(cutsReady(g.shed)).toBe(n);
    const w = built(true); w.shed.in.boar = 2; w.hunt.furs.deer = 1; hang(w, 0, w.shed); cutUp(w, BUTCHERY.steps.boar.length, w.shed);
    passShed(w, ROUND * 0.9); expect(cutsReady(w.shed)).toBeGreaterThan(0); passShed(w, ROUND * 0.2); expect(cutsReady(w.shed)).toBe(0); expect(w.kitchen.out).toMatchObject({ chop: 2, ribs: 2, drydeer: 1 }); expect(w.shed.in.boar).toBe(1); // cutting is yours
  });
  it('one long wait makes and earns the same as many short ones, open or closed', () => {
    const run = (go: (g: Garden) => void) => { const g = built(true); g.shed.in = { deer: 3, rabbit: 2, boar: 2, bear: 1 }; cutUp(g, 999, g.shed); g.hunt.furs = { deer: 3, rabbit: 2, boar: 0, bear: 1 }; while (hang(g, 0, g.shed)); go(g); return g; };
    const a = run((g) => away(g, 100)), b = run((g) => { for (let i = 0; i < 1000; i++) away(g, 0.1); });
    expect(a.stand.box).toBe(b.stand.box); expect(a.stand.box).toBeGreaterThan(200); for (const g of [a, b]) { expect(shedBusy(g)).toBe(false); expect(g.shed.cured).toBe(6); for (const c of CUT_IDS) expect(total(g, c)).toBe(g.shed.made[c]); }
    const c = run((g) => passShed(g, 7.3)), d = run((g) => { for (let i = 0; i < 73; i++) passShed(g, 0.1); }); expect(c.kitchen.out).toEqual(d.kitchen.out); expect(c.shed.next).toBeCloseTo(d.shed.next, 6);
  });
  it('is kept in a save, half cut and half dried, and an older save has an empty one', () => {
    const g = built(); g.shed.in.bear = 1; g.shed.in.rabbit = 3; cutUp(g, 4.5, g.shed); hang(g, 0, g.shed); passShed(g, 0.5); const file = JSON.parse(JSON.stringify(pack(g, NOW))) as SaveFile, back = unpack(file);
    expect(back.shed).toEqual(g.shed); expect(back.butcher).toEqual(g.butcher);
    const { shed: _, ...old } = file, was = unpack({ ...old, version: 19, built: ['garage'] } as unknown as SaveFile); expect(was.shed).toEqual(newGarden().shed); expect(was.built).toEqual(['garage']);
  });
  it('joins the supply line once it is up, and says what it needs', () => {
    expect(supplyLine(newGarden()).stops.some((s) => s.id === 'shed')).toBe(false);
    const g = built(); g.shed.in.deer = 1; expect(supplyLine(g).next).toMatchObject({ at: 'shed', tone: 'stuck' });
    cutUp(g, 99, g.shed); expect(supplyLine(g).next.title).toContain('ready in the hunting shed'); expect(supplyLine(g).used).toBe(1); expect(supplyLine(g).lines.find((l) => l.id === 'backstrap')?.made).toBe(2);
    g.butcher.hired = g.butcher.works = true; expect(supplyLine(g).next.tone).toBe('going');
  });
  it('lets you walk in to the rail, the table and the cooler', () => {
    expect(has(built(), 'hunting')).toBe(true);
    for (let out = 7; out > TABLE.z + TABLE.deep / 2 + 0.4; out -= 0.1) expect(hits(atHuntShed(TABLE.x, out), 0.35)).toBe(false);
    for (let out = 7; out > RAIL.z + 1.6; out -= 0.1) expect(hits(atHuntShed(-1.2, out), 0.35)).toBe(false);
    for (let out = 7; out > -1.6; out -= 0.1) expect(hits(atHuntShed(2.1, out), 0.35)).toBe(false);
    for (const r of HUNT_SHED.racks) expect(hits(atHuntShed(r.x, r.z + 1), 0.35)).toBe(false);
  });
  it('is clear of the barn, the lane, the machines and everyone\'s way', () => {
    for (const w of solid) for (const b of FARMYARD) expect(pushOutOf(b, w.x, w.z, 1)).toBeNull();
    for (const e of [-1, 1]) for (const q of [-2.1, -1.1]) for (const s of [-1.1, 1.1]) for (const b of FARMYARD) { const p = atHuntShed(HUNT_SHED.racks[e < 0 ? 0 : 1].x + s, q); expect(pushOutOf(b, p.x, p.z, 0.8)).toBeNull(); }
    for (const l of [...bringLegs(), ...haulLegs(), ...truckLegs(), ...towLegs(), ...cutLegs(STRIPS)]) for (const p of l.path) expect(hits(p, 2)).toBe(false);
    const lane = ROADS.find((r) => r.name === 'Hay lane')!; for (const [i, b] of lane.points.slice(1).entries()) for (let t = 0; t <= 1; t += 0.005) { const a = lane.points[i]; expect(hits({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, lane.half + 1)).toBe(false); }
    for (const way of [[CAMP, ...HAUL_WAY], [HOME, ...walkTo(HOME, STAND)]]) for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.01) expect(hits({ x: way[i - 1].x + (way[i].x - way[i - 1].x) * t, z: way[i - 1].z + (way[i].z - way[i - 1].z) * t }, 0.35)).toBe(false);
    expect(CLEARED.some((c) => BUILDS.hunting.corners.every((p) => p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1))).toBe(true); expect(KINDS.length).toBe(4);
  });
});

import { beforeAll, describe, expect, it } from 'vitest';
import { BUILDS, FISH_SHED, has, raise } from '../src/farm/base';
import { PLACED, hoursLeft, passSites, poseOf, putDown, standing, started, upTo } from '../src/farm/blueprint';
import { SETBACK, YARD_LAND, blocked, lineUp, roomAt } from '../src/farm/placing';
import { newGarden, pass, type Garden } from '../src/farm/garden';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { generateValley } from '../src/land/valley/generate';
import { createValley, type Valley } from '../src/land/valley/valley';
import { pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';

const { price } = BUILDS.fishing, { hours, was } = PLACED.fishing!, spot = { x: -150, z: -50, yaw: 0.5 };
const again = (g: Garden) => JSON.parse(JSON.stringify(pack(g, new Date('2026-12-28T12:00:00Z')))) as SaveFile;
const rich = () => { const g = newGarden(); g.stand.cash = price + 50; return g; };

describe('a blueprint', () => {
  it('is paid for once, and moved for nothing', () => {
    const poor = newGarden(); poor.stand.cash = price - 1;
    expect(putDown(poor, 'fishing', spot)).toBe(false); expect([poor.stand.cash, started(poor, 'fishing')]).toEqual([price - 1, false]);
    const g = rich(); expect(putDown(g, 'fishing', spot)).toBe(true); expect(g.stand.cash).toBe(50); expect(has(g, 'fishing')).toBe(false);
    pass(g, hours / 2); expect(putDown(g, 'fishing', { x: -200, z: -40, yaw: 0 })).toBe(true); expect(g.stand.cash).toBe(50); expect(upTo(g, 'fishing')).toBeCloseTo(0.5);
    pass(g, hours); expect(g.built).toEqual(['fishing']); expect(putDown(g, 'fishing', spot)).toBe(true); expect([g.stand.cash, has(g, 'fishing'), poseOf(g, 'fishing').x]).toEqual([50, true, spot.x]);
    expect(putDown(g, 'garage', spot)).toBe(false); expect(g.sites.garage).toBeUndefined();
  });
  it('goes up by itself, the same in one step as in many, and is finished once', () => {
    const a = rich(), b = rich(); for (const g of [a, b]) putDown(g, 'fishing', spot);
    passSites(a, 2); for (let i = 0; i < 2000; i++) passSites(b, 0.001); expect(upTo(b, 'fishing')).toBeCloseTo(upTo(a, 'fishing'), 6); expect(hoursLeft(a, 'fishing')).toBeCloseTo(hours - 2);
    passSites(a, 100); passSites(a, 100); expect(a.built).toEqual(['fishing']); expect(hoursLeft(a, 'fishing')).toBe(0);
  });
  it('is kept in a save, half built or done', () => {
    const g = rich(); putDown(g, 'fishing', spot); passSites(g, 2); let back = unpack(again(g)); expect(back.sites.fishing).toMatchObject(spot); expect(upTo(back, 'fishing')).toBeCloseTo(0.4); expect(back.stand.cash).toBe(50);
    passSites(back, 3.01); back = unpack(again(back)); expect(has(back, 'fishing')).toBe(true); expect(poseOf(back, 'fishing')).toMatchObject(spot);
    const bad = unpack({ ...again(g), sites: { fishing: { x: 'a', z: null, yaw: 0, up: 9 }, silos: { x: 1, z: 1, yaw: 0, up: 1 } } } as unknown as SaveFile); expect([bad.sites, bad.built]).toEqual([{}, []]);
  });
  it('leaves the shed of an older save where it is, with what is in it', () => {
    const g = rich(); raise(g, 'fishing'); g.fishShed.ice.pike = 7; const { sites: _, ...old } = again(g), back = unpack({ ...old, version: 29 } as unknown as SaveFile);
    expect([back.built, poseOf(back, 'fishing'), back.fishShed.ice.pike]).toEqual([['fishing'], was, 7]); expect(standing(back, 'fishing')).toBe(BUILDS.fishing);
    putDown(back, 'fishing', spot); expect([back.stand.cash, back.fishShed.ice.pike, has(back, 'fishing')]).toEqual([g.stand.cash, 7, true]);
  });
  it('takes its walls and posts along', () => {
    const g = rich(); putDown(g, 'fishing', spot); const b = standing(g, 'fishing'), from = BUILDS.fishing;
    b.corners.forEach((c, i) => expect(Math.hypot(c.x - spot.x, c.z - spot.z)).toBeCloseTo(Math.hypot(from.corners[i].x - FISH_SHED.x, from.corners[i].z - FISH_SHED.z), 5));
    expect(b.walls!.length).toBe(from.walls!.length); expect(b.walls![0]).toMatchObject({ x: spot.x, z: spot.z }); expect(b.walls![0].yaw).toBeCloseTo(spot.yaw);
  });
});

describe('where it may stand', () => {
  let land: Valley & { wallPush(x: number, z: number, r: number): unknown };
  beforeAll(() => { const v = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...createWorks(v).solids]; land = { ...v, wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return null; } }; });
  const no = (x: number, z: number, yaw = 0, g = newGarden()) => blocked(g, 'fishing', { x, z, yaw }, land);
  it('is fine where it always stood, and says why not elsewhere', () => {
    expect(blocked(newGarden(), 'fishing', was, land)).toBeNull();
    expect(no(-182, -90)).toMatch(/road/); expect(no(-160, -92)).toMatch(/building/); expect(no(-250, -120)).toMatch(/yard/); expect(no(-205, -45)).toMatch(/grow/); expect(no(-143, -65)).toMatch(/bunkhouse/); expect(no(-144, -110)).toMatch(/tree/);
    const g = newGarden(); g.car = { x: -172, z: -74, yaw: 0 }; expect(no(-172.5, -74, 0, g)).toMatch(/car/);
    expect(no(-172.5, -84, -Math.PI / 2)).toMatch(/drive/); // there is a tree between that spot and the drive
  });
  it('leaves you a good choice of places', () => {
    let free = 0, all = 0; const g = newGarden();
    for (let x = YARD_LAND.x0; x <= YARD_LAND.x1; x += 4) for (let z = YARD_LAND.z0; z <= YARD_LAND.z1; z += 4) { all++; const at = lineUp(x, z, 0); if (!blocked(g, 'fishing', at, land)) free++; }
    expect(free, `${free} of ${all}`).toBeGreaterThan(60);
  });
  it('lines up with the road beside it, and on the same line as the rest', () => {
    const a = lineUp(-172, -80, 0); expect(a.x).toBeCloseTo(-182 + SETBACK); expect(a.z).toBeCloseTo(-80); expect(Math.cos(a.yaw + Math.PI / 2)).toBeCloseTo(1);
    const b = lineUp(-191, -40, 0); expect(b.x).toBeCloseTo(-182 - SETBACK); expect(Math.cos(b.yaw - Math.PI / 2)).toBeCloseTo(1); expect(lineUp(-165, -80, 0).x).toBeCloseTo(-165);
    // beside the slanted part of the farm lane it takes the lane's angle
    const c = lineUp(-262, -60, 0), way = { x: 62, z: 14 }, n = Math.hypot(way.x, way.z); expect(Math.abs((Math.sin(c.yaw) * way.x + Math.cos(c.yaw) * way.z) / n)).toBeLessThan(1e-6);
    expect(roomAt('fishing', a)[2].x).toBeGreaterThan(-181); expect(lineUp(-172, -80, 1).yaw - a.yaw).toBeCloseTo(Math.PI / 2);
  });
});

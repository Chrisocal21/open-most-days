import { beforeAll, describe, expect, it } from 'vitest';
import { BUNK, ROOMS, atBunk, bunkLevel } from '../src/farm/base';
import { bunkFloor, bunkRoof, bunkWalls, storeyFloor, storeyOf } from '../src/farm/bunk';
import { BEDS, SAVED_FOR, livesIn, ownerOf } from '../src/farm/cast';
import { newGarden } from '../src/farm/garden';
import { HOMES } from '../src/farm/roomHomes';
import { doorSolid, inDoorway, inFrame, inRoom, pushOutOfAll, shutDoor, swing, SWING, type Door } from '../src/farm/room';
import { generateValley } from '../src/land/valley/generate';
import { createValley, type Valley } from '../src/land/valley/valley';
import { Walker } from '../src/player/walker';
import { SQUARE_0_0 } from '../src/world/square_0_0';

let v: Valley, y = 0;
const g = newGarden(); g.built.push('bunkhouse');
beforeAll(() => { v = createValley(generateValley(SQUARE_0_0)); y = bunkLevel(v.heightAt); });
/** Every door the same, and the trees cleared away, as the game does before it is built. */
const walker = (d: Door) => new Walker({ ...v, trunksNear: () => [], heightAt: (x, z, feet) => Math.max(v.heightAt(x, z), bunkFloor(g, y, x, z, feet)), wallPush: (x, z, r, feet = y) => pushOutOfAll([...bunkWalls(feet - y), ...ROOMS.map((m) => doorSolid(m, d))], x, z, r), roofAt: (x, z, feet) => bunkRoof(g, y, x, z, feet) });
/** Walk at a spot in the bunkhouse's own metres for a while. Returns where you end up, in the same. */
const go = (w: Walker, x: number, z: number, seconds = 3, run = false, jump = false) => {
  for (let t = 0; t < seconds; t += 1 / 60) { const to = atBunk(x, z), dx = to.x - w.x, dz = to.z - w.z; if (Math.hypot(dx, dz) < 0.08) break; w.yaw = Math.atan2(-dx, -dz); w.update(1 / 60, { forward: 1, strafe: 0, run, crouch: false, jump: jump && Math.floor(t * 4) % 2 === 0 }); }
  return inFrame(ROOMS[0], w.x, w.z);
};
const open = (): Door => ({ open: true, k: 1 }), put = (w: Walker, x: number, z: number, storey: number) => { const p = atBunk(x, z); w.place(p.x, p.z, 0); if (storey) w.y = y + storeyFloor(storey) + 0.01; return w; };
const start = (d: Door, x: number, storey: number) => put(walker(d), x, storey ? 2.8 : 6, storey);
const STAIR = BUNK.stair.x - 0.1, floorOf = (n: number) => y + storeyFloor(n) + 0.01;

it('has a room, a look and somebody to live there behind every door', () => {
  expect(ROOMS).toHaveLength(4); expect(HOMES).toHaveLength(BEDS.length); expect(SAVED_FOR.map((id, i) => !!id !== !!BEDS[i])).toEqual(BEDS.map(() => true));
  ROOMS.slice(1).forEach((m, i) => expect(m.left).toBeCloseTo(ROOMS[i].right));
  expect(BEDS.map((_, i) => ownerOf(i))).toEqual(['Eli', 'Dale', 'Owen', 'Tess', 'Reed', 'Mae', 'Earl', 'Micah']);
  const h = newGarden(); expect(BEDS.map((_, i) => livesIn(h, i))).toEqual([true, true, false, false, false, false, false, false]);
  h.hunt.more.mae.hired = h.fishers.earl.hired = true; expect(livesIn(h, 5)).toBe(true); expect(livesIn(h, 6)).toBe(true); expect(livesIn(h, 4)).toBe(false);
});
describe('the stair', () => {
  it('takes you up to the porch and down again, walking or running', () => {
    for (const run of [false, true]) {
      const w = put(walker(shutDoor()), STAIR, -5, 0); expect(go(w, STAIR, 2.8, 5, run).z).toBeGreaterThan(2.6); expect(w.y).toBeCloseTo(floorOf(1), 3); expect(storeyOf(w.y - y)).toBe(1);
      expect(go(w, -7.2, 2.7, 6, run).x).toBeLessThan(-7); expect(w.y).toBeCloseTo(floorOf(1), 3);
      go(w, STAIR, 2.8, 6, run); expect(go(w, STAIR, -5, 5, run).z).toBeLessThan(-4.8); expect(w.y).toBeCloseTo(v.heightAt(w.x, w.z), 3);
    }
  });
  it('is a wall from the side and from under it, and nobody pops up through a floor', () => {
    const side = put(walker(shutDoor()), 12, 0, 0); expect(go(side, 6, 0).x).toBeGreaterThan(BUNK.stair.x + 0.5);
    const under = put(walker(shutDoor()), STAIR, 6, 0); expect(go(under, STAIR, -4).z).toBeGreaterThan(BUNK.stair.top); expect(storeyOf(under.y - y)).toBe(0);
    const w = put(walker(shutDoor()), 7, 2.8, 0); for (let t = 0, top = 0; t < 4; t += 1 / 60) { w.update(1 / 60, { forward: 0, strafe: 0, run: false, crouch: false, jump: Math.floor(t * 4) % 2 === 0 }); top = Math.max(top, w.eyeY); expect(top).toBeLessThan(y + storeyFloor(1) - 0.16); }
    expect(w.y).toBeCloseTo(floorOf(0), 1);
  });
  it('holds you on the porch at every rail, even jumping at it', () => {
    for (const jump of [false, true]) for (const [x, z, tx, tz] of [[0, 2.7, 0, 20], [-7, 2.7, -30, 2.7], [8.7, 2.8, 30, 2.8], [8.7, 2.8, 30, 30], [8.7, 0, 30, 0], [-7, 2.7, -30, 30]]) {
      const w = put(walker(shutDoor()), x, z, z > 1.9 ? 1 : 0); if (z < 1.9) { put(w, STAIR, -4, 0); go(w, STAIR, z); }
      go(w, tx, tz, 3, true, jump); const p = inFrame(ROOMS[0], w.x, w.z); expect(p.z).toBeLessThan(BUNK.porch); expect(p.x).toBeGreaterThan(-BUNK.half); expect(p.x).toBeLessThan(9.3); expect(w.y).toBeGreaterThan(y + 0.5);
    }
  });
});
describe.each([0, 1].flatMap((storey) => ROOMS.map((m, i) => ({ m, storey, n: storey * 4 + i + 1 }))))('room $n', ({ m, storey }) => {
  const X = m.door.x, mid = (m.left + m.right) / 2;
  it('keeps you out while the door is shut, and lets you in and out again when it is open', () => {
    const shut = start(shutDoor(), X, storey); expect(go(shut, X, -1).z).toBeGreaterThan(BUNK.front); expect(inRoom(m, shut.x, shut.z)).toBe(false);
    const w = start(open(), X, storey); expect(go(w, X, 0).z).toBeLessThan(0.1); expect(ROOMS.filter((q) => inRoom(q, w.x, w.z))).toEqual([m]); expect(w.y).toBeCloseTo(floorOf(storey), 3);
    expect(go(w, X, storey ? 2.8 : 6).z).toBeGreaterThan(storey ? 2.7 : 5.8); expect(w.y).toBeCloseTo(storey ? floorOf(1) : v.heightAt(w.x, w.z), 3);
  });
  it('holds you in on every side, corners too, even at a run', () => {
    for (const d of [shutDoor(), open()]) for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, w = put(walker(d), mid, 0.1, storey);
      if (d.open && Math.sin(a) > 0) continue; // that way is the door
      go(w, mid + Math.cos(a) * 30, Math.sin(a) * 30, 4, true); expect(inRoom(m, w.x, w.z)).toBe(true); expect(w.y).toBeCloseTo(floorOf(storey), 3);
    }
  });
  it('has room to walk to the bed, the dresser and the table', () => {
    const w = start(open(), X, storey); go(w, X, 0.3); for (const [x, z] of [[mid - 0.1, -1.5], [mid + 0.8, -2.6], [mid + 1, -0.3], [mid - 0.1, 0.8]]) { const p = go(w, x, z); expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.15); }
  });
});
it('has its floor over the ground everywhere, and only once it is built', () => {
  for (let x = -7.9; x <= 7.9; x += 0.3) for (let z = -3.5; z <= 3.5; z += 0.3) { const p = atBunk(x, z), f = bunkFloor(g, y, p.x, p.z); expect(f).toBeGreaterThan(v.heightAt(p.x, p.z)); expect(bunkFloor(newGarden(), y, p.x, p.z)).toBe(-Infinity); }
  const out = atBunk(0, 5); expect(bunkFloor(g, y, out.x, out.z)).toBe(-Infinity);
});
it('swings its door open and shut, and knows when somebody is in the way', () => {
  const m = ROOMS[0], d = shutDoor(); d.open = true; swing(d, SWING / 2); expect(d.k).toBeCloseTo(0.5); swing(d, 9); expect(d.k).toBe(1); d.open = false; swing(d, 9); expect(d.k).toBe(0);
  const at = atBunk(m.door.x, BUNK.front), away = atBunk(m.door.x, BUNK.front + 1.2); expect(inDoorway(m, at.x, at.z)).toBe(true); expect(inDoorway(m, away.x, away.z)).toBe(false);
});

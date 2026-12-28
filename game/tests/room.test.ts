import { beforeAll, describe, expect, it } from 'vitest';
import { BUILDS, BUNK, ROOMS, atBunk, bunkFloor, bunkLevel } from '../src/farm/base';
import { BEDS, SAVED_FOR } from '../src/farm/cast';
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
/** Every door downstairs the same. */
const walker = (d: Door) => new Walker({ ...v, heightAt: (x, z) => Math.max(v.heightAt(x, z), bunkFloor(g, y, x, z)), wallPush: (x, z, r) => pushOutOfAll([...BUILDS.bunkhouse.walls!, ...ROOMS.map((m) => doorSolid(m, d))], x, z, r) });
/** Walk at a spot in the bunkhouse's own metres for a while. Returns where you end up, in the same. */
const go = (w: Walker, x: number, z: number, seconds = 3, run = false) => {
  for (let t = 0; t < seconds; t += 1 / 60) { const to = atBunk(x, z), dx = to.x - w.x, dz = to.z - w.z; if (Math.hypot(dx, dz) < 0.08) break; w.yaw = Math.atan2(-dx, -dz); w.update(1 / 60, { forward: 1, strafe: 0, run, crouch: false, jump: false }); }
  return inFrame(ROOMS[0], w.x, w.z);
};
const open = (): Door => ({ open: true, k: 1 });
const start = (d: Door, x: number) => { const w = walker(d), p = atBunk(x, 6); w.place(p.x, p.z, 0); return w; };

it('has a room, a look and somebody to live there behind every door downstairs', () => {
  expect(ROOMS).toHaveLength(4); expect(HOMES).toHaveLength(4); expect(SAVED_FOR.map((id, i) => !!id !== !!BEDS[i])).toEqual([true, true, true, true]);
  ROOMS.slice(1).forEach((m, i) => expect(m.left).toBeCloseTo(ROOMS[i].right));
});
describe.each(ROOMS.map((m, i) => ({ m, n: i + 1 })))('room $n', ({ m }) => {
  const X = m.door.x, mid = (m.left + m.right) / 2;
  it('keeps you out while the door is shut, and lets you in and out again when it is open', () => {
    const shut = start(shutDoor(), X); expect(go(shut, X, -1).z).toBeGreaterThan(BUNK.front); expect(inRoom(m, shut.x, shut.z)).toBe(false);
    const w = start(open(), X); expect(go(w, X, 0).z).toBeLessThan(0.1); expect(inRoom(m, w.x, w.z)).toBe(true); expect(ROOMS.filter((q) => inRoom(q, w.x, w.z))).toHaveLength(1); expect(w.y).toBeCloseTo(y + BUNK.floor + 0.01, 3);
    expect(go(w, X, 6).z).toBeGreaterThan(5.8); expect(w.y).toBeCloseTo(v.heightAt(w.x, w.z), 3);
  });
  it('holds you in on every side, corners too, even at a run', () => {
    for (const d of [shutDoor(), open()]) for (let i = 0; i < 24; i++) {
      const w = walker(d), p = atBunk(mid, 0.1); w.place(p.x, p.z, 0); const a = (i / 24) * Math.PI * 2;
      if (d.open && Math.sin(a) > 0) continue; // that way is the door
      go(w, mid + Math.cos(a) * 30, Math.sin(a) * 30, 4, true); expect(inRoom(m, w.x, w.z)).toBe(true);
    }
  });
  it('has room to walk to the bed, the dresser and the table', () => {
    const w = start(open(), X); go(w, X, 0.3); for (const [x, z] of [[mid - 0.1, -1.5], [mid + 0.8, -2.6], [mid + 1, -0.3], [mid - 0.1, 0.8]]) { const p = go(w, x, z); expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.15); }
  });
  it('has its floor over the ground everywhere, and only once it is built', () => {
    for (let x = m.left + 0.1; x <= m.right; x += 0.3) for (let z = -3.5; z <= 3.5; z += 0.3) { const p = atBunk(x, z), f = bunkFloor(g, y, p.x, p.z); expect(f).toBeGreaterThan(v.heightAt(p.x, p.z)); expect(bunkFloor(newGarden(), y, p.x, p.z)).toBe(-Infinity); }
    const out = atBunk(0, 5); expect(bunkFloor(g, y, out.x, out.z)).toBe(-Infinity);
  });
  it('swings its door open and shut, and knows when somebody is in the way', () => {
    const d = shutDoor(); d.open = true; swing(d, SWING / 2); expect(d.k).toBeCloseTo(0.5); swing(d, 9); expect(d.k).toBe(1); d.open = false; swing(d, 9); expect(d.k).toBe(0);
    const at = atBunk(X, BUNK.front), away = atBunk(X, BUNK.front + 1.2); expect(inDoorway(m, at.x, at.z)).toBe(true); expect(inDoorway(m, away.x, away.z)).toBe(false);
  });
});

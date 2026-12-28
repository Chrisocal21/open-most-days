import { beforeAll, describe, expect, it } from 'vitest';
import { BUILDS, BUNK, ELIS, atBunk, bunkFloor, bunkLevel } from '../src/farm/base';
import { newGarden } from '../src/farm/garden';
import { doorSolid, inDoorway, inFrame, inRoom, pushOutOfAll, shutDoor, swing, SWING, type Door } from '../src/farm/room';
import { generateValley } from '../src/land/valley/generate';
import { createValley, type Valley } from '../src/land/valley/valley';
import { Walker } from '../src/player/walker';
import { SQUARE_0_0 } from '../src/world/square_0_0';

let v: Valley, y = 0;
const g = newGarden(); g.built.push('bunkhouse');
beforeAll(() => { v = createValley(generateValley(SQUARE_0_0)); y = bunkLevel(v.heightAt); });
const walker = (d: Door) => new Walker({ ...v, heightAt: (x, z) => Math.max(v.heightAt(x, z), bunkFloor(g, y, x, z)), wallPush: (x, z, r) => pushOutOfAll([...BUILDS.bunkhouse.walls!, doorSolid(ELIS, d)], x, z, r) });
/** Walk at a spot in the bunkhouse's own metres for a while. Returns where you end up, in the same. */
const go = (w: Walker, x: number, z: number, seconds = 3, run = false) => {
  for (let t = 0; t < seconds; t += 1 / 60) { const to = atBunk(x, z), dx = to.x - w.x, dz = to.z - w.z; if (Math.hypot(dx, dz) < 0.08) break; w.yaw = Math.atan2(-dx, -dz); w.update(1 / 60, { forward: 1, strafe: 0, run, crouch: false, jump: false }); }
  return inFrame(ELIS, w.x, w.z);
};
const open = (): Door => ({ open: true, k: 1 }), X = ELIS.door.x;
const start = (d: Door) => { const w = walker(d), p = atBunk(X, 6); w.place(p.x, p.z, 0); return w; };

describe("Eli's room", () => {
  it('keeps you out while the door is shut, and lets you in and out again when it is open', () => {
    const shut = start(shutDoor()); expect(go(shut, X, -1).z).toBeGreaterThan(BUNK.front); expect(inRoom(ELIS, shut.x, shut.z)).toBe(false);
    const w = start(open()); expect(go(w, X, 0).z).toBeLessThan(0.1); expect(inRoom(ELIS, w.x, w.z)).toBe(true); expect(w.y).toBeCloseTo(y + BUNK.floor + 0.01, 3);
    expect(go(w, X, 6).z).toBeGreaterThan(5.8); expect(w.y).toBeCloseTo(v.heightAt(w.x, w.z), 3);
  });
  it('holds you in on every side, corners too, even at a run', () => {
    for (const d of [shutDoor(), open()]) for (let i = 0; i < 24; i++) {
      const w = walker(d), p = atBunk(-6, 0.1); w.place(p.x, p.z, 0); const a = (i / 24) * Math.PI * 2;
      if (d.open && Math.sin(a) > 0) continue; // that way is the door
      go(w, -6 + Math.cos(a) * 30, Math.sin(a) * 30, 4, true); expect(inRoom(ELIS, w.x, w.z)).toBe(true);
    }
  });
  it('has room to walk to the bed, the dresser and the table', () => {
    const w = start(open()); go(w, X, 0.3); for (const [x, z] of [[-6.1, -1.5], [-5.2, -2.6], [-5, -0.3], [-6.1, 0.8]]) { const p = go(w, x, z); expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.15); }
  });
  it('has its floor over the ground everywhere, and only once it is built', () => {
    for (let x = -7.9; x <= -4; x += 0.3) for (let z = -3.5; z <= 3.5; z += 0.3) { const p = atBunk(x, z), f = bunkFloor(g, y, p.x, p.z); expect(f).toBeGreaterThan(v.heightAt(p.x, p.z)); expect(bunkFloor(newGarden(), y, p.x, p.z)).toBe(-Infinity); }
    const out = atBunk(0, 5); expect(bunkFloor(g, y, out.x, out.z)).toBe(-Infinity);
  });
  it('swings its door open and shut, and knows when somebody is in the way', () => {
    const d = shutDoor(); d.open = true; swing(d, SWING / 2); expect(d.k).toBeCloseTo(0.5); swing(d, 9); expect(d.k).toBe(1); d.open = false; swing(d, 9); expect(d.k).toBe(0);
    const at = atBunk(X, BUNK.front), away = atBunk(X, BUNK.front + 1.2); expect(inDoorway(ELIS, at.x, at.z)).toBe(true); expect(inDoorway(ELIS, away.x, away.z)).toBe(false);
  });
});

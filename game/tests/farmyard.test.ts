import { describe, expect, it } from 'vitest';
import { BODY, Walker, type Ground } from '../src/player/walker';
import { FARMYARD, YARD, pushOutOf, toWorld } from '../src/world/farmyard';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { sdPolygon } from '../src/land/valley/geom';

const wallPush = (x: number, z: number, r: number) => {
  for (const b of FARMYARD) { const out = pushOutOf(b, x, z, r); if (out) return out; }
  return null;
};
const flat: Ground = { heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush };
const go = { forward: 1, strafe: 0, run: true, crouch: false, jump: false };

describe('the farmyard', () => {
  it('stops you at every wall, from every side, running', () => {
    for (const b of FARMYARD) for (let a = 0; a < 16; a++) {
      const yaw = (a / 16) * Math.PI * 2, w = new Walker(flat);
      // 14 m out, running at the middle: yaw 0 looks towards -z
      w.place(b.x + Math.sin(yaw) * 14, b.z + Math.cos(yaw) * 14, yaw);
      if (wallPush(w.x, w.z, BODY)) continue; // another building is there
      for (let i = 0; i < 240; i++) { w.update(1 / 60, go); expect(pushOutOf(b, w.x, w.z, BODY - 1e-6), `${b.model} from ${a}`).toBeNull(); }
    }
  });
  it('puts you just outside when you land on a building', () => {
    for (const b of FARMYARD) {
      const p = pushOutOf(b, b.x, b.z, BODY)!;
      expect(pushOutOf(b, p.x, p.z, BODY - 1e-6)).toBeNull();
      expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeLessThan(8);
    }
  });
  it('keeps the buildings apart, in the cleared yard, and off the garden', () => {
    const garden = SQUARE_0_0.areas.find((a) => a.kind === 'soil' && a.points[0].x === -285)!;
    for (const b of FARMYARD) {
      const s = b.solid, edge = 'round' in s ? [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * 0.785) * s.round, Math.sin(k * 0.785) * s.round])
        : [[s.box[0], s.box[1]], [s.box[2], s.box[1]], [s.box[0], s.box[3]], [s.box[2], s.box[3]]];
      for (const [x, z] of edge) {
        const p = toWorld(b, x, z);
        expect(sdPolygon(p, YARD), b.model).toBeLessThan(0);
        expect(sdPolygon(p, garden.points), b.model).toBeGreaterThan(1);
        for (const o of FARMYARD) if (o !== b) expect(pushOutOf(o, p.x, p.z, 0), `${b.model} in ${o.model}`).toBeNull();
      }
    }
  });
});

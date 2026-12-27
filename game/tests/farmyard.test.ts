import { describe, expect, it } from 'vitest';
import { BODY, Walker, type Ground } from '../src/player/walker';
import { pushOutOf, toWorld } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { FIELDS, LOTS, ROADS, box } from '../src/world/plan';
import { toSegment } from '../src/land/valley/generate/places';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { sdPolygon } from '../src/land/valley/geom';

const wallPush = (x: number, z: number, r: number) => {
  for (const b of SITES) { const out = pushOutOf(b, x, z, r); if (out) return out; }
  return null;
};
const flat: Ground = { heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, wallPush };
const go = { forward: 1, strafe: 0, run: true, crouch: false, jump: false };

describe('the buildings', () => {
  it('stops you at every wall, from every side, running', () => {
    for (const b of SITES) for (let a = 0; a < 16; a++) {
      const yaw = (a / 16) * Math.PI * 2, w = new Walker(flat);
      // 14 m out, running at the middle: yaw 0 looks towards -z
      w.place(b.x + Math.sin(yaw) * 14, b.z + Math.cos(yaw) * 14, yaw);
      if (wallPush(w.x, w.z, BODY)) continue; // another building is there
      for (let i = 0; i < 240; i++) { w.update(1 / 60, go); expect(pushOutOf(b, w.x, w.z, BODY - 1e-6), `${b.model} from ${a}`).toBeNull(); }
    }
  });
  it('puts you just outside when you land on a building', () => {
    for (const b of SITES) {
      const p = pushOutOf(b, b.x, b.z, BODY)!;
      expect(pushOutOf(b, p.x, p.z, BODY - 1e-6)).toBeNull();
      expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeLessThan(13);
    }
  });
  const edge = (b: (typeof SITES)[number]) => {
    const s = b.solid;
    const at = 'round' in s ? [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * 0.785) * s.round, Math.sin(k * 0.785) * s.round])
      : [[s.box[0], s.box[1]], [s.box[2], s.box[1]], [s.box[0], s.box[3]], [s.box[2], s.box[3]]];
    return at.map(([x, z]) => toWorld(b, x, z));
  };
  const toRoad = (p: { x: number; z: number }) => Math.min(...ROADS.flatMap((r) => r.points.slice(1).map((b, i) => toSegment(p.x, p.z, r.points[i], b).d - r.half)));
  it('keeps the buildings apart, off the roads and off the fields', () => {
    for (const b of SITES) for (const p of edge(b)) {
      const where = `${b.model} at ${b.x}, ${b.z}`;
      expect(toRoad(p), where).toBeGreaterThan(0.5);
      for (const f of FIELDS) expect(sdPolygon(p, box(f.x0, f.z0, f.x1, f.z1)), `${where} in ${f.crop}`).toBeGreaterThan(0.5);
      for (const o of SITES) if (o !== b) expect(pushOutOf(o, p.x, p.z, 0), `${where} in ${o.model}`).toBeNull();
    }
  });
  it('puts every building on a road, a drive or a gravel yard', () => {
    for (const b of SITES) {
      const near = Math.min(...edge(b).map((p) => Math.min(toRoad(p), ...LOTS.map((l) => sdPolygon(p, l)))));
      expect(near, `${b.model} at ${b.x}, ${b.z}`).toBeLessThan(22);
    }
  });
  it('plants no tree inside a building or on a road', () => {
    for (const t of SQUARE_0_0.planted!) {
      expect(wallPush(t.x, t.z, 0.3), `tree at ${t.x}, ${t.z}`).toBeNull();
      if (!t.brush) expect(toRoad(t), `tree at ${t.x}, ${t.z}`).toBeGreaterThan(0.5);
    }
  });
});

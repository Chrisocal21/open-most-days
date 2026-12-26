import { beforeAll, describe, expect, it } from 'vitest';
import { generateValley } from '../src/land/valley/generate';
import type { ValleyData } from '../src/land/valley/types';
import { createValley, type Valley } from '../src/land/valley/valley';
import { stepGround } from '../src/player/footsteps';
import { DEEP } from '../src/player/walker';
import { SQUARE_0_0 } from '../src/world/square_0_0';

let data: ValleyData, land: Valley;
beforeAll(() => { data = generateValley(SQUARE_0_0); land = createValley(data); });
const spot = (name: string) => SQUARE_0_0.viewpoints.find((v) => v.name === name)!.pos;

describe('the first square mile', () => {
  it('has every kind of ground', () => {
    const seen = new Set<string>();
    for (let x = -780; x <= 780; x += 10) for (let z = -780; z <= 780; z += 10) {
      const b = land.biomeAt(x, z), c = land.coverAt(x, z);
      if (land.isWater(x, z)) seen.add('water');
      else if (c < -0.6) seen.add('soil');
      else if (c > 0.6) seen.add('prairie');
      else for (const [k, v] of Object.entries(b)) if (v > 0.6) seen.add(k);
    }
    expect([...seen].sort()).toEqual(['beach', 'forest', 'meadow', 'prairie', 'rock', 'shore', 'soil', 'water']);
  });
  it('puts every numbered place on dry, open ground', () => {
    for (const v of SQUARE_0_0.viewpoints) {
      expect(land.waterDepthAt(v.pos.x, v.pos.z), v.name).toBeLessThan(0.1);
      expect(land.trunksNear(v.pos.x, v.pos.z, 0.35), v.name).toEqual([]);
    }
  });
  it('runs its water downhill, with the river leaving the lake and the map', () => {
    const starts = data.river.flatMap((r, k) => (k === 0 || r.s < data.river[k - 1].s ? [k] : []));
    expect(starts).toHaveLength(2);
    data.river.forEach((r, k) => { if (!starts.includes(k)) expect(r.surface).toBeLessThanOrEqual(data.river[k - 1].surface + 1e-9); });
    const mouth = data.river[starts[1] - 1];
    expect(mouth.x).toBe(-800);
    // the creek meets the river at the river's own level
    const end = data.river[data.river.length - 1], meet = data.river.slice(0, starts[1]).reduce((a, r) => (Math.hypot(r.x - end.x, r.z - end.z) < Math.hypot(a.x - end.x, a.z - end.z) ? r : a));
    expect(Math.abs(end.surface - meet.surface)).toBeLessThan(0.12);
  });
  it('lets water, not walls, hold you back: from Home you need bridges for the lake, the woods and the west', () => {
    const n = 800, at = (v: number) => Math.round((v + 800) / 2), wet = new Uint8Array((n + 1) ** 2);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) wet[j * (n + 1) + i] = Number(land.waterDepthAt(i * 2 - 800, j * 2 - 800) > DEEP);
    const home = spot('Home'), queue = [at(home.z) * (n + 1) + at(home.x)], seen = new Uint8Array(wet.length);
    seen[queue[0]] = 1;
    while (queue.length) {
      const c = queue.pop()!, i = c % (n + 1), j = Math.floor(c / (n + 1));
      for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
        const k = b * (n + 1) + a;
        if (a < 6 || b < 6 || a > n - 6 || b > n - 6 || seen[k] || wet[k]) continue;
        seen[k] = 1; queue.push(k);
      }
    }
    const reach = (name: string) => seen[at(spot(name).z) * (n + 1) + at(spot(name).x)] === 1;
    expect(SQUARE_0_0.viewpoints.filter((v) => reach(v.name)).map((v) => v.name)).toEqual(['Home', 'The Creek', 'The Marsh', 'The Prairie', 'Orchard Hill', 'East Field']);
  });
  it('keeps the highway strip and the farmyard nearly level', () => {
    const rise = (x0: number, z0: number, x1: number, z1: number) => {
      let lo = Infinity, hi = -Infinity;
      for (let x = x0; x <= x1; x += 4) for (let z = z0; z <= z1; z += 4) { const h = land.heightAt(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      return hi - lo;
    };
    expect(rise(-380, 0, 780, 40)).toBeLessThan(2.5);
    expect(rise(-290, -180, -80, -40)).toBeLessThan(2);
  });
  it('sounds right underfoot', () => {
    expect(stepGround(land, -250, -120)).toBe('dirt');
    expect(stepGround(land, -262, -506)).toBe('sand');
    expect(stepGround(land, 400, 520)).toBe('grass');
    expect(stepGround(land, 430, 235)).toBe('water');
  });
});

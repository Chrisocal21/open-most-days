import { describe, expect, it } from 'vitest';
import { DEEP, RUN, WALK, Walker, type Ground, type Wish } from '../src/player/walker';

const still: Wish = { forward: 0, strafe: 0, run: false, crouch: false, jump: false }, ahead = { ...still, forward: 1 }; // yaw 0 faces -z
const world = (o: Partial<Ground> = {}): Ground => ({ heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: (x, z, m = 0) => Math.max(Math.abs(x), Math.abs(z)) <= 800 - m, ...o });
const walk = (g: Ground, wish: Wish, seconds: number, fps = 60, x = 0, z = 0) => {
  const w = new Walker(g);
  w.place(x, z, 0);
  for (let i = 0; i < seconds * fps; i++) w.update(1 / fps, wish);
  return w;
};

describe('walking', () => {
  it('covers the same ground at any frame rate, and diagonals are no faster', () => {
    for (const fps of [20, 60, 144]) expect(walk(world(), ahead, 2, fps).z).toBeCloseTo(-WALK * 2, 3);
    expect(walk(world(), { ...ahead, run: true }, 2).z).toBeCloseTo(-RUN * 2, 3);
    const d = walk(world(), { ...ahead, strafe: 1 }, 2);
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(WALK * 2, 3);
  });
  it('jumps once per press and lands', () => {
    const w = new Walker(world());
    let top = 0, jumps = 0, was = true;
    for (let i = 0; i < 180; i++) { w.update(1 / 60, { ...still, jump: true }); top = Math.max(top, w.y); if (was && !w.grounded) jumps++; was = w.grounded; }
    expect(jumps).toBe(1);
    expect(top).toBeGreaterThan(1);
    expect(w.y).toBe(0);
  });
  it('wades shallow water, stops at deep water, and can always walk back out', () => {
    const lake = world({ waterDepthAt: (_x, z) => Math.max(0, -z * 0.2) });
    const w = walk(lake, ahead, 20);
    expect(lake.waterDepthAt(w.x, w.z)).toBeGreaterThan(DEEP - 0.1);
    expect(lake.waterDepthAt(w.x, w.z)).toBeLessThanOrEqual(DEEP);
    w.place(0, -20, 0); // dropped in the middle
    for (let i = 0; i < 1200; i++) w.update(1 / 60, { ...still, forward: -1 });
    expect(w.z).toBeGreaterThan(0);
  });
  it('climbs a hill but not a cliff, even by jumping', () => {
    expect(walk(world({ heightAt: (_x, z) => -z * 0.6 }), ahead, 3).z).toBeLessThan(-10);
    const cliff = world({ heightAt: (_x, z) => Math.max(0, -z - 5) * 3 });
    expect(walk(cliff, ahead, 5).y).toBeLessThan(1);
    expect(walk(cliff, { ...ahead, jump: true }, 5).y).toBeLessThan(2.5);
  });
  it('goes around trees and stays on the map', () => {
    const tree = { x: 0.1, z: -5, r: 0.4 }, w = walk(world({ trunksNear: () => [tree] }), ahead, 4);
    expect(w.z).toBeLessThan(-8);
    expect(walk(world(), { ...ahead, run: true }, 5, 60, 0, -780).z).toBeGreaterThanOrEqual(-788);
  });
});

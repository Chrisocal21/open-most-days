/** Getting about in the bunkhouse: its two floors, the stair between them, and what you bump into on each. Nothing about how it looks (baseView.ts, roomView.ts). Heights are from where it is set (`bunkLevel`). `feet`: how high yours are. */
import { BUNK, BUNK_END, ROOMS } from './base';
import type { Garden } from './garden';
import { inFrame, roomWalls } from './room';
import type { Building } from '../world/farmyard';

type Solid = Pick<Building, 'x' | 'z' | 'yaw' | 'solid'>;
const { half: W, back: B, front: F, porch: P, floor: L, storey: S, stair } = BUNK, LOW = L + 0.01, HIGH = LOW + S;
/** The highest you step up without a jump (m), and so how far ahead of you the stair is a wall. */
const STEP = 0.7, STEPS = 14, SLOPE = (L + S) / (stair.top - stair.foot);
/** How high the stair is, this far out: along the front edges of its steps, so that you walk up it smoothly. */
const onStair = (z: number) => Math.min(HIGH, SLOPE * (z - stair.foot) + (L + S) / STEPS / 2);
/** Which floor you are on: 0 downstairs, 1 upstairs. */
export const storeyOf = (feet: number): 0 | 1 => (feet > L + S * 0.6 ? 1 : 0);
/** How high the floor of a storey is. */
export const storeyFloor = (n: number) => L + n * S;
const close = (g: Garden, x: number, z: number) => Math.abs(x - BUNK.x) <= 12 && Math.abs(z - BUNK.z) <= 12 && g.built.includes('bunkhouse');

/** The floor under you in the bunkhouse, with it set at `y`, or -Infinity. Without `feet`, it is the one downstairs. */
export function bunkFloor(g: Garden, y: number, x: number, z: number, feet?: number): number {
  if (!close(g, x, z)) return -Infinity;
  const p = inFrame(ROOMS[0], x, z), inside = Math.abs(p.x) <= W && p.z >= B && p.z <= P, reach = feet === undefined ? -Infinity : feet - y + STEP;
  if (HIGH <= reach && (inside || (p.x > W && p.x <= BUNK_END && p.z >= stair.top && p.z <= P))) return y + HIGH;
  if (inside) return y + LOW;
  if (p.x > W && p.x <= BUNK_END && p.z >= stair.foot && p.z < stair.top && onStair(p.z) <= reach) return y + onStair(p.z);
  return -Infinity;
}
/** What is over your head: the floor above or the roof, or Infinity under the sky. */
export function bunkRoof(g: Garden, y: number, x: number, z: number, feet: number): number {
  if (!close(g, x, z)) return Infinity;
  const p = inFrame(ROOMS[0], x, z), n = storeyOf(feet - y), out = p.z > F;
  if (p.z < B || p.z > P || Math.abs(p.x) > (out && !n ? BUNK_END : W)) return Infinity;
  return y + storeyFloor(n + 1) - (out ? 0.16 : 0.1);
}
const box = (...b: [number, number, number, number]): Solid => ({ x: BUNK.x, z: BUNK.z, yaw: BUNK.yaw, solid: { box: b } });
const ROOM_WALLS = ROOMS.flatMap(roomWalls), RAIL = box(BUNK_END - 0.08, stair.foot, BUNK_END, stair.top), PORCH = [box(-W, P - 0.14, BUNK_END, P), box(-W, F, -W + 0.1, P), box(BUNK_END - 0.12, F, BUNK_END, P)];
/** The walls, furniture and rails on your floor, the doors aside, with your feet this high over where it is set. The stair is a wall only where it is too high to step onto. */
export function bunkWalls(feet: number): Solid[] {
  const from = stair.foot + (feet + STEP - (L + S) / STEPS / 2) / SLOPE;
  return [...ROOM_WALLS, RAIL, ...(storeyOf(feet) ? PORCH : from < stair.top - 0.05 ? [box(W, Math.max(stair.foot, from), BUNK_END, stair.top)] : [])];
}

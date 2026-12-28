/** The bridge that carries North Road over the creek: what it costs to mend, how it goes up by itself, the floor you walk and drive on, and what you bump into. Nothing about how it looks. */
import { pushOutOf } from '../world/farmyard';
import type { Pose } from './car';
import type { Garden } from './garden';

/** Metres, x east, z south. It runs due north from `south` to `north`. `high` is its floor at each end, a few centimetres over the banks, and `half` is half its width between the rails. */
export const BRIDGE = { x: 15, south: -399.5, north: -418.5, high: { south: 4.19, north: 3.73 }, half: 2.6, /** Paid once ($). */ price: 1200, /** Game hours it takes to go up. */ hours: 8 };
export const LONG = BRIDGE.south - BRIDGE.north, MIDDLE = (BRIDGE.south + BRIDGE.north) / 2;
/** The barricades, facing whoever comes up the road. You pay at either one. */
export const BARS: Pose[] = [{ x: BRIDGE.x, z: -391, yaw: 0 }, { x: BRIDGE.x, z: -437, yaw: Math.PI }];
export const BAR_WIDE = 6;

export const begun = (g: Garden) => g.bridge !== null;
/** You can cross it. */
export const mended = (g: Garden) => g.bridge !== null && g.bridge >= 1;
/** Pay for it, and it starts. False, and nothing changes, if it has started already or you cannot pay. */
export function mendBridge(g: Garden): boolean {
  if (begun(g) || g.stand.cash < BRIDGE.price) return false;
  g.stand.cash -= BRIDGE.price; g.bridge = 0;
  return true;
}
/** `hours` go by, and the work goes on. */
export function passBridge(g: Garden, hours: number): void {
  if (g.bridge === null || g.bridge >= 1) return;
  g.bridge += hours / BRIDGE.hours;
  if (g.bridge > 1 - 1e-9) g.bridge = 1;
}
/** Game hours until you can cross. */
export const bridgeHours = (g: Garden) => (1 - (g.bridge ?? 0)) * BRIDGE.hours;

/** The height of its floor `along` metres north of its south end. */
export const floorAlong = (along: number) => BRIDGE.high.south + ((BRIDGE.high.north - BRIDGE.high.south) * along) / LONG;
/** Its floor here, or -Infinity where there is none, or not yet. */
export function bridgeFloor(g: Garden, x: number, z: number): number {
  if (!mended(g) || Math.abs(x - BRIDGE.x) > BRIDGE.half + 0.1 || z > BRIDGE.south || z < BRIDGE.north) return -Infinity;
  return floorAlong(BRIDGE.south - z);
}
const RAILS = [-1, 1].map((e) => ({ x: BRIDGE.x + e * BRIDGE.half, z: MIDDLE, yaw: 0, solid: { box: [-0.08, -LONG / 2, 0.08, LONG / 2] as [number, number, number, number] } }));
const CLOSED = BARS.map((b) => ({ ...b, solid: { box: [-BAR_WIDE / 2, -0.15, BAR_WIDE / 2, 0.15] as [number, number, number, number] } }));
/** The barricades until it is done, and its rails after. */
export function bridgePush(g: Garden, x: number, z: number, r: number): { x: number; z: number } | null {
  if (Math.abs(x - BRIDGE.x) > 8 || Math.abs(z - MIDDLE) > 32) return null;
  for (const w of mended(g) ? RAILS : CLOSED) { const p = pushOutOf(w, x, z, r); if (p) return p; }
  return null;
}

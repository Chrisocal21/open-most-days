/** What a look lands on. */
type Point = { x: number; y: number; z: number };
/** The middle of a box, and its size. */
export type Box = [x: number, y: number, z: number, wide: number, tall: number, deep: number];
/** Does the look from `eye` along `ahead` pass through a box, within reach? The distance to it, or null. */
export function boxAhead(eye: Point, ahead: Point, reach: number, x: number, y: number, z: number, w: number, h: number, d: number): number | null {
  let near = 0, far = reach;
  for (const [o, way, mid, half] of [[eye.x, ahead.x, x, w / 2], [eye.y, ahead.y, y, h / 2], [eye.z, ahead.z, z, d / 2]]) {
    if (Math.abs(way) < 1e-9) { if (Math.abs(o - mid) > half) return null; continue; }
    const a = (mid - half - o) / way, b = (mid + half - o) / way;
    near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : null;
}

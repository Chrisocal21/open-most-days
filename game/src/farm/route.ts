/** The shortest way on foot between two places in the woods: A* over a two-metre grid. Ground that cannot be walked is asked about once and remembered. */
import type { Pt } from '../land/valley/types';

const CELL = 2;
export type Area = { x0: number; z0: number; x1: number; z1: number };
export function createRoutes(open: (x: number, z: number) => boolean, area: Area) {
  const W = Math.ceil((area.x1 - area.x0) / CELL) + 1, H = Math.ceil((area.z1 - area.z0) / CELL) + 1, known = new Int8Array(W * H);
  const col = (x: number) => Math.min(W - 1, Math.max(0, Math.round((x - area.x0) / CELL))), row = (z: number) => Math.min(H - 1, Math.max(0, Math.round((z - area.z0) / CELL)));
  const free = (i: number) => (known[i] ||= open(area.x0 + (i % W) * CELL, area.z0 + Math.floor(i / W) * CELL) ? 1 : 2) === 1;
  const inside = (p: Pt) => p.x >= area.x0 && p.x <= area.x1 && p.z >= area.z0 && p.z <= area.z1;
  /** The turns to take from `a`, ending at `b`; null if there is no way or either is outside the area. */
  const route = (a: Pt, b: Pt): Pt[] | null => {
    if (!inside(a) || !inside(b)) return null;
    const start = row(a.z) * W + col(a.x), goal = row(b.z) * W + col(b.x);
    if (start === goal) return [{ x: b.x, z: b.z }];
    const cost = new Float32Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), heap: [number, number][] = [], gx = goal % W, gz = Math.floor(goal / W);
    const left = (i: number) => { const dx = Math.abs((i % W) - gx), dz = Math.abs(Math.floor(i / W) - gz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const push = (f: number, i: number) => { let k = heap.push([f, i]) - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [f, i]; };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top; };
    cost[start] = 0; push(left(start), start);
    while (heap.length) {
      const [f, i] = pop();
      if (i === goal) break;
      if (f > cost[i] + left(i) + 1e-3) continue; // an older, longer way here
      const x = i % W, z = Math.floor(i / W);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        if ((!dx && !dz) || x + dx < 0 || x + dx >= W || z + dz < 0 || z + dz >= H) continue;
        const j = i + dx + dz * W, c = cost[i] + (dx && dz ? 1.414 : 1);
        if (c >= cost[j] - 1e-4 || (j !== goal && !free(j)) || (dx && dz && !(free(i + dx) && free(i + dz * W)))) continue;
        cost[j] = c; from[j] = i; push(c + left(j), j);
      }
    }
    if (from[goal] < 0) return null;
    const cells: number[] = [];
    for (let i = goal; i !== start; i = from[i]) cells.push(i);
    cells.reverse();
    // keep only the turns
    const out = cells.filter((c, k) => k < cells.length - 1 && c - (k ? cells[k - 1] : start) !== cells[k + 1] - c).map((i) => ({ x: area.x0 + (i % W) * CELL, z: area.z0 + Math.floor(i / W) * CELL }));
    return [...out, { x: b.x, z: b.z }];
  };
  let asked = 0;
  /** Look over the next `n` squares, so the first walk does not stop the game to do them all. True once every one is known. */
  const prepare = (n: number) => { for (; n > 0 && asked < W * H; n--) free(asked++); return asked >= W * H; };
  /** Something was built or taken away: look at all of it again. */
  const forget = () => { known.fill(0); asked = 0; };
  return { route, inside, prepare, forget };
}
export type Routes = ReturnType<typeof createRoutes>;

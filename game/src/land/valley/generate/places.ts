/** Open Most Days: ground shaped for people (level pads and road strips) and the marsh. Ours, on top of Valley Landscape's generator. */
import { sdPolygon } from '../geom';
import type { Layout, Pt } from '../types';
import type { WaterMaps } from './carve';
import { createNoise2D, fbm } from './noise';
import type { HeightGrid } from './shape';

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Visit every grid sample within `pad` metres of the outline's box. */
function near(size: number, n: number, pts: Pt[], pad: number, f: (c: number, x: number, z: number) => void) {
  const cell = size / (n - 1), half = size / 2;
  const at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell)));
  const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
  const x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
  for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) f(iz * n + ix, -half + ix * cell, -half + iz * cell);
}

/** Level the layout's flats. A little of the wild ground (8%) is kept, so a field is never a billiard table. */
export function levelFlats(g: HeightGrid, layout: Layout): void {
  for (const flat of layout.flats ?? []) near(g.size, g.grid, flat.points, flat.soft, (c, x, z) => {
    const w = smoothstep(flat.soft, 0, sdPolygon({ x, z }, flat.points));
    if (w > 0) g.h[c] += (flat.height + (g.h[c] - flat.height) * 0.08 - g.h[c]) * w;
  });
}

/** Lower the marsh to just above its water, with hummocks, then sink its pools. Runs after the streams are carved. */
export function shapeMarsh(g: HeightGrid, layout: Layout, water: WaterMaps): void {
  const marsh = layout.marsh;
  if (!marsh) return;
  const { level } = marsh, n = createNoise2D(layout.seed ^ 0x3a7c15), m = water.mapGrid;
  near(g.size, g.grid, marsh.points, marsh.soft, (c, x, z) => {
    const w = smoothstep(marsh.soft, 0, sdPolygon({ x, z }, marsh.points));
    if (w <= 0) return;
    const ground = level + 0.22 + 0.25 * Math.max(-0.6, fbm(n, x / 14, z / 14, 3));
    g.h[c] += (ground - g.h[c]) * w;
  });
  for (const pool of marsh.pools) {
    near(g.size, g.grid, pool.outline, 6, (c, x, z) => {
      const sd = sdPolygon({ x, z }, pool.outline);
      if (sd < 0) g.h[c] = Math.min(g.h[c], level - 0.02 - (pool.depth - 0.02) * smoothstep(0, 9, -sd));
      else if (sd < 6) g.h[c] = Math.max(level + 0.02, Math.min(g.h[c], level + 0.02 + sd * 0.06)); // a rim that holds the water
    });
    near(g.size, m, pool.outline, 0, (c, x, z) => {
      if (sdPolygon({ x, z }, pool.outline) >= 0) return;
      water.kind[c] = 1;
      water.level[c] = level;
    });
  }
}

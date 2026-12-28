/** The field the tractor works, with nothing about how it looks: where its rows are, and the sprinklers that water it. No imports from the garden's rules but the types. */
import type { Garden } from './garden';

type Square = { x: number; z: number };
/** The strips, one for each trip of the tractor: `z` of the middle row, with two rows to each side of it, one on every ridge. The two metres left between strips are for the pipes, and to walk in. Their west end. */
export const STRIPS = [-97, -104, -111, -118, -125, -132, -139, -146], WEST = -281;
/** Where a strip's rows end in the east: all the way over, but for the two metres the machines need to turn clear of the hens' yard. */
export const eastOf = (z: number) => (z > -120 ? -223 : -221);
/** The garden you work by hand is a plot of its own, between the farm lane and the market (its soil is in world/plan.ts). Until Dec 28 it was the corner of the field in this box, and a save from then is moved over by this much, with everything in it. */
export const OLD_CORNER = { x0: -238, x1: -214, z0: -122, z1: -95 }, MOVED = { x: 22, z: 65 };
/** Everything in the old corner, where it stands now. */
export const movedOver = <T extends Square>(s: T): T => (s?.x >= OLD_CORNER.x0 && s.x <= OLD_CORNER.x1 && s.z >= OLD_CORNER.z0 && s.z <= OLD_CORNER.z1 ? { ...s, x: s.x + MOVED.x, z: s.z + MOVED.z } : s);
/** The plot, with a step of grass round it. */
export const inPlot = (p: Square) => p.x > -219 && p.x < -192 && p.z > -60 && p.z < -29;
/** The most northern row there is. One more would be on the grass. */
const TOP = -97;
export const longOf = (z: number) => eastOf(z) - WEST + 1;
const rowsOf = (z: number) => [z - 2, z - 1, z, z + 1, z + 2].filter((r) => r <= TOP);
export const stripBeds = (z: number): Square[] => rowsOf(z).flatMap((r) => Array.from({ length: longOf(z) }, (_, i) => ({ x: WEST + i, z: r })));
export const FIELD_BEDS = STRIPS.reduce((n, z) => n + rowsOf(z).length * longOf(z), 0);
const ROW = new Map(STRIPS.flatMap((z, i) => rowsOf(z).map((r) => [r, i] as const)));
/** Which strip a square is in, or -1. */
export const stripOf = (s: Square) => { const i = s.x < WEST ? -1 : ROW.get(s.z) ?? -1; return i < 0 || s.x > eastOf(STRIPS[i]) ? -1 : i; };
/** This much of a strip dug makes it a strip: the sprinklers run there. This much of it empty is work for the seeder, and this much of it grown is work for the harvester. Well under half, so a field from before the strips grew wider and longer (Dec 27) goes on working while the rest is plowed. */
export const MOST = 0.35;

/** Each strip now: how many beds it has, how many of those have nothing in them, and whether a planter or a barrel stands where the tractor would go. */
export type Strip = { z: number; size: number; dug: number; empty: number; blocked: boolean; /** Dug enough for sprinklers. */ watered: boolean; /** Bare enough for the seeder. */ bare: boolean };
export function strips(g: Garden): Strip[] {
  const all = STRIPS.map((z): Strip => ({ z, size: rowsOf(z).length * longOf(z), dug: 0, empty: 0, blocked: false, watered: false, bare: false }));
  const inWay = (s: Square) => { if (s.x > WEST - 10) for (const t of all) if (Math.abs(s.z - t.z) < 5 && s.x < eastOf(t.z) + 10) t.blocked = true; };
  for (const b of g.beds.values()) {
    if (b.box) { inWay(b); continue; }
    const s = all[stripOf(b)];
    if (s) { s.dug++; if (!b.plant) s.empty++; }
  }
  for (const b of g.barrels.values()) inWay(b);
  for (const s of all) { s.watered = s.dug >= s.size * MOST; s.bare = !s.blocked && s.empty >= s.size * MOST; }
  return all;
}

/** The sprinklers come on when something planted in their strip gets this dry, and run until it is all soaked. They put on this much for each hour of growing. */
export const COMES_ON = 0.6, FLOW = 1.2;
/** Turn each strip's sprinklers on or off. */
export function sprinkle(g: Garden): void {
  const dug = STRIPS.map(() => 0), driest = STRIPS.map(() => 2);
  for (const b of g.beds.values()) { const s = b.box ? -1 : stripOf(b); if (s >= 0) { dug[s]++; if (b.plant && b.wet < driest[s]) driest[s] = b.wet; } }
  STRIPS.forEach((z, i) => { g.sprinklers[i] = dug[i] >= rowsOf(z).length * longOf(z) * MOST && driest[i] < (g.sprinklers[i] ? 0.98 : COMES_ON); });
}
/** The pipes run along the wide gap on the south side of each strip. Where every sprinkler stands, and which strip turns it on. */
export const HEADS = STRIPS.flatMap((z, strip) => Array.from({ length: 7 }, (_, i) => ({ strip, x: WEST + 1.5 + i * 10 + (strip % 2) * 5, z: z - 3.25 })).filter((h) => h.x < eastOf(STRIPS[h.strip]) + 1));

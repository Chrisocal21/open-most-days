/** Where a building you place yourself may stand at Home, and how it lines up with the road. Paying for it and building it are in blueprint.ts. */
import type { Pt } from '../land/valley/types';
import { FARMYARD, toWorld } from '../world/farmyard';
import { sdPolygon } from '../land/valley/geom';
import { FIELDS, ROADS } from '../world/plan';
import { BUILDS, BUILD_IDS, has, type BuildId } from './base';
import { PLACED, standing, started } from './blueprint';
import type { Pose } from './car';
import { MATES } from './cast';
import { BENCH_AT, BIN_AT, CAB, COUNTER, GATE_AT, HOME, TAILGATE, walkTo } from './farmhand';
import { STRIPS } from './field';
import type { Garden } from './garden';
import { HAUL_WAY } from './hunter';
import { bringLegs, cutLegs, deliverLegs, haulLegs, towLegs, truckLegs } from './machines';
import { PATCH } from './needs';
import { PLOTS, PLOT_IDS, owns, plotAt } from './property';
import { sellLegs, shedLegs, shopLegs } from './trucks';

/** Your yard at Home, where buildings can stand. */
export const YARD_LAND = { x0: -236, z0: -150, x1: -124, z1: -28 };
type Ground = { heightAt(x: number, z: number): number; waterDepthAt(x: number, z: number): number; trunksNear(x: number, z: number, r: number): unknown[]; wallPush(x: number, z: number, r: number): unknown };
type Keep = Pt & { r: number; what: 'road' | 'way' };
let keep: Keep[] | null = null;
/** Anywhere a building could ever go, with some room around it. */
const near = (x: number, z: number) => (x > YARD_LAND.x0 - 8 && x < YARD_LAND.x1 + 8 && z > YARD_LAND.z0 - 8 && z < YARD_LAND.z1 + 8) || PLOT_IDS.some((id) => PLOTS[id].build && sdPolygon({ x, z }, PLOTS[id].line) < 8);
const along = (way: readonly Pt[], r: number, what: Keep['what'], out: Keep[]) => {
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.8));
    for (let k = 0; k <= n; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n; if (near(x, z)) out.push({ x, z, r, what }); }
  }
};
/** Every road, every way the machines and trucks drive, and every way people walk that they do not find for themselves. */
const kept = () => {
  if (keep) return keep;
  keep = [];
  for (const r of ROADS) along(r.points, r.half + 1, 'road', keep);
  for (const l of [...bringLegs(), ...haulLegs(), ...deliverLegs(), ...truckLegs(), ...towLegs(), ...cutLegs(STRIPS), ...sellLegs(), ...shopLegs(), ...shedLegs()]) along(l.path, 1.9, 'way', keep);
  const ends: Pt[] = [HOME, BIN_AT, BENCH_AT, GATE_AT, TAILGATE, CAB, COUNTER, ...Object.values(MATES), PATCH[0], PATCH[PATCH.length - 1]];
  for (const a of ends) for (const b of ends) if (a !== b) along([a, ...walkTo(a, b)], 0.6, 'way', keep);
  along(HAUL_WAY, 0.6, 'way', keep);
  for (const p of ends) keep.push({ x: p.x, z: p.z, r: 1.4, what: 'way' });
  return keep;
};
/** The corners of the ground it needs, `more` metres wider all round. */
export const roomAt = (id: BuildId, at: Pose, more = 0): Pt[] => { const [l, b, r, f] = PLACED[id]!.room; return [[l - more, b - more], [r + more, b - more], [r + more, f + more], [l - more, f + more]].map(([x, z]) => toWorld(at, x, z)); };
const apart = (p: Pt[], q: Pt[]) => [p, q].some((s) => s.some((a, i) => {
  const b = s[(i + 1) % s.length], nx = a.z - b.z, nz = b.x - a.x, span = (t: Pt[]) => { const v = t.map((c) => c.x * nx + c.z * nz); return [Math.min(...v), Math.max(...v)]; }, [a0, a1] = span(p), [b0, b1] = span(q);
  return a1 <= b0 || b1 <= a0;
}));
const square = (cs: readonly Pt[], more: number): Pt[] => { const xs = cs.map((c) => c.x), zs = cs.map((c) => c.z), x0 = Math.min(...xs) - more, x1 = Math.max(...xs) + more, z0 = Math.min(...zs) - more, z1 = Math.max(...zs) + more; return [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]; };

/** Why it cannot stand here, in words, or null if it can. */
export function blocked(g: Garden, id: BuildId, at: Pose, ground: Ground): string | null {
  const p = PLACED[id]!, me = roomAt(id, at), { x0, z0, x1, z1 } = YARD_LAND, [l, b, r, f] = p.room;
  if (me.some((c) => c.x < x0 || c.x > x1 || c.z < z0 || c.z > z1)) {
    const on = plotAt(at);
    if (!on || !PLOTS[on].build) return on && owns(g, on) ? 'You cannot build on this land yet' : `It has to stand in your yard at Home${PLOT_IDS.some((i) => PLOTS[i].build && owns(g, i)) ? `, or at ${PLOTS.river.name}` : ''}`;
    if (!owns(g, on)) return `${PLOTS[on].name} is not yours yet. Buy it at the sign by the lane`;
    if (me.some((c) => sdPolygon(c, PLOTS[on].line) > -0.5)) return 'Too close to your property line';
  }
  if (FIELDS.some((q) => q.crop !== 'hay' && !apart(me, [{ x: q.x0, z: q.z0 }, { x: q.x1, z: q.z0 }, { x: q.x1, z: q.z1 }, { x: q.x0, z: q.z1 }]))) return 'Things grow here. Find a place beside the field';
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw);
  for (const k of kept()) {
    const dx = k.x - at.x, dz = k.z - at.z, u = dx * c - dz * s, v = dx * s + dz * c;
    if (Math.hypot(Math.max(l - u, 0, u - r), Math.max(b - v, 0, v - f)) < k.r) return k.what === 'road' ? 'Too close to the road' : 'People and machines need this way through';
  }
  for (const o of FARMYARD) { const box = 'box' in o.solid ? o.solid.box : [-o.solid.round, -o.solid.round, o.solid.round, o.solid.round], [a, d, e, h] = box; if (!apart(me, [[a - 1.5, d - 1.5], [e + 1.5, d - 1.5], [e + 1.5, h + 1.5], [a - 1.5, h + 1.5]].map(([x, z]) => toWorld(o, x, z)))) return 'Too close to another building'; }
  for (const o of BUILD_IDS) if (o !== id && !(PLACED[o] && !started(g, o)) && !apart(me, square(standing(g, o).corners, 1.5))) return has(g, o) ? 'Too close to another building' : `This spot is kept for the ${BUILDS[o].name.toLowerCase()}`;
  if (Math.hypot(g.car.x - at.x, g.car.z - at.z) < 6.5) return 'Your car is in the way';
  const hs: number[] = [];
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const q = toWorld(at, l + ((r - l) * i) / 4, b + ((f - b) * j) / 4);
    if (ground.waterDepthAt(q.x, q.z) > 0) return 'Not in the water';
    if (ground.trunksNear(q.x, q.z, 1).length) return 'A tree is in the way';
    if (ground.wallPush(q.x, q.z, 0.5)) return 'Something is in the way';
    hs.push(ground.heightAt(q.x, q.z));
  }
  // and the gravel in front of it, all the way to the road
  for (let out = f; out < apron(at) - 1; out += 0.8) for (const u of [-2.6, -1.3, 0, 1.3, 2.6]) { const q = toWorld(at, u, out); if (ground.trunksNear(q.x, q.z, 0.9).length) return 'A tree is in the way of its drive'; if (ground.wallPush(q.x, q.z, 0.3)) return 'Something is in the way of its drive'; }
  return Math.max(...hs) - Math.min(...hs) > 0.5 ? 'The ground is too steep' : null;
}

/** How far the middle of a building stands from the middle of the road it lines up with, when you let it. */
export const SETBACK = 9.5;
/** How near to that line it has to be to slip onto it, and how near a road has to be to line up with (m). */
const SLIP = 2, NEAR_ROAD = 45;
/** Lined up with the nearest road, its front to it, then turned by quarters. On the line the other buildings keep, if it is close to it. */
export function lineUp(x: number, z: number, quarters: number): Pose {
  let best = Infinity, on: Pt = { x, z };
  for (const r of ROADS) for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i], ex = b.x - a.x, ez = b.z - a.z, t = ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez), k = Math.max(0, Math.min(1, t)), d = Math.hypot(a.x + ex * k - x, a.z + ez * k - z);
    if (d < best - 1e-6) { best = d; on = { x: a.x + ex * t, z: a.z + ez * t }; } // square to the road, also past its end
  }
  const d = Math.hypot(on.x - x, on.z - z), turn = (quarters * Math.PI) / 2;
  if (best > NEAR_ROAD || d < 0.01) return { x, z, yaw: turn };
  const ux = (x - on.x) / d, uz = (z - on.z) / d, to = Math.abs(d - SETBACK) < SLIP ? SETBACK : d;
  return { x: on.x + ux * to, z: on.z + uz * to, yaw: Math.atan2(-ux, -uz) + turn };
}

/** How far out in front its gravel runs: to the road if it looks at one close by, else a few steps. */
export function apron(at: Pose, short = 3.6, long = 9.5): number {
  for (let out = short; out <= long; out += 0.1) { const p = toWorld(at, 0, out); if (ROADS.some((r) => r.points.some((b, i) => { if (!i) return false; const a = r.points[i - 1], ex = b.x - a.x, ez = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * ex + (p.z - a.z) * ez) / (ex * ex + ez * ez))); return Math.hypot(a.x + ex * t - p.x, a.z + ez * t - p.z) < r.half - 0.1; }))) return out; }
  return short;
}

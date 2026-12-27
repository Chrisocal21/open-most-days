/** The farm's machines, with nothing about how they look: where they are parked, the ways they drive, and what they hold. The farmhand drives them (farmhand.ts). */
import { catmullRomAt } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import { STRIPS, WEST, eastOf, short, stripBeds } from './field';
import { CROP_IDS, bedKey, total, type Goods } from './garden';
import type { Grain } from './needs';

type Pose = Pt & { yaw: number };
const EAST = Math.PI / 2;
/** The parked tractor, looking east. Its plow rides this far behind its middle. */
export const PARK: Pose = { x: -243, z: -88, yaw: EAST };
export const TOW = 3.4;
/** How far behind the tractor's middle the seeder's middle is, and the discs that open the ground (m). */
export const SEEDER = 3.92, DRILL = 4.62;
/** How far ahead of the harvester's middle it cuts. Its pipe: where it turns, and how long it is. */
export const CUTTER = 3.7, PIPE = { x: -1.2, y: 2.72, z: 0.35, long: 3.7 };
/** The harvester pours in two places: first beside the truck, then beside the trailer, where it is parked. */
export const HARVESTER: Pose = { x: -254, z: -80, yaw: EAST };
const FIRST: Pt = { x: -276, z: HARVESTER.z }, LANE = HARVESTER.z - PIPE.x + PIPE.long;
/** The parked truck and trailer, each with the middle of its bed under the end of the pipe. */
export const TRUCK: Pose = { x: FIRST.x + PIPE.z + 1.7, z: LANE, yaw: EAST }, TRAILER: Pose = { x: HARVESTER.x + PIPE.z, z: LANE, yaw: EAST };
/** On foot, the way in between the parked machines. */
export const GAP: Pt = { x: -246, z: -77.2 };
/** From the tractor's middle back to its bar, and from the trailer's middle on to its eye (m). */
export const BAR = 1.9, EYE = 3.36;
/** The grate by the market that the harvest is poured into (m). */
export const GRATE = { x: -177.8, z: 1, wide: 2.8, deep: 1.7 };

/** How many each holds. Between them, more than the whole field can give. */
export const HOLDS = { truck: 4000, trailer: 7000 };
/** Move up to `n` across, as many as there is room for. Returns how many went. */
export function pour(from: Goods, into: Goods, n: number, what: keyof typeof HOLDS): number {
  let left = Math.min(n, HOLDS[what] - total(into)), put = 0;
  for (const c of CROP_IDS) { const k = Math.max(0, Math.min(from[c], left)); from[c] -= k; into[c] += k; left -= k; put += k; }
  return put;
}
/** Empty the tank into the truck, and what does not fit into the trailer. */
export function settle(g: Grain): void { pour(g.tank, g.truck, Infinity, 'truck'); pour(g.tank, g.trailer, Infinity, 'trailer'); }

/** What happens at the end of a leg. */
export type Flow = 'pipe' | 'tip' | 'chute';
export type Leg = { path: Pt[]; /** The fastest it goes (m/s). */ top: number; back?: true; stop?: Flow | 'hitch' | 'unhitch' };

const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
/** A way through these points, a hand's width apart and smooth in the turns. */
function smooth(at: Pt[]): Pt[] {
  const out: Pt[] = [], end = at[at.length - 1];
  for (let i = 0; i < at.length - 1; i++) { const n = Math.max(1, Math.ceil(far(at[i], at[i + 1]) / 0.05)); for (let k = 0; k < n; k++) { const p = catmullRomAt(at, i + k / n); if (!out.length || far(p, out[out.length - 1]) >= 0.25) out.push(p); } }
  return [...out, { x: end.x, z: end.z }];
}
const P = (x: number, z: number): Pt => ({ x, z });

/** The order he drives strips in. The long ones reach across behind your corner, so he goes to and from them round the west end: an even number of them, after a short one. Now and then that means a trip with nothing to do. */
function round(wanted: number[]): number[] {
  const long = STRIPS.filter((z) => !short(z)), far = long.filter((z) => wanted.includes(z)), near = wanted.filter(short);
  if (!far.length) return near;
  if (far.length % 2) { const i = long.indexOf(far[far.length - 1]); far.push(i + 1 < long.length ? long[i + 1] : long.filter((z) => !far.includes(z))[0]); far.sort((p, q) => q - p); }
  return [near[0] ?? STRIPS[0], ...far, ...near.slice(1).reverse()];
}
/** Up and down each strip, from `start` in the north-east corner and home by one of two ways, for the end it finished at. */
function rounds(wanted: number[], start: Pt[], fromEast: Pt[], fromWest: Pt[]): Pt[] {
  const strips = round(wanted), W = WEST - 5, westLane = W - 3.4, east = (z: number) => eastOf(z) + 5, first = strips[0] + 0.25, eastLane = east(strips[0]) + 3.5, at: Pt[] = [...start];
  if (first < -100) at.push({ x: eastLane, z: -97 }, { x: eastLane, z: first + 3.5 }); else at.push({ x: eastLane, z: first + 2.6 });
  let west = true;
  strips.forEach((s, i) => {
    const z = s + 0.25, next = strips[i + 1] + 0.25, E = east(s), lane = west ? westLane : E + 3.5, way = Math.sign(next - z);
    at.push(...(west ? [E, (E + W) / 2, W] : [W, (E + W) / 2, E]).map((x) => ({ x, z })));
    if (i < strips.length - 1) at.push(...(Math.abs(z - next) < 8 ? [{ x: lane, z: (z + next) / 2 }] : [{ x: lane, z: z + way * 3.5 }, { x: lane, z: next - way * 3.5 }]));
    west = !west;
  });
  const last = at[at.length - 1].z, lane = west ? eastLane : westLane;
  if (last < -100) at.push({ x: lane, z: last + 3.5 }, { x: lane, z: -96 }); else at.push({ x: lane, z: last + 2.6 });
  return smooth([...at, ...(west ? fromEast : fromWest)]);
}
const HOMEWARD = [P(-236, -92.2), P(-247, -92.2), P(-252.5, -90.2), P(-249, PARK.z), PARK];
/** The tractor's way over the field, with the plow or the seeder. */
export const drivePath = (wanted: number[]) => rounds(wanted, [PARK, P(-237, -88.4), P(-231.5, -91)], HOMEWARD, [P(-279, -90), P(-266, PARK.z), P(-252, PARK.z), PARK]);

/** The harvester: over the field, to a stop beside the truck, and on to its own place beside the trailer. */
export const cutLegs = (wanted: number[]): Leg[] => [
  { path: rounds(wanted, [HARVESTER, P(-243, -79.6), P(-233.5, -82), P(-230.5, -88)], [P(-230.6, -88), P(-233, -76), P(-242, -69.5), P(-256, -67), P(-274, -67.5), P(-285, -71), P(-287, -77), P(-283, -79.8), FIRST], [P(-285, -90), P(-287.5, -85), P(-285, -80.6), P(-281, -80), FIRST]), top: 2.8, stop: 'pipe' },
  { path: smooth([FIRST, P(-265, HARVESTER.z), HARVESTER]), top: 2.5, stop: 'pipe' },
];

/** From the farm lane down the drive, round on the highway, and up beside the market with the grate behind. `ends` is where the front of the pull stops. */
const DOWN = [P(-236, -64.4), P(-215, -64), P(-194, -63.6), P(-185.5, -60), P(-182.4, -50), P(-182.4, -28), P(-182.6, -8), P(-184.6, 1), P(-185.4, 7), P(-181.6, 11.4), P(-177.8, 8), P(-177.6, 3)];
const up = (z: number) => [P(-178, z), P(-179.3, z - 6), P(-181.6, z - 14), P(-182, -34), P(-182, -52), P(-185.6, -60.6), P(-194, -63.8), P(-215, -64), P(-236, -64.4)];
const TIPS = GRATE.z - 4.3, CHUTES = GRATE.z - BAR - EYE;
export const truckLegs = (): Leg[] => [
  { path: smooth([TRUCK, P(-267, -73.4), P(-258, -68.8), P(-247, -66.6), ...DOWN, P(-178, TIPS)]), top: 8, stop: 'tip' },
  { path: smooth([...up(TIPS), P(-256, -66.6), P(-274, -67), P(-284.5, -69), P(-287.4, -72.2), P(-284.8, LANE), P(-280, LANE), TRUCK]), top: 8 },
];
/** The tractor backs up to the trailer, takes it down and back, and goes home without it. */
const BEFORE = TRAILER.x + EYE + BAR;
export const towLegs = (): Leg[] => [
  { path: smooth([PARK, P(-236, -87), P(-231, -81.5), P(-233, -70.5), P(-240, -66.6), P(-246, -68.2), P(-247.4, -72), P(-244.4, -74.9), P(-238, LANE)]), top: 3 },
  { path: smooth([P(-238, LANE), P(BEFORE, LANE)]), top: 1.2, back: true, stop: 'hitch' },
  { path: smooth([P(BEFORE, LANE), P(-243, -74), P(-237, -68), P(-226, -64.2), ...DOWN.slice(1), P(-178, CHUTES)]), top: 6, stop: 'chute' },
  { path: smooth([...up(CHUTES), P(-250, -64.6), P(-258, -62.6), P(-265.6, -64.4), P(-268.2, -70), P(-264.4, -74.6), P(-260, LANE), P(-258, LANE), P(BEFORE, LANE)]), top: 6, stop: 'unhitch' },
  { path: smooth([P(BEFORE, LANE), P(-240, -76), P(-232.5, -80), P(-231, -87), ...HOMEWARD]), top: 3 },
];

let track: Set<string> | null = null;
/** Is this square where a machine drives, works or stands? Nothing solid may be put there. */
export function onTrack(x: number, z: number): boolean {
  if (!track) {
    track = new Set();
    const add = (p: Pt, r: number) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) track!.add(bedKey(Math.floor(p.x) + i, Math.floor(p.z) + j)); };
    for (const way of [STRIPS, STRIPS.slice(1), ...STRIPS.map((z) => [z])]) { for (const p of drivePath(way)) add(p, 2); for (const { path } of cutLegs(way)) for (const p of path) add(p, 3); }
    for (const { path } of [...truckLegs(), ...towLegs()]) for (const p of path) add(p, 2);
    for (const p of [TRUCK, TRAILER, HARVESTER]) for (let d = -4; d <= 4; d++) add(P(p.x + d, p.z), 2);
    for (const s of STRIPS) for (const b of stripBeds(s)) track.add(bedKey(b.x, b.z));
  }
  return track.has(bedKey(x, z));
}

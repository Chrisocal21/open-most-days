/** The farm's machines, with nothing about how they look: where they are parked, the ways they drive, and what they hold. The farmhand drives them (farmhand.ts). */
import { catmullRomAt } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import { toWorld } from '../world/farmyard';
import { ROADS } from '../world/plan';
import { STRIPS, WEST, eastOf, short, stripBeds } from './field';
import { CROP_IDS, bedKey, total, type Goods } from './garden';
import type { Grain } from './needs';
import { STAND } from './spots';

type Pose = Pt & { yaw: number };
const EAST = Math.PI / 2;
/** The yard the big machines are kept in lies along the south side of the farm lane and is laid out from it, so it always lines up: metres west along the lane from its bend, and metres south from its middle. */
const [, BEND, CORNER] = ROADS.find((r) => r.name === 'Bridge lane')!.points, LONG = Math.hypot(CORNER.x - BEND.x, CORNER.z - BEND.z), along: Pt = { x: (CORNER.x - BEND.x) / LONG, z: (CORNER.z - BEND.z) / LONG };
export const yard = (west: number, south: number): Pt => ({ x: BEND.x + along.x * west + along.z * south, z: BEND.z + along.z * west - along.x * south });
export const inYard = (p: Pt) => { const x = p.x - BEND.x, z = p.z - BEND.z; return { west: x * along.x + z * along.z, south: x * along.z - z * along.x }; };
/** The way the machines there look, west along the lane, and the way that looks south, away from it. */
export const WESTWARD = Math.atan2(along.x, along.z), SOUTHWARD = Math.atan2(along.z, -along.x);
/** The parked tractor, looking east. Its plow rides this far behind its middle. */
export const PARK: Pose = { x: -243, z: -88, yaw: EAST };
export const TOW = 3.4;
/** How far behind the tractor's middle the seeder's middle is, and the discs that open the ground (m). */
export const SEEDER = 3.92, DRILL = 4.62;
/** How far ahead of the harvester's middle it cuts. Its pipe: where it turns, and how long it is. */
export const CUTTER = 3.7, PIPE = { x: -1.2, y: 2.72, z: 0.35, long: 3.7 };
/** The harvester pours in two places: first beside the truck, then beside the trailer, where it is parked. How far west those are, and how far south the two rows are. */
const FIRST = 17, LAST = 39, ROW = 13, LANE = ROW + PIPE.x - PIPE.long;
export const HARVESTER: Pose = { ...yard(LAST, ROW), yaw: WESTWARD };
/** The parked truck and trailer, each with the middle of its bed under the end of the pipe. */
const TRUCK_AT = FIRST + PIPE.z + 1.7, TRAILER_AT = LAST + PIPE.z;
export const TRUCK: Pose = { ...yard(TRUCK_AT, LANE), yaw: WESTWARD }, TRAILER: Pose = { ...yard(TRAILER_AT, LANE), yaw: WESTWARD };
/** On foot, the way in between the two rows, from the end by the house, and where you climb into the harvester and the truck. */
export const GAP: Pt = yard(10, 10.2), CLIMB = { harvester: yard(LAST + 1, 10.2), truck: yard(TRUCK_AT + 1.4, 10.2), trailer: yard(TRAILER_AT, 10) };
/** From the tractor's middle back to its bar, and from the trailer's middle on to its eye (m). */
export const BAR = 1.9, EYE = 3.36;
/** The grate at the west end of the market that the harvest is poured into (m). */
export const GRATE = { x: STAND.x - 8.4, z: STAND.z + 3.6, wide: 2.8, deep: 1.7 };

/** The two pits the silos fill from: one the truck backs up to, outside the east end, and one under the parked trailer. */
export const PITS = [yard(3.2, LANE), yard(TRAILER_AT, LANE - 0.5)];

/** The farm storage, east of the lane by the red barn, with its front looking west at it. Places there are in its own metres: to the south, and out from its middle. */
export const SHED: Pose = { x: -157, z: -128, yaw: -Math.PI / 2 };
export const atShed = (x: number, out: number): Pt => toWorld(SHED, x, out);
/** The grate in front of it. The truck backs up to it from the lane, and the trailer drives over it. */
export const HOPPER = atShed(0, 13);

/** How many each holds. Between them, more than the whole field can give. */
export const HOLDS = { truck: 8000, trailer: 14000 };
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
export type Leg = { path: Pt[]; /** The fastest it goes (m/s). */ top: number; back?: true; stop?: Flow | 'hitch' | 'unhitch' | 'load' | 'sell' | 'drop' };

const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
/** A way through these points, a hand's width apart and smooth in the turns. */
export function smooth(at: Pt[]): Pt[] {
  const out: Pt[] = [], end = at[at.length - 1];
  for (let i = 0; i < at.length - 1; i++) { const n = Math.max(1, Math.ceil(far(at[i], at[i + 1]) / 0.05)); for (let k = 0; k < n; k++) { const p = catmullRomAt(at, i + k / n); if (!out.length || far(p, out[out.length - 1]) >= 0.25) out.push(p); } }
  return [...out, { x: end.x, z: end.z }];
}
const P = (x: number, z: number): Pt => ({ x, z });
type Moving = Pose & { speed: number };
/** Drive on for `dt` along a leg from `at`, a place in its path. Slower round a bend, and gently to a stop. Returns the new place. */
export function follow(m: Moving, leg: Leg, at: number, dt: number, fast = leg.top): number {
  const { path } = leg, end = path.length - 1, i = Math.min(end - 1, Math.floor(at)), a = path[i], b = path[i + 1], ahead = path[Math.min(end, i + 6)], back = path[Math.max(0, i - 6)];
  const bend = Math.abs(Math.atan2((ahead.x - b.x) * (a.z - back.z) - (ahead.z - b.z) * (a.x - back.x), (ahead.x - b.x) * (a.x - back.x) + (ahead.z - b.z) * (a.z - back.z))), top = Math.min(fast, Math.sqrt((2.6 * 1.5) / Math.max(1e-3, bend)), leg.stop ? 0.3 + Math.sqrt(2 * (end - at) * 0.25) : Infinity);
  m.speed = Math.min(top, m.speed + (fast - m.speed) * Math.min(1, dt * 1.2));
  at = Math.min(end, at + (m.speed * dt) / 0.25); // the points are about a quarter metre apart
  const j = Math.min(end - 1, Math.floor(at)), p = path[j], q = path[j + 1], k = at - j, turn = far(ahead, back) > 0.1 ? Math.atan2(ahead.x - back.x, ahead.z - back.z) + (leg.back ? Math.PI : 0) : m.yaw;
  m.x = p.x + (q.x - p.x) * k; m.z = p.z + (q.z - p.z) * k;
  m.yaw += Math.atan2(Math.sin(turn - m.yaw), Math.cos(turn - m.yaw)) * Math.min(1, dt * Math.max(5, m.speed * 2.5));
  return at;
}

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

/** The harvester: out of the west end and over the field, in at the east end to a stop beside the truck, and on to its own place beside the trailer. */
const IN = [P(-229.8, -62), yard(-4, 10.5), yard(3, ROW), yard(10, ROW), yard(FIRST, ROW)];
export const cutLegs = (wanted: number[]): Leg[] => [
  { path: rounds(wanted, [HARVESTER, yard(45.5, 12.4), yard(50.5, 8), yard(51, 0.5), yard(46.5, -7.5), P(-268, -81), P(-243, -79.6), P(-233.5, -82), P(-230.5, -88)], [P(-230.6, -88), P(-229.6, -76), ...IN], [P(-283, -88), P(-276, -81), P(-262, -79.5), P(-246, -79), P(-234, -77), P(-229.6, -70.5), ...IN]), top: 2.8, stop: 'pipe' },
  { path: smooth([yard(FIRST, ROW), yard(28, ROW), HARVESTER]), top: 2.5, stop: 'pipe' },
];

/** Down the drive, west along the highway on its own side of the road, and in at the market. */
export const TO_HIGHWAY = [P(-182.4, -50), P(-182.4, -28), P(-182.4, -8), P(-182.6, 0), P(-184.4, 5.4), P(-190, 7), P(-198, 6.2), P(-222, 6.1)];
/** Out of the market, back east, and up the drive. */
export const FROM_MARKET = [P(-247, 9.9), P(-225, 9.9), P(-200, 9.9), P(-190, 9), P(-184.4, 5.4), P(-182, -1), P(-181.8, -10), P(-181.8, -28), P(-182, -52)];
/** From the farm lane to the market, with the grate behind. `ends` is where the front of the pull stops. Then on round behind the market, and home. */
const DOWN = [P(-236, -64.4), P(-215, -64), P(-194, -63.6), P(-185.5, -60), ...TO_HIGHWAY, P(-238, 6), P(-246, 4.4), P(-251.6, -0.5), P(GRATE.x + 0.1, -6.5)];
const up = (z: number) => [P(GRATE.x, z), P(GRATE.x, z - 3), P(GRATE.x - 1.8, z - 7.2), P(GRATE.x - 6, z - 9), P(GRATE.x - 10.2, z - 7.2), P(GRATE.x - 12, z - 3), P(GRATE.x - 12, -8), P(-265.4, 0), P(-262, 6.5), P(-255.5, 9.6), ...FROM_MARKET, P(-185.6, -60.6), P(-194, -63.8), P(-215, -64), P(-236, -64.4)];
const TIPS = GRATE.z - 4.3, CHUTES = GRATE.z - BAR - EYE;
export const truckLegs = (): Leg[] => [
  { path: smooth([TRUCK, yard(24.5, 7), yard(31, 1.8), yard(38, -1), yard(46, -2.5), yard(51, -7.5), yard(48.5, -13), yard(41.5, -13.5), yard(32, -7), yard(23, -1.2), yard(14, 0), ...DOWN, P(GRATE.x, TIPS)]), top: 8, stop: 'tip' },
  { path: smooth([...up(TIPS), yard(5, 3.4), yard(11, LANE - 0.6), yard(15, LANE), TRUCK]), top: 8 },
];
/** The tractor goes along the lane past the trailer and backs up to it, takes it down and back, and goes home without it. */
const BEFORE = TRAILER_AT + EYE + BAR, PAST = BEFORE + 9;
export const towLegs = (): Leg[] => [
  { path: smooth([PARK, P(-236, -87), P(-231, -81.5), P(-231, -72), yard(1, -0.6), yard(12, 0), yard(28, 0), yard(40, 0.2), yard(46, 3), yard(50, LANE - 0.8), yard(PAST, LANE)]), top: 3 },
  { path: smooth([yard(PAST, LANE), yard(BEFORE, LANE)]), top: 1.2, back: true, stop: 'hitch' },
  { path: smooth([yard(BEFORE, LANE), yard(49, 7), yard(52, 2.5), yard(52.3, -4), yard(48.5, -9.5), yard(42, -11.5), yard(33, -7.5), yard(23, -1.2), yard(14, 0), ...DOWN, P(GRATE.x, CHUTES)]), top: 6, stop: 'chute' },
  { path: smooth([...up(CHUTES), yard(12, 0), yard(20, 0.2), yard(27, 4), yard(33, LANE), yard(38, LANE + 0.2), yard(BEFORE, LANE)]), top: 6, stop: 'unhitch' },
  { path: smooth([yard(BEFORE, LANE), yard(49, 7), yard(52, 1.5), yard(51, -7), P(-272, -86.5), P(-262, PARK.z), P(-252, PARK.z), PARK]), top: 3 },
];

/** To the silos: the truck backs up to its pit, tips, and drives in again. The trailer is over its own, so he only opens it. */
const TIPPING = yard(7.5, LANE);
export const storeLegs = (): Leg[] => [{ path: smooth([TRUCK, TIPPING]), top: 1.6, back: true, stop: 'tip' }, { path: smooth([TIPPING, TRUCK]), top: 2.5 }];
export const drainLegs = (): Leg[] => [{ path: [CLIMB.trailer, CLIMB.trailer], top: 1, stop: 'chute' }];

/** To the farm storage: up the drive and past it, back to the grate, tip, and home the same way. */
const TURN_IN = [P(-236, -64.4), P(-215, -64), P(-196, -64.4), P(-187, -67), P(-182.6, -74), P(-182, -90)], GO_HOME = [P(-182, -90), P(-182.6, -72), P(-187, -65.5), P(-196, -63.8), P(-215, -64), P(-236, -64.4)];
const PASSED = P(-178.4, -138), TIPPED = P(HOPPER.x - 4.6, HOPPER.z);
export const bringLegs = (): Leg[] => [
  { path: smooth([TRUCK, yard(24.5, 7), yard(31, 1.8), yard(38, -1), yard(46, -2.5), yard(51, -7.5), yard(48.5, -13), yard(41.5, -13.5), yard(32, -7), yard(23, -1.2), yard(14, 0), ...TURN_IN, P(-181.6, -112), P(-179.6, -125), PASSED]), top: 8 },
  { path: smooth([PASSED, P(-178.2, -134), P(-177.2, -130), TIPPED]), top: 1.4, back: true, stop: 'tip' },
  { path: smooth([TIPPED, P(-178.6, -127), P(-181.4, -122), P(-182, -112), ...GO_HOME, yard(5, 3.4), yard(11, LANE - 0.6), yard(15, LANE), TRUCK]), top: 8 },
];
/** From the storage to the market: backed up to the grate for a load, down the drive to tip it, and home. */
export const deliverLegs = (): Leg[] => {
  const [there, back] = bringLegs(), [, home] = truckLegs();
  return [there, { ...back, stop: 'load' }, { path: smooth([TIPPED, P(-178.6, -127), P(-181.4, -122), P(-182, -112), P(-182, -90), P(-182.4, -72), ...DOWN.slice(4), P(GRATE.x, TIPS)]), top: 8, stop: 'tip' }, home];
};
/** The trailer goes round in a ring, over the grate. */
const OVER = P(HOPPER.x, HOPPER.z - BAR - EYE);
export const haulLegs = (): Leg[] => {
  const [there, back, , , home] = towLegs();
  return [there, back,
    { path: smooth([yard(BEFORE, LANE), yard(49, 7), yard(52, 2.5), yard(52.3, -4), yard(48.5, -9.5), yard(42, -11.5), yard(33, -7.5), yard(23, -1.2), yard(14, 0), ...TURN_IN, P(-181.9, -106), P(-179.6, -112.5), P(-174.6, -117.4), P(-170.7, -122), P(HOPPER.x, -127), OVER]), top: 6, stop: 'chute' },
    { path: smooth([OVER, P(-170.6, -138), P(-174.2, -141.6), P(-178.4, -139.6), P(-180.6, -133), P(-181.8, -120), P(-182, -106), ...GO_HOME, yard(12, 0), yard(20, 0.2), yard(27, 4), yard(33, LANE), yard(38, LANE + 0.2), yard(BEFORE, LANE)]), top: 6, stop: 'unhitch' },
    home];
};

let track: Set<string> | null = null;
/** Is this square where a machine drives, works or stands? Nothing solid may be put there. */
export function onTrack(x: number, z: number): boolean {
  if (!track) {
    track = new Set();
    const add = (p: Pt, r: number) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) track!.add(bedKey(Math.floor(p.x) + i, Math.floor(p.z) + j)); };
    for (const way of [STRIPS, STRIPS.slice(1), ...STRIPS.map((z) => [z])]) { for (const p of drivePath(way)) add(p, 2); for (const { path } of cutLegs(way)) for (const p of path) add(p, 3); }
    for (const { path } of [...truckLegs(), ...towLegs(), ...storeLegs(), ...bringLegs(), ...deliverLegs(), ...haulLegs()]) for (const p of path) add(p, 2);
    for (const p of [TRUCK, TRAILER, HARVESTER]) for (let d = -4; d <= 4; d++) add(P(p.x + along.x * d, p.z + along.z * d), 2);
    for (const s of STRIPS) for (const b of stripBeds(s)) track.add(bedKey(b.x, b.z));
  }
  return track.has(bedKey(x, z));
}

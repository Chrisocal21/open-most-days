/**
 * The farmhand's day, with nothing about how he looks: he finds the next thing that needs doing among the jobs he has been given,
 * walks to it, does it, and looks again. He works the same garden by the same rules as the player.
 */
import { catmullRomAt } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import { BASKET, CROPS, CROP_IDS, CROP_NAME, POUR_SECONDS, bedKey, dig, middleOf, pick, plant, ripeCount, ripeness, total, water, type Bed, type CropId, type Garden } from './garden';
import { kitchenWork, workKitchen } from './kitchen';
import { STRIPS, WEST, eastOf, short, stripBeds, stripOf } from './field';
import { FIELD, GARDEN, cropFor, needs, sowing, type FieldCrop, type Job } from './needs';
import { unload, type Barrel } from './planters';
import { BOARD, HALF, KITCHEN, STAND, STORE, collect, stock } from './stand';

export type Move = 'idle' | 'walk' | 'run' | 'plant' | 'pick' | 'hoe' | 'water' | 'brow';
/** Something the rest of the game may want to show or play. */
export type Did = { what: 'dug' | 'planted' | 'watered' | 'picked' | 'stocked' | 'collected' | 'plowed' | 'cooked'; x: number; z: number; bed?: Bed; n?: number };

/** Walking with a full basket, and jogging back with it empty (m/s). The tractor, plowing. */
export const WALK = 2, RUN = 3.6, DRIVE = 3;
/** He heads for the stand once he has this many, or when nothing else is ripe, and only if this many of them fit. */
const HAUL = 20, ROOM = 10;
/** He empties a planter crate once it has this many. */
const CRATEFUL = 10;
/** The most he takes each time he bends down: some of a plant's tomatoes, or all of a bed's corn. */
const HANDFUL = 6;
/** Where he waits, and the way from the garden down the drive to the stand. */
export const HOME: Pt = { x: -217.5, z: -90 };
export const WAY: Pt[] = [{ x: -219, z: -92 }, { x: -212, z: -66 }, { x: -183.5, z: -60 }, { x: -181.5, z: -8 }, { x: STAND.x - HALF - 0.6, z: STAND.z + 2.2 }];
const COUNTER: Pt = { x: STAND.x - 2.4, z: STAND.z + 1.1 };
/** Where he stands to cook, and how near he must be to do it before anything else. */
const STOVE: Pt = { x: KITCHEN.x, z: KITCHEN.z + 1.1 }, BY = 10;
/** The parked tractor, looking east. Its plow rides this far behind its middle. */
export const PARK: Pt & { yaw: number } = { x: -243, z: -88, yaw: Math.PI / 2 };
export const TOW = 3.4;
/** How far behind the tractor's middle the seeder's middle is, and the discs that open the ground (m). */
export const SEEDER = 3.92, DRILL = 4.62;

const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = <T>(list: T[], at: Pt, where: (t: T) => Pt): T | undefined => {
  let best: T | undefined, least = Infinity;
  for (const t of list) { const d = far(where(t), at); if (d < least) { least = d; best = t; } }
  return best;
};

/** The way on foot: straight across the garden, or by the drive if one end is down at the road. */
export function walkTo(from: Pt, to: Pt): Pt[] {
  const spot = (p: Pt) => (p.z < -88 ? 0 : WAY.indexOf(nearest(WAY, p, (w) => w)!)), a = spot(from), b = spot(to);
  if (!a && !b) return [to];
  return [...(a <= b ? WAY.slice(a, b + 1) : WAY.slice(b, a + 1).reverse()), to];
}
/** The order he drives strips in. The long ones reach across behind your corner, so he goes to and from them round the west end: an even number of them, after a short one. Now and then that means a trip with nothing to do. */
function round(wanted: number[]): number[] {
  const long = STRIPS.filter((z) => !short(z)), far = long.filter((z) => wanted.includes(z)), near = wanted.filter(short);
  if (!far.length) return near;
  if (far.length % 2) { const i = long.indexOf(far[far.length - 1]); far.push(i + 1 < long.length ? long[i + 1] : long.filter((z) => !far.includes(z))[0]); far.sort((p, q) => q - p); }
  return [near[0] ?? STRIPS[0], ...far, ...near.slice(1).reverse()];
}
/** The tractor's way: round to the first strip, up and down each one, and home round the end it finished at. Points a hand's width apart, smooth in the turns. */
export function drivePath(wanted: number[]): Pt[] {
  const strips = round(wanted), W = WEST - 5, westLane = W - 3.4, east = (z: number) => eastOf(z) + 5, first = strips[0] + 0.25, eastLane = east(strips[0]) + 3.5, at: Pt[] = [PARK, { x: -237, z: -88.4 }, { x: eastLane - 1, z: -91 }];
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
  if (west) at.push({ x: -236, z: -92.2 }, { x: -247, z: -92.2 }, { x: -252.5, z: -90.2 }, { x: -249, z: PARK.z });
  else at.push({ x: W + 1, z: -90 }, { x: -266, z: PARK.z }, { x: -252, z: PARK.z });
  at.push(PARK);
  const out: Pt[] = [];
  for (let i = 0; i < at.length - 1; i++) { const n = Math.max(1, Math.ceil(far(at[i], at[i + 1]) / 0.05)); for (let k = 0; k < n; k++) { const p = catmullRomAt(at, i + k / n); if (!out.length || far(p, out[out.length - 1]) >= 0.25) out.push(p); } }
  return [...out, { x: PARK.x, z: PARK.z }];
}

let track: Set<string> | null = null;
/** Is this square where the tractor drives or plows? Nothing solid may stand there. */
export function onTrack(x: number, z: number): boolean {
  if (!track) {
    track = new Set();
    for (const way of [STRIPS, STRIPS.slice(1), ...STRIPS.map((z) => [z])]) for (const p of drivePath(way)) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) track.add(bedKey(Math.floor(p.x) + i, Math.floor(p.z) + j));
    for (const s of STRIPS) for (const b of stripBeds(s)) track.add(bedKey(b.x, b.z));
  }
  return track.has(bedKey(x, z));
}

/** Damp hours the first ripe thing in a bed has hung there. */
const waited = (b: Bed) => b.plant!.grown - Math.min(...b.plant!.set) - CROPS[b.plant!.crop].ripening;

type Task = { job: Job | 'home'; text: string; path: Pt[]; face: Pt | null; move: Move; seconds: number; /** When in the act it happens, 0 to 1. */ hit: number; act: () => void; /** Still worth doing? */ still: () => boolean };

export class Farmhand {
  x = HOME.x; z = HOME.z; yaw = Math.PI; speed = 0;
  move: Move = 'idle';
  /** How long the thing he is doing takes, so the movement can be fitted to it. */
  seconds = 0;
  /** What he would say he is doing. */
  doing = 'Waiting for a job';
  pouring = false;
  readonly tractor = { ...PARK, driving: false, speed: 0, /** How far the plow or the seeder is let down, 0 to 1. */ down: 0, /** Pulling the seeder, with the plow left at home. */ seeding: false };
  private task: Task | null = null;
  private acting = -1;
  private done = false;
  private drive: { path: Pt[]; at: number; strips: number[]; seeding: boolean } | null = null;
  private rest = 0;

  constructor(private readonly g: Garden, private readonly did: (d: Did) => void) {}

  get job(): Job | null { return this.drive ? (this.drive.seeding ? this.g.hand.jobs.corn ? 'corn' : FIELD.find((c) => this.g.hand.jobs[c]) ?? 'plow' : 'plow') : this.task && this.task.job !== 'home' ? this.task.job : null; }

  update(dt: number): void {
    this.pouring = false;
    if (this.drive) return this.driving(dt);
    this.rest -= dt;
    if ((!this.task || (this.task.job === 'home' && this.acting < 0)) && this.rest <= 0) {
      const next = this.next();
      this.rest = 0.5;
      if (next && !(next.job === 'home' && this.task)) { this.task = next; this.acting = -1; }
    }
    const t = this.task;
    if (!t) { this.stand(); return; }
    if (this.acting < 0) {
      if (!t.still()) { this.task = null; this.rest = 0; return; }
      if (this.walk(dt, t.path)) { this.acting = 0; this.done = false; if (t.face) this.yaw = Math.atan2(t.face.x - this.x, t.face.z - this.z); }
      return;
    }
    this.speed = 0; this.move = t.move; this.seconds = t.seconds;
    this.acting += dt;
    if (t.job === 'water') { this.pouring = this.acting > 0.3 && this.acting < t.seconds - 0.2; }
    if (!this.done && this.acting >= t.seconds * t.hit) { this.done = true; t.act(); }
    if (this.acting >= t.seconds) { this.task = null; this.acting = -1; this.rest = 0; }
  }

  private stand() {
    this.speed = 0; this.move = 'idle';
    this.doing = Object.values(this.g.hand.jobs).some(Boolean) ? 'All caught up' : 'Waiting for a job';
  }
  /** One step along the path. True once he is there. */
  private walk(dt: number, path: Pt[]): boolean {
    let left = (this.speed = total(this.g.hand.load) || path.length < 2 && far(this, path[0]) < 6 ? WALK : RUN) * dt;
    this.move = this.speed === WALK ? 'walk' : 'run';
    while (path.length) {
      const to = path[0], d = far(this, to);
      if (d > 1e-3) {
        const want = Math.atan2(to.x - this.x, to.z - this.z), off = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw));
        this.yaw += off * Math.min(1, dt * 9);
      }
      if (d > left) { this.x += ((to.x - this.x) / d) * left; this.z += ((to.z - this.z) / d) * left; return false; }
      this.x = to.x; this.z = to.z; left -= d;
      path.shift();
    }
    return true;
  }
  /** Beside a bed, on the side with no bed if there is one. */
  private beside(b: Pt): Pt {
    const m = middleOf(b), sides = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([x, z]) => !this.g.beds.has(bedKey(b.x + x, b.z + z)) && !this.g.barrels.has(bedKey(b.x + x, b.z + z)));
    return nearest((sides.length ? sides : [[0, 1]]).map(([x, z]) => ({ x: m.x + x * 0.8, z: m.z + z * 0.8 })), this, (p) => p)!;
  }

  /** The next thing that needs doing. */
  private next(): Task | null {
    const { g } = this, { jobs } = g.hand, load = total(g.hand.load), n = needs(g), full = load >= BASKET;
    const at = <T extends Pt>(list: T[]) => nearest(list, this, middleOf);
    const work = (job: Job, text: string, b: Pt, move: Move, seconds: number, hit: number, act: () => void, still: () => boolean): Task => ({ job, text, path: walkTo(this, this.beside(b)), face: middleOf(b), move, seconds, hit, act, still: () => g.hand.jobs[job] && still() });
    const set = (t: Task) => { this.doing = t.text; return t; };
    const visit = (text: string): Task => ({ job: 'stand', text, path: walkTo(this, COUNTER), face: { x: COUNTER.x, z: STAND.z }, move: 'plant', seconds: 2, hit: 0.5, still: () => g.hand.jobs.stand, act: () => {
      let put = 0;
      for (const c of CROP_IDS) { const k = stock(g.stand, c, g.hand.load[c]); g.hand.load[c] -= k; put += k; }
      const got = collect(g.stand);
      if (put) this.did({ what: 'stocked', ...COUNTER, n: put });
      if (got) this.did({ what: 'collected', ...COUNTER, n: got });
    } });
    const pickable = jobs.pick && !full ? n.ripe : [], crates = jobs.pick && !full ? n.crates.filter((c) => total(c.crate) >= CRATEFUL) : [];
    const fits = CROP_IDS.reduce((s, c) => s + Math.min(g.hand.load[c], STORE - g.stand.shelf[c]), 0);
    if (jobs.stand && load && fits >= Math.min(load, ROOM) && (load >= HAUL || !(pickable.length || crates.length))) return set(visit('Taking the harvest to the stand'));
    // while he is down at the stand he cooks before he goes; otherwise only when nothing else wants doing
    const food = jobs.cook ? kitchenWork(g) : null, by = far(this, STOVE) < BY;
    const kitchen = (): Task => ({ job: 'cook', text: 'Cooking at the stand', path: walkTo(this, STOVE), face: { x: STOVE.x + (food!.salads && !food!.off && !food!.on ? BOARD : 0), z: KITCHEN.z }, move: 'plant', seconds: 2.6, hit: 0.6, still: () => g.hand.jobs.cook, act: () => { if (workKitchen(g)) this.did({ what: 'cooked', ...STOVE }); } });
    if (food && by && food.off + food.on + food.salads) return set(kitchen());
    let b: Bed | undefined, c: Barrel | undefined, s: Pt | undefined;
    if (jobs.water && (b = at(n.dry))) { const d = b; return set(work('water', 'Watering', d, 'water', POUR_SECONDS + 0.7, 0.6, () => { water(g, d.x, d.z, POUR_SECONDS * 1.2); this.did({ what: 'watered', ...middleOf(d), bed: d }); }, () => d.wet < 0.9)); }
    const drilled = new Set(n.drill.map((z) => STRIPS.indexOf(z)));
    const sow = (crop: CropId) => { const job = sowing(crop), d = jobs[job] && at(n.drill.length ? n.empty[crop].filter((b) => b.box || !drilled.has(stripOf(b))) : n.empty[crop]); return d ? work(job, `Planting ${CROP_NAME[crop][1]}`, d, 'plant', 1.8, 0.6, () => { if (plant(g, d.x, d.z, crop)) this.did({ what: 'planted', ...middleOf(d), bed: d }); }, () => !d.plant) : null; };
    const seed = [...GARDEN, ...FIELD].reduce((t: Task | null, c) => t ?? sow(c), null);
    if (seed) return set(seed);
    // the tractor goes before the picking: a whole field ripens at once and is never quite picked
    if ((jobs.plow && n.strips.length) || n.drill.length) {
      const seeding = !(jobs.plow && n.strips.length), wanted = () => (seeding ? needs(g).drill : needs(g).strips);
      return set({ job: seeding ? sowing(cropFor({ x: WEST, z: n.drill[0] }, jobs)) : 'plow', text: 'Walking to the tractor', path: walkTo(this, { x: PARK.x + 0.4, z: PARK.z + 1.9 }), face: PARK, move: 'idle', seconds: 0.5, hit: 1, still: () => (seeding ? FIELD.some((c) => g.hand.jobs[c]) : g.hand.jobs.plow), act: () => {
        const strips = wanted();
        if (!strips.length) return;
        this.drive = { path: drivePath(strips), at: 0, strips, seeding };
        Object.assign(this.tractor, { driving: true, seeding }); this.doing = seeding ? 'Seeding the field' : 'Plowing the field';
      } });
    }
    if ((c = at(crates))) { const d = c; return set(work('pick', 'Emptying a planter crate', d, 'pick', 2.2, 0.55, () => { const got = unload(d, g.hand.load); if (got) this.did({ what: 'picked', ...middleOf(d), n: got }); }, () => total(d.crate) > 0 && g.barrels.has(bedKey(d.x, d.z)))); }
    // each trip starts at whatever has been ripe the longest, wherever it is, and goes on to what is near
    if ((b = load ? at(pickable) : pickable.reduce((m: Bed | undefined, d) => (!m || waited(d) > waited(m) ? d : m), undefined))) {
      const d = b, p = d.plant!;
      return set(work('pick', `Picking ${CROP_NAME[p.crop][1]}`, d, 'pick', 2.2, 0.55, () => {
        let got = 0;
        for (let i = 0; i < p.set.length && got < HANDFUL; i++) if (ripeness(p, i) >= 1 && pick(g, d.x, d.z, i, g.hand)) got++;
        if (got) this.did({ what: 'picked', ...middleOf(d), bed: d, n: got });
      }, () => ripeCount(p) > 0));
    }
    if (jobs.dig && (s = at(n.patch))) { const d = s; return set(work('dig', 'Digging beds', d, 'hoe', 2, 0.5, () => { if (dig(g, d.x, d.z)) this.did({ what: 'dug', ...middleOf(d) }); }, () => !g.beds.has(bedKey(d.x, d.z)))); }
    if (jobs.stand && g.stand.box >= 20 && !load) return set(visit('Fetching the cash from the stand'));
    if (food && !load) {
      if (food.off + food.on + food.salads) return set(kitchen());
      if (by && g.kitchen.grill.some(Boolean)) { this.stand(); this.doing = 'Minding the grill'; return null; }
    }
    if (far(this, HOME) > 1) return { job: 'home', text: '', path: walkTo(this, HOME), face: { x: HOME.x + 5, z: HOME.z + 9 }, move: 'brow', seconds: 5, hit: 1, act: () => {}, still: () => true };
    this.stand();
    return null;
  }

  private driving(dt: number) {
    const d = this.drive!, t = this.tractor, { path } = d;
    t.speed += (DRIVE - t.speed) * Math.min(1, dt * 1.2);
    d.at = Math.min(path.length - 1, d.at + (t.speed * dt) / 0.25); // the points are about a quarter metre apart
    const i = Math.min(path.length - 2, Math.floor(d.at)), a = path[i], b = path[i + 1], k = d.at - i;
    t.x = a.x + (b.x - a.x) * k; t.z = a.z + (b.z - a.z) * k;
    const ahead = path[Math.min(path.length - 1, i + 6)], back = path[Math.max(0, i - 6)], want = far(ahead, back) > 0.1 ? Math.atan2(ahead.x - back.x, ahead.z - back.z) : PARK.yaw;
    t.yaw += Math.atan2(Math.sin(want - t.yaw), Math.cos(want - t.yaw)) * Math.min(1, dt * 5);
    // the ground opens under the plow or the discs, not under the wheels
    const tow = d.seeding ? DRILL : TOW, px = t.x - Math.sin(t.yaw) * tow, pz = t.z - Math.cos(t.yaw) * tow, strip = d.strips.find((s) => Math.abs(pz - s - 0.25) < 0.9 && Math.abs(Math.sin(t.yaw)) > 0.9), inside = strip !== undefined && px > WEST - 0.8 && px < eastOf(strip) + 1.8;
    t.down += (Number(inside) - t.down) * Math.min(1, dt * 5);
    if (inside) this.work(strip, px);
    this.x = t.x; this.z = t.z; this.yaw = t.yaw; this.speed = 0; this.move = 'idle';
    if (d.at < path.length - 1) return;
    for (const s of d.strips) this.work(s, null); // nothing is left behind, however long a frame took
    Object.assign(t, PARK, { driving: false, seeding: false, speed: 0, down: 0 });
    this.x = PARK.x + 0.4; this.z = PARK.z + 1.9;
    this.drive = this.task = null; this.acting = -1; this.rest = 0;
  }
  /** Plow or seed the squares of a strip the machine is over at `px`, or all of it. */
  private work(strip: number, px: number | null) {
    const { g } = this, { seeding } = this.drive!;
    for (const s of stripBeds(strip)) {
      const m = middleOf(s);
      if (px !== null && Math.abs(m.x - px) >= 0.8) continue;
      if (!seeding) { if (dig(g, s.x, s.z)) this.did({ what: 'plowed', ...m }); continue; }
      const crop = cropFor(s, g.hand.jobs) as FieldCrop, bed = g.beds.get(bedKey(s.x, s.z));
      if (bed && !bed.box && g.hand.jobs[crop] && plant(g, s.x, s.z, crop)) this.did({ what: 'planted', ...m, bed });
    }
  }
}

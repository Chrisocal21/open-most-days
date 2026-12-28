/**
 * The farmhand's day, with nothing about how he looks: he finds the next thing that needs doing among the jobs he has been given,
 * walks to it, does it, and looks again. He works the same garden by the same rules as the player. Everybody you hire for the farm is one
 * more of these: they share the machines (the `Yard`), and nobody starts on what another is already doing.
 */
import type { Pt } from '../land/valley/types';
import { BASKET, CROPS, CROP_IDS, CROP_NAME, POUR_SECONDS, SLOW, bedKey, cut, dig, middleOf, pick, plant, ripeCount, ripeness, total, water, type Bed, type CropId, type Garden, type Goods } from './garden';
import { BENCH, DRY, FEEDER, NESTS, VEG_BIN, YARD, atCoop, has } from './base';
import { henWork, tend, trade } from './coop';
import { STRIPS, WEST, eastOf, inPlot, stripBeds, stripOf } from './field';
import { BAR, CLIMB, CUTTER, DRILL, EYE, GAP, HARVESTER, PARK, TOW, TRAILER, TRUCK, HOLDS, atShed, bringLegs, cutLegs, deliverLegs, drainLegs, drivePath, follow, haulLegs, inYard, pour, storeLegs, towLegs, truckLegs, type Flow, type Leg } from './machines';
import { FIELD, GARDEN, cropFor, needs, sowing, workers, type FieldCrop, type Job, type Worker } from './needs';
import { keeping, store } from './silos';
import { CRATEFUL as CRATE_OF, LOW, loadTruck, marketRoom, marketWants, nextCrate, packCrate, putAway, roomInStorage, saving, storable, waiting, wantsTruck } from './storage';
import { unload, type Barrel } from './planters';
import { FULL_LOAD, crops, fillBaskets, sellBasket } from './cargo';
import { PICKUP, Road, behind, sellLegs } from './trucks';
import { STAND, STORE, collect, stock } from './stand';
import { Rest } from './rest';

export type Move = 'idle' | 'sit' | 'walk' | 'run' | 'plant' | 'pick' | 'hoe' | 'water' | 'brow';
/** Something the rest of the game may want to show or play. */
export type Did = { what: 'dug' | 'planted' | 'watered' | 'picked' | 'stocked' | 'collected' | 'loaded' | 'plowed' | 'cut' | 'packed' | 'hens'; x: number; z: number; bed?: Bed; n?: number };

/** Walking with a full basket, and jogging back with it empty (m/s). */
export const WALK = 2, RUN = 3.6;
/** He takes his basket to the storage once he has this many, and to the pickup only when it is full, or when nothing else is ripe. Only if there is room for this many of them. */
const HAUL = 20, ROOM = 10;
/** He empties a planter crate once it has this many. */
const CRATEFUL = 10;
/** The most he takes each time he bends down: some of a plant's tomatoes, or all of a bed's corn. */
const HANDFUL = 6;
/** Where he waits, and the way from the garden down the drive to the highway. */
export const HOME: Pt = { x: -219.5, z: -87 };
/** The way they look while they wait: out over the yard. */
export const FACES = Math.atan2(5, 9);
export const WAY: Pt[] = [{ x: -219, z: -92 }, { x: -212, z: -66 }, { x: -183.5, z: -60 }, { x: -181.5, z: -8 }];
/** And from the farm lane straight over the grass to the front of the market. */
export const TO_MARKET: Pt[] = [{ x: -220, z: -60 }, { x: -220.5, z: -29 }, { x: -229, z: -9.5 }];
/** Every turn, and which one comes before it on the way from the garden. */
const TURNS = [...WAY, ...TO_MARKET], BEFORE = [-1, 0, 1, 2, 1, 4, 5];
/** Behind the pickup where it is parked, to set a basket in it, and where you climb in. */
export const TAILGATE = behind(PICKUP), CAB: Pt = { x: PICKUP.x + 1.6, z: PICKUP.z + 0.3 };
export const COUNTER: Pt = { x: STAND.x - 2.4, z: STAND.z + 1.1 };
/** At the farm storage: where he stands at the bin and at the bench, and the ways in, past the front of the barn or up the drive. */
export const BIN_AT = atShed(VEG_BIN.x, 10.1), BENCH_AT = atShed(BENCH.x, 10.15), BY_BARN: Pt = { x: -199, z: -124 }, UP_DRIVE: Pt[] = [WAY[2], { x: -180.5, z: -108 }];
/** At the coop: in front of the gate and just inside it, the way round to it past the corner of the fence, and where he stands between the feeder and the nests. */
export const GATE_AT = atCoop(0.1, YARD.front + 2), GATE_IN = atCoop(0.1, YARD.front - 1), ROUND_PEN: Pt = { x: -213, z: -98.5 }, HENS_AT = atCoop(-1, FEEDER.z - 0.2), NESTS_AT = atCoop(NESTS.x, NESTS.out + 0.8);
const penned = (p: Pt) => far(p, atCoop(0, (YARD.back + YARD.front) / 2)) < 4;
const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = <T>(list: T[], at: Pt, where: (t: T) => Pt): T | undefined => {
  let best: T | undefined, least = Infinity;
  for (const t of list) { const d = far(where(t), at); if (d < least) { least = d; best = t; } }
  return best;
};

/** The way on foot: straight across the garden, or by the drive if one end is down at the road. The parked machines are reached by the gap between them. */
export function walkTo(from: Pt, to: Pt): Pt[] {
  if (penned(from) !== penned(to)) return penned(to) ? [...walkTo(from, ROUND_PEN), GATE_AT, GATE_IN, to] : [GATE_IN, GATE_AT, ROUND_PEN, ...walkTo(ROUND_PEN, to)];
  const among = (p: Pt) => { const { west, south } = inYard(p); return west > 11 && west < 60 && south > 3 && south < 20; };
  if (among(from) !== among(to)) return among(to) ? [...walkTo(from, GAP), to] : [GAP, ...walkTo(GAP, to)];
  if (among(to)) return [to];
  const stored = (p: Pt) => p.x > -181 && p.z < -100, walked = (p: Pt) => p.z < -85 || (p.x < -236 && p.z < -45);
  if (stored(from) && stored(to)) return [to];
  if (stored(from)) return walked(to) ? [BY_BARN, to] : [...[...UP_DRIVE].reverse(), ...walkTo(UP_DRIVE[0], to)];
  if (stored(to)) return walked(from) ? [BY_BARN, to] : [...walkTo(from, UP_DRIVE[0]), UP_DRIVE[1], to];
  const front = (p: Pt) => p.x < -224 && p.z > -30, spot = (p: Pt) => (walked(p) ? 0 : inPlot(p) ? 1 : front(p) ? TURNS.length - 1 : TURNS.indexOf(nearest(TURNS, p, (w) => w)!)), a = spot(from), b = spot(to);
  if ((a === b && (!a || front(from))) || (inPlot(from) && inPlot(to))) return [to];
  const up = (i: number) => { const all = [i]; while (BEFORE[i] >= 0) all.push((i = BEFORE[i])); return all; }, down = up(b), rise = up(a), meet = rise.findIndex((i) => down.includes(i));
  return [...rise.slice(0, meet + 1), ...down.slice(0, down.indexOf(rise[meet])).reverse()].map((i) => TURNS[i]).concat(to);
}
/** Damp hours the first ripe thing in a bed has hung there. A crop with one harvest gets no more water once it is ripe, so it goes by the clock instead, or it would never look late next to what keeps on growing. */
const waited = (b: Bed, now: number) => { const { crop, grown, set, planted } = b.plant!, { ripening, last, rest } = CROPS[crop], hung = grown - Math.min(...set) - ripening; return rest === null ? Math.max(hung, (now - planted) / SLOW - last - ripening) : hung; };

type Task = { /** What nobody else should start on while this is being done: a bed, the grill. */ key?: string; /** Or the machine he is walking to. */ drive?: Drive; job: Job | 'home'; text: string; path: Pt[]; face: Pt | null; move: Move; seconds: number; /** When in the act it happens, 0 to 1. */ hit: number; act: () => void; /** Still worth doing? */ still: () => boolean };

/** What each drive needs to itself. Two people can be out at once if they need none of the same: one plows while the other drives the truck. The field is on the list so the plow and the harvester are never in it together. */
type Drive = 'plow' | 'seed' | 'cut' | 'truck' | 'tow' | 'store' | 'drain' | 'bring' | 'haul' | 'deliver' | 'sell';
const TILLS = ['tractor', 'field'], CUTS = ['truck', 'field'], PARKED = ['truck'], TRUCKS = ['truck', 'road'], TOWS = ['tractor', 'truck', 'road'];
const NEEDS: Record<Drive, string[]> = { plow: TILLS, seed: TILLS, cut: CUTS, truck: TRUCKS, store: PARKED, drain: PARKED, bring: TRUCKS, deliver: TRUCKS, tow: TOWS, haul: TOWS, sell: ['pickup', 'road'] };
/** The small jobs that must not wait until the whole field is done. */
const CHORES: Job[] = ['stand', 'hens', 'pack'];
/** Somebody packs before the field is done while fewer crates than this are waiting for the store. */
const FEW = 6;

/** The machines, and everybody who works here. */
export class Yard {
  readonly tractor = { ...PARK, driving: false, speed: 0, /** How far the plow or the seeder is let down, 0 to 1. */ down: 0, /** Pulling the seeder, with the plow left at home. */ seeding: false, /** Gone for the trailer, with both left at home. */ hauling: false };
  readonly harvester = { ...HARVESTER, speed: 0, /** The header is down and cutting. */ cutting: false };
  readonly truck = { ...TRUCK, speed: 0 };
  readonly trailer = { ...TRAILER, hitched: false };
  /** The harvest pouring from one thing to another, or about to. */
  flow: { how: Flow; on: boolean } | null = null;
  readonly crew: Farmhand[] = [];
  /** The pickups, and who may drive out. */
  readonly road = new Road();
  constructor() { this.road.farming = () => this.crew.some((o) => o.needs?.includes('road')); }
}
/** What sets one of them apart: whose jobs and basket, where they come from in the morning, where they wait, and what they are good at. */
export type Self = { who(g: Garden): Worker; from?: Pt; home?: Pt; holds?: number; /** How long planting takes, next to Eli. */ sowing?: number; /** How far along the counter they stand, so two do not stand in one spot (m). */ aside?: number };
const ELI: Self = { who: (g) => g.hand };

export class Farmhand {
  x = HOME.x; z = HOME.z; yaw = Math.PI; speed = 0;
  move: Move = 'idle';
  /** How long the thing he is doing takes, so the movement can be fitted to it. */
  seconds = 0;
  /** What he would say he is doing. */
  doing = 'Waiting for a job';
  pouring = false;
  private task: Task | null = null;
  private acting = -1;
  private done = false;
  private drive: { what: Drive; m: { x: number; z: number; yaw: number; speed: number }; legs: Leg[]; at: number; /** Seconds into the stop at the end of this leg. */ stopped: number; strips: number[] } | null = null;
  private rest = 0;
  private readonly lounge: Rest;
  /** Looking at their phone, sitting down. */
  get phone() { return this.lounge.phone; }
  /** Out of the cab, emptying the pickup. */
  private out = false;

  constructor(private readonly g: Garden, private readonly did: (d: Did) => void, readonly yard = new Yard(), private readonly self: Self = ELI) {
    if (self.from) { this.x = self.from.x; this.z = self.from.z; }
    yard.crew.push(this); this.lounge = new Rest(yard.crew.length * 31);
  }
  get tractor() { return this.yard.tractor; }
  get harvester() { return this.yard.harvester; }
  get truck() { return this.yard.truck; }
  get trailer() { return this.yard.trailer; }
  get flow() { return this.yard.flow; }
  private get me(): Worker { return this.self.who(this.g); }
  private get home(): Pt { return this.self.home ?? HOME; }
  /** Somebody else is on it. */
  private taken(key: string) { return this.yard.crew.some((o) => o !== this && o.task?.key === key); }
  /** Nobody else has what this drive needs. It is theirs from when they walk over until it is parked again. */
  private free(what: Drive) { return !(this.yard.road.hunting && NEEDS[what].includes('road')) && !this.yard.crew.some((o) => o !== this && o.needs?.some((n) => NEEDS[what].includes(n))); }
  /** What they have to themselves just now: a machine, the field, the road. */
  get needs(): string[] | null { const its = this.drive?.what ?? this.task?.drive; return its ? NEEDS[its] : null; }
  /** With two or more of you, one at least stays in the field and the others see to the small jobs first. */
  private get spare() { const all = this.yard.crew; return all.length > 1 && all.filter((o) => o !== this && CHORES.includes(o.job as Job)).length < all.length - 1; }

  /** Up in a cab, out of sight. */
  get riding() { return this.drive !== null && this.drive.what !== 'drain' && !this.out; }
  get job(): Job | null { return this.drive?.what === 'deliver' || this.drive?.what === 'sell' ? 'stand' : this.drive ? (this.drive.what !== 'plow' && this.drive.what !== 'seed' ? 'harvest' : this.drive.what === 'seed' ? this.me.jobs.corn ? 'corn' : FIELD.find((c) => this.me.jobs[c]) ?? 'plow' : 'plow') : this.task && this.task.job !== 'home' ? this.task.job : null; }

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
    if (!t) { this.stand(dt); return; }
    if (this.lounge.rise(dt)) { this.speed = 0; this.move = 'idle'; return; }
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

  /** Nothing to do: by their seat, and after a moment in it. */
  private stand(dt = 0) {
    this.speed = 0; this.move = this.lounge.wait(dt); this.yaw += Math.atan2(Math.sin(FACES - this.yaw), Math.cos(FACES - this.yaw)) * Math.min(1, dt * 4);
    this.doing = Object.values(this.me.jobs).some(Boolean) ? 'All caught up' : 'Waiting for a job';
  }
  /** One step along the path. True once he is there. */
  private walk(dt: number, path: Pt[]): boolean {
    let left = (this.speed = total(this.me.load) || path.length < 2 && far(this, path[0]) < 6 ? WALK : RUN) * dt;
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
    const { g, me } = this, { jobs } = me, load = total(me.load), n = needs(g, me), holds = this.self.holds ?? BASKET, haul = (HAUL * holds) / BASKET, full = load >= holds, counter = { x: COUNTER.x + (this.self.aside ?? 0), z: COUNTER.z };
    const spare = this.spare;
    const at = <T extends Pt>(list: T[]) => nearest(list.filter((b) => !this.taken(bedKey(b.x, b.z))), this, middleOf);
    const work = (job: Job, text: string, b: Pt, move: Move, seconds: number, hit: number, act: () => void, still: () => boolean): Task => ({ key: bedKey(b.x, b.z), job, text, path: walkTo(this, this.beside(b)), face: middleOf(b), move, seconds, hit, act, still: () => me.jobs[job] && still() });
    const set = (t: Task) => { this.doing = t.text; return t; };
    const visit = (text: string, key?: string): Task => ({ key, job: 'stand', text, path: walkTo(this, counter), face: { x: counter.x, z: STAND.z }, move: 'plant', seconds: 2, hit: 0.5, still: () => me.jobs.stand, act: () => {
      let put = 0;
      for (const c of CROP_IDS) { const k = stock(g.stand, c, me.load[c]); me.load[c] -= k; put += k; }
      const got = collect(g.stand);
      if (put) this.did({ what: 'stocked', ...counter, n: put });
      if (got) this.did({ what: 'collected', ...counter, n: got });
    } });
    const pickable = jobs.pick && !full ? n.ripe : [], crates = jobs.pick && !full ? n.crates.filter((c) => total(c.crate) >= CRATEFUL) : [];
    const fits = CROP_IDS.reduce((s, c) => s + Math.min(me.load[c], STORE - g.stand.shelf[c]), 0);
    // what is worth keeping goes to the storage, unless the market is short of it
    if (jobs.stand && saving(g) && storable(me.load) && !marketWants(g, me.load) && (load >= haul || !(pickable.length || crates.length))) return set({ job: 'stand', text: 'Taking the harvest to the storage', path: walkTo(this, BIN_AT), face: atShed(VEG_BIN.x, VEG_BIN.out), move: 'plant', seconds: 2, hit: 0.5, still: () => jobs.stand && saving(g), act: () => { const n = putAway(g, me.load); if (n) this.did({ what: 'stocked', ...BIN_AT, n }); } });
    // everything else goes in the pickup, and the pickup only goes when it is full, or when nothing is left growing that could fill it
    const { pickup } = this.yard.road, bed = g.cargo.pickup, aboard = crops(bed), more = workers(g).some((w) => w.jobs.pick) && ([...g.beds.values()].some((b) => b.plant) || n.crates.length > 0);
    if (jobs.stand && aboard && (aboard >= FULL_LOAD || !(more || load)) && bed.some((s) => s.basket && CROP_IDS.some((c) => s.basket![c] && g.stand.shelf[c] < STORE)) && this.free('sell') && !this.yard.crew.some((o) => o.task?.key === 'tailgate')) return set({ drive: 'sell', job: 'stand', text: 'Walking to the pickup', path: walkTo(this, CAB), face: null, move: 'idle', seconds: 0.5, hit: 1, still: () => jobs.stand, act: () => { pickup.open = false; this.go('sell', sellLegs()); this.doing = aboard >= FULL_LOAD ? 'Driving a full load to the market' : 'Driving the last of it to the market'; } });
    if (jobs.stand && load && aboard < FULL_LOAD && fits >= Math.min(load, ROOM) && (full || !(pickable.length || crates.length)) && !this.taken('tailgate') && !this.yard.crew.some((o) => o !== this && o.needs?.includes('pickup'))) return set({ key: 'tailgate', job: 'stand', text: 'Putting a basket in the pickup', path: walkTo(this, TAILGATE), face: PICKUP, move: 'plant', seconds: 2, hit: 0.5, still: () => jobs.stand, act: () => { pickup.open = true; fillBaskets(g, me.load); this.did({ what: 'loaded', ...TAILGATE }); } });
    const { grain } = g.hand, sells = (load: Goods) => CROP_IDS.some((c) => load[c] && g.stand.shelf[c] < STORE), climb = (drive: Drive, text: string, to: Pt, act: () => void, job: Job = 'harvest'): Task => ({ drive, job, text, path: walkTo(this, to), face: null, move: 'idle', seconds: 0.5, hit: 1, act, still: () => jobs[job] });
    // the market is kept stocked before anything else: a truckload at a time from the storage
    if (jobs.stand && wantsTruck(g) && (!total(grain.truck) || !workers(g).some((w) => w.jobs.harvest)) && !total(grain.tank) && this.free('deliver')) return set(climb('deliver', 'Walking to the grain truck', CLIMB.truck, () => { this.go('deliver', deliverLegs()); this.doing = 'Taking a truckload to the market'; }, 'stand'));
    // the hens: corn from the market, then in at the gate, the feeder and the nests, and the eggs back to the market
    const hens = (): Task | null => {
      const what = jobs.hens && !this.taken('hens') ? henWork(g) : null;
      if (!what) return null;
      const there = what === 'coop', at = there ? NESTS_AT : counter;
      return { key: 'hens', job: 'hens', text: there ? 'Looking after the hens' : g.coop.load ? 'Taking the eggs to the market' : 'Fetching corn for the hens', path: there ? [...walkTo(this, HENS_AT), NESTS_AT] : walkTo(this, at), face: there ? atCoop(NESTS.x, NESTS.out) : { x: counter.x, z: STAND.z }, move: 'plant', seconds: there ? 3 : 2, hit: 0.5, still: () => me.jobs.hens && henWork(g) === what, act: () => { if (there ? tend(g) : trade(g)) this.did({ what: there ? 'hens' : 'stocked', ...at }); } };
    };
    const packing: Task | null = jobs.pack && !load && !this.taken('pack') && nextCrate(g) ? { key: 'pack', job: 'pack', text: 'Packing crates', path: walkTo(this, BENCH_AT), face: atShed(BENCH.x, BENCH.out), move: 'plant', seconds: 3, hit: 0.7, still: () => jobs.pack && nextCrate(g) !== null, act: () => { if (packCrate(g)) this.did({ what: 'packed', ...BENCH_AT }); } } : null;
    const cash = jobs.stand && g.stand.box >= 20 && !load && !this.taken('cash');
    if (spare && !load) {
      const eggs = hens(); if (eggs) return set(eggs);
      if (cash) return set(visit('Fetching the cash from the stand', 'cash'));
      if (packing && waiting(g) < FEW) return set(packing);
    }
    let b: Bed | undefined, c: Barrel | undefined, s: Pt | undefined;
    if (jobs.water && (b = at(n.dry))) { const d = b; return set(work('water', 'Watering', d, 'water', POUR_SECONDS + 0.7, 0.6, () => { water(g, d.x, d.z, POUR_SECONDS * 1.2); this.did({ what: 'watered', ...middleOf(d), bed: d }); }, () => d.wet < 0.9)); }
    const drilled = new Set(n.drill.map((z) => STRIPS.indexOf(z)));
    const sow = (crop: CropId) => { const job = sowing(crop), d = jobs[job] && at(n.drill.length ? n.empty[crop].filter((b) => b.box || !drilled.has(stripOf(b))) : n.empty[crop]); return d ? work(job, `Planting ${CROP_NAME[crop][1]}`, d, 'plant', 1.8 * (this.self.sowing ?? 1), 0.6, () => { if (plant(g, d.x, d.z, crop)) this.did({ what: 'planted', ...middleOf(d), bed: d }); }, () => !d.plant) : null; };
    const seed = [...GARDEN, ...FIELD].reduce((t: Task | null, c) => t ?? sow(c), null);
    if (seed) return set(seed);
    const eggs = hens(); if (eggs) return set(eggs);
    // what is cut goes to the market first, so the machines are empty for the next strips
    // but the market gets what it is short of before the silos and the storage do
    const short = (from: Goods) => CROP_IDS.some((c) => from[c] >= CRATE_OF && g.stand.shelf[c] < LOW && !g.stand.held.includes(c)), toMarket = () => set(climb('truck', 'Walking to the grain truck', CLIMB.truck, () => { this.go('truck', truckLegs()); this.doing = 'Driving the harvest to the market'; }));
    if (jobs.harvest && short(grain.truck) && this.free('truck')) return toMarket();
    if (jobs.harvest && n.cut.length && !total(grain.truck) && !total(grain.trailer) && this.free('cut')) return set(climb('cut', 'Walking to the harvester', CLIMB.harvester, () => { const strips = needs(g, me).cut; if (strips.length) { this.go('cut', cutLegs(strips), strips); this.doing = 'Harvesting the field'; } }));
    // bare ground is plowed and seeded before the harvest is driven anywhere, so the field never stands empty for longer than it must. And before the picking: a whole field ripens at once and is never quite picked
    if (this.free('plow') && ((jobs.plow && n.strips.length) || n.drill.length)) {
      const seeding = !(jobs.plow && n.strips.length), wanted = () => (seeding ? needs(g, me).drill : needs(g, me).strips);
      return set({ drive: seeding ? 'seed' : 'plow', job: seeding ? sowing(cropFor({ x: WEST, z: n.drill[0] }, jobs)) : 'plow', text: 'Walking to the tractor', path: walkTo(this, { x: PARK.x + 0.4, z: PARK.z + 1.9 }), face: PARK, move: 'idle', seconds: 0.5, hit: 1, still: () => (seeding ? FIELD.some((c) => me.jobs[c]) : me.jobs.plow), act: () => {
        const strips = wanted();
        if (!strips.length) return;
        this.go(seeding ? 'seed' : 'plow', [{ path: drivePath(strips), top: 3 }], strips);
        Object.assign(this.tractor, { driving: true, seeding }); this.doing = seeding ? 'Seeding the field' : 'Plowing the field';
      } });
    }
    if (jobs.harvest && keeping(g)) {
      if (grain.truck.corn && this.free('store')) return set(climb('store', 'Walking to the grain truck', CLIMB.truck, () => { this.go('store', storeLegs()); this.doing = 'Putting the corn in the silos'; }));
      if (grain.trailer.corn && this.free('drain')) return set(climb('drain', 'Walking to the trailer', CLIMB.trailer, () => { this.go('drain', drainLegs()); this.doing = 'Putting the corn in the silos'; }));
    }
    if (jobs.harvest && saving(g)) {
      if (storable(grain.truck) && this.free('bring')) return set(climb('bring', 'Walking to the grain truck', CLIMB.truck, () => { this.go('bring', bringLegs()); this.doing = 'Driving the harvest to the storage'; }));
      if (storable(grain.trailer) && this.free('haul')) return set(climb('haul', 'Walking to the tractor', { x: PARK.x + 0.4, z: PARK.z + 1.9 }, () => { this.go('haul', haulLegs()); Object.assign(this.tractor, { driving: true, hauling: true }); this.doing = 'Hauling the trailer to the storage'; }));
    }
    if (jobs.harvest && sells(grain.truck) && this.free('truck')) return toMarket();
    if (jobs.harvest && sells(grain.trailer) && this.free('tow')) return set(climb('tow', 'Walking to the tractor', { x: PARK.x + 0.4, z: PARK.z + 1.9 }, () => { this.go('tow', towLegs()); Object.assign(this.tractor, { driving: true, hauling: true }); this.doing = 'Hauling the trailer to the market'; }));
    if ((c = at(crates))) { const d = c; return set(work('pick', 'Emptying a planter crate', d, 'pick', 2.2, 0.55, () => { const got = unload(d, me.load, holds); if (got) this.did({ what: 'picked', ...middleOf(d), n: got }); }, () => total(d.crate) > 0 && g.barrels.has(bedKey(d.x, d.z)))); }
    // each trip starts at whatever has been ripe the longest, wherever it is, and goes on to what is near
    if ((b = load ? at(pickable) : pickable.filter((d) => !this.taken(bedKey(d.x, d.z))).reduce((m: Bed | undefined, d) => (!m || waited(d, g.hours) > waited(m, g.hours) ? d : m), undefined))) {
      const d = b, p = d.plant!;
      return set(work('pick', `Picking ${CROP_NAME[p.crop][1]}`, d, 'pick', 2.2, 0.55, () => {
        let got = 0;
        for (let i = 0; i < p.set.length && got < HANDFUL; i++) if (ripeness(p, i) >= 1 && pick(g, d.x, d.z, i, me, holds)) got++;
        if (got) this.did({ what: 'picked', ...middleOf(d), bed: d, n: got });
      }, () => ripeCount(p) > 0));
    }
    if (jobs.dig && (s = at(n.patch))) { const d = s; return set(work('dig', 'Digging beds', d, 'hoe', 2, 0.5, () => { if (dig(g, d.x, d.z)) this.did({ what: 'dug', ...middleOf(d) }); }, () => !g.beds.has(bedKey(d.x, d.z)))); }
    if (cash) return set(visit('Fetching the cash from the stand', 'cash'));
    if (packing) return set(packing);
    if (far(this, this.home) > 0.05) return { job: 'home', text: '', path: walkTo(this, this.home), face: { x: this.home.x + 5, z: this.home.z + 9 }, move: 'idle', seconds: 0.5, hit: 1, act: () => {}, still: () => true };
    this.stand();
    return null;
  }

  private go(what: NonNullable<Farmhand['drive']>['what'], legs: Leg[], strips: number[] = []) {
    this.drive = { what, m: what === 'cut' ? this.harvester : what === 'truck' || what === 'store' || what === 'bring' || what === 'deliver' ? this.truck : what === 'sell' ? this.yard.road.pickup : what === 'drain' ? { ...CLIMB.trailer, yaw: TRAILER.yaw - Math.PI / 2, speed: 0 } : this.tractor, legs, at: 0, stopped: 0, strips };
  }
  private driving(dt: number) {
    const d = this.drive!, { m, what } = d, leg = d.legs[0], { path } = leg, end = path.length - 1;
    this.speed = 0; this.move = 'idle';
    if (d.at < end) {
      d.at = follow(m, leg, d.at, dt, leg.top * (d.what !== 'plow' && d.what !== 'seed' && d.what !== 'tow' && d.what !== 'haul' && has(this.g, 'cover') ? DRY : 1));
      if (this.trailer.hitched) this.pull();
      if (d.strips.length) this.till(dt);
      this.x = m.x; this.z = m.z; this.yaw = m.yaw;
      if (d.at < end) return;
    }
    m.speed = 0;
    for (const s of d.strips.splice(0)) this.work(s, null); // nothing is left behind, however long a frame took
    this.harvester.cutting = false;
    if (leg.stop && this.halt(dt, leg.stop)) return;
    d.legs.shift(); d.at = d.stopped = 0; this.yard.flow = null;
    if (d.legs.length) return;
    if (what === 'cut') { Object.assign(m, HARVESTER); this.x = CLIMB.harvester.x; this.z = CLIMB.harvester.z; }
    else if (what === 'truck' || what === 'store' || what === 'bring' || what === 'deliver') { Object.assign(m, TRUCK); this.x = CLIMB.truck.x; this.z = CLIMB.truck.z; }
    else if (what === 'sell') { Object.assign(m, PICKUP); this.x = CAB.x; this.z = CAB.z; }
    else if (what !== 'drain') { Object.assign(this.tractor, PARK, { driving: false, seeding: false, hauling: false, down: 0 }); this.x = PARK.x + 0.4; this.z = PARK.z + 1.9; }
    this.drive = this.task = null; this.acting = -1; this.rest = 0;
  }
  /** The trailer's eye stays on the tractor's bar, and the rest of it follows. */
  private pull() {
    const { tractor: m, trailer: t } = this, x = m.x - Math.sin(m.yaw) * BAR, z = m.z - Math.cos(m.yaw) * BAR;
    t.yaw = Math.atan2(x - t.x, z - t.z); t.x = x - Math.sin(t.yaw) * EYE; t.z = z - Math.cos(t.yaw) * EYE;
  }
  /** Standing at the end of a leg. True while there is more to do here. */
  private halt(dt: number, what: NonNullable<Leg['stop']>): boolean {
    if (what === 'drop') return false; // the hunters'
    const d = this.drive!, { g } = this, { grain } = g.hand;
    if (what === 'hitch' || what === 'unhitch') {
      if ((d.stopped += dt) < 1.2) return true;
      this.trailer.hitched = what === 'hitch';
      if (what === 'unhitch') Object.assign(this.trailer, TRAILER);
      return false;
    }
    if (what === 'sell') {
      // down goes the tailgate, and the baskets are carried in one at a time, with whatever was still in his hands
      const { pickup } = this.yard.road, was = d.stopped, tail = behind(pickup), EACH = 1.4;
      this.out = true; pickup.open = true; Object.assign(this, tail, { yaw: pickup.yaw, move: 'plant', seconds: EACH });
      d.stopped += dt;
      if (Math.floor(was / EACH) === Math.floor(d.stopped / EACH)) return true;
      let put = sellBasket(g, g.cargo.pickup);
      if (put) { this.did({ what: 'stocked', ...tail, n: put }); return true; }
      for (const c of CROP_IDS) { const k = stock(g.stand, c, this.me.load[c]); this.me.load[c] -= k; put += k; }
      const got = collect(g.stand);
      if (put) this.did({ what: 'stocked', ...tail, n: put });
      if (got) this.did({ what: 'collected', ...tail, n: got });
      this.out = pickup.open = false;
      return false;
    }
    if (what === 'load') {
      if ((d.stopped += dt) < 6) return true;
      const n = loadTruck(g, grain.truck, HOLDS.truck - total(grain.truck));
      if (n) this.did({ what: 'stocked', x: this.x, z: this.z, n });
      return false;
    }
    const from = what === 'pipe' ? grain.tank : what === 'tip' ? grain.truck : grain.trailer, into = what !== 'pipe' ? null : d.legs.length > 1 ? 'truck' : 'trailer';
    // it takes a moment to swing the pipe out or tip the bed, then it runs, then a moment to put it back
    const LEAD = 2, RUNS = 6, BACK = 1.6;
    // what is kept at home goes to the market only until it is well stocked
    const takes = (c: CropId) => Math.min(from[c], d.what === 'truck' && (c === 'corn' ? keeping(g) : saving(g)) ? marketRoom(g, c) : Infinity);
    const silos = d.what === 'store' || d.what === 'drain', shed = d.what === 'bring' || d.what === 'haul', load = () => (silos ? (keeping(g) ? from.corn : 0) : shed ? Math.min(storable(from), roomInStorage(g)) : into ? total(from) : CROP_IDS.reduce((n, c) => n + takes(c), 0));
    if (!d.stopped && !load()) return false;
    d.stopped += dt;
    const left = LEAD + RUNS - d.stopped;
    this.yard.flow = { how: what, on: d.stopped > LEAD && left > 0 };
    if (d.stopped > LEAD && load()) {
      const n = left <= 0 ? Infinity : Math.ceil((load() * dt) / (left + dt)), was = total(from);
      if (into) pour(from, grain[into], n, into);
      else if (silos) from.corn -= store(g, Math.min(n, from.corn));
      else if (shed) putAway(g, from, n);
      else { let k = n; for (const c of CROP_IDS) { const put = stock(g.stand, c, Math.min(k, takes(c))); from[c] -= put; k -= put; } }
      if (!into && was !== total(from)) this.did({ what: 'stocked', x: this.x, z: this.z, n: was - total(from) });
    }
    if (left <= 0) this.yard.flow = null;
    return left > -BACK;
  }
  /** What the machine is doing to the ground it is over: under the plow, the discs or the cutter, not under the wheels. */
  private till(dt: number) {
    const d = this.drive!, { m, what } = d, tow = what === 'cut' ? -CUTTER : what === 'seed' ? DRILL : TOW, px = m.x - Math.sin(m.yaw) * tow, pz = m.z - Math.cos(m.yaw) * tow;
    const strip = d.strips.find((s) => Math.abs(pz - s - 0.25) < 0.9 && Math.abs(Math.sin(m.yaw)) > 0.9), inside = strip !== undefined && px > WEST - 0.8 && px < eastOf(strip) + 1.8;
    if (what === 'cut') this.harvester.cutting = inside; else this.tractor.down += (Number(inside) - this.tractor.down) * Math.min(1, dt * 5);
    if (inside) this.work(strip, px);
  }
  /** Plow, seed or cut the squares of a strip the machine is over at `px`, or all of it. */
  private work(strip: number, px: number | null) {
    const { g } = this, { what } = this.drive!;
    let got = 0;
    for (const s of stripBeds(strip)) {
      const m = middleOf(s);
      if (px !== null && Math.abs(m.x - px) >= 0.8) continue;
      if (what === 'cut') { got += cut(g, s.x, s.z); continue; }
      if (what === 'plow') { if (dig(g, s.x, s.z)) this.did({ what: 'plowed', ...m }); continue; }
      const crop = cropFor(s, this.me.jobs) as FieldCrop, bed = g.beds.get(bedKey(s.x, s.z));
      if (bed && !bed.box && this.me.jobs[crop] && plant(g, s.x, s.z, crop)) this.did({ what: 'planted', ...m, bed });
    }
    if (got) this.did({ what: 'cut', x: px ?? WEST, z: strip + 0.25, n: got });
  }
}

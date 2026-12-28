/**
 * A hired fisher's day, with nothing about how they look: walk to the river, fish until the basket is full, and carry it to the market.
 * Told to clean, they stop at your fishing shed first, clean what is on ice there, and take the trays to the market.
 */
import type { Pt } from '../land/valley/types';
import { toWorld } from '../world/farmyard';
import { BUILDS, BUILD_IDS, CLEAN, atBunk, has } from './base';
import { placeable, poseOf, standing, started } from './blueprint';
import { newCar } from './car';
import { stripOf } from './field';
import { KINDS } from './fishing';
import { clean, onIce, roomOnIce } from './fishShed';
import { caught, iceCatch, loadTrays, sellCatch, shedWork, stacked, type FishWork } from './fishers';
import { TRAYS } from './fishShed';
import type { Garden } from './garden';
import type { FishId } from './kitchen';
import { inYard } from './machines';
import { plotAt } from './property';
import type { Area, Routes } from './route';
import { STAND } from './spots';
import { PICKUP } from './trucks';
import { Rest } from './rest';

/** Everywhere they walk: from the river to the bunkhouse, and from the highway up to River Landing. */
export const RANGE: Area = { x0: -446, z0: -300, x1: -122, z1: 2 };
/** On the east bank of the river, and where the bobber lands from there. A new one each trip. */
export const BANKS: { at: Pt; bob: Pt }[] = [{ at: { x: -422, z: -62 }, bob: { x: -431, z: -62 } }, { at: { x: -419, z: -86 }, bob: { x: -428, z: -86 } }, { at: { x: -428, z: -44 }, bob: { x: -436, z: -45 } }];
/** And at River Landing, for when your fishing shed stands there. */
export const LANDING: typeof BANKS = [{ at: { x: -410, z: -246 }, bob: { x: -419, z: -246 } }, { at: { x: -416, z: -230 }, bob: { x: -426, z: -230 } }, { at: { x: -414, z: -262 }, bob: { x: -423, z: -262 } }];
const banksOf = (g: Garden) => (has(g, 'fishing') && plotAt(poseOf(g, 'fishing')) === 'river' ? LANDING : BANKS);
/** Where they wait with nothing to do, by the bunkhouse; the front of the market; and at the shed, out on the gravel and in at the table. */
export const RESTS = -Math.PI / 2, REST = atBunk(5.8, 6.4), COUNTER: Pt = { x: STAND.x - 4.2, z: STAND.z + 1.5 };
const atShed = (g: Garden, out: number) => toWorld(poseOf(g, 'fishing'), CLEAN.x, out);
export const gateOf = (g: Garden) => atShed(g, 3.4), tableOf = (g: Garden) => atShed(g, CLEAN.z + CLEAN.deep / 2 + 0.42);

type Ground = { waterDepthAt(x: number, z: number): number; trunksNear(x: number, z: number, r: number): unknown[]; wallPush(x: number, z: number, r: number): unknown };
const boxOf = (c: readonly Pt[]) => ({ x0: Math.min(...c.map((p) => p.x)) - 0.6, x1: Math.max(...c.map((p) => p.x)) + 0.6, z0: Math.min(...c.map((p) => p.z)) - 0.6, z1: Math.max(...c.map((p) => p.z)) + 0.6 });
const BOXES = [...BUILD_IDS.filter((id) => !placeable(id)).map((id) => BUILDS[id].corners), ...[PICKUP, newCar()].map((p) => [{ x: p.x - 1.2, z: p.z - 3 }, { x: p.x + 1.2, z: p.z + 3 }])].map(boxOf);
/** Ground they walk on: dry, clear, not through the crops, the parked machines or a building, also one you have not bought yet. The ones you place yourself are in the way from the day their blueprint is down. */
export const walkable = (g: Ground, farm?: Garden) => (x: number, z: number): boolean => {
  const { west, south } = inYard({ x, z });
  return stripOf({ x, z }) < 0 && !(west > 10 && west < 60 && south > 2 && south < 21) && !(farm ? [...BOXES, ...BUILD_IDS.filter((id) => placeable(id) && started(farm, id)).map((id) => boxOf(standing(farm, id).corners))] : BOXES).some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) && g.waterDepthAt(x, z) <= 0.02 && !g.wallPush(x, z, 0.5) && !g.trunksNear(x, z, 0.4).length;
};

export type FisherMove = 'idle' | 'sit' | 'walk' | 'run' | 'fish' | 'cut' | 'set' | 'brow';
export type FisherDid = { what: 'landed' | 'sold' | 'cleaned'; x: number; z: number };
const WALK = 2, RUN = 3.6;
/** Seconds to cast, the wait for a bite, to bring each kind in, to hold it up, and to set things out at the market. They clean this much slower than you. */
export const CAST = 1.1, WAIT = [8, 14], REEL: Record<FishId, number> = { bluegill: 3, pike: 7 }, SHOW = 2.2, SET = 3, SLOWER = 1.5;
const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
type Goal = 'home' | 'bank' | 'shed' | 'market';
const GOING: Record<Goal, string> = { home: 'Walking back to the bunkhouse', bank: 'Walking to the river', shed: 'Going to your fishing shed', market: 'Carrying the catch to the market' };

export class Fisher {
  x: number; z: number; yaw = -Math.PI / 2; speed = 0;
  move: FisherMove = 'idle';
  doing = 'Waiting for a job';
  /** What the line is doing, how long it has been (s), how long it takes, and the fish on it. */
  line: 'in' | 'cast' | 'wait' | 'reel' | 'show' = 'in';
  t = 0; lasts = 1; fish: FishId = 'bluegill';
  private state: 'walk' | 'home' | 'bank' | 'shed' | 'market' = 'home';
  private goal: Goal = 'home';
  private path: Pt[] = [];
  private trip = 0;
  private spots = BANKS;
  private readonly lounge = new Rest(11);
  /** Looking at their phone, sitting down. */
  get phone() { return this.lounge.phone; }

  constructor(private readonly g: Garden, private readonly routes: Routes, private readonly did: (d: FisherDid) => void, private readonly self: { who(g: Garden): FishWork; bites: number; holds: number }, private readonly rand: () => number = Math.random) {
    ({ x: this.x, z: this.z } = REST);
  }
  get work(): FishWork { return this.self.who(this.g); }
  get holds() { return this.self.holds; }
  /** Where the line goes in. */
  get bob(): Pt { return this.bank.bob; }
  private get bank() { return this.spots[this.trip % this.spots.length]; }

  update(dt: number): void {
    this.t += dt; this.speed = 0;
    const { g, work: w } = this;
    switch (this.state) {
      case 'home':
        if (this.next() !== 'home') { if (this.lounge.rise(dt)) this.move = 'idle'; else this.set(this.next()); return; }
        this.move = this.lounge.wait(dt); this.turn(RESTS, dt * 3); this.doing = 'Waiting for a job';
        return;
      case 'walk':
        if (this.goal === 'bank' && !w.jobs.fish) return this.set(this.next());
        this.doing = GOING[this.goal];
        if (!this.walk(dt, caught(w) + stacked(w) ? WALK : RUN)) return;
        this.state = this.goal; this.t = 0; this.line = 'in';
        return;
      case 'bank': {
        const { bob } = this;
        this.move = 'fish'; this.turn(Math.atan2(bob.x - this.x, bob.z - this.z), dt * 5);
        this.doing = this.line === 'reel' ? 'Reeling one in' : `Fishing the river, ${caught(w)} of ${this.holds} in the basket`;
        if (this.line === 'in') { if (this.next() !== 'bank') return this.leave(); if (this.t > 0.8) this.to('cast', CAST); return; }
        if (!w.jobs.fish && this.line !== 'show') return this.leave(); // told to stop: the line comes in
        if (this.t < this.lasts) return;
        if (this.line === 'cast') this.to('wait', (WAIT[0] + this.rand() * (WAIT[1] - WAIT[0])) / this.self.bites);
        else if (this.line === 'wait') { this.fish = this.rand() * (KINDS.bluegill.common + KINDS.pike.common) < KINDS.pike.common ? 'pike' : 'bluegill'; this.to('reel', REEL[this.fish]); }
        else if (this.line === 'reel') { w.fish[this.fish]++; this.did({ what: 'landed', x: this.x, z: this.z }); this.to('show', SHOW); }
        else this.to('in', 1);
        return;
      }
      case 'shed': {
        const s = g.fishShed;
        this.move = 'cut'; { const at = atShed(g, CLEAN.z); this.turn(Math.atan2(at.x - this.x, at.z - this.z), dt * 6); } this.doing = 'Cleaning fish at your fishing shed';
        if (w.jobs.clean) { iceCatch(g, w); if (clean(g, dt / SLOWER, false)) this.did({ what: 'cleaned', x: this.x, z: this.z }); }
        const done = !w.jobs.clean || (!s.on && !onIce(s));
        if (this.t < 1.5 || !(done || (caught(w) && !roomOnIce(s)))) return;
        loadTrays(g, w);
        // more to do: what did not fit in the chest goes in now
        if (w.jobs.clean) iceCatch(g, w);
        if (w.jobs.clean && stacked(w) < TRAYS && (caught(w) || !done)) return;
        return this.set(this.next());
      }
      case 'market':
        this.move = 'set'; this.turn(Math.PI, dt * 6); this.doing = 'Putting the catch out at the market';
        if (this.t < SET) return;
        if (sellCatch(g, w)) this.did({ what: 'sold', x: this.x, z: this.z });
        this.set(this.next());
    }
  }

  /** What to do now. A basket is carried in when it is full, or when they are told to stop fishing. */
  private next(): Goal {
    const { g, work: w } = this, n = caught(w), shed = w.jobs.clean && has(g, 'fishing');
    if (stacked(w)) return 'market';
    if (n && (n >= this.holds || !w.jobs.fish)) return shed ? 'shed' : 'market';
    if (!n && shed && shedWork(g.fishShed)) return 'shed';
    return w.jobs.fish ? 'bank' : 'home';
  }
  /** The shed stands somewhere else now, or something new is in the way: find the way again from here. */
  moved(): void { if (this.state === 'bank') this.leave(); else if (this.state === 'shed' || this.state === 'walk') this.set(this.next()); }
  private leave() { this.line = 'in'; this.trip++; this.set(this.next()); }
  private to(line: Fisher['line'], lasts: number) { this.line = line; this.lasts = lasts; this.t = 0; }
  private set(goal: Goal) {
    this.spots = banksOf(this.g);
    const GATE = gateOf(this.g), TABLE_AT = tableOf(this.g), end = goal === 'home' ? REST : goal === 'bank' ? this.bank.at : goal === 'shed' ? GATE : COUNTER, inside = far(this, TABLE_AT) <= far(GATE, TABLE_AT) - 0.05, start = inside ? GATE : this;
    this.goal = goal; this.state = 'walk'; this.t = 0;
    this.path = inside && goal === 'shed' ? [TABLE_AT] : [...(inside ? [GATE] : []), ...(this.routes.route(start, end) ?? [end]), ...(goal === 'shed' ? [TABLE_AT] : [])];
  }
  private turn(to: number, k: number) { this.yaw += Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw)) * Math.min(1, k); }
  /** One step along the path. True once there. */
  private walk(dt: number, pace: number): boolean {
    let left = pace * dt;
    while (this.path.length) {
      const to = this.path[0], d = far(this, to);
      if (d > 0.01) this.turn(Math.atan2(to.x - this.x, to.z - this.z), dt * 8);
      this.speed = pace; this.move = pace >= RUN ? 'run' : 'walk';
      if (d > left) { this.x += ((to.x - this.x) / d) * left; this.z += ((to.z - this.z) / d) * left; return false; }
      this.x = to.x; this.z = to.z; left -= d; this.path.shift();
    }
    return true;
  }
}

/**
 * The hunter's day, with nothing about how he looks: he finds the nearest animal he has been told to hunt, creeps up on it, shoots,
 * dresses it, and carries it down to the butcher shop. Once you have a hunting shed he takes it there instead, and does the skinning and cutting too.
 * He uses the same animals and the same places as you. Everybody who hunts for you is one more of these: no two go after the same animal, and only one cuts at the table at a time.
 */
import type { Animal, Herds } from '../animals/herds';
import type { Pt } from '../land/valley/types';
import { WAY } from './farmhand';
import type { Garden } from './garden';
import { HUNT_JOBS, deliver, heft, type HuntWork } from './hunt';
import { HUNT_SHED, atHuntShed, has } from './base';
import { RAIL, TABLE } from './cutPlace';
import { hunterCuts, uncut } from './huntShed';
import { SHOP } from './stand';
import type { Area, Routes } from './route';


/** His camp at the edge of the woods, the ground he hunts, and the way from the camp to the butcher shop. */
export const CAMP: Pt = { x: -228, z: -157 };
export const GROUND: Area = { x0: -345, z0: -372, x1: 4, z1: -152 };
/** Under the rail, past the end of the table. */
const COUNTER: Pt = { x: SHOP.x + RAIL.x + 0.6, z: SHOP.z + RAIL.z + 0.75 };
export const HAUL_WAY: Pt[] = [{ x: -213.2, z: -153 }, { x: -212.8, z: -98 }, ...WAY, { x: SHOP.x + RAIL.x + 0.6, z: SHOP.z + 2.2 }, COUNTER];
/** Where he comes out of the woods by the hunting shed; from there to its rail; from the rail to the table; and from the table back out. */
export const SHED_GATE: Pt = { x: -186, z: -166 };
export const SHED_IN: Pt[] = [SHED_GATE, atHuntShed(4, 3), atHuntShed(-1.2, 1), atHuntShed(-1.2, -1.1)], TO_TABLE: Pt[] = [atHuntShed(-1.2, -0.4), atHuntShed(TABLE.x, -0.6)], SHED_OUT: Pt[] = [atHuntShed(TABLE.x, 1), atHuntShed(4, 3), SHED_GATE];
/** The ground the shed stands on, which he walks round (m). It is kept clear before the shed is built too. */
export const underShed = (x: number, z: number) => x > HUNT_SHED.x + HUNT_SHED.back - 0.7 && x < HUNT_SHED.x + HUNT_SHED.front + 0.7 && Math.abs(z - HUNT_SHED.z) < 6;
export type HunterMove = 'idle' | 'walk' | 'run' | 'sneak' | 'draw' | 'skin' | 'cut' | 'brow';
export type HunterDid = { what: 'shot' | 'skinned' | 'delivered' | 'cut'; x: number; z: number; at?: Animal };

const WALK = 2, RUN = 3.6, SNEAK = 1.3;
/** He starts to creep this far off, and shoots from here; nearer for a rabbit (m). */
const CREEP = 55, SHOT = 24, SHOT_SMALL = 13;
/** Seconds to draw, to watch the arrow go, and to skin. */
export const DRAW = 1.5, FLIGHT = 0.55, SKIN = 4.5;
/** He heads for the shop with this much on his back, or when there is nothing left to hunt. */
const LOAD = 8;
const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
/** What sets one of them apart: whose jobs and load, where they wait at the camp, where they come from the first time, and what they are good at. */
export type HunterSelf = { who(g: Garden): HuntWork; camp?: Pt; from?: Pt; tracks?: number; hauls?: number };
const DALE: HunterSelf = { who: (g) => g.hunt.hunter };

export class Hunter {
  x: number; z: number; yaw = Math.PI; speed = 0;
  move: HunterMove = 'idle';
  doing = 'Waiting for a job';
  /** How far the bow is drawn, 0 to 1. */
  drawn = 0;
  private state: 'camp' | 'stalk' | 'draw' | 'watch' | 'fetch' | 'skin' | 'haul' | 'table' | 'cut' | 'back' = 'camp';
  /** Taking it to the hunting shed, not the butcher shop. Settled when he sets off. */
  private shed = false;
  private prey: Animal | null = null;
  private path: Pt[] = [];
  private t = 0;
  private aim = 0;
  /** Seconds to leave an animal he could not get to. */
  private skip = new Map<Animal, number>();

  private readonly camp: Pt;

  constructor(private readonly g: Garden, private readonly herds: Herds, private readonly routes: Routes, private readonly did: (d: HunterDid) => void, private readonly self: HunterSelf = DALE, /** Everybody hunting here, with this one. */ private readonly party: Hunter[] = []) {
    this.camp = self.camp ?? CAMP; ({ x: this.x, z: this.z } = self.from ?? this.camp);
    party.push(this);
    if (self.from) { // up from the bunkhouse, by the way everybody carries things down
      const at = HAUL_WAY.reduce((m, p, i) => (far(p, this) < far(HAUL_WAY[m], this) ? i : m), 0);
      this.path = [...HAUL_WAY.slice(0, at + 1).reverse(), this.camp]; this.state = 'back';
    }
  }
  /** What they have been told to do, and what is on their back. */
  get work(): HuntWork { return this.self.who(this.g); }
  /** Somebody else is after it. */
  private taken(a: Animal) { return this.party.some((o) => o !== this && o.prey === a); }
  /** Somebody else is at the table in the shed, or on the way to it. */
  private get tableTaken() { return this.party.some((o) => o !== this && (o.state === 'table' || o.state === 'cut')); }

  get hunting() { return this.prey?.kind ?? null; }
  private get wants() { const { jobs } = this.work; return (a: Animal) => a.kind !== 'bear' && jobs[a.kind]; }
  /** How many of what he is after are about, near enough to hunt. */
  about(kind: Animal['kind']) { return this.herds.animals.filter((a) => a.kind === kind && a.state !== 'dead' && this.routes.inside(a)).length; }

  update(dt: number): void {
    this.t += dt; this.speed = 0;
    for (const [a, s] of this.skip) if (s <= dt) this.skip.delete(a); else this.skip.set(a, s - dt);
    const { prey } = this, load = this.work, { tracks = 1, hauls = 1 } = this.self;
    this.drawn = this.state === 'draw' ? Math.min(1, this.t / (DRAW * 0.7)) : 0;
    switch (this.state) {
      case 'camp': {
        this.move = this.t % 14 > 9 ? 'brow' : 'idle';
        if (this.t < 2) return;
        if (!this.next()) this.doing = HUNT_JOBS.some((k) => k !== 'sell' && load.jobs[k]) ? 'Waiting for the woods to settle' : 'Waiting for a job';
        return;
      }
      case 'stalk': {
        if (!prey || prey.state === 'dead' || !this.wants(prey)) return this.rest();
        const d = far(this, prey), shot = prey.kind === 'rabbit' ? SHOT_SMALL : SHOT;
        if (prey.state === 'flee' && d > shot) { this.doing = `The ${prey.kind} ran. Waiting for it to settle`; this.move = 'idle'; this.t = 0; return; }
        if (d <= shot) { this.turnTo(prey, dt * 9); this.to('draw'); return; }
        const end = this.path[this.path.length - 1];
        if (this.t > 1 && (!end || far(end, prey) > 4) && !this.go(prey)) { this.skip.set(prey, 60); return this.rest(); }
        this.doing = d < CREEP ? `Creeping up on a ${prey.kind}` : `Tracking a ${prey.kind}`;
        this.walk(dt, d < CREEP ? SNEAK : RUN * tracks);
        return;
      }
      case 'draw':
        if (!prey || prey.state === 'dead') return this.rest();
        this.move = 'draw'; this.turnTo(prey, dt * 9);
        if (prey.state === 'flee' && this.t < DRAW * 0.8) return this.to('stalk');
        if (this.t >= DRAW) { this.did({ what: 'shot', x: this.x, z: this.z, at: prey }); this.to('watch'); }
        return;
      case 'watch':
        this.move = 'draw';
        if (this.t < FLIGHT || !prey) return;
        if (prey.state !== 'dead') { this.herds.kill(prey); this.herds.scare(prey, 45); }
        if (!this.go(prey)) this.path = [{ x: prey.x, z: prey.z }];
        return this.to('fetch');
      case 'fetch':
        if (!prey || prey.taken || prey.state !== 'dead') return this.rest(); // you got to it first
        this.doing = `Fetching the ${prey.kind}`;
        if (far(this, prey) < 1.1 || this.walk(dt, WALK)) this.to('skin');
        return;
      case 'skin':
        if (!prey || prey.taken) return this.rest();
        this.move = 'skin'; this.turnTo(prey, dt * 6); this.doing = `Dressing the ${prey.kind}`;
        if (this.t < SKIN) return;
        prey.taken = true;
        load.game[prey.kind]++;
        this.did({ what: 'skinned', x: prey.x, z: prey.z });
        return this.rest();
      case 'haul':
        this.doing = !this.shed ? 'Carrying the hunt to the butcher shop' : heft(load.game) ? 'Carrying the hunt to your hunting shed' : 'Going to your hunting shed to cut';
        if (!this.walk(dt, WALK * hauls)) return;
        if (this.shed) this.turnTo(atHuntShed(RAIL.x, RAIL.z), 1); else this.yaw = Math.PI;
        this.move = 'skin'; // sets it down
        if (this.t < 1e6) { this.t = 1e6; return; }
        if (this.t < 1e6 + 2) return;
        if (this.shed) {
          if (heft(load.game)) { deliver(this.g, this.g.shed, load); this.did({ what: 'delivered', x: this.x, z: this.z }); }
          if (this.tableTaken || !uncut(this.g)) { this.path = [...SHED_OUT.slice(1), ...(this.routes.route(SHED_GATE, this.camp) ?? [this.camp])]; return this.to('back'); }
          this.path = [...TO_TABLE];
          return this.to('table');
        }
        deliver(this.g, this.g.butcher, load); this.did({ what: 'delivered', ...COUNTER });
        this.path = [...HAUL_WAY].reverse().slice(1).concat(this.camp);
        return this.to('back');
      case 'table':
        this.doing = 'Getting ready to cut';
        if (this.walk(dt, WALK)) this.to('cut');
        return;
      case 'cut':
        this.move = 'cut'; this.turnTo(atHuntShed(TABLE.x, TABLE.z), dt * 6); this.doing = 'Skinning and cutting at your hunting shed';
        if (hunterCuts(this.g, dt)) this.did({ what: 'cut', x: this.x, z: this.z });
        if (uncut(this.g)) return;
        this.path = [...SHED_OUT, ...(this.routes.route(SHED_GATE, this.camp) ?? [this.camp])];
        return this.to('back');
      case 'back':
        this.doing = 'Walking to camp';
        if (this.walk(dt, RUN)) this.to('camp');
    }
  }

  private to(s: typeof this.state) { this.state = s; this.t = 0; }
  /** Done with this one: look for the next, or take home what he has. */
  private rest() { this.prey = null; this.path = []; if (!this.next()) { this.path = this.routes.route(this, this.camp) ?? [this.camp]; this.to('back'); } }
  private next(): boolean {
    const load = this.work;
    if (heft(load.game) < LOAD) {
      const list = this.herds.animals.filter((a) => a.state !== 'dead' && a.state !== 'flee' && !this.skip.has(a) && !this.taken(a) && this.wants(a) && this.routes.inside(a)).sort((a, b) => far(this, a) - far(this, b));
      for (const a of list.slice(0, 3)) { if (this.go(a)) { this.prey = a; this.doing = `Tracking a ${a.kind}`; this.to('stalk'); return true; } this.skip.set(a, 60); }
    }
    const shed = has(this.g, 'hunting');
    if (!heft(load.game) && !(shed && HUNT_JOBS.some((j) => j !== 'sell' && load.jobs[j]) && uncut(this.g) && !this.party.some((o) => o !== this && o.shed && (o.state === 'haul' || o.state === 'table' || o.state === 'cut')))) return false;
    this.prey = null; this.shed = shed;
    this.path = shed ? [...(this.routes.route(this, SHED_GATE) ?? [CAMP, ...(this.routes.route(CAMP, SHED_GATE) ?? [])]), ...SHED_IN] : [...(this.routes.route(this, CAMP) ?? [CAMP]), ...HAUL_WAY];
    this.to('haul');
    return true;
  }
  private go(to: Pt): boolean { const p = this.routes.route(this, to); if (p) this.path = p; if (this.state === 'stalk') this.t = 0; return !!p; }
  private turnTo(p: Pt, k: number) { this.aim = Math.atan2(p.x - this.x, p.z - this.z); this.yaw += Math.atan2(Math.sin(this.aim - this.yaw), Math.cos(this.aim - this.yaw)) * Math.min(1, k); }
  /** One step along the path. True once he is there. */
  private walk(dt: number, pace: number): boolean {
    let left = pace * dt;
    const { path } = this;
    while (path.length) {
      const to = path[0], d = far(this, to);
      if (d > 0.01) this.turnTo(to, dt * 8);
      if (d > left) { this.x += ((to.x - this.x) / d) * left; this.z += ((to.z - this.z) / d) * left; this.speed = pace; this.move = pace === SNEAK ? 'sneak' : pace >= RUN ? 'run' : 'walk'; return false; }
      this.x = to.x; this.z = to.z; left -= d;
      path.shift();
    }
    return true;
  }
}

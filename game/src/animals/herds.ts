/**
 * Where the deer, rabbits, boar and bears are and what they do: graze the edges of the fields morning and evening, lie up in the woods the rest of the
 * time, and run for the trees when they notice you. A bear does not run: see bears.ts. No drawing in here. Grew out of Least Concern's enemies/animals.ts.
 */
import { mulberry32 } from '../land/util/rng';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Valley } from '../land/valley/valley';
import { LAWNS } from '../world/plan';
import { BEAR, angry } from './bears';
import { NATURE, type Kind } from './kinds';
import { SIGHT, TOUCH, inView, sightRange, stepNoise, type You } from './senses';

export type Spot = { x: number; z: number; r: number };
/** Each herd has somewhere to eat and somewhere to hide. */
export const HERDS: { name: string; /** Deer, unless it says. */ kind?: Kind; count: number; feed: Spot; cover: Spot }[] = [
  { name: 'Home garden', count: 3, feed: { x: -250, z: -142, r: 20 }, cover: { x: -262, z: -208, r: 22 } },
  { name: 'Home hay', count: 4, feed: { x: -110, z: -310, r: 34 }, cover: { x: -8, z: -318, r: 22 } },
  { name: 'Hunting camp', count: 4, feed: { x: 420, z: -500, r: 26 }, cover: { x: 470, z: -560, r: 34 } },
  { name: 'Miller hay', count: 4, feed: { x: 118, z: -290, r: 32 }, cover: { x: 222, z: -288, r: 30 } },
  { name: 'River Bottoms', count: 3, feed: { x: -580, z: -185, r: 24 }, cover: { x: -520, z: -190, r: 18 } },
  { name: 'Marsh', count: 3, feed: { x: 420, z: 288, r: 18 }, cover: { x: 420, z: 372, r: 24 } },
  { name: 'Prairie', count: 3, feed: { x: 462, z: 552, r: 32 }, cover: { x: 560, z: 580, r: 26 } },
  { name: 'Orchard', count: 3, feed: { x: -236, z: 572, r: 40 }, cover: { x: -390, z: 540, r: 26 } },
  { name: 'Home rabbits', kind: 'rabbit', count: 4, feed: { x: -172, z: -262, r: 14 }, cover: { x: -176, z: -236, r: 14 } },
  { name: 'Home boar', kind: 'boar', count: 3, feed: { x: -92, z: -222, r: 18 }, cover: { x: -140, z: -232, r: 16 } },
  { name: 'Camp rabbits', kind: 'rabbit', count: 3, feed: { x: 372, z: -506, r: 14 }, cover: { x: 392, z: -530, r: 14 } },
  { name: 'Camp boar', kind: 'boar', count: 3, feed: { x: 292, z: -540, r: 20 }, cover: { x: 280, z: -575, r: 20 } },
  // deep in the Big Woods, well over 200 m from anybody's farm
  { name: 'West bear', kind: 'bear', count: 1, feed: { x: 110, z: -735, r: 28 }, cover: { x: 90, z: -622, r: 24 } },
  { name: 'East bear', kind: 'bear', count: 1, feed: { x: 690, z: -575, r: 24 }, cover: { x: 652, z: -598, r: 18 } },
];

/** What the deer need to know about the place. */
export type Place = Pick<Valley, 'heightAt' | 'waterDepthAt' | 'trunksNear' | 'inside' | 'biomeAt'> & { wallPush(x: number, z: number, r: number): Pt | null };

/** What a bear just did, for whoever makes the noise and knocks you down. */
export type BearDid = { what: 'huff' | 'growl' | 'roar' | 'hit'; at: Animal };
export type Animal = {
  kind: Kind; herd: number; x: number; y: number; z: number; yaw: number; speed: number;
  /** Against a grown one. */
  size: number;
  /** Has antlers: one to a herd. */
  buck: boolean;
  state: 'stand' | 'walk' | 'flee' | 'dead' | /** Bears only: up on its hind legs growling, coming at you, and hitting out. */ 'warn' | 'charge' | 'swat';
  /** Game hours since it was shot, and whether somebody has skinned it. */
  gone: number; taken: boolean;
  /** Head down in the grass. */
  graze: boolean;
  /** 0 standing, 1 lying down, and which one it wants. */
  down: number; bed: boolean;
  /** Seconds left staring at whatever it heard. */
  alert: number;
};
type Mind = Animal & { want: number; timer: number; look: number; steer: number; startle: number; goal: Pt; from: Pt; seen: number; side: number; spot: Spot;
  /** Where it last made headway, and how long ago (s). A deer that gets nowhere tries going round. */
  mark: Pt; stuck: number;
  /** Bears: arrows in it, seconds left reeling from one, seconds it lets you be, until it is next heard, and whether this swing has landed. */
  hurt: number; reel: number; calm: number; huff: number; struck: boolean };

/** Game hours until another one comes in to take the place of one that was shot. */
export const BACK = 8;
/** Deer farther from the camera than this hold still (m): nobody can see them. */
export const AWAKE = 260;
const BODY = 0.55, WADE = 0.3, STEEP = 0.95, EDGE = 22, SAFE = 75, HERD_HEARS = 50, /** How far you must be from where the new one turns up (m). */ UNSEEN = 60;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

/** Morning and evening they come out to eat. */
export const feeding = (hour: number) => (hour >= 4.5 && hour < 9) || (hour >= 15.5 && hour < 22.5);
const isNight = (hour: number) => hour < 5.5 || hour > 20;

export class Herds {
  readonly animals: Animal[];
  private minds: Mind[];
  private rand: () => number;
  private you: You | null = null;
  /** What the bears did in the last update. */
  readonly told: BearDid[] = [];

  constructor(private place: Place, hour: number, seed = 1) {
    this.rand = mulberry32(seed);
    this.minds = HERDS.flatMap((h, herd) => Array.from({ length: h.count }, (_, i): Mind => ({
      kind: h.kind ?? 'deer', gone: 0, taken: false, herd, x: 0, y: 0, z: 0, yaw: 0, speed: 0, buck: i === 0, size: i === 0 && !h.kind ? 1.06 : i === h.count - 1 ? 0.8 : 0.92 + this.rand() * 0.08, state: 'stand', graze: false, down: 0, bed: false, alert: 0,
      want: 0, timer: 0, look: this.rand() * 0.3, steer: 0, startle: 0, goal: h.feed, from: h.feed, mark: { x: 0, z: 0 }, stuck: 0, hurt: 0, reel: 0, calm: 0, huff: this.rand() * 8, struck: false, seen: 0, side: 1, spot: feeding(hour) ? h.feed : h.cover,
    })));
    this.animals = this.minds;
    for (const d of this.minds) this.settle(d);
  }

  /** May a deer stand here? Dry, level enough, clear of walls and trunks, and out of people's yards. */
  open(x: number, z: number): boolean {
    const p = this.place;
    return p.inside(x, z, EDGE) && p.waterDepthAt(x, z) <= WADE && !LAWNS.some((l) => sdPolygon({ x, z }, l) < 0) && !p.wallPush(x, z, BODY) && p.trunksNear(x, z, BODY).length === 0;
  }
  private step(x0: number, z0: number, x1: number, z1: number) {
    const d = Math.hypot(x1 - x0, z1 - z0) || 1;
    return this.open(x1, z1) && Math.abs(this.place.heightAt(x1, z1) - this.place.heightAt(x0, z0)) / Math.max(d, 0.6) <= STEEP;
  }
  private pointIn(s: Spot): Pt {
    for (let i = 0; i < 60; i++) {
      const a = this.rand() * Math.PI * 2, r = Math.sqrt(this.rand()) * s.r * (1 + i / 30), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
      if (this.open(x, z)) return { x, z };
    }
    return { x: s.x, z: s.z };
  }
  /** Put a deer in its spot, already at ease. */
  private settle(d: Mind) {
    const p = this.pointIn(d.spot);
    Object.assign(d, { x: p.x, z: p.z, y: this.place.heightAt(p.x, p.z), yaw: this.rand() * Math.PI * 2, speed: 0, alert: 0, startle: 0, hurt: 0, reel: 0, calm: 0 });
    d.want = d.yaw;
    this.rest(d);
    d.down = d.bed ? 1 : 0;
    d.timer *= this.rand();
  }
  private rest(d: Mind) {
    d.state = 'stand';
    d.bed = NATURE[d.kind].beds && d.spot === HERDS[d.herd].cover && this.rand() < 0.6;
    d.graze = !d.bed && this.rand() < 0.7;
    d.timer = d.bed ? 30 + this.rand() * 60 : 4 + this.rand() * 10;
  }

  /** `eye` is the camera. `you` is null while flying: then nothing scares them. */
  update(dt: number, hour: number, eye: Pt, you: You | null) {
    this.you = you; this.told.length = 0;
    const eats = feeding(hour), night = isNight(hour), far = (p: Pt) => Math.hypot(p.x - eye.x, p.z - eye.z) > AWAKE;
    for (const d of this.minds) {
      const h = HERDS[d.herd];
      if (d.state === 'dead') { this.lie(d, dt, h.cover, eye); continue; }
      const spot = eats ? h.feed : h.cover, moved = spot !== d.spot;
      d.spot = spot;
      if (far(d)) {
        // out of sight: skip the walk, unless it would pop up in front of you
        if ((moved || d.state === 'flee' || angry(d.state) || Math.hypot(d.x - spot.x, d.z - spot.z) > spot.r * 3 + 5) && far(spot)) this.settle(d);
        d.speed = 0;
        continue;
      }
      if (d.kind === 'bear' && this.bear(d, dt, you, night, eye)) { this.move(d, dt); continue; }
      if (moved && d.state !== 'flee') d.timer = Math.min(d.timer, this.rand() * 12);
      if (you && d.kind !== 'bear' && (d.look -= dt) <= 0) { d.look = 0.22 + this.rand() * 0.15; this.sense(d, you, night); }
      if (d.startle > 0 && (d.startle -= dt) <= 0) this.bolt(d, d.from);
      this.think(d, dt);
      this.move(d, dt);
    }
  }

  /** Shot down. It lies there until somebody skins it. */
  kill(a: Animal) { Object.assign(a as Mind, { state: 'dead', gone: 0, taken: false, speed: 0, bed: false, graze: false, alert: 0, startle: 0 }); }
  /** An arrow goes in, drawn from half (0.5) to all the way (1). True if that was the end of it. A bear takes several, and comes for you. */
  strike(a: Animal, power: number): boolean {
    const d = a as Mind, { tough } = NATURE[d.kind];
    if (!tough || (d.hurt += power) >= tough) { this.kill(a); return true; }
    d.reel = BEAR.reels; this.charge(d);
    return false;
  }
  /** An arrow, a shout: everything near runs from it. */
  scare(at: Pt, r: number) { for (const d of this.minds) if (d.kind === 'bear') { if (r <= 12 && Math.hypot(d.x - at.x, d.z - at.z) < r && !angry(d.state) && d.state !== 'dead' && !this.you?.bear) this.warn(d); } else if (d.state !== 'dead' && Math.hypot(d.x - at.x, d.z - at.z) < r) { d.from = { x: at.x, z: at.z }; if (d.state === 'flee') d.seen = 2; else if (d.startle <= 0) d.startle = 0.05 + this.rand() * 0.4; } }
  /** The living animal this point is inside, if any. */
  hit(x: number, y: number, z: number): Animal | null {
    for (const d of this.minds) {
      if (d.state === 'dead') continue;
      const n = NATURE[d.kind], tall = d.state === 'warn', dx = x - d.x, dz = z - d.z, s = Math.sin(d.yaw), c = Math.cos(d.yaw), along = Math.max(0, Math.abs(dx * s + dz * c) - (tall ? 0.1 : n.half * d.size)), across = dx * c - dz * s, high = y - d.y;
      const up = tall ? high - Math.min(1.8, Math.max(0.5, high)) : high - n.high * d.size * (1 - 0.5 * d.down);
      if (Math.hypot(along, across, up) < n.thick) return d;
    }
    return null;
  }
  /** Time passes for a dead one. Later another comes out of the woods in its place, where you will not see it appear. */
  private lie(d: Mind, dt: number, cover: Spot, eye: Pt) {
    d.gone += dt / 60;
    if (d.gone < (NATURE[d.kind].back ?? BACK) * (d.taken ? 1 : 2) || Math.hypot(cover.x - eye.x, cover.z - eye.z) < UNSEEN) return;
    d.spot = cover; d.taken = false;
    this.settle(d);
  }

  private sense(d: Mind, you: You, night: boolean) {
    const dx = you.x - d.x, dz = you.z - d.z, dist = Math.hypot(dx, dz);
    const { wary } = NATURE[d.kind];
    if (dist > SIGHT * 2) return;
    const range = sightRange(you, night, d.graze && d.speed < 0.1, this.place.biomeAt(d.x, d.z).forest) * (d.alert > 0 ? 1.25 : 1) * (d.bed ? 0.8 : 1) * wary;
    const noise = stepNoise(you) * wary, sees = dist < TOUCH || (dist < range && (d.state === 'flee' || inView(d.yaw, dx, dz)));
    if (sees || dist < noise * 0.4) this.notice(d, you);
    else if (dist < noise && d.state !== 'flee') { // heard something: head up, stare that way
      d.from = { x: you.x, z: you.z };
      if (d.alert <= 0) d.alert = 4 + this.rand() * 2;
    }
  }
  private notice(d: Mind, at: Pt) {
    const from = { x: at.x, z: at.z };
    if (d.state === 'flee') { d.from = from; d.seen = 2; return; }
    this.bolt(d, from);
    // one white tail goes up and the rest follow
    for (const o of this.minds) if (o.herd === d.herd && o !== d && o.state !== 'flee' && o.state !== 'dead' && o.startle <= 0 && Math.hypot(o.x - d.x, o.z - d.z) < HERD_HEARS) { o.from = from; o.startle = 0.15 + this.rand() * 0.6; }
  }
  private bolt(d: Mind, from: Pt) {
    Object.assign(d, { state: 'flee', from, seen: 3, timer: 25, steer: 0, startle: 0, alert: 0, graze: false, bed: false });
  }

  // ---------- bears ----------
  private warn(d: Mind) { Object.assign(d, { state: 'warn', timer: 0, seen: 0, graze: false, alert: 0 }); this.told.push({ what: 'growl', at: d }); }
  private charge(d: Mind) { if (d.state === 'charge') return; Object.assign(d, { state: 'charge', timer: BEAR.gives, graze: false, alert: 0 }); this.told.push({ what: 'roar', at: d }); }
  /** Had enough of you, for now. */
  private letBe(d: Mind, seconds: number) { this.rest(d); d.calm = seconds; }
  /** One bear's temper. True while it is angry; when it is not, it wanders and eats like the others. */
  private bear(d: Mind, dt: number, you: You | null, night: boolean, eye: Pt): boolean {
    d.calm = Math.max(0, d.calm - dt); d.reel = Math.max(0, d.reel - dt);
    if (d.state === 'swat') { // it finishes the swing whatever you do
      d.timer += dt;
      const near = you && Math.hypot(you.x - d.x, you.z - d.z) < BEAR.lands;
      if (!d.struck && d.timer >= BEAR.swing) { d.struck = true; if (near && !you.busy) { this.told.push({ what: 'hit', at: d }); d.calm = BEAR.done; } }
      if (d.timer < BEAR.swat) return true;
      if (d.calm > 0 || !you) { this.letBe(d, Math.max(d.calm, BEAR.done)); return false; }
      this.charge(d);
      return true;
    }
    if (!you) { if (angry(d.state)) this.letBe(d, BEAR.sulks); return false; }
    if (you.busy && angry(d.state)) return true;
    const dx = you.x - d.x, dz = you.z - d.z, dist = Math.hypot(dx, dz);
    if (d.state === 'warn') {
      d.want = Math.atan2(dx, dz); d.timer += dt;
      if (dist < BEAR.close || (d.timer > BEAR.waits && dist < BEAR.near)) this.charge(d);
      else if (dist > BEAR.backed || you.bear) { if ((d.seen += dt) > 2) { this.letBe(d, 3); return false; } } else d.seen = 0;
      return true;
    }
    if (d.state === 'charge') {
      d.want = Math.atan2(dx, dz); d.timer -= dt;
      if (dist < BEAR.reach) Object.assign(d, { state: 'swat', timer: 0, struck: false });
      else if (d.timer <= 0 || Math.min(...[HERDS[d.herd].feed, HERDS[d.herd].cover].map((p) => Math.hypot(d.x - p.x, d.z - p.z))) > BEAR.leash) { this.letBe(d, BEAR.sulks); this.told.push({ what: 'huff', at: d }); return false; }
      return true;
    }
    d.hurt = Math.max(0, d.hurt - dt / BEAR.heals);
    if ((d.huff -= dt) <= 0) { d.huff = 5 + this.rand() * 6; if (Math.hypot(d.x - eye.x, d.z - eye.z) < BEAR.heard) this.told.push({ what: 'huff', at: d }); }
    if (d.calm > 0 || you.bear || you.busy || (d.look -= dt) > 0) return false;
    d.look = 0.25;
    const { wary } = NATURE.bear, range = sightRange(you, night, d.graze, this.place.biomeAt(d.x, d.z).forest) * wary;
    if (dist < TOUCH || dist < stepNoise(you) || (dist < range && inView(d.yaw, dx, dz))) { this.warn(d); return true; }
    return false;
  }

  private think(d: Mind, dt: number) {
    d.timer -= dt;
    d.steer -= dt;
    d.seen = Math.max(0, d.seen - dt);
    if (d.state === 'flee') {
      const gone = Math.hypot(d.x - d.from.x, d.z - d.from.z);
      if (d.timer <= 0 || (d.seen <= 0 && gone > SAFE)) { // stops and looks back
        Object.assign(d, { state: 'stand', timer: 6 + this.rand() * 6, alert: 4 + this.rand() * 3, graze: false });
        return;
      }
      if (d.steer <= 0) { d.steer = 0.45; d.want = this.wayOut(d); }
      return;
    }
    if (d.alert > 0) {
      d.alert -= dt;
      d.graze = false;
      d.state = 'stand';
      if (!d.bed) d.want = Math.atan2(d.from.x - d.x, d.from.z - d.z);
      if (d.alert <= 0) d.timer = 1 + this.rand() * 2;
      return;
    }
    if (d.timer <= 0) {
      if (d.state === 'stand') { d.state = 'walk'; d.graze = d.bed = false; d.goal = this.pointIn(d.spot); d.timer = 40; } else this.rest(d);
    }
    if (d.state === 'walk') {
      const dx = d.goal.x - d.x, dz = d.goal.z - d.z, home = Math.hypot(d.x - d.spot.x, d.z - d.spot.z);
      if (Math.hypot(d.x - d.mark.x, d.z - d.mark.z) > 3) { d.mark = { x: d.x, z: d.z }; d.stuck = 0; } else d.stuck += dt;
      if (d.stuck > 6) { d.stuck = 0; d.goal = this.pointIn({ x: d.x, z: d.z, r: 24 }); }
      else if (Math.hypot(dx, dz) < 1.5) this.rest(d);
      else {
        if (home > d.spot.r + 10) d.timer = Math.max(d.timer, 5); // a long way to go: keep at it
        if (d.steer <= 0) { d.steer = 0.3; d.want = Math.atan2(dx, dz); }
      }
    }
  }
  /** Away from the danger, for the trees if there are any, and not into a river. */
  private wayOut(d: Mind): number {
    const away = Math.atan2(d.x - d.from.x, d.z - d.from.z);
    let best = away, top = -Infinity;
    for (let i = -5; i <= 5; i++) {
      const a = away + i * 0.28, at = (m: number) => ({ x: d.x + Math.sin(a) * m, z: d.z + Math.cos(a) * m });
      const n = at(9), m = at(24), l = at(48), shut = (p: Pt) => !this.place.inside(p.x, p.z, EDGE) || this.place.waterDepthAt(p.x, p.z) > WADE || LAWNS.some((q) => sdPolygon(p, q) < 0);
      const score = Math.cos(i * 0.28) + 0.35 * (this.place.biomeAt(m.x, m.z).forest + this.place.biomeAt(l.x, l.z).forest) - 1.5 * Number(shut(n)) - 0.8 * Number(shut(m)) - 0.3 * Math.abs(wrap(a - d.yaw)) / Math.PI;
      if (score > top) { top = score; best = a; }
    }
    return best;
  }

  private move(d: Mind, dt: number) {
    const flee = d.state === 'flee' || d.state === 'charge';
    d.down = toward(d.down, d.bed ? 1 : 0, dt * (flee ? 2.6 : 0.7));
    if (this.you?.busy && angry(d.state)) { d.speed = 0; return; } // it waits for you to look up
    const n = NATURE[d.kind], turns = d.state === 'warn' ? 3 : 1.6;
    let target = flee ? n.run : d.state === 'walk' ? n.walk : 0;
    if (d.reel > 0) target *= 0.3;
    if (d.down > 0.25) target = 0;
    if (target > 0) {
      // go round whatever is in the way: try turning a little, then more, first to the side that worked last time
      const look = 1 + d.speed * 0.45, clear = (a: number) => {
        const sx = Math.sin(a), cz = Math.cos(a);
        for (let m = 0.3; m <= look + 1e-6; m += m < 1 ? 0.45 : 1) if (!this.step(d.x, d.z, d.x + sx * m, d.z + cz * m)) return false;
        return true;
      };
      let way: number | null = null;
      for (let k = 0; k <= 8 && way === null; k++) for (const s of k ? [d.side, -d.side] : [1]) if (clear(d.want + s * k * 0.35)) { way = d.want + s * k * 0.35; if (k) d.side = s; break; }
      if (way === null) { target = 0; d.want += Math.PI; if (!flee) d.timer = 0; }
      else {
        const turn = wrap(way - d.yaw), most = (flee ? 6 : 2.2) * dt;
        d.yaw = wrap(d.yaw + Math.max(-most, Math.min(most, turn)));
        if (Math.abs(turn) > 0.9) target *= 0.3;
      }
    } else if (d.down < 0.05) d.yaw = wrap(d.yaw + Math.max(-turns * dt, Math.min(turns * dt, wrap(d.want - d.yaw))));
    d.speed = toward(d.speed, target, dt * (target > d.speed ? (flee ? 14 : 2) : d.state === 'swat' ? 28 : flee ? 14 : 4));
    if (d.speed <= 0) return;
    const x = d.x + Math.sin(d.yaw) * d.speed * dt, z = d.z + Math.cos(d.yaw) * d.speed * dt;
    if (this.step(d.x, d.z, x, z) || !this.open(d.x, d.z)) { d.x = x; d.z = z; d.y = this.place.heightAt(x, z); }
    else d.speed = Math.min(d.speed, 0.4);
  }
}

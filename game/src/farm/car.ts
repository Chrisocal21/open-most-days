/**
 * Your El Cajon, with nothing about how it looks: how it speeds up, brakes and steers, what stops it, and where you can climb out.
 * The pedals, the steering and the parts you can point at come from Chris's Salvage Road (rules/driving.ts and vehicleZones.ts), made gentler.
 */
import { BODY, DEEP, EDGE, type Ground } from '../player/walker';
import { boxAhead } from './reach';

/** Where it stands, by its middle. At yaw 0 its nose points along +z, and its left side is +x. */
export type Pose = { x: number; z: number; yaw: number };
/** Measured off the model, in metres from its middle: the ends, half its width, the axles and how far out the wheels are. */
export const SIZE = { front: 2.76, back: -2.78, half: 0.98, tall: 1.75, frontAxle: 1.8, rearAxle: -1.3, wheelX: 0.82, wheel: 0.38 };
/** Beside the drive at Home, where it stands on a new farm. */
export const DRIVE_SPOT: Pose = { x: -187, z: -88, yaw: 0 };
export const newCar = (): Pose => ({ ...DRIVE_SPOT });

export const DRIVING = {
  /** Top speeds (m/s): about 42 and 10 miles an hour. */
  top: 19, reverse: 4.5,
  /** How hard it pulls away, backs up, brakes, and slows when you let go (m/s each second). */
  pull: 3.2, back: 2, brake: 7, coast: 1.1, power: 42,
  /** The most the front wheels turn, how fast they go over and come back, and the hardest it corners. */
  lock: 0.55, over: 1.3, home: 2.2, corner: 3.5,
};
/** Slower than this you can climb out, or change between forward and reverse. */
export const STOPPED = 0.5;
/** It drives through water this deep, and no deeper. */
export const FORD = 0.45;
/** The steepest it goes, along or across. */
const STEEP = 0.62;
const LONG = SIZE.frontAxle - SIZE.rearAxle, TICK = 1 / 60;
/** What bumps into things: five circles down its length. */
const ROUND = 0.95, ALONG = [-1.82, -0.91, 0, 0.91, 1.82];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** One of the car's own places, in the world. */
export const onCar = (p: Pose, left: number, ahead: number) => ({ x: p.x + left * Math.cos(p.yaw) + ahead * Math.sin(p.yaw), z: p.z - left * Math.sin(p.yaw) + ahead * Math.cos(p.yaw) });

/** The speed after `dt`. The pedal against the way you are rolling brakes first, and only then pulls the other way. */
export function pedal(speed: number, go: number, brake: boolean, dt: number): number {
  const D = DRIVING, slow = (by: number) => Math.sign(speed) * Math.max(0, Math.abs(speed) - by * dt) || 0;
  if (brake || go * speed < 0 && Math.abs(speed) > STOPPED) return slow(D.brake);
  if (go > 0) return Math.min(D.top, speed + go * Math.min(D.pull, D.power / Math.max(1, speed)) * (1 - (Math.max(0, speed) / D.top) ** 3) * dt);
  if (go < 0) return Math.max(-D.reverse, speed + go * D.back * dt);
  return slow(D.coast);
}
/** The most the wheels turn at this speed: less the faster you go, so it never throws you about. */
export const lockAt = (speed: number) => Math.min(DRIVING.lock, Math.atan((LONG * DRIVING.corner) / Math.max(0.01, speed * speed)));
/** The front wheels move toward what you ask for. Left is plus. */
export function steering(now: number, turn: number, speed: number, dt: number): number {
  const most = lockAt(speed), to = clamp(turn, -1, 1) * most, held = clamp(now, -most, most), back = Math.abs(to) < Math.abs(held) || to * held < 0;
  return held + clamp(to - held, -1, 1) * Math.min(1, ((back ? DRIVING.home : DRIVING.over) * dt) / Math.max(1e-9, Math.min(1, Math.abs(to - held))));
}

export type Pedals = { go: number; turn: number; brake: boolean };
export class Car {
  speed = 0;
  steer = 0;
  /** Ground covered (m), forward less backward: it turns the wheels. */
  rolled = 0;
  /** `at` is kept up to date as it drives, so the save always has it. */
  constructor(readonly at: Pose, private ground: Ground) {}

  update(dt: number, want: Pedals) {
    const whole = Math.min(dt, 0.25), steps = Math.max(1, Math.ceil(whole / TICK - 1e-6));
    for (let i = 0; i < steps; i++) this.step(whole / steps, want);
  }

  private step(dt: number, want: Pedals) {
    this.speed = pedal(this.speed, want.go, want.brake, dt);
    this.steer = steering(this.steer, want.turn, this.speed, dt);
    if (!this.speed || !dt) return;
    const { at } = this, went = this.speed * dt, yaw = at.yaw + (went / LONG) * Math.tan(this.steer), rear = onCar(at, 0, SIZE.rearAxle), mid = (at.yaw + yaw) / 2;
    // the back wheels follow the way it points, and the rest swings round them
    const to = this.clear({ x: rear.x + Math.sin(mid) * went - Math.sin(yaw) * SIZE.rearAxle, z: rear.z + Math.cos(mid) * went - Math.cos(yaw) * SIZE.rearAxle, yaw });
    // something may have parked against it, or been built round it: then it may always drive out
    if ((!to && this.clear(at)) || (to && this.barred(to.pose))) { this.speed = 0; return; }
    const next = to?.pose ?? { ...at, x: at.x + Math.sin(yaw) * went, z: at.z + Math.cos(yaw) * went, yaw };
    if (to?.hit) { const along = ((next.x - at.x) * Math.sin(yaw) + (next.z - at.z) * Math.cos(yaw)) / dt; this.speed = this.speed > 0 ? clamp(along, 0, this.speed) : clamp(along, this.speed, 0); }
    Object.assign(at, next);
    this.rolled += this.speed * dt;
  }

  /** Pushed out of any wall or trunk it is in, or null if there is no room. */
  private clear(from: Pose): { pose: Pose; hit: boolean } | null {
    const p = { ...from }, g = this.ground;
    for (let round = 0, any = false; round < 5; round++) {
      let hit = false;
      for (const a of ALONG) {
        const c = onCar(p, 0, a), out = g.wallPush?.(c.x, c.z, ROUND);
        if (out) { p.x += out.x - c.x; p.z += out.z - c.z; hit ||= Math.hypot(out.x - c.x, out.z - c.z) > 1e-6; }
        for (const t of g.trunksNear(c.x, c.z, ROUND)) {
          const q = onCar(p, 0, a), dx = q.x - t.x, dz = q.z - t.z, d = Math.hypot(dx, dz), need = t.r + ROUND;
          if (d >= need - 1e-6) continue;
          p.x += (d > 1e-6 ? dx / d : 1) * (need - d); p.z += (d > 1e-6 ? dz / d : 0) * (need - d); hit = true;
        }
      }
      if (!hit) return { pose: p, hit: any };
      any = true;
    }
    return null;
  }

  /** Deep water, the edge of the map and steep ground. It can always go back the way it came. */
  private barred(p: Pose): boolean {
    const g = this.ground, now = this.at;
    for (const a of [SIZE.back, 0, SIZE.front]) {
      const to = onCar(p, 0, a), was = onCar(now, 0, a), deep = g.waterDepthAt(to.x, to.z);
      if (deep > FORD && deep > g.waterDepthAt(was.x, was.z)) return true;
      if (!g.inside(to.x, to.z, EDGE) && Math.max(Math.abs(to.x), Math.abs(to.z)) > Math.max(Math.abs(was.x), Math.abs(was.z))) return true;
    }
    const [ahead, across] = tilt(g, p), [wasAhead, wasAcross] = tilt(g, now);
    return (Math.abs(ahead) > STEEP && Math.abs(ahead) > Math.abs(wasAhead)) || (Math.abs(across) > STEEP && Math.abs(across) > Math.abs(wasAcross));
  }
}

/** How the ground slopes under the wheels: up toward the nose, and up toward the left. */
export function tilt(g: Pick<Ground, 'heightAt'>, p: Pose): [ahead: number, across: number, middle: number] {
  const h = (left: number, ahead: number) => { const q = onCar(p, left, ahead); return g.heightAt(q.x, q.z); }, w = SIZE.wheelX;
  const fl = h(w, SIZE.frontAxle), fr = h(-w, SIZE.frontAxle), rl = h(w, SIZE.rearAxle), rr = h(-w, SIZE.rearAxle), front = (fl + fr) / 2, rear = (rl + rr) / 2, up = (front - rear) / LONG;
  return [up, (fl + rl - fr - rr) / (4 * w), rear - up * SIZE.rearAxle];
}

/** Where you stand when you climb out: by your own door, or the other one, or behind it or in front. Null if there is no room anywhere. */
export function stepOut(p: Pose, g: Ground): { x: number; z: number } | null {
  const side = SIZE.half + BODY + 0.12, floor = g.heightAt(p.x, p.z);
  for (const [left, ahead] of [[side, 0.1], [-side, 0.1], [side, -1.6], [-side, -1.6], [0, SIZE.back - BODY - 0.15], [0, SIZE.front + BODY + 0.15]]) {
    const { x, z } = onCar(p, left, ahead);
    if (g.inside(x, z, EDGE) && g.waterDepthAt(x, z) <= DEEP && !g.wallPush?.(x, z, BODY) && Math.abs(g.heightAt(x, z) - floor) < 1.3 && !g.trunksNear(x, z, BODY).some((t) => Math.hypot(t.x - x, t.z - z) < t.r + BODY)) return { x, z };
  }
  return null;
}

export type Panel = 'hood' | 'driver' | 'passenger' | 'tailgate';
/** Which part of it you are looking at, within reach. `eye` and `ahead` are in the car's own metres, up from the ground. The bed's sides are nothing. */
export function panelAt(eye: { x: number; y: number; z: number }, ahead: { x: number; y: number; z: number }, reach: number): Panel | 'side' | null {
  const { front, back, half, tall } = SIZE, d = boxAhead(eye, ahead, reach, 0, tall / 2, (front + back) / 2, half * 2, tall, front - back);
  if (d === null) return null;
  const z = eye.z + ahead.z * d, x = eye.x + ahead.x * d;
  return z > 0.98 ? 'hood' : z > -0.55 ? (x >= 0 ? 'driver' : 'passenger') : z < -2.1 ? 'tailgate' : 'side';
}

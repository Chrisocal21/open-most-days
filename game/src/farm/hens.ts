/** How the hens get about, with nothing about how they look: they wander, scratch and peck in their yard, step out of your way, and go up the ramp to bed when it gets dark. In the coop's own metres: x across, z out from the front. */
import { FEEDER, NESTS, RAMP, WATERER, YARD } from './base';
import { HENS } from './coop';

/** The hours they come out and go in, and how fast they walk, and run (m/s). */
export const UP = 5.6, BED = 20.4, STROLL = 0.38, HURRY = 1.5;
/** How much room a hen takes up, how close you can come before she moves, and how near the fence she goes (m). */
export const ROUND = 0.17, SHY = 1.15, CLEAR = 0.32;
type Doing = 'stand' | 'peck' | 'walk';
export type Hen = { x: number; z: number; /** How high she is, on the ramp. */ y: number; yaw: number; doing: Doing; /** Seconds she has been at it, and until she thinks again. */ since: number; left: number; to: { x: number; z: number }; /** How fast she is going, and how far she has walked, for her legs (m). */ speed: number; far: number; /** In bed, out of sight. */ inside: boolean };
const THINGS = [{ ...FEEDER, r: FEEDER.r + 0.03 }, { ...WATERER, r: WATERER.r + 0.03 }], FOOT = { x: RAMP.x, z: RAMP.foot + 0.25 };
export const awake = (hour: number) => hour >= UP && hour < BED;

export class Flock {
  readonly hens: Hen[] = HENS.map((_, i) => ({ x: RAMP.x, z: RAMP.top, y: RAMP.tall, yaw: 0, doing: 'stand', since: 0, left: 0.8 + i * 1.7, to: { ...FOOT }, speed: 0, far: i, inside: true }));
  constructor(private readonly chance: () => number = Math.random) {}

  /** Put them where they would be at this hour, when nobody was watching. */
  settle(hour: number): void {
    for (const [i, h] of this.hens.entries()) if (awake(hour)) Object.assign(h, this.somewhere(false), { y: 0, yaw: this.chance() * 6.3, inside: false, doing: 'peck', since: 0, left: this.chance() * 4 }); else Object.assign(h, { x: RAMP.x, z: RAMP.top, y: RAMP.tall, inside: true, left: 0.8 + i * 1.7 });
  }
  update(dt: number, hour: number, food: boolean, you: { x: number; z: number } | null): void {
    const day = awake(hour);
    for (const h of this.hens) {
      h.since += dt; h.left -= dt; h.speed = 0;
      if (h.inside) { if (day && h.left <= 0 && !this.hens.some((o) => o !== h && !o.inside && onRamp(o))) Object.assign(h, { inside: false, doing: 'walk', to: { ...FOOT }, left: 12, yaw: 0, since: 0 }); continue; }
      if (onRamp(h)) { this.ramp(h, dt, day); continue; }
      const dx = you ? h.x - you.x : 9, dz = you ? h.z - you.z : 9, near = Math.hypot(dx, dz);
      let fast = STROLL;
      if (near < SHY) { const to = inYard({ x: h.x + (dx / (near || 1)) * 1.2 + (this.chance() - 0.5) * 0.3, z: h.z + (dz / (near || 1)) * 1.2 }); if (h.doing !== 'walk' || h.left <= 0) Object.assign(h, { doing: 'walk', since: 0, left: 0.8, to }); fast = HURRY; }
      else if (!day) {
        if (Math.hypot(h.x - FOOT.x, h.z - FOOT.z) < 0.12 && !this.hens.some((o) => o !== h && !o.inside && onRamp(o))) { h.x = RAMP.x; h.z = RAMP.foot - 0.01; h.yaw = Math.PI; continue; }
        // one at a time: the others wait a little way off
        const first = this.hens.filter((o) => !o.inside && !onRamp(o)).sort((a, b) => off(a) - off(b))[0] === h;
        h.doing = 'walk'; h.to = first ? FOOT : { x: FOOT.x + (h.x < FOOT.x ? -0.7 : 0.7), z: FOOT.z + 0.7 }; h.left = 1;
        if (Math.hypot(h.x - h.to.x, h.z - h.to.z) < (first ? 0.06 : 0.3)) { h.doing = 'stand'; continue; }
      } else if (h.left <= 0 || (h.doing === 'walk' && Math.hypot(h.x - h.to.x, h.z - h.to.z) < 0.1)) this.think(h, food);
      if (h.doing === 'walk') this.walk(h, dt, fast);
    }
  }
  private think(h: Hen, food: boolean) {
    const c = this.chance(); h.since = 0;
    if (h.doing === 'walk') { const d = Math.hypot(h.x - FEEDER.x, h.z - FEEDER.z), eats = food && d < FEEDER.r + 0.4; if (eats) h.yaw = Math.atan2(FEEDER.x - h.x, FEEDER.z - h.z); h.doing = eats || c < 0.7 ? 'peck' : 'stand'; h.left = eats ? 5 + c * 6 : 1.5 + c * 4; }
    else if (c < 0.62) { h.doing = 'walk'; h.to = this.somewhere(food); h.left = 9; }
    else { h.doing = h.doing === 'peck' ? 'stand' : 'peck'; h.left = 1.5 + c * 3; }
  }
  /** A free place in the yard. Now and then it is the feeder. */
  private somewhere(food: boolean) {
    if (food && this.chance() < 0.3) { const a = this.chance() * 6.3; return { x: FEEDER.x + Math.sin(a) * (FEEDER.r + 0.24), z: FEEDER.z + Math.cos(a) * (FEEDER.r + 0.24) }; }
    return inYard({ x: (this.chance() - 0.5) * 2 * YARD.half, z: YARD.back + this.chance() * (YARD.front - YARD.back) });
  }
  private walk(h: Hen, dt: number, speed: number) {
    const dx = h.to.x - h.x, dz = h.to.z - h.z, d = Math.hypot(dx, dz), turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - h.yaw), Math.cos(Math.atan2(dx, dz) - h.yaw));
    if (d < 1e-3) return;
    h.yaw += turn * Math.min(1, dt * (speed > 1 ? 12 : 5));
    const go = Math.min(d, speed * dt * Math.max(0.15, Math.cos(turn)));
    h.x += Math.sin(h.yaw) * go; h.z += Math.cos(h.yaw) * go; h.speed = go / Math.max(dt, 1e-6); h.far += go;
    for (const o of this.hens) if (o !== h && !o.inside && !onRamp(o)) shove(h, o, 2 * ROUND);
    Object.assign(h, inYard(h));
  }
  private ramp(h: Hen, dt: number, day: boolean) {
    h.yaw = day ? 0 : Math.PI; h.speed = STROLL * 0.8; h.far += h.speed * dt; h.z += (day ? 1 : -1) * h.speed * dt; h.doing = 'walk';
    h.y = RAMP.tall * Math.max(0, Math.min(1, (RAMP.foot - h.z) / (RAMP.foot - RAMP.top)));
    if (h.z <= RAMP.top) Object.assign(h, { inside: true, z: RAMP.top, left: 1 + this.chance() * 3 });
    else if (h.z >= RAMP.foot) Object.assign(h, { y: 0, z: RAMP.foot + 0.02, to: this.somewhere(false), left: 9 });
  }
}
const off = (h: Hen) => Math.hypot(h.x - FOOT.x, h.z - FOOT.z), onRamp = (h: Hen) => h.z < RAMP.foot && Math.abs(h.x - RAMP.x) < 0.02 && !h.inside;
function shove(p: { x: number; z: number }, from: { x: number; z: number }, r: number) { const dx = p.x - from.x, dz = p.z - from.z, d = Math.hypot(dx, dz); if (d < r) { p.x = from.x + (d > 1e-6 ? dx / d : 1) * r; p.z = from.z + (d > 1e-6 ? dz / d : 0) * r; } }
/** The nearest place in the yard a hen can stand: off the fence, the coop and its ramp, the nest boxes, the feeder and the water. */
export function inYard({ x, z }: { x: number; z: number }) {
  const p = { x, z };
  for (const t of THINGS) shove(p, t, t.r + ROUND);
  p.x = Math.max(CLEAR - YARD.half, Math.min(YARD.half - CLEAR, p.x)); p.z = Math.max(YARD.back + CLEAR, Math.min(YARD.front - CLEAR, p.z));
  if (p.z < RAMP.foot + 0.15 && Math.abs(p.x - RAMP.x) < 0.42) p.z = RAMP.foot + 0.15;
  if (p.z < NESTS.out + NESTS.deep / 2 + CLEAR && Math.abs(p.x - NESTS.x) < NESTS.wide / 2 + CLEAR) p.z = NESTS.out + NESTS.deep / 2 + CLEAR;
  return p;
}

/**
 * Walking. The speeds, jump, crouch and "slide along the shore" rule come from Least Concern's player/controller.ts, on top of
 * Island Survival by Alexander Angelov (MIT, licenses/island-survival-LICENSE.txt), rewritten to stand on the land's own height
 * instead of a physics world. Buildings are simple solid shapes for now; Rapier joins when you can go inside or build.
 */
export type Ground = {
  /** `feet`: how high yours are now, where there is one floor over another. */
  heightAt(x: number, z: number, feet?: number): number;
  waterDepthAt(x: number, z: number): number;
  trunksNear(x: number, z: number, r: number): { x: number; z: number; r: number }[];
  inside(x: number, z: number, margin?: number): boolean;
  /** If a body of radius `r` here is in a wall, the nearest place outside it. */
  wallPush?(x: number, z: number, r: number, feet?: number): { x: number; z: number } | null;
  /** How high the ceiling is over feet this high, or Infinity. */
  roofAt?(x: number, z: number, feet: number): number;
};
/** What the player wants: forward and strafe from -1 to 1. */
export type Wish = { forward: number; strafe: number; run: boolean; crouch: boolean; jump: boolean };

export const WALK = 4.4, RUN = 7.2, JUMP = 6.8, GRAVITY = -18, EYE = 1.67;
const CROUCH_SPEED = 0.5, CROUCH_DROP = 0.45, CROUCH_RATE = 6;
export const BODY = 0.35;
/** From the feet to the top of the head (m). */
const HEAD = 1.8;
/** Water deeper than this stops you: bridges, not swimming, get you across. */
export const DEEP = 1.1;
/** Steepest climb (rise over run): about 48 degrees. */
export const STEEP = 1.1;
/** How far from the edge of the square mile you are turned back (m). */
export const EDGE = 12;
/** Ground falling away by less than this in one step keeps your feet on it. */
const SNAP = 0.3;
/** Longest single step of the simulation (s). */
const TICK = 1 / 60;
/** Slope is measured over this distance (m), so one rough spot is not a wall. */
const PROBE = 0.6;

export class Walker {
  x = 0; y = 0; z = 0; // the feet
  yaw = 0; pitch = 0;
  grounded = true;
  /** Ground covered in the last update, in metres per second. */
  speed = 0;
  running = false;
  crouched = 0; // 0 standing, 1 fully down
  private vy = 0;
  private jumpHeld = false;

  constructor(private ground: Ground) {}

  place(x: number, z: number, yaw: number, pitch = 0) {
    this.x = x; this.z = z; this.y = this.ground.heightAt(x, z);
    this.yaw = yaw; this.pitch = pitch; this.vy = 0; this.grounded = true;
  }

  look(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy));
  }

  get eyeY() {
    return this.y + EYE - CROUCH_DROP * this.crouched;
  }

  /** May the feet go from here to (x, z)? You can always walk out of trouble: to shallower water, or back inside the edge. */
  private open(x: number, z: number): boolean {
    const g = this.ground;
    if (!g.inside(x, z, EDGE) && Math.max(Math.abs(x), Math.abs(z)) > Math.max(Math.abs(this.x), Math.abs(this.z))) return false;
    const deep = g.waterDepthAt(x, z);
    if (deep > DEEP && deep >= g.waterDepthAt(this.x, this.z)) return false;
    const d = Math.hypot(x - this.x, z - this.z);
    if (d < 1e-9) return true;
    const ux = (x - this.x) / d, uz = (z - this.z) / d;
    const rise = g.heightAt(this.x + ux * PROBE, this.z + uz * PROBE, this.y) - g.heightAt(this.x, this.z, this.y);
    // steep ground stops a climb, and cannot be jumped up either
    return rise <= STEEP * PROBE;
  }

  update(dt: number, wish: Wish) {
    const x0 = this.x, z0 = this.z, whole = Math.min(dt, 0.25), steps = Math.max(1, Math.ceil(whole / TICK - 1e-6));
    for (let i = 0; i < steps; i++) this.step(whole / steps, wish);
    this.speed = whole > 0 ? Math.hypot(this.x - x0, this.z - z0) / whole : 0;
  }

  private step(dt: number, wish: Wish) {
    const g = this.ground, len = Math.hypot(wish.forward, wish.strafe);
    this.running = wish.run && !wish.crouch && len > 0;
    this.crouched = wish.crouch ? Math.min(1, this.crouched + CROUCH_RATE * dt) : Math.max(0, this.crouched - CROUCH_RATE * dt);
    if (len > 0) {
      const wade = 1 - 0.55 * Math.min(1, g.waterDepthAt(this.x, this.z) / DEEP);
      const move = ((this.running ? RUN : WALK) * (wish.crouch ? CROUCH_SPEED : 1) * wade * dt) / Math.max(1, len);
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
      const dx = (wish.strafe * c - wish.forward * s) * move, dz = (-wish.strafe * s - wish.forward * c) * move;
      // blocked: slide along whichever way is open
      if (this.open(this.x + dx, this.z + dz)) { this.x += dx; this.z += dz; }
      else if (Math.abs(dx) > 1e-9 && this.open(this.x + dx, this.z)) this.x += dx;
      else if (Math.abs(dz) > 1e-9 && this.open(this.x, this.z + dz)) this.z += dz;
      this.pushOut();
    }
    if (!wish.jump) this.jumpHeld = false;
    if (wish.jump && this.grounded && !this.jumpHeld) { this.vy = JUMP; this.grounded = false; this.jumpHeld = true; }
    const floor = g.heightAt(this.x, this.z, this.y);
    if (this.grounded && this.y - floor < SNAP) { this.y = floor; this.vy = 0; return; }
    this.grounded = false;
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.vy > 0 && g.roofAt) { const most = g.roofAt(this.x, this.z, this.y) - HEAD; if (this.y > most) { this.y = Math.max(floor, most); this.vy = 0; } }
    if (this.y <= floor) { this.y = floor; this.vy = 0; this.grounded = true; }
  }

  /** Step out of any building, then of any trunk. Tree trunks and boulders are round posts: step out of any you have walked into, unless that would leave open ground. */
  private pushOut() {
    const out = this.ground.wallPush?.(this.x, this.z, BODY, this.y);
    if (out) { this.x = out.x; this.z = out.z; }
    for (const t of this.ground.trunksNear(this.x, this.z, BODY)) {
      const dx = this.x - t.x, dz = this.z - t.z, d = Math.hypot(dx, dz), need = t.r + BODY;
      if (d >= need) continue;
      const nx = d > 1e-6 ? t.x + (dx / d) * need : t.x + need, nz = d > 1e-6 ? t.z + (dz / d) * need : t.z;
      if (this.ground.waterDepthAt(nx, nz) <= DEEP && this.ground.inside(nx, nz, EDGE)) { this.x = nx; this.z = nz; }
    }
  }
}

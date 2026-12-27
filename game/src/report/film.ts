/** The one-minute film F9 plays: eight places from sunrise to night. The same path every time, so two computers can be compared. No drawing in here. */
import { MAX_PITCH, surfaceAt, type FlyWorld } from '../land/camera/freefly';

/** Where the camera goes from and to, and what it looks at: x, metres above the ground, z. */
type At = readonly [x: number, h: number, z: number];
export type Shot = { name: string; hour: number; from: At; to: At; look: At; lookTo?: At };
export const SHOTS: readonly Shot[] = [
  { name: 'Home', hour: 5.4, from: [-128, 9, -34], to: [-168, 4, -58], look: [-186, 5, -128] },
  { name: 'The garden', hour: 7.4, from: [-222, 2.6, -88], to: [-246, 2.1, -96], look: [-250, 0.5, -128], lookTo: [-268, 1, -138] },
  { name: 'East Field', hour: 10, from: [430, 9, -224], to: [520, 15, -176], look: [636, 6, -72] },
  { name: 'The Lake', hour: 13, from: [-214, 3, -506], to: [-300, 10, -532], look: [-560, 14, -680] },
  { name: 'The Crossroads', hour: 16, from: [-180, 13, 58], to: [-180, 4, 96], look: [-180, 2, 200] },
  { name: 'Big Woods', hour: 17, from: [400, 2.2, -510], to: [409, 2.4, -519], look: [434, 4, -547] },
  { name: 'The red mountains', hour: 19.6, from: [-250, 60, 40], to: [-190, 78, -60], look: [-60, 120, -1500] },
  { name: 'Home, after dark', hour: 22.4, from: [-196, 2.6, -84], to: [-160, 12, -40], look: [-186, 5, -128] },
];
export const EACH = 7.5, LENGTH = SHOTS.length * EACH, STARTS = SHOTS.map((_, i) => i * EACH);
/** The black between places (s, each side), when the logo comes up, and how much time passes in a place (hours). */
export const FADE = 0.45, LOGO = LENGTH - 5, PASSES = 0.15;
const CLEAR = 1.5;

export type Pose = { shot: number; x: number; y: number; z: number; yaw: number; pitch: number; hour: number; /** 0 a clear picture, 1 black. */ black: number };
export function filmAt(t: number, world: FlyWorld): Pose {
  const time = Math.min(LENGTH, Math.max(0, t)), shot = Math.min(SHOTS.length - 1, Math.floor(time / EACH)), into = time - shot * EACH, s = SHOTS[shot], k = into / EACH;
  const mix = (a: number, b: number) => a + (b - a) * k, high = (p: At) => surfaceAt(world, p[0], p[2]) + p[1], end = s.lookTo ?? s.look;
  const x = mix(s.from[0], s.to[0]), z = mix(s.from[2], s.to[2]), y = Math.max(mix(high(s.from), high(s.to)), surfaceAt(world, x, z) + CLEAR);
  const dx = mix(s.look[0], end[0]) - x, dz = mix(s.look[2], end[2]) - z, dy = mix(high(s.look), high(end)) - y;
  return {
    shot, x, y, z, yaw: Math.atan2(-dx, -dz), pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, Math.atan2(dy, Math.hypot(dx, dz)))), hour: s.hour + PASSES * k,
    black: Math.max(0, 1 - into / FADE, shot < SHOTS.length - 1 ? 1 - (EACH - into) / FADE : 0),
  };
}

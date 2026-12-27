/** The trailer, shot by shot: who does what, where the camera is, the words, and the sounds. Seconds, and metres in the world. */
import { Group, Quaternion, Vector3, type PerspectiveCamera } from 'three/webgpu';
import { createAnimals } from '../src/animals/animalView';
import type { Animal } from '../src/animals/herds';
import type { Kind } from '../src/animals/kinds';
import { STRIPS, stripBeds } from '../src/farm/field';
import { dig, plant, type Garden } from '../src/farm/garden';
import type { Landscape } from '../src/land';
import { STAND } from '../src/farm/stand';
import { createBasket, createBoat, createClerk, createMan, createSplash, v } from './actors';

/** What the game hands over when it runs on this computer (`window.omd`). */
export type Game = { land: Landscape; gardening: { garden: Garden; update(dt: number, camera: PerspectiveCamera, hours: number, me: null): void; changed(): void }; crew: { update(dt: number, camera: PerspectiveCamera): void } };
export type Sound = 'roar' | 'growl' | 'yell' | 'help' | 'splash' | 'motor' | 'hooves' | 'steps' | 'whack' | 'beep' | 'yeehaw' | 'thud' | 'owl';
export type Cue = { at: number; what: Sound; long?: number; loud?: number; side?: number; /** Heard from far off. */ far?: number };
export type Shot = {
  name: string; long: number; hour: number; fov?: number; captions?: [text: string, from: number, to: number][]; cues?: Cue[]; air?: 'birds' | 'forest' | 'lake' | 'night' | 'wind';
  /** Black at the start and end (s). */ fadeIn?: number; fadeOut?: number; phone?: boolean; logo?: number; credits?: number;
  /** Put everybody in place for `t` seconds in. `cam` goes at `p`, looking at `q`. */
  frame(t: number, dt: number, cam: (x: number, y: number, z: number, lx: number, ly: number, lz: number, shake?: number) => void): void;
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (k: number) => Math.max(0, Math.min(1, k)), soft = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c); };
const beast = (kind: Kind, size: number, buck = false): Animal => ({ kind, herd: 0, x: 0, y: -50, z: 0, yaw: 0, speed: 0, size, buck, state: 'stand', gone: 0, taken: true, graze: false, down: 0, bed: false, alert: 0 });

export async function createShots(game: Game, boatFile: ArrayBuffer): Promise<{ shots: Shot[]; clear(): void; /** Move the animals. */ update(dt: number, camera: PerspectiveCamera): void }> {
  const { land, gardening } = game, { valley, scene, camera } = land, ground = (x: number, z: number) => valley.heightAt(x, z), cast = new Group();
  const [farmer, hunter, fisher, neighbor, clerk, basket, boat] = await Promise.all([
    createMan(), createMan({ coat: [0x6e5338, 0x5d4d3b, 0xb8a588], hat: [0x6b5236, 0x57473a, 0xa8927a] }), createMan({ coat: [0xe0a512, 0xd9a018, 0xf2c84a] }),
    createMan({ coat: [0xa82a1e, 0x8f2018, 0xc8503c] }), createClerk(), createBasket(), createBoat(boatFile),
  ]);
  const splash = createSplash(), mount = beast('deer', 1.45, true), doe = beast('deer', 1), doe2 = beast('deer', 0.92), rabbit = beast('rabbit', 1.1), bear = beast('bear', 1.12), herd = [mount, doe, doe2, rabbit, bear], animals = await createAnimals(herd, ground, 'high');
  farmer.body.add(basket);
  const everybody = [farmer.body, hunter.body, fisher.body, neighbor.body, clerk.body, boat.body, boat.wake, splash.object];
  cast.add(...everybody, animals.object); cast.name = 'trailer'; scene.add(cast);
  const clear = () => { for (const o of everybody) o.visible = false; for (const h of herd) h.taken = true; };

  // a farm that has been going a while: a full stand, and rows ready to pick
  const g = gardening.garden, crops = ['corn', 'lettuce', 'tomato', 'potato', 'corn', 'strawberry', 'carrot', 'onion'] as const;
  for (const job in g.hand.jobs) g.hand.jobs[job as keyof typeof g.hand.jobs] = false;
  for (const [n, z] of STRIPS.entries()) for (const s of stripBeds(z)) { dig(g, s.x, s.z); const e = g.beds.get(`${s.x},${s.z}`); if (!e) continue; e.plant = null; plant(g, s.x, s.z, crops[n % crops.length]); if (e.plant) (e.plant as { grown: number }).grown = 15; e.wet = 0.98; }
  for (const c in g.stand.shelf) g.stand.shelf[c as keyof typeof g.stand.shelf] = 40;
  gardening.changed();

  const put = (h: Animal, x: number, z: number, yaw: number, speed = 0, more: Partial<Animal> = {}) => Object.assign(h, { taken: false, x, z, y: ground(x, z), yaw, speed, state: 'stand', graze: false }, more);
  const walk = (m: typeof farmer, x: number, z: number, yaw: number) => { m.body.visible = true; m.at(x, ground(x, z), z, yaw); };
  const back = new Vector3(), q = new Quaternion();
  /** The hunter on his deer. */
  const ride = (t: number, dt: number, x: number, z: number, yaw: number, speed: number, wave: number) => {
    put(mount, x, z, yaw, speed, { state: 'walk' });
    const lope = Math.sin(t * 15);
    hunter.body.visible = true; hunter.body.position.set(x - Math.sin(yaw) * 0.02, ground(x, z) + SEAT + 0.07 * lope, z - Math.cos(yaw) * 0.02); hunter.body.rotation.set(0.1 + 0.07 * Math.cos(t * 15), yaw, 0);
    hunter.play(dt, 'idle'); hunter.ride(t, wave); void back; void q;
  };
  const SEAT = 0.66;
  /** Lake: the boat's course, and the man who fell off it. */
  const LEVEL = valley.waterLevelAt(-320, -600);
  const chase = (t: number, bx: number, bz: number, yaw: number, speed: number, gap: number) => {
    boat.body.visible = boat.wake.visible = fisher.body.visible = splash.object.visible = true;
    const x = bx + Math.sin(yaw) * speed * t, z = bz + Math.cos(yaw) * speed * t, sx = x - Math.sin(yaw) * (gap + 0.35 * t), sz = z - Math.cos(yaw) * (gap + 0.35 * t);
    boat.at(x, LEVEL, z, yaw, t, speed); if (boat.propeller) boat.propeller.rotation.z = t * 40;
    fisher.play(1 / 30, 'idle'); fisher.swim(sx, LEVEL, sz, yaw, t); splash.update(sx, LEVEL, sz, yaw, t);
    return { x, z, sx, sz };
  };
  /** The far side of the road and the tracks: the neighbor runs, the bear is quicker, and he goes for a flight. `t` counts from the start of the run. */
  const Z = 38, HIT = 2.35;
  const mauling = (t: number, dt: number, x0: number, dir: 1 | -1, hit = HIT) => {
    const yaw = (dir * Math.PI) / 2, run = 5.4, x = x0 + dir * run * Math.min(t, hit), after = t - hit;
    neighbor.body.visible = true;
    if (after < 0) { neighbor.at(x, ground(x, Z), Z, yaw); neighbor.play(dt, 'run', run / 4.2, t < 0.1); neighbor.panic(t); }
    else { // up, over, and down: he turns about his middle, not his feet
      const air = 1.15, k = Math.min(after, air), nx = x + dir * 6.2 * k + dir * 0.7 * soft((after - air) / 0.6), h = 0.95 + 5.4 * k - 4.9 * k * k, tip = after < air ? k * 7.6 : 7.6 + (Math.PI * 2.5 - 7.6) * soft((after - air) / 0.25);
      const high = Math.max(0.2, after < air ? h : 0.2 + 0.25 * Math.abs(Math.sin((after - air) * 7)) * Math.exp(-(after - air) * 4));
      neighbor.body.rotation.set(tip, yaw, 0); neighbor.play(dt, 'idle');
      if (after < air + 0.3) neighbor.panic(t * 1.4); // still waving
      const up = 0.95, d = v(0, 1, 0).applyQuaternion(neighbor.body.quaternion).multiplyScalar(up); neighbor.body.position.set(nx - d.x, ground(nx, Z) + high - d.y, Z - d.z);
    }
    const gap = mix(6.5, 1.5, soft(t / hit)), bx = after < 0 ? x - dir * gap : x - dir * 1.5 + dir * 0.5 * soft(after / 0.5);
    put(bear, bx, Z + 0.1, yaw, after < 0 ? 6.6 : 0, { state: after < -0.25 ? 'charge' : after < 0.95 ? 'swat' : 'warn' });
    return { x, bx };
  };
  /** Both of them still at it, running past. */
  const still = (t: number, dt: number, x0: number, dir: 1 | -1, z = Z) => {
    const yaw = (dir * Math.PI) / 2, x = x0 + dir * 5.3 * t; neighbor.body.visible = true; neighbor.at(x, ground(x, z), z, yaw); neighbor.play(dt, 'run', 1.3, t < 0.1); neighbor.panic(t);
    put(bear, x - dir * (3.6 + 0.4 * Math.sin(t * 2)), z + 0.2, yaw, 6.4, { state: 'charge' }); return x;
  };
  /** Where the farmer stops, and where the store worker stands. */
  const STOP = { x: STAND.x - 1.6, z: STAND.z + 3.7 }, WORKER = { x: STAND.x + 2.9, z: STAND.z + 1.1 }, SCENE = { x: -146, z: Z };
  const carry = (dt: number, x: number, z: number, yaw: number, going: boolean, now = false) => {
    walk(farmer, x, z, yaw); farmer.play(dt, going ? 'walk' : 'idle', going ? 1 : 0.7, now); farmer.haul(); farmer.body.updateMatrixWorld(true);
    basket.visible = true; const l = farmer.body.worldToLocal(farmer.B.lh.getWorldPosition(v(0, 0, 0))), r = farmer.body.worldToLocal(farmer.B.rh.getWorldPosition(v(0, 0, 0))); basket.position.set((l.x + r.x) / 2, Math.min(l.y, r.y) - 0.06, Math.max(l.z, r.z) + 0.06);
  };
  const film = (t: number, dt: number, up = 1, yaw = Math.atan2(SCENE.x - WORKER.x, SCENE.z - WORKER.z)) => { clerk.body.visible = true; clerk.at(WORKER.x, ground(WORKER.x, WORKER.z), WORKER.z, yaw); clerk.film(dt, t, up); };
  const eye = (x: number, z: number, h: number) => ground(x, z) + h;
  const toScene = Math.atan2(SCENE.x - STOP.x, SCENE.z - STOP.z), toStand = Math.PI * 0.86;
  const home = Math.atan2(STOP.x + 182, STOP.z + 9); // the way he walks in from the drive

  const shots: Shot[] = [
    { name: 'sunrise', long: 5.5, hour: 6.3, fadeIn: 1.4, air: 'birds', captions: [['There is a quiet little farm in the Midwest.', 1.3, 5.1]],
      frame(t, _dt, cam) { const k = t / 5.5; cam(mix(-128, -146, k), eye(-128, -34, mix(9, 6.5, k)), mix(-34, -44, k), -190, eye(-186, -128, 5), -128); } },
    { name: 'work', long: 5, hour: 8, fov: 38, air: 'birds', captions: [['Where the work is honest.', 0.7, 4.6]], cues: [{ at: 0, what: 'steps', long: 5, loud: 0.5 }],
      frame(t, dt, cam) { const x = -252 + 1.45 * t, z = STRIPS[2] + 3.5; carry(dt, x, z, Math.PI / 2, true, t < 0.1); cam(x + 5.4 - t * 0.12, eye(x, z, 1.15), z - 0.25, x, eye(x, z, 1.15), z - 0.15, 0.3); } },
    { name: 'lake', long: 5.6, hour: 7.2, fov: 40, air: 'lake', captions: [['The lakes are peaceful.', 0.7, 3.5]], cues: [{ at: 0, what: 'motor', long: 5.6, loud: 0.5, far: 0.4 }, { at: 3.2, what: 'splash', long: 2.4, loud: 0.5 }, { at: 3.6, what: 'help', loud: 0.55, far: 0.4 }],
      frame(t, _dt, cam) { // the boat goes by first; he comes into the picture after it
        const p = chase(t, -296, -588, -1.75, 3.1, 11), lag = soft((t - 2.6) / 2), lx = mix(p.x, (p.x + p.sx) / 2 + 1.5, lag), lz = mix(p.z, (p.z + p.sz) / 2, lag); cam(-303, LEVEL + 1.7, -567, lx, LEVEL + 0.9, lz, 0.25); } },
    { name: 'swimmer', long: 3.9, hour: 7.25, fov: 34, air: 'lake', captions: [['Mostly.', 1.5, 3.6]], cues: [{ at: 0, what: 'motor', long: 3.9, loud: 0.35, far: 0.5 }, { at: 0, what: 'splash', long: 3.9, loud: 0.8 }, { at: 0.5, what: 'help', loud: 0.9 }],
      frame(t, _dt, cam) { const p = chase(t + 1, -330, -600, -1.75, 2.7, 4.6), dx = -Math.sin(-1.75), dz = -Math.cos(-1.75); cam(p.x - dx * 0.4 + dz * 2.3, LEVEL + 1.25, p.z - dz * 0.4 - dx * 2.3, mix(p.sx, p.x, 0.3), LEVEL + 0.45, mix(p.sz, p.z, 0.3), 0.7); } },
    { name: 'woods', long: 5.6, hour: 17, fov: 42, air: 'forest', captions: [['The wildlife is respected.', 0.6, 3.1]], cues: [{ at: 1.7, what: 'hooves', long: 3.9, loud: 0.8 }, { at: 3.3, what: 'yeehaw', loud: 0.9 }],
      frame(t, dt, cam) {
        put(doe, 401.5, -465, 1.9, 0, { graze: t < 2.2 }); put(doe2, 398.6, -463.9, 2.4, 0, { graze: t < 2.6 }); put(rabbit, 396.5, -456.7, 1.2);
        const x = 424 - 8.6 * (t - 1.35), z = road(x); if (t > 0.6) ride(t, dt, x, z, Math.atan2(-1, -slope(x)), 8.6, soft((t - 2.8) / 0.4));
        cam(389.5, eye(389.5, -456.3, 1.25), -456.3, mix(399, x, 0.75 * soft((t - 2) / 0.9)), eye(398, -460, 1.35), mix(-461, z, 0.7 * soft((t - 2) / 0.9)), 0.3);
      } },
    { name: 'rider', long: 3.6, hour: 17.1, fov: 32, air: 'forest', captions: [['Very respected.', 1.1, 3.4]], cues: [{ at: 0, what: 'hooves', long: 3.6, loud: 1 }],
      frame(t, dt, cam) { const x = 452 - 8.2 * t, z = road(x); ride(t, dt, x, z, Math.atan2(-1, -slope(x)), 8.2, soft((t - 0.9) / 0.4) * (1 - soft((t - 2.9) / 0.4))); cam(x - 3.4, eye(x - 3.4, road(x - 3.4) + 4.3, 1.5), road(x - 3.4) + 4.3, x - 0.1, eye(x, z, 1.4), z, 1); } },
    { name: 'market', long: 5.2, hour: 15.5, fov: 40, air: 'birds', captions: [['And neighbors look out for each other.', 0.5, 3.7]], cues: [{ at: 0, what: 'steps', long: 4.1, loud: 0.5 }, { at: 3.9, what: 'yell', loud: 0.5, far: 0.8, side: 0.5 }, { at: 4.3, what: 'roar', loud: 0.75, far: 0.45, side: 0.5 }],
      frame(t, dt, cam) {
        const s = Math.min(t, 4.15), x = STOP.x - Math.sin(home) * (4.15 - s) * 1.45, z = STOP.z - Math.cos(home) * (4.15 - s) * 1.45; carry(dt, x, z, mix(home, toScene, soft((t - 4.25) / 0.7)), t < 4.15, t < 0.1); film(t, dt, 0, 0.2);
        cam(mix(-174.5, -173.6, t / 5), eye(-173, 4, 1.55), 6.2, mix(x, STAND.x, 0.35), eye(x, z, 1.35), z - 0.5, 0.3);
      } },
    { name: 'attack', long: 2.1, hour: 15.5, fov: 24, air: 'wind', cues: [{ at: 0.1, what: 'yell', loud: 0.85, far: 0.35 }, { at: 1.3, what: 'roar', loud: 0.9, far: 0.3 }],
      frame(t, dt, cam) { carry(dt, STOP.x, STOP.z, toScene, false, t < 0.1); mauling(t, dt, SCENE.x + 9, -1); const w = Math.sin(toScene), k = Math.cos(toScene); cam(STOP.x - w * 2.5 + k * 0.62, eye(STOP.x, STOP.z, 1.72), STOP.z - k * 2.5 - w * 0.62, SCENE.x + 0.5, eye(SCENE.x, Z, 1.4), Z, 0.35); } },
    { name: 'hit', long: 3.5, hour: 15.5, fov: 27, air: 'wind', cues: [{ at: HIT - 1.5, what: 'whack', loud: 1 }, { at: HIT - 1.45, what: 'yell', loud: 0.95, far: 0.25 }, { at: HIT - 0.33, what: 'thud', loud: 0.8 }, { at: 2.6, what: 'growl', loud: 0.6, far: 0.2 }],
      frame(t, dt, cam) { mauling(t + 1.5, dt, SCENE.x + 9, -1); const hx = SCENE.x + 9 - 5.4 * HIT, k = soft((t - 0.75) / 0.8); cam(hx - 3, eye(hx - 3, 24.5, 1.9), 24.5, mix(hx + 1, hx - 3.2, k), eye(hx, Z, 1.35), Z, 0.6); } },
    { name: 'stare', long: 2.6, hour: 15.5, fov: 24, air: 'wind', cues: [{ at: 0.5, what: 'growl', loud: 0.4, far: 0.7 }, { at: 1.3, what: 'help', loud: 0.4, far: 0.8 }],
      frame(t, dt, cam) { carry(dt, STOP.x, STOP.z, toScene, false, t < 0.1); farmer.twist(farmer.B.head, 0.28 * soft((t - 1.2) / 0.35) * (1 - soft((t - 2) / 0.3)), 0.02); const w = Math.sin(toScene), k = Math.cos(toScene); cam(STOP.x + w * 4.4 - k * 0.5, eye(STOP.x, STOP.z, 1.6), STOP.z + k * 4.4 + w * 0.5, STOP.x, eye(STOP.x, STOP.z, 1.5), STOP.z, 0.12); } },
    { name: 'clerk', long: 2.8, hour: 15.5, fov: 19, air: 'wind', cues: [{ at: 0.7, what: 'beep', loud: 0.5 }, { at: 1.5, what: 'yell', loud: 0.35, far: 0.85 }],
      frame(t, dt, cam) { film(t, dt); const yaw = Math.atan2(SCENE.x - WORKER.x, SCENE.z - WORKER.z), w = Math.sin(yaw + 0.42), k = Math.cos(yaw + 0.42), d = mix(4.4, 3.6, soft(t / 2.8)); cam(WORKER.x + w * d, eye(WORKER.x, WORKER.z, 1.5), WORKER.z + k * d, WORKER.x, eye(WORKER.x, WORKER.z, 1.5), WORKER.z, 0.12); } },
    { name: 'phone', long: 4.2, hour: 15.5, fov: 24, phone: true, air: 'wind', cues: [{ at: 0.1, what: 'yell', loud: 0.7, far: 0.5 }, { at: 1.2, what: 'growl', loud: 0.7, far: 0.4 }, { at: 2.3, what: 'help', loud: 0.75, far: 0.45 }],
      frame(t, dt, cam) { const x = still(t, dt, -158, 1), wob = 0.35 * Math.sin(t * 2.3); camera.fov = mix(24, 13, soft((t - 0.9) / 0.5)); cam(WORKER.x + 0.2, eye(WORKER.x, WORKER.z, 1.5), WORKER.z + 0.5, x - 1.8 + wob, eye(x, Z, 1.15 + 0.12 * Math.sin(t * 3.1)), Z, 1.2); } },
    { name: 'business', long: 5.4, hour: 15.5, fov: 36, air: 'birds', captions: [['Business is good.', 1.7, 4.9]], cues: [{ at: 1, what: 'steps', long: 1.6, loud: 0.45 }, { at: 2.7, what: 'yell', loud: 0.35, far: 0.85 }],
      frame(t, dt, cam) { // he turns his back on it and sells tomatoes; the chase goes by behind him
        const k = soft((t - 0.5) / 0.9), s = clamp((t - 1.15) / 1.35), x = mix(STOP.x, STAND.x - 0.3, s), z = mix(STOP.z, STAND.z + 1.05, s); carry(dt, x, z, mix(toScene, toStand, k), s > 0 && s < 1, t < 0.1); film(t, dt, 1);
        still(Math.max(0, t - 1.1), dt, -141, -1); cam(STAND.x - 1.3, eye(STAND.x, STAND.z, 1.95), STAND.z - 2.6, -167.4, eye(STAND.x, 6, 1.1), 6.2, 0.2); } },
    { name: 'sunset', long: 4.6, hour: 19.1, fov: 34, air: 'lake', captions: [['No two days are the same.', 0.6, 4.1]], cues: [{ at: 0, what: 'motor', long: 4.6, loud: 0.4, far: 0.5 }, { at: 0, what: 'splash', long: 4.6, loud: 0.45, far: 0.3 }, { at: 1.8, what: 'help', loud: 0.45, far: 0.65 }],
      frame(t, _dt, cam) { const p = chase(t + 2, -318, -606, -1.45, 2.6, 6); cam(-316, LEVEL + 1.1, -583, (p.x + p.sx) / 2, LEVEL + 1.7, (p.z + p.sz) / 2, 0.25); } },
    { name: 'logo', long: 7, hour: 19.2, air: 'wind', fadeOut: 0.5, logo: 1.1,
      frame(t, _dt, cam) { const k = t / 7; cam(mix(-250, -212, k), mix(66, 78, k), mix(40, -16, k), -60, 124, -1500); } },
    { name: 'customer', long: 5, hour: 19, fov: 34, fadeIn: 0.5, fadeOut: 0.6, air: 'night', captions: [['Everybody shops here.', 1.9, 4.4]], cues: [{ at: 1, what: 'growl', loud: 0.6 }],
      frame(t, dt, cam) { const x = STAND.x + 0.7, z = STAND.z + 1.9; put(bear, x, z, Math.PI, 0, { state: 'warn' }); film(t, dt, 1, Math.atan2(x - WORKER.x, z - WORKER.z)); cam(STAND.x - 3.4 + t * 0.06, eye(STAND.x, 3, 1.5), STAND.z + 7.2, STAND.x + 1.3, eye(STAND.x, STAND.z, 1.5), STAND.z + 1, 0.15); } },
    { name: 'credits', long: 4, hour: 22, air: 'night', credits: 1, cues: [{ at: 0.6, what: 'owl', loud: 0.5 }], frame(_t, _dt, cam) { cam(-196, eye(-196, -84, 2.6), -84, -186, 9, -128); } },
  ];
  return { shots, clear, update: animals.update };
}

/** Lake Road, where the hunter rides: its middle at this x, and how it bends. */
const PATH = [[330, -468], [460, -452], [580, -472]] as const;
const road = (x: number) => { const t = (x - 330) / 130, i = x < 460 ? 0 : 1; void t; const [a, b] = [PATH[i], PATH[i + 1]], k = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; };
const slope = (x: number) => (road(x + 0.5) - road(x - 0.5));

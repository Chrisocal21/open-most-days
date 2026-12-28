/** Your El Cajon by hand: what a click on each part does, getting in and out, the view from the driver's seat, and how it sits on the ground. */
import { Euler, type Object3D, Quaternion, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Ground } from '../player/walker';
import { pushOutOf } from '../world/farmyard';
import type { Gardening, Special } from './gardening';
import { Car, SIZE, STOPPED, onCar, panelAt, stepOut, tilt, type Panel, type Pedals } from './car';
import { createCarModel } from './carModel';

export type Driving = {
  object: Object3D; readonly car: Car;
  /** You are at the wheel. */
  readonly on: boolean;
  /** Look round from the seat. */
  look(dx: number, dy: number): void;
  /** The keys, or null when nobody is at them: then it rolls to a stop. */
  update(dt: number, want: Pedals | null, camera: PerspectiveCamera): void;
  /** Put the camera in the driver's seat. Also call `ease` after the camera is placed, so getting in and out is not a jump. */
  sit(camera: PerspectiveCamera): void;
  ease(dt: number, camera: PerspectiveCamera): void;
  /** Climb out where there is room, and say where you stand and which way you look. Null if you cannot. */
  out(): { x: number; z: number; yaw: number } | null;
  /** You were taken somewhere else: the car stays where it is. */
  leave(): void;
  /** Where to stand to find it. */
  beside(): { x: number; z: number };
  push(x: number, z: number, r: number): { x: number; z: number } | null;
  ready(on: boolean): void;
};

/** How far you reach to it (m), how long getting in or out takes (s), and how long the keys are shown for. */
const REACH = 2.4, EASE = 0.75, SHOWN = 7;
/** The driver's eyes, and beyond how far it is not drawn, and casts no shadow (m). */
const SEAT = new Vector3(0.415, 1.47, 0.08), SEEN = 450, SHADOW = 110;
const NAME: Record<Panel, string> = { hood: 'the hood', driver: 'the door', passenger: 'the door', tailgate: 'the tailgate' };

/** `ground` is what the car bumps into and stands on. It must not have the car itself in it. */
export function createDriving(gardening: Gardening, ground: Ground): Driving {
  const model = createCarModel(), { object } = model, car = new Car(gardening.garden.car, ground), { at } = car, { sounds } = gardening;
  const open: Record<Panel, number> = { hood: 0, driver: 0, passenger: 0, tailgate: 0 }, wants = { ...open };
  const eye = new Vector3(), way = new Vector3(), up = new Vector3(0, 1, 0), face = new Quaternion(), turn = new Euler(0, 0, 0, 'YXZ'), from = { p: new Vector3(), q: new Quaternion() }, last = { p: new Vector3(), q: new Quaternion() };
  const sits = { y: 0, ahead: 0, across: 0 }, home = { yaw: 0, pitch: 0 };
  let on = false, easing = 0, shown = 0, saying = '', sayFor = 0, casts = true, warming = false, shut = 0;
  const settle = (k: number) => {
    const [ahead, across, y] = tilt(ground, at), pitch = -Math.atan(ahead), roll = Math.atan(across);
    if (Math.abs(y - sits.y) > 1.5) k = 1;
    sits.y += (y - sits.y) * k; sits.ahead += (pitch - sits.ahead) * k; sits.across += (roll - sits.across) * k;
    object.position.set(at.x, sits.y - 0.015, at.z); object.rotation.set(sits.ahead, at.yaw, sits.across, 'YXZ');
  };
  object.traverse((o) => { o.userData.casts = o.castShadow; });
  settle(1);
  const swing = () => { model.hood(open.hood); model.door(1, open.driver); model.door(-1, open.passenger); model.tailgate(open.tailgate); };
  const tell = (t: string) => { saying = t; sayFor = 2.5; };
  /** The door swings open, and shuts behind you. */
  const door = () => { wants.driver = 1; shut = EASE * 0.8; easing = EASE; from.p.copy(last.p); from.q.copy(last.q); sounds.play('hoe', 0.6, 0.7); };
  const before = gardening.special;
  gardening.special = (e, ahead, dt): Special | null => {
    if (!warming && Math.abs(e.x - at.x) < 7 && Math.abs(e.z - at.z) < 7) {
      eye.set(e.x - at.x, e.y - sits.y, e.z - at.z).applyAxisAngle(up, -at.yaw); way.copy(ahead).applyAxisAngle(up, -at.yaw);
      const part = panelAt(eye, way, REACH);
      if (part === 'driver') return { hint: 'Click to get in and drive', ok: true, act: () => {
        on = true; home.yaw = home.pitch = 0; shown = SHOWN; car.speed = car.steer = 0;
        wants.hood = wants.passenger = wants.tailgate = 0; door();
      } };
      if (part && part !== 'side') return { hint: `Click to ${wants[part] ? 'shut' : 'open'} ${NAME[part]}`, ok: true, act: () => { wants[part] = 1 - wants[part]; sounds.play('hoe', 0.6, 0.8); } };
    }
    return before?.(e, ahead, dt) ?? null;
  };
  return {
    object, car,
    get on() { return on; },
    look(dx, dy) { home.yaw = Math.max(-2.5, Math.min(2.5, home.yaw - dx)); home.pitch = Math.max(-1.1, Math.min(1.1, home.pitch - dy)); },
    update(dt, want, camera) {
      if (on || car.speed) {
        car.update(dt, on && want ? want : { go: 0, turn: 0, brake: true });
        settle(1 - Math.exp(-14 * dt));
        for (const [i, w] of model.wheels.entries()) { if (i < 2) w.rotation.y = car.steer; w.children[0].rotation.x = car.rolled / SIZE.wheel; }
        model.steering.rotation.z = -car.steer * 5;
      }
      if (shut > 0 && (shut -= dt) <= 0) wants.driver = 0;
      let moved = false;
      for (const k of Object.keys(open) as Panel[]) if (open[k] !== wants[k]) { open[k] += Math.max(-dt * 2.6, Math.min(dt * 2.6, wants[k] - open[k])); moved = true; }
      if (moved) swing();
      shown -= dt; sayFor -= dt;
      const still = Math.abs(car.speed) < STOPPED;
      gardening.away = !on ? '' : sayFor > 0 ? saying : shown > 0 ? 'W to go, S to brake and back up, A and D to steer. E to get out' : still ? 'Press E to get out' : '';
      if (warming) return;
      const off = Math.hypot(at.x - camera.position.x, at.z - camera.position.z);
      object.visible = off < SEEN;
      if (casts !== off < SHADOW) { casts = !casts; object.traverse((o) => { if (o.userData.casts) o.castShadow = casts; }); }
    },
    sit(camera) {
      object.updateMatrixWorld(true);
      camera.position.copy(SEAT).applyMatrix4(object.matrixWorld);
      camera.quaternion.copy(object.quaternion).multiply(face.setFromEuler(turn.set(home.pitch, Math.PI + home.yaw, 0)));
    },
    ease(dt, camera) {
      if (easing > 0) {
        easing = Math.max(0, easing - dt);
        const t = 1 - easing / EASE, k = t * t * (3 - 2 * t);
        camera.position.lerpVectors(from.p, camera.position, k); camera.quaternion.slerpQuaternions(from.q, face.copy(camera.quaternion), k);
      }
      last.p.copy(camera.position); last.q.copy(camera.quaternion);
    },
    out() {
      if (!on) return null;
      if (Math.abs(car.speed) >= STOPPED) { tell('Stop first'); return null; }
      const spot = stepOut(at, ground);
      if (!spot) { tell('There is no room to get out here. Move it a little'); return null; }
      on = false; car.speed = 0; door(); gardening.changed();
      return { ...spot, yaw: at.yaw + Math.PI + home.yaw };
    },
    leave() { if (!on) return; on = false; car.speed = 0; gardening.changed(); },
    beside: () => stepOut(at, ground) ?? onCar(at, SIZE.half + 1, 0),
    push: (x, z, r) => (on ? null : pushOutOf({ ...at, solid: { box: [-SIZE.half, SIZE.back, SIZE.half, SIZE.front] } }, x, z, r)),
    ready(now) { warming = now; object.traverse((o) => { o.frustumCulled = !now; if (now) o.visible = true; }); },
  };
}

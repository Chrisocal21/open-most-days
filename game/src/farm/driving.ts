/** Your El Cajon by hand: what a click on each part does, getting in and out, the view from the driver's seat, and how it sits on the ground. */
import { Euler, type Object3D, Quaternion, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Ground } from '../player/walker';
import { pushOutOf } from '../world/farmyard';
import type { Gardening, Special } from './gardening';
import { Car, SIZE, STOPPED, onCar, panelAt, stepOut, tilt, type Panel, type Pedals } from './car';
import { createCarModel } from './carModel';
import { NATURE } from '../animals/kinds';
import { cannot, choices, handle, sameHold, type Hold } from './cargo';
import type { BedView } from './cargoView';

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
  /** The next thing to set down or take out, at the open tailgate. False if you are not there. */
  toggle(): boolean;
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
export function createDriving(gardening: Gardening, ground: Ground, bed: BedView): Driving {
  const model = createCarModel(), { object } = model, car = new Car(gardening.garden.car, ground), { at } = car;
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
  object.add(bed.object);
  let hold: Hold | 'shut' | undefined, offered = 0;
  const { garden } = gardening, same = (a: Hold | 'shut' | undefined, b: Hold | 'shut') => a === b || (typeof a === 'object' && b !== 'shut' && sameHold(a, b)), offers = (): (Hold | 'shut')[] => [...choices(garden), 'shut'];
  /** What a click at the open tailgate does now: what you went to with R for as long as you can, or else setting down what you carry, or else shutting it. */
  const chosen = () => { const all = offers(); return all.find((h) => same(hold, h)) ?? all.find((h) => h !== 'shut' && 'put' in h && !cannot(garden, h)) ?? 'shut'; };
  const name = (h: Hold) => { const what = 'put' in h ? h.put : h.take, them = what === 'basket' ? 'basket' : NATURE[what].name; return 'put' in h ? `set ${what === 'basket' ? 'your' : 'the'} ${them} in the bed` : `take ${what === 'basket' ? 'a' : 'the'} ${them} out`; };
  object.traverse((o) => { o.userData.casts = o.castShadow; });
  settle(1);
  const swing = () => { model.hood(open.hood); model.door(1, open.driver); model.door(-1, open.passenger); model.tailgate(open.tailgate); };
  const tell = (t: string) => { saying = t; sayFor = 2.5; };
  /** The door swings open, and shuts behind you. */
  const door = () => { wants.driver = 1; shut = EASE * 0.8; easing = EASE; from.p.copy(last.p); from.q.copy(last.q); };
  const before = gardening.special;
  gardening.special = (e, ahead, dt): Special | null => {
    if (!warming && Math.abs(e.x - at.x) < 7 && Math.abs(e.z - at.z) < 7) {
      eye.set(e.x - at.x, e.y - sits.y, e.z - at.z).applyAxisAngle(up, -at.yaw); way.copy(ahead).applyAxisAngle(up, -at.yaw);
      const part = panelAt(eye, way, REACH);
      if (part === 'driver') return { hint: 'Click to get in and drive', ok: true, act: () => {
        on = true; home.yaw = home.pitch = 0; shown = SHOWN; car.speed = car.steer = 0;
        wants.hood = wants.passenger = wants.tailgate = 0; door();
      } };
      // with the tailgate down, a click there loads or unloads, and R goes through what there is to do
      if (wants.tailgate && !on && (part === 'tailgate' || part === 'side')) {
        if (offered < -1) hold = undefined; // you went away and came back
        offered = 0.2;
        const pick = chosen(), more = offers().length > 1 ? '. R for something else' : '';
        if (pick !== 'shut') {
          const no = cannot(garden, pick);
          return { hint: (no ?? `Click to ${name(pick)}`) + more, ok: !no, act: () => { hold = pick; if (!handle(garden, pick)) return; if ('take' in pick && !offers().some((h) => same(pick, h))) hold = 'shut'; bed.show(garden.cargo.car); gardening.changed(); } };
        }
        return { hint: `Click to shut the tailgate${more}`, ok: true, act: () => { wants.tailgate = 0; hold = undefined; } };
      }
      if (part && part !== 'side') return { hint: `Click to ${wants[part] ? 'shut' : 'open'} ${NAME[part]}`, ok: true, act: () => { wants[part] = 1 - wants[part]; } };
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
      shown -= dt; sayFor -= dt; offered -= dt;
      if (!warming) bed.show(garden.cargo.car);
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
    toggle() { if (offered <= 0) return false; const all = offers(), now = chosen(); hold = all[(all.findIndex((h) => same(now, h)) + 1) % all.length]; return true; },
    leave() { if (!on) return; on = false; car.speed = 0; gardening.changed(); },
    beside: () => stepOut(at, ground) ?? onCar(at, SIZE.half + 1, 0),
    push: (x, z, r) => (on ? null : pushOutOf({ ...at, solid: { box: [-SIZE.half, SIZE.back, SIZE.half, SIZE.front] } }, x, z, r)),
    ready(now) { warming = now; object.traverse((o) => { o.frustumCulled = !now; if (now) o.visible = true; }); },
  };
}

/** The smokehouse by hand: hanging meat and fish, tending the fire, splitting wood, taking down what is done, and the smoker you can hire. */
import { Vector3, type Camera, type Object3D } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { createPersonView } from './clerkView';
import type { Gardening, Special } from './gardening';
import type { Foods3D } from './kitchenView';
import type { Meats } from './meatView';
import { boxAhead, type Box } from './reach';
import { FIREBOX, HANGERS, SMOKER_NAME, SMOKE_BAG, SPLIT, WOODPILE, bagged, fireOut, hangUp, hanging, roomForWood, split, stoke, takeSmoked, toSmoke } from './smokehouse';
import { createSmokeView } from './smokeView';
import { BLOCK, FIRE, SHED, SMOKE, TENDS } from './stand';

const REACH = 3.4, ROUND = 0.36;
const minutes = (h: number) => { const m = Math.max(1, Math.ceil(h)); return `${m} minute${m === 1 ? '' : 's'}`; };
export type Smoking = { objects: Object3D[]; special(eye: Vector3, ahead: Vector3, dt: number): Special | null; push(x: number, z: number, r: number): { x: number; z: number } | null; update(dt: number, camera: Camera): void; ready(on: boolean): void };

export async function createSmoking({ garden, sounds, changed }: Pick<Gardening, 'garden' | 'sounds' | 'changed'>, valley: Valley, meats: Meats, food: Foods3D, wind: { dirX: number; dirZ: number }): Promise<Smoking> {
  const ground = valley.heightAt(SMOKE.x, SMOKE.z), at = new Vector3(SMOKE.x + TENDS.x, valley.heightAt(SMOKE.x + TENDS.x, SMOKE.z + TENDS.z), SMOKE.z + TENDS.z);
  const [view, man] = await Promise.all([createSmokeView(valley.heightAt, meats, food), createPersonView('smoker', at, 0)]), s = garden.smoke, local = new Vector3();
  let part = 0, sound = 0;

  const door = (): Special => {
    const h = hanging(s), room = SMOKE_BAG - bagged(s), raw = toSmoke(garden), hooks = HANGERS - h.all;
    if (h.done && room > 0) { const n = Math.min(h.done, room); return { hint: `Click to take down ${n} smoked thing${n === 1 ? '' : 's'}. Sell ${n === 1 ? 'it' : 'them'} at the market`, ok: true, act: () => { if (takeSmoked(s)) { sounds.play('pick', 0.9); changed(); } } }; }
    if (raw && hooks) return { hint: `Click to hang ${Math.min(raw, hooks)} to smoke${h.left ? `. ${h.left} in there now` : ''}`, ok: true, act: () => { if (hangUp(garden)) { sounds.play('plant', 0.9, 0.9); changed(); } } };
    if (h.done) return { hint: 'You cannot carry any more. Take what you have to the market', ok: false };
    if (fireOut(s) && !s.works) return { hint: s.wood ? 'The fire is out. Put wood in the firebox, on the right' : 'The fire is out. Split some wood at the block, then put it in the firebox', ok: false };
    if (h.left) return { hint: `Smoking ${h.left}. The next is done in about ${minutes(h.next)}`, ok: false };
    return { hint: s.works ? `${SMOKER_NAME} smokes what comes to the market` : 'Bring cuts from the butcher shop, or fish, and hang them here to smoke', ok: false };
  };
  const firebox = (): Special => {
    if (s.works) return { hint: `${SMOKER_NAME} keeps the fire going`, ok: false };
    const left = s.fire > 0 ? `It has wood for ${minutes(s.fire)}` : 'The fire is out';
    if (!roomForWood(s)) return { hint: s.fire >= FIREBOX && !hanging(s).left ? 'Plenty of wood. It will light when something hangs in the shed' : `${left}. That is all it holds`, ok: false };
    if (!s.wood) return { hint: `${left}. Split some wood at the chopping block`, ok: false };
    return { hint: `Click to put on a piece of wood. ${left}`, ok: true, act: () => { if (stoke(s)) { sounds.play('hoe', 0.9, 1.5); changed(); } } };
  };
  const block = (dt: number): Special => s.wood >= WOODPILE ? { hint: `${s.wood} pieces split. The woodpile is full`, ok: false } : { hint: `Hold to split wood. ${s.wood} piece${s.wood === 1 ? '' : 's'} on the pile`, ok: true, hold: true, act: () => {
    if (sound <= 0) { sound = SPLIT / 2; view.chop(); sounds.play('hoe', 1, 1.35); }
    if ((part += dt / SPLIT) < 1) return;
    part = 0; split(s); sounds.play('plant', 0.8, 0.8); changed();
  } };

  return {
    objects: [view.object, man.object],
    special(eye, ahead, dt) {
      if (Math.abs(eye.x - SMOKE.x - 1) > 6.5 || Math.abs(eye.z - SMOKE.z) > 6) return null;
      local.set(eye.x - SMOKE.x, eye.y - ground, eye.z - SMOKE.z);
      const hits = (...box: Box) => boxAhead(local, ahead, REACH, ...box);
      const spots: [number | null, () => Special][] = [
        [hits(0, 1.1, (SHED.front + SHED.back) / 2, SHED.half * 2, 2.2, SHED.front - SHED.back + 0.2), door],
        [hits(FIRE.x, 0.45, FIRE.z, FIRE.wide + 0.1, 0.95, FIRE.deep + 0.1), firebox],
        [hits(BLOCK.x, 0.45, BLOCK.z, 0.6, 0.95, 0.6), () => block(dt)],
      ];
      return spots.filter((q) => q[0] !== null).sort((a, b) => a[0]! - b[0]!)[0]?.[1]() ?? null;
    },
    push(x, z, r) {
      const dx = x - at.x, dz = z - at.z, d = Math.hypot(dx, dz), far = ROUND + r;
      return !s.works || d >= far ? null : { x: at.x + (d > 1e-6 ? dx / d : 0) * far, z: at.z + (d > 1e-6 ? dz / d : 1) * far };
    },
    update(dt, camera) {
      sound -= dt;
      view.update(dt, s, part, wind, camera);
      man.update(dt, s.works, false, camera);
    },
    ready(on) { view.ready(on); man.ready(on); },
  };
}

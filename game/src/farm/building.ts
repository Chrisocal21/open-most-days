/** The home base by hand: walk up to a sign, hold to build, and the walls you bump into afterwards. */
import { Vector3, type Object3D } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { pushOutOf } from '../world/farmyard';
import type { Buildings } from '../world/buildings';
import { BUILDS, BUILD_IDS, HATCH, RAISING, has, raise, type BuildId } from './base';
import { createBaseView } from './baseView';
import { BASKET, carried } from './garden';
import type { Gardening, Special } from './gardening';
import { boxAhead } from './reach';
import { SILO_HOLDS, hatch, roomInSilos } from './silos';

export type HomeBase = { object: Object3D; special(eye: Vector3, ahead: Vector3, dt: number): Special | null; push(x: number, z: number, r: number): { x: number; z: number } | null; update(): void; ready(on: boolean): void };
const REACH = 4;

export function createHomeBase({ garden, sounds, changed }: Pick<Gardening, 'garden' | 'sounds' | 'changed'>, valley: Valley, farm: Pick<Buildings, 'mesh' | 'model'>): HomeBase {
  const view = createBaseView(valley.heightAt, farm), local = new Vector3(), look = new Vector3(), up = new Vector3(0, 1, 0);
  let part = 0, on: BuildId | null = null, knock = 0;
  view.update(garden);
  const hold = (id: BuildId, dt: number) => {
    if (on !== id) { on = id; part = 0; knock = 0; }
    if ((knock -= dt) <= 0) { knock = 0.4; sounds.play('hoe', 1, 1.5); }
    if ((part += dt / RAISING) < 1) return;
    part = 0;
    if (raise(garden, id)) { sounds.play('plant', 1.3, 0.6); changed(); }
  };
  /** The hatch at the foot of the silos' lift. */
  const atHatch = (eye: Vector3, ahead: Vector3): Special | null => {
    if (!has(garden, 'silos') || boxAhead(eye, ahead, REACH, HATCH.x, valley.heightAt(HATCH.x, HATCH.z) + HATCH.high, HATCH.z, 1.2, 1.1, 1.2) === null) return null;
    const { corn } = garden.silos, mine = garden.basket.corn, inside = `${corn.toLocaleString('en-US')} of ${SILO_HOLDS.toLocaleString('en-US')} ears`, act = () => { if (hatch(garden)) { sounds.play('pick', 0.9, 0.8); changed(); } };
    if (mine) return roomInSilos(garden) ? { hint: `Click to put in your ${mine} corn. The silos hold ${inside}`, ok: true, act } : { hint: `The silos are full: ${inside}`, ok: false };
    if (!corn) return { hint: 'The silos are empty', ok: false };
    return carried(garden) < BASKET ? { hint: `Click to fill your basket with corn. The silos hold ${inside}`, ok: true, act } : { hint: `Your basket is full. The silos hold ${inside}`, ok: false };
  };
  return {
    object: view.object,
    special(eye, ahead, dt) {
      const open = atHatch(eye, ahead);
      if (open) return open;
      for (const id of BUILD_IDS) {
        const { sign: s, name, price } = BUILDS[id];
        if (has(garden, id) || Math.abs(eye.x - s.x) > REACH + 1 || Math.abs(eye.z - s.z) > REACH + 1) continue;
        local.set(eye.x - s.x, eye.y - valley.heightAt(s.x, s.z), eye.z - s.z).applyAxisAngle(up, -s.yaw); look.copy(ahead).applyAxisAngle(up, -s.yaw);
        if (boxAhead(local, look, REACH, 0, 1.1, 0, 1.9, 1.3, 0.2) === null) continue;
        const { cash } = garden.stand, cost = `$${price.toLocaleString('en-US')}`;
        if (cash < price) return { hint: `${name}, ${cost}. You have $${cash.toLocaleString('en-US')} on you`, ok: false };
        return { hint: on === id && part > 0 ? `Building, ${Math.round(part * 100)}%` : `Hold to build the ${name.toLowerCase()} for ${cost}`, ok: true, hold: true, act: () => hold(id, dt) };
      }
      part = 0;
      return null;
    },
    push(x, z, r) {
      for (const id of BUILD_IDS) {
        const { sign: s, posts, thick, yaw, round = [] } = BUILDS[id], up = has(garden, id), t = up ? thick / 2 : 0;
        if (!up) { const p = pushOutOf({ ...s, solid: { box: [-0.95, -0.12, 0.95, 0.06] } }, x, z, r); if (p) return p; continue; }
        for (const q of posts) { const p = pushOutOf({ ...q, yaw, solid: { box: [-t, -t, t, t] } }, x, z, r); if (p) return p; }
        for (const q of round) { const p = pushOutOf({ ...q, yaw: 0, solid: { round: q.r } }, x, z, r); if (p) return p; }
      }
      return null;
    },
    update() { view.update(garden); },
    ready(on) { view.ready(on); if (!on) view.update(garden); },
  };
}

/** The home base by hand: walk up to a sign, hold to build, and the walls you bump into afterwards. */
import { Vector3, type Object3D } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { pushOutOf } from '../world/farmyard';
import type { Buildings } from '../world/buildings';
import { BENCH, BUILDS, BUILD_IDS, GARAGE, HATCH, PALLETS, PICKUP, VEG_BIN, WORKBENCH, RAISING, has, raise, type BuildId } from './base';
import { createBaseView, type Produce } from './baseView';
import { TUNES, TUNE_IDS, nextTune, tune } from './garage';
import { BASKET, CROP_NAME, carried } from './garden';
import { SHED } from './machines';
import type { Gardening, Special } from './gardening';
import { boxAhead } from './reach';
import { SILO_HOLDS, hatch, roomInSilos } from './silos';
import { CRATEFUL, STORAGE_HOLDS, bin, crateMoney, crateWorth, held, nextCrate, packCrate, roomInStorage, storable, waiting } from './storage';

export type HomeBase = { object: Object3D; special(eye: Vector3, ahead: Vector3, dt: number): Special | null; push(x: number, z: number, r: number): { x: number; z: number } | null; update(): void; ready(on: boolean): void };
const REACH = 4;
/** Seconds you hold to pack one crate. */
const PACKING = 1.4;
/** And to do one job at the workbench. */
const TUNING = 3;

export function createHomeBase({ garden, sounds, changed }: Pick<Gardening, 'garden' | 'sounds' | 'changed'>, valley: Valley, farm: Pick<Buildings, 'mesh' | 'model'>, produce: Produce, pickup: Object3D): HomeBase {
  const view = createBaseView(valley.heightAt, farm, produce, pickup), local = new Vector3(), look = new Vector3(), up = new Vector3(0, 1, 0);
  let part = 0, on: BuildId | null = null, knock = 0, packed = 0, worked = 0;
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
  /** In front of the farm storage: the bin, the packing bench and the crates that are waiting. */
  const atStorage = (eye: Vector3, ahead: Vector3, dt: number): Special | null => {
    if (!has(garden, 'storage') || Math.abs(eye.x - SHED.x) > 20 || Math.abs(eye.z - SHED.z) > 14) return null;
    local.set(eye.x - SHED.x, eye.y - valley.heightAt(SHED.x, SHED.z), eye.z - SHED.z).applyAxisAngle(up, -SHED.yaw); look.copy(ahead).applyAxisAngle(up, -SHED.yaw);
    const seen = (b: { out: number; wide: number; deep: number }, x: number, tall: number) => boxAhead(local, look, REACH, x, tall / 2, b.out, b.wide, tall, b.deep) !== null, s = garden.storage, all = held(garden), n = (k: number) => k.toLocaleString('en-US'), inside = `${n(all)} of ${n(STORAGE_HOLDS)}`;
    if (seen(BENCH, BENCH.x, BENCH.tall + 0.5)) {
      const c = nextCrate(garden);
      if (!c) { packed = 0; return { hint: all ? `A crate takes ${CRATEFUL} of one thing. There is not enough of any` : `Nothing to pack. Put some vegetables in the bin first`, ok: false }; }
      return { hint: packed > 0 ? `Packing ${CROP_NAME[c][1]}, ${Math.round(packed * 100)}%` : `Hold to pack ${CRATEFUL} ${CROP_NAME[c][1]} in a crate. It sells for $${crateWorth(c)}`, ok: true, hold: true, act: () => {
        if ((knock -= dt) <= 0) { knock = 0.35; sounds.play('pick', 0.7, 0.9); }
        if ((packed += dt / PACKING) < 1) return;
        packed = 0;
        if (packCrate(garden)) { sounds.play('hoe', 1, 1.5); changed(); }
      } };
    }
    packed = 0;
    if (seen(VEG_BIN, VEG_BIN.x, VEG_BIN.tall + 0.3)) {
      const mine = storable(garden.basket), act = () => { if (bin(garden)) { sounds.play('pick', 0.9, 0.8); changed(); } };
      if (mine) return roomInStorage(garden) ? { hint: `Click to put away your ${mine} vegetables and berries. The storage holds ${inside}`, ok: true, act } : { hint: `The storage is full: ${inside}`, ok: false };
      if (!all) return { hint: garden.basket.corn ? 'Corn goes in the silos. This is for the rest' : 'The storage is empty', ok: false };
      return carried(garden) < BASKET ? { hint: `Click to fill your basket. The storage holds ${inside}`, ok: true, act } : { hint: `Your basket is full. The storage holds ${inside}`, ok: false };
    }
    if (PALLETS.x.some((x) => seen(PALLETS, x, 1.5))) { const w = waiting(garden), h = Math.max(1, Math.ceil(s.next)); return { hint: w ? `${n(w)} crate${w === 1 ? '' : 's'}, worth $${n(crateMoney(garden))}. The store picks up in ${h} hour${h === 1 ? '' : 's'}` : 'Packed crates wait here for the store in town', ok: false }; }
    return null;
  };
  /** In the garage: the workbench, and your pickup. */
  const atGarage = (eye: Vector3, ahead: Vector3, dt: number): Special | null => {
    if (!has(garden, 'garage') || Math.abs(eye.x - GARAGE.x) > 9 || Math.abs(eye.z - GARAGE.z) > 9) { worked = 0; return null; }
    local.set(eye.x - GARAGE.x, eye.y - valley.heightAt(GARAGE.x, GARAGE.z), eye.z - GARAGE.z).applyAxisAngle(up, -GARAGE.yaw); look.copy(ahead).applyAxisAngle(up, -GARAGE.yaw);
    if (local.z > -GARAGE.deep && boxAhead(local, look, REACH, WORKBENCH.x, 1, WORKBENCH.out, WORKBENCH.wide, 2, WORKBENCH.deep) !== null) {
      const id = nextTune(garden), { cash } = garden.stand;
      if (!id) return { hint: `All ${TUNE_IDS.length} jobs are done. Your hoe, can and knife are as good as they get`, ok: false };
      const { work, price, about } = TUNES[id];
      if (cash < price) return { hint: `Parts to ${work}: $${price}. You have $${cash.toLocaleString('en-US')} on you`, ok: false };
      return { hint: worked > 0 ? `Working, ${Math.round(worked * 100)}%` : `Hold to ${work} for $${price}. ${about}`, ok: true, hold: true, act: () => {
        if ((knock -= dt) <= 0) { knock = 0.45; sounds.play('hoe', 0.8, 2.1); }
        if ((worked += dt / TUNING) < 1) return;
        worked = 0;
        if (tune(garden)) { sounds.play('plant', 1.2, 1.4); changed(); }
      } };
    }
    worked = 0;
    return boxAhead(local, look, REACH, PICKUP.x, 0.95, PICKUP.out + (PICKUP.front + PICKUP.back) / 2, PICKUP.wide, 1.9, PICKUP.front - PICKUP.back) === null ? null : { hint: 'Your old pickup. You cannot drive it yet', ok: false };
  };
  return {
    object: view.object,
    special(eye, ahead, dt) {
      const open = atHatch(eye, ahead) ?? atStorage(eye, ahead, dt) ?? atGarage(eye, ahead, dt);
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
        const { sign: s, posts, thick, yaw, round = [], walls = [] } = BUILDS[id], up = has(garden, id), t = up ? thick / 2 : 0;
        if (!up) { const p = pushOutOf({ ...s, solid: { box: [-0.95, -0.12, 0.95, 0.06] } }, x, z, r); if (p) return p; continue; }
        for (const q of posts) { const p = pushOutOf({ ...q, yaw, solid: { box: [-t, -t, t, t] } }, x, z, r); if (p) return p; }
        for (const q of round) { const p = pushOutOf({ ...q, yaw: 0, solid: { round: q.r } }, x, z, r); if (p) return p; }
        for (const w of walls) { const p = pushOutOf(w, x, z, r); if (p) return p; }
      }
      return null;
    },
    update() { view.update(garden); },
    ready(on) { view.ready(on); if (!on) view.update(garden); },
  };
}

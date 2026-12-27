/** The hydroponic house by hand: picking what is ripe, and the crates by the door. */
import { Vector3, type Camera, type Object3D } from 'three/webgpu';
import { GLASS, PACK, TANK, has } from './base';
import { BASKET, CROP_NAME, carried } from './garden';
import type { Gardening, Special } from './gardening';
import type { Hanging } from './gardenView';
import { COLLECTS, CRATE_HOLDS, crateValue, crated, pickHydro, takeCrate } from './hydro';
import { createHydroView } from './hydroView';
import { boxAhead } from './reach';

const ARM = 2.6, REACH = 3.4;
export type Growing = { object: Object3D; special(eye: Vector3, ahead: Vector3): Special | null; update(dt: number, camera: Camera): void; ready(on: boolean): void };

export async function createGrowing({ garden, view: beds, held, sounds, changed }: Gardening, heightAt: (x: number, z: number) => number): Promise<Growing> {
  const view = await createHydroView(heightAt, beds), up = new Vector3(0, 1, 0), local = new Vector3(), look = new Vector3(), at = new Vector3(), floor = heightAt(GLASS.x, GLASS.z) + GLASS.floor;
  /** The ripe thing nearest the crosshair. */
  const ripeAhead = (eye: Vector3, ahead: Vector3): Hanging | null => {
    let best: Hanging | null = null, least = Infinity;
    for (const h of view.hanging) {
      if (h.ripe < 1) continue;
      const along = at.set(h.x, h.y, h.z).sub(eye).dot(ahead), off = Math.sqrt(Math.max(0, at.lengthSq() - along * along)) - h.r;
      if (along < 0.15 || along > ARM || off > 0.045) continue;
      const cost = Math.max(0, off) + along * 0.02;
      if (cost < least) { least = cost; best = h; }
    }
    return best;
  };
  const crates = (): Special => {
    const n = crated(garden), s = garden.hydro, h = Math.max(1, Math.ceil(s.next)), room = BASKET - carried(garden), soon = s.send ? `. The store picks up in ${h} hour${h === 1 ? '' : 's'}` : '';
    if (!n) return { hint: `Nothing is packed yet. What gets ripe is picked for you${s.send ? `, and the store in town comes every ${COLLECTS} hours` : ''}`, ok: false };
    if (room <= 0) return { hint: `${n} of ${CRATE_HOLDS} packed, worth $${crateValue(garden)}${soon}. Your basket is full`, ok: false };
    return { hint: `Click to take ${Math.min(n, room)}. ${n} packed, worth $${crateValue(garden)}${soon}`, ok: true, act: () => { if (takeCrate(garden)) { sounds.play('pick', 0.9, 0.8); changed(); } } };
  };
  return {
    object: view.object,
    special(eye, ahead) {
      view.glow(null);
      if (!has(garden, 'hydro') || Math.abs(eye.x - GLASS.x) > 9 || Math.abs(eye.z - GLASS.z) > 7) return null;
      const t = ripeAhead(eye, ahead), crop = t?.bed.plant?.crop;
      if (t && crop) {
        if (carried(garden) >= BASKET) return { hint: 'The basket is full', ok: false };
        view.glow(t);
        return { hint: crop === 'lettuce' ? 'Click to cut it' : `Click to pick the ${CROP_NAME[crop][0]}`, ok: true, act: () => {
          if (!pickHydro(garden, t.bed.plant!, t.spot)) return;
          held.take(at.set(t.x, t.y, t.z), crop); sounds.play('pick', 0.9); view.touch(); changed();
        } };
      }
      local.set(eye.x - GLASS.x, eye.y - floor, eye.z - GLASS.z).applyAxisAngle(up, -GLASS.yaw); look.copy(ahead).applyAxisAngle(up, -GLASS.yaw);
      if (boxAhead(local, look, REACH, PACK.x, PACK.tall / 2 + 0.15, PACK.z, PACK.wide, PACK.tall + 0.3, PACK.deep) !== null) return crates();
      if (boxAhead(local, look, REACH, TANK.x, TANK.tall / 2, TANK.z, TANK.r * 2, TANK.tall, TANK.r * 2) !== null) return { hint: 'The tank feeds every channel. It never runs dry', ok: false };
      return null;
    },
    update(dt, camera) { view.update(dt, garden, camera); },
    ready(on) { view.ready(on); },
  };
}

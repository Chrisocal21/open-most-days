/** The butcher shop and the hunting shed by hand: hanging up what you carried in, cutting at the table, the cooler, the hide racks, and the butcher you can hire. */
import { Vector3, type Camera, type Object3D } from 'three/webgpu';
import type { Valley } from '../land/valley/valley';
import { KINDS, NATURE } from '../animals/kinds';
import { BUTCHERY, BUTCHER_NAME, BY_HAND, DRYING, HOOKS, cutUp, cutsReady, drop, hang, isDry, nextPart, takeDown, type ButcherShop, type Part } from './butcher';
import { HUNT_SHED, has } from './base';
import { createButcherView, hook, type ButcherView } from './butcherView';
import { createPersonView } from './clerkView';
import { pace } from './garage';
import type { Gardening, Special } from './gardening';
import { calls, canTake, takeBack } from './huntShed';
import { MEAT_BAG, carriedCuts, named } from './hunt';
import { CUT_IDS, FOOD } from './kitchen';
import type { Meats } from './meatView';
import { COOLER, RAIL, TABLE, type CutPlace } from './cutPlace';
import { BUTCHERS, FLOOR, SHOP, SHOP_HALF } from './stand';
import { boxAhead, type Box } from './reach';
import { begin, sum } from './supply';

/** Where he stands, behind the table, from the middle of the shop's front (m). */
const POST = { x: 0.35, z: -2.45 }, ROUND = 0.32, REACH = 3.4;
const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
const PART = (p: Part) => (p === 'hide' ? 'the hide' : p === 'fat' ? 'the fat' : p === 'bones' ? 'the bones' : FOOD[p].name[0]);
export type Butchering = { objects: Object3D[]; special(eye: Vector3, ahead: Vector3, dt: number): Special | null; push(x: number, z: number, r: number): { x: number; z: number } | null; update(dt: number, camera: Camera): void; ready(on: boolean): void };

export async function createButchering({ garden, sounds, changed }: Pick<Gardening, 'garden' | 'sounds' | 'changed'>, valley: Valley, meats: Meats): Promise<Butchering> {
  const floor = valley.heightAt(SHOP.x, SHOP.z) + FLOOR, [view, shedView] = await Promise.all([BUTCHERS, HUNT_SHED].map((p) => createButcherView(valley.heightAt, meats, p))), man = await createPersonView('butcher', v(SHOP.x + POST.x, floor, SHOP.z + POST.z), 0);
  const p = new Vector3(), shop = createBench(BUTCHERS, garden.butcher, view), shed = createBench(HUNT_SHED, garden.shed, shedView);
  let tick = 0;

  /** One place to cut, worked by hand. */
  function createBench(place: CutPlace, s: ButcherShop, view: ButcherView) {
    const home = place === HUNT_SHED, { hunt } = garden, floor = valley.heightAt(place.x, place.z) + place.floor, local = new Vector3(), look = new Vector3(), up = new Vector3(0, 1, 0), hits = (...box: Box) => boxAhead(local, look, REACH, ...box);
    let busy = false, said = '', saidFor = 0, sound = 0;
    const tell = (t: string) => { said = t; saidFor = 2.5; };

    const rail = (): Special => {
      const mine = sum(hunt.game), here = sum(s.in);
      if (mine) return { hint: `Click to hang up ${named(hunt.game)}`, ok: true, act: () => { drop(garden, hunt.game, s); sounds.play('plant', 1.1, 0.7); changed(); } };
      if (home && here && canTake(garden)) return { hint: `Waiting to be cut: ${named(s.in)}. Click to carry ${here === 1 ? 'it' : 'them'} again`, ok: true, act: () => { if (takeBack(garden)) { sounds.play('plant', 1, 0.9); changed(); } } };
      return { hint: here ? `Waiting to be cut: ${named(s.in)}` : 'Hang the animals you hunt here', ok: false };
    };
    const table = (dt: number): Special => {
      if (sum(hunt.game) && !s.on && !sum(s.in)) return rail(); // you came straight to the table
      if (!s.on && !sum(s.in)) return { hint: saidFor > 0 ? said : cutsReady(s) ? `All cut. ${cutsReady(s)} cuts are in the cooler` : 'Nothing to cut. Hang an animal on the rail', ok: false };
      const next = nextPart(s), kind = s.on ?? KINDS.reduce((a, b) => (s.in[b] > s.in[a] ? b : a)), what = next ? PART(next.part) : PART(BUTCHERY.steps[kind][0]);
      const hint = next?.step ? `Hold to cut ${what}, ${next.step + 1} of ${next.of}${saidFor > 0 ? `. ${said}` : ''}` : `Hold to skin the ${NATURE[kind].name}`;
      return { hint, ok: true, hold: true, act: () => {
        if (!begin(s)) return;
        busy = true;
        if (sound <= 0) { sound = 0.33; view.chop(); sounds.play('hoe', 0.7, 2.2); }
        const { came } = cutUp(garden, (dt * pace(garden, 'knife')) / BY_HAND, s);
        for (const c of came) tell(c.part === 'hide' ? `The ${NATURE[c.kind].fur} is yours` : c.part === 'bones' || c.part === 'fat' ? `Saved ${PART(c.part)}` : `${capital(PART(c.part))}, $${FOOD[c.part].price}`);
        if (came.length) { sounds.play('pick', 0.6, 1.1); changed(); }
      } };
    };
    const cooler = (): Special => {
      const n = cutsReady(s), room = MEAT_BAG - carriedCuts(hunt);
      if (!n) return { hint: s.works || (home && calls(garden)) ? `${BUTCHER_NAME} takes the cuts to the market` : 'The cooler is empty', ok: false };
      if (room <= 0) return { hint: 'You cannot carry any more cuts. Take them to the market', ok: false };
      return { hint: `Click to take ${Math.min(n, room)} cut${Math.min(n, room) === 1 ? '' : 's'} for the market`, ok: true, act: () => {
        let left = room;
        for (const c of CUT_IDS) { const k = Math.min(left, s.out[c]); s.out[c] -= k; hunt.cuts[c] += k; left -= k; }
        sounds.play('pick', 0.9); changed();
      } };
    };
    const racks = (): Special => {
      const dry = s.rack.filter(isDry).length, up = s.rack.filter(Boolean).length, have = sum(hunt.furs);
      if (dry) return { hint: `Click to take down ${dry} dry hide${dry === 1 ? '' : 's'}. Sell ${dry === 1 ? 'it' : 'them'} at the market`, ok: true, act: () => { takeDown(garden, (k) => { hunt.dry[k]++; }, s); sounds.play('plant', 0.8, 1.3); changed(); } };
      if (up < HOOKS && have) return { hint: `Click to hang a hide to dry${up ? `. ${up} up` : ''}. Dry ones sell for twice as much`, ok: true, act: () => { if (hang(garden, 0, s)) { sounds.play('plant', 0.8, 0.9); changed(); } } };
      const soonest = Math.min(...s.rack.filter((h) => h !== null).map((h) => DRYING - h.done));
      return { hint: up ? `Drying. The next is ready in about ${Math.max(1, Math.ceil(soonest))} minute${soonest > 1 ? 's' : ''}` : 'Skin an animal at the table, then hang its hide here to dry', ok: false };
    };

    return {
      special(eye: Vector3, ahead: Vector3, dt: number): Special | null {
        local.set(eye.x - place.x, eye.y - floor, eye.z - place.z).applyAxisAngle(up, -place.yaw); look.copy(ahead).applyAxisAngle(up, -place.yaw);
        if (Math.abs(local.x) > 11.5 || Math.abs(local.z) > 6.5) return null;
        const spots: [number | null, () => Special][] = [
          [hits(RAIL.x, 1.45, RAIL.z, RAIL.wide + 0.3, 1.7, 0.6), rail],
          [hits(TABLE.x, TABLE.tall / 2 + 0.2, TABLE.z, TABLE.wide, TABLE.tall + 0.4, TABLE.deep), () => table(dt)],
          [hits(COOLER.x, COOLER.tall / 2 + 0.05, COOLER.z, COOLER.wide, COOLER.tall + 0.1, COOLER.deep), cooler],
          ...place.racks.map((_, i): [number | null, () => Special] => { const m = hook(place, i * 3 + 1); return [hits(m.x, 0.75, m.z, 2.36, 1.7, 0.7), racks]; }),
        ];
        const best = spots.filter((q) => q[0] !== null).sort((a, b) => a[0]! - b[0]!)[0];
        if (best) return best[1]();
        return saidFor > 0 && local.z < 1.5 && Math.abs(local.x) < SHOP_HALF ? { hint: said, ok: false } : null;
      },
      /** True if you cut since it was last asked. */
      update(dt: number) { saidFor -= dt; sound -= dt; const cut = busy; busy = false; return cut; },
    };
  }

  return {
    objects: [view.object, shedView.object, man.object],
    special: (eye, ahead, dt) => shop.special(eye, ahead, dt) ?? (has(garden, 'hunting') ? shed.special(eye, ahead, dt) : null),
    push(x, z, r) {
      const dx = x - SHOP.x - POST.x, dz = z - SHOP.z - POST.z, d = Math.hypot(dx, dz), far = ROUND + r;
      return !garden.butcher.works || d >= far ? null : { x: SHOP.x + POST.x + (d > 1e-6 ? dx / d : 1) * far, z: SHOP.z + POST.z + (d > 1e-6 ? dz / d : 0) * far };
    },
    update(dt, camera) {
      const s = garden.butcher, busy = shop.update(dt), cutting = s.works && !!s.on;
      shed.update(dt); tick += dt;
      // while he works the knife goes, and you hear it from nearby
      if (cutting && !busy && tick > 0.7) { tick = 0; view.chop(); const near = Math.max(0, 1 - p.copy(camera.position).setY(floor).distanceTo(man.object.position) / 14) ** 2; if (near > 0.02) sounds.play('hoe', near * 0.5, 2.2); }
      view.update(dt, s, camera);
      if (has(garden, 'hunting')) shedView.update(dt, garden.shed, camera); else shedView.object.visible = false;
      man.update(dt, s.works, cutting, camera);
    },
    ready(on) { view.ready(on); shedView.ready(on); man.ready(on); },
  };
}
function v(x: number, y: number, z: number) { return new Vector3(x, y, z); }

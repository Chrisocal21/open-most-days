/** Hunting by hand: drawing the bow, the arrows in the air, and picking up what you shot. It also keeps the hunter going. The bow and arrows began in Chris's Least Concern, player/archery.ts. */
import { Group, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Animal, Herds } from '../animals/herds';
import { BEAR } from '../animals/bears';
import { NATURE } from '../animals/kinds';
import { has } from './base';
import { pace } from './garage';
import type { Gardening, Special } from './gardening';
import { GAME_BAG, HUNTER_IDS, HUNTS_WELL, heft, named, shoulder, worn, type HunterId } from './hunt';
import { MATES } from './cast';
import { CAMP, FLIGHT, GROUND, Hunter, underShed, type HunterDid } from './hunter';
import { createArrow, createHunterView, type HunterView, type Person } from './hunterView';
import { createRoutes } from './route';

/** Seconds to draw all the way; how fast an arrow flies then (m/s); how it falls; and how long it sticks where it hit (s). */
const DRAWN = 0.95, SPEED = 52, FALL = 5, STUCK = 20;
/** Drawn less than this it does not go through. */
const ENOUGH = 0.5;
/** Seconds to dress one, by its size, and how near you must be (m). */
const SKIN = { deer: 3, rabbit: 1.4, boar: 3, bear: 6 }, NEAR = 2.3;
/** Where the hunters you hire wait: by the fire, one to each side of Dale. */
const CAMPS = [{ x: CAMP.x + 2.3, z: CAMP.z + 0.9 }, { x: CAMP.x - 2.2, z: CAMP.z + 0.6 }];
type Shot = { mesh: Group; at: Vector3; way: Vector3; life: number; stuck: number; power: number; /** The hunter's own arrow goes straight to its mark. */ mark: { from: Vector3; to: Vector3 } | null };
type Ground = { heightAt(x: number, z: number): number; trunksNear(x: number, z: number, r: number): { x: number; z: number; r: number }[]; wallPush(x: number, z: number, r: number): unknown };
export type Hunting = { object: Group; hunter: Hunter; /** The hunters you hired, once they are here. */ more: Map<HunterId, Hunter>; /** The hunters' day goes on, even when nobody is looking. */ work(dt: number): void; update(dt: number, camera: PerspectiveCamera, walking: boolean): void; ready(on: boolean): void };

export async function createHunting(gardening: Gardening, herds: Herds, ground: Ground, person: Person, another: () => Person): Promise<Hunting> {
  const { garden, held, sounds } = gardening, view = await createHunterView(ground.heightAt, person), object = new Group(), eye = new Vector3(), before = gardening.special;
  object.name = 'hunting'; object.add(view.object);
  const shots: Shot[] = Array.from({ length: 12 }, () => { const mesh = createArrow(); mesh.visible = false; mesh.traverse((o) => { o.castShadow = true; }); object.add(mesh); return { mesh, at: new Vector3(), way: new Vector3(), life: 0, stuck: 0, power: 0, mark: null }; });
  let nextShot = 0, pulling = false, draw = 0, cutting: Animal | null = null, cut = 0, busy = false, sound = 0, said = '', saidFor = 0;
  const loose = () => { const s = shots[nextShot++ % shots.length]; s.life = 4; s.stuck = 0; s.mark = null; s.mesh.visible = true; return s; };
  const loud = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x - eye.x, z - eye.z) / 40) ** 2;
  const tell = (t: string) => { said = t; saidFor = 3; };
  const routes = createRoutes((x, z) => herds.open(x, z) && !underShed(x, z), GROUND), did = (d: HunterDid) => {
    if (d.what === 'shot' && d.at) {
      const s = loose(), n = NATURE[d.at.kind], { x, z } = d.at;
      s.mark = { from: new Vector3(d.x, ground.heightAt(d.x, d.z) + 1.4, d.z), to: new Vector3(x, d.at.y + n.high * d.at.size, z) }; s.life = FLIGHT;
      sounds.play('hoe', 0.6 * loud(d.x, d.z), 2.4);
    } else { if (loud(d.x, d.z)) sounds.play('plant', (d.what === 'cut' ? 0.5 : 1) * loud(d.x, d.z), d.what === 'cut' ? 1.5 : 1); gardening.changed(); }
  }, party: Hunter[] = [], hunter = new Hunter(garden, herds, routes, did, undefined, party), more = new Map<HunterId, Hunter>(), views = new Map<HunterId, HunterView | null>();
  /** Whoever is hired and not here yet walks up from the bunkhouse. They work from the start; their body follows once it is made. */
  const arrive = () => {
    for (const [i, id] of HUNTER_IDS.entries()) if (garden.hunt.more[id].hired && !more.has(id)) {
      const { x, z, tint, coat } = MATES[id];
      more.set(id, new Hunter(garden, herds, routes, did, { who: (g) => g.hunt.more[id], from: { x, z }, camp: CAMPS[i], ...HUNTS_WELL[id] }, party));
      views.set(id, null);
      void createHunterView(ground.heightAt, another(), { tint, coat: coat! }).then((v) => { views.set(id, v); object.add(v.object); }, (e) => console.warn(`${id} could not be drawn`, e));
    }
  };

  gardening.special = (e, ahead, dt): Special | null => {
    // something to pick up comes before the bow, whatever you are holding
    let body: Animal | null = null, least = NEAR;
    for (const a of herds.animals) if (a.state === 'dead' && !a.taken) { const dx = a.x - e.x, dz = a.z - e.z, d = Math.hypot(dx, dz); if (d < least && (d < 0.8 || (dx * ahead.x + dz * ahead.z) / d > 0.2)) { least = d; body = a; } }
    if (body && draw <= 0) {
      const a = body, n = NATURE[a.kind], { hunt } = garden;
      if (heft(hunt.game) + n.meat > GAME_BAG) return { hint: `You are carrying ${named(hunt.game)}. Hang them up first, at the butcher shop${has(garden, 'hunting') ? ' or your hunting shed' : ''}`, ok: false };
      return { hint: cutting === a && cut > 0 ? `Dressing it, ${Math.round((cut / SKIN[a.kind]) * 100)}%` : `Hold to dress the ${n.name} and pick it up`, ok: true, hold: true, act: () => {
        busy = true;
        if (cutting !== a) { cutting = a; cut = 0; }
        if ((cut += dt * pace(garden, 'knife')) < SKIN[a.kind]) return;
        cutting = null; cut = 0; a.taken = true;
        shoulder(hunt, a.kind);
        tell(`Carrying ${named(hunt.game)}. Take ${heft(hunt.game) > n.meat ? 'them' : 'it'} to ${has(garden, 'hunting') ? 'your hunting shed, or ' : ''}the butcher shop, past the grill`); sounds.play('pick', 1); gardening.changed();
      } };
    }
    if (saidFor > 0 && draw <= 0) return { hint: said, ok: false };
    if (gardening.tool !== 'bow') return before?.(e, ahead, dt) ?? null;
    return { hint: draw <= 0 ? 'Hold to draw. Let go to shoot' : '', ok: draw >= 1, hold: true, act: () => { pulling = true; } };
  };

  return {
    object, hunter, more,
    work(dt) { arrive(); if (dt > 0 && routes.prepare(90)) for (const h of party) h.update(dt); },
    update(dt, camera, walking) {
      eye.copy(camera.position); saidFor -= dt; sound -= dt;
      // you hear a bear well before you see it, and from which side
      for (const { what, at } of herds.told) if (what !== 'hit') {
        const dx = at.x - eye.x, dz = at.z - eye.z, d = Math.hypot(dx, dz) || 1, m = camera.matrixWorld.elements;
        sounds.play(what, Math.max(0, 1 - d / (what === 'huff' ? BEAR.heard : 130)) ** 1.6, 1, 0.8 * ((dx * m[0] + dz * m[2]) / d));
        if (what === 'growl' && d < 60) tell('A bear. Back away slowly');
      }
      if (busy && sound <= 0) { sound = 0.55; sounds.play('plant', 0.5, 1.5); }
      if (!busy) cut = 0;
      busy = false;
      if (gardening.tool !== 'bow' || !walking) draw = 0;
      else if (pulling) { if (!draw) sounds.play('plant', 0.25, 0.7); draw = Math.min(1, draw + dt / (DRAWN * worn(garden.hunt).draw)); }
      else if (draw > 0) {
        if (draw > 0.25) {
          const s = loose();
          camera.getWorldDirection(s.way); s.at.copy(eye).addScaledVector(s.way, 0.5); s.at.y -= 0.04; s.power = draw; s.way.multiplyScalar(SPEED * (0.35 + 0.65 * draw)); s.way.y += 1;
          sounds.play('hoe', 0.7, 2.4);
        }
        draw = 0;
      }
      pulling = false;
      held.bow.draw = draw;
      for (const s of shots) {
        if (!s.mesh.visible) continue;
        if (s.stuck > 0) { if ((s.stuck -= dt) <= 0) s.mesh.visible = false; continue; }
        s.life -= dt;
        if (s.mark) { const k = 1 - Math.max(0, s.life) / FLIGHT; s.at.lerpVectors(s.mark.from, s.mark.to, k); s.at.y += Math.sin(k * Math.PI) * 0.25; s.way.copy(s.mark.to).sub(s.mark.from); if (s.life <= 0) s.mesh.visible = false; }
        else {
          s.way.y -= FALL * dt;
          const far = s.way.length() * dt, n = Math.max(1, Math.ceil(far / 0.12));
          for (let i = 0; i < n; i++) {
            s.at.addScaledVector(s.way, dt / n);
            const { x, y, z } = s.at, a = herds.hit(x, y, z);
            if (a) {
              s.mesh.visible = false; herds.scare({ x, z }, 40);
              if (s.power >= ENOUGH) { if (!herds.strike(a, s.power)) { tell('You hit it. Here it comes'); sounds.play('plant', 1.3, 0.8); } else { tell(`You got a ${NATURE[a.kind].name}. Walk up to it`); sounds.play('plant', 1.3, 0.7); } } else tell('It bounced off. Draw all the way');
              break;
            }
            const floor = ground.heightAt(x, z);
            if (y <= floor + 0.02 || (y < floor + 5 && (ground.trunksNear(x, z, 0).length > 0 || ground.wallPush(x, z, 0)))) { s.stuck = STUCK; herds.scare({ x, z }, 12); sounds.play('hoe', 0.5 * loud(x, z), 1.6); break; }
          }
          if (s.life <= 0) s.mesh.visible = false;
        }
        const tail = s.mesh; tail.position.copy(s.at); tail.lookAt(eye.copy(s.at).sub(s.way)); tail.translateZ(0.7); eye.copy(camera.position);
      }
      view.update(dt, hunter, garden.hunt, camera);
      for (const [id, h] of more) views.get(id)?.update(dt, h, garden.hunt, camera);
    },
    ready(on) { view.ready(on); shots[0].mesh.visible = on; },
  };
}

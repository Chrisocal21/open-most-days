/** Draws the stand-ins in cast.ts: the Millers' two markets and the people who are still to come. They stand there and talk. To be replaced as each is built for real. */
import { AnimationMixer, Group, Mesh, SkinnedMesh, Sphere, Vector3, type Camera, type MeshStandardNodeMaterial, type Object3D } from 'three/webgpu';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Buildings } from '../world/buildings';
import { pushOutOf } from '../world/farmyard';
import { Kit, type Look } from '../world/kit';
import { createSigns, type Sign } from '../world/signs';
import { has } from './base';
import { EXTRAS, MARKETS, MATES, SHOP, atMarket, forHire, type Extra, type Market } from './cast';
import { COAT, HAT, clothSkin, cut } from './clothes';
import type { Garden } from './garden';
import { createGestures, mixamo } from './gestures';
import type { Greeter, Greetings } from './greet';
import type { Special } from './gardening';
import type { Person } from './hunterView';
import { boxAhead } from './reach';
import { scrolling } from './rest';
import { dollars } from '../phone/home';

type Height = (x: number, z: number) => number;
/** Beyond these a person is not drawn, or has no shadow; and how far off you can talk to them (m). */
const SEEN = 70, SHADOW = 30, REACH = 4, ROUND = 0.32;
const plank: Look = { layer: 'planks' }, tin: Look = { layer: 'tin' }, wood: Look = { layer: 'wood', tint: [0.72, 0.64, 0.54] }, slab: Look = { layer: 'concrete' }, inside: Look = { layer: 'planks', tint: [0.62, 0.56, 0.48] };
/** What is in the bins, by colour: a stand-in for the real goods. */
const HEAPS: [number, number, number][] = [[0.62, 0.09, 0.05], [0.8, 0.36, 0.06], [0.34, 0.5, 0.14], [0.72, 0.52, 0.16], [0.52, 0.38, 0.22], [0.6, 0.16, 0.12]];

/** A farm stand: a boarded back and sides, a counter across the front, bins of goods, and a tin roof out over you. */
function shop(k: Kit, m: Market, y: number): Sign[] {
  const { half: W, back: B, front: F, floor: L, eaves: E, rise, counter: c } = SHOP, boards: Look = { layer: 'siding', tint: m.paint }, trim: Look = { layer: 'trim', tint: m.trim }, deep = F - B, mid = (F + B) / 2;
  k.at(m.x, y, m.z, m.yaw);
  k.box(0, -0.6, mid, 2 * W + 0.3, 0.6 + L, deep + 0.3, slab);
  k.box(0, L, B, 2 * W, E - L, 0.12, boards).box(0, L, B + 0.08, 2 * W - 0.1, E - L, 0.02, inside);
  for (const e of [-1, 1]) {
    k.box(e * W, L, (B + 1) / 2, 0.12, E - L, 1 - B, boards).box(e * (W - 0.08), L, (B + 1) / 2, 0.02, E - L, 1 - B - 0.1, inside);
    k.box(e * W, L, F, 0.16, E - L, 0.16, trim).box(e * W, L, 1, 0.16, E - L, 0.16, trim).box(e * W, E - 0.14, mid, 0.16, 0.18, deep, trim);
  }
  k.box(0, E - 0.14, F, 2 * W, 0.2, 0.16, trim).gable(0, E + 0.04, mid, 2 * W, deep, rise, 0.4, tin, boards);
  // the counter, its boards painted like the walls
  k.box(0, L, c.z, c.wide, c.tall - 0.06, c.deep - 0.1, boards).box(0, L + c.tall - 0.06, c.z, c.wide + 0.1, 0.06, c.deep, wood);
  // shelves on the back wall, and bins in front of the counter
  for (const sy of [0.75, 1.35, 1.95]) k.box(0, L + sy, B + 0.35, 2 * W - 1, 0.05, 0.45, wood);
  HEAPS.forEach((tint, i) => {
    const x = (i - 2.5) * 1.18, z = F - 0.42, full: Look = { layer: 'plain', tint, rough: 0.75 };
    k.box(x, L, z, 1.02, 0.42, 0.56, plank);
    for (let n = 0; n < 15; n++) { const a = (n % 5) - 2, b = Math.floor(n / 5) - 1, r = 0.085; k.drum([x + a * 0.18, L + 0.42, z + b * 0.16], [x + a * 0.18, L + 0.42 + 0.1 + ((n * 7) % 3) * 0.02, z + b * 0.16], r, 7, full, r * 0.6); }
    for (const [s, sy] of [0.8, 1.4].entries()) k.box((i - 2.5) * 1.25, L + sy, B + 0.35, 0.8, 0.26, 0.34, s ? plank : { ...plank, tint: [0.8, 0.72, 0.6] }).box((i - 2.5) * 1.25, L + sy + 0.26, B + 0.35, 0.68, 0.05, 0.26, full);
  });
  // a board across the front to carry the name
  k.box(0, E + 0.12, F + 0.44, 5.4, 0.92, 0.08, trim);
  const front = { ...atMarket(m, 0, F + 0.5), yaw: m.yaw };
  return [{ ...front, text: m.sign, y: y + E + 0.58, w: 5, h: 0.74, style: m.id === 'town' ? 'navy' : 'depot' }, { ...atMarket(m, 0, c.z + c.deep / 2 + 0.02), yaw: m.yaw, text: 'OPENING SOON', y: y + L + 0.68, w: 1.7, h: 0.32, style: 'board' }];
}

export type Mockups = { object: Group; /** Those who are here now, for whoever greets them. */ people(): Greeter[]; special(eye: Vector3, ahead: Vector3): Special | null; push(x: number, z: number, r: number): { x: number; z: number } | null; update(dt: number, camera: Camera): void; ready(on: boolean): void };
export function createMockups(g: Garden, heightAt: Height, { mesh }: Pick<Buildings, 'mesh'>, { scene, clips }: Person, greetings: Greetings): Mockups {
  const object = new Group(), kit = new Kit(), signs = MARKETS.flatMap((m) => shop(kit, m, heightAt(m.x, m.z)));
  object.name = 'stand-ins'; object.add(mesh(kit, 'miller markets'), createSigns(signs));
  const skinOf = (o: Object3D) => { let s: SkinnedMesh | null = null; o.traverse((c) => { if ((c as SkinnedMesh).isSkinnedMesh) s = c as SkinnedMesh; }); if (!s) throw new Error('the stand-ins have no body'); return s as SkinnedMesh; };
  const plain = skinOf(scene), fur = [cut(plain, COAT), cut(plain, HAT)], coatSkin = (hide: number) => clothSkin(hide, 0x4a4436, 0x9a8f74), hatSkin = clothSkin(0x4d4636, 0x443c30, 0x8d8068);
  const people = EXTRAS.map((who: Extra, i) => {
    const body = clone(scene), at = new Group(), skin = skinOf(body), look = (skin.material as MeshStandardNodeMaterial).clone(), shapes = [skin];
    look.color.setRGB(...who.tint); skin.material = look;
    if (who.coat !== undefined) fur.forEach((f, n) => { const m = new SkinnedMesh(f, n ? hatSkin : coatSkin(who.coat!)); skin.parent!.add(m); m.position.copy(skin.position); m.quaternion.copy(skin.quaternion); m.scale.copy(skin.scale); m.bind(skin.skeleton, skin.bindMatrix); shapes.push(m); });
    for (const m of shapes) { m.boundingSphere = new Sphere(new Vector3(0, 0.5, 0), 1.4); m.castShadow = m.receiveShadow = true; }
    const mixer = new AnimationMixer(body), idle = mixer.clipAction(clips.find((c) => c.name === 'idle')!);
    idle.play(); idle.time = (i * 1.7) % idle.getClip().duration; idle.timeScale = 0.85 + (i % 3) * 0.1; mixer.update(0);
    at.name = who.id; at.scale.setScalar(0.97 + ((i * 3) % 5) * 0.012); at.add(body); at.position.set(who.x, heightAt(who.x, who.z), who.z); at.rotation.y = who.yaw;
    const shop = who.up ? MARKETS.find((m) => Math.hypot(m.x - who.x, m.z - who.z) < 5) : undefined;
    if (shop) at.position.y = heightAt(shop.x, shop.z) + who.up!; // on its floor, which is level
    object.add(at);
    return { who, at, shapes, mixer, gestures: createGestures(at, mixamo(body)) };
  });
  /** Those you can hire wait by the bunkhouse, so it has to be up. Once hired they are at work instead (crew.ts). */
  const here = (who: Extra) => !who.yours || (has(g, 'bunkhouse') && forHire(g, who));
  let warm = false, said: Extra | null = null, seen = 0, time = 0;
  /** How often each has spoken. A new line each time you look at them afresh, or stay for a while. */
  const turns = new Map<Extra, number>();
  const line = (who: Extra) => { const now = performance.now(); if (said !== who || now - seen > 6000) { said = who; seen = now; turns.set(who, (turns.get(who) ?? -1) + 1); } return who.lines[turns.get(who)! % who.lines.length]; };
  return {
    object,
    people: () => people.filter(({ who }) => here(who)).map(({ who }) => ({ id: who.id, x: who.x, z: who.z, yaw: who.yaw, idle: true, free: true })),
    special(eye, ahead) {
      for (const { who, at } of people) {
        if (!here(who) || Math.hypot(eye.x - who.x, eye.z - who.z) > REACH || boxAhead(eye, ahead, REACH, who.x, at.position.y + 0.95, who.z, 0.7, 1.9, 0.7) === null) continue;
        return { hint: `${who.name}, ${who.work.toLowerCase()}: "${line(who)}"${!who.yours ? '' : who.id in MATES ? ` ${dollars(who.yours.fee)} to hire: press J, then Contacts` : ' Not for hire yet'}`, ok: false };
      }
      const m = MARKETS.find((s) => Math.hypot(eye.x - s.x, eye.z - s.z) < 7);
      return m && boxAhead(eye, ahead, REACH, m.x, heightAt(m.x, m.z) + 0.8, m.z, 2 * SHOP.half, 1.6, 2 * SHOP.front) !== null ? { hint: m.about, ok: false } : null;
    },
    push(x, z, r) {
      for (const m of MARKETS) { const p = pushOutOf({ ...m, solid: { box: [-SHOP.half - 0.1, SHOP.back - 0.1, SHOP.half + 0.1, SHOP.front + 0.1] } }, x, z, r); if (p) return p; }
      for (const { who } of people) if (!who.up && here(who)) { const p = pushOutOf({ ...who, solid: { round: ROUND } }, x, z, r); if (p) return p; }
      return null;
    },
    update(dt, camera) {
      if (warm) return;
      time += dt;
      for (const [i, { who, at, shapes, mixer, gestures }] of people.entries()) {
        const away = Math.hypot(camera.position.x - who.x, camera.position.z - who.z);
        if (!(at.visible = here(who) && away < SEEN)) continue;
        for (const m of shapes) m.castShadow = away < SHADOW;
        gestures.undo();
        mixer.update(dt);
        gestures.apply(dt, greetings.of(who.id), who.yaw, true, scrolling(time, i * 37) && (said !== who || performance.now() - seen > 6000));
      }
    },
    ready(on) { warm = on; object.traverse((o) => { if (on) o.visible = true; if ((o as Mesh).isMesh) { o.frustumCulled = !on; if (on) o.castShadow = true; } }); },
  };
}

/** Draws a hunter, the bow, and Dale's camp: the fire, the drying rack, the furs that are yours and the clothes you are not wearing. No rules in here. */
import { AnimationMixer, BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, SkinnedMesh, Sphere, Vector3, type AnimationAction, type AnimationClip, type Camera, type MeshStandardMaterial, type Object3D } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KINDS } from '../animals/kinds';
import { COAT, HAT, SUIT, clothSkin, cut, ears } from './clothes';
import { heft, type Hunt } from './hunt';
import { createGestures, mixamo } from './gestures';
import type { Gesture } from './greet';
import { CAMP, type Hunter, type HunterMove } from './hunter';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const SEEN = 260, SHADOW = 60, WALK_FITS = 1.5, RUN_FITS = 4.2, CAMP_SEEN = 160;
/** How tall the bow is against its model. */
export const BOW = 2.7;
/** Somebody to draw: a body, its movements, and how much bigger it is than its model. */
export type Person = { scene: Object3D; clips: AnimationClip[]; scale: number };

/** The bow standing along y and shooting toward -z, with no string: that is drawn where it is pulled to. */
export async function loadBow(): Promise<Mesh> {
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/hunting/bow.glb`);
  let from: Mesh | null = null;
  scene.traverse((o) => { if ((o as Mesh).isMesh) from = o as Mesh; });
  const seen = from! as Mesh, geometry = seen.geometry.clone(), p = geometry.getAttribute('position'), index = geometry.getIndex()!, keep: number[] = [];
  for (let i = 0; i < index.count; i += 3) { const t = [0, 1, 2].map((k) => index.getX(i + k)); if (!t.every((k) => p.getX(k) > (Math.abs(p.getY(k)) < 0.19 ? 0.031 : 0.0365) && Math.abs(p.getY(k)) < 0.236)) keep.push(...t); }
  geometry.setIndex(keep);
  geometry.rotateY(-Math.PI / 2).scale(BOW, BOW, BOW);
  return new Mesh(geometry, new MeshStandardNodeMaterial({ map: (seen.material as MeshStandardMaterial).map, roughness: 0.6, metalness: 0 }));
}
/** An arrow with its nock at 0, pointing toward -z. */
export function createArrow(): Group {
  const g = new Group(), shaft = new MeshStandardNodeMaterial({ color: 0x9b7748, roughness: 0.8 }), steel = new MeshStandardNodeMaterial({ color: 0x9a9a98, roughness: 0.4, metalness: 0.5 }), feather = new MeshStandardNodeMaterial({ color: 0x8d7a60, roughness: 0.9, side: 2 });
  g.add(new Mesh(new CylinderGeometry(0.004, 0.004, 0.72, 7).rotateX(Math.PI / 2).translate(0, 0, -0.36), shaft), new Mesh(new CylinderGeometry(0, 0.011, 0.045, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.74), steel));
  for (let i = 0; i < 3; i++) g.add(new Mesh(new BoxGeometry(0.001, 0.013, 0.07).translate(0, 0.009, -0.075).rotateZ((i * Math.PI * 2) / 3), feather));
  return g;
}

export type HunterView = { object: Group; update(dt: number, hunter: Hunter, hunt: Hunt, camera: Camera, greet: Gesture): void; ready(on: boolean): void };

export async function createHunterView(heightAt: (x: number, z: number) => number, person: Person, /** One you hired: the clothes washed with this colour, the fur coat this one, and no camp of their own. */ hired?: { tint: [number, number, number]; coat: number }): Promise<HunterView> {
  const loader = new GLTFLoader(), load = (f: string) => loader.loadAsync(`${import.meta.env.BASE_URL}assets/hunting/${f}.glb`).then((g) => g.scene);
  const [bow, rack, fire, hide] = await Promise.all([loadBow(), load('rack'), load('campfire'), load('hide')]);
  const object = new Group(), body = new Group(), camp = new Group(), { scene, clips, scale } = person;
  object.name = 'hunter';
  object.add(body, camp); body.add(scene);
  let found: SkinnedMesh | null = null;
  scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) found = o as SkinnedMesh; });
  const skin = found! as SkinnedMesh;
  if (hired) { const look = (skin.material as MeshStandardNodeMaterial).clone(); look.color.setRGB(...hired.tint); skin.material = look; }
  const coatShape = cut(skin, COAT), hatShape = cut(skin, HAT);
  const his = [new SkinnedMesh(coatShape, clothSkin(hired?.coat ?? 0x6e5338, 0x5d4d3b, 0xb8a588)), new SkinnedMesh(hatShape, clothSkin(hired ? 0x4d4636 : 0x6b5236, 0x57473a, 0xa8927a))];
  for (const m of his) { skin.parent!.add(m); m.position.copy(skin.position); m.quaternion.copy(skin.quaternion); m.scale.copy(skin.scale); m.bind(skin.skeleton, skin.bindMatrix); }
  const shapes = [skin, ...his];
  for (const m of shapes) { m.boundingSphere = new Sphere(v(0, 0.5, 0), 1.4); m.castShadow = m.receiveShadow = true; }
  const bone = (n: string) => scene.getObjectByName(`mixamorig${n}`)!, B = { rh: bone('RightHand'), lh: bone('LeftHand'), ra: bone('RightArm'), la: bone('LeftArm'), rf: bone('RightForeArm'), lf: bone('LeftForeArm'), sp: bone('Spine') };
  type Act = 'idle' | 'sit' | 'walk' | 'run' | 'plant' | 'brow';
  const mixer = new AnimationMixer(scene), acts = {} as Record<Act, AnimationAction>, plays: Record<HunterMove, Act> = { idle: 'idle', sit: 'sit', walk: 'walk', run: 'run', sneak: 'walk', draw: 'idle', skin: 'plant', cut: 'idle', brow: 'brow' };
  for (const m of ['idle', 'sit', 'walk', 'run', 'plant', 'brow'] as Act[]) { acts[m] = mixer.clipAction(clips.find((c) => c.name === m)!); acts[m].play(); acts[m].setEffectiveWeight(Number(m === 'idle')); }

  const string = [0, 1].map(() => new Mesh(new CylinderGeometry(0.0022, 0.0022, 1, 4).translate(0, 0.5, 0), new MeshStandardNodeMaterial({ color: 0x2a2622, roughness: 0.9 }))), arrow = createArrow(), pack = new Group();
  bow.add(...string, arrow); bow.traverse((o) => { o.castShadow = true; }); body.add(bow, pack);
  // the furs and meat on his back
  const roll = new MeshStandardNodeMaterial({ map: ((hide.getObjectByProperty('isMesh', true) as Mesh).material as MeshStandardMaterial).map, color: 0x8f8478, roughness: 0.95 });
  for (let i = 0; i < 3; i++) { const m = new Mesh(new CylinderGeometry(0.09, 0.09, 0.46, 10).rotateZ(Math.PI / 2), roll); m.position.set(0, 1.12 + i * 0.15, -0.24 + (i % 2) * 0.03); m.castShadow = true; pack.add(m); }

  // ---------- the camp ----------
  const wood = new MeshStandardNodeMaterial({ color: 0x6b5138, roughness: 0.9 });
  const stand = (o: Object3D, x: number, z: number, turn: number) => { o.position.set(CAMP.x + x, heightAt(CAMP.x + x, CAMP.z + z), CAMP.z + z); o.rotation.y = turn; o.traverse((c) => { const m = c as Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; const old = m.material as MeshStandardMaterial; if (old.map && !(old as unknown as MeshStandardNodeMaterial).isNodeMaterial) m.material = new MeshStandardNodeMaterial({ map: old.map, roughness: 0.9, metalness: 0 }); }); camp.add(o); };
  stand(rack, -3.4, -2.6, 0.25); stand(fire, 0.4, -3, 0);
  const bench = new Mesh(new CylinderGeometry(0.19, 0.21, 1.6, 12).rotateZ(Math.PI / 2).translate(0, 0.19, 0), wood); stand(bench, 0.5, -4.6, 0.12);
  // your furs, in a pile on a low table
  const table = new Group(); table.add(new Mesh(new BoxGeometry(1.75, 0.06, 0.8).translate(0, 0.5, 0), wood)); for (const i of [-0.78, 0.78]) for (const j of [-0.3, 0.3]) table.add(new Mesh(new BoxGeometry(0.07, 0.5, 0.07).translate(i, 0.25, j), wood)); stand(table, 3.3, -3, -0.2);
  const seen = hide.getObjectByProperty('isMesh', true) as Mesh, piles = KINDS.map((k, i) => { const m = new InstancedMesh(seen.geometry, new MeshStandardNodeMaterial({ map: (seen.material as MeshStandardMaterial).map, color: new Color(...({ deer: [1.5, 1.35, 1.15], rabbit: [2.2, 2.3, 2.4], boar: [0.7, 0.75, 0.8], bear: [0.5, 0.4, 0.32] } as Record<string, [number, number, number]>)[k]), roughness: 0.95, side: 2 }), 6), q = new Quaternion(), s = { deer: 2.3, rabbit: 1.5, boar: 2.1, bear: 2.7 }[k]; for (let n = 0; n < 6; n++) m.setMatrixAt(n, new Matrix4().compose(v((i - 1.5) * 0.4, 0.535 + n * 0.036, 0), q.setFromAxisAngle(v(0, 1, 0), n * 1.3 + i), v(s, s, s))); m.castShadow = m.receiveShadow = true; table.add(m); return m; });
  // a pole through the sleeves: what you have made and are not wearing hangs here
  const frame = new Group(); frame.add(new Mesh(new CylinderGeometry(0.025, 0.03, 1.72, 8).translate(0, 0.86, 0), wood), new Mesh(new CylinderGeometry(0.018, 0.018, 1.5, 8).rotateZ(Math.PI / 2).translate(0, 1.36, 0), wood));
  const yours = { coat: new Mesh(coatShape, his[0].material), hat: new Mesh(hatShape, his[1].material), gloves: new Group() };
  for (const m of [yours.coat, yours.hat]) m.scale.setScalar(scale);
  for (const s of [-1, 1]) { const m = new Mesh(new BoxGeometry(0.075, 0.14, 0.022), new MeshStandardNodeMaterial({ color: 0x4d3a2a, roughness: 0.9 })); m.position.set(s * 0.68, 1.27, 0.02); yours.gloves.add(m); }
  // the bear suit is a whole body of fur, so it has a post of its own
  const suit = new Group(), post = new Group(), fur = clothSkin(0x33271d, 0x2e2219, 0x6e543a), hood = ears(); suit.add(new Mesh(cut(skin, SUIT), fur), new Mesh(hood, new MeshStandardNodeMaterial({ color: 0x33271d, roughness: 0.95 }))); suit.scale.setScalar(scale); suit.position.y = 0.12;
  post.add(new Mesh(new CylinderGeometry(0.03, 0.035, 1.75, 8).translate(0, 0.875, -0.22), wood), new Mesh(new CylinderGeometry(0.02, 0.02, 0.24, 8).rotateX(Math.PI / 2).translate(0, 1.42, -0.11), wood), suit); stand(post, 7.1, -1.2, -0.45);
  frame.add(yours.coat, yours.hat, yours.gloves); stand(frame, 5.4, -1.8, -0.35);

  if (hired) object.remove(camp);

  const a = v(0, 0, 0), b = v(0, 0, 0), c = v(0, 0, 0), turn = new Quaternion(), inv = new Quaternion(), up = v(0, 1, 0), nock = v(0, 0, 0);
  /** Turn a bone so that it points at `way`, given in his own frame, by `k` of the way. */
  const aim = (o: Object3D, end: Object3D, way: Vector3, k = 1) => {
    o.updateWorldMatrix(true, true); o.getWorldPosition(a); end.getWorldPosition(b);
    c.copy(way).applyQuaternion(body.quaternion).normalize();
    turn.setFromUnitVectors(b.sub(a).normalize(), c); if (k < 1) turn.slerp(inv.identity(), 1 - k);
    o.parent!.getWorldQuaternion(inv);
    o.quaternion.premultiply(inv.clone().invert().multiply(turn).multiply(inv));
  };
  const at = (o: Object3D, out: Vector3) => body.worldToLocal(o.getWorldPosition(out));
  const gestures = createGestures(body, { ...mixamo(scene), holds: true });
  let raised = 0, low = 0, saw = 0;

  return {
    object,
    update(dt, hunter, hunt, camera, greet) {
      camp.visible = !hired && Math.hypot(CAMP.x - camera.position.x, CAMP.z - camera.position.z) < CAMP_SEEN;
      if (camp.visible) {
        KINDS.forEach((k, i) => { piles[i].count = Math.min(6, hunt.furs[k]); piles[i].visible = piles[i].count > 0; });
        for (const g of ['coat', 'hat', 'gloves'] as const) yours[g].visible = hunt.made.includes(g) && !hunt.wear.includes(g);
        post.visible = hunt.made.includes('suit') && !hunt.wear.includes('suit');
      }
      const away = Math.hypot(hunter.x - camera.position.x, hunter.z - camera.position.z), { move } = hunter;
      body.visible = !hunter.riding && away < SEEN;
      if (!body.visible) return;
      for (const m of shapes) m.castShadow = away < SHADOW;
      his[0].visible = his[1].visible = true;
      low += (Number(move === 'sneak' || move === 'draw') - low) * Math.min(1, dt * 5); raised += (Number(move === 'draw') - raised) * Math.min(1, dt * 7);
      body.position.set(hunter.x, heightAt(hunter.x, hunter.z), hunter.z); body.rotation.y = hunter.yaw;
      const act = plays[move];
      for (const m in acts) { const w = acts[m as Act].getEffectiveWeight(), to = Number(m === act); acts[m as Act].setEffectiveWeight(Math.abs(w - to) < 0.01 ? to : w + (to - w) * Math.min(1, dt * (acts.sit.getEffectiveWeight() > 0 || move === 'sit' ? 5 : 9))); }
      acts.walk.timeScale = hunter.speed / WALK_FITS || 1; acts.run.timeScale = hunter.speed / RUN_FITS || 1;
      gestures.undo();
      mixer.update(dt);
      if (low > 0.01) { inv.setFromAxisAngle(a.set(1, 0, 0), low * (0.42 - raised * 0.3)); B.sp.quaternion.multiply(inv); }
      const holding = move !== 'skin' && move !== 'cut' && move !== 'brow' && move !== 'sit';
      if (move === 'cut') { // his left hand holds it still on the table and the right one draws the knife
        const s = Math.sin((saw += dt) * 7) * 0.22;
        aim(B.la, B.lf, v(0.25, -0.95, 0.35)); aim(B.lf, B.lh, v(-0.3, -0.12, 0.95)); aim(B.ra, B.rf, v(-0.25, -0.95, 0.3 + s)); aim(B.rf, B.rh, v(0.3, -0.15, 0.9));
      }
      if (holding) { // the bow in his left hand, down by his side or up and drawn
        aim(B.la, B.lf, v(0.35 - raised * 0.15, -1 + raised * 0.95, 0.15 + raised * 1), 1); aim(B.lf, B.lh, v(0.05 - raised * 0.05, -0.75 + raised * 0.75, 0.65 + raised * 0.4), 1);
        if (raised > 0.05) { aim(B.ra, B.rf, v(-0.9, 0.05, 0.75 - hunter.drawn * 0.9), raised); aim(B.rf, B.rh, v(0.95, 0.02, 0.35), raised); }
      }
      gestures.apply(dt, greet, hunter.yaw, move === 'idle' || move === 'brow', hunter.phone);
      body.updateMatrixWorld(true);
      bow.visible = true;
      if (holding) { at(B.lh, a); bow.position.copy(a).add(b.set(-0.02, -0.02, 0.06 + raised * 0.06)); bow.rotation.set((1 - raised) * 1.15, Math.PI, (1 - raised) * 0.2, 'YXZ'); }
      else if (move === 'sit') { bow.position.set(0.44, 0.5, -0.42); bow.rotation.set(-0.12, Math.PI / 2, 0.16); } // leaning on the seat
      else { bow.position.set(0.05, 1.1, -0.2); bow.rotation.set(0.1, Math.PI / 2, 0.5); }
      arrow.visible = raised > 0.6 && hunter.drawn > 0; nock.set(0, 0.02, 0.1 + 0.4 * hunter.drawn); arrow.position.copy(nock);
      string.forEach((s, i) => { a.set(0, (i ? -1 : 1) * 0.24 * BOW, 0.1); s.position.copy(nock); b.copy(a).sub(nock); s.scale.set(1, b.length(), 1); s.quaternion.setFromUnitVectors(up, b.normalize()); });
      const load = Math.min(3, Math.ceil(heft(hunter.work.game) / 3)); pack.visible = load > 0; pack.children.forEach((m, i) => { m.visible = i < load; });
      pack.rotation.x = low * 0.3; pack.position.set(move === 'sit' ? -0.7 : 0, move === 'sit' ? -1.02 : 0, 0); // off their back
    },
    // his shadow too: he starts out too far off to have one, and making it when you first walk up froze the picture for most of a second
    ready(on) { if (on) for (const m of shapes) m.castShadow = true; object.traverse((o) => { if ((o as Mesh).isMesh) o.frustumCulled = !on; if (on) o.visible = true; }); if (on) for (const m of piles) m.count = 1; },
  };
}

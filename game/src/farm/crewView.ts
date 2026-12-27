/**
 * Draws the farmhand, his tools, the tractor and plow, and what is on the stand. No rules in here.
 * The farmhand, tractor and plow are Chris's own models, made with Meshy, put together by tools/farmhand.
 */
import { AnimationMixer, Box3, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type AnimationAction, type BufferGeometry, type Camera, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Loose } from './cornView';
import { CROP_IDS, total, type CropId, type Goods } from './garden';
import { RUN, TOW, WALK, type Farmhand, type Move } from './farmhand';
import { BERRY, CARROT, COB, HEAD, HEADED, ONION, SPUD, createHoe, layCobs, pileUp, tomatoSkin } from './held';
import { OUT, PART, PLACE, STAND } from './stand';

const BASE = `${import.meta.env.BASE_URL}assets/`, TALL = 1.8;
/** Ground speed at which each movement, at its own pace, keeps his feet planted (m/s). */
const WALK_FITS = 1.5, RUN_FITS = 4.2;
/** Beyond this he is not drawn; beyond the other, neither is his shadow (m). */
const SEEN = 260, SHADOW = 60;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export type CrewView = { object: Group; update(dt: number, hand: Farmhand, load: Goods, shelf: Goods, camera: Camera): void; /** Where the water leaves his can. */ spout(out: Vector3): Vector3; ready(on: boolean): void };

export async function createCrewView(heightAt: (x: number, z: number) => number, fruit: BufferGeometry, loose: Loose): Promise<CrewView> {
  const loader = new GLTFLoader(), load = (f: string) => loader.loadAsync(`${BASE}${f}.glb`);
  const [man, machine, canFile, basketFile] = await Promise.all([load('farmhand/farmhand'), load('farmhand/tractor'), load('garden/watering-can'), load('garden/basket')]);
  const object = new Group(), body = new Group(), size = new Box3().setFromObject(man.scene), scale = TALL / (size.max.y - size.min.y);
  object.name = 'crew';
  const matte = (o: Object3D, rough: number) => o.traverse((c) => {
    const m = c as Mesh; if (!m.isMesh) return;
    const old = m.material as MeshStandardMaterial;
    if (old.map) old.map.anisotropy = 4;
    m.material = new MeshStandardNodeMaterial({ map: old.map, roughness: rough, metalness: 0 });
    m.castShadow = m.receiveShadow = true;
  });
  matte(man.scene, 0.92); matte(machine.scene, 0.7);
  man.scene.scale.setScalar(scale);
  man.scene.position.y = -size.min.y * scale;
  body.add(man.scene);
  let skin: SkinnedMesh | null = null;
  man.scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skin = o as SkinnedMesh; });
  if (!skin) throw new Error('farmhand.glb has no skinned mesh');
  const mesh = skin as SkinnedMesh;
  mesh.boundingSphere = new Sphere(v(0, 0.5, 0), 1.4);
  const bone = (n: string) => { const b = man.scene.getObjectByName(`mixamorig${n}`); if (!b) throw new Error(`farmhand.glb has no bone ${n}`); return b; };
  const B = { rh: bone('RightHand'), lh: bone('LeftHand'), ra: bone('RightArm'), la: bone('LeftArm'), rf: bone('RightForeArm'), lf: bone('LeftForeArm') };
  const mixer = new AnimationMixer(man.scene), acts = {} as Record<Move, AnimationAction>;
  for (const m of ['idle', 'walk', 'run', 'plant', 'pick', 'hoe', 'water', 'brow'] as Move[]) {
    const c = man.animations.find((a) => a.name === m);
    if (!c) throw new Error(`farmhand.glb has no ${m}`);
    acts[m] = mixer.clipAction(c); acts[m].play(); acts[m].setEffectiveWeight(m === 'idle' ? 1 : 0);
  }

  // tools
  const hoe = createHoe(), can = canFile.scene, basket = basketFile.scene, red = tomatoSkin(), carried = new InstancedMesh(fruit, red, 14), spuds = new InstancedMesh(loose.potato.geometry, loose.potato.material, 14), bulbs = new InstancedMesh(loose.onion.geometry, loose.onion.material, 14), berries = new InstancedMesh(loose.strawberry.geometry, loose.strawberry.material, 14), heads = new InstancedMesh(loose.lettuce.geometry, loose.lettuce.material, 4), m4 = new Matrix4(), q = new Quaternion(), up = v(0, 1, 0);
  for (const [m, s] of [[carried, 0.08], [spuds, 0.095], [bulbs, 0.088], [berries, BERRY]] as const) for (let i = 0; i < 14; i++) m.setMatrixAt(i, m4.compose(v(((i % 5) - 2) * 0.07, 0.13 + (i % 2) * 0.012, (Math.floor(i / 5) - 1) * 0.08), q.setFromAxisAngle(up, i * 2.1), v(s, s, s)));
  for (let i = 0; i < 4; i++) heads.setMatrixAt(i, m4.compose(v(((i % 2) - 0.5) * 0.17, 0.15, (Math.floor(i / 2) - 0.5) * 0.14), q.setFromAxisAngle(up, i * 2.1), v(HEAD, HEAD, HEAD).multiplyScalar(0.8)));
  const ears = layCobs(loose.corn), roots = layCobs(loose.carrot, CARROT);
  basket.add(carried, spuds, bulbs, berries, heads, ears, roots); basket.scale.setScalar(1.15);
  for (const t of [hoe, can, basket]) { t.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true; }); t.visible = false; body.add(t); }
  object.add(body);

  // the tractor
  const tractor = new Group(), part = (n: string) => { const o = machine.scene.getObjectByName(n); if (!o) throw new Error(`tractor.glb has no ${n}`); return o; };
  const wheels = [['rearL', 0.875], ['rearR', 0.875], ['frontL', 0.655], ['frontR', 0.655]].map(([n, r]) => ({ o: part(n as string), r: r as number })), plow = part('plow'), chassis = part('body');
  tractor.add(chassis, ...wheels.map((w) => w.o), plow);
  object.add(tractor);

  // the stand's counter: each crop on its own part, on four steps that rise toward the back
  const counter = Object.fromEntries(CROP_IDS.map((c) => [c, c === 'tomato' ? new InstancedMesh(fruit, red, OUT) : new InstancedMesh(loose[c].geometry, loose[c].material, OUT)])) as Record<CropId, InstancedMesh>, sy = heightAt(STAND.x, STAND.z), tilt = new Quaternion(), wide = PART - 0.12;
  for (let i = 0; i < OUT; i++) {
    const row = Math.floor(i / 10), x = ((i % 10) / 9 - 0.5) * (wide - 0.1);
    for (const [c, s] of [['tomato', 0.09], ['potato', SPUD * 0.9], ['onion', ONION * 0.95], ['strawberry', BERRY * 1.15]] as const) counter[c].setMatrixAt(i, m4.compose(v(STAND.x + PLACE[c] + x, sy + 0.93 + row * 0.06, STAND.z + 0.28 - row * 0.16), q.setFromAxisAngle(up, i * 2.1), v(s, s, s)));
    if (i < OUT / HEADED) counter.lettuce.setMatrixAt(i, m4.compose(v(STAND.x + PLACE.lettuce + ((i % 4) / 3 - 0.5) * (wide - 0.24) + (row % 2) * 0.02, sy + 0.955 + Math.floor(i / 4) * 0.09, STAND.z + 0.22 - Math.floor(i / 4) * 0.22), q.setFromAxisAngle(up, i * 2.1), v(HEAD, HEAD, HEAD)));
    // ears and carrots lie down the slope in two rows, with two more on top
    const layer = Math.floor(i / 20), back = Math.floor(i / 10) % 2, r = Math.abs(Math.sin(i * 91.7) * 43758.5) % 1;
    q.setFromAxisAngle(v(1, 0, 0), 0.36).multiply(tilt.setFromAxisAngle(up, -Math.PI / 2 + (r - 0.5) * 0.24)).multiply(tilt.setFromAxisAngle(v(1, 0, 0), r * 6));
    for (const [c, s] of [['corn', COB], ['carrot', CARROT]] as const) counter[c].setMatrixAt(i, m4.compose(v(STAND.x + PLACE[c] + x * (layer ? 0.9 : 1), sy + 0.955 + back * 0.12 + layer * 0.055, STAND.z + 0.2 - back * 0.32), q, v(s, s, s)));
  }
  for (const m of Object.values(counter)) { m.computeBoundingSphere(); m.receiveShadow = m.castShadow = true; object.add(m); }

  const inv = new Quaternion(), turn = new Quaternion(), a = v(0, 0, 0), b = v(0, 0, 0), c = v(0, 0, 0);
  /** Turn a bone so that it points at `way`, given in his own frame. */
  const aim = (bone: Object3D, end: Object3D, way: Vector3) => {
    bone.updateWorldMatrix(true, true);
    bone.getWorldPosition(a); end.getWorldPosition(b);
    c.copy(way).applyQuaternion(body.quaternion).normalize();
    turn.setFromUnitVectors(b.sub(a).normalize(), c);
    bone.parent!.getWorldQuaternion(inv);
    bone.quaternion.premultiply(inv.clone().invert().multiply(turn).multiply(inv)); // the turn, seen from the parent
  };
  const at = (o: Object3D, out: Vector3) => body.worldToLocal(o.getWorldPosition(out));
  let last: Move = 'idle', lastX = 0, lastZ = 0, tip = 0;

  return {
    object,
    spout: (out) => can.localToWorld(out.set(0, 0.17, -0.268)),
    update(dt, hand, load, shelf, camera) {
      for (const c of CROP_IDS) { counter[c].count = c === 'lettuce' ? Math.ceil(Math.min(OUT, shelf[c]) / HEADED) : Math.min(OUT, shelf[c]); counter[c].visible = shelf[c] > 0; }
      const any = total(load) > 0;
      const t = hand.tractor, tx = t.x - camera.position.x, tz = t.z - camera.position.z;
      tractor.visible = tx * tx + tz * tz < 500 * 500;
      if (tractor.visible) {
        const s = Math.sin(t.yaw), k = Math.cos(t.yaw), front = heightAt(t.x + s * 1.56, t.z + k * 1.56), rear = heightAt(t.x - s * 0.87, t.z - k * 0.87);
        tractor.position.set(t.x, (front * 0.87 + rear * 1.56) / 2.43, t.z);
        tractor.rotation.set(Math.atan2(rear - front, 2.43), t.yaw, 0, 'YXZ');
        const went = Math.hypot(t.x - lastX, t.z - lastZ);
        if (went < 2) for (const w of wheels) w.o.rotation.x += went / w.r;
        lastX = t.x; lastZ = t.z;
        plow.position.set(0, 0.42 - t.down * 0.62, -TOW);
      }
      const away = Math.hypot(hand.x - camera.position.x, hand.z - camera.position.z);
      body.visible = !t.driving && away < SEEN;
      if (!body.visible) return;
      mesh.castShadow = away < SHADOW;
      body.position.set(hand.x, heightAt(hand.x, hand.z), hand.z);
      body.rotation.y = hand.yaw;
      const { move } = hand;
      if (move !== last) { if (move !== 'idle' && move !== 'walk' && move !== 'run') acts[move].time = 0; last = move; }
      for (const m in acts) { const act = acts[m as Move], w = act.getEffectiveWeight(), to = Number(m === move); act.setEffectiveWeight(Math.abs(w - to) < 0.01 ? to : w + (to - w) * Math.min(1, dt * 9)); }
      acts.walk.timeScale = WALK / WALK_FITS; acts.run.timeScale = RUN / RUN_FITS;
      if (hand.seconds && move !== 'idle' && move !== 'walk' && move !== 'run') acts[move].timeScale = acts[move].getClip().duration / hand.seconds;
      mixer.update(dt);
      const hauling = any && (move === 'walk' || move === 'run' || move === 'idle');
      if (hauling) for (const [arm, fore, end, side] of [[B.la, B.lf, B.lh, 1], [B.ra, B.rf, B.rh, -1]] as const) { aim(arm, fore, v(side * 0.25, -1, 0.12)); aim(fore, end, v(side * -0.12, 0.02, 1)); }
      body.updateMatrixWorld(true);
      basket.visible = hauling || (any && move === 'pick'); hoe.visible = move === 'hoe'; can.visible = move === 'water';
      if (hauling) { at(B.lh, a); at(B.rh, b); basket.position.set((a.x + b.x) / 2, Math.min(a.y, b.y) - 0.06, Math.max(a.z, b.z) + 0.06); basket.rotation.y = 0; }
      else if (basket.visible) basket.position.set(-0.45, 0, 0.3);
      let high = 0;
      for (const [m, n] of [[spuds, Math.ceil(load.potato / 2.8)], [bulbs, Math.ceil(load.onion / 2.8)], [carried, Math.ceil(load.tomato / 2.8)], [roots, load.carrot], [ears, load.corn], [heads, Math.ceil(load.lettuce / HEADED)], [berries, Math.ceil(load.strawberry / 2.8)]] as const) { pileUp(m, n, high); if (n) high += 0.04; }
      if (hoe.visible) { at(B.rh, a); at(B.lh, b); c.copy(b).sub(a); if (c.length() < 0.05) c.set(0, -0.5, 1); c.normalize().lerp(v(0, -0.75, 0.66), 0.55).normalize(); hoe.position.copy(a).addScaledVector(c, -0.2); hoe.quaternion.setFromUnitVectors(up, c); hoe.rotateY(Math.PI); }
      if (can.visible) { at(B.rh, a); tip += (Number(hand.pouring) - tip) * Math.min(1, dt * 8); can.rotation.set(tip * 0.45, Math.PI, 0, 'YXZ'); can.rotation.set(tip * 0.45, 0, 0); can.position.set(0, 0.135, 0).applyQuaternion(can.quaternion).negate().add(a); can.position.z += 0.158; }
      body.updateMatrixWorld(true);
    },
    ready(on) {
      object.traverse((o) => { if ((o as Mesh).isMesh) o.frustumCulled = !on; });
      for (const o of [body, tractor, ...Object.values(counter), carried, spuds, bulbs, berries, heads, ears, roots, hoe, can, basket]) o.visible = on;
      if (on) { for (const m of Object.values(counter)) m.count = Math.max(1, m.count); carried.count = spuds.count = bulbs.count = berries.count = heads.count = ears.count = roots.count = 1; mesh.castShadow = true; }
    },
  };
}

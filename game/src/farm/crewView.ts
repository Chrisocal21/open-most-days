/**
 * Draws the farmhand, his tools, the tractor and plow, and the tomatoes on the stand. No rules in here.
 * The farmhand, tractor and plow are Chris's own models, made with Meshy, put together by tools/farmhand.
 */
import { AnimationMixer, Box3, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type AnimationAction, type BufferGeometry, type Camera, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RUN, TOW, WALK, type Farmhand, type Move } from './farmhand';
import { createHoe, tomatoSkin } from './held';
import { SHELF, STAND } from './stand';

const BASE = `${import.meta.env.BASE_URL}assets/`, TALL = 1.8;
/** Ground speed at which each movement, at its own pace, keeps his feet planted (m/s). */
const WALK_FITS = 1.5, RUN_FITS = 4.2;
/** Beyond this he is not drawn; beyond the other, neither is his shadow (m). */
const SEEN = 260, SHADOW = 60;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export type CrewView = { object: Group; update(dt: number, hand: Farmhand, load: number, shelf: number, camera: Camera): void; /** Where the water leaves his can. */ spout(out: Vector3): Vector3; ready(on: boolean): void };

export async function createCrewView(heightAt: (x: number, z: number) => number, fruit: BufferGeometry): Promise<CrewView> {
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
  const hoe = createHoe(), can = canFile.scene, basket = basketFile.scene, red = tomatoSkin(), carried = new InstancedMesh(fruit, red, 14), m4 = new Matrix4(), q = new Quaternion(), up = v(0, 1, 0);
  for (let i = 0; i < 14; i++) carried.setMatrixAt(i, m4.compose(v(((i % 5) - 2) * 0.07, 0.13 + (i % 2) * 0.012, (Math.floor(i / 5) - 1) * 0.08), q.setFromAxisAngle(up, i * 2.1), v(0.08, 0.08, 0.08)));
  basket.add(carried); basket.scale.setScalar(1.15);
  for (const t of [hoe, can, basket]) { t.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true; }); t.visible = false; body.add(t); }
  object.add(body);

  // the tractor
  const tractor = new Group(), part = (n: string) => { const o = machine.scene.getObjectByName(n); if (!o) throw new Error(`tractor.glb has no ${n}`); return o; };
  const wheels = [['rearL', 0.875], ['rearR', 0.875], ['frontL', 0.655], ['frontR', 0.655]].map(([n, r]) => ({ o: part(n as string), r: r as number })), plow = part('plow'), chassis = part('body');
  tractor.add(chassis, ...wheels.map((w) => w.o), plow);
  object.add(tractor);

  // the stand's shelf: four rows, each a little higher than the one in front
  const goods = new InstancedMesh(fruit, red, SHELF), sy = heightAt(STAND.x, STAND.z);
  for (let i = 0; i < SHELF; i++) goods.setMatrixAt(i, m4.compose(v(STAND.x - 1.25 + (i % 15) * 0.142, sy + 0.93 + Math.floor(i / 15) * 0.06, STAND.z + 0.28 - Math.floor(i / 15) * 0.16), q.setFromAxisAngle(up, i * 2.1), v(0.095, 0.095, 0.095)));
  goods.computeBoundingSphere(); goods.receiveShadow = goods.castShadow = true;
  object.add(goods);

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
      goods.count = shelf; goods.visible = shelf > 0;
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
      const hauling = load > 0 && (move === 'walk' || move === 'run' || move === 'idle');
      if (hauling) for (const [arm, fore, end, side] of [[B.la, B.lf, B.lh, 1], [B.ra, B.rf, B.rh, -1]] as const) { aim(arm, fore, v(side * 0.25, -1, 0.12)); aim(fore, end, v(side * -0.12, 0.02, 1)); }
      body.updateMatrixWorld(true);
      basket.visible = hauling || (load > 0 && move === 'pick'); hoe.visible = move === 'hoe'; can.visible = move === 'water';
      if (hauling) { at(B.lh, a); at(B.rh, b); basket.position.set((a.x + b.x) / 2, Math.min(a.y, b.y) - 0.06, Math.max(a.z, b.z) + 0.06); basket.rotation.y = 0; }
      else if (basket.visible) basket.position.set(-0.45, 0, 0.3);
      carried.count = Math.min(14, Math.ceil(load / 2.8));
      if (hoe.visible) { at(B.rh, a); at(B.lh, b); c.copy(b).sub(a); if (c.length() < 0.05) c.set(0, -0.5, 1); c.normalize().lerp(v(0, -0.75, 0.66), 0.55).normalize(); hoe.position.copy(a).addScaledVector(c, -0.2); hoe.quaternion.setFromUnitVectors(up, c); hoe.rotateY(Math.PI); }
      if (can.visible) { at(B.rh, a); tip += (Number(hand.pouring) - tip) * Math.min(1, dt * 8); can.rotation.set(tip * 0.45, Math.PI, 0, 'YXZ'); can.rotation.set(tip * 0.45, 0, 0); can.position.set(0, 0.135, 0).applyQuaternion(can.quaternion).negate().add(a); can.position.z += 0.158; }
      body.updateMatrixWorld(true);
    },
    ready(on) {
      object.traverse((o) => { if ((o as Mesh).isMesh) o.frustumCulled = !on; });
      for (const o of [body, tractor, goods, hoe, can, basket]) o.visible = on;
      if (on) { goods.count = Math.max(1, goods.count); carried.count = 1; mesh.castShadow = true; }
    },
  };
}

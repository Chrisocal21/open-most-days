/**
 * Draws the farmhand, his tools, the tractor and plow. No rules in here.
 * The farmhand, tractor and plow are Chris's own models, made with Meshy, put together by tools/farmhand. The seeder is from vehicles/improved, made by Codex.
 */
import { AnimationMixer, Box3, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type AnimationAction, type AnimationClip, type BufferGeometry, type Camera, type Material, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Loose } from './cornView';
import { total, type Goods } from './garden';
import { RUN, WALK, type Farmhand, type Move } from './farmhand';
import { SEEDER, TOW } from './machines';
import { BERRY, CARROT, HEAD, HEADED, createHoe, layCobs, pileUp, tomatoSkin } from './held';
import type { Person } from './hunterView';
import { createGestures, mixamo } from './gestures';
import type { Gesture } from './greet';

const BASE = `${import.meta.env.BASE_URL}assets/`, TALL = 1.8;
/** Ground speed at which each movement, at its own pace, keeps his feet planted (m/s). */
const WALK_FITS = 1.5, RUN_FITS = 4.2;
/** Beyond this he is not drawn; beyond the other, neither is his shadow (m). */
const SEEN = 260, SHADOW = 60;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export type CrewView = { object: Group; /** Another body just like his, for the hunter. */ twin: Person; /** And one more, for each hunter you hire. */ another(): Person; /** Eli first, then whoever you hired. */ readonly people: WorkerView[]; /** Somebody new, in clothes washed with this colour. */ hire(tint: [number, number, number]): WorkerView; /** The tractor. */ update(hand: Farmhand, camera: Camera): void; ready(on: boolean): void };

/** One of those who work the farm: the body, what they carry and how they move. */
export type WorkerView = { body: Group; update(dt: number, hand: Farmhand, load: Goods, camera: Camera, greet: Gesture): void; /** Where the water leaves the can. */ spout(out: Vector3): Vector3; ready(on: boolean): void };
type Tools = { can: Object3D; basket: Object3D; red: Material; fruit: BufferGeometry; loose: Loose };
function createWorker(scene: Object3D, clips: AnimationClip[], tools: Tools, heightAt: (x: number, z: number) => number): WorkerView {
  const body = new Group(), { fruit, loose } = tools;
  body.add(scene);
  let skin: SkinnedMesh | null = null;
  scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skin = o as SkinnedMesh; });
  if (!skin) throw new Error('farmhand.glb has no skinned mesh');
  const mesh = skin as SkinnedMesh;
  mesh.boundingSphere = new Sphere(v(0, 0.5, 0), 1.4);
  const bone = (n: string) => { const b = scene.getObjectByName(`mixamorig${n}`); if (!b) throw new Error(`farmhand.glb has no bone ${n}`); return b; };
  const B = { rh: bone('RightHand'), lh: bone('LeftHand'), ra: bone('RightArm'), la: bone('LeftArm'), rf: bone('RightForeArm'), lf: bone('LeftForeArm') };
  const mixer = new AnimationMixer(scene), acts = {} as Record<Move, AnimationAction>;
  for (const m of ['idle', 'sit', 'walk', 'run', 'plant', 'pick', 'hoe', 'water', 'brow'] as Move[]) {
    const c = clips.find((a) => a.name === m);
    if (!c) throw new Error(`farmhand.glb has no ${m}`);
    acts[m] = mixer.clipAction(c); acts[m].play(); acts[m].setEffectiveWeight(m === 'idle' ? 1 : 0);
  }

  // tools
  const hoe = createHoe(), can = tools.can.clone(), basket = tools.basket.clone(), carried = new InstancedMesh(fruit, tools.red, 14), spuds = new InstancedMesh(loose.potato.geometry, loose.potato.material, 14), bulbs = new InstancedMesh(loose.onion.geometry, loose.onion.material, 14), berries = new InstancedMesh(loose.strawberry.geometry, loose.strawberry.material, 14), heads = new InstancedMesh(loose.lettuce.geometry, loose.lettuce.material, 4), m4 = new Matrix4(), q = new Quaternion(), up = v(0, 1, 0);
  for (const [m, s] of [[carried, 0.08], [spuds, 0.095], [bulbs, 0.088], [berries, BERRY]] as const) for (let i = 0; i < 14; i++) m.setMatrixAt(i, m4.compose(v(((i % 5) - 2) * 0.07, 0.13 + (i % 2) * 0.012, (Math.floor(i / 5) - 1) * 0.08), q.setFromAxisAngle(up, i * 2.1), v(s, s, s)));
  for (let i = 0; i < 4; i++) heads.setMatrixAt(i, m4.compose(v(((i % 2) - 0.5) * 0.17, 0.15, (Math.floor(i / 2) - 0.5) * 0.14), q.setFromAxisAngle(up, i * 2.1), v(HEAD, HEAD, HEAD).multiplyScalar(0.8)));
  const ears = layCobs(loose.corn), roots = layCobs(loose.carrot, CARROT);
  basket.add(carried, spuds, bulbs, berries, heads, ears, roots); basket.scale.setScalar(1.15);
  for (const t of [hoe, can, basket]) { t.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true; }); t.visible = false; body.add(t); }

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
  const gestures = createGestures(body, mixamo(scene));
  let last: Move = 'idle', tip = 0;
  acts.sit.time = Math.random() * acts.sit.getClip().duration; acts.sit.timeScale = 0.8;
  const loops = (m: Move) => m === 'idle' || m === 'sit' || m === 'walk' || m === 'run';
  return {
    body,
    spout: (out) => can.localToWorld(out.set(0, 0.17, -0.268)),
    update(dt, hand, load, camera, greet) {
      const any = total(load) > 0;
      const away = Math.hypot(hand.x - camera.position.x, hand.z - camera.position.z);
      body.visible = !hand.riding && away < SEEN;
      if (!body.visible) return;
      mesh.castShadow = away < SHADOW;
      body.position.set(hand.x, heightAt(hand.x, hand.z), hand.z);
      body.rotation.y = hand.yaw;
      const { move } = hand;
      if (move !== last) { if (!loops(move)) acts[move].time = 0; last = move; }
      for (const m in acts) { const act = acts[m as Move], w = act.getEffectiveWeight(), to = Number(m === move); act.setEffectiveWeight(Math.abs(w - to) < 0.01 ? to : w + (to - w) * Math.min(1, dt * (acts.sit.getEffectiveWeight() > 0 || move === 'sit' ? 5 : 9))); }
      acts.walk.timeScale = WALK / WALK_FITS; acts.run.timeScale = RUN / RUN_FITS;
      if (hand.seconds && !loops(move)) acts[move].timeScale = acts[move].getClip().duration / hand.seconds;
      gestures.undo();
      mixer.update(dt);
      const hauling = any && (move === 'walk' || move === 'run' || move === 'idle');
      if (hauling) for (const [arm, fore, end, side] of [[B.la, B.lf, B.lh, 1], [B.ra, B.rf, B.rh, -1]] as const) { aim(arm, fore, v(side * 0.25, -1, 0.12)); aim(fore, end, v(side * -0.12, 0.02, 1)); }
      gestures.apply(dt, greet, hand.yaw, !any && (move === 'idle' || move === 'brow'), hand.phone);
      body.updateMatrixWorld(true);
      basket.visible = hauling || (any && (move === 'pick' || move === 'sit')); hoe.visible = move === 'hoe'; can.visible = move === 'water';
      if (hauling) { at(B.lh, a); at(B.rh, b); basket.position.set((a.x + b.x) / 2, Math.min(a.y, b.y) - 0.06, Math.max(a.z, b.z) + 0.06); basket.rotation.y = 0; }
      else if (basket.visible) basket.position.set(-0.45, 0, 0.3);
      let high = 0;
      for (const [m, n] of [[spuds, Math.ceil(load.potato / 2.8)], [bulbs, Math.ceil(load.onion / 2.8)], [carried, Math.ceil(load.tomato / 2.8)], [roots, load.carrot], [ears, load.corn], [heads, Math.ceil(load.lettuce / HEADED)], [berries, Math.ceil(load.strawberry / 2.8)]] as const) { pileUp(m, n, high); if (n) high += 0.04; }
      if (hoe.visible) { at(B.rh, a); at(B.lh, b); c.copy(b).sub(a); if (c.length() < 0.05) c.set(0, -0.5, 1); c.normalize().lerp(v(0, -0.75, 0.66), 0.55).normalize(); hoe.position.copy(a).addScaledVector(c, -0.2); hoe.quaternion.setFromUnitVectors(up, c); hoe.rotateY(Math.PI); }
      if (can.visible) { at(B.rh, a); tip += (Number(hand.pouring) - tip) * Math.min(1, dt * 8); can.rotation.set(tip * 0.45, Math.PI, 0, 'YXZ'); can.rotation.set(tip * 0.45, 0, 0); can.position.set(0, 0.135, 0).applyQuaternion(can.quaternion).negate().add(a); can.position.z += 0.158; }
      body.updateMatrixWorld(true);
    },
    ready(on) {
      for (const o of [body, gestures.phone!, carried, spuds, bulbs, berries, heads, ears, roots, hoe, can, basket]) o.visible = on;
      if (on) { carried.count = spuds.count = bulbs.count = berries.count = heads.count = ears.count = roots.count = 1; mesh.castShadow = true; }
    },
  };
}

export async function createCrewView(heightAt: (x: number, z: number) => number, fruit: BufferGeometry, loose: Loose): Promise<CrewView> {
  const loader = new GLTFLoader(), load = (f: string) => loader.loadAsync(`${BASE}${f}.glb`);
  const [man, machine, drill, canFile, basketFile] = await Promise.all([load('farmhand/farmhand'), load('farmhand/tractor'), load('farmhand/seeder'), load('garden/watering-can'), load('garden/basket')]);
  const object = new Group(), size = new Box3().setFromObject(man.scene), scale = TALL / (size.max.y - size.min.y);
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
  const twin: Person = { scene: clone(man.scene), clips: man.animations, scale }, plain = clone(man.scene); // the hunter dresses his copy, so whoever you hire is made from an untouched one
  const tools: Tools = { can: canFile.scene, basket: basketFile.scene, red: tomatoSkin(), fruit, loose }, people = [createWorker(man.scene, man.animations, tools, heightAt)];
  object.add(people[0].body);
  const hire = (tint: [number, number, number]) => {
    const scene = clone(plain);
    scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) { const look = (m.material as MeshStandardNodeMaterial).clone(); look.color.setRGB(...tint); m.material = look; } });
    const w = createWorker(scene, man.animations, tools, heightAt);
    people.push(w); object.add(w.body);
    return w;
  };

  // the tractor
  const tractor = new Group(), part = (n: string) => { const o = machine.scene.getObjectByName(n); if (!o) throw new Error(`tractor.glb has no ${n}`); return o; };
  const wheels = [['rearL', 0.875], ['rearR', 0.875], ['frontL', 0.655], ['frontR', 0.655]].map(([n, r]) => ({ o: part(n as string), r: r as number })), plow = part('plow'), chassis = part('body');
  tractor.add(chassis, ...wheels.map((w) => w.o), plow);
  // the seeder keeps its own colours, and its wheels and discs roll
  const seeder = drill.scene, rolls: { o: Object3D; r: number }[] = [];
  seeder.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true; if (/^wheel_(left|right)$/.test(o.name)) rolls.push({ o, r: 0.44 }); else if (/^disc_\d+$/.test(o.name)) rolls.push({ o, r: 0.2 }); });
  if (rolls.length !== 12) throw new Error(`seeder.glb has ${rolls.length} wheels and discs, not 12`);
  tractor.add(seeder);
  object.add(tractor);

  let lastX = 0, lastZ = 0;

  return {
    object, twin, another: () => ({ scene: clone(plain), clips: man.animations, scale }),
    get people() { return people; },
    hire,
    update(hand, camera) {
      const t = hand.tractor, tx = t.x - camera.position.x, tz = t.z - camera.position.z;
      tractor.visible = tx * tx + tz * tz < 500 * 500;
      if (tractor.visible) {
        const s = Math.sin(t.yaw), k = Math.cos(t.yaw), front = heightAt(t.x + s * 1.56, t.z + k * 1.56), rear = heightAt(t.x - s * 0.87, t.z - k * 0.87);
        tractor.position.set(t.x, (front * 0.87 + rear * 1.56) / 2.43, t.z);
        tractor.rotation.set(Math.atan2(rear - front, 2.43), t.yaw, 0, 'YXZ');
        const went = Math.hypot(t.x - lastX, t.z - lastZ);
        if (went < 2) { const roll = went * Math.sign((t.x - lastX) * s + (t.z - lastZ) * k); for (const w of t.seeding ? [...wheels, ...rolls] : wheels) w.o.rotation.x += roll / w.r; }
        lastX = t.x; lastZ = t.z;
        plow.visible = !t.seeding && !t.hauling; seeder.visible = t.seeding;
        if (seeder.visible) seeder.position.set(0, 0.06 - t.down * 0.08, -SEEDER); else plow.position.set(0, 0.42 - t.down * 0.62, -TOW);
      }
    },
    ready(on) {
      object.traverse((o) => { if ((o as Mesh).isMesh) o.frustumCulled = !on; });
      for (const o of [tractor, plow, seeder]) o.visible = on;
      for (const p of people) p.ready(on);
    },
  };
}

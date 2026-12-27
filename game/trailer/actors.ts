/** The people and props of the trailer. They are the game's own models, posed for the jokes. Only used to film the trailer: nothing in here is in the game. */
import { AnimationMixer, Box3, BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, SkinnedMesh, Sphere, SphereGeometry, Vector3, type AnimationAction, type MeshStandardMaterial, type Object3D } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { float, mx_noise_float, positionLocal, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { COAT, HAT, clothSkin, cut } from '../src/farm/clothes';

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const loader = new GLTFLoader(), load = (f: string) => loader.loadAsync(`/assets/${f}.glb`);
type Act = 'idle' | 'walk' | 'run' | 'hoe' | 'brow' | 'pick';
type Clothes = { coat?: [number, number, number]; hat?: [number, number, number]; tint?: number };

const matte = (root: Object3D, rough = 0.92, tint = 0xffffff) => root.traverse((o) => {
  const m = o as Mesh; if (!m.isMesh) return;
  const old = m.material as MeshStandardMaterial;
  if (old.map) old.map.anisotropy = 8;
  m.material = new MeshStandardNodeMaterial({ map: old.map, color: old.map ? new Color(tint) : old.color, roughness: old.map ? rough : old.roughness, metalness: old.map ? 0 : old.metalness });
  m.castShadow = m.receiveShadow = true;
});

const a = v(0, 0, 0), b = v(0, 0, 0), c = v(0, 0, 0), turn = new Quaternion(), inv = new Quaternion(), all = new Quaternion();
export type Man = Awaited<ReturnType<typeof createMan>>;
let farmhand: ReturnType<typeof load> | null = null;
export async function createMan(dress: Clothes = {}) {
  const file = await (farmhand ??= load('farmhand/farmhand')), scene = clone(file.scene), body = new Group(), size = new Box3().setFromObject(file.scene), scale = 1.8 / (size.max.y - size.min.y);
  matte(scene, 0.92, dress.tint);
  scene.scale.setScalar(scale); scene.position.y = -size.min.y * scale; body.add(scene); body.rotation.order = 'YXZ';
  let skin!: SkinnedMesh;
  scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skin = o as SkinnedMesh; });
  const shapes = [skin];
  for (const [shape, look] of [[COAT, dress.coat], [HAT, dress.hat]] as const) if (look) { const m = new SkinnedMesh(cut(skin, shape), clothSkin(...look)); skin.parent!.add(m); m.position.copy(skin.position); m.quaternion.copy(skin.quaternion); m.scale.copy(skin.scale); m.bind(skin.skeleton, skin.bindMatrix); m.castShadow = m.receiveShadow = true; shapes.push(m); }
  for (const m of shapes) { m.boundingSphere = new Sphere(v(0, 0.5, 0), 3); m.frustumCulled = false; }
  const bone = (n: string) => scene.getObjectByName(`mixamorig${n}`)!, B = {
    hips: bone('Hips'), spine: bone('Spine'), neck: bone('Neck'), head: bone('Head'), la: bone('LeftArm'), lf: bone('LeftForeArm'), lh: bone('LeftHand'), ra: bone('RightArm'), rf: bone('RightForeArm'), rh: bone('RightHand'),
    lu: bone('LeftUpLeg'), ll: bone('LeftLeg'), lt: bone('LeftFoot'), ru: bone('RightUpLeg'), rl: bone('RightLeg'), rt: bone('RightFoot'),
  };
  const mixer = new AnimationMixer(scene), acts = Object.fromEntries(['idle', 'walk', 'run', 'hoe', 'brow', 'pick'].map((n) => { const act = mixer.clipAction(file.animations.find((k) => k.name === n)!); act.play(); act.setEffectiveWeight(Number(n === 'idle')); return [n, act]; })) as Record<Act, AnimationAction>;
  /** Turn a bone so that it points at a way given in his own frame. */
  const aim = (o: Object3D, end: Object3D, x: number, y: number, z: number, k = 1) => {
    o.updateWorldMatrix(true, true); o.getWorldPosition(a); end.getWorldPosition(b);
    c.set(x, y, z).applyQuaternion(body.getWorldQuaternion(all)).normalize();
    turn.setFromUnitVectors(b.sub(a).normalize(), c); if (k < 1) turn.slerp(inv.identity(), 1 - k);
    o.parent!.getWorldQuaternion(inv);
    o.quaternion.premultiply(inv.clone().invert().multiply(turn).multiply(inv));
  };
  /** How twisted bones were before. The mixer leaves a bone alone while its movement holds still, so a twist would add up picture after picture. */
  const twisted = new Map<Object3D, Quaternion>();
  /** Turn a bone about his own up (yaw) and side (nod) axes. */
  const twist = (o: Object3D, yaw: number, nod = 0) => {
    o.parent!.updateWorldMatrix(true, false); o.parent!.getWorldQuaternion(inv); body.getWorldQuaternion(all);
    const t = new Quaternion().setFromAxisAngle(v(0, 1, 0).applyQuaternion(all), yaw).multiply(new Quaternion().setFromAxisAngle(v(1, 0, 0).applyQuaternion(all), nod));
    twisted.set(o, o.quaternion.clone());
    o.quaternion.premultiply(inv.clone().invert().multiply(t).multiply(inv));
  };
  return {
    body, B, aim, twist,
    at(x: number, y: number, z: number, yaw: number) { body.position.set(x, y, z); body.rotation.set(0, yaw, 0); },
    /** Play a movement at this pace, melting into it (at once with `now`). */
    play(dt: number, act: Act, pace = 1, now = false) {
      for (const n in acts) { const w = acts[n as Act].getEffectiveWeight(), to = Number(n === act); acts[n as Act].setEffectiveWeight(now || Math.abs(w - to) < 0.01 ? to : w + (to - w) * Math.min(1, dt * 9)); }
      acts[act].timeScale = pace; for (const [o, was] of twisted) o.quaternion.copy(was); twisted.clear(); mixer.update(dt);
    },
    /** Both arms in the air, waving about. */
    panic(t: number, much = 1) {
      for (const s of [1, -1]) { const w = t * 17 + s; aim(s > 0 ? B.la : B.ra, s > 0 ? B.lf : B.rf, s * (0.55 + 0.35 * Math.sin(w)), 1, 0.25 * Math.cos(w * 0.8), much); aim(s > 0 ? B.lf : B.rf, s > 0 ? B.lh : B.rh, s * 0.7 * Math.sin(w + 1), 1, 0.3, much); }
    },
    /** Holding something out in front with both hands. */
    haul() { for (const [arm, fore, end, s] of [[B.la, B.lf, B.lh, 1], [B.ra, B.rf, B.rh, -1]] as const) { aim(arm, fore, s * 0.25, -1, 0.12); aim(fore, end, s * -0.12, 0.02, 1); } },
    /** Swimming: face down, arms going round, legs kicking. `level` is the top of the water. */
    swim(x: number, level: number, z: number, yaw: number, t: number, fast = 1) {
      const w = t * 7.5 * fast, lean = 1.12 + 0.05 * Math.sin(w), up = 1.42;
      body.rotation.set(lean, yaw, 0.16 * Math.sin(w));
      body.position.set(x - Math.sin(yaw) * Math.sin(lean) * up, level + 0.06 + 0.06 * Math.sin(w * 2) - Math.cos(lean) * up, z - Math.cos(yaw) * Math.sin(lean) * up);
      for (const s of [1, -1]) {
        const k = w + (s > 0 ? 0 : Math.PI);
        aim(s > 0 ? B.la : B.ra, s > 0 ? B.lf : B.rf, s * 0.45, Math.cos(k), -Math.sin(k)); aim(s > 0 ? B.lf : B.rf, s > 0 ? B.lh : B.rh, s * 0.1, Math.cos(k + 0.5), -Math.sin(k + 0.5));
        aim(s > 0 ? B.lu : B.ru, s > 0 ? B.ll : B.rl, s * 0.12, -1, 0.35 * Math.sin(w * 1.6 + s)); aim(s > 0 ? B.ll : B.rl, s > 0 ? B.lt : B.rt, s * 0.05, -1, -0.3 - 0.25 * Math.sin(w * 1.6 + s));
      }
      twist(B.head, 0.12 * Math.sin(w), -0.95);
    },
    /** Sitting astride something, one hand holding on. */
    ride(t: number, wave: number) {
      for (const s of [1, -1]) { aim(s > 0 ? B.lu : B.ru, s > 0 ? B.ll : B.rl, s * 1.15, -0.4, 0.7); aim(s > 0 ? B.ll : B.rl, s > 0 ? B.lt : B.rt, s * 0.02, -1, -0.3); }
      aim(B.ra, B.rf, -0.25, -0.75, 0.75); aim(B.rf, B.rh, 0.25, -0.15, 1);
      aim(B.la, B.lf, 0.25, -0.75, 0.75, 1 - wave); aim(B.lf, B.lh, -0.25, -0.15, 1, 1 - wave);
      if (wave) { aim(B.la, B.lf, 0.6, 0.9, 0.1, wave); aim(B.lf, B.lh, 0.5 * Math.sin(t * 9), 1, 0.1, wave); }
    },
  };
}

/** The store worker with a phone held up. */
export type Clerk = Awaited<ReturnType<typeof createClerk>>;
export async function createClerk() {
  const { scene, animations } = await load('market/clerk'), body = new Group(), mixer = new AnimationMixer(scene);
  matte(scene); body.add(scene); scene.traverse((o) => { o.frustumCulled = false; });
  mixer.clipAction(animations.find((k) => k.name === 'idle')!).play();
  const phone = new Group(), dark = new MeshStandardNodeMaterial({ color: 0x101114, roughness: 0.35 }), glow = new MeshBasicNodeMaterial({ color: 0x9fc4e6 }), lens = new MeshBasicNodeMaterial({ color: 0xff2a1a });
  phone.add(new Mesh(new BoxGeometry(0.085, 0.17, 0.012), dark)); const face = new Mesh(new PlaneGeometry(0.076, 0.155).rotateY(Math.PI), glow); face.position.z = -0.0075; phone.add(face);
  const light = new Mesh(new SphereGeometry(0.006, 8, 6), lens); light.position.set(0.026, 0.068, 0.007); phone.add(light);
  const eye = new Mesh(new CylinderGeometry(0.011, 0.011, 0.006, 14).rotateX(Math.PI / 2), new MeshStandardNodeMaterial({ color: 0x33363d, roughness: 0.2, metalness: 0.6 })); eye.position.set(-0.022, 0.06, 0.008); phone.add(eye);
  phone.traverse((o) => { o.castShadow = true; }); body.add(phone);
  const bone = (n: string) => scene.getObjectByName(n)!, B = { ua: [bone('UpperArmL'), bone('UpperArmR')], fa: [bone('ForearmL'), bone('ForearmR')], head: bone('Head') };
  // his forearms have no hand bones, and rest bent: find the far end of each from the skin that moves with it
  let skin!: SkinnedMesh; scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skin = o as SkinnedMesh; });
  scene.updateMatrixWorld(true);
  const hands = B.fa.map((arm) => {
    const k = skin.skeleton.bones.indexOf(arm as (typeof skin.skeleton.bones)[number]), at = skin.geometry.getAttribute('position'), si = skin.geometry.getAttribute('skinIndex'), sw = skin.geometry.getAttribute('skinWeight'), found: Vector3[] = [];
    for (let i = 0; i < at.count; i++) for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === k && sw.getComponent(i, j) > 0.7) found.push(v(at.getX(i), at.getY(i), at.getZ(i)).applyMatrix4(skin.skeleton.boneInverses[k]));
    found.sort((m, n) => n.length() - m.length()); const far = found.slice(0, Math.max(1, Math.floor(found.length * 0.2))); return far.reduce((s, f) => s.add(f), v(0, 0, 0)).divideScalar(far.length);
  });
  /** He films with his right hand and leaves the left one in his pocket. */
  const RIGHT = 1, p = v(0, 0, 0), e = v(0, 0, 0), way = v(0, 0, 0);
  /** Point a bone whose rest pose hangs down. */
  const point = (o: Object3D, from: Vector3, x: number, y: number, z: number) => {
    o.updateWorldMatrix(true, true); way.set(x, y, z).applyQuaternion(body.quaternion).normalize(); turn.setFromUnitVectors(from, way); o.parent!.getWorldQuaternion(inv); o.quaternion.premultiply(inv.clone().invert().multiply(turn).multiply(inv));
  };
  return {
    body, phone, B,
    at(x: number, y: number, z: number, yaw: number) { body.position.set(x, y, z); body.rotation.set(0, yaw, 0); },
    /** Breathing, and with the phone up to film (0 to 1). */
    film(dt: number, t: number, up: number) {
      mixer.update(dt); body.updateMatrixWorld(true);
      B.ua.forEach((arm, i) => { if (i !== RIGHT) return; arm.getWorldPosition(p); B.fa[i].getWorldPosition(e); point(arm, e.sub(p).normalize(), (i ? -1 : 1) * 0.12, -0.75 + 0.5 * up, 0.25 + 0.55 * up); });
      body.updateMatrixWorld(true);
      const y = 1.5 + 0.004 * Math.sin(t * 5), target = v(-0.12, y - 0.02, 0.44);
      B.fa.forEach((arm, i) => { if (i !== RIGHT) return; arm.getWorldPosition(p); body.worldToLocal(p); const to = target.clone().add(v((i ? -1 : 1) * 0.05, -0.05, 0)).sub(p).normalize();
        const rest = arm.localToWorld(hands[i].clone()).sub(arm.getWorldPosition(v(0, 0, 0))).normalize(); point(arm, rest, to.x, to.y * up - (1 - up), to.z); });
      phone.visible = up > 0.3; phone.position.copy(target); phone.rotation.set(0.05 * Math.sin(t * 3), 0.03 * Math.sin(t * 2.1), 0);
    },
  };
}

export async function createBasket() {
  const { scene } = await load('garden/basket'); matte(scene, 0.9); scene.scale.setScalar(1.15);
  const red = new InstancedMesh(new SphereGeometry(0.052, 14, 10), new MeshStandardNodeMaterial({ color: 0xb3261a, roughness: 0.4 }), 26), m = new Matrix4();
  for (let i = 0; i < 26; i++) { const k = i * 2.4, r = 0.165 * Math.sqrt((i % 13) / 13); red.setMatrixAt(i, m.makeTranslation(Math.cos(k) * r * 1.15, 0.13 + (i > 12 ? 0.055 : 0) + (i % 3) * 0.008, Math.sin(k) * r * 0.85)); }
  red.castShadow = red.receiveShadow = true; scene.add(red);
  return scene;
}

/** The boat, with a wake behind it. Its nose is toward +z. */
export async function createBoat(bytes: ArrayBuffer) {
  const { scene } = await loader.parseAsync(bytes, ''), body = new Group(); matte(scene, 0.6); body.add(scene); body.rotation.order = 'YXZ';
  const wet = uniform(0), strength = uniform(1), foam = new MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: DoubleSide });
  const along = uv().y, side = uv().x.sub(0.5).abs().mul(2), edge = smoothstep(0.45, 0.95, side).mul(smoothstep(1, 0.93, side)), mid = smoothstep(0.35, 0, side).mul(smoothstep(0.45, 1, along)), n = mx_noise_float(vec3(positionLocal.x.mul(3.4), positionLocal.z.mul(2.2).add(wet.mul(3)), wet.mul(0.5))).mul(0.5).add(0.5);
  foam.opacityNode = edge.mul(0.55).add(mid.mul(0.8)).mul(smoothstep(0.25, 0.7, n)).mul(smoothstep(0, 0.6, along)).mul(strength).mul(float(0.9));
  const shape = new PlaneGeometry(1, 11, 24, 40).rotateX(-Math.PI / 2), p = shape.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setXYZ(i, p.getX(i) * (1.3 + (z + 5.5) * 0.42), 0, -z - 5.5 - 1.6); }
  // the plane's near end (its uv y of 1) sits at the stern
  const wake = new Mesh(shape, foam); wake.renderOrder = 20; wake.frustumCulled = false;
  return {
    body, wake, propeller: scene.getObjectByName('propeller'),
    at(x: number, level: number, z: number, yaw: number, t: number, speed: number) {
      body.position.set(x, level - 0.13 + 0.03 * Math.sin(t * 3.1), z); body.rotation.set(-0.02 - speed * 0.018 + 0.015 * Math.sin(t * 2.3), yaw, 0.03 * Math.sin(t * 1.9));
      wake.position.set(x, level + 0.035, z); wake.rotation.y = yaw; wet.value = t; strength.value = Math.min(1, speed / 3);
    },
  };
}

/** Drops of water thrown up round a swimmer. */
export function createSplash() {
  const N = 420, mesh = new InstancedMesh(new SphereGeometry(1, 6, 5), new MeshStandardNodeMaterial({ color: 0xf2f8ff, roughness: 0.2, emissive: 0x8fa3b0, emissiveIntensity: 0.35 }), N), m = new Matrix4(), some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1, q = new Quaternion(), s = v(1, 1, 1);
  mesh.frustumCulled = false;
  const ring = uniform(0), foam = new MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), far = uv().sub(0.5).length().mul(2);
  foam.opacityNode = smoothstep(1, 0.35, far).mul(smoothstep(0.42, 0.75, mx_noise_float(vec3(positionLocal.x.mul(3), positionLocal.z.mul(3), ring.mul(1.8))).mul(0.5).add(0.5))).mul(0.8);
  const disc = new Mesh(new PlaneGeometry(3, 3).rotateX(-Math.PI / 2), foam), object = new Group(); disc.renderOrder = 21; disc.frustumCulled = false; object.add(mesh, disc);
  return {
    object,
    update(x: number, level: number, z: number, yaw: number, t: number, much = 1) {
      disc.position.set(x - Math.sin(yaw) * 0.5, level + 0.04, z - Math.cos(yaw) * 0.5); ring.value = t;
      for (let i = 0; i < N; i++) {
        const life = 0.6 + some(i) * 0.35, k = t / life + some(i + 500), n = Math.floor(k), f = k - n, r = (j: number) => some(i * 7 + n * 13 + j), hand = r(1) < 0.5 ? 1 : -1, back = r(2) < 0.45, h = (back ? 2.6 : 3) * (0.35 + r(3) * 0.75) * much, T = f * life;
        const lx = hand * (back ? 0.12 : 0.45) + (r(4) - 0.5) * 1.7 * T, lz = (back ? -1.15 : 0.35) + (r(5) - 0.6) * 1.9 * T, y = h * T - 4.9 * T * T, d = y < 0 ? 0 : 0.004 + r(6) ** 2 * 0.013;
        m.compose(v(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, level + y, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz), q, s.set(d, d * 1.25, d)); mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

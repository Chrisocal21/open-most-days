/**
 * Draws the deer: Chris's own model from Least Concern, with its walking and running movements. Grazing, looking up, lying down
 * and the raised white tail are bent into the bones here. The stride blending is from Least Concern's enemies/animalModels.ts.
 */
import { AnimationMixer, Box3, type BufferGeometry, FrontSide, Group, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type AnimationAction, type AnimationClip, type Camera, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Tier } from '../land';
import { AWAKE, RUNNING, WALKING, type Deer } from './herds';

const LENGTH = 1.7; // nose to tail of a grown doe (m)
/** Ground speed at which each movement, at its own pace, keeps the feet planted (m/s). */
const WALK_FITS = 1.7, RUN_FITS = 7.6;
/** Bones we bend, nose-down positive: standing, eating, and lying with the legs folded (radians). */
const EAT: Record<string, number> = { neck_01: 1.7, neck1: 0.5, neck2: 0.15, head: -1.35 };
const LIE: Record<string, number> = {
  'frontUprR': -0.9, 'frontLwrR': 2.3, 'frontHorselinkR': 0.2, 'frontUprL': -0.8, 'frontLwrL': 2.35, 'frontHorselinkL': 0.2,
  'rearLegR_01': -0.95, 'rearLwrR': 1.35, 'rearHorselinkR': -1.75, 'rearLegL_01': -0.95, 'rearLwrL': 1.35, 'rearHorselinkL': -1.75,
};
const FLAG: Record<string, number> = { tail3: 1.7, tail4: 0.35 };
/** How far the body drops when it lies down (m, grown doe). */
const DROP = 0.55;

type Bent = { bone: Object3D; name: string; axis: Vector3; base: Quaternion };
type Body = { root: Group; tilt: Group; mesh: SkinnedMesh; mixer: AnimationMixer; walk: AnimationAction; run: AnimationAction; bent: Bent[]; cycle: number; eat: number; flag: number; look: number; pitch: number; shown: boolean };

export type DeerView = {
  object: Group;
  update(dt: number, camera: Camera): void;
  /** Show one whatever the camera sees, so its shaders are ready before the first real one appears. */
  ready(on: boolean): void;
};

/** The antlers are the part of the head above `high` that joins the skull no lower than `low` (the model's own units). */
const ANTLERS = { high: 0.335, low: 0.289 };
/** A doe's copy of the model: each antler is folded down into the point it grows from. */
export function doe(buck: BufferGeometry): BufferGeometry {
  const g = buck.clone(), p = g.getAttribute('position'), index = g.getIndex()!, spot = new Map<string, number>(), same: number[] = [], next = new Map<number, Set<number>>();
  for (let v = 0; v < p.count; v++) { // corners in one place are one point, though the texture splits them
    const k = `${p.getX(v).toFixed(5)},${p.getY(v).toFixed(5)},${p.getZ(v).toFixed(5)}`;
    if (!spot.has(k)) { spot.set(k, v); next.set(v, new Set()); }
    same.push(spot.get(k)!);
  }
  for (let i = 0; i < index.count; i += 3) for (let a = 0; a < 3; a++) {
    const u = same[index.getX(i + a)], w = same[index.getX(i + ((a + 1) % 3))];
    next.get(u)!.add(w); next.get(w)!.add(u);
  }
  const root = new Map<number, Vector3>();
  for (const v of next.keys()) if (p.getY(v) > ANTLERS.high && !root.has(v)) {
    const base = new Vector3(), part = [v], ring = new Set<number>();
    root.set(v, base);
    for (let i = 0; i < part.length; i++) for (const w of next.get(part[i])!) {
      if (p.getY(w) <= ANTLERS.low) ring.add(w);
      else if (!root.has(w)) { root.set(w, base); part.push(w); }
    }
    for (const w of ring) base.add(new Vector3(p.getX(w), p.getY(w), p.getZ(w)));
    base.divideScalar(ring.size || 1);
  }
  for (let v = 0; v < p.count; v++) { const b = root.get(same[v]); if (b) p.setXYZ(v, b.x, b.y, b.z); }
  p.needsUpdate = true;
  return g;
}

const X = new Vector3(1, 0, 0), q = new Quaternion(), toward = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k);

export async function createDeer(deer: readonly Deer[], heightAt: (x: number, z: number) => number, tier: Tier): Promise<DeerView> {
  const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/animals/deer.glb`);
  const clip = (name: RegExp): AnimationClip => { const c = gltf.animations.find((a) => name.test(a.name)); if (!c) throw new Error(`deer.glb has no ${name}`); return c; };
  const walk = clip(/walk/i), run = clip(/run/i), size = new Box3().setFromObject(gltf.scene), scale = LENGTH / (size.max.z - size.min.z);
  const material = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.95, side: FrontSide }), object = new Group();
  material.name = 'deer';
  object.name = 'deer';
  let bare: BufferGeometry | null = null;
  const shadows = tier === 'low' ? 70 : 130;

  const bodies = deer.map((d, i): Body => {
    const model = clone(gltf.scene), root = new Group(), tilt = new Group();
    model.scale.setScalar(scale * d.size);
    model.position.y = -size.min.y * scale * d.size;
    tilt.add(model);
    root.add(tilt);
    let mesh: SkinnedMesh | null = null;
    root.updateMatrixWorld(true);
    const bent: Bent[] = [];
    model.traverse((o) => {
      if ((o as SkinnedMesh).isSkinnedMesh) mesh = o as SkinnedMesh;
      if (o.name in EAT || o.name in LIE || o.name in FLAG) {
        // nodding is a turn about the deer's own left-right axis, whichever way the bone lies
        const axis = X.clone().applyQuaternion(o.parent!.getWorldQuaternion(new Quaternion()).invert()).normalize();
        bent.push({ bone: o, name: o.name, axis, base: o.quaternion.clone() });
      }
    });
    if (!mesh) throw new Error('deer.glb has no skinned mesh');
    const m = mesh as SkinnedMesh;
    material.map ??= (m.material as MeshStandardMaterial).map;
    m.material = material;
    if (!d.buck) m.geometry = bare ??= doe(m.geometry);
    m.receiveShadow = true;
    m.boundingSphere = new Sphere(new Vector3(), 1); // never smaller than the deer, whatever its pose
    root.visible = false;
    object.add(root);
    const mixer = new AnimationMixer(model), play = (c: AnimationClip) => { const a = mixer.clipAction(c); a.play(); a.paused = true; a.setEffectiveWeight(0); return a; };
    return { root, tilt, mesh: m, mixer, walk: play(walk), run: play(run), bent, cycle: (i * 0.37) % 1, eat: 0, flag: 0, look: i * 7.3, pitch: 0, shown: false };
  });
  const missing = [...Object.keys(EAT), ...Object.keys(LIE), ...Object.keys(FLAG)].filter((n) => !bodies[0].bent.some((b) => b.name === n));
  if (missing.length) throw new Error(`deer.glb has no bones ${missing.join(', ')}`);

  const pose = (b: Body, d: Deer, dt: number) => {
    b.look += dt;
    const s = d.speed / d.size, x = Math.min(1, Math.max(0, (s - WALKING * 1.5) / (RUNNING * 0.55))), gallop = x * x * (3 - 2 * x), going = Math.min(1, s / (WALKING * 0.6));
    b.cycle = (b.cycle + (((1 - gallop) * s) / (WALK_FITS * walk.duration) + (gallop * s) / (RUN_FITS * run.duration)) * dt) % 1;
    b.walk.time = b.cycle * walk.duration;
    b.run.time = b.cycle * run.duration;
    b.walk.setEffectiveWeight(going * (1 - gallop));
    b.run.setEffectiveWeight(going * gallop);
    b.eat = toward(b.eat, d.graze && d.speed < 0.2 ? 1 : 0, dt * 2.6);
    b.flag = toward(b.flag, d.state === 'flee' ? 1 : 0, dt * 9);
    for (const k of b.bent) k.bone.quaternion.copy(k.base);
    b.mixer.update(0);
    const lie = d.down * d.down * (3 - 2 * d.down), idle = 1 - going, nibble = Math.sin(b.look * 5) * 0.05 * b.eat, about = Math.sin(b.look * 0.6) * 0.07 * idle * (1 - b.eat);
    for (const k of b.bent) {
      k.base.copy(k.bone.quaternion);
      const n = k.name, a = (EAT[n] ?? 0) * b.eat + (LIE[n] ?? 0) * lie + (FLAG[n] ?? 0) * b.flag + (n === 'neck1' ? about : 0) + (n === 'head' ? nibble + about : 0);
      if (Math.abs(a) > 1e-3) k.bone.quaternion.premultiply(q.setFromAxisAngle(k.axis, a));
    }
    // stand along the slope
    const f = 0.6, sx = Math.sin(d.yaw) * f, cz = Math.cos(d.yaw) * f;
    b.pitch = toward(b.pitch, Math.atan2(heightAt(d.x + sx, d.z + cz) - heightAt(d.x - sx, d.z - cz), 2 * f), dt * 6);
    b.tilt.rotation.x = 0.07 * b.eat - Math.max(-0.5, Math.min(0.5, b.pitch));
    b.tilt.position.y = -DROP * d.size * lie;
  };

  return {
    object,
    update(dt, camera) {
      deer.forEach((d, i) => {
        const b = bodies[i], away = Math.hypot(d.x - camera.position.x, d.z - camera.position.z);
        b.root.visible = away < AWAKE;
        if (!b.root.visible) { b.shown = false; return; }
        b.root.position.set(d.x, d.y, d.z);
        b.root.rotation.y = d.yaw;
        b.mesh.castShadow = away < shadows;
        pose(b, d, b.shown ? dt : 10); // just come into sight: straight into its pose
        b.shown = true;
      });
    },
    ready(on) {
      const b = bodies[0];
      b.mesh.frustumCulled = !on;
      if (on) { b.root.visible = true; b.mesh.castShadow = true; }
    },
  };
}

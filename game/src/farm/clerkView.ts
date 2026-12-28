/** Draws somebody who works at a post, like the store worker, the butcher or the smoker: they breathe, turn to whoever comes in, and talk. Chris's own models, made with Meshy. No rules in here. */
import { AnimationMixer, Group, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type Camera, type MeshStandardMaterial, type SkinnedMesh } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createGestures } from './gestures';
import { NONE, type Gesture } from './greet';

/** Beyond these he is not drawn, has no shadow, and stands still; nearer than the last he looks at you (m). */
const SEEN = 200, SHADOW = 45, STILL = 60, NOTICES = 7;
/** Each model stands with its head turned this far to its left. */
const TURNED = { clerk: 0.36, butcher: 0.3, smoker: 0 };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k), limit = (v: number, m: number) => Math.max(-m, Math.min(m, v));
export type PersonView = { object: Group; /** `moves`: where they are and what they are doing, for somebody who leaves their post. */ update(dt: number, here: boolean, talking: boolean, camera: Camera, moves?: { x: number; y: number; z: number; yaw: number; walking: boolean; working: boolean }, greet?: Gesture): void; ready(on: boolean): void };

/** `yaw` is the way they face when nobody is about. */
export async function createPersonView(who: keyof typeof TURNED, at: Vector3, home = 0): Promise<PersonView> {
  const { scene, animations } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/market/${who}.glb`), object = new Group();
  object.name = who; object.add(scene);
  object.position.copy(at);
  let found: SkinnedMesh | null = null;
  scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) found = o as SkinnedMesh; });
  const head = scene.getObjectByName('Head');
  if (!found || !head) throw new Error(`${who}.glb has no skinned mesh or no head`);
  const mesh = found as SkinnedMesh, { map } = mesh.material as MeshStandardMaterial;
  if (map) map.anisotropy = 4;
  mesh.material = new MeshStandardNodeMaterial({ map, roughness: 0.92, metalness: 0 });
  mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 1.3);
  const mixer = new AnimationMixer(scene), act = (n: string) => { const c = animations.find((a) => a.name === n); if (!c) throw new Error(`${who}.glb has no ${n}`); const a = mixer.clipAction(c); a.play(); return a; };
  const idle = act('idle'), talk = act('talk'), up = new Vector3(), q = new Quaternion();
  idle.timeScale = 0.6; talk.setEffectiveWeight(0);
  let yaw = home, look = 0, speaks = 0, time = 0, step = 0, busy = 0, stride = 0;
  const bone = (n: string) => scene.getObjectByName(n), LIMBS = (['L', 'R'] as const).map((s, i) => ({ thigh: bone(`Thigh${s}`), shin: bone(`Shin${s}`), upper: bone(`UpperArm${s}`), fore: bone(`Forearm${s}`), half: i * Math.PI })), side = new Vector3();
  /** How the animation last left each limb. It only writes a bone when that changes, so our bends come off again before it runs, or they pile up. */
  const limbs = LIMBS.flatMap((l) => [l.thigh, l.shin, l.upper, l.fore]).filter((b) => !!b), rest = limbs.map((b) => b.quaternion.clone());
  const gestures = createGestures(object, { head }, true);
  /** Swing a bone forward by `a`, about the line across the body, whatever way its own axes lie. */
  const swing = (b: ReturnType<typeof bone>, a: number) => { if (!b || Math.abs(a) < 1e-3) return; b.parent!.updateWorldMatrix(true, false); side.set(1, 0, 0).applyQuaternion(object.quaternion).applyQuaternion(b.parent!.getWorldQuaternion(q).invert()).normalize(); b.quaternion.premultiply(q.setFromAxisAngle(side, -a)); };

  return {
    object,
    update(dt, here, talking, camera, moves, greet = NONE) {
      if (moves) object.position.set(moves.x, moves.y, moves.z);
      const { x, z } = object.position, dx = camera.position.x - x, dz = camera.position.z - z, away = Math.hypot(dx, dz);
      object.visible = here && away < SEEN;
      if (!object.visible) return;
      mesh.castShadow = away < SHADOW;
      if (away > STILL) return;
      time += dt;
      const does = moves && (moves.walking || moves.working), meets = !does && greet.at, sees = !does && !meets && away < NOTICES && away > 0.3, to = does ? moves.yaw : meets ? Math.atan2(meets.x - x, meets.z - z) : sees ? Math.atan2(dx, dz) : (moves?.yaw ?? home) + Math.sin(time * 0.13) * 0.25;
      // his head turns first, and his body follows once you are off to one side
      const off = wrap(to - yaw);
      if (Math.abs(off) > (sees || meets ? 0.45 : 0.3)) yaw = wrap(yaw + limit(off, (does ? 8 : 1.6) * dt));
      look = toward(look, limit(wrap(to - yaw), 0.9) + (sees || meets ? 0 : Math.sin(time * 0.31) * 0.3), dt * 4);
      speaks = toward(speaks, Number(talking || greet.speaks), dt * 5);
      idle.setEffectiveWeight(1 - speaks); talk.setEffectiveWeight(speaks);
      object.rotation.y = yaw;
      gestures.undo();
      limbs.forEach((b, i) => b.quaternion.copy(rest[i]));
      mixer.update(dt);
      limbs.forEach((b, i) => rest[i].copy(b.quaternion));
      // his legs and arms, over the way he stands: there is no recording of him walking or cooking
      stride = toward(stride, Number(!!moves?.walking), dt * 7); busy = toward(busy, Number(!!moves?.working), dt * 6); if (stride > 0.01) step += dt * 6.2;
      if (stride > 0.01 || busy > 0.01) for (const l of LIMBS) {
        const s = Math.sin(step + l.half);
        swing(l.thigh, s * 0.42 * stride); swing(l.shin, -Math.max(0, Math.cos(step + l.half)) * 0.7 * stride);
        swing(l.upper, -s * 0.35 * stride + (0.55 + Math.sin(time * 5 + l.half) * 0.12) * busy); swing(l.fore, 0.2 * stride + (0.75 + Math.sin(time * 5 + l.half) * 0.2) * busy);
      }
      gestures.apply(dt, greet, yaw, false);
      head.parent!.updateWorldMatrix(true, false);
      up.set(0, 1, 0).applyQuaternion(head.parent!.getWorldQuaternion(q).invert()).normalize();
      head.quaternion.premultiply(q.setFromAxisAngle(up, look - TURNED[who]));
    },
    ready(on) { if (on) object.visible = mesh.castShadow = true; mesh.frustumCulled = !on; },
  };
}

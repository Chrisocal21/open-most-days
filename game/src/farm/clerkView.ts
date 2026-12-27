/** Draws somebody who works at a post, like the store worker, the butcher or the smoker: they breathe, turn to whoever comes in, and talk. Chris's own models, made with Meshy. No rules in here. */
import { AnimationMixer, Group, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type Camera, type MeshStandardMaterial, type SkinnedMesh } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Beyond these he is not drawn, has no shadow, and stands still; nearer than the last he looks at you (m). */
const SEEN = 200, SHADOW = 45, STILL = 60, NOTICES = 7;
/** Each model stands with its head turned this far to its left. */
const TURNED = { clerk: 0.36, butcher: 0.3, smoker: 0 };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k), limit = (v: number, m: number) => Math.max(-m, Math.min(m, v));
export type PersonView = { object: Group; update(dt: number, here: boolean, talking: boolean, camera: Camera): void; ready(on: boolean): void };

/** `yaw` is the way they face when nobody is about. */
export async function createPersonView(who: keyof typeof TURNED, at: Vector3, home = 0): Promise<PersonView> {
  const { scene, animations } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/market/${who}.glb`), object = new Group();
  object.name = who; object.add(scene);
  const { x, z } = at;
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
  let yaw = home, look = 0, speaks = 0, time = 0;

  return {
    object,
    update(dt, here, talking, camera) {
      const dx = camera.position.x - x, dz = camera.position.z - z, away = Math.hypot(dx, dz);
      object.visible = here && away < SEEN;
      if (!object.visible) return;
      mesh.castShadow = away < SHADOW;
      if (away > STILL) return;
      time += dt;
      const sees = away < NOTICES && away > 0.3, to = sees ? Math.atan2(dx, dz) : home + Math.sin(time * 0.13) * 0.25;
      // his head turns first, and his body follows once you are off to one side
      const off = wrap(to - yaw);
      if (Math.abs(off) > (sees ? 0.45 : 0.3)) yaw = wrap(yaw + limit(off, 1.6 * dt));
      look = toward(look, limit(wrap(to - yaw), 0.9) + (sees ? 0 : Math.sin(time * 0.31) * 0.3), dt * 4);
      speaks = toward(speaks, Number(talking), dt * 5);
      idle.setEffectiveWeight(1 - speaks); talk.setEffectiveWeight(speaks);
      object.rotation.y = yaw;
      mixer.update(dt);
      head.parent!.updateWorldMatrix(true, false);
      up.set(0, 1, 0).applyQuaternion(head.parent!.getWorldQuaternion(q).invert()).normalize();
      head.quaternion.premultiply(q.setFromAxisAngle(up, look - TURNED[who]));
    },
    ready(on) { if (on) object.visible = mesh.castShadow = true; mesh.frustumCulled = !on; },
  };
}

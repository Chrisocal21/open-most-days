/** Draws a hired fisher: the body, the rod, the line and the bobber, the fish on it, and the basket with the catch. No rules in here. The rod and the fish are the ones you use. */
import { AnimationMixer, BufferAttribute, BufferGeometry, CylinderGeometry, Group, Line, LineBasicNodeMaterial, Mesh, MeshStandardNodeMaterial, Quaternion, SkinnedMesh, SphereGeometry, Sphere, Vector3, type AnimationAction, type Camera, type Object3D } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { caught, stacked } from './fishers';
import type { Fisher, FisherMove } from './fisher';
import { createGestures, mixamo } from './gestures';
import type { Gesture } from './greet';
import type { Person } from './hunterView';
import { FISH, type FishId } from './kitchen';
import type { Foods3D } from './kitchenView';
import type { Meats } from './meatView';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const SEEN = 260, SHADOW = 60, WALK_FITS = 1.5, RUN_FITS = 4.2, ROD = 2.7, POINTS = 16;
/** How long each fish is (m), and how many fish and trays show in the basket. */
const LONG: Record<FishId, number> = { bluegill: 0.24, pike: 0.55 }, SHOW = 6, STACK = 4;
export type FisherView = { object: Group; update(dt: number, who: Fisher, camera: Camera, greet: Gesture): void };

export async function createFisherView(ground: { heightAt(x: number, z: number): number; levelAt(x: number, z: number): number }, { scene, clips }: Person, tint: [number, number, number], fish: Foods3D['fish'], meats: Meats): Promise<FisherView> {
  const loader = new GLTFLoader(), load = (f: string) => loader.loadAsync(`${import.meta.env.BASE_URL}assets/${f}.glb`).then((g) => g.scene), [pole, basket] = await Promise.all([load('fishing/rod'), load('garden/basket')]);
  const object = new Group(), body = new Group(), rod = new Group();
  object.name = 'fisher'; object.add(body); body.add(scene, rod, basket);
  const skin = scene.getObjectByProperty('isSkinnedMesh', true) as SkinnedMesh, look = (skin.material as MeshStandardNodeMaterial).clone();
  look.color.setRGB(...tint); skin.material = look; skin.boundingSphere = new Sphere(v(0, 0.5, 0), 1.4); skin.receiveShadow = true;
  pole.scale.setScalar(ROD); pole.rotation.y = -Math.PI / 2; rod.add(pole); basket.scale.setScalar(1.15);

  type Act = 'idle' | 'sit' | 'walk' | 'run' | 'plant' | 'brow';
  const plays: Record<FisherMove, Act> = { idle: 'idle', sit: 'sit', walk: 'walk', run: 'run', fish: 'idle', cut: 'idle', set: 'plant', brow: 'brow' }, mixer = new AnimationMixer(scene), acts = {} as Record<Act, AnimationAction>;
  for (const m of ['idle', 'sit', 'walk', 'run', 'plant', 'brow'] as Act[]) { acts[m] = mixer.clipAction(clips.find((c) => c.name === m)!); acts[m].play(); acts[m].setEffectiveWeight(Number(m === 'idle')); }

  // the catch: fish across the basket, or a stack of trays
  const put = (kind: { geometry: BufferGeometry; material: Mesh['material'] }, into: Object3D) => { const m = new Mesh(kind.geometry, kind.material); m.castShadow = true; into.add(m); return m; };
  const laid = Array.from({ length: SHOW }, (_, i) => Object.fromEntries(FISH.map((f) => { const m = put(fish[f], basket); m.scale.setScalar(LONG[f]); m.position.set(((i % 3) - 1) * 0.09, 0.16 + Math.floor(i / 3) * 0.045, ((i % 2) - 0.5) * 0.06); m.rotation.y = (i % 2) * Math.PI + (i - 2.5) * 0.16; return [f, m]; })) as Record<FishId, Mesh>);
  const trays = Array.from({ length: STACK }, (_, i) => { const m = put(meats.bluegillfillet, basket); m.position.y = 0.14 + i * 0.05; return m; });
  const hung = Object.fromEntries(FISH.map((f) => { const m = put(fish[f], object); m.scale.setScalar(LONG[f] * 1.1); m.rotation.z = Math.PI / 2; return [f, m]; })) as Record<FishId, Mesh>;

  const paint = (c: number) => new MeshStandardNodeMaterial({ color: c, roughness: 0.5 }), red = paint(0xc23a2c), bobber = new Group();
  bobber.add(new Mesh(new SphereGeometry(0.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), red), new Mesh(new SphereGeometry(0.1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint(0xefece4)), new Mesh(new CylinderGeometry(0.013, 0.013, 0.13, 6).translate(0, 0.14, 0), red));
  const spots = new Float32Array(POINTS * 3), shape = new BufferGeometry(); shape.setAttribute('position', new BufferAttribute(spots, 3));
  const line = new Line(shape, new LineBasicNodeMaterial({ color: 0xe8e8e0, transparent: true, opacity: 0.7 })); line.frustumCulled = false;
  object.add(bobber, line);
  for (const o of [rod, basket]) o.traverse((c) => { if ((c as Mesh).isMesh) c.castShadow = c.receiveShadow = true; });

  const limbs = mixamo(scene), [ra, rf, rh, la, lf, lh] = limbs.arms!, gestures = createGestures(body, limbs);
  const a = v(0, 0, 0), b = v(0, 0, 0), c = v(0, 0, 0), tip = v(0, 0, 0), end = v(0, 0, 0), turn = new Quaternion(), inv = new Quaternion();
  /** Turn a bone so that it points at `way`, given in their own frame. */
  const aim = (o: Object3D, to: Object3D, x: number, y: number, z: number) => {
    o.updateWorldMatrix(true, true); o.getWorldPosition(a); to.getWorldPosition(b);
    turn.setFromUnitVectors(b.sub(a).normalize(), c.set(x, y, z).applyQuaternion(body.quaternion).normalize());
    o.parent!.getWorldQuaternion(inv); o.quaternion.premultiply(inv.clone().invert().multiply(turn).multiply(inv));
  };
  const at = (o: Object3D, out: Vector3) => body.worldToLocal(o.getWorldPosition(out));
  let saw = 0, lean = 0.9;

  return {
    object,
    update(dt, who, camera, greet) {
      const away = Math.hypot(who.x - camera.position.x, who.z - camera.position.z), { move, work, line: phase } = who;
      if (!(object.visible = away < SEEN)) return;
      skin.castShadow = away < SHADOW;
      body.position.set(who.x, ground.heightAt(who.x, who.z), who.z); body.rotation.y = who.yaw;
      for (const m in acts) { const w = acts[m as Act].getEffectiveWeight(), to = Number(m === plays[move]); acts[m as Act].setEffectiveWeight(Math.abs(w - to) < 0.01 ? to : w + (to - w) * Math.min(1, dt * (acts.sit.getEffectiveWeight() > 0 || move === 'sit' ? 5 : 9))); }
      acts.walk.timeScale = who.speed / WALK_FITS || 1; acts.run.timeScale = who.speed / RUN_FITS || 1;
      gestures.undo(); mixer.update(dt);
      const n = caught(work), k = stacked(work), full = n + k > 0, angling = move === 'fish', carries = full && (move === 'walk' || move === 'run'), out = angling && phase !== 'in' && phase !== 'show', u = Math.min(1, who.t / who.lasts);
      if (carries) for (const [arm, fore, hand, side] of [[la, lf, lh, 1], [ra, rf, rh, -1]] as const) { aim(arm, fore, side * 0.25, -1, 0.12); aim(fore, hand, side * -0.12, 0.02, 1); }
      if (move === 'cut') { const s = Math.sin((saw += dt) * 7) * 0.22; aim(la, lf, 0.25, -0.95, 0.35); aim(lf, lh, -0.3, -0.12, 0.95); aim(ra, rf, -0.25, -0.95, 0.3 + s); aim(rf, rh, 0.3, -0.15, 0.9); }
      // the rod: back over the shoulder and out for a cast, low while waiting, up and pulling with a fish on
      const to = phase === 'cast' ? (u < 0.45 ? -0.55 : 0.95) : phase === 'reel' ? 0.42 + Math.sin(who.t * 2.6) * 0.14 : phase === 'show' ? 0.25 : 0.95;
      lean += (to - lean) * Math.min(1, dt * (phase === 'cast' ? 12 : 4));
      if (angling) {
        const up = phase === 'cast' && u < 0.45 ? 0.75 : 0.1;
        aim(ra, rf, -0.12, -0.9 + up * 0.6, 0.45); aim(rf, rh, 0.12, up, 1);
        if (phase === 'show') { aim(la, lf, 0.45, -0.25, 0.85); aim(lf, lh, 0.1, 0.75, 0.6); }
        else { const w = phase === 'reel' ? Math.sin(who.t * 13) * 0.12 : 0; aim(la, lf, 0.1, -0.95, 0.35); aim(lf, lh, -0.5, 0.2 + w, 0.85 + w); }
      }
      gestures.apply(dt, greet, who.yaw, !full && (move === 'idle' || move === 'brow'), who.phone);
      body.updateMatrixWorld(true);
      rod.visible = move !== 'cut';
      if (carries || move === 'set') { rod.position.set(0.12, 0.75, -0.2); rod.rotation.set(-0.12, 0, 0.2); } // slung on the back
      else if (move === 'sit') { rod.position.set(0.5, 0.04, -0.6); rod.rotation.set(1.55, 0, 0); } // on the grass beside the seat
      else { at(rh, a); rod.position.copy(a); rod.rotation.set(angling ? lean : 0.55, 0, 0); }
      basket.visible = full && move !== 'cut';
      if (carries) { at(lh, a); at(rh, b); basket.position.set((a.x + b.x) / 2, Math.min(a.y, b.y) - 0.06, Math.max(a.z, b.z) + 0.06); } else basket.position.set(-0.55, 0, 0.15);
      laid.forEach((m, i) => { const pike = i < Math.ceil(work.fish.pike / 2), some = i < Math.ceil(n / 2); m.pike.visible = some && pike; m.bluegill.visible = some && !pike; });
      trays.forEach((m, i) => { m.visible = i < Math.ceil(k / 5); });
      body.updateMatrixWorld(true);
      rod.localToWorld(tip.set(0, 0.675 * ROD, 0));

      // the line, from the tip of the rod to the bobber
      const { bob } = who, level = ground.levelAt(bob.x, bob.z), flying = phase === 'cast' ? Math.max(0, (u - 0.45) / 0.55) : 1;
      bobber.visible = line.visible = out && flying > 0;
      end.set(bob.x, level + Math.sin(who.t * 2.2) * 0.012, bob.z);
      if (phase === 'cast') { end.lerpVectors(tip, end, flying); end.y += Math.sin(Math.PI * flying) * 1.4; }
      if (phase === 'reel') { c.set(who.x, level, who.z); end.lerp(c, u * 0.72); end.y = level - 0.09 + Math.sin(who.t * 23) * 0.03; end.z += Math.sin(who.t * 1.7) * 0.7 * (1 - u); }
      bobber.position.copy(end);
      if (line.visible) {
        const sag = phase === 'reel' ? 0.1 : Math.min(0.8, tip.distanceTo(end) * 0.08);
        for (let i = 0; i < POINTS; i++) { const s = i / (POINTS - 1); spots.set([tip.x + (end.x - tip.x) * s, Math.max(level + 0.02, tip.y + (end.y + 0.2 - tip.y) * s - Math.sin(Math.PI * s) * sag), tip.z + (end.z - tip.z) * s], i * 3); }
        shape.getAttribute('position').needsUpdate = true;
      }
      // held up by the lip for a moment
      for (const f of FISH) { const m = hung[f]; m.visible = angling && phase === 'show' && f === who.fish; if (m.visible) { lh.getWorldPosition(m.position); m.position.y -= LONG[f] * 0.55; m.rotation.y = Math.sin(who.t * 9) * 0.3 * (1 - u); } }
    },
  };
}

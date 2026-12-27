/** Draws the smokehouse's moving parts: its doors, what hangs inside getting browner, the fire, the wood, the axe and the smoke. No rules in here. The shed is in world/works.ts. */
import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Camera, type Material, type MeshStandardMaterial } from 'three/webgpu';
import { attribute, cameraViewMatrix, texture, uv, vec4 } from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Smokable } from './kitchen';
import { embers, type Foods3D } from './kitchenView';
import type { Meats } from './meatView';
import { HANGERS, SMOKING, WOODPILE, smoking, type Smokehouse } from './smokehouse';
import { BLOCK, FIRE, PILE, SHED, SMOKE } from './stand';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Beyond these the small things, and the smoke, are not drawn; and nearer than the last the doors stand open (m). */
const SEEN = 70, SMOKE_SEEN = 260, NEAR = 3.6;
/** Puffs of smoke, and seconds each lasts. */
const PUFFS = 26, LASTS = 6.5;
/** Four hooks on each of three poles, from the middle of the shed's front. */
const hook = (i: number) => v(((i % 4) - 1.5) * 0.36, 1.86, SHED.front - 0.45 - Math.floor(i / 4) * 0.55);

/** A soft round puff. */
function puff(): CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, '#ffff'); g.addColorStop(0.45, '#fff8'); g.addColorStop(1, '#fff0');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
export type SmokeView = { object: Group; /** The axe comes down. `split` is how far through the log it is, 0 to 1. */ chop(): void; update(dt: number, s: Smokehouse, split: number, wind: { dirX: number; dirZ: number }, camera: Camera): void; ready(on: boolean): void };

export async function createSmokeView(heightAt: (x: number, z: number) => number, meats: Meats, food: Foods3D): Promise<SmokeView> {
  const object = new Group(), near = new Group(), y = heightAt(SMOKE.x, SMOKE.z), m4 = new Matrix4(), q = new Quaternion(), up = v(0, 1, 0);
  object.name = 'smokehouse'; object.position.set(SMOKE.x, y, SMOKE.z); object.add(near);
  const wood = new MeshStandardNodeMaterial({ color: 0x5a4636, roughness: 0.88 }), iron = new MeshStandardNodeMaterial({ color: 0x3b3a38, roughness: 0.55, metalness: 0.5 }), steel = new MeshStandardNodeMaterial({ color: 0x9a9c9c, roughness: 0.35, metalness: 0.5 });
  const mesh = (g: BufferGeometry, m: Material, at: Vector3, into: Group = near) => { const o = new Mesh(g, m); o.position.copy(at); o.castShadow = o.receiveShadow = true; into.add(o); return o; };

  // two doors, each on its own post
  const leaf = SHED.door, doors = [-1, 1].map((e) => { const d = new Group(); d.position.set(e * leaf, 0.12, SHED.front + 0.02); near.add(d); for (let i = 0; i < 4; i++) mesh(new BoxGeometry(leaf / 4 - 0.008, SHED.high - 0.14, 0.035), wood, v(-e * (i + 0.5) * (leaf / 4), (SHED.high - 0.14) / 2, 0), d); for (const h of [0.35, 1.45]) mesh(new BoxGeometry(leaf - 0.06, 0.06, 0.02), iron, v(-e * leaf / 2, h, 0.03), d); mesh(new CylinderGeometry(0.012, 0.012, 0.18, 8), iron, v(-e * (leaf - 0.07), 0.95, 0.06), d); return d; });
  // the poles they hang from
  for (let r = 0; r < 3; r++) mesh(new CylinderGeometry(0.017, 0.017, SHED.half * 2 - 0.1, 8).rotateZ(Math.PI / 2), wood, v(0, 1.9, hook(r * 4).z));

  // what hangs there: long things by one end, all hung from 0
  const hung = (g: BufferGeometry, size: number) => { const h = g.clone().rotateZ(-Math.PI / 2); h.computeBoundingBox(); return h.translate(0, -h.boundingBox!.max.y, 0).scale(size, size, size); };
  const strip = hung(meats.jerky.geometry, 0.3), strips = mergeGeometries([-0.07, 0, 0.07].map((x, i) => strip.clone().rotateY(i * 0.7).translate(x, -i * 0.012, (i % 2) * 0.03)))!;
  const LOOKS: Record<Smokable, [BufferGeometry, Material]> = {
    meat: [strips, meats.jerky.material], rabbit: [strips, Object.assign(meats.jerky.material.clone(), { color: new Color(1.9, 1.7, 1.45) })],
    roast: [hung(food.meat.geometry, 0.3), food.meat.material], chop: [hung(food.meat.geometry, 0.2), food.meat.material], belly: [hung(meats.belly.geometry, 1.2), meats.belly.material], ribs: [hung(meats.ribs.geometry, 1.25), meats.ribs.material],
    bluegill: [hung(food.fish.bluegill.geometry, 0.28), food.fish.bluegill.material], pike: [hung(food.fish.pike.geometry, 0.62), food.fish.pike.material],
  };
  const raw = new Color(1, 1, 1), done = new Color(0.36, 0.17, 0.075), dark = new Color(0.2, 0.075, 0.03), tint = new Color(), gone = new Matrix4().makeScale(0, 0, 0), kinds = Object.keys(LOOKS) as Smokable[];
  const pieces = Object.fromEntries(kinds.map((k) => { const o: InstancedMesh = new InstancedMesh(LOOKS[k][0], (LOOKS[k][1] as MeshStandardNodeMaterial).clone(), HANGERS); for (let i = 0; i < HANGERS; i++) { o.setMatrixAt(i, m4.makeTranslation(hook(i).x, hook(i).y, hook(i).z)); o.setColorAt(i, raw); } o.castShadow = o.receiveShadow = true; o.frustumCulled = false; near.add(o); return [k, o] as const; })) as Record<Smokable, InstancedMesh>;

  // the fire, with logs on it
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/market/logs.glb`); scene.updateMatrixWorld(true);
  const from = scene.getObjectByProperty('isMesh', true) as Mesh, three = from.geometry.clone().applyMatrix4(from.matrixWorld).center(), bark = new MeshStandardNodeMaterial({ map: (from.material as MeshStandardMaterial).map, roughness: 0.9 });
  three.computeBoundingBox(); { const { min, max } = three.boundingBox!; if (max.x - min.x > max.z - min.z) three.rotateY(Math.PI / 2); } three.computeBoundingBox();
  const size = three.boundingBox!.getSize(v(0, 0, 0)), glow = new MeshStandardNodeMaterial({ color: 0x1c1917, roughness: 1, emissive: 0xffffff, emissiveMap: embers(), emissiveIntensity: 0 });
  mesh(new BoxGeometry(FIRE.wide - 0.34, 0.05, FIRE.deep - 0.25), glow, v(FIRE.x, 0.16, FIRE.z + 0.05)).receiveShadow = false;
  const burning = mesh(three, bark, v(FIRE.x, 0.24, FIRE.z + 0.1)); burning.scale.set((FIRE.wide - 0.4) / size.x, 1.1, 0.6 / size.z);
  // the woodpile: three pieces to a bundle, laid with their cut ends to you
  const across = 4, stack = new InstancedMesh(three, bark, Math.ceil(WOODPILE / 3)), step = (PILE.wide - 0.12) / across, k = (step / size.x) * 0.99;
  for (let i = 0; i < stack.count; i++) stack.setMatrixAt(i, m4.compose(v(PILE.x + ((i % across) - (across - 1) / 2) * step, 0.17 + size.y * k * (0.5 + Math.floor(i / across) * 0.96), PILE.z), q.setFromAxisAngle(up, i % 2 ? Math.PI : 0), v(k, k, (PILE.deep * 0.95) / size.z)));
  stack.castShadow = stack.receiveShadow = true; stack.computeBoundingSphere(); near.add(stack);
  // the log on the block, in two halves, and the axe
  const half = (e: number) => mesh(new CylinderGeometry(0.085, 0.09, 0.34, 12, 1, false, e > 0 ? 0 : Math.PI, Math.PI), new MeshStandardNodeMaterial({ map: null, color: 0x8a6a48, roughness: 0.9, side: 2 }), v(BLOCK.x, BLOCK.tall + 0.17, BLOCK.z)), halves = [half(1), half(-1)];
  const axe = new Group(); axe.position.set(BLOCK.x, BLOCK.tall, BLOCK.z + 0.62); near.add(axe);
  mesh(new CylinderGeometry(0.014, 0.017, 0.7, 8).rotateX(Math.PI / 2).translate(0, 0, -0.35), wood, v(0, 0.06, 0), axe); mesh(new BoxGeometry(0.028, 0.17, 0.08).translate(0, -0.03, -0.66), iron, v(0, 0.06, 0), axe); mesh(new BoxGeometry(0.01, 0.04, 0.09).translate(0, -0.13, -0.66), steel, v(0, 0.06, 0), axe);

  // smoke: soft puffs that rise from the vent, spread, lean with the wind and thin out. They face you, and are lit from above so they are never dark on one side.
  const fade = new InstancedBufferAttribute(new Float32Array(PUFFS), 1), plane = new PlaneGeometry(1, 1), fog = new MeshStandardNodeMaterial({ color: 0xd9d6cf, roughness: 1, transparent: true, depthWrite: false });
  plane.setAttribute('fade', fade); fog.normalNode = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz.normalize(); fog.opacityNode = texture(puff(), uv()).a.mul(attribute('fade', 'float'));
  const cloud = new InstancedMesh(plane, fog, PUFFS); cloud.frustumCulled = false; cloud.renderOrder = 2; object.add(cloud);
  const vent = v(0, SHED.tall + 0.86, (SHED.front + SHED.back) / 2);

  let swing = 1, open = 0, heat = 0, thick = 0, time = 0, said = '';
  return {
    object,
    chop() { swing = 0; },
    ready(on) { object.visible = near.visible = cloud.visible = on; if (on) stack.visible = burning.visible = true; for (const h of halves) h.visible = on; for (const o of Object.values(pieces)) o.visible = on; object.traverse((o) => { if (o !== cloud && !kinds.some((n) => pieces[n] === o)) o.frustumCulled = !on; }); said = ''; },
    update(dt, s, split, wind, camera) {
      const dx = camera.position.x - SMOKE.x, dz = camera.position.z - SMOKE.z, far = Math.hypot(dx, dz), lit = smoking(s);
      time += dt; thick += (Number(lit) - thick) * Math.min(1, dt * 0.6);
      object.visible = far < SMOKE_SEEN; near.visible = far < SEEN; cloud.visible = thick > 0.02;
      if (object.visible && cloud.visible) {
        for (let i = 0; i < PUFFS; i++) {
          const t = ((time / LASTS + i / PUFFS) % 1), a = i * 2.4, rise = 0.15 + 3.1 * t, lean = 2.6 * t * t;
          m4.compose(v(vent.x + wind.dirX * lean + Math.sin(a + t * 4) * 0.16 * (0.4 + t), vent.y + rise, vent.z + wind.dirZ * lean + Math.cos(a * 1.3 + t * 3) * 0.16 * (0.4 + t)), camera.quaternion, v(1, 1, 1).multiplyScalar(0.4 + 1.8 * t));
          cloud.setMatrixAt(i, m4); fade.setX(i, thick * 0.62 * Math.min(1, t * 7) * (1 - t) ** 1.3);
        }
        cloud.instanceMatrix.needsUpdate = fade.needsUpdate = true;
      }
      if (!near.visible) return;
      open += (Number(far < NEAR && dz > SHED.front) - open) * Math.min(1, dt * 4);
      doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * open * 2; });
      heat += (Number(lit) - heat) * Math.min(1, dt * 1.5); glow.emissiveIntensity = heat * (1 + 0.12 * Math.sin(time * 9) + 0.08 * Math.sin(time * 23));
      swing = Math.min(1, swing + dt * 3.4); axe.rotation.x = swing < 1 ? Math.sin(swing * Math.PI) * 1.15 : 0; axe.position.y = BLOCK.tall + (s.wood < WOODPILE ? 0.4 - split * 0.25 : 0.08); // stuck in the log, and deeper as it splits
      halves.forEach((h, i) => { h.position.x = BLOCK.x + (i ? -1 : 1) * (split > 0.05 ? 0.012 + split * 0.03 : 0); h.rotation.z = (i ? 1 : -1) * split * 0.12; h.visible = s.wood < WOODPILE; });
      const now = `${s.wood}|${Math.ceil(s.fire)}|${s.hooks.map((h) => h && `${h.what}${Math.round((h.done / SMOKING) * 20)}`)}`;
      if (now === said) return;
      said = now;
      stack.count = Math.ceil(s.wood / 3); stack.visible = s.wood > 0; burning.visible = s.fire > 0;
      for (const kind of kinds) {
        const o = pieces[kind];
        let any = false;
        s.hooks.forEach((h, i) => { const on = h?.what === kind; any ||= on; o.setMatrixAt(i, on ? m4.compose(hook(i), q.setFromAxisAngle(up, Math.sin(i * 7) * 0.5), v(1, 1, 1)) : gone); if (on) o.setColorAt(i, tint.copy(raw).lerp(kind === 'belly' || kind === 'ribs' ? dark : done, h.done / SMOKING)); });
        o.visible = any; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true;
      }
    },
  };
}

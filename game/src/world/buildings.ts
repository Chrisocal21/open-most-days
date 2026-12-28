/**
 * Puts up everything people built. The buildings share one material and one stack of worn textures, so each building is a single draw.
 * The models are threejs-worldgen's (AskAlice, Apache 2.0), slimmed and weathered by `tools/buildings`.
 */
import { BufferAttribute, DataArrayTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, RGBAFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType, type Node, type PerspectiveCamera } from 'three/webgpu';
import { abs, step, attribute, dot, float, int, max, mix, mx_noise_float, normalWorld, normalize, positionLocal, positionWorld, smoothstep, texture, uniform, uv, varying, vec3 } from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Tier } from '../land';
import { GroundMaterial } from '../land/world/ground';
import type { Valley } from '../land/valley/valley';
import { createCrops } from './crops';
import type { PlantLight } from '../land/plants/material';
import { pushOutOf, toWorld, type Building } from './farmyard';
import { LAYERS, type Kit } from './kit';
import { createSigns } from './signs';
import { SITES } from './sites';
import { createWorks, deckAt } from './works';

const BASE = `${import.meta.env.BASE_URL}assets/buildings/`;

async function wornTextures(size: number): Promise<DataArrayTexture> {
  const px = size * size * 4, data = new Uint8Array(px * LAYERS.length);
  const g = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  const files = LAYERS.map(async (n) => {
    const r = await fetch(`${BASE}textures/${n}.jpg`);
    if (!r.ok) throw new Error(`${n}.jpg: ${r.status}`);
    return r.blob();
  });
  for (const f of files) f.catch(() => {}); // a failure is thrown when its turn comes
  for (const [i, f] of files.entries()) {
    const image = await createImageBitmap(await f);
    g.drawImage(image, 0, 0, size, size);
    image.close();
    data.set(g.getImageData(0, 0, size, size).data, i * px);
  }
  const t = new DataArrayTexture(data, size, size, LAYERS.length);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.onUpdate = () => ((t.image as { data: Uint8Array | null }).data = null); // uploaded: let the CPU copy go
  return t;
}

export type Buildings = {
  object: Group;
  /** Make a mesh of something cut from the kit, in the same material as the rest. */
  mesh(kit: Kit, name: string): Mesh;
  /** The same, for the inside of rooms with a lamp in each: only what is behind their `front` wall is lit by them. Cheaper than real lights, which every other material would have to count in. */
  room(lamps: { x: number; y: number; z: number }[], front: { x: number; z: number; yaw: number }): { /** One mesh for them all. The corners up to `ends[i]` are in the light of lamp `i`; past the last lamp it starts over. */ mesh(kit: Kit, name: string, ends: number[]): Mesh; /** Lamp `i`: 0 off, 1 on. */ on(i: number, amount: number): void };
  /** Another of one of the building models, standing here. */
  model(name: Building['model'], x: number, z: number, yaw: number): Mesh;
  /** Lamplight in the windows, 0 to 1. */
  setNight(amount: number): void;
  update(dt: number, camera: PerspectiveCamera): void;
  /** Crops, while loading: see crops.ts. */
  ready(on: boolean): void;
  /** If a body of radius `r` here is in a wall, the nearest place outside it. */
  wallPush(x: number, z: number, r: number): { x: number; z: number } | null;
  /** The floor of a dock, bridge or platform here, or -Infinity. */
  deckAt(x: number, z: number): number;
};
/** How bright a lamp in a room is. */
const ROOM_LAMP = 1.35;
/** Buildings nobody lights at night. */
const UNLIT = new Set(['barn', 'silo', 'chicken-coop', 'machine-shed']);

export async function createBuildings(valley: Valley, tier: Tier, light: PlantLight): Promise<Buildings> {
  const [gltf, worn] = await Promise.all([new GLTFLoader().loadAsync(`${BASE}farm.glb`), wornTextures(tier === 'low' ? 512 : 1024)]);
  const night = uniform(0);
  const paint = attribute('color', 'vec4') as Node<'vec4'>, layer = varying(attribute('_layer', 'float') as Node<'float'>);
  /** Dirt splashed up the walls: heaviest at the ground, gone 3 m up. */
  const splash = smoothstep(3, 0, positionLocal.y.add(mx_noise_float(positionWorld.mul(0.9)).mul(0.9)));
  const make = (lamps: boolean, dirty = true, glow?: (color: Node<'vec3'>) => Node<'vec3'>) => {
    const m = new GroundMaterial({ metalness: 0 });
    m.name = lamps ? 'lit building' : dirty ? 'building' : 'works';
    // the cabins' logs are stained brown
    const stain = dirty ? mix(vec3(1), vec3(0.5, 0.33, 0.21), step(abs(layer.sub(LAYERS.indexOf('log'))), 0.4)) : vec3(1);
    const c = texture(worn, uv()).depth(int(layer.add(0.5))).rgb.mul(paint.rgb).mul(stain);
    m.groundColorNode = mix(c, c.mul(vec3(0.6, 0.53, 0.45)).add(vec3(0.02, 0.014, 0.008)), splash.mul(splash).mul(dirty ? 0.75 : 0));
    m.roughnessNode = mix(paint.a, float(0.95), splash.mul(dirty ? 0.5 : 0));
    // only window glass is this smooth
    if (lamps) m.emissiveNode = vec3(1, 0.56, 0.22).mul(smoothstep(0.2, 0.14, paint.a)).mul(night).mul(0.9);
    if (glow) { m.name = 'room'; m.emissiveNode = glow(c); }
    return m;
  };
  const plain = make(false), lit = make(true), object = new Group();
  object.name = 'buildings';
  const model = (name: Building['model'], x: number, z: number, yaw: number) => {
    const from = gltf.scene.getObjectByName(name) as Mesh | undefined;
    if (!from) throw new Error(`farm.glb has no ${name}`);
    const mesh = new Mesh(from.geometry, UNLIT.has(name) ? plain : lit);
    mesh.name = name; mesh.position.set(x, valley.heightAt(x, z), z); mesh.rotation.y = yaw; mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  for (const b of SITES) {
    const mesh = model(b.model, b.x, b.z, b.yaw);
    // sit on the lowest ground under the corners, so nothing floats
    const [l, t, r, f] = 'round' in b.solid ? [-b.solid.round, -b.solid.round, b.solid.round, b.solid.round] : b.solid.box;
    const under = [[0, 0], [l, t], [r, t], [l, f], [r, f]].map(([x, z]) => { const p = toWorld(b, x, z); return valley.heightAt(p.x, p.z); });
    mesh.position.y = Math.min(...under);
    object.add(mesh);
  }
  const works = createWorks(valley), kitted = make(false, false), crops = createCrops(valley, light);
  const build = (kit: Kit, name: string, material = kitted) => {
    const mesh = new Mesh(kit.geometry(), material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  for (const [name, kit] of works.kits) object.add(build(kit, `works ${name}`));
  object.add(createSigns(works.signs), crops.object);
  const walls = [...SITES, ...works.solids];
  return {
    object, mesh: (kit, name) => build(kit, name), model,
    room(lamps, front) {
      // each corner carries where its lamp is and how bright it burns
      const lamp = varying(attribute('_lamp', 'vec4') as Node<'vec4'>), way = lamp.xyz.sub(positionWorld), out = vec3(Math.sin(front.yaw), 0, Math.cos(front.yaw));
      const behind = step(dot(positionWorld.sub(vec3(front.x, 0, front.z)), out), -0.03), facing = max(dot(normalWorld, normalize(way)), 0).mul(0.75).add(0.25);
      const material = make(false, false, (c) => c.mul(vec3(1, 0.7, 0.4)).mul(facing).div(dot(way, way).mul(0.3).add(1)).mul(behind).mul(lamp.w).mul(ROOM_LAMP)), made: { at: BufferAttribute; ends: number[] }[] = [];
      return {
        mesh(kit, name, ends) {
          const mesh = build(kit, name, material), at = new BufferAttribute(new Float32Array(kit.points * 4), 4);
          ends.forEach((end, i) => { const l = lamps[i % lamps.length]; for (let k = i ? ends[i - 1] : 0; k < end; k++) at.setXYZW(k, l.x, l.y, l.z, 1); });
          mesh.geometry.setAttribute('_lamp', at); made.push({ at, ends });
          return mesh;
        },
        on(i, amount) { for (const { at, ends } of made) { ends.forEach((end, e) => { if (e % lamps.length === i) for (let k = e ? ends[e - 1] : 0; k < end; k++) at.setW(k, amount); }); at.needsUpdate = true; } },
      };
    },
    setNight: (a) => { night.value = a; },
    update: crops.update,
    ready: crops.ready,
    deckAt: (x, z) => deckAt(works.decks, x, z),
    wallPush(x, z, r) {
      for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const out = pushOutOf(b, x, z, r); if (out) return out; }
      return null;
    },
  };
}

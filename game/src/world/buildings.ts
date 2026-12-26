/**
 * Draws the farm buildings. All of them share one material and one stack of worn textures, so each building is a single draw.
 * The models are threejs-worldgen's (AskAlice, Apache 2.0), slimmed and weathered by `tools/buildings`.
 */
import { DataArrayTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, RGBAFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType, type Node } from 'three/webgpu';
import { attribute, float, int, mix, mx_noise_float, positionLocal, positionWorld, smoothstep, texture, uniform, uv, varying, vec3 } from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Tier } from '../land';
import { GroundMaterial } from '../land/world/ground';
import type { Valley } from '../land/valley/valley';
import { FARMYARD, toWorld } from './farmyard';

/** The order `tools/buildings/weather.py` numbers them in. */
const LAYERS = ['tin', 'red', 'door', 'trim', 'house_trim', 'siding', 'house_roof', 'stone', 'brick', 'planks', 'shingle', 'wood', 'green', 'silo', 'plain'];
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

export type Buildings = { object: Group; /** Lamplight in the farmhouse windows, 0 to 1. */ setNight(amount: number): void };

export async function createBuildings(valley: Valley, tier: Tier): Promise<Buildings> {
  const [gltf, worn] = await Promise.all([new GLTFLoader().loadAsync(`${BASE}farm.glb`), wornTextures(tier === 'low' ? 512 : 1024)]);
  const night = uniform(0);
  const paint = attribute('color', 'vec4') as Node<'vec4'>, layer = varying(attribute('_layer', 'float') as Node<'float'>);
  /** Dirt splashed up the walls: heaviest at the ground, gone 3 m up. */
  const splash = smoothstep(3, 0, positionLocal.y.add(mx_noise_float(positionWorld.mul(0.9)).mul(0.9)));
  const make = (lamps: boolean) => {
    const m = new GroundMaterial({ metalness: 0 });
    m.name = lamps ? 'farmhouse' : 'farm building';
    const c = texture(worn, uv()).depth(int(layer.add(0.5))).rgb.mul(paint.rgb);
    m.groundColorNode = mix(c, c.mul(vec3(0.6, 0.53, 0.45)).add(vec3(0.02, 0.014, 0.008)), splash.mul(splash).mul(0.75));
    m.roughnessNode = mix(paint.a, float(0.95), splash.mul(0.5));
    // only window glass is this smooth
    if (lamps) m.emissiveNode = vec3(1, 0.56, 0.22).mul(smoothstep(0.2, 0.14, paint.a)).mul(night).mul(0.9);
    return m;
  };
  const plain = make(false), lit = make(true), object = new Group();
  object.name = 'farmyard';
  for (const b of FARMYARD) {
    const model = gltf.scene.getObjectByName(b.model) as Mesh | undefined;
    if (!model) throw new Error(`farm.glb has no ${b.model}`);
    const mesh = new Mesh(model.geometry, b.model === 'farmhouse' ? lit : plain);
    mesh.name = b.model;
    // sit on the lowest ground under the corners, so nothing floats
    const [w, d] = 'round' in b.solid ? [b.solid.round, b.solid.round] : [b.solid.box[2], b.solid.box[3]];
    const under = [[0, 0], [-w, -d], [w, -d], [-w, d], [w, d]].map(([x, z]) => { const p = toWorld(b, x, z); return valley.heightAt(p.x, p.z); });
    mesh.position.set(b.x, Math.min(...under), b.z);
    mesh.rotation.y = b.yaw;
    mesh.castShadow = mesh.receiveShadow = true;
    object.add(mesh);
  }
  return { object, setNight: (a) => { night.value = a; } };
}

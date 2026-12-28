/**
 * The square mile as a model on a table: the real land, water, trees, roads and buildings, made small and simple.
 * It is a scene of its own, made the first time the map opens and drawn only while the map is open.
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshLambertMaterial,
  Quaternion, SRGBColorSpace, Scene, Vector3, type Object3D,
} from 'three/webgpu';
import type { Landscape } from '../land';
import { PLANT_KINDS, TREE_KINDS } from '../land/plants/species';
import { INSTANCE_STRIDE, type Pt } from '../land/valley/types';
import { LAYERS, type Layer } from '../world/kit';
import { FIELDS, LAWNS, LOTS, ROADS, type Crop } from '../world/plan';

/** Hills are drawn this much taller than they are, and buildings this much bigger, so both read from high up. */
export const TALLER = 1.3, BIGGER = 1.7;
const SIZE = 1600, HALF = SIZE / 2, CELLS = 320, BASE = -46, PICTURE = 2048;
const TABLE = '#101d2e';

type RGB = [number, number, number];
const GRASS: RGB = [118, 142, 70], WOODS: RGB = [62, 88, 48], ROCK: RGB = [128, 118, 106], SAND: RGB = [205, 184, 138], TALL: RGB = [186, 164, 92], SNOW: RGB = [240, 244, 250], SHALLOW: RGB = [92, 156, 176], DEEP: RGB = [32, 88, 128];
const CROPS: Record<Crop, [string, string]> = {
  corn: ['#5f8a34', '#4a7029'], beans: ['#7fa048', '#6a8a3c'], wheat: ['#d9b95c', '#c4a34a'], sunflowers: ['#e2b63a', '#6f8a35'], hay: ['#b3ae5e', '#a19c52'], plowed: ['#6d4c34', '#5b3e2a'], pasture: ['#8aa952', '#84a34e'], garden: ['#5f4029', '#4c3220'],
};
/** One flat color for each building texture. */
const PAINT: Record<Layer, string> = {
  tin: '#8f969c', red: '#a5372c', door: '#8f3128', trim: '#efe6d4', house_trim: '#f1ebdf', siding: '#e9e3d6', house_roof: '#54565c', stone: '#8c877e', brick: '#96513f', planks: '#94785a', shingle: '#4a5562',
  wood: '#8a6d50', green: '#5b7350', silo: '#b9c3cc', asphalt: '#4a4a4c', concrete: '#a9a59c', log: '#8a5f3c', bale: '#cdb262', plain: '#d8d2c6',
};
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The land seen from straight above, painted: ground and water first, then fields, yards and roads on top. */
function paint({ valley }: Landscape): HTMLCanvasElement {
  const n = 800, small = new OffscreenCanvas(n, n), s = small.getContext('2d')!, img = s.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * SIZE - HALF, z = ((j + 0.5) / n) * SIZE - HALF, b = valley.biomeAt(x, z), h = valley.heightAt(x, z), wet = valley.waterDepthAt(x, z);
    let c = mix(GRASS, WOODS, clamp(b.forest * 1.1));
    c = mix(c, TALL, clamp(valley.coverAt(x, z)) * 0.8);
    c = mix(mix(c, ROCK, clamp(b.rock)), SAND, clamp(b.beach));
    c = mix(c, ROCK, clamp((0.82 - valley.normalAt(x, z).y) * 4));
    c = mix(c, SNOW, clamp((h - 88) / 16));
    if (wet > 0.02) c = mix(SHALLOW, DEEP, clamp(wet / 4));
    const speck = 1 + (((Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 8) % 100) / 1400 - 0.035;
    img.data.set([c[0] * speck, c[1] * speck, c[2] * speck, 255], (j * n + i) * 4);
  }
  s.putImageData(img, 0, 0);

  const out = document.createElement('canvas');
  out.width = out.height = PICTURE;
  const g = out.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, PICTURE, PICTURE);
  g.scale(PICTURE / SIZE, PICTURE / SIZE);
  g.translate(HALF, HALF);
  const trace = (p: readonly Pt[]) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x, q.z) : g.moveTo(q.x, q.z))); };
  g.fillStyle = '#93b25c'; g.globalAlpha = 0.55;
  for (const l of LAWNS) { trace(l); g.fill(); }
  g.globalAlpha = 1;
  for (const f of FIELDS) {
    const [a, b] = CROPS[f.crop], w = f.x1 - f.x0, d = f.z1 - f.z0;
    g.fillStyle = a; g.fillRect(f.x0, f.z0, w, d);
    g.fillStyle = b;
    for (let z = f.z0; z < f.z1; z += 7) g.fillRect(f.x0, z, w, Math.min(3.2, f.z1 - z));
    if (f.owner === 'Home') { g.strokeStyle = '#f3e3b8'; g.lineWidth = 2.2; g.strokeRect(f.x0, f.z0, w, d); } // yours has a cream edge
  }
  g.fillStyle = '#b3a68f';
  for (const l of LOTS) { trace(l); g.fill(); }
  g.lineJoin = g.lineCap = 'round';
  const LOOK = { track: ['#7d6444', '#a58a62'], gravel: ['#8d8170', '#cfc2a6'], paved: ['#2f3134', '#5a5d61'] } as const;
  for (const kind of ['track', 'gravel', 'paved'] as const) for (const part of [0, 1]) for (const r of ROADS) if (r.kind === kind) {
    trace(r.points);
    g.strokeStyle = LOOK[kind][part];
    g.lineWidth = r.half * 2 + (part ? 1.5 : 5);
    g.stroke();
  }
  g.strokeStyle = '#f0cf6a'; g.lineWidth = 0.9; g.setLineDash([9, 7]);
  for (const r of ROADS) if (r.name === 'Highway' || r.name === 'County Road') { trace(r.points); g.stroke(); }
  g.setLineDash([2, 3]); g.strokeStyle = '#4a3a2c'; g.lineWidth = 5; trace([{ x: -830, z: 32 }, { x: 830, z: 32 }]); g.stroke(); // the railroad's ties
  g.setLineDash([]);
  return out;
}

/** The land's surface: water lies flat at its own level. */
const surface = ({ valley }: Landscape, x: number, z: number) => {
  const h = valley.heightAt(x, z), level = valley.waterLevelAt(x, z);
  return level === level ? Math.max(h, level) : h;
};

function land(o: Landscape): Mesh {
  const n = CELLS + 1, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = new Uint32Array(CELLS * CELLS * 6);
  let k = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = j * n + i, x = (i / CELLS) * SIZE - HALF, z = (j / CELLS) * SIZE - HALF;
    pos.set([x, surface(o, x, z), z], v * 3);
    uv.set([i / CELLS, j / CELLS], v * 2);
    if (i < CELLS && j < CELLS) { idx.set([v, v + n, v + 1, v + 1, v + n, v + n + 1], k); k += 6; }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(new BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const map = new CanvasTexture(paint(o));
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const m = new Mesh(g, new MeshLambertMaterial({ map }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** The cut edge of the model: a band of topsoil over darker earth. */
function sides(o: Landscape): Mesh {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], top = new Color('#7a5638'), low = new Color('#5a3d28'), deep = new Color('#38281d');
  for (const [ax, az, dx, dz] of [[-1, 1, 1, 0], [1, 1, 0, -1], [1, -1, -1, 0], [-1, -1, 0, 1]]) for (let i = 0; i <= CELLS; i++) {
    const t = (i / CELLS) * SIZE, x = ax * HALF + dx * t, z = az * HALF + dz * t, y = surface(o, x, z), v = pos.length / 3;
    pos.push(x, y, z, x, Math.max(BASE, y - 9), z, x, Math.max(BASE, y - 9), z, x, BASE, z);
    for (const c of [top, top, low, deep]) col.push(c.r, c.g, c.b);
    if (i < CELLS) for (const r of [0, 2]) idx.push(v + r, v + r + 1, v + r + 4, v + r + 4, v + r + 1, v + r + 5);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new Mesh(g, new MeshLambertMaterial({ vertexColors: true }));
}

/** Every tree is where it really is; one plain shape for the evergreens and one for the rest. */
function trees({ data }: Landscape): InstancedMesh[] {
  const evergreen: number[] = [], leafy: number[] = [], kinds = TREE_KINDS.map((k) => PLANT_KINDS.indexOf(k)), models = data.plantModels, per = models.length / PLANT_KINDS.length;
  for (const t of data.tiles) t.plants.kind.forEach((kind, i) => {
    if (!kinds.includes(kind)) return;
    const at = i * INSTANCE_STRIDE, d = t.plants.data, name = PLANT_KINDS[kind];
    (name === 'pine' || name === 'spruce' ? evergreen : leafy).push(d[at], d[at + 1], d[at + 2], models[kind * per + t.plants.variant[i]].height * d[at + 4], d[at + 7]);
  });
  const cone = new ConeGeometry(0.24, 1, 6, 1, true).translate(0, 0.5, 0), ball = new IcosahedronGeometry(0.3, 0).scale(1, 1.25, 1).translate(0, 0.6, 0);
  const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), c = new Color(), up = new Vector3(0, 1, 0);
  return ([[evergreen, cone, '#4f7a52', '#38603f'], [leafy, ball, '#8aa352', '#6c8a48']] as const).map(([list, shape, a, b]) => {
    const n = list.length / 5, mesh = new InstancedMesh(shape, new MeshLambertMaterial({ flatShading: true }), n), from = new Color(a), to = new Color(b);
    for (let i = 0; i < n; i++) {
      const [x, y, z, h] = list.slice(i * 5, i * 5 + 4), r = ((i * 7919) % 101) / 100;
      mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromAxisAngle(up, i), s.setScalar(h * 1.15)));
      mesh.setColorAt(i, c.copy(from).lerp(to, r));
    }
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  });
}

/** The buildings themselves, in flat paint. */
function built(object: Object3D): Group {
  const out = new Group(), colors = LAYERS.map((l) => new Color(PAINT[l])), done = new Map<BufferGeometry, BufferGeometry>(), material = new MeshLambertMaterial({ vertexColors: true });
  for (const o of object.children) {
    const from = o as Mesh, layer = from.isMesh && from.geometry.getAttribute('_layer');
    if (!layer) continue;
    let g = done.get(from.geometry);
    if (!g) {
      const tint = from.geometry.getAttribute('color'), col = new Float32Array(layer.count * 3);
      for (let i = 0; i < layer.count; i++) {
        const c = colors[Math.round(layer.getX(i))] ?? colors[0];
        col.set([c.r * tint.getX(i), c.g * tint.getY(i), c.b * tint.getZ(i)], i * 3);
      }
      g = new BufferGeometry();
      g.setAttribute('position', from.geometry.getAttribute('position'));
      g.setAttribute('normal', from.geometry.getAttribute('normal'));
      g.setAttribute('color', new BufferAttribute(col, 3));
      g.setIndex(from.geometry.getIndex());
      done.set(from.geometry, g);
    }
    const m = new Mesh(g, material);
    m.position.copy(from.position);
    m.quaternion.copy(from.quaternion);
    if (!from.name.startsWith('works')) m.scale.setScalar(BIGGER); // the works are one piece, already in place
    m.castShadow = m.receiveShadow = true;
    out.add(m);
  }
  return out;
}

export type MapModel = { scene: Scene; /** How high the model's surface is here. */ top(x: number, z: number): number; /** Draw these property lines, instead of the ones before. */ lines(all: { line: Pt[]; color: string }[]): void };
export function createMapModel(o: Landscape, buildings: Object3D): MapModel {
  const scene = new Scene(), model = new Group();
  scene.background = new Color(TABLE);
  model.scale.y = TALLER;
  model.add(land(o), sides(o), ...trees(o), built(buildings));
  const sun = new DirectionalLight('#ffe2b4', 3.4);
  sun.position.set(-900, 1050, 700);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -1180, right: 1180, top: 1180, bottom: -1180, near: 100, far: 3200 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 2;
  sun.shadow.autoUpdate = false; // nothing on it moves
  sun.shadow.needsUpdate = true;
  scene.add(model, sun, new HemisphereLight('#cfe2ff', '#6b5a44', 1.7));
  const drawn = new Group(), paints = new Map<string, MeshBasicNodeMaterial>(), top = (x: number, z: number) => surface(o, x, z) * TALLER;
  scene.add(drawn);
  /** A flat ribbon along the line, laid over the land and seen through the trees. */
  const ribbon = ({ line, color }: { line: Pt[]; color: string }) => {
    const pos: number[] = [], idx: number[] = [], W = 2.2;
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 8), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
      for (let k = 0; k <= n; k++) {
        const d = -W + ((l + 2 * W) * k) / n, x = a.x + ux * d, z = a.z + uz * d, y = top(x, z) + 2.5, at = pos.length / 3;
        pos.push(x - uz * W, y, z + ux * W, x + uz * W, y, z - ux * W);
        if (k) idx.push(at - 2, at, at - 1, at - 1, at, at + 1);
      }
    });
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setIndex(idx);
    let mat = paints.get(color); if (!mat) paints.set(color, (mat = new MeshBasicNodeMaterial({ color, side: 2, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false })));
    const m = new Mesh(geo, mat); m.renderOrder = 5; return m;
  };
  return { scene, top, lines(all) { for (const m of drawn.children) (m as Mesh).geometry.dispose(); drawn.clear(); drawn.add(...all.map(ribbon)); } };
}

/**
 * Draws the planter boxes, the hoses that hook them together, and the water barrels with their crates.
 * The box is Chris's own model, made with Meshy, fitted by tools/garden/planter.mjs. The barrel, crate and hoses are made here.
 */
import { BoxGeometry, BufferAttribute, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshStandardNodeMaterial, Quaternion, Vector3, type BufferGeometry, type Mesh, type MeshStandardMaterial } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bedKey, middleOf, total, type Garden } from './garden';
import { tomatoSkin } from './held';
import { MOST_BARRELS, MOST_BOXES, hookups } from './planters';

/** How high the soil in a planter is, its rim, and how high a barrel reaches (m). */
export const SOIL = 0.25, RIM = 0.38, BARREL = 0.85;
/** How far a planter is let into the ground, so no corner hangs over a dip. */
const SINK = 0.09;
/** Tomatoes drawn in a full crate. */
const HEAP = 24;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The barrel at the back of its square, on blocks, and a slatted crate in front. */
function barrelShape(): BufferGeometry {
  const parts: BufferGeometry[] = [], add = (g: BufferGeometry, x: number, y: number, z: number, c: [number, number, number]) => { const n = g.getAttribute('position').count, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.set(c, i * 3); g.setAttribute('color', new BufferAttribute(k, 3)); parts.push(g.translate(x, y, z)); };
  const blue: [number, number, number] = [0.035, 0.1, 0.17], dark: [number, number, number] = [0.02, 0.05, 0.085], wood: [number, number, number] = [0.3, 0.2, 0.11], stone: [number, number, number] = [0.3, 0.29, 0.27];
  add(new BoxGeometry(0.56, 0.4, 0.42), 0, 0, -0.22, stone);
  add(new CylinderGeometry(0.235, 0.235, 0.62, 20), 0, 0.51, -0.22, blue);
  for (const y of [0.24, 0.42, 0.6, 0.8]) add(new CylinderGeometry(0.247, 0.247, 0.03, 20), 0, y, -0.22, dark);
  add(new CylinderGeometry(0.03, 0.03, 0.02, 8), 0.1, 0.83, -0.22, dark);
  add(new CylinderGeometry(0.014, 0.014, 0.1, 6).rotateX(Math.PI / 2), 0, 0.29, 0.03, stone);
  add(new BoxGeometry(0.7, 0.03, 0.38), 0, 0.03, 0.27, wood);
  for (const y of [0.09, 0.18, 0.27]) { for (const z of [0.09, 0.45]) add(new BoxGeometry(0.72, 0.07, 0.02), 0, y, z, wood); for (const x of [-0.35, 0.35]) add(new BoxGeometry(0.02, 0.07, 0.36), x, y, 0.27, wood); }
  for (const x of [-0.33, 0.33]) for (const z of [0.115, 0.425]) add(new BoxGeometry(0.03, 0.32, 0.03), x, 0.14, z, wood);
  return mergeGeometries(parts)!;
}

export async function createPlanterView(url: string, fruit: BufferGeometry) {
  const { scene } = await new GLTFLoader().loadAsync(url);
  let found: Mesh | null = null;
  scene.traverse((o) => { if ((o as Mesh).isMesh) found = o as Mesh; });
  if (!found) throw new Error('planter.glb has no mesh');
  const from = found as Mesh, map = (from.material as MeshStandardMaterial).map!;
  map.anisotropy = 4;
  from.geometry.computeBoundingBox();
  const tall = (RIM + SINK) / from.geometry.boundingBox!.max.y;
  const box = new InstancedMesh(from.geometry, new MeshStandardNodeMaterial({ map, roughness: 0.9, metalness: 0 }), MOST_BOXES);
  const barrel = new InstancedMesh(barrelShape(), new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }), MOST_BARRELS);
  const hose = new InstancedMesh(new CylinderGeometry(0.016, 0.016, 1, 6), new MeshStandardNodeMaterial({ color: 0x15171a, roughness: 0.6, metalness: 0 }), MOST_BOXES * 2 + MOST_BARRELS * 4);
  const heap = new InstancedMesh(fruit, tomatoSkin(), MOST_BARRELS * HEAP);
  const meshes = [box, barrel, hose, heap], object = new Group(), m4 = new Matrix4(), q = new Quaternion(), still = new Quaternion(), one = v(1, 1, 1), up = v(0, 1, 0), a = v(0, 0, 0), b = v(0, 0, 0);
  for (const m of meshes) { m.castShadow = true; m.count = 0; object.add(m); }
  return {
    meshes,
    draw(g: Garden, ground: (s: { x: number; z: number }) => number) {
      for (const m of meshes) m.count = 0;
      const hooked = hookups(g);
      /** Where the hose runs through a square: along the soil of a planter, or out of the tap of a barrel. */
      const run = (s: { x: number; z: number }, out: Vector3) => { const m = middleOf(s); return g.barrels.has(bedKey(s.x, s.z)) ? out.set(m.x, ground(s) + 0.29, m.z + 0.07) : out.set(m.x + 0.26, ground(s) + RIM - 0.02, m.z + 0.26); };
      const link = (s: { x: number; z: number }, dx: number, dz: number) => {
        run(s, a); run({ x: s.x + dx, z: s.z + dz }, b);
        const mid = a.clone().add(b).multiplyScalar(0.5), way = b.sub(a), long = way.length();
        hose.setMatrixAt(hose.count++, m4.compose(mid, q.setFromUnitVectors(up, way.divideScalar(long)), v(1, long, 1)));
      };
      const joined = (x: number, z: number) => { const k = bedKey(x, z), n = g.beds.get(k); return !!(n && hooked.has(n)) || g.barrels.has(k); };
      for (const s of g.beds.values()) {
        if (!s.box) continue;
        const m = middleOf(s);
        box.setMatrixAt(box.count++, m4.compose(a.set(m.x, ground(s) - SINK, m.z), still, v(1, tall, 1)));
        if (hooked.has(s)) for (const [x, z] of [[1, 0], [0, 1]]) if (joined(s.x + x, s.z + z)) link(s, x, z);
      }
      for (const s of g.barrels.values()) {
        const m = middleOf(s), y = ground(s), n = Math.min(HEAP, Math.ceil(total(s.crate) / 3));
        barrel.setMatrixAt(barrel.count++, m4.compose(a.set(m.x, y, m.z), still, one));
        for (const [x, z] of [[1, 0], [0, 1]]) { const n = g.beds.get(bedKey(s.x + x, s.z + z)); if (n && hooked.has(n)) link(s, x, z); }
        for (let i = 0; i < n; i++) heap.setMatrixAt(heap.count++, m4.compose(a.set(m.x - 0.27 + (i % 6) * 0.108, y + 0.09 + Math.floor(i / 18) * 0.075, m.z + 0.16 + (Math.floor(i / 6) % 3) * 0.11), q.setFromAxisAngle(up, i * 2.1), v(0.1, 0.1, 0.1)));
      }
      for (const m of meshes) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    },
  };
}

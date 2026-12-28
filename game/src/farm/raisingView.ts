/** Draws a building you place yourself while it is not there yet: the see-through blueprint you carry about, and the pile of timber that puts itself together piece by piece. Which piece goes where follows from how much is up, so nothing here is saved. */
import { BoxGeometry, Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, Quaternion, Vector3, type BufferGeometry, type Material, type Object3D } from 'three/webgpu';
import { Kit, type Look } from '../world/kit';
import type { Buildings } from '../world/buildings';
import { FISH_SHED } from './base';
import type { Pose } from './car';

type Height = (x: number, z: number) => number;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** One timber, board or sheet: its look, its middle and its size in the building's own metres, and how far it leans about z. */
export type Piece = { look: keyof typeof LOOKS; at: [number, number, number]; size: [number, number, number]; lean?: number };
export const LOOKS = {
  concrete: { layer: 'concrete' }, gray: { layer: 'wood', tint: [0.86, 0.84, 0.8] }, white: { layer: 'trim' }, blue: { layer: 'siding', tint: [0.42, 0.55, 0.64] }, frame: { layer: 'wood', tint: [0.68, 0.62, 0.54] }, timber: { layer: 'wood', tint: [0.5, 0.47, 0.43] }, roof: { layer: 'shingle', tint: [0.7, 0.68, 0.66] },
} satisfies Record<string, Look>;

/** The fishing shed taken apart, in the order it goes up: footings, floor, posts, beams, walls, rafters, gables and roof. */
export function fishingPieces(): Piece[] {
  const { half: W, back: B, front: F, floor: L, eaves: E, rise } = FISH_SHED, mid = (B + F) / 2, deep = F - B, out: Piece[] = [], add = (look: Piece['look'], at: Piece['at'], size: Piece['size'], lean = 0) => out.push({ look, at, size, lean });
  for (const z of [B + 0.4, mid, F - 0.4]) for (const x of [-W / 2, W / 2]) add('concrete', [x, L - 0.12, z], [W - 0.1, 0.2, 0.5]);
  for (let i = 0; i < 10; i++) add('gray', [0, L - 0.02, B + (deep * (i + 0.5)) / 10], [2 * W + 0.2, 0.04, deep / 10 - 0.015]);
  for (const z of [B, -0.7, F]) for (const e of [-1, 1]) add('white', [e * W, E / 2, z], [0.15, E, 0.15]);
  for (const e of [-1, 1]) add('white', [e * W, E, mid], [0.14, 0.16, deep]);
  for (const z of [B, F]) add('white', [0, E, z], [2 * W, 0.18, 0.14]);
  const rows = 8, high = E / rows, side = -0.7 - B;
  for (let i = 0; i < rows; i++) { const y = high * (i + 0.5); add('blue', [0, y, B], [2 * W, high - 0.01, 0.06]); for (const e of [-1, 1]) add('blue', [e * W, y, B + side / 2], [0.06, high - 0.01, side]); }
  const lean = Math.atan2(rise, W), slope = Math.hypot(rise, W);
  for (let i = 0; i < 4; i++) for (const e of [-1, 1]) add('frame', [(e * W) / 2, E + rise / 2, B + (deep * i) / 3], [slope, 0.1, 0.07], -e * lean);
  for (const z of [B, F]) for (let i = 0; i < 4; i++) add('blue', [0, E + (rise * (i + 0.5)) / 4, z], [2 * W * (1 - (i + 0.6) / 4), rise / 4, 0.05]);
  const strips = 5, run = slope + 0.4;
  for (let i = 0; i < strips; i++) for (const e of [-1, 1]) { const q = run * ((i + 0.5) / strips) - 0.4, x = W - q * Math.cos(lean), y = E + q * Math.sin(lean) + 0.13; add('roof', [e * x, y, mid], [run / strips + 0.04, 0.05, deep + 0.7], -e * lean); }
  return out;
}
/** How many pieces are on their way at once. */
const FLYING = 1.7;
/** How far along the way from the pile to its place piece `i` of `n` is, 0 to 1. */
export const flown = (up: number, i: number, n: number) => Math.min(1, Math.max(0, (up * (n + FLYING - 1) - i) / FLYING));

/** A pile of pieces that puts itself together. `stack` says where each of the three stacks of the pile lies, in the same metres as the pieces. */
export function createAssembly(mesh: Buildings['mesh'], pieces: Piece[], stack: (k: number) => [number, number, number]) {
  const object = new Group(), m4 = new Matrix4(), turn = new Quaternion(), end = new Quaternion(), out = v(0, 0, 1), at = v(0, 0, 0), size = v(1, 1, 1), home = v(0, 0, 0);
  // a unit block of each look, moved and stretched into every piece of it
  const sets = (Object.keys(LOOKS) as Piece['look'][]).filter((look) => pieces.some((p) => p.look === look)).map((look) => {
    const kit = new Kit(), mine = pieces.flatMap((p, i) => (p.look === look ? [i] : [])); kit.box(0, -0.5, 0, 1, 1, 1, LOOKS[look]);
    const one = mesh(kit, `piece ${look}`), many = new InstancedMesh(one.geometry as BufferGeometry, one.material as Material, mine.length); many.instanceMatrix.setUsage(DynamicDrawUsage); many.castShadow = many.receiveShadow = true; many.frustumCulled = false; object.add(many);
    return { mine, many };
  });
  // the pile: the pieces used last at the bottom, three stacks side by side
  const tops = [0, 0, 0], pile: { at: Vector3; q: Quaternion }[] = [];
  for (let i = pieces.length - 1; i >= 0; i--) {
    const [w, h, d] = pieces[i].size, thin = Math.min(w, h, d), k = tops.indexOf(Math.min(...tops)), [x, y, z] = stack(k), q = new Quaternion();
    // on its flat side, the long way across
    if (h === thin) { if (d > w) q.setFromAxisAngle(v(0, 1, 0), Math.PI / 2); } else if (d === thin) q.setFromAxisAngle(v(1, 0, 0), Math.PI / 2); else q.setFromAxisAngle(v(0, 0, 1), Math.PI / 2).premultiply(new Quaternion().setFromAxisAngle(v(0, 1, 0), Math.PI / 2));
    if (h === Math.max(w, h, d)) q.setFromAxisAngle(v(0, 0, 1), Math.PI / 2);
    pile[i] = { at: v(x + (((i * 7) % 5) - 2) * 0.05, y + tops[k] + thin / 2 + 0.06, z), q }; tops[k] += thin + 0.006;
  }
  let shown = -1;
  return { object, /** With this much of it up. */ show(up: number) {
    if (shown === up) return;
    shown = up;
    for (const { mine, many } of sets) {
      mine.forEach((i, k) => {
        const { at: to, size: s, lean = 0 } = pieces[i], t = flown(up, i, pieces.length), e = t * t * (3 - 2 * t), from = pile[i];
        home.set(...to); at.lerpVectors(from.at, home, e); at.y += Math.sin(Math.PI * e) * 0.9;
        many.setMatrixAt(k, m4.compose(at, turn.slerpQuaternions(from.q, end.setFromAxisAngle(out, lean), e), size.set(...s)));
      });
      many.instanceMatrix.needsUpdate = true;
    }
  } };
}

export type RaisingView = { object: Object3D; /** The blueprint, green where it can go and red where it cannot; null puts it away. */ ghost(at: Pose | null, ok: boolean): void; /** The one going up, or null. */ build(at: Pose | null, up: number): void; ready(on: boolean): void };
export function createRaisingView(mesh: Buildings['mesh'], heightAt: Height): RaisingView {
  const object = new Group(), plan = new Group(), pieces = fishingPieces(), rising = createAssembly(mesh, pieces, (k) => [0, 0, 1.45 + k * 0.95]), site = rising.object, m4 = new Matrix4(), end = new Quaternion(), out = v(0, 0, 1);
  object.name = 'going up'; object.add(site, plan); site.visible = plan.visible = false;
  const material = new MeshBasicNodeMaterial({ color: 0x4fb4ff, transparent: true, opacity: 0.34, depthWrite: false }), whole = new InstancedMesh(new BoxGeometry(1, 1, 1), material, pieces.length), front = new Mesh(new BoxGeometry(5.8, 0.03, 3.2), material);
  pieces.forEach((p, i) => whole.setMatrixAt(i, m4.compose(v(...p.at), end.setFromAxisAngle(out, p.lean ?? 0), v(...p.size))));
  whole.frustumCulled = front.frustumCulled = false; whole.renderOrder = front.renderOrder = 5; front.position.set(0, 0.06, FISH_SHED.front + 1.8); plan.add(whole, front);
  const good = new Color(0x5fe08a), bad = new Color(0xff5a48);
  const stand = (g: Group, p: Pose) => { g.position.set(p.x, heightAt(p.x, p.z), p.z); g.rotation.y = p.yaw; };
  let warm = false;
  return {
    object,
    ghost(p, ok) { if (warm) return; plan.visible = p !== null; if (p) { stand(plan, p); material.color.copy(ok ? good : bad); } },
    build(p, up) {
      if (warm) return;
      site.visible = p !== null && up < 1;
      if (!site.visible || !p) return;
      stand(site, p);
      rising.show(up);
    },
    ready(on) { warm = false; if (on) { this.build({ x: -160, z: -60, yaw: 0 }, 0.5); this.ghost({ x: -160, z: -60, yaw: 0 }, true); } else { site.visible = plan.visible = false; } warm = on; },
  };
}

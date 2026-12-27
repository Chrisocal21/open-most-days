/** Draws the field's sprinklers: tall pipes in the gaps between the strips, a ground line joining them, and the turning jets of water. No rules in here; everything is made in code. */
import { BoxGeometry, CylinderGeometry, DoubleSide, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, type BufferGeometry, type Camera, type Node } from 'three/webgpu';
import { attribute, cameraPosition, cos, cross, float, floor, fract, mix, positionGeometry, sin, smoothstep, uniform, varying, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HEADS, STRIPS, WEST, eastOf, longOf, strips } from './field';
import type { Garden } from './garden';
import { flush, stream } from './gardenView';

/** How high the water leaves the pipe, over the corn. How far it lands, and how long it is in the air. */
const HIGH = 2.45, REACH = 6.5, AIR = 1.15;
/** Drops in the air for each sprinkler, and how near you must be to see them (m). */
const DROPS = 90, SEEN = 170;
/** Length of one piece of ground pipe (m), and how many lie along a strip. */
const PIECE = 5, pieces = (z: number) => Math.floor(longOf(z) / PIECE);

export function createSprinklerView(heightAt: (x: number, z: number) => number) {
  const many = (from: BufferGeometry, most: number) => { const g = new InstancedBufferGeometry(); g.setIndex(from.getIndex()); for (const k of ['position', 'normal'] as const) g.setAttribute(k, from.getAttribute(k)); g.instanceCount = 0; return { g, at: stream(g, 'at', most) }; };
  const at = attribute('at', 'vec4') as Node<'vec4'>, time = uniform(0);
  // ---------- pipes ----------
  const riser = mergeGeometries([new CylinderGeometry(0.022, 0.03, HIGH, 6).translate(0, HIGH / 2, 0), new BoxGeometry(0.07, 0.05, 0.07).translate(0, 0.05, 0), new CylinderGeometry(0.035, 0.035, 0.1, 6).translate(0, HIGH, 0), new BoxGeometry(0.03, 0.03, 0.2).translate(0, HIGH + 0.03, 0.06)]);
  const pipes = many(riser, HEADS.length), lines = many(new CylinderGeometry(0.03, 0.03, 1, 6, 1).rotateZ(Math.PI / 2), STRIPS.reduce((n, z) => n + pieces(z), 0)), metal = new MeshStandardNodeMaterial({ color: 0x8d9290, roughness: 0.55, metalness: 0.35 }), pipe = new MeshStandardNodeMaterial({ color: 0x6f7472, roughness: 0.6, metalness: 0.3 });
  metal.positionNode = positionGeometry.add(at.xyz);
  pipe.positionNode = vec3(positionGeometry.x.mul(PIECE), positionGeometry.y.add(positionGeometry.x.mul(at.w)), positionGeometry.z).add(at.xyz);
  // ---------- water: every drop's place is worked out from the time, so nothing is kept ----------
  const drops = many(new PlaneGeometry(1, 1), HEADS.length * DROPS), water = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  {
    const n = fract(at.w), head = floor(at.w), age = fract(time.div(AIR).add(n.mul(37.7))), born = time.sub(age.mul(AIR)); // it goes on the way the jet pointed when it left
    const own = fract(n.mul(191.3)), turn = born.mul(0.75).add(head.mul(1.9)).add(own.sub(0.5).mul(0.16)).add(floor(own.mul(2)).mul(Math.PI)), out = mix(0.35, 1, own.sqrt()).mul(REACH / AIR), rise = (4.9 * AIR * AIR - HIGH) / AIR;
    const t = age.mul(AIR), way = vec3(cos(turn).mul(out), float(rise).sub(t.mul(9.8)), sin(turn).mul(out)), p = at.xyz.add(vec3(cos(turn).mul(out).mul(t), float(HIGH).add(t.mul(rise)).sub(t.mul(t).mul(4.9)), sin(turn).mul(out).mul(t)));
    const along = way.normalize(), side = cross(along, cameraPosition.sub(p)).normalize(), wide = mix(0.012, 0.045, age), long = mix(0.16, 0.42, age);
    water.positionNode = p.add(along.mul(positionGeometry.y.mul(long))).add(side.mul(positionGeometry.x.mul(wide)));
    water.colorNode = vec4(0.86, 0.93, 0.97, 1);
    water.opacityNode = varying(smoothstep(0, 0.06, age).mul(mix(0.6, 0.22, age))).mul(smoothstep(0.5, 0.1, varying(positionGeometry.y).abs()));
  }
  const heads = new Mesh(pipes.g, metal), ground = new Mesh(lines.g, pipe), spray = new Mesh(drops.g, water);
  heads.castShadow = true;
  const foot = HEADS.map((h) => heightAt(h.x, h.z));
  let told = '', piped = '', clock = 0;
  return {
    meshes: [heads, ground, spray],
    /** Stand the pipes along every strip that is dug. */
    place(g: Garden) {
      const on = strips(g).map((s) => s.watered), now = on.map(Number).join('');
      if (now !== piped) {
        piped = now; pipes.g.instanceCount = lines.g.instanceCount = 0;
        HEADS.forEach((h, i) => { if (on[h.strip]) pipes.at.setXYZW(pipes.g.instanceCount++, h.x, foot[i], h.z, 0); });
        STRIPS.forEach((z, s) => { if (on[s]) for (let k = 0; k < pieces(z); k++) { const x = WEST + (k + 0.5) * PIECE, a = heightAt(x - PIECE / 2, z - 3.25), b = heightAt(x + PIECE / 2, z - 3.25); lines.at.setXYZW(lines.g.instanceCount++, x, (a + b) / 2 + 0.05, z - 3.25, b - a); } });
        flush(pipes.at, pipes.g.instanceCount); flush(lines.at, lines.g.instanceCount);
      }
      heads.visible = ground.visible = pipes.g.instanceCount > 0;
      spray.visible = drops.g.instanceCount > 0;
    },
    update(dt: number, g: Garden, camera: Camera) {
      time.value = clock = (clock + dt) % 3600;
      const near = Math.hypot(camera.position.x - (WEST + eastOf(STRIPS[7])) / 2, camera.position.z - (STRIPS[0] + STRIPS[STRIPS.length - 1]) / 2) < SEEN, now = near ? STRIPS.map((_, i) => Number(!!g.sprinklers[i])).join('') : '';
      if (now === told) return;
      told = now;
      let n = 0;
      HEADS.forEach((h, i) => { if (near && g.sprinklers[h.strip]) for (let k = 0; k < DROPS; k++) drops.at.setXYZW(n++, h.x, foot[i], h.z, i + (k + 0.5) / DROPS); });
      drops.g.instanceCount = n; flush(drops.at, n);
      spray.visible = n > 0;
    },
  };
}

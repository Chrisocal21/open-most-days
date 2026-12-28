/**
 * What is in your hands: gloved hands, the hoe, a seed packet, the watering can and the basket, and how each one moves.
 * The hands are Chris's from Zombie Siege, made from Amazon's (MIT, licenses/hands-LICENSE.txt); the bob and swing began in Least
 * Concern's player/viewmodel.ts. The can and basket are Poly Haven's (CC0). The hoe and the packet are made here.
 */
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, SphereGeometry, TubeGeometry, Vector3,
  type Bone, type Camera, type Material, type MeshStandardMaterial, type Node, type Object3D, type SkinnedMesh,
} from 'three/webgpu';
import { attribute, vec3, vec4 } from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Cob, Loose } from './cornView';
import { BOW, createArrow, loadBow } from './hunterView';
import { BASKET, SEED, TOOLS, type CropId, type Goods, type Tool } from './garden';

const BASE = `${import.meta.env.BASE_URL}assets/garden/`;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Seconds a swing of the hoe takes, and when in it the blade lands. */
export const SWING = 0.62, LAND = 0.36;

const FINGERS = ['index', 'middle', 'ring', 'pinky'] as const;
const chain = (f: string) => (f === 'thumb' ? ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'].map((b) => `thumb-${b}`) : ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((b) => `${f}-finger-${b}`));
/** How far each finger joint is bent (radians), from the knuckle out; and the thumb: across the palm, then each joint. */
type Curl = { fingers: [number, number, number]; thumb: [number, number, number, number]; spread?: number };
const FIST: Curl = { fingers: [1.25, 1.5, 0.8], thumb: [0.55, 0.25, 0.5, 0.5] }, WIDE: Curl = { fingers: [0.75, 0.95, 0.6], thumb: [0.5, 0.1, 0.3, 0.3] }, PINCH: Curl = { fingers: [0.85, 0.75, 0.35], thumb: [0.55, 0.1, 0.35, 0.2], spread: 0.16 };

/** A hand whose fingers can be curled. Its joints all hang from one root, so a bend is passed down the finger here. */
class Hand {
  readonly root = new Group();
  private readonly bones = new Map<string, { bone: Bone; at: Vector3; turn: Quaternion }>();
  /** Out of the palm. Fingers point down (-y) and the thumb is at -z in the model. */
  private readonly palm: number;
  constructor(scene: Object3D, right: boolean, glove: MeshStandardNodeMaterial, sleeve: MeshStandardNodeMaterial) {
    this.palm = right ? -1 : 1;
    scene.traverse((o) => {
      if ((o as SkinnedMesh).isSkinnedMesh) { const m = o as SkinnedMesh; m.material = glove; m.frustumCulled = false; m.receiveShadow = true; }
      if ((o as Bone).isBone) this.bones.set(o.name, { bone: o as Bone, at: o.position.clone(), turn: o.quaternion.clone() });
    });
    this.root.add(scene);
    const wrist = this.bones.get('wrist')!.at, cuff = new Mesh(new CylinderGeometry(0.036, 0.031, 0.055, 20, 1, true).translate(0, 0.0275, 0), glove), arm = new Mesh(new CylinderGeometry(0.052, 0.036, 0.5, 20, 3, true).translate(0, 0.29, 0), sleeve);
    glove.side = sleeve.side = 2;
    this.forearm.position.copy(wrist); this.forearm.position.y -= 0.012; this.forearm.scale.x = 0.86;
    for (const m of [cuff, arm]) { m.frustumCulled = false; m.receiveShadow = true; this.forearm.add(m); }
    this.root.add(this.forearm);
  }
  readonly forearm = new Group();
  /** A bear's claws, one at each fingertip, for the bear suit. */
  readonly claws = new Group(); readonly tips: Mesh[] = [];
  grow(horn: Material) {
    this.claws.visible = false;
    for (const f of [...FINGERS, 'thumb'] as const) { const m = new Mesh(new CylinderGeometry(0.0055, 0.0006, 0.034, 8).rotateX(0.35).translate(0, -0.012, 0), horn); m.visible = false; this.bones.get(chain(f)[3])!.bone.add(m); this.tips.push(m); }
  }
  curl(c: Curl) {
    const bend = (names: string[], turns: { axis: Vector3; angle: number }[]) => {
      const all = new Quaternion(), at = this.bones.get(names[0])!.at.clone(), one = new Quaternion();
      names.forEach((n, i) => {
        const b = this.bones.get(n)!;
        if (i) at.add(b.at.clone().sub(this.bones.get(names[i - 1])!.at).applyQuaternion(all));
        if (turns[i]) all.premultiply(one.setFromAxisAngle(turns[i].axis, turns[i].angle));
        b.bone.position.copy(at);
        b.bone.quaternion.copy(b.turn).premultiply(all);
      });
    };
    const inward = v(0, 0, this.palm); // turns a finger that points down toward the palm
    FINGERS.forEach((f, i) => bend(chain(f), c.fingers.map((a, j) => ({ axis: inward, angle: a * (1 + (c.spread ?? 0.04) * (j ? 1 : i)) }))));
    const across = v(0, -this.palm, 0), tuck = v(-0.35, 0, this.palm * 0.55).normalize();
    const [swing, ...rest] = c.thumb;
    bend(chain('thumb'), [{ axis: across, angle: swing }, ...rest.map((a) => ({ axis: tuck, angle: a }))]);
  }
  /** Put the middle of the grip at `at`, thumb end toward `thumb`, knuckles toward `reach`. `deep` is how far the handle sits off the palm bones. */
  grip(at: Vector3, thumb: Vector3, reach: Vector3, deep = 0.034) {
    const z = thumb.clone().normalize().negate(), y = reach.clone().addScaledVector(z, -reach.dot(z)).normalize().negate(), x = y.clone().cross(z);
    this.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
    this.root.position.copy(at).sub(v(-this.palm * 0.037 + this.palm * deep, -0.03, 0.012).applyQuaternion(this.root.quaternion));
  }
  /** Point the forearm at an elbow (both in the space the hand is in). */
  elbow(at: Vector3) {
    const to = this.root.worldToLocal(this.root.parent!.localToWorld(at.clone())).sub(this.forearm.position).normalize();
    this.forearm.quaternion.setFromUnitVectors(v(0, 1, 0), to);
  }
}

/** A picture painted once. */
function painted(w: number, h: number, paint: (g: OffscreenCanvasRenderingContext2D) => void) {
  const c = new OffscreenCanvas(w, h);
  paint(c.getContext('2d')!);
  const t = new CanvasTexture(c as unknown as HTMLCanvasElement);
  t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4;
  return t;
}
const speckle = (g: OffscreenCanvasRenderingContext2D, w: number, h: number, n: number, dark: number) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,240,215'},${Math.random() * dark})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
const flannel = () => painted(128, 128, (g) => {
  g.fillStyle = '#7a2a26'; g.fillRect(0, 0, 128, 128);
  for (const [at, w, c] of [[0, 34, '#1d1a1a99'], [64, 20, '#1d1a1a88'], [48, 4, '#d8c7a455'], [96, 4, '#d8c7a455']] as const) { g.fillStyle = c; g.fillRect(at, 0, w, 128); g.fillRect(0, at, 128, w); }
  for (let i = 0; i < 128; i += 2) { g.fillStyle = '#0000001c'; g.fillRect(0, i, 128, 1); g.fillRect(i, 0, 1, 128); }
});
const leather = () => painted(256, 256, (g) => { g.fillStyle = '#b08a55'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 5000, 0.16); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(62,42,24,${0.05 + Math.random() * 0.12})`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 30, 6 + Math.random() * 18, Math.random() * 3, 0, 7); g.fill(); } });
const suede = () => painted(256, 256, (g) => { g.fillStyle = '#8f6a42'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 9000, 0.13); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${i % 2 ? '58,36,18' : '205,165,115'},${0.04 + Math.random() * 0.08})`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 34, 8 + Math.random() * 20, Math.random() * 3, 0, 7); g.fill(); } });
/** Long dark hair, all lying one way. */
const fur = () => painted(256, 256, (g) => { g.fillStyle = '#2c2119'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const x = Math.random() * 256, y = Math.random() * 256, long = 9 + Math.random() * 20; g.strokeStyle = `rgba(${['20,14,10', '74,55,38', '112,85,58', '48,35,25'][i % 4]},${0.25 + Math.random() * 0.5})`; g.lineWidth = 0.6 + Math.random(); for (const w of [0, -256]) { g.beginPath(); g.moveTo(x, y + w); g.quadraticCurveTo(x + Math.random() * 5 - 2, y + w + long / 2, x + Math.random() * 9 - 4, y + w + long); g.stroke(); } } });
const ash = () => painted(64, 512, (g) => { g.fillStyle = '#9b7748'; g.fillRect(0, 0, 64, 512); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${Math.random() < 0.6 ? '58,38,18' : '214,178,122'},${0.08 + Math.random() * 0.22})`; g.lineWidth = 0.5 + Math.random() * 1.5; const x = Math.random() * 64; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, 170, x - 5, 340, x + 1, 512); g.stroke(); } });
const packet = (name: string, drawing: (g: OffscreenCanvasRenderingContext2D) => void) => painted(256, 360, (g) => {
  g.fillStyle = '#e9dcba'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#6c1f1c'; g.fillRect(0, 0, 256, 66); g.fillRect(0, 316, 256, 44);
  g.fillStyle = '#f1e7cb'; g.textAlign = 'center'; g.font = 'bold 40px Georgia'; g.fillText(name, 128, 47); g.font = 'italic 20px Georgia'; g.fillText('garden seed', 128, 344);
  drawing(g);
  speckle(g, 256, 360, 1600, 0.1);
});
const tomatoes = (g: OffscreenCanvasRenderingContext2D) => {
  for (const [x, y, r] of [[92, 210, 46], [164, 224, 50], [128, 150, 42]]) {
    const s = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 3, x, y, r); s.addColorStop(0, '#f0785a'); s.addColorStop(0.45, '#c4281c'); s.addColorStop(1, '#761410');
    g.fillStyle = s; g.beginPath(); g.ellipse(x, y, r, r * 0.9, 0, 0, 7); g.fill();
    g.strokeStyle = '#3f5f26'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; g.beginPath(); g.moveTo(x, y - r * 0.72); g.lineTo(x + Math.cos(a) * r * 0.42, y - r * 0.72 + Math.sin(a) * r * 0.24); g.stroke(); }
  }
};
const ear = (g: OffscreenCanvasRenderingContext2D) => {
  g.save(); g.translate(128, 192); g.rotate(0.22);
  g.beginPath(); g.ellipse(0, -8, 36, 104, 0, 0, 7); g.fillStyle = '#d99a1e'; g.fill(); g.clip();
  for (let r = 0; r < 19; r++) for (let c = -3; c <= 3; c++) { g.fillStyle = (r + c) % 3 ? '#f3c544' : '#ffdf78'; g.beginPath(); g.ellipse(c * 11, -108 + r * 11, 4.8, 4.6, 0, 0, 7); g.fill(); }
  g.restore(); g.save(); g.translate(128, 192); g.rotate(0.22);
  for (const [s, c] of [[-1, '#5f8a35'], [1, '#4a7029']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 112); g.quadraticCurveTo(s * 74, 60, s * 52, -52); g.quadraticCurveTo(s * 22, 14, 0, 112); g.fill(); }
  g.restore();
};
const carrots = (g: OffscreenCanvasRenderingContext2D) => {
  for (const [x, lean] of [[78, 0.2], [180, -0.2], [128, 0]] as const) {
    g.save(); g.translate(x, 178); g.rotate(lean);
    g.strokeStyle = '#4f7d2c'; g.lineWidth = 6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(i * 5, -50, i * 17, -84 + Math.abs(i) * 9); g.stroke(); }
    g.fillStyle = '#dd6f1c'; g.beginPath(); g.moveTo(-25, -8); g.quadraticCurveTo(0, -30, 25, -8); g.quadraticCurveTo(18, 66, 0, 118); g.quadraticCurveTo(-18, 66, -25, -8); g.fill();
    g.strokeStyle = '#a84c0e'; g.lineWidth = 2.5; for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, y = 8 + i * 17; g.beginPath(); g.moveTo(s * (21 - i * 3), y); g.lineTo(s * 4, y + 3); g.stroke(); }
    g.restore();
  }
};
const potatoes = (g: OffscreenCanvasRenderingContext2D) => {
  for (const [x, y, r, lean] of [[88, 146, 48, -0.4], [172, 176, 52, 0.5], [100, 238, 54, 0.15]] as const) {
    g.save(); g.translate(x, y); g.rotate(lean);
    const s = g.createRadialGradient(-r * 0.35, -r * 0.35, 4, 0, 0, r * 1.2); s.addColorStop(0, '#dcb277'); s.addColorStop(0.55, '#b98a4d'); s.addColorStop(1, '#7a5529');
    g.fillStyle = s; g.beginPath(); g.ellipse(0, 0, r * 1.15, r * 0.8, 0, 0, 7); g.fill();
    g.fillStyle = '#6b4a24'; for (const [a, b] of [[-0.5, -0.2], [0.3, -0.35], [0.55, 0.15], [-0.15, 0.3]]) { g.beginPath(); g.ellipse(a * r, b * r, 5, 2.4, 0.3, 0, 7); g.fill(); }
    g.restore();
  }
};

const onions = (g: OffscreenCanvasRenderingContext2D) => {
  for (const [x, y, r] of [[86, 212, 44], [170, 216, 46], [128, 176, 48]]) {
    g.strokeStyle = '#5d8a35'; g.lineWidth = 7; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x, y - r * 0.9); g.quadraticCurveTo(x + i * 6, y - r * 1.6, x + i * 20, y - r * 2.1); g.stroke(); }
    const s = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 4, x, y, r * 1.1); s.addColorStop(0, '#f3cf8e'); s.addColorStop(0.5, '#d2913e'); s.addColorStop(1, '#8c5420');
    g.fillStyle = s; g.beginPath(); g.moveTo(x, y - r * 1.15); g.bezierCurveTo(x + r * 0.3, y - r * 0.8, x + r, y - r * 0.7, x + r, y); g.bezierCurveTo(x + r, y + r * 0.7, x + r * 0.4, y + r * 0.9, x, y + r * 0.9); g.bezierCurveTo(x - r * 0.4, y + r * 0.9, x - r, y + r * 0.7, x - r, y); g.bezierCurveTo(x - r, y - r * 0.7, x - r * 0.3, y - r * 0.8, x, y - r * 1.15); g.fill();
    g.strokeStyle = '#9a601f88'; g.lineWidth = 2; for (const i of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + i * r * 1.6, y, x, y + r * 0.88); g.stroke(); }
  }
};
const lettuces = (g: OffscreenCanvasRenderingContext2D) => {
  for (let ring = 3; ring >= 0; ring--) for (let i = 0; i < 4 + ring * 2; i++) {
    const a = (i / (4 + ring * 2)) * 6.283 + ring * 0.5, d = ring * 21, x = 128 + Math.cos(a) * d, y = 194 + Math.sin(a) * d * 0.9;
    g.fillStyle = ['#d3e58c', '#aed162', '#82b344', '#5c9434'][ring]; g.strokeStyle = '#3f6d2455'; g.lineWidth = 2;
    g.beginPath(); for (let k = 0; k <= 20; k++) { const t = (k / 20) * 6.283, r = 33 + Math.sin(t * 7 + i) * 3; g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } g.fill(); g.stroke();
    g.strokeStyle = '#eef5c9aa'; g.beginPath(); g.moveTo(128 + Math.cos(a) * d * 0.5, 194 + Math.sin(a) * d * 0.45); g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 20); g.stroke();
  }
};
const strawberries = (g: OffscreenCanvasRenderingContext2D) => {
  for (const [x, y, r, lean] of [[84, 160, 42, 0.25], [174, 168, 44, -0.25], [126, 232, 48, 0.05]] as const) {
    g.save(); g.translate(x, y); g.rotate(lean);
    const s = g.createRadialGradient(-r * 0.35, -r * 0.35, 4, 0, 0, r * 1.3); s.addColorStop(0, '#f0695a'); s.addColorStop(0.5, '#cf2020'); s.addColorStop(1, '#86100f');
    g.fillStyle = s; g.beginPath(); g.moveTo(0, r * 1.15); g.bezierCurveTo(-r * 0.7, r * 0.7, -r * 1.25, -r * 0.5, -r * 0.5, -r * 0.75); g.quadraticCurveTo(0, -r * 0.6, r * 0.5, -r * 0.75); g.bezierCurveTo(r * 1.25, -r * 0.5, r * 0.7, r * 0.7, 0, r * 1.15); g.fill();
    g.fillStyle = '#f2d27a'; for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) { const px = (i + (j % 2) * 0.5 - 0.25) * r * 0.32 * (1 - j * 0.13); g.beginPath(); g.ellipse(px, -r * 0.35 + j * r * 0.29, 1.8, 3.4, 0, 0, 7); g.fill(); }
    g.fillStyle = '#4c8130'; for (let i = 0; i < 6; i++) { const a = -2.9 + i * 0.52; g.beginPath(); g.moveTo(-6, -r * 0.7); g.lineTo(Math.cos(a) * r * 0.75, -r * 0.62 + Math.sin(a) * -r * 0.3); g.lineTo(6, -r * 0.7); g.fill(); }
    g.restore();
  }
};

const HOE = 1.42;
/** Along +y with the grip end at 0. The blade is at the top and faces -z. */
export function createHoe(): Group {
  const g = new Group(), wood = new MeshStandardNodeMaterial({ map: ash(), roughness: 0.72 }), steel = new MeshStandardNodeMaterial({ color: 0x8a8580, roughness: 0.6, metalness: 0.35 }), edge = new MeshStandardNodeMaterial({ color: 0xd6d3cc, roughness: 0.35, metalness: 0.5 });
  const add = (geo: BufferGeometry, m: MeshStandardNodeMaterial) => { const o = new Mesh(geo, m); g.add(o); return o; };
  add(new CylinderGeometry(0.0145, 0.0165, HOE, 14, 6).translate(0, HOE / 2, 0), wood);
  add(new SphereGeometry(0.0168, 14, 8).scale(1, 0.6, 1), wood);
  add(new CylinderGeometry(0.0165, 0.018, 0.13, 14).translate(0, HOE - 0.05, 0), steel);
  add(new TubeGeometry(new CatmullRomCurve3([v(0, HOE, 0), v(0, HOE + 0.06, 0.004), v(0, HOE + 0.105, -0.02), v(0, HOE + 0.1, -0.075)]), 14, 0.0075, 8), steel);
  const blade = new BoxGeometry(0.165, 0.006, 0.125, 8, 1, 4), p = blade.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - p.getX(i) ** 2 * 1.4 - (p.getZ(i) - 0.06) ** 2 * 0.9); // dished a little
  blade.computeVertexNormals();
  const plate = add(blade, steel), lip = add(new BoxGeometry(0.165, 0.004, 0.014, 8), edge);
  for (const o of [plate, lip]) { o.position.set(0, HOE + 0.097, -0.135); o.rotation.x = -0.32; }
  lip.position.set(0, HOE + 0.072, -0.196);
  return g;
}

/** Where the tomatoes lie in the basket, from the bottom up. */
export function heap(): Vector3[] {
  const at: Vector3[] = [], r = (i: number) => Math.abs(Math.sin(i * 91.7) * 43758.5) % 1;
  for (const [layer, nx, nz] of [[0, 4, 3], [1, 4, 3], [2, 4, 3], [3, 3, 2]]) for (let i = 0; i < nx * nz; i++) {
    const x = (i % nx) - (nx - 1) / 2 + (layer % 2) * 0.16, z = Math.floor(i / nx) - (nz - 1) / 2, k = at.length;
    at.push(v(x * 0.078 + (r(k) - 0.5) * 0.014, 0.043 + layer * 0.034 - (x * x + z * z) * (layer > 1 ? 0.006 : 0.001), z * 0.078 + (r(k + 50) - 0.5) * 0.014));
  }
  return at;
}

/** A ripe tomato with its green top. */
export function tomatoSkin(): MeshStandardNodeMaterial {
  const red = new MeshStandardNodeMaterial({ roughness: 0.34 }), paint = attribute('color', 'vec4') as Node<'vec4'>;
  red.colorNode = vec4(paint.w.greaterThan(0.5).select(vec3(0.6, 0.03, 0.012), paint.xyz.mul(paint.xyz)), 1);
  return red;
}

/** How long an ear is (m), and how many of them a basket shows. */
export const COB = 0.24, COBS = 12;
/** How long a carrot and a potato are (m). */
export const CARROT = 0.2, SPUD = 0.105;
/** How wide an onion, a head of lettuce and a strawberry are (m). */
export const ONION = 0.095, HEAD = 0.25, BERRY = 0.045;
/** Lettuce is big: this many are drawn as one. */
export const HEADED = 4;
/** Ears or carrots laid side by side across a basket, four to a layer. */
export function layCobs(cob: Cob, long = COB): InstancedMesh {
  const m = new InstancedMesh(cob.geometry, cob.material, COBS), put = new Matrix4();
  for (let i = 0; i < COBS; i++) m.setMatrixAt(i, put.compose(v(((i * 0.37) % 1 - 0.5) * 0.03, 0.05 + Math.floor(i / 4) * 0.045, ((i % 4) - 1.5) * 0.056), new Quaternion().setFromEuler(new Euler(i * 1.9, (i % 2) * Math.PI + Math.sin(i * 2.3) * 0.16, 0)), v(long, long, long)));
  return m;
}
/** Show `n` of them, as many as there are places for, `up` metres above the bottom. Returns how high the next lot goes. */
export function pileUp(m: InstancedMesh, n: number, up: number): number { m.count = Math.max(0, Math.min(m.instanceMatrix.count, n)); m.visible = m.count > 0; m.position.y = up; return up + Math.ceil(m.count / 12) * 0.034; }

const UP = v(0, 1, 0);
/** How much bigger the rod is than it was in Least Concern. */
const ROD = 1.9;

export type Held = {
  object: Group;
  /** Swing the hoe. `land` runs when the blade hits. False if it is still swinging. */
  swing(land: () => void): boolean;
  /** A short dip of the right hand: dropping a seed. */
  dip(): void;
  /** Reach out and bring a tomato or an ear back from this place in the world. */
  take(from: Vector3, crop: CropId): void;
  update(dt: number, camera: Camera, s: { tool: Tool; pour: boolean; moving: number; basket: Goods; /** How fast the hoe swings: 1 is the usual. */ pace: number }): void;
  /** Where the water comes out, in the world. */
  spout(out: Vector3): Vector3;
  /** The fishing rod: seconds since a cast began, how far it is held up, and how hard the line pulls. */
  readonly rod: { swing: number; lift: number; pull: number };
  /** The bow: how far it is drawn. */
  readonly bow: { draw: number };
  /** Put on, or take off, the buckskin coat, the boar-hide gloves and the bear suit. */
  dress(coat: boolean, gloves: boolean, suit: boolean): void;
  /** The tip of the rod, in the world. */
  tip(out: Vector3): Vector3;
  /** 0 to 1, how far the can is tipped. */
  readonly tipped: number;
  ready(on: boolean): void;
};

export async function createHeld(fruit: BufferGeometry, loose: Loose): Promise<Held> {
  const loader = new GLTFLoader(), [left, right, can, basket, pole] = await Promise.all(['left-hand', 'right-hand', 'watering-can', 'basket', '../fishing/rod'].map((n) => loader.loadAsync(`${BASE}${n}.glb`).then((g) => g.scene)));
  const glove = new MeshStandardNodeMaterial({ map: leather(), roughness: 0.88 }), sleeveMap = flannel(), sleeve = new MeshStandardNodeMaterial({ map: sleeveMap, roughness: 0.95 });
  glove.map!.repeat.set(3, 3); sleeveMap.repeat.set(4, 6);
  const L = new Hand(left, false, glove, sleeve), R = new Hand(right, true, glove, sleeve);
  for (const h of [L, R]) h.grow(new MeshStandardNodeMaterial({ color: 0x1b1613, roughness: 0.35 }));
  const object = new Group(), rig = new Group(), tools = Object.fromEntries(TOOLS.map((t) => [t, new Group()])) as Record<Tool, Group>;
  object.name = 'held';
  object.add(rig);
  rig.add(L.root, R.root);
  for (const t of Object.values(tools)) { rig.add(t); t.visible = false; }

  tools.hoe.add(createHoe());
  for (const [tool, picture] of [[tools.seeds, packet('TOMATO', tomatoes)], [tools.corn, packet('CORN', ear)], [tools.carrot, packet('CARROT', carrots)], [tools.potato, packet('POTATO', potatoes)], [tools.onion, packet('ONION', onions)], [tools.lettuce, packet('LETTUCE', lettuces)], [tools.strawberry, packet('BERRY', strawberries)]] as const) tool.add(new Mesh(new BoxGeometry(0.082, 0.115, 0.004), new MeshStandardNodeMaterial({ map: picture, roughness: 0.8 })));
  can.rotation.y = Math.PI; // spout away from you
  tools.can.add(can);
  tools.basket.add(basket);
  pole.scale.setScalar(ROD); pole.rotation.y = -Math.PI / 2; // the reel on your side
  tools.rod.add(pole);
  const rod = { swing: 1, lift: 0, pull: 0 }, bow = { draw: 0 }, buckskin = suede();
  buckskin.repeat.set(2, 3);
  const pelt = fur(), hide = glove.map; pelt.repeat.set(2, 2);
  const cord = new MeshStandardNodeMaterial({ color: 0x2a2622, roughness: 0.9 }), string = [0, 1].map(() => new Mesh(new CylinderGeometry(0.0016, 0.0016, 1, 5).translate(0, 0.5, 0), cord)), arrow = createArrow(), nock = v(0, 0, 0);
  tools.bow.add(await loadBow(), arrow, ...string);
  let aimed = 0;
  const red = tomatoSkin();
  const pile = (g: BufferGeometry, m: Material, size: number) => {
    const all = new InstancedMesh(g, m, BASKET), put = new Matrix4();
    heap().slice(0, BASKET).forEach((p, i) => all.setMatrixAt(i, put.compose(p, new Quaternion().setFromEuler(new Euler(Math.sin(i * 1.3) * 0.9, i * 2.1, Math.sin(i * 2.7) * 0.9)), v(1, 1, 1).multiplyScalar(size + (i % 5) * 0.0025))));
    return all;
  };
  const heads = new InstancedMesh(loose.lettuce.geometry, loose.lettuce.material, 6);
  for (let i = 0; i < 6; i++) heads.setMatrixAt(i, new Matrix4().compose(v(((i % 3) - 1) * 0.1, 0.07, ((i % 2) - 0.5) * 0.13), new Quaternion().setFromEuler(new Euler(0, i * 2.1, 0)), v(HEAD, HEAD, HEAD).multiplyScalar(0.85)));
  /** What is in the basket, from the bottom up. */
  const piles: [CropId, InstancedMesh][] = [['potato', pile(loose.potato.geometry, loose.potato.material, 0.092)], ['onion', pile(loose.onion.geometry, loose.onion.material, 0.086)], ['tomato', pile(fruit, red, 0.078)], ['carrot', layCobs(loose.carrot, CARROT)], ['corn', layCobs(loose.corn)], ['lettuce', heads], ['strawberry', pile(loose.strawberry.geometry, loose.strawberry.material, BERRY)]];
  tools.basket.add(...piles.map(([, m]) => m));
  const fly = (c: keyof Loose, long: number) => { const f = new Mesh(loose[c].geometry, loose[c].material); f.scale.setScalar(long); f.rotation.set(0.5, 0.6, 0.5); return f; };
  const flies: Record<CropId, Mesh> = { tomato: new Mesh(fruit, red), corn: fly('corn', COB), carrot: fly('carrot', CARROT), potato: fly('potato', SPUD), onion: fly('onion', ONION), lettuce: fly('lettuce', HEAD), strawberry: fly('strawberry', BERRY) };
  flies.tomato.scale.setScalar(0.082);
  for (const f of Object.values(flies)) { f.visible = false; object.add(f); }
  let flying = flies.tomato;
  object.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.frustumCulled = false; m.receiveShadow = true; const old = m.material as MeshStandardMaterial; if (old.map) old.map.anisotropy = 4; } });

  let shown: Tool = 'hands', down = 1, swingT = SWING, hit: (() => void) | null = null, dipT = 1, tip = 0, bob = 0, sway = 0, flyT = 1, reach = 0;
  const from = new Vector3(), home = new Vector3(), tmp = new Vector3();
  const ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;

  /** Hands on the tool, in the rig's space (metres from the eye: x right, y up, -z ahead). */
  const pose = (tool: Tool) => {
    const g = tools[tool];
    L.root.visible = tool === 'hoe' || tool === 'bow' || !!SEED[tool] || tool === 'basket';
    R.root.visible = tool !== 'hands' && tool !== 'basket' && tool !== 'box' && tool !== 'barrel' ? true : reach > 0.01;
    g.updateMatrix();
    const on = (p: Vector3) => p.applyMatrix4(g.matrix), way = (p: Vector3) => p.applyQuaternion(g.quaternion);
    if (tool === 'hoe') {
      R.curl(FIST); L.curl(FIST);
      R.grip(on(v(0, 0.12, 0)), way(v(0, 1, 0)), way(v(-1, 0, -0.35)), 0.03);
      L.grip(on(v(0, 0.52, 0)), way(v(0, 1, 0)), way(v(1, 0, 0.1)), 0.03);
      R.elbow(v(0.5, -0.62, 0.12)); L.elbow(v(-0.3, -0.95, -0.2));
    } else if (SEED[tool]) {
      L.curl(WIDE); R.curl(PINCH);
      L.grip(on(v(-0.012, -0.045, -0.012)), way(v(0.55, 0.8, 0.25)), way(v(0.75, 0.25, -0.5)), 0.03);
      const d = Math.sin(Math.min(1, dipT) * Math.PI);
      R.grip(v(mix(0.17, 0.07, d), mix(-0.2, -0.2, d), mix(-0.48, -0.58, d)), v(-1, -0.15, 0.1), v(-0.3, 0, -0.95), 0.05);
      R.elbow(v(0.42, -0.6, 0.1)); L.elbow(v(-0.4, -0.6, 0.05));
    } else if (tool === 'can') {
      R.curl(FIST);
      R.grip(on(v(0, 0.135, 0.158)), way(v(0, 0.85, -0.55)), way(v(-1, 0, 0)), 0.03);
      R.elbow(v(0.52, -0.55, 0.2));
    } else if (tool === 'rod') {
      R.curl(FIST);
      R.grip(on(v(0, 0.03, 0)), way(v(0, 1, 0)), way(v(-1, 0, 0)), 0.03);
      R.elbow(v(0.5, -0.6, 0.15));
    } else if (tool === 'bow') {
      L.curl(FIST); R.curl(PINCH);
      L.grip(on(v(0, -0.03, -0.085)), way(v(0, 1, 0)), way(v(0.95, 0, -0.3)), 0.03);
      R.grip(on(v(0.012, -0.01, nock.z + 0.012)), way(v(-0.25, 0.95, 0)), way(v(-0.95, -0.1, -0.35)), 0.05);
      L.elbow(v(-0.42, -0.5, 0.1)); R.elbow(v(0.55, -0.42, 0.25));
    } else if (tool === 'basket') {
      L.curl(WIDE);
      L.grip(on(v(-0.187, 0.098, 0.02)), way(v(0, 0.25, -1)), way(v(0.45, -1, 0)), 0.024);
      L.elbow(v(-0.55, -0.5, 0.2));
      if (reach > 0.01) { R.curl(PINCH); R.grip(v(mix(0.34, 0.1, reach), mix(-0.5, -0.16, reach), mix(-0.25, -0.55, reach)), v(-0.7, 0.6, -0.1), v(-0.25, 0.1, -1), 0.05); R.elbow(v(0.5, -0.65, 0.1)); }
    }
  };

  return {
    object, rod, bow,
    dress(coat, gloves, suit) {
      sleeve.map = suit ? pelt : coat ? buckskin : sleeveMap; glove.map = suit ? pelt : hide; glove.color.set(suit || !gloves ? 0xffffff : 0x6f5a49);
      if (L.claws.visible !== suit) for (const h of [L, R]) { h.claws.visible = suit; h.tips.forEach((t) => { t.visible = suit; }); h.forearm.scale.set(suit ? 1.2 : 0.86, 1, suit ? 1.3 : 1); }
    },
    tip: (out) => tools.rod.localToWorld(out.set(0, 0.675 * ROD, 0)),
    get tipped() { return tip; },
    swing(land) { if (swingT < SWING) return false; swingT = 0; hit = land; return true; },
    dip() { dipT = 0; },
    take(p, crop) { from.copy(p); flyT = 0; flying.visible = false; flying = flies[crop]; },
    spout: (out) => can.localToWorld(out.set(0, 0.17, 0.268)),
    update(dt, camera, s) {
      object.position.copy(camera.position); object.quaternion.copy(camera.quaternion);
      // put one thing down before the next comes up
      if (s.tool !== shown) { down += dt * 6.5; if (down >= 1) { down = 1; tools[shown].visible = false; shown = s.tool; swingT = SWING; hit = null; tools[shown].visible = true; } } else down = Math.max(0, down - dt * 5);
      if (swingT < SWING) { const was = swingT; swingT += dt * s.pace; if (was < LAND && swingT >= LAND) { hit?.(); hit = null; } }
      dipT = Math.min(1, dipT + dt * 2.8);
      flyT = Math.min(1, flyT + dt * 2.6);
      reach = flyT < 1 ? Math.sin(Math.min(1, flyT * 1.15) * Math.PI) : 0;
      tip += (Number(s.pour && shown === 'can' && down < 0.2) - tip) * Math.min(1, dt * 9);
      bob += dt * (1.6 + s.moving * 2.1); sway += (s.moving - sway) * Math.min(1, dt * 8);
      const step = Math.min(1.4, sway / 3);
      rig.position.set(Math.cos(bob) * 0.007 * step, -Math.abs(Math.sin(bob)) * 0.014 * step + Math.sin(bob * 0.7) * 0.0018 - ease(down) * 0.55, 0);
      const h = tools.hoe;
      if (shown === 'hoe') {
        // up over the shoulder, down hard, then a drag back toward you
        const t = swingT, lift = ease(Math.min(1, t / 0.2)) * (1 - ease(Math.min(1, Math.max(0, (t - 0.2) / (LAND - 0.2))))), dig = t >= SWING ? 0 : ease(Math.min(1, Math.max(0, (t - 0.24) / (LAND - 0.24)))) * (1 - ease(Math.max(0, (t - LAND - 0.05) / (SWING - LAND - 0.05))));
        h.position.set(mix(0.3, 0.16, Math.max(lift, dig)), -0.4 - lift * 0.05 + dig * 0.03, -0.26 - lift * 0.05 - dig * 0.22);
        h.rotation.set(-1.02 + lift * 0.55 - dig * 0.27, 0, mix(0.34, 0.08, Math.max(lift, dig)), 'YXZ');
      }
      for (const n of TOOLS) if (SEED[n]) { const t = tools[n]; t.position.set(-0.13, -0.17, -0.44); t.rotation.set(-0.25, 0.32, 0.12); }
      tools.can.position.set(mix(0.24, 0.17, tip), mix(-0.34, -0.3, tip), mix(-0.62, -0.64, tip)); tools.can.rotation.set(-tip * 0.42, mix(0.32, 0.12, tip), 0, 'YXZ');
      if (shown === 'rod') { // back over the shoulder and out, then up while a fish is on
        const c = rod.swing, back = ease(Math.min(1, c / 0.2)) * (1 - ease(Math.min(1, Math.max(0, (c - 0.2) / 0.16))));
        tools.rod.position.set(0.22, -0.27 + rod.lift * 0.04, -0.46);
        tools.rod.rotation.set(-1.02 + back * 1.3 + rod.lift * 0.5 - rod.pull * 0.22 + Math.sin(bob * 23) * 0.012 * rod.pull, 0.05, 0.1, 'YXZ');
      }
      aimed += (Number(bow.draw > 0) - aimed) * Math.min(1, dt * 10);
      if (shown === 'bow') { // low and slanted across you, then up under your eye
        tools.bow.position.set(mix(-0.1, 0.03, aimed), mix(-0.27, -0.13, aimed), mix(-0.62, -0.66, aimed)); tools.bow.rotation.set(mix(-0.12, 0.012, aimed), mix(0.12, 0.02, aimed), mix(-0.75, -0.24, aimed), 'YXZ');
        nock.set(0, 0.03, 0.105 + ease(bow.draw) * 0.34); arrow.position.copy(nock);
        string.forEach((s, i) => { tmp.set(0, (i ? -1 : 1) * 0.24 * BOW, 0.105).sub(nock); s.position.copy(nock); s.scale.y = tmp.length(); s.quaternion.setFromUnitVectors(UP, tmp.normalize()); });
      }
      tools.basket.position.set(-0.05, -0.335, -0.7); tools.basket.rotation.set(0.42, 0.1, 0);
      piles.reduce((up, [c, m]) => { const n = s.basket[c] - Number(flyT < 0.98 && flying === flies[c]); return pileUp(m, c === 'lettuce' ? Math.ceil(n / HEADED) : n, up); }, 0);
      if (shown !== 'hands' || reach > 0.01) pose(shown); else L.root.visible = R.root.visible = false;
      flying.visible = flyT < 1;
      if (flyT < 1) {
        home.set(-0.04, -0.27, -0.6);
        const k = ease(Math.max(0, (flyT - 0.25) / 0.75));
        object.updateMatrixWorld();
        flying.position.copy(object.worldToLocal(tmp.copy(from))).lerp(home, k);
        flying.position.y += Math.sin(k * Math.PI) * 0.1;
      }
      object.updateMatrixWorld();
    },
    ready(on) { for (const t of Object.values(tools)) t.visible = on; L.root.visible = R.root.visible = on; for (const f of Object.values(flies)) f.visible = on; for (const [, m] of piles) { m.visible = on; if (on) m.count = Math.max(1, m.count); } if (!on) tools[shown].visible = true; },
  };
}

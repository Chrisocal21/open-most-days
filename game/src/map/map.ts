/** The M map: the model on its table, pins for the named places, and an arrow for you. Drag turns it, the wheel zooms. */
import { PerspectiveCamera, Vector3, type Object3D, type WebGPURenderer } from 'three/webgpu';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Landscape } from '../land';
import { createMapModel, type MapModel } from './model';
import { PLACES, onMap, pageTurn, type Place } from './places';

const NEAR = 170, FAR = 4200, GLIDE = 0.9;
export type You = { x: number; z: number; yaw: number };
export type WorldMap = {
  readonly open: boolean;
  show(you: You): Promise<void>;
  hide(): void;
  /** Draw it, instead of the game. */
  render(dt: number): void;
};

const el = <T extends keyof HTMLElementTagNameMap>(tag: T, name: string, text = '') => { const e = document.createElement(tag); e.className = name; e.textContent = text; return e; };

export function createMap(land: Landscape, buildings: Object3D, on: { go(place: Place): void; close(): void }, more: Place[] = [], lines: () => Parameters<MapModel['lines']>[0] = () => []): WorldMap {
  const places = [...PLACES, ...more]; // `more` may move about
  const renderer: WebGPURenderer = land.renderer, camera = new PerspectiveCamera(38, 1, 10, 6000);
  const root = el('div', ''), drag = el('div', 'drag'), pins = el('div', 'pins'), head = el('div', 'head', 'Home and around'), keys = el('div', 'help', 'Drag to turn. Scroll to zoom. Right-drag to slide.'), wait = el('div', 'wait', 'Unfolding the map...');
  root.id = 'map';
  root.hidden = true;
  const close = el('button', 'close', 'Close (M)'), card = el('div', 'card'), title = el('h2', ''), about = el('p', ''), go = el('button', 'go', 'Go there');
  close.type = go.type = 'button';
  card.append(title, about, go);
  card.hidden = true;
  const arrow = el('div', 'you');
  arrow.innerHTML = '<svg viewBox="-12 -14 24 28" aria-hidden="true"><path d="M0-12 9 10 0 5-9 10Z"/></svg><span>You</span>';
  root.append(drag, pins, head, keys, close, card, wait);
  document.body.append(root);

  const controls = new OrbitControls(camera, drag);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, minDistance: NEAR, maxDistance: FAR, minPolarAngle: 0.15, maxPolarAngle: 1.36, screenSpacePanning: false, zoomToCursor: true, rotateSpeed: 0.55, enabled: false });

  let model: MapModel | null = null, open = false, picked: Place | null = null, you: You = { x: 0, z: 0, yaw: 0 };
  /** A move in progress: where the camera and its target come from and go to. */
  let glide: { t: number; eye: Vector3; at: Vector3; toEye: Vector3; toAt: Vector3 } | null = null;
  const move = (at: Vector3, away: number, tilt = camera.position.distanceTo(controls.target) > 1 ? controls.getPolarAngle() : 0.8, turn = controls.getAzimuthalAngle()) => {
    const flat = Math.sin(tilt) * away, eye = new Vector3(at.x + Math.sin(turn) * flat, at.y + Math.cos(tilt) * away, at.z + Math.cos(turn) * flat);
    glide = { t: 0, eye: camera.position.clone(), at: controls.target.clone(), toEye: eye, toAt: at };
  };
  const pick = (p: Place | null) => {
    picked = p;
    card.hidden = !p;
    for (const [i, b] of buttons.entries()) b.classList.toggle('on', places[i] === p);
    if (!p) return;
    title.textContent = p.name;
    about.textContent = p.about;
    move(new Vector3(p.x, model!.top(p.x, p.z), p.z), Math.min(560, camera.position.distanceTo(controls.target)), Math.min(0.75, controls.getPolarAngle())); // high enough to see over the trees
  };
  const buttons = places.map((p) => {
    const b = el('button', p.yours ? 'pin yours' : 'pin');
    b.type = 'button';
    b.append(el('span', '', p.name), el('i', ''));
    b.addEventListener('click', () => pick(p));
    pins.append(b);
    return b;
  });
  /** Whose land is whose changes as you play. */
  const relabel = () => places.forEach((p, i) => { const b = buttons[i]; b.classList.toggle('yours', !!p.yours); b.classList.toggle('sale', !!p.sale); b.firstChild!.textContent = p.sale ? `${p.name}, $${p.sale.toLocaleString('en-US')}` : p.name; });
  const key = el('div', 'key');
  for (const [name, text] of [['mine', 'Yours'], ['sale', 'For sale'], ['theirs', 'Neighbors']]) { const row = el('span', name); row.append(el('i', ''), text); key.append(row); }
  root.append(key);
  pins.append(arrow);
  drag.addEventListener('pointerdown', () => { glide = null; });
  drag.addEventListener('wheel', () => { glide = null; }, { passive: true });
  close.addEventListener('click', () => on.close());
  go.addEventListener('click', () => { if (picked) on.go(picked); });

  const p = new Vector3(), page = { x: 0, y: 0 };
  /** Where a point on the model is on the page, or null behind the camera. */
  const spot = (x: number, y: number, z: number) => {
    p.set(x, y, z).project(camera);
    if (p.z > 1) return null;
    return { x: ((p.x + 1) / 2) * page.x, y: ((1 - p.y) / 2) * page.y };
  };
  const label = () => {
    page.x = root.clientWidth; page.y = root.clientHeight;
    places.forEach((place, i) => {
      const s = spot(place.x, model!.top(place.x, place.z) + 14, place.z), b = buttons[i];
      b.style.visibility = s ? 'visible' : 'hidden';
      if (s) b.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
    });
    const y = model!.top(you.x, you.z) + 6, here = spot(you.x, y, you.z), ahead = spot(you.x - Math.sin(you.yaw) * 12, y, you.z - Math.cos(you.yaw) * 12);
    arrow.style.visibility = here && ahead ? 'visible' : 'hidden';
    if (here && ahead) {
      arrow.style.transform = `translate(${here.x.toFixed(1)}px, ${here.y.toFixed(1)}px)`;
      (arrow.firstChild as SVGElement).style.transform = `rotate(${pageTurn(here, ahead).toFixed(3)}rad)`;
    }
  };

  return {
    get open() { return open; },
    async show(at) {
      if (open) return;
      open = true;
      you = at;
      pick(null); relabel(); model?.lines(lines());
      root.hidden = false;
      controls.enabled = true;
      if (!model) {
        root.classList.add('making');
        await new Promise((r) => setTimeout(r, 60)); // let the words show first
        const made = createMapModel(land, buildings);
        made.lines(lines());
        camera.aspect = root.clientWidth / Math.max(1, root.clientHeight);
        await renderer.compileAsync(made.scene, camera);
        model = made;
        root.classList.remove('making');
      }
      // open over you, then pull back to the whole square mile
      const near = new Vector3(you.x, model.top(you.x, you.z), you.z);
      controls.target.copy(near);
      camera.position.set(near.x, near.y + 420, near.z + 340);
      move(new Vector3(0, 0, 60), 2050 * Math.max(1, 1.6 / Math.max(0.5, camera.aspect)), 0.76, 0);
    },
    hide() {
      open = false;
      root.hidden = true;
      controls.enabled = false;
      glide = null;
    },
    render(dt) {
      if (!model) return;
      camera.aspect = root.clientWidth / Math.max(1, root.clientHeight);
      camera.updateProjectionMatrix();
      if (glide) {
        glide.t = Math.min(1, glide.t + dt / GLIDE);
        const k = glide.t * glide.t * (3 - 2 * glide.t);
        camera.position.lerpVectors(glide.eye, glide.toEye, k);
        controls.target.lerpVectors(glide.at, glide.toAt, k);
        if (glide.t === 1) glide = null;
      }
      const t = controls.target, x = onMap(t.x), z = onMap(t.z);
      camera.position.x += x - t.x; camera.position.z += z - t.z; // slide only as far as the edge
      t.set(x, t.y, z);
      controls.update();
      camera.updateMatrixWorld();
      label();
      const exposure = renderer.toneMappingExposure;
      renderer.toneMappingExposure = 1;
      try { renderer.render(model.scene, camera); } finally { renderer.toneMappingExposure = exposure; }
    },
  };
}

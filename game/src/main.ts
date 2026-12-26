/** Open Most Days: load the first square mile and walk around it. */
import { PRESETS, WORLD_QUALITY, createAmbience, createLandscape, gpuDone, pacing, viewpointPose, type LoadStage, type Tier } from './land';
import { fpsMeter } from './fps';
import { Footsteps } from './player/footsteps';
import { Walker } from './player/walker';
import { SQUARE_0_0 } from './world/square_0_0';
import './style.css';

const STAGES: Record<LoadStage, string> = {
  shape: 'Laying out the square mile', erode: 'Letting it rain for a few thousand years', carve: 'Running the river', biomes: 'Seeding the pasture',
  scatter: 'Planting the woods', plants: 'Growing the trees', textures: 'Hauling in dirt', trees: 'Painting the far tree line', shaders: 'Waiting on the light',
};
const LOOK = 0.0022;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), cover = $('cover'), say = $('say'), place = $('place');

const picked = new URLSearchParams(location.search).get('tier');
const tier: Tier = picked === 'medium' || picked === 'high' ? picked : 'low';

async function main() {
  if (!navigator.gpu) throw new Error('This needs WebGPU. Try a recent Chrome or Edge.');
  const land = await createLandscape({ canvas, tier, layout: SQUARE_0_0, onProgress: (stage) => (say.textContent = `${STAGES[stage]}...`) });
  const { camera, renderer, valley } = land;
  land.setHour(PRESETS.golden - 1);
  window.addEventListener('resize', land.resize);
  const lost = renderer.onDeviceLost.bind(renderer);
  renderer.onDeviceLost = (info) => {
    lost(info);
    void renderer.setAnimationLoop(null);
    fail(new Error('The graphics chip stopped responding. Reload the page.'));
  };

  const player = new Walker(valley), steps = new Footsteps(valley), ambience = createAmbience(land);
  const goTo = (i: number) => {
    const v = SQUARE_0_0.viewpoints[i];
    if (!v) return;
    const pose = viewpointPose(v, valley);
    player.place(v.pos.x, v.pos.z, pose.yaw, pose.pitch);
    place.textContent = v.name;
    place.classList.remove('show');
    void place.offsetWidth; // restart the fade
    place.classList.add('show');
  };

  const pace = pacing({ renderer, min: WORLD_QUALITY[tier].minScale, tier, measure: false, done: gpuDone(renderer), remember: () => {}, label: () => {} });
  const info = (renderer.backend as unknown as { device?: { adapterInfo?: GPUAdapterInfo } }).device?.adapterInfo;
  const meter = fpsMeter({ tier, canvas, scale: () => pace.scale, chip: [info?.vendor, info?.architecture, info?.description].filter(Boolean).join(' ') || 'unknown' });

  const keys = new Set<string>(), playing = () => document.pointerLockElement === canvas;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F9') { e.preventDefault(); if (!e.repeat) meter.test(); return; }
    if (!playing()) return;
    if (e.code === 'Space') e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    const n = /^Digit(\d)$/.exec(e.code);
    if (n) goTo((Number(n[1]) + 9) % 10);
    if (e.code === 'KeyT') land.setHour((land.clock.hour + 3) % 24);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('mousemove', (e) => { if (playing()) player.look(e.movementX * LOOK, e.movementY * LOOK); });
  document.addEventListener('pointerlockchange', () => {
    keys.clear();
    cover.classList.toggle('gone', playing());
  });
  const enter = () => {
    steps.start();
    void ambience.resume();
    void canvas.requestPointerLock()?.catch?.(() => {}); // refused for a moment after Esc: the next click works
  };
  cover.addEventListener('click', enter);

  const axis = (plus: string, minus: string) => Number(keys.has(plus)) - Number(keys.has(minus));
  let last = performance.now();
  goTo(0);
  renderer.setAnimationLoop((now: number) => {
    const t0 = performance.now(), dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    meter.frame(now);
    // C to crouch, not Ctrl: Ctrl and W together would close the tab
    player.update(dt, { forward: axis('KeyW', 'KeyS'), strafe: axis('KeyD', 'KeyA'), run: keys.has('ShiftLeft') || keys.has('ShiftRight'), crouch: keys.has('KeyC'), jump: keys.has('Space') });
    camera.position.set(player.x, player.eyeY, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    steps.update(dt, player);
    land.update(dt);
    ambience.update(dt);
    if (canvas.width === 0) return;
    land.render();
    pace.frame(dt, t0);
  });
  cover.classList.add('ready');
  say.textContent = 'Click to walk';
  if (import.meta.env.DEV) Object.assign(window, { omd: { land, player, goTo } }); // for looking around from the browser console
  await land.compileRest();
}

function fail(e: Error) {
  console.error(e);
  cover.classList.remove('gone', 'ready');
  say.textContent = e.message;
}
main().catch(fail);

/** Open Most Days: load the first square mile and walk around it. */
import { PRESETS, WORLD_QUALITY, createAmbience, createLandscape, gpuDone, pacing, viewpointPose, type LoadStage, type Tier } from './land';
import { fpsMeter } from './fps';
import { elevationDeg, sunDirection } from './land/world/clock';
import { FreeFly } from './land/camera/freefly';
import { Footsteps } from './player/footsteps';
import { BODY, DEEP, Walker } from './player/walker';
import { createDeer } from './animals/deerView';
import { Herds } from './animals/herds';
import { createGardening } from './farm/gardening';
import { createBuildings } from './world/buildings';
import { SQUARE_0_0 } from './world/square_0_0';
import './style.css';

const STAGES: Record<LoadStage, string> = {
  shape: 'Laying out the square mile', erode: 'Letting it rain for a few thousand years', carve: 'Running the river', biomes: 'Seeding the pasture',
  scatter: 'Planting the woods', plants: 'Growing the trees', textures: 'Hauling in dirt', trees: 'Painting the far tree line', shaders: 'Waiting on the light',
};
const LOOK = 0.0022;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), cover = $('cover'), say = $('say'), place = $('place'), settings = $<HTMLDialogElement>('settings');
$('open-settings').addEventListener('click', (e) => {
  e.stopPropagation(); // a click on the cover starts the game
  settings.showModal();
});

const picked = new URLSearchParams(location.search).get('tier');
const tier: Tier = picked === 'medium' || picked === 'high' ? picked : 'low';

async function main() {
  if (!navigator.gpu) throw new Error('This needs WebGPU. Try a recent Chrome or Edge.');
  const land = await createLandscape({ canvas, tier, layout: SQUARE_0_0, onProgress: (stage) => (say.textContent = `${STAGES[stage]}...`) });
  const { camera, renderer, valley } = land;
  say.textContent = 'Raising the barns...';
  const farm = await createBuildings(valley, tier);
  land.scene.add(farm.object);
  land.setHour(PRESETS.golden - 1);
  window.addEventListener('resize', land.resize);
  const lost = renderer.onDeviceLost.bind(renderer);
  renderer.onDeviceLost = (info) => {
    lost(info);
    void renderer.setAnimationLoop(null);
    fail(new Error('The graphics chip stopped responding. Reload the page.'));
  };

  const wallPush = farm.wallPush, onDeck = (x: number, z: number) => farm.deckAt(x, z) > valley.heightAt(x, z);
  const player = new Walker({
    ...valley, wallPush,
    heightAt: (x, z) => Math.max(valley.heightAt(x, z), farm.deckAt(x, z)),
    waterDepthAt: (x, z) => (onDeck(x, z) ? 0 : valley.waterDepthAt(x, z)),
  }), steps = new Footsteps(valley), ambience = createAmbience(land);
  const herds = new Herds({ ...valley, wallPush }, land.clock.hour, Date.now()), deer = await createDeer(herds.deer, valley.heightAt, tier);
  land.scene.add(deer.object);
  say.textContent = 'Fetching the hoe...';
  const gardening = await createGardening(valley, land.clock.hours, { bar: $('tools'), hint: $('hint'), dot: $('dot') });
  land.scene.add(gardening.view.object, gardening.held.object);
  let fly: FreeFly | null = null;
  const sign = (text: string) => {
    place.textContent = text;
    place.classList.remove('show');
    void place.offsetWidth; // restart the fade
    place.classList.add('show');
  };
  const goTo = (i: number) => {
    const v = SQUARE_0_0.viewpoints[i];
    if (!v) return;
    const pose = viewpointPose(v, valley);
    player.place(v.pos.x, v.pos.z, pose.yaw, pose.pitch);
    if (fly) fly = new FreeFly({ x: v.pos.x, y: player.eyeY + 12, z: v.pos.z }, pose.yaw, pose.pitch);
    sign(v.name);
  };
  /** Flying: a camera that goes anywhere, for looking the place over. F again lands you where you are, or back where you left if that is deep water. */
  const toggleFly = () => {
    if (!fly) {
      fly = new FreeFly({ x: player.x, y: player.eyeY + 2, z: player.z }, player.yaw, player.pitch);
      sign('Flying');
      return;
    }
    const { pos: { x, z }, yaw, pitch } = fly, ok = valley.waterDepthAt(x, z) <= DEEP || onDeck(x, z), spot = (ok && wallPush(x, z, BODY)) || { x, z };
    player.place(ok ? spot.x : player.x, ok ? spot.z : player.z, yaw, pitch);
    fly = null;
    sign('Walking');
  };

  const pace = pacing({ renderer, min: WORLD_QUALITY[tier].minScale, tier, measure: false, done: gpuDone(renderer), remember: () => {}, label: () => {} });
  const info = (renderer.backend as unknown as { device?: { adapterInfo?: GPUAdapterInfo } }).device?.adapterInfo;
  const meter = fpsMeter({ tier, canvas, scale: () => pace.scale, chip: [info?.vendor, info?.architecture, info?.description].filter(Boolean).join(' ') || 'unknown' });

  const turn = { yaw: 0, pitch: 0 }; // mouse movement since the last frame, for flying
  const keys = new Set<string>(), playing = () => document.pointerLockElement === canvas;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F9') { e.preventDefault(); if (!e.repeat) meter.test(); return; }
    if (!playing()) return;
    if (e.code === 'Space') e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    const n = /^Digit(\d)$/.exec(e.code);
    if (n) goTo((Number(n[1]) + 9) % 10);
    if (e.code === 'KeyF') toggleFly();
    if (e.code === 'KeyQ' && !fly) gardening.turn(1);
    if (e.code === 'KeyT') land.setHour((land.clock.hour + 3) % 24);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); gardening.press(false); });
  window.addEventListener('wheel', (e) => { if (playing() && !fly && e.deltaY) gardening.turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  window.addEventListener('mousedown', (e) => { if (playing() && e.button === 0) gardening.press(true); });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) gardening.press(false); });
  document.addEventListener('mousemove', (e) => { if (playing()) { if (fly) { turn.yaw -= e.movementX * LOOK; turn.pitch -= e.movementY * LOOK; } else player.look(e.movementX * LOOK, e.movementY * LOOK); } });
  document.addEventListener('pointerlockchange', () => {
    keys.clear();
    gardening.press(false);
    if (!playing()) void gardening.save();
    cover.classList.toggle('gone', playing());
  });
  const enter = () => {
    steps.start();
    gardening.sounds.start();
    void ambience.resume();
    void canvas.requestPointerLock()?.catch?.(() => {}); // refused for a moment after Esc: the next click works
  };
  cover.addEventListener('click', enter);

  const axis = (plus: string, minus: string) => Number(keys.has(plus)) - Number(keys.has(minus));
  let last = performance.now(), drawn = 0;
  goTo(0);
  camera.position.set(player.x, player.eyeY, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  farm.update(0, camera);
  herds.update(0, land.clock.hour, camera.position, null);
  deer.update(0, camera);
  deer.ready(true);
  gardening.update(0, camera, land.clock.hours, { speed: 0 });
  gardening.ready(true);
  await land.warm(); // the first frame's work happens behind the cover, not after the click
  deer.ready(false);
  gardening.ready(false);
  last = performance.now();
  renderer.setAnimationLoop((now: number) => {
    const t0 = performance.now(), dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    meter.frame(now);
    // C to crouch, not Ctrl: Ctrl and W together would close the tab
    const forward = axis('KeyW', 'KeyS'), strafe = axis('KeyD', 'KeyA'), fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (fly) {
      const n = Math.max(1, Math.hypot(forward, strafe)), up = Math.max(axis('Space', 'KeyC'), Number(keys.has('KeyE'))) - Number(keys.has('KeyQ'));
      fly.update(dt, { move: { x: strafe / n, y: Math.max(-1, Math.min(1, up)), z: forward / n }, look: { ...turn }, fast, toggleWalk: false }, valley);
      fly.apply(camera);
    } else {
      player.update(dt, { forward, strafe, run: fast, crouch: keys.has('KeyC'), jump: keys.has('Space') });
      camera.position.set(player.x, player.eyeY, player.z);
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
      steps.update(dt, player);
    }
    turn.yaw = turn.pitch = 0;
    const sun = elevationDeg(sunDirection(land.clock.hour));
    farm.setNight(Math.min(1, Math.max(0, (3 - sun) / 7)));
    farm.update(dt, camera);
    herds.update(dt, land.clock.hour, camera.position, fly ? null : { x: player.x, z: player.z, crouching: player.crouched > 0.5, running: player.running, moving: player.speed > 0.2 });
    deer.update(dt, camera);
    land.update(dt);
    gardening.update(dt, camera, land.clock.hours, fly ? null : { speed: player.speed });
    ambience.update(dt);
    if (canvas.width === 0) return;
    land.render();
    if (++drawn === 3) $('still').classList.add('gone'); // the real view is on screen: fade the photo out
    pace.frame(dt, t0);
  });
  cover.classList.add('ready');
  say.textContent = 'Click to walk';
  if (import.meta.env.DEV) Object.assign(window, { omd: { land, player, herds, gardening, goTo, view: (x: number, y: number, z: number, yaw: number, pitch: number) => { fly = new FreeFly({ x, y, z }, yaw, pitch); } } }); // for looking around from the browser console
  await land.compileRest();
}

function fail(e: Error) {
  console.error(e);
  cover.classList.remove('gone', 'ready');
  say.textContent = e.message;
}
main().catch(fail);

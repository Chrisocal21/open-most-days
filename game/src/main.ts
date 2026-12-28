/** Open Most Days: load the first square mile and walk around it. */
import { errors, event, events } from './report/log'; // first, so it hears every error
import { PRESETS, WORLD_QUALITY, createAmbience, createLandscape, gpuDone, pacing, remember, stored, viewpointPose, type LoadStage, type Tier, type Viewpoint } from './land';
import { fpsMeter } from './fps';
import { DEFAULT_SPEED, elevationDeg, sunDirection } from './land/world/clock';
import { FreeFly } from './land/camera/freefly';
import { Knocked } from './player/knocked';
import { BODY, DEEP, Walker } from './player/walker';
import { createAnimals } from './animals/animalView';
import { Herds } from './animals/herds';
import { CLEARED, bunkLevel } from './farm/base';
import { bunkFloor, bunkRoof } from './farm/bunk';
import { bridgeFloor } from './farm/bridge';
import type { Garden } from './farm/garden';
import { list } from './farm/needs';
import { createCrew, type Crew } from './farm/crew';
import { Pace } from './farm/time';
import { dropHalf, worn } from './farm/hunt';
import { MARKET_LOTS, MARKET_SITE, MARKET_YARD, SHOP_YARD, SMOKE_YARD } from './farm/stand';
import { createDriving, type Driving } from './farm/driving';
import { createHunting, type Hunting } from './farm/hunting';
import { createFishery } from './farm/fishery';
import { createFishing } from './farm/fishingView';
import { createGardening, type Gardening } from './farm/gardening';
import { hardRefreshed } from './farm/fresh';
import { clearFarm, pack, rawFarm } from './farm/save';
import { Watch, firstPick, readChoice, readPick, type Pick } from './graphics/auto';
import { chip as findChip, chipName, probe } from './graphics/probe';
import { readComputer, readFiles } from './report/computer';
import { createIntro } from './intro/intro';
import { LENGTH, SHOTS, STARTS, filmAt } from './report/film';
import { Recorder, summarize } from './report/recorder';
import { fileName, write, type Report } from './report/report';
import { createShow, download } from './report/show';
import { createMap } from './map/map';
import { bridgePin, landLines, landPins } from './map/places';
import { createBuildings } from './world/buildings';
import { SQUARE_0_0 } from './world/square_0_0';
import './style.css';

const STAGES: Record<LoadStage, string> = {
  shape: 'Laying out the square mile', erode: 'Letting it rain for a few thousand years', carve: 'Running the river', biomes: 'Seeding the pasture',
  scatter: 'Planting the woods', plants: 'Growing the trees', textures: 'Hauling in dirt', trees: 'Painting the far tree line', shaders: 'Waiting on the light',
};
const LOOK = 0.0022;
const newFarm = hardRefreshed();
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), cover = $('cover'), say = $('say'), place = $('place'), settings = $<HTMLDialogElement>('settings');
$('open-settings').addEventListener('click', (e) => {
  e.stopPropagation(); // a click on the cover starts the game
  settings.showModal();
});

/** What the report needs to know, filled in as the game loads, so there is something to send even if it never gets going. */
const known = {
  chip: 'unknown', tier: 'low' as Tier, pick: null as Pick | null, stopped: null as string | null, film: null as Report['film'], loading: [] as Report['loading'],
  landRemembered: null as boolean | null, renderer: null as Parameters<typeof readComputer>[0], farm: async (): Promise<Report['farm']> => ({ note: 'The farm as it was last saved', save: await rawFarm() }),
  save: async () => {},
};
let step = { what: 'Opening the page', from: 0 };
const doing = (what: string) => {
  const now = performance.now();
  known.loading.push({ what: step.what, seconds: (now - step.from) / 1000 });
  step = { what, from: now };
  if (what) say.textContent = `${what}...`;
};

const asked = new URLSearchParams(location.search).get('tier'), forced = asked === 'low' || asked === 'medium' || asked === 'high' ? asked : null;
const intro = createIntro(!!forced); // the trailer plays while everything below loads
const choice = forced ?? readChoice(stored('omd.graphics', 'auto'));
// works even while loading, so a quality that is too much can always be changed back
const quality = $<HTMLSelectElement>('graphics');
quality.value = choice;
quality.addEventListener('change', async () => {
  remember('omd.graphics', quality.value);
  if (quality.value === 'auto') remember('omd.autoGraphics', null); // look again
  await known.save();
  location.assign(location.pathname);
});
async function saveReport() {
  const made = new Date().toISOString();
  const report: Report = {
    made, version: __VERSION__, built: __BUILT__, stopped: known.stopped,
    graphics: { quality: known.tier, chosen: choice === 'auto' ? 'picked automatically' : 'chosen by the player', pick: known.pick },
    film: known.film, computer: await readComputer(known.renderer, known.chip), loading: known.loading, landRemembered: known.landRemembered, files: readFiles(), errors, events,
    farm: await known.farm().catch((e) => ({ note: `The farm could not be read: ${e}`, save: null })),
  };
  download(fileName(made), write(report));
}
for (const id of ['crash-report', 'save-report']) $(id).addEventListener('click', (e) => { e.stopPropagation(); void saveReport(); });

/** The graphics quality to load with: the player's own choice, or what was found to suit this chip. */
async function chooseTier(): Promise<Tier> {
  const adapter = await findChip();
  if (!adapter) throw new Error('This browser cannot reach the graphics chip. Try a recent Chrome or Edge, and check that hardware acceleration is on.');
  known.chip = chipName(adapter.info);
  if (choice !== 'auto') return choice;
  known.pick = readPick(stored('omd.autoGraphics', null), known.chip);
  if (!known.pick) {
    doing('Seeing what this computer can do');
    known.pick = firstPick(await probe(adapter), innerWidth * innerHeight * Math.min(1, devicePixelRatio) ** 2, known.chip);
    remember('omd.autoGraphics', known.pick);
  }
  return known.pick.tier;
}

async function main() {
  if (!navigator.gpu) throw new Error('This needs WebGPU. Try a recent Chrome or Edge.');
  const tier = (known.tier = await chooseTier());
  if (choice === 'auto') quality.options[0].textContent = `Automatic (${tier})`;
  const land = await createLandscape({ canvas, tier, layout: SQUARE_0_0, bare: [{ ...MARKET_SITE, grass: true }, ...MARKET_LOTS, MARKET_YARD, SHOP_YARD, SMOKE_YARD, ...CLEARED], onProgress: (stage, frac) => { if (!frac) doing(STAGES[stage]); } });
  known.renderer = land.renderer;
  known.landRemembered = land.cached;
  const { camera, renderer, valley } = land;
  doing('Raising the barns');
  const farm = await createBuildings(valley, tier, land.plantLight);
  land.scene.add(farm.object);
  land.setHour(PRESETS.golden - 1);
  window.addEventListener('resize', land.resize);
  const lost = renderer.onDeviceLost.bind(renderer);
  renderer.onDeviceLost = (info) => {
    lost(info);
    void renderer.setAnimationLoop(null);
    if (choice === 'auto' && known.pick && tier !== 'low') remember('omd.autoGraphics', { ...known.pick, tier: 'low', tooHeavy: tier, why: `the graphics chip gave up on ${tier}` });
    fail(new Error('The graphics chip stopped responding. Reload the page.'));
  };

  let crew: Crew | null = null, planters: Gardening['push'] | null = null;
  let garden: Garden | null = null;
  const bunkY = bunkLevel(valley.heightAt);
  /** The highest floor over the land or the water here that feet this high can step onto, or -Infinity. */
  const deckAt = (x: number, z: number, feet?: number) => garden ? Math.max(farm.deckAt(x, z), bridgeFloor(garden, x, z), bunkFloor(garden, bunkY, x, z, feet)) : farm.deckAt(x, z);
  const wallPush = (x: number, z: number, r: number, feet?: number) => farm.wallPush(x, z, r) ?? crew?.push(x, z, r, feet) ?? planters?.(x, z, r) ?? null, onDeck = (x: number, z: number) => deckAt(x, z) > valley.heightAt(x, z);
  const ground = {
    ...valley, wallPush,
    heightAt: (x: number, z: number, feet?: number) => Math.max(valley.heightAt(x, z), deckAt(x, z, feet)),
    waterDepthAt: (x: number, z: number) => (onDeck(x, z) ? 0 : valley.waterDepthAt(x, z)),
  };
  let driving: Driving | null = null;
  const orCar = (x: number, z: number, r: number, feet?: number) => wallPush(x, z, r, feet) ?? driving?.push(x, z, r) ?? null; // the car does not bump into itself
  const player = new Walker({ ...ground, wallPush: orCar, roofAt: (x, z, feet) => (garden ? bunkRoof(garden, bunkY, x, z, feet) : Infinity) }), ambience = createAmbience(land);
  const herds = new Herds({ ...valley, wallPush: orCar }, land.clock.hour, Date.now()), animals = await createAnimals(herds.animals, valley.heightAt, tier);
  land.scene.add(animals.object);
  doing('Fetching the hoe');
  if (newFarm) await clearFarm().then(() => event('a hard refresh: starting a new farm'), (e) => console.warn('save: could not start a new farm', e));
  const gardening = await createGardening(valley, land.plantLight, land.clock.hours, { bar: $('tools'), hint: $('hint'), dot: $('dot') });
  planters = gardening.push; garden = gardening.garden;
  land.scene.add(gardening.view.object, gardening.held.object);
  doing('Waking up the farmhand');
  const time = new Pace((rate) => { land.clock.speed = DEFAULT_SPEED * rate; });
  const help = (crew = await createCrew(gardening, valley, () => land.clock.hour, { phone: $<HTMLDialogElement>('phone'), market: $<HTMLDialogElement>('market'), purse: $('purse').querySelector('b')!, steps: $('steps'), time: $('time'), pace: time, closed: () => { if (!map.open) backToFarm(); }, openMap: () => openMap(), sky: () => ({ hours: land.clock.hours, wind: land.wind }), farm, wear: land.wear }));
  land.scene.add(help.view.object);
  const fishing = await createFishing(gardening, { levelAt: valley.waterLevelAt, depthAt: (x, z) => (onDeck(x, z) ? 0 : valley.waterDepthAt(x, z)) });
  land.scene.add(fishing.object);
  const hunting: Hunting = await createHunting(gardening, herds, { heightAt: (x, z) => Math.max(valley.heightAt(x, z), deckAt(x, z)), // he walks on the market's floor, not under it
    trunksNear: valley.trunksNear, wallPush }, help.view.twin, help.view.another, help.hand.yard.road);
  const fishery = createFishery(gardening, { ...valley, levelAt: valley.waterLevelAt, wallPush: farm.wallPush, heightAt: (x, z) => Math.max(valley.heightAt(x, z), deckAt(x, z)) }, help.view.another, help.goods.fish, help.goods.meats);
  help.fishers = fishery.all; land.scene.add(fishery.object);
  help.hunter = hunting.hunter; help.hunters = hunting.more;
  land.scene.add(hunting.object);
  const drive: Driving = (driving = createDriving(gardening, ground, help.cargo.car));
  land.scene.add(drive.object);
  known.farm = async () => {
    const beds = [...gardening.garden.beds.values()];
    return { note: `${beds.length} beds dug, ${beds.filter((b) => b.plant).length} planted, ${list(gardening.garden.basket) || 'nothing'} in the basket`, save: pack(gardening.garden, new Date()) };
  };
  known.save = gardening.save;
  let fly: FreeFly | null = null;
  const sign = (text: string) => {
    place.textContent = text;
    place.classList.remove('show');
    void place.offsetWidth; // restart the fade
    place.classList.add('show');
  };
  const visit = (v: Viewpoint) => {
    const pose = viewpointPose(v, valley);
    drive.leave();
    player.place(v.pos.x, v.pos.z, pose.yaw, pose.pitch);
    if (fly) fly = new FreeFly({ x: v.pos.x, y: player.eyeY + 12, z: v.pos.z }, pose.yaw, pose.pitch);
    sign(v.name);
  };
  const goTo = (i: number) => { const v = SQUARE_0_0.viewpoints[i]; if (v) visit(v); };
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
  const meter = fpsMeter({ tier, canvas, scale: () => pace.scale, chip: known.chip });
  const watch = choice === 'auto' && known.pick ? new Watch(known.pick, WORLD_QUALITY[tier].minScale) : null;
  const settle = (pick: Pick) => {
    const slower = pick.tooHeavy !== known.pick!.tooHeavy, waiting = !playing() && !film && !intro.open && !settings.open && !show.up && !map.open && !help.open;
    known.pick = pick;
    remember('omd.autoGraphics', pick);
    event(`automatic graphics: ${pick.tier} next time (${pick.why})`);
    if (slower && waiting) return location.reload(); // nobody has started yet: load the lighter one now
    if (slower) sign('Lighter graphics next time you play');
  };

  // the F9 film. Nothing on the farm changes while it plays: the clock is put back and the player never moves.
  let film: { t: number; shot: number; hours: number; paused: boolean; rec: Recorder } | null = null, opening = false, everything: Promise<unknown> = Promise.resolve();
  const show = createShow({ save: saveReport, again: () => void playFilm() });
  async function playFilm() {
    if (film || opening) return;
    opening = true;
    if (settings.open) settings.close();
    closeMap(false);
    if (help.open) help.hide();
    if (playing()) document.exitPointerLock();
    void ambience.resume();
    show.begin('Getting the film ready...');
    await everything; // so shaders still being made in the background do not count against it
    if (!opening) return show.end(); // Esc
    pace.reset();
    event('the film started');
    film = { t: 0, shot: -1, hours: land.clock.hours, paused: land.clock.paused, rec: new Recorder(gpuDone(renderer)) };
    land.clock.paused = true;
    opening = false;
  }
  const endFilm = () => {
    if (!film) { opening = false; return; }
    const { t, hours, paused, rec } = film;
    film = null;
    land.setHour(hours % 24);
    land.clock.hours = hours;
    land.clock.paused = paused;
    show.end();
    event(t >= LENGTH ? 'the film finished' : 'the film was stopped early');
    const summary = summarize(rec.frames, SHOTS.map((s) => s.name), STARTS);
    known.film = { length: LENGTH, watched: Math.min(t, LENGTH), summary, frames: rec.frames };
    show.result(summary, t < LENGTH);
  };
  /** Take the mouse back, straight to the farm, without the title flashing up. */
  const backToFarm = () => {
    if (film || opening) return;
    cover.classList.add('gone');
    void canvas.requestPointerLock()?.catch?.(() => cover.classList.remove('gone')); // refused: the cover is there to click
  };
  // the M map: the mouse is let go to use it, and taken back when it closes
  const closeMap = (back = true) => {
    if (!map.open) return;
    map.hide();
    pace.reset();
    if (back) backToFarm(); else cover.classList.remove('gone');
  };
  const map = createMap(land, farm.object, { go: (p) => { visit(p.view); closeMap(); }, close: closeMap }, [{
    name: 'Your El Cajon', about: 'Where you left your car.', yours: true, get x() { return drive.car.at.x; }, get z() { return drive.car.at.z; },
    get view() { const { x, z } = drive.car.at; return { name: 'Your El Cajon', pos: { ...drive.beside(), h: 1.7 }, look: { x, z, h: 1 } }; },
  }, ...landPins(gardening.garden), bridgePin(gardening.garden)], () => landLines(gardening.garden));
  const openMap = () => {
    const at = fly ? { x: fly.pos.x, z: fly.pos.z, yaw: fly.yaw } : { x: player.x, z: player.z, yaw: player.yaw };
    event('the map opened');
    void map.show(at).catch((e) => { console.warn('map: could not be drawn', e); closeMap(); });
    document.exitPointerLock();
  };
  const playButton = $<HTMLButtonElement>('play-film');
  playButton.disabled = false;
  playButton.addEventListener('click', () => void playFilm());
  document.addEventListener('visibilitychange', () => film?.rec.skip());

  // a bear got you: you go down, it goes dark, and you wake up at home without half of what you carried
  const knock = new Knocked(), dark = $('dark'), words = dark.querySelector('p')!;
  const wakeUp = () => {
    const { animals: a, cuts: c } = dropHalf(gardening.garden.hunt), lost = [a && `${a} animal${a === 1 ? '' : 's'}`, c && `${c} cut${c === 1 ? '' : 's'} of meat`].filter(Boolean).join(' and ');
    goTo(0);
    words.textContent = `You wake up at home. ${lost ? `The bear got ${lost}` : 'You still have everything'}.`;
    gardening.changed();
    void gardening.save();
  };
  const turn = { yaw: 0, pitch: 0 }; // mouse movement since the last frame, for flying
  const keys = new Set<string>(), playing = () => document.pointerLockElement === canvas;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F9') { e.preventDefault(); if (!e.repeat) { if (e.shiftKey) meter.test(); else void playFilm(); } return; }
    if (e.code === 'Escape' && (film || opening)) { e.preventDefault(); endFilm(); return; }
    if (map.open) { if ((e.code === 'KeyM' || e.code === 'Escape') && !e.repeat) { e.preventDefault(); closeMap(); } return; }
    if (help.open) { if (e.code === 'KeyJ' && !e.repeat) help.hide(); if (e.code === 'KeyM' && !e.repeat) { help.hide(); openMap(); } return; }
    if (!playing()) return;
    if (e.code === 'KeyJ' && !e.repeat) { help.show(); document.exitPointerLock(); return; }
    if (e.code === 'KeyM' && !e.repeat) return openMap();
    if (e.code === 'Space') e.preventDefault();
    keys.add(e.code);
    if (e.repeat || knock.on) return;
    const n = /^Digit(\d)$/.exec(e.code);
    if (n) goTo((Number(n[1]) + 9) % 10);
    if (e.code === 'KeyF' && !drive.on) toggleFly();
    if (e.code === 'KeyE' && drive.on) { const to = drive.out(); if (to) player.place(to.x, to.z, to.yaw); }
    if (e.code === 'BracketLeft') time.step(-1);
    if (e.code === 'BracketRight') time.step(1);
    if (e.code === 'KeyQ' && !fly) gardening.turn(1);
    if (e.code === 'KeyR' && !fly && !help.turnPlan()) drive.toggle();
    if (e.code === 'KeyX') help.dropPlan();
    if (e.code === 'KeyT') land.setHour((land.clock.hour + 3) % 24);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); gardening.press(false); });
  window.addEventListener('wheel', (e) => { if (playing() && !fly && e.deltaY) gardening.turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  window.addEventListener('mousedown', (e) => { if (playing() && e.button === 0) gardening.press(true); });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) gardening.press(false); });
  document.addEventListener('mousemove', (e) => { if (playing()) { if (fly) { turn.yaw -= e.movementX * LOOK; turn.pitch -= e.movementY * LOOK; } else if (drive.on) drive.look(e.movementX * LOOK, e.movementY * LOOK); else if (!knock.lying) player.look(e.movementX * LOOK, e.movementY * LOOK); } });
  document.addEventListener('pointerlockchange', () => {
    keys.clear();
    gardening.press(false);
    if (!playing()) { help.dropPlan(); void gardening.save(); }
    event(playing() ? 'playing' : 'paused');
    if (playing()) $('still').classList.add('gone'); // the title picture fades into the real view
    cover.classList.toggle('gone', playing() || help.open);
  });
  const enter = () => {
    gardening.sounds.start();
    void ambience.resume();
    void canvas.requestPointerLock()?.catch?.(() => {}); // refused for a moment after Esc: the next click works
  };
  cover.addEventListener('click', enter);

  const axis = (plus: string, minus: string) => Number(keys.has(plus)) - Number(keys.has(minus));
  let last = performance.now(), settled = false; // settled: every shader is made
  goTo(0);
  camera.position.set(player.x, player.eyeY, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  farm.update(0, camera);
  herds.update(0, land.clock.hour, camera.position, null);
  animals.update(0, camera);
  animals.ready(true);
  farm.ready(true);
  gardening.update(0, camera, land.clock.hours, { speed: 0 });
  gardening.ready(true);
  help.update(0, camera);
  help.view.ready(true);
  fishing.ready(true);
  hunting.update(0, camera, false, help.greetings);
  hunting.ready(true);
  drive.ready(true);
  await land.warm(); // the first frame's work happens behind the cover, not after the click
  animals.ready(false);
  farm.ready(false);
  gardening.ready(false);
  help.view.ready(false);
  fishing.ready(false);
  hunting.ready(false);
  drive.ready(false);
  last = performance.now();
  renderer.setAnimationLoop((now: number) => {
    const t0 = performance.now(), real = Math.max(0, now - last), dt = Math.min(0.1, real / 1000);
    last = now; if (intro.open) return; // nobody can see the game under the trailer, and drawing it made the video stop
    if (film) {
      film.rec.start(real);
      if (film.shot >= 0) film.t += Math.min(1, real / 1000); // a trip to another tab is not part of the film
      if (film.t >= LENGTH) endFilm();
    }
    const pose = film && filmAt(film.t, valley);
    meter.frame(now);
    if (map.open) { // the farm goes on growing, but only the map is drawn
      land.clock.update(dt);
      gardening.update(dt, camera, land.clock.hours, null);
      help.update(dt, camera);
      hunting.work(dt); fishery.work(dt);
      if (canvas.width) map.render(dt);
      return;
    }
    if (knock.on) {
      if (knock.update(dt)) wakeUp();
      dark.style.opacity = film ? '0' : `${knock.dark}`;
    }
    // C to crouch, not Ctrl: Ctrl and W together would close the tab
    const forward = axis('KeyW', 'KeyS'), strafe = axis('KeyD', 'KeyA'), fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (film && pose) {
      camera.position.set(pose.x, pose.y, pose.z);
      camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
      land.clock.hours = pose.hour; // always the first day, so the moon is the same for everybody
      if (pose.shot !== film.shot) { film.shot = pose.shot; land.setHour(pose.hour); }
      show.frame(pose, film.t);
    } else if (fly) {
      const n = Math.max(1, Math.hypot(forward, strafe)), up = Math.max(axis('Space', 'KeyC'), Number(keys.has('KeyE'))) - Number(keys.has('KeyQ'));
      fly.update(dt, { move: { x: strafe / n, y: Math.max(-1, Math.min(1, up)), z: forward / n }, look: { ...turn }, fast, toggleWalk: false }, valley);
      fly.apply(camera);
    } else if (drive.on) {
      drive.update(dt, playing() ? { go: forward, turn: -strafe, brake: keys.has('Space') } : null, camera);
      drive.sit(camera);
      const { x, z } = drive.car.at;
      Object.assign(player, { x, z, y: ground.heightAt(x, z), yaw: camera.rotation.y, pitch: 0 }); // you go where it goes
      drive.ease(dt, camera);
    } else {
      const up = !knock.lying, { over } = knock;
      player.update(dt, { forward: up ? forward : 0, strafe: up ? strafe : 0, run: fast, crouch: up && keys.has('KeyC'), jump: up && keys.has('Space') });
      camera.position.set(player.x, player.eyeY - over * 1.25, player.z);
      camera.rotation.set(player.pitch + (0.35 - player.pitch) * over, player.yaw, over * 1.1, 'YXZ');
      drive.ease(dt, camera);
    }
    if (fly || film || !drive.on) drive.update(dt, null, camera);
    turn.yaw = turn.pitch = 0;
    const sun = elevationDeg(sunDirection(land.clock.hour));
    farm.setNight(Math.min(1, Math.max(0, (3 - sun) / 7)));
    farm.update(dt, camera);
    herds.update(dt, land.clock.hour, camera.position, fly || film || knock.on ? null : { x: player.x, z: player.z, busy: !playing() || drive.on, bear: gardening.garden.hunt.wear.includes('suit'), crouching: player.crouched > 0.5, running: drive.on || player.running, moving: drive.on ? drive.car.speed !== 0 : player.speed > 0.2, ...worn(gardening.garden.hunt) });
    if (herds.told.some((t) => t.what === 'hit')) { event('a bear knocked the player down'); words.textContent = 'The bear knocked you down.'; knock.start(); }
    animals.update(dt, camera);
    land.update(dt);
    gardening.update(dt, camera, film ? film.hours : land.clock.hours, fly || film || knock.lying || drive.on ? null : { speed: player.speed });
    fishing.update(dt, camera, !fly && !film && !knock.lying && !drive.on);
    hunting.work(film ? 0 : dt); fishery.work(film ? 0 : dt); fishery.update(dt, camera, help.greetings);
    hunting.update(dt, camera, !fly && !film && !knock.lying && !drive.on, help.greetings);
    gardening.held.dress(gardening.garden.hunt.wear.includes('coat'), gardening.garden.hunt.wear.includes('gloves'), gardening.garden.hunt.wear.includes('suit'));
    help.update(film ? 0 : dt, camera, !fly && !film && !knock.lying && !drive.on);
    ambience.update(dt);
    if (canvas.width === 0) return;
    const drew = performance.now();
    land.render();
    if (film) {
      const { render, memory } = renderer.info as unknown as { render: { drawCalls: number; triangles: number }; memory: { programs: number; textures: number } };
      film.rec.end({ t: film.t, place: film.shot, cpu: performance.now() - t0, scale: pace.scale, draws: render.drawCalls, triangles: render.triangles, shaders: memory.programs, pictures: memory.textures }, drew);
    }
    pace.frame(dt, t0);
    const change = settled && watch?.frame(dt, { cost: pace.workMs, scale: pace.scale }, playing() || !!film);
    if (change) settle(change);
  });
  cover.classList.add('ready');
  doing('');
  say.textContent = 'Click to walk';
  intro.ready();
  if (import.meta.env.DEV) Object.assign(window, { omd: { land, player, herds, gardening, fishing, fishery, hunting, drive, crew: help, goTo, known, map, view: (x: number, y: number, z: number, yaw: number, pitch: number) => { fly = new FreeFly({ x, y, z }, yaw, pitch); } } }); // for looking around from the browser console
  everything = land.compileRest();
  await everything;
  known.loading.push({ what: 'Getting the rest ready, while you play', seconds: (performance.now() - step.from) / 1000 });
  settled = true;
}

function fail(e: Error) {
  console.error(e);
  intro.close();
  known.stopped = `${e.message} (while: ${step.what || 'playing'})`;
  document.body.classList.remove('filming');
  $('crash-report').hidden = false;
  cover.classList.remove('gone', 'ready');
  say.textContent = e.message;
}
main().catch(fail);

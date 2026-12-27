/** Films the trailer: draws it one picture at a time, however long each takes, and writes a finished MP4. Started from tools/trailer/film.mjs, with the game running. */
import type { PerspectiveCamera } from 'three/webgpu';
import { writeMp4, type Packet } from './mp4';
import { createShots, type Game, type Shot } from './shots';
import { RATE, makeSound } from './sound';

const FPS = 30, W = 1920, H = 1080, BAR = 136, WARM = 8;
type Bytes = Uint8Array<ArrayBuffer>;
const smooth = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); }, wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function openStudio(game: Game, boatFile: ArrayBuffer) {
  const { land } = game, { renderer, camera } = land;
  await renderer.setAnimationLoop(null);
  // a clock of our own, so water and wind move at the film's pace and not the computer's
  let now = performance.now(); performance.now = () => now;
  renderer.setPixelRatio(1); land.resize();
  const { shots, clear, update } = await createShots(game, boatFile), logo = new Image();
  logo.src = '/assets/title-logo.webp'; await logo.decode();
  land.clock.paused = true; land.setHour(15); camera.position.set(-170, 6, 4); game.crew.update(0, camera); // sets out the stand
  // the game's own farmhand, hunter, store worker and animals have the day off
  for (const o of [land.scene.getObjectByName('crew')?.children[0], ...['hunter', 'clerk', 'animals'].map((n) => land.scene.getObjectByName(n))]) { if (!o) throw new Error('somebody the trailer hides is not in the game any more'); o.visible = false; }
  const page = new OffscreenCanvas(W, H), pen = page.getContext('2d')!, view = renderer.domElement as HTMLCanvasElement, small = new OffscreenCanvas(96, 54), dab = small.getContext('2d')!;
  let last: Shot | null = null;

  /** Move everything on to `t` in a shot, by `dt`. */
  const pose = (s: Shot, t: number, dt: number) => {
    camera.fov = s.fov ?? 46;
    s.frame(t, dt, (x, y, z, lx, ly, lz, shake = 0) => {
      const j = shake * 0.012; camera.position.set(x + j * Math.sin(t * 2.3), Math.max(y, land.valley.heightAt(x, z) + 0.4) + j * Math.sin(t * 3.1 + 1), z + j * Math.sin(t * 1.9 + 2));
      const dx = lx - camera.position.x, dy = ly - camera.position.y, dz = lz - camera.position.z; camera.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)) + j * 0.35 * Math.sin(t * 2.7), Math.atan2(-dx, -dz) + j * 0.35 * Math.sin(t * 2.1 + 3), 0, 'YXZ');
    });
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    game.gardening.update(dt, camera as PerspectiveCamera, land.clock.hours, null);
    update(dt, camera as PerspectiveCamera);
    land.update(dt);
  };
  const cutTo = async (s: Shot, t: number) => {
    last = s; clear(); land.setHour(s.hour); land.clock.paused = true;
    pose(s, 0, 1 / FPS);
    for (let u = 1 / FPS; u < t; u += 1 / FPS) pose(s, u, 1 / FPS);
    for (let i = 0; i < WARM; i++) { now += 1; pose(s, t, 0); land.setHour(s.hour); land.render(); await wait(60); } // far trees and shaders settle in
  };
  const write = (text: string, size: number, x: number, y: number, how = '', align: CanvasTextAlign = 'center') => { pen.font = `${how} ${size}px Georgia, serif`; pen.textAlign = align; pen.textBaseline = 'middle'; pen.fillText(text, x, y); };
  /** The picture, and over it the movie bars, the words and the logo. */
  const compose = (s: Shot, t: number) => {
    pen.globalAlpha = 1; pen.filter = 'none';
    if (s.phone) { // what the store worker is filming: a tall picture, on a blur of itself
      dab.drawImage(view, 0, 0, 96, 54); pen.filter = 'blur(18px) brightness(0.38)'; pen.drawImage(small, -60, -60, W + 120, H + 120); pen.filter = 'none';
      const w = 560, x = (W - w) / 2, y = 24, h = H - 48; pen.save(); pen.beginPath(); pen.roundRect(x - 14, y - 10, w + 28, h + 20, 54); pen.fillStyle = '#08080a'; pen.fill(); pen.beginPath(); pen.roundRect(x, y, w, h, 42); pen.clip(); pen.drawImage(view, x, 0, w, H, x, 0, w, H);
      pen.fillStyle = '#e5261f'; if (t % 1 < 0.6) { pen.beginPath(); pen.arc(x + 58, 84, 11, 0, 7); pen.fill(); } pen.fillStyle = '#fff'; pen.shadowColor = '#000a'; pen.shadowBlur = 8;
      pen.font = '600 30px system-ui, sans-serif'; pen.textAlign = 'left'; pen.textBaseline = 'middle'; pen.fillText(`REC  0:0${2 + Math.floor(t)}`, x + 82, 86); pen.textAlign = 'right'; pen.fillText('3%', x + w - 44, 86); pen.textAlign = 'center'; pen.fillText(t < 0.95 ? '1x' : '5x', W / 2, H - 230);
      pen.shadowBlur = 0; pen.lineWidth = 6; pen.strokeStyle = '#fff'; pen.beginPath(); pen.arc(W / 2, H - 135, 45, 0, 7); pen.stroke(); pen.fillStyle = '#e5261f'; pen.beginPath(); pen.roundRect(W / 2 - 19, H - 154, 38, 38, 8); pen.fill(); pen.restore();
      return;
    }
    if (s.credits) { pen.fillStyle = '#000'; pen.fillRect(0, 0, W, H); pen.globalAlpha = Math.min(smooth(t / 0.4), smooth((s.long - t) / 0.5)); pen.fillStyle = '#e5ddd0';
      write('No neighbors were harmed. He is fine. He does this.', 40, W / 2, 400, 'italic'); pen.fillStyle = '#a89f90'; write('Made with Open Most Days, a free game by Probably Fine Studios', 27, W / 2, 540); write('Bear by WildMesh 3D (CC BY 4.0), changed. Our other animals and people made with Meshy (CC BY 4.0). Boat hull by Quaternius (CC0).', 23, W / 2, 600); write('Three.js (MIT), Valley Landscape by mpsmith414 (MIT), buildings from threejs-worldgen by AskAlice (Apache 2.0).', 23, W / 2, 640); write('Textures from Poly Haven and ambientCG, outdoor sounds from BigSoundBank (CC0). Full list: github.com/Chrisocal21/open-most-days', 23, W / 2, 680); pen.globalAlpha = 1; return; }
    pen.drawImage(view, 0, 0, W, H);
    pen.fillStyle = '#000';
    if (s.logo != null) { pen.globalAlpha = 0.28 * smooth((t - s.logo) / 1.2); pen.fillRect(0, 0, W, H); const w = 860, h = w * (logo.naturalHeight / logo.naturalWidth); pen.globalAlpha = smooth((t - s.logo) / 1.2); pen.drawImage(logo, (W - w) / 2, 470 - h / 2, w, h); pen.globalAlpha = smooth((t - s.logo - 1.6) / 0.8); pen.fillStyle = '#fff'; pen.shadowColor = '#000c'; pen.shadowBlur = 14; write('Free, in your browser.', 42, W / 2, 765); write('open-most-days.vercel.app', 38, W / 2, 828); pen.shadowBlur = 0; pen.globalAlpha = 1; pen.fillStyle = '#000'; }
    pen.fillRect(0, 0, W, BAR); pen.fillRect(0, H - BAR, W, BAR);
    for (const [text, from, to] of s.captions ?? []) { pen.globalAlpha = Math.min(smooth((t - from) / 0.45), smooth((to - t) / 0.35)); if (pen.globalAlpha > 0) { pen.fillStyle = '#f4ede0'; write(text, 46, W / 2, H - BAR / 2 - 2, 'italic'); } }
    pen.globalAlpha = Math.max(s.fadeIn ? 1 - smooth(t / s.fadeIn) : 0, s.fadeOut ? 1 - smooth((s.long - t) / s.fadeOut) : 0); if (pen.globalAlpha > 0) { pen.fillStyle = '#000'; pen.fillRect(0, 0, W, H); } pen.globalAlpha = 1;
  };
  const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

  return {
    shots: shots.map((s) => ({ name: s.name, long: s.long })),
    /** One picture, as a JPEG. */
    async still(name: string, t: number, sharp = 0.85, wide = 960): Promise<Bytes> {
      const s = shots.find((x) => x.name === name)!; await cutTo(s, t); land.render(); compose(s, t);
      const out = new OffscreenCanvas(wide, (wide * H) / W); out.getContext('2d')!.drawImage(page, 0, 0, out.width, out.height); return bytes(await out.convertToBlob({ type: 'image/jpeg', quality: sharp }));
    },
    /** The whole film, once for each size asked for. */
    async film(o: { sizes: { high: number; bitrate: number }[]; say(text: string): void }): Promise<Bytes[]> {
      const sounds: Packet[] = []; let aSetup: Bytes | null = null, broke: Error | null = null;
      const copy = (c: EncodedVideoChunk | EncodedAudioChunk) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); return d; }, desc = (d: AllowSharedBufferSource) => new Uint8Array(ArrayBuffer.isView(d) ? (d.buffer as ArrayBuffer).slice(d.byteOffset, d.byteOffset + d.byteLength) : (d as ArrayBuffer).slice(0));
      const reels = o.sizes.map(({ high, bitrate }) => {
        const wide = Math.round((high * W) / H), pictures: Packet[] = [], canvas = new OffscreenCanvas(wide, high), brush = canvas.getContext('2d')!; brush.imageSmoothingQuality = 'high';
        const reel = { wide, high, pictures, setup: null as Bytes | null, canvas, brush, stamp: -1, video: null as unknown as VideoEncoder };
        reel.video = new VideoEncoder({ error: (e) => { broke = e; }, output: (c, m) => { if (c.timestamp <= reel.stamp) broke = new Error('the pictures came out of order'); reel.stamp = c.timestamp; if (m?.decoderConfig?.description) reel.setup ??= desc(m.decoderConfig.description); pictures.push({ data: copy(c), key: c.type === 'key', ticks: 1 }); } });
        reel.video.configure({ codec: 'avc1.640028', width: wide, height: high, framerate: FPS, bitrate, avc: { format: 'avc' }, latencyMode: 'quality' });
        return reel;
      });
      let n = 0;
      for (const s of shots) {
        const frames = Math.round(s.long * FPS), began = Date.now();
        for (let i = 0; i < frames; i++, n++) {
          const t = i / FPS; now += 1000 / FPS;
          if (last !== s || i === 0) await cutTo(s, 0); else pose(s, t, 1 / FPS);
          land.render(); compose(s, t);
          for (const r of reels) { r.brush.drawImage(page, 0, 0, r.wide, r.high); const frame = new VideoFrame(r.canvas, { timestamp: Math.round((n * 1e6) / FPS), duration: Math.round(1e6 / FPS) }); r.video.encode(frame, { keyFrame: i === 0 || n % 90 === 0 }); frame.close(); }
          if (broke) throw broke;
          await (renderer.backend as unknown as { device: GPUDevice }).device.queue.onSubmittedWorkDone();
          while (reels.some((r) => r.video.encodeQueueSize > 3)) await wait(4);
        }
        o.say(`${s.name}: ${frames} pictures in ${((Date.now() - began) / 1000).toFixed(0)} s`);
      }
      for (const r of reels) await r.video.flush(); if (broke) throw broke;
      const sound = await makeSound(shots), audio = new AudioEncoder({ error: (e) => { broke = e; }, output: (c, m) => { if (m?.decoderConfig?.description) aSetup ??= desc(m.decoderConfig.description); sounds.push({ data: copy(c), key: true, ticks: 1024 }); } });
      audio.configure({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 160000 });
      for (let i = 0; i < sound.length; i += 4800) { const len = Math.min(4800, sound.length - i), data = new Float32Array(len * 2); for (const ch of [0, 1]) data.set(sound.getChannelData(ch).subarray(i, i + len), ch * len); const d = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round((i * 1e6) / RATE), data }); audio.encode(d); d.close(); }
      await audio.flush(); if (broke) throw broke;
      const said = aSetup as Bytes | null; if (!said || reels.some((r) => !r.setup)) throw new Error('the encoder never said how to play the file');
      return reels.map((r) => writeMp4(r.wide, r.high, [{ kind: 'video', rate: FPS, setup: r.setup!, packets: r.pictures }, { kind: 'audio', rate: RATE, setup: said, packets: sounds }]));
    },
  };
}

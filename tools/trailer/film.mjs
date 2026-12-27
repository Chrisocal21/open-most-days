/**
 * Films the trailer into an MP4, or takes stills of it to check. The game must be running (npx vite --port 3003), and nothing is added to the game for this.
 * It drives the Chrome on this computer with puppeteer-core, which is not one of the game's parts: say where it is with PUPPETEER.
 *   node film.mjs stills <folder> market:2,attack:3.1 [tier]
 *   node film.mjs film <folder> [tier]   a sharp copy to share (trailer-1080p.mp4) and a lighter one for the game (trailer-720p.mp4)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER ?? 'puppeteer-core'), [mode, to, ...rest] = process.argv.slice(2), what = mode === 'stills' ? rest.shift() : '', tier = rest[0] ?? 'high', here = dirname(fileURLToPath(import.meta.url)), from = Date.now();
const say = (t) => console.log(`${((Date.now() - from) / 1000).toFixed(0)}s ${t}`), boat = readFileSync(join(here, '../../vehicles/improved/fishing-boat.glb')).toString('base64');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, protocolTimeout: 3_600_000, userDataDir: process.env.PROFILE ?? join(tmpdir(), 'omd-trailer'), defaultViewport: { width: 1920, height: 1080 }, args: ['--no-first-run', '--mute-audio', '--window-size=1500,900', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
try {
  const page = (await browser.pages())[0], parts = [];
  page.on('error', (e) => say(`THE PAGE CRASHED ${e.message}`)); page.on('close', () => say('the window closed')); browser.on('disconnected', () => say('Chrome closed'));
  page.on('pageerror', (e) => say(`PAGE ERROR ${e.message}`)); page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) say(`${m.type()}: ${m.text().slice(0, 300)}`); });
  await page.exposeFunction('say', say); await page.exposeFunction('part', (b) => { parts.push(Buffer.from(b, 'base64')); });
  await page.goto(`${process.env.GAME ?? 'http://localhost:3003'}/?tier=${tier}`); await page.bringToFront();
  await page.waitForFunction(() => window.omd && window.omd.known.loading.some((l) => l.what.startsWith('Getting the rest ready')), { timeout: 400_000, polling: 500 });
  say('the game is up');
  await page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    window.studio = await (await import('/trailer/studio.ts')).openStudio(window.omd, bytes.buffer);
    window.send = async (u) => { for (let i = 0; i < u.length; i += 600_000) { let s = ''; const c = u.subarray(i, i + 600_000); for (let k = 0; k < c.length; k += 8192) s += String.fromCharCode(...c.subarray(k, k + 8192)); await window.part(btoa(s)); } };
  }, boat);
  say('the studio is open');
  if (mode === 'stills') {
    mkdirSync(to, { recursive: true });
    for (const one of what.split(',')) { const [name, t] = one.split(':'); parts.length = 0; await page.evaluate(async (n, s) => window.send(await window.studio.still(n, s)), name, Number(t)); writeFileSync(join(to, `${name}-${t}.jpg`), Buffer.concat(parts)); say(one); }
  } else {
    mkdirSync(to, { recursive: true });
    const sizes = [{ high: 1080, bitrate: 10e6 }, { high: 720, bitrate: 2.2e6 }];
    await page.evaluate(async (all) => { window.reels = await window.studio.film({ sizes: all, say: window.say }); }, sizes);
    for (const [i, s] of sizes.entries()) { parts.length = 0; await page.evaluate((k) => window.send(window.reels[k]), i); const file = join(to, `trailer-${s.high}p.mp4`), all = Buffer.concat(parts); writeFileSync(file, all); say(`${file}, ${(all.length / 1e6).toFixed(1)} MB`); }
  }
} finally { await browser.close(); }

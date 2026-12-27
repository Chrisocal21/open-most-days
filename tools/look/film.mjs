/**
 * Runs the F9 speed film in a real Chrome window and prints the frame rates. The game must be running (npx vite --port 3003 --strictPort).
 * It needs puppeteer-core, which is not one of the game's parts: say where it is with PUPPETEER. Do not touch the computer while it runs, about three minutes.
 *   node tools/look/film.mjs
 */
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER ?? 'puppeteer-core');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: false, userDataDir: process.env.PROFILE ?? join(tmpdir(), 'omd-look'), defaultViewport: null, args: ['--window-size=1536,860', '--no-first-run', '--mute-audio'] });
try {
  const page = (await browser.pages())[0];
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto(`${process.env.GAME ?? 'http://localhost:3003'}/?tier=low`); await page.bringToFront();
  await page.waitForFunction(() => window.omd && document.querySelector('#cover').classList.contains('ready'), { timeout: 180_000, polling: 200 });
  await page.keyboard.press('F9');
  await page.waitForFunction(() => window.omd.known.film, { timeout: 240_000, polling: 500 });
  const f = await page.evaluate(() => window.omd.known.film.summary);
  console.log('all', f.all.fps.toFixed(1), 'fps, slowest 1%', f.all.low1.toFixed(1));
  for (const p of f.places) console.log(` ${p.name}: ${p.fps.toFixed(0)}, slowest ${p.low1.toFixed(0)}, picture at ${Math.round(p.scale * 100)}%`);
} finally { await browser.close(); }

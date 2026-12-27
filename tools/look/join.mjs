/**
 * Joins a Chrome window that is already open on the game, and runs a small script in it to take pictures or try things.
 * Open the window first and give it a minute to load:
 *   chrome --remote-debugging-port=9377 --user-data-dir=<an empty folder> "http://localhost:3003/?tier=low"
 *   node tools/look/join.mjs <script.mjs> [reload]
 * The script is `export default async (page, wait) => {}`. In the page, `omd` is the game: omd.view(x, y, z, yaw, pitch), omd.gardening.garden, omd.land.setHour(15).
 * Needs puppeteer-core: say where it is with PUPPETEER.
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER ?? 'puppeteer-core'), [script, reload] = process.argv.slice(2);
const browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9377', defaultViewport: null });
try {
  const page = (await browser.pages()).find((p) => p.url().includes('localhost'));
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => { if (/error|warn/.test(m.type())) console.log(m.type(), m.text().slice(0, 300)); });
  await page.bringToFront(); if (reload) await page.reload();
  await page.waitForFunction(() => window.omd && document.querySelector('#cover').classList.contains('ready'), { timeout: 180_000, polling: 500 });
  await (await import(pathToFileURL(resolve(script)))).default(page, (ms) => new Promise((r) => setTimeout(r, ms)));
} finally { browser.disconnect(); }

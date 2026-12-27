/** Everything that went wrong or happened since the page opened, kept for the report. Imported first, so nothing is missed. */
export type Note = { at: number; what: string; times: number };
const MOST = 80, LONG = 600;
export const errors: Note[] = [], events: Note[] = [];

/** Takes out what could say who somebody is: names in folder paths, email addresses, and what follows a ? in a link. */
export const scrub = (s: string) => s
  .replace(/([a-z]:[\\/]users[\\/]|\/(?:users|home)\/)[^\\/\s:"')]+/gi, '$1...')
  .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '(email)')
  .replace(/(https?:\/\/[^\s?"')]+)\?[^\s"')]*/g, '$1');

const add = (list: Note[], raw: string) => {
  if (/(chrome|moz|safari-web)-extension:/.test(raw)) return; // somebody's own browser add-on, not the game
  const what = scrub(raw).slice(0, LONG), old = list.find((n) => n.what === what);
  if (old) old.times++;
  else if (list.length < MOST) list.push({ at: Math.round(performance.now()) / 1000, what, times: 1 });
};
const words = (v: unknown): string => {
  if (v instanceof Error) return v.stack?.includes(v.message) ? v.stack : `${v.name}: ${v.message}`;
  if (typeof v !== 'object' || v === null) return String(v);
  try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
};
export const event = (what: string) => add(events, what);

export function listen() {
  for (const kind of ['error', 'warn'] as const) {
    const real = console[kind].bind(console);
    console[kind] = (...a: unknown[]) => { real(...a); add(errors, `${kind}: ${a.map(words).join(' ')}`); };
  }
  addEventListener('error', (e) => add(errors, `crash: ${e.error ? words(e.error) : e.message}`));
  addEventListener('unhandledrejection', (e) => add(errors, `crash: ${words(e.reason)}`));
  document.addEventListener('visibilitychange', () => event(document.hidden ? 'went to another tab or window' : 'came back to the game'));
  let sized = 0;
  addEventListener('resize', () => { clearTimeout(sized); sized = window.setTimeout(() => event(`window is now ${innerWidth} x ${innerHeight}`), 500); });
  performance.setResourceTimingBufferSize(2000);
}
if (typeof window !== 'undefined') listen();

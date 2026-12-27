/** The trailer that plays before the title, while the game loads behind it. It is an ordinary video, filmed by tools/trailer, so it costs the game nothing. */
const FILE = `${import.meta.env.BASE_URL}assets/trailer.mp4`, SEEN = 'omd.trailer';

/** Whether to play it by itself: once each time somebody comes to the game, not after every reload, and not for people who ask for less movement or for test links. */
export const playsItself = (o: { seen: boolean; calm: boolean; test: boolean }) => !o.seen && !o.calm && !o.test;

export type Intro = { readonly open: boolean; /** The game is ready behind it. */ ready(): void; close(): void };
export function createIntro(test: boolean): Intro {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, box = $('trailer'), video = box.querySelector('video')!, sound = $<HTMLButtonElement>('trailer-sound'), skip = $<HTMLButtonElement>('trailer-skip');
  const label = () => { sound.textContent = video.muted ? 'Turn sound on' : 'Turn sound off'; };
  const close = () => { if (box.hidden) return; box.hidden = true; video.pause(); };
  const open = async () => {
    remember();
    video.src ||= FILE;
    video.currentTime = 0; video.muted = false; box.hidden = false;
    // browsers only allow sound after a click: if this one says no, it starts without, and there is a button
    await video.play().catch((e: Error) => { if (e.name !== 'NotAllowedError' || box.hidden) throw e; video.muted = true; return video.play(); }).catch((e: Error) => { if (e.name === 'AbortError') return; console.warn('trailer: it would not play', e); close(); });
    label();
  };
  const seen = () => { try { return sessionStorage.getItem(SEEN) === '1'; } catch { return false; } }, remember = () => { try { sessionStorage.setItem(SEEN, '1'); } catch { /* then it plays again next time */ } };
  video.addEventListener('ended', close);
  video.addEventListener('error', () => { if (!box.hidden) { console.warn('trailer: it did not load', video.error?.message); close(); } });
  sound.addEventListener('click', () => { video.muted = !video.muted; label(); });
  skip.addEventListener('click', close);
  $('play-trailer').addEventListener('click', (e) => { e.stopPropagation(); void open(); }); // a click on the cover starts the game
  window.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    e.stopImmediatePropagation(); // none of the game's keys work under it
    if (e.code === 'Escape') { e.preventDefault(); close(); }
    if (e.code === 'KeyM' && !e.repeat) sound.click();
  }, { capture: true });
  if (playsItself({ seen: seen(), calm: matchMedia('(prefers-reduced-motion: reduce)').matches, test })) void open();
  return { get open() { return !box.hidden; }, ready() { skip.textContent = 'Skip to the game'; }, close };
}

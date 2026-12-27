/**
 * A hard refresh (Ctrl+Shift+R, Ctrl+F5 or Shift+F5) starts a new farm. A normal refresh keeps it.
 * Browsers do not tell a page which kind it was, so the keys are noted on the way out and read on the way back in.
 */
const NOTE = 'omd.newFarm', GOOD_FOR = 60_000;

export const isHardRefresh = (e: { code: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }) =>
  (e.code === 'KeyR' && e.shiftKey && (e.ctrlKey || e.metaKey)) || (e.code === 'F5' && (e.ctrlKey || e.shiftKey));

/** Whether the note left before this page load asks for a new farm. An old note, or a page that was not refreshed, does not. */
export const wantsNew = (note: string | null, now: number, how: string) => how === 'reload' && note !== null && now - Number(note) >= 0 && now - Number(note) < GOOD_FOR;

/** Read once, as the page loads: true if this is a hard refresh. Also starts listening for the next one. */
export function hardRefreshed(): boolean {
  window.addEventListener('keydown', (e) => {
    if (isHardRefresh(e)) try { sessionStorage.setItem(NOTE, String(Date.now())); } catch { /* storage is off: nothing is saved either */ }
  }, true);
  try {
    const note = sessionStorage.getItem(NOTE), nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    sessionStorage.removeItem(NOTE);
    return wantsNew(note, Date.now(), nav?.type ?? '');
  } catch { return false; }
}

/** The app icons, drawn here in one line weight. */
import type { AppId } from './home';

const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONS: Record<AppId, string> = {
  jobs: icon('M9 4.5a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4M2.5 19.5c0-3.6 2.7-5.8 6.5-5.8s6.5 2.2 6.5 5.8M15.5 5a3 3 0 0 1 0 5.6M17.8 14.2c2.3.7 3.7 2.6 3.7 5.3'), // two people
  base: icon('M3 11 12 5l9 6M5 10v10M19 10v10M5 13h14M12 5v8M2.5 20h19'), // a roof on posts
  supply: icon('M2.5 8h6v8h-6ZM15.5 8h6v8h-6ZM10.5 12h3.2M12.3 10.3 14 12l-1.7 1.7'), // one place feeding the next
  smoke: icon('M5 21V11l7-5 7 5v10ZM9.5 21v-5.5h5V21M12 6V4.5c0-1.2 1.6-1.2 1.6-2.4M16 5.6c0-1 1.3-1.1 1.3-2.2'), // a shed with smoke rising
  hunter: icon('M7 3c8.5 3 8.5 15 0 18ZM3 12h18M18 9l3 3-3 3'), // a bow and arrow
  clothes: icon('M8.5 3 3 6.5l2 4.5 2-.8V21h10V10.2l2 .8 2-4.5L15.5 3c-1 1.6-2 2.3-3.5 2.3S9.5 4.6 8.5 3ZM12 9v12'), // a coat
  money: icon('M3 6h18v12H3ZM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6M6 9v0M18 15v0'), // a banknote
  map: icon('M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5ZM9 4v13.5M15 6.5V20'), // a folded map
  weather: icon('M7 10.5a4 4 0 1 1 6.9-3.3M9 2v1M3.3 4.3l.8.8M1.5 10h1M14.8 4.3l-.8.8M8.5 20a3.8 3.8 0 0 1 0-7.6 5.3 5.3 0 0 1 10.2 1.3A3.2 3.2 0 0 1 18.3 20Z'), // sun behind a cloud
};
/** What is up now, on the weather page. */
export const SUN = icon('M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'), MOON = icon('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z');

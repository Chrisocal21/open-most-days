/** The roadside stand's rules: tomatoes on a shelf, sold one at a time, with the cash waiting in the box until somebody takes it. */
/** Dollars a tomato, how many the shelf holds, and game hours between sales (a game hour is a real minute). */
export const PRICE = 1, SHELF = 60, BETWEEN = 0.1;
/** Where it stands, by Home's drive, facing the highway. Metres in the world. */
export const STAND = { x: -170, z: -2.6, yaw: 0 };

export type Stand = { shelf: number; box: number; /** Cash in your pocket. */ cash: number; /** Hours since the last sale. */ since: number };
export const newStand = (): Stand => ({ shelf: 0, box: 0, cash: 0, since: 0 });

/** Put up to `n` on the shelf. Returns how many fitted. */
export function stock(s: Stand, n: number): number {
  const put = Math.max(0, Math.min(Math.floor(n), SHELF - s.shelf));
  s.shelf += put;
  return put;
}
/** Let `hours` pass at the stand. One long step and many short ones come to the same thing. Returns how many sold. */
export function sell(s: Stand, hours: number): number {
  if (!(hours > 0) || !s.shelf) return 0;
  s.since += hours;
  const sold = Math.min(s.shelf, Math.floor(s.since / BETWEEN + 1e-9));
  s.shelf -= sold;
  s.box += sold * PRICE;
  s.since = s.shelf ? Math.max(0, s.since - sold * BETWEEN) : 0;
  return sold;
}
/** Sales while the game was closed, by the real clock. A clock that went backwards counts as no time at all. */
export const sellWhileAway = (s: Stand, ms: number) => sell(s, ms / 60_000);
/** Empty the box into your pocket. */
export function collect(s: Stand): number {
  const got = s.box;
  s.cash += got;
  s.box = 0;
  return got;
}

/** The two pickups, with nothing about how they look: the farm's, which takes baskets to the market, and the hunters', which takes what they shot to be cut. Where they are parked, the ways they drive, and who has the road. */
import type { Pt } from '../land/valley/types';
import { onCar, type Pose } from './car';
import { FROM_MARKET, TO_HIGHWAY, smooth, type Leg } from './machines';
import { SHOP, STAND } from './spots';

const P = (x: number, z: number): Pt => ({ x, z });
/** Parked beside the garden, and beside the camp, both with the tailgate to where they are loaded from. */
export const PICKUP: Pose = { x: -206.5, z: -77, yaw: 0 }, HUNT_TRUCK: Pose = { x: -212, z: -170.5, yaw: 0 };
/** The end of the bed, and where you stand to load it or empty it (m behind the middle). */
export const TAIL = 2.95, STEP = TAIL + 0.65;
export const behind = (p: Pose): Pt => onCar(p, 0, -STEP);

/** Down to the market, along its front to a stop, and home: past its own place and back into it. */
export const SELL_AT: Pose = { x: STAND.x - 4.5, z: STAND.z + 6.2, yaw: -Math.PI / 2 };
export const sellLegs = (): Leg[] => [
  { path: smooth([PICKUP, P(PICKUP.x, -71), P(-203.4, -66.2), P(-196, -64), P(-187.5, -61.4), ...TO_HIGHWAY.slice(0, -1), P(-218, 6), P(-227, 3.4), P(-234, -2.4), P(-241, -7), SELL_AT]), top: 8, stop: 'sell' },
  { path: smooth([SELL_AT, P(-256, -7), P(-261.4, -3.6), P(-262, 2.4), P(-257.4, 7.6), ...FROM_MARKET, P(-185.4, -60.4), P(-193, -63.8), P(-203, -64.4), P(-214, -64.2)]), top: 8 },
  { path: smooth([P(-214, -64.2), P(-209.4, -65.6), P(-206.7, -70), PICKUP]), top: 1.6, back: true },
];

/** From the camp round the hunting shed to the hay lane, and down the drive to the butcher shop's front, east on the highway. */
const OUT = [HUNT_TRUCK, P(HUNT_TRUCK.x, -168.4), P(-208.6, -165.4), P(-202, -165.2), P(-194, -166.6), P(-187.4, -166.3), P(-183.4, -163.4), P(-182, -158)];
const IN = [P(-181.6, -158), P(-182.6, -163), P(-187, -166.2), P(-194, -166.6), P(-202, -165), P(-210, -164.4), P(-219, -164.4)];
const BACK_IN: Leg = { path: smooth([P(-219, -164.4), P(-214.6, -165.2), P(-212.2, -167.6), HUNT_TRUCK]), top: 1.4, back: true };
export const SHOP_AT: Pose = { x: SHOP.x + 3, z: SHOP.z + 5.4, yaw: Math.PI / 2 }, SHED_AT: Pose = { x: -182, z: -158, yaw: 0 };
export const shopLegs = (): Leg[] => [
  { path: smooth([...OUT, P(-180.6, -148), P(-178.8, -136), P(-179.8, -124), P(-181.9, -110), P(-182.3, -90), P(-182.4, -70), P(-182.4, -50), P(-182.4, -28), P(-182.4, -8), P(-181.6, 1), P(-178, 7.4), P(-171, 9.8), P(-160, 9.9), P(-130, 9.9), P(-106, 9.9), P(-98, 8.6), P(-91, 4.4), SHOP_AT]), top: 8, stop: 'drop' },
  { path: smooth([SHOP_AT, P(-76, 3.4), P(-70.4, 6.4), P(-69.2, 10.6), P(-72.6, 14), P(-79, 13.8), P(-88, 9.8), P(-97, 6.8), P(-108, 6.1), P(-130, 6.1), P(-160, 6.1), P(-172, 5.6), P(-179, 2.6), P(-181.6, -4), P(-181.8, -16), P(-181.8, -50), P(-181.8, -70), P(-181.8, -90), P(-181.8, -110), P(-179.6, -124), P(-178.4, -136), P(-180.2, -148), ...IN]), top: 8 },
  BACK_IN,
];
/** Once there is a hunting shed: only as far as its front, on the lane, and backwards home the same way. */
export const shedLegs = (): Leg[] => [
  { path: smooth([...OUT]), top: 5, stop: 'drop' },
  { path: smooth([...OUT]).reverse(), top: 2.2, back: true },
];

/** Both pickups and who has the road, which is only as wide as one of them: whoever drives out waits until it is free. */
export class Road {
  readonly pickup = { ...PICKUP, speed: 0, /** The tailgate is down. */ open: false };
  readonly hunters = { ...HUNT_TRUCK, speed: 0, open: false };
  /** The hunters' pickup is out. */
  hunting = false;
  /** Somebody from the farm is out on it, or on the way to a cab. */
  farming: () => boolean = () => false;
}

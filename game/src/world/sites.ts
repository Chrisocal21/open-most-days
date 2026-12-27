/** Every whole building in the square mile and where it stands: the farms, the town, the hunting camp and the lake cabin. */
import { FARMYARD, type Building } from './farmyard';

type Model = Building['model'];
/** What you bump into, measured off each model: left, back, right, front. */
const SOLID: Record<Exclude<Model, 'silo'>, [number, number, number, number]> = {
  barn: [-6.35, -9.25, 6.35, 7.6], farmhouse: [-5.15, -6.5, 5.15, 6], 'chicken-coop': [-3.05, -2.3, 3.05, 1.8], 'machine-shed': [-7.4, -8, 7.4, 8], diner: [-8.25, -5.45, 8.25, 4.7],
  'rv-park-office': [-5.1, -7.4, 5.1, 0.8], 'fire-station': [-6.6, -8.85, 6.75, 8.65], colonial: [-8.4, -9.35, 8.65, 1.1], craftsman: [-7.05, -9.5, 7.15, 4], 'ranch-house': [-8.65, -9.65, 8.9, 1.1],
  'cape-cod': [-5.2, -9.2, 5.2, 1.2], supermarket: [-15.65, -11.4, 15.65, 11.5],
};
const N = Math.PI, S = 0, W = -Math.PI / 2, E = Math.PI / 2; // which way the front looks
const put = (model: Model, x: number, z: number, yaw: number): Building => ({ model, x, z, yaw, solid: model === 'silo' ? { round: 3.1 } : { box: SOLID[model] } });

export const SITES: Building[] = [
  ...FARMYARD,
  // the Millers, along the highway in the East Field
  put('colonial', 588, -32, S), put('barn', 640, -72, S), put('machine-shed', 602, -79, S), put('silo', 652, -76, 0.4), put('silo', 660, -74, 1.7),
  // across the river
  put('barn', -615, -46, S), put('silo', -604, -50, 0.9),
  // orchard and prairie farmsteads
  put('craftsman', -62, 455, S), put('barn', -103, 502, N), put('ranch-house', 238, 424, N), put('machine-shed', 285, 450, N),
  // Depot Street: seed store, fire station, diner, general store
  put('machine-shed', -270, 97, N), put('fire-station', -215, 95, N), put('diner', -130, 91, N), put('supermarket', -60, 104, N),
  // the lumber yard
  put('machine-shed', -304, 238, N), put('machine-shed', -270, 238, N),
  // houses on Main Street and Second Street
  put('colonial', -167, 118, W), put('cape-cod', -167, 150, W), put('ranch-house', -193, 130, E), put('craftsman', -193, 162, E), put('ranch-house', -167, 228, W), put('rv-park-office', -193, 232, E),
  put('craftsman', -100, 187, S), put('colonial', -45, 187, S), put('cape-cod', -90, 213, N),
  // log cabins in the mountains, on Pine Lane and Timber Road
  put('rv-park-office', -94, 362, N), put('rv-park-office', -170, 363, N), put('rv-park-office', -258, 367, N), put('rv-park-office', 124, 613, S), put('rv-park-office', 240, 622, S),
  // the hunting camp and the lake
  put('rv-park-office', 334, -492, S), put('rv-park-office', -392, -470, S),
];

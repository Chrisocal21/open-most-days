/** How a place to cut up animals is laid out: the butcher shop, and the hunting shed at the home base. It needs nothing else, so anything can read it. */
/** A place to cut up animals: where the middle of its front is, which way it looks, how high its floor is, and its hide racks. The table, the rail and the cooler stand the same way in each. */
export type CutPlace = { x: number; z: number; yaw: number; floor: number; racks: { x: number; z: number }[] };
/** From the middle of its front (m): the cutting table, the rail animals hang from, and the cooler of finished cuts. */
export const TABLE = { x: 0.35, z: -1.5, wide: 1.9, deep: 0.85, tall: 0.92 }, RAIL = { x: -1.95, z: -2.75, wide: 1.7, tall: 2.15 }, COOLER = { x: 2.25, z: -2.6, wide: 1.2, deep: 0.8, tall: 0.95 };

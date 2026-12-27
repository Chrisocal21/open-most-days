# The look

Part of the plan. The front page is [MASTER.md](../MASTER.md).

**In one line:** real-world shapes, worn natural materials, sun-faded colors, warm low light. Nothing looks new.

## The bar to hit

Put these next to the game and compare.

| Picture or model | Where |
|---|---|
| The aging test | `docs/art-reference/aging-test.jpg`. Not in the repo yet: ask Chris for it. |
| Walt's Garage and the '78 pickup sheets | `projectbaja`, `assets/mockups/` |
| The gray cabin | `leastconcern`, `game/public/assets/models/landing/lc-dockside-cabin.glb` |
| The rusty pickup | `projectbaja`, `viewer/bug_viewer/public/models/VEH_M_BlueRustPickup.glb` |

## Modern Midwest

**Look for:** white farmhouse with a porch, red barn, blue silo, metal sheds, gravel driveways, power lines, mailboxes, round hay bales, a windmill, a yellow depot, a chrome diner, sweet corn taller than you.

**Modern means:** metal roofs, solar panels, LED grow lights, a phone in your pocket. Not horse-and-buggy.

**Not everything is wrecked.** It is a tired farm, not the end of the world. No collapsed roofs, no junk everywhere.

**Never:** cartoon, low-poly, neon, heavy glow, showroom-new paint.

## The aging recipe

The free buildings have good shapes and brand new paint. Aging the paint fixed it. Tested as a still picture on Dec 26, 2026.

| Surface | What to do |
|---|---|
| Painted boards | Fade the color about a third toward gray. Make every board a slightly different shade. Chip the paint down to gray wood, with more chips near the ground. |
| White trim | Same, but lighter |
| Metal roof | Dull gray, each sheet a little different, with dark brown rust running down the slope. Rust is never shiny. |
| Silo and other steel | Faded, with a few thin rust streaks |
| Stone and brick | A bit darker, with dirt and moss patches |
| Everything | Dirt at the bottom, gone by about 3 m up |

**How worn, from 0 to 1**

| Building | Worn |
|---|---|
| Barn | 1.0 |
| Silo, coop | 0.8 |
| Farmhouse | 0.5 |
| Town buildings | Start at 0.3. That one is a guess. |

These are easy to change. Chris picks the final numbers.

### How to do it

- **Paint it in once.** The test worked the wear out live for every pixel. Do not ship that. The laptop is already at its limit there.
- Write a script that makes worn copies of the shared textures. The buildings share one set, so it is a short list.
- Swap them in by material name: `Barn Red`, `Barn Red Batten`, `Barn Roof Tin`, `Farmhouse White`, `Trim White`, `Coop Planks`, `Silo Harvestore Panels` and so on
- Start from real photos where you can. Poly Haven has peeling paint, worn planks and rusty corrugated iron, all CC0.
- For the rust and faded paint colors, use the numbers in Salvage Road's `rust.ts`
- Put the dirt at the bottom into the model's vertex colors
- Tiling textures repeat. Make the worn ones cover a bigger area, or the same rust patch shows up in a row.
- Rust needs high roughness and no metalness
- Leave glass, interiors and light bulbs alone
- **Keep the clean textures too.** Clean and worn on the same model is already two skins.

## Light

- Start the game in late afternoon. Low warm sun, long shadows, a hazy horizon.
- Noon should still look good, just quieter
- Night is dark blue, with warm windows and one light over the barn door

## For ChatGPT

Paste this part when you want art. One picture at a time.

> Open Most Days is a free farming game set in the modern Midwest. Real proportions, worn wood, faded paint, light rust, warm late-afternoon light, dusty air. No cartoon, no neon, no real brands or logos, no emojis. Colors: barn red #7A2E2A, faded cream #E5DDD0, galvanized gray #8E9290, silo blue #2F4468, dry grass #A9995E, soil #4A3A2B.

**Make these, in this order**

1. **The sign for the stand.** Hand painted on an old board, a little uneven: OPEN MOST DAYS. Under it, small: "If nobody's here, leave money in the box."
2. **Price cards.** Blank cardboard cards with a string hole, front on and flat
3. **Seed packets.** Tomato, sweet corn, strawberry, potato. Plain paper, one drawing each.
4. **Town signs.** DEPOT, DINER, SEED AND FEED, LUMBER, EGGS, SWEET CORN
5. **"Scan to pay" sign.** A made-up square pattern that does not scan. No real payment brand.
6. **The game's logo,** made from the stand sign

**Rules:** flat, front on, plain background. Put ideas in `art/concepts/` and approved art in `art/approved/`. Concept pictures never go into the game itself.

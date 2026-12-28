# Open Most Days — The Miller family and their markets

**December 27, 2026 — Job 2, Chris's updated handoff.** Proposed family, market names and game-dollar prices for review. The Millers own the East Field, Back Forty and two markets: one beside their farm by the highway, and one in the Crossroads. The player's market at Home is always the player's. Friendly rivals and buyers, not enemies. Nothing in this file is implemented.

## The Millers

| Name | Age | Who they are |
|---|---:|---|
| **Marlene Miller** | 64 | An experienced farmer with a warm smile and a quietly competitive relationship with everyone's tomatoes; she runs the farm-side market and keeps a notebook of what sells. |
| **Dean Miller** | 66 | Marlene's husband, a practical former farm mechanic who looks after buildings, deliveries and equipment, and insists every squeak is a different problem. |
| **Leah Miller** | 38 | Their daughter, a cheerful, sharp-eyed shopkeeper who runs the Crossroads market, especially its fresh-food and fish counter. |
| **Sam Miller** | 34 | Their son, a hardworking, slightly absent-minded farm manager who helps Marlene with harvests, crates and receiving deliveries. |

Use existing licensed town character bodies and recolors/available outfits; check what is already in Chris's library. No new Meshy. Marlene is the already established NPC_ROSTER character. Dean and Sam need no counter dialogue set in this pass.

## Market 1 — beside the Miller farm

**Counter:** Marlene. Sam can assist with receiving.

Name options (in preference order):
1. **Back Forty Farm Market**
2. Miller's Roadside Market
3. East Field Produce

Identity: weathered cream signboards with barn-red hand-painted letters and a navy border. A working farm market, with produce bins, egg shelves and a separate receiving spot for hunting goods. No logos or real brands.

**Buys:** tomato, corn, carrot, potato, onion, lettuce, strawberry, eggs, fresh cuts, and dried hides. Fresh cuts are delivered to a suitable holding/receiving area; hides are separate from food. Doesn't buy whole animals, fish, cooked meals or speculative future goods. Base offers equal current Home retail game values (subject to actual demand); selected goods below get small premiums.

| Preferred goods | Home base/unit | Proposed farm offer |
|---|---:|---:|
| Corn (corn) | $2 | $2 each, +$1 per complete 4 ears |
| Eggs (egg) | $2 | $2 each, +$1 per complete 4 eggs |
| Dried deer hide (drydeer) | $30 | $33 |
| Dried boar hide (dryboar) | $24 | $26 |

Corn/egg bonuses are computed once on the accepted delivery, not a separately rounded amount for every item: no odd fractional cash. The farm's fresh-cut purchases use existing IDs only, not new species-specific cuts.

### Marlene's six counter lines
1. "Morning! Good to see you out here."
2. "You've got a little something growing, then?"
3. "Eggs go quick on a nice morning."
4. "I'll take those right off your hands."
5. "Your tomatoes look good. I reluctantly approve."
6. "Tell Dean the barn door squeaked again. He'll know which squeak."

## Market 2 — Crossroads

**Counter:** Leah. More of a neighborhood grocery stop, with a strong fish and smoked-food counter.

Name options (in preference order):
1. **Miller's Corner Market**
2. Crossroads Provisions
3. The Town Pantry

Identity: navy lettering on worn cream boards, thin barn-red accent; a slightly tidier town market but unmistakably part of the same family business. No real companies, logos, or decorative marks that obscure the name.

**Buys:** all seven crops, eggs, whole bluegill and pike, bluegill and pike fillets, all eight fresh cuts, smoked meat and fish, and dried hides through a separate receiving shelf. No whole hunted animals, raw hides or cooked meals. Base offers equal current Home retail game values (subject to demand); a few specialty goods earn more.

| Preferred goods | Home base/unit | Proposed town offer |
|---|---:|---:|
| Bluegill fillets (bluegillfillet) | $6 | $7 |
| Pike fillets (pikefillet) | $18 | $20 |
| Deer jerky (jerky) | $13 | $14 |
| Bacon (bacon) | $25 | $27 |

### Leah's six counter lines
1. "Hey! What've you brought me today?"
2. "Take your time. I'll be right here."
3. "Fresh fish never hangs around long."
4. "I'll get those fillets in the cooler."
5. "Mom says your corn is good. That's practically a medal."
6. "We're out of jerky again. Personally, I blame the jerky."

## Current goods reference

From current `game/src/farm/garden.ts`, `stand.ts`, and `kitchen.ts`. Use existing save IDs, not new products for the same goods.

| Group | Accepted goods and base values |
|---|---|
| Seven crops | Tomatoes $1, corn $2, carrots $1, potatoes $1, onions $1, lettuce $2, strawberries $1 |
| Eggs | Egg $2 |
| Fish (Crossroads) | Bluegill $4, pike $12, tray of bluegill fillets $6, tray of pike fillets $18 |
| Fresh cuts | Backstrap $12, roast $8, stew meat $5, ground meat $4, chop $9, ribs $8, pork belly $10, whole rabbit $6 |
| Smoked (Crossroads) | Deer jerky $13, rabbit jerky $15, smoked roast $20, bacon $25, smoked chop $22, smoked ribs $20, smoked bluegill $10, smoked pike $30 |
| Dried hides | Deer $30, rabbit $10, boar $24, bear $120 |

**Balance:** both markets offer another place to sell; they don't replace the player's automatic market. Trade-offs are convenience, distance, and a modest bonus for a preferred product. Keep offers predictable and local stock/demand bounded. Premiums and exact caps need play-testing. Don't create new goods, double-sell a crate, change the existing packing/automated town-pickup rules or add a new distribution feature for this step. The existing automatic produce buyer pays 25% more for packed crates per TASKS; preserve that rule, and apply any market premium only to a distinct actual sale, not the same crate twice.

## Two independent hunters

These are locals, not hireable farm workers. Their existing AI and assets may be reused when Claude Code implements them. They buy/sell through the same economy, deliver to the Millers, and don't take the player's hunt inventory.

### Ray Whitcomb — 51
An unhurried, friendly hunter who supplies Marlene's farm market with fresh cuts and dried hides; he's proud of having the most carefully packed cargo in the county.

- "Marlene likes the delivery neat."
- "Quiet out there today. Just how I like it."
- "I'll let you have the next stretch of woods."
- "The deer don't read my calendar, apparently."

### Jordan Pike — 39
A low-key and slightly competitive hunter who sells fresh cuts at Leah's Crossroads counter, takes care not to crowd other hunters, and is always surprised by how much he enjoys talking about the weather.

- "Good to see another face out here."
- "Leah's expecting a delivery."
- "I'll take the other trail."
- "I came for the hunting, stayed for the weather commentary."

## Signs — approval gate

Once Chris chooses **one name per market**, make two original PNG reference signs, each 2048 × 512, flat and straight-on, words spelled exactly as chosen, hand-painted on worn boards, isolated with nothing surrounding them. Color families: matching cream/barn-red/navy, farm sign warmer and more weathered, town sign neater with navy prominent. No Meshy and no new building/character generation. Chris saves approved images to `assets-library/incoming/`; Claude Code handles the asset check and import. Do not generate any signs before the names are picked.

# Open Most Days — Goods catalog, restaurants and distribution

**Checked against the live game on Dec 27 by Claude Code:** every price, recipe, animal yield, hook count and time marked existing below is correct. The code is `game/src/farm/kitchen.ts`, `stand.ts`, `butcher.ts`, `smokehouse.ts` and `hunt.ts`. If the code and this file ever differ, the code wins.

**December 27, 2026 — planning handoff.** Use this as the goods index for every farm, market, restaurant and delivery. Existing data below was verified in current TypeScript and the plan; "planned" and "proposed" are not in-game claims. Prices are current stand retail game dollars, not proposed wholesale prices. No new Meshy credit or code change. Reuse existing GLBs, licensed props and simple original crate/item geometry. Update the catalog when a good is actually implemented; do not duplicate an ID.

## 1. Farm goods — existing

Source: `game/src/farm/garden.ts` and `stand.ts`.

| ID | Item | Retail/unit | Uses |
|---|---|---:|---|
| tomato | Tomatoes | $1 | Fresh produce, salad, future sauces |
| corn | Corn | $2 | Fresh ears, roast corn, later animal feed |
| carrot | Carrots | $1 | Fresh produce, salad, stew |
| potato | Potatoes | $1 | Fresh produce, roast potatoes, stew |
| onion | Onions | $1 | Fresh produce, salad, stew |
| lettuce | Lettuce | $2 | Fresh produce, salad, later sandwiches |
| strawberry | Strawberries | $1 | Fresh fruit, future jam and desserts |

Other farm goods (not currently implemented here): eggs (chicken coop pending), milk (dairy later), wheat/grain, beans, apples, grapes, pumpkin, mushrooms, sunflower seeds, herbs, cucumber, pepper, berries beyond strawberries. Some are in the world and food plans in `GAME_DESIGN.md`; others are future proposals. No new crop assets until Chris resumes that work. Potential derived goods: flour, bread, jam, preserves, cider/juice (non-alcoholic), cheese, butter, cream, feed, boxed produce. Require input sources before being sellable. Existing supply drops, seeds, plant food, soil, planters, lumber crates and hydroponics parts can later be non-food freight with separate categories, not invented current inventory.

## 2. Hunting and animal parts

Current full butcher recipes from `game/src/farm/butcher.ts`:

| Species | Raw meat outputs | Other outputs |
|---|---|---|
| Deer | 2 backstrap, 2 roast, 2 stew meat, 2 ground | 1 deer hide, 1 fat, 1 bones |
| Rabbit | 1 whole rabbit | 1 rabbit fur, 1 bones |
| Boar | 2 chop, 2 ribs, 1 belly, 3 ground | 1 boar hide, 1 fat, 1 bones |
| Bear | 6 roast, 4 ribs, 6 ground | 1 bear hide, 5 fat, 2 bones |

Whole animals are transport inventory, not ordinary grocery shelf items. Full vs field choice in [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md). Hunter automation currently excludes bear; bear can be player transported. Pheasant/elk only planned/possible per `GAME_DESIGN.md`, not live. No new species commissioned.

| Existing cut ID | Name | Retail |
|---|---|---:|
| backstrap | Backstrap | $12 |
| roast | Roast | $8 |
| meat | Stew meat | $5 |
| ground | Ground meat | $4 |
| chop | Chop | $9 |
| ribs | Rack of ribs | $8 |
| belly | Pork belly | $10 |
| rabbit | Whole rabbit | $6 |

| Raw material | Raw ID / retail | Dried ID / retail | Destination |
|---|---|---|---|
| Deer hide | deerhide / $15 | drydeer / $30 | Tannery, clothing |
| Rabbit fur | rabbitfur / $5 | dryrabbit / $10 | Clothing |
| Boar hide | boarhide / $12 | dryboar / $24 | Tannery, clothing |
| Bear hide | bearhide / $60 | drybear / $120 | Clothing/bear suit |
| Bones | bones / no retail price defined | — | Future fertilizer/material shop |
| Fat | fat / no retail price defined | — | Future render/soap/wax workshop |

Current garments: buckskin coat (3 deer hides + 1 rabbit fur), boar-hide gloves (2 boar hides), rabbit-fur hat (4 rabbit furs), bear suit (2 bear hides). Source `hunt.ts`. Existing hide drying racks: 6 hooks, 2 game hours to dry. Preserve reserved hides and player choices. Later optional byproducts only if a real useful recipe exists: leather, fur lining, tallow, soap, bone meal, fertilizer. Avoid inventory clutter and unnecessary hunting incentives.

## 3. Fishing

| Status | ID/item | Retail | Use |
|---|---|---:|---|
| Existing | bluegill | $4 | Fresh, grilled, smoked |
| Existing | pike | $12 | Fresh, grilled, smoked |
| Planned | Trout (creek) | TBD | Fresh, grilled, smoked |
| Planned | Bass (lake) | TBD | Fresh, grilled |
| Planned | Catfish (deep water) | TBD | Fresh, fried/chowder idea |

Current fish carrying limit 20 per stringer; restaurant and depot freight use separate crates of limited capacity, not extra infinite storage. Fish can be hauled on ice, but no punishing spoilage; delays pause/hold and do not permanently destroy goods.

## 4. Existing cooked and smoked products

Source: `game/src/farm/kitchen.ts`. These exact IDs/recipes are live data; do not replace them with renamed duplicates.

| Meal ID | Current meal | Inputs (units) | Retail |
|---|---|---|---:|
| roastcorn | Roast corn | 1 corn | $4 |
| roastpotato | Roast potato | 1 potato | $2 |
| salad | Garden salad | 1 lettuce + 2 tomato + 1 carrot + 1 onion | $12 |
| grilledbluegill | Grilled bluegill | 1 bluegill | $8 |
| grilledpike | Grilled pike | 1 pike | $24 |
| steak | Grilled backstrap | 1 backstrap | $24 |
| ribplate | Rib plate | 1 ribs | $16 |
| burger | Burger | 1 ground meat (existing simplified recipe) | $8 |
| stew | Bowl of stew | batch: 2 stew meat + 2 potato + 1 carrot + 1 onion -> 2 bowls | $14/bowl |

| Smoked ID | Product | Input | Retail |
|---|---|---|---:|
| jerky | Deer jerky | stew meat | $13 |
| rabbitjerky | Rabbit jerky | whole rabbit | $15 |
| smokedroast | Smoked roast | roast | $20 |
| bacon | Bacon | belly | $25 |
| smokedchop | Smoked chop | chop | $22 |
| smokedribs | Smoked ribs | ribs | $20 |
| smokedbluegill | Smoked bluegill | bluegill | $10 |
| smokedpike | Smoked pike | pike | $30 |

One input -> one smoked product. Current smokehouse has 12 hanging hooks, 3 game hours smoking. Naming note: current meat input is generic, yet jerky is labeled deer; preserve existing save IDs, consider source-aware naming only with explicit approval. Don't introduce species-specific duplicates accidentally.

## 5. Restaurants — proposed menus and buyers

Restaurants are customers as well as destinations the player can visit, eat at or supply. Start with one existing building (Crossroads diner). Each needs only a small menu, opening hours, delivery acceptance and a visibly occupied counter. Existing menu items first; new recipes only once inputs and visuals exist. All names original proposals, no real brands.

| Business | Owner / location | Launch-ready menu from existing goods | Additional future menu |
|---|---|---|---|
| **Crossroads Counter** | Jo Raines, existing diner | Burger, roast potato, salad, stew, grilled bluegill, grilled pike | Eggs & breakfast potatoes, toast, BLT, strawberry shortcake, apple pie, fish fry once appropriate inputs exist |
| **Gus's Smoke Shed** | Gus, existing smokehouse/market | Jerky, bacon, smoked roast/chops/ribs, smoked bluegill/pike | Smoked meat sandwich once bread exists, smoked roast plate with potatoes |
| **Farm Market Kitchen** | Hal and Eli, existing market | All existing cooked meals, fresh produce | Farm breakfast, berry jam, pumpkin pie, soup of the day |
| **Creekside Fish Counter** (parked) | Future buyer near water, not a new building until approved | Grilled and smoked fish; salad/potato sides | Trout plate, fish chowder after milk, fried catfish when species exists |
| **Miller Farm Pantry** (parked) | Marlene's farm pickup shelf | Fresh seasonal produce | Preserves, bread, eggs, cheese, pie once supported |
| **General store** (parked) | Existing Crossroads shop, future staffing | Jerky, smoked products, boxed produce | Flour, jam, preserves, dry goods, seed, animal feed |
| **Tannery / workshop** (parked) | Future reuse of available shed | Raw/dry hides, bones and fat as business inputs | Leather, gloves, soap, fertilizer, wax |

Nina's seed shop is a non-food buyer (seed/supply packaging and later deliveries), not another restaurant. No new business until existing jobs work and Chris approves.

## 6. Distribution company — first-person logistics, distinct from Supply Line

Proposed name: **Most Days Supply Co.** Company grows naturally out of the farm market's existing supply chain. A future small depot with loading dock, van, shelving and a handwritten dispatch board. Do not recreate a commercial logistics simulator; the system is relaxed, optional, tangible.

**Supply Line** shows and runs how goods are produced (crop/fish/whole animal -> processing -> raw/cooked/smoked/fur outputs).  
**Distribution** physically moves the actual goods between businesses and customers (origin -> crate -> vehicle -> destination -> receiving shelf). Existing supply/stock counts are the only source of truth. No new goods created simply because a contract appears.

### First-person loop
1. Walk up to dispatch board or open a Distribution page on the existing J phone. Choose a small order: e.g. Crossroads Counter wants 4 potatoes, 2 tomatoes, 2 steaks, 1 grilled fish (example, configurable).
2. Reserve the approved list against existing stock. Player visits production/market/storage and loads actual items into simple color-coded crates (produce, cold food, dry goods, materials). A crate has an inventory ID, visible label/count and capacity; view a compact manifest.
3. Hand-carry locally or load a van/pickup's cargo sockets. Drive a long trip **only if player vehicle driving is independently approved**; initial build can use assigned NPC transport, meet/callback at destination, or walk a local route. The user can choose first-person manual loading and unloading from day one even when driving is automated.
4. Walk to the restaurant receiver/delivery shelf, unload crate(s), check accepted quantities, get a delivery receipt and payment on completion. NPC thanks you in context, not an intrusive cutscene. Return empty crates; incomplete orders can be finished later or canceled with clean release of reservations.
5. Later assign a driver/farmhand to do an entire route, define recurring restaurant orders, and purchase or freely customize more vans/pickups with existing asset bases. Optional manual driving is a distinct design decision. No real-money charges.

### Systems/balance
- Initial route: Home market -> Crossroads diner only. Start small, then add seed/general shop, Miller, fish counter, workshops. Use current parking and map anchors; don't move buildings, add roads or unlock bridges without approval.
- Order has stable ID, destination, item IDs/quantity, reservation, accepted counts, status, reward; each crate/vehicle holds the same actual goods. Reserve stock but allow a visible manual cancel. Existing market and automated jobs cannot sell reserved stock or take from player inventory unexpectedly.
- Pay on actual accepted delivery; no duplicate market sale plus delivery payment. Deliveries may have a modest wholesale per-unit value and service fee (prices TBD), not guaranteed exploit profits. Same goods can be sold retail, cooked, or shipped — mutually exclusive.
- No harsh deadlines, impossible loss or spoilage. Capacity, routes and optional batching are the tradeoffs. Even when offline, if automation eventually runs, never process stock more than once and keep old saves compatible.
- Depot can handle separate cold/raw/ready-to-eat cargo and non-food goods. For gameplay this is a simple labeling/slot rule, not a real-world cold-chain simulator. Don't carry whole game with grocery/meal crates.
- Reuse existing van V03 or V01 for early transport, sourced and optimized per registry. Use simple crates/baskets/coolers from existing assets or original basic geometry. No unique model per good. If new future goods lack an asset, use a clearly labeled generic box first.
- Metrics: shipments today, goods accepted, earned delivery fees, active/parked routes. No forced grind, no game-wide economic simulation until the loop feels good.

### Implementation handoff (after approval)
1. Finish truck cargo + processing choices and preserve current goods IDs.
2. Hollow the diner/receiving location and assign Jo before adding any orders. One depot/market staging point, one route, one vehicle family and one reusable crate.
3. Add pure reservation/load/unload/delivery functions separate from views; old-save migration; acceptance, cancel/refund, capped stock, inventory conservation, NPC/player parity and no duplicate payment tests.
4. Player physically loads/unloads and receives payment; no brand names, no Meshy. Play-check, F9 and console checks. Expand only after Chris approves this first route.

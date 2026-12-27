# Open Most Days — Hunting, carcass transport and Dale's truck

**December 27, 2026 — design handoff.** Chris approved the direction: an old hunting pickup with a front game/cargo rack and extra bed storage; choose faster field processing for less yield or transport a whole animal home/to Walt for more. Numbers, interface and mounting geometry below are proposed for play-testing, not live code. Keep the relaxed game and existing bow-only hunting. No new Meshy credits.

## Dale Rusk's pickup (V01 variant)

Reuse the V01 truck base in [ASSET_TRACKER.md](ASSET_TRACKER.md), not a second pickup model. **Its source and license are not verified yet**, so it cannot go in the public repo until they are. Worn olive-drab late-1980s/1990s-style generic 4x4, sun-faded paint, dented but functional panels, mud on tires and lower body, steel wheels, old cloth seats, amber utility light optional, dark olive bed rails, removable rear cooler, tie-downs, rubber bed liner. No real brands, no weapons mounted to the truck. Replace the earlier enclosed bed-cap idea with an open usable bed.

- Front: recognizable low steel game rack mounted at the front of the hood/bumper area, with a reinforced frame, simple tie-downs and original mesh geometry. Keep lights and driver's sightline reasonably clear. Visible animal/cargo placement, not a mere icon.
- Bed: open, divided cargo zones, room for whole game and separate lidded supply crates. Tailgate/rack can animate if cheap; wheels already need steering/rotation.
- Use a shared cargo socket component; visual low-detail proxies reuse the existing animal meshes/silhouettes with a neutral covered/secured pose. No exposed wounds, gore or graphic cutting. Large bear uses the bed by default because it obscures the windshield on the front rack; front rack takes appropriately sized deer/boar or bundled cargo; if a full bear visually fits safely in the eventual model, test as an alternative. No new carcass asset generation.
- Proposed gameplay capacity in **units, not real-world weight**: front 5 (one deer or boar); rear 20 (one 15-unit bear plus a 4-unit deer, or up to five deer). Current game units are rabbit 1, deer 4, boar 5, bear 15. Adjust for visible dimensions and prevent overlap; bed also carries boxes by reserved slots. These are balance targets only.
- Player can request Dale's truck pickup or load/unload while parked; vehicle ownership and manual driving are still separate decisions. Existing NPC jobs may deliver automatically. No automatic bear hunting for Dale unless separately approved; hunter's current jobs exclude bear.

## Full harvest vs field harvest

**What the live game does today (checked Dec 27):** you hold to dress an animal where it fell, carry it whole (up to 30 units), hang it at the butcher shop, and cut it up there by hand or let Walt do it. So "take whole animal" is already built. New here: the quick field option, and Dale collecting. A separate home bench may not be needed, because the butcher shop already stands at Home and you can use its table yourself.

After an animal is down, a brief non-graphic first-person interaction offers:
1. **Process here — quick and lighter.** Finish a short abstract interaction, obtain a smaller set of useful cuts and a hide; no bones/fat. Carry the resulting goods easily, load them into the truck, or return to market.
2. **Take whole animal — best yield.** Existing carry inventory, optionally load onto the rack/bed, unload at Home's proposed processing bench or Walt's receiving rail. Use the existing butcher logic and full yields. The home bench is just a manual route to the same recipe, not another separate economy.
3. **Ask Dale to collect — hands-off.** Mark an eligible carcass for pickup; he collects and delivers it when nearby/assigned. No duplicated items or spawned reserves. Avoid a countdown that punishes the player; save pending pickups.

### Yield table
Full column is verified from `game/src/farm/butcher.ts` (current implementation); field column is **proposed, intentionally lower**. Unit counts are fictional game balance, not animal-processing instruction.

| Animal | Full processing (home bench or Walt) | Field processing (proposed) |
|---|---|---|
| Deer | 2 backstrap + 2 roast + 2 stew meat + 2 ground meat, 1 hide, 1 fat, 1 bones | 1 backstrap + 1 roast + 1 stew meat + 1 ground meat, 1 hide |
| Boar | 2 chop + 2 ribs + 1 belly + 3 ground meat, 1 hide, 1 fat, 1 bones | 1 chop + 1 ribs + 1 belly + 1 ground meat, 1 hide |
| Rabbit | 1 whole rabbit, 1 fur, 1 bones | 1 whole rabbit, 1 fur; loses bones only (already the smallest animal) |
| Bear | 6 roast + 4 ribs + 6 ground meat, 1 hide, 5 fat, 2 bones | 3 roast + 2 ribs + 3 ground meat, 1 hide |

Home manual processing is time/effort rather than a lower yield; Walt can do the same job automatically using the already existing hire system. No need for a separate fee or forced timer. Existing non-graphic game interactions and food IDs should be reused. Dried hides, recipes and later material processing in [GOODS_AND_DISTRIBUTION.md](GOODS_AND_DISTRIBUTION.md).

## Implementation contract (when authorized)

World animal -> single whole-animal inventory/vehicle slot -> ONE processing route -> parts -> storage/market/production. Field processing consumes the entire animal once. Full processing at home or Walt consumes it once. Prevent loading the same animal twice, dropping duplicates, save/reload duplication, and double payment. Cargo persists through saves, refunds/transfers are atomic, no irrecoverable losses. Moving truck animates the attached cargo; park and interact before transfers. Don't show graphic body processing. Test each species, both routes, full rack/bed, save/reload, NPC/manual equivalent, mixed crates, and existing save migration. Run F9 before/after on laptop. The bear stays as it is: Chris chose to keep the knockdown (Dec 27). Being knocked down still costs half the animals carried on your back; whether animals already on the truck are safe is a choice to make then.

## Art reference prompt (not generated)

Create an original game asset concept sheet for a generic, worn 1980s–90s Midwest hunting pickup, muted olive green, unbranded, realistic slightly stylized. Front three-quarter, rear three-quarter and side. Low reinforced steel game/cargo rack over the front bumper/hood line with no animals in the concept, open bed with thin steel rails, rubber liner, removable cooler and simple tie-downs, modest all-terrain tires, unpainted steel wheels, no logos, no text, flat light, neutral gray background. Same truck base as the existing rusty pickup; make bolt-on pieces separate. No new Meshy generation, just reference for adapting existing geometry.

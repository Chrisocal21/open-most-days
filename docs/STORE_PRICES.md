# Open Most Days — Equipment, vehicles and worker wages

**Approved store names (Chris, Dec 27):** **Field & Fence Supply** — farm supply store; **Still Runs Auto** — used vehicle lot. Both original isolated sign mockups generated with ChatGPT ImageGen on Dec 27, 2026: weathered cream wooden boards, Field & Fence dark green lettering with red trim, Still Runs navy lettering with weathered barn-red trim. Sign visuals were approved by Chris and are not in GitHub; final 2048 × 512 texture dimensions should be verified on import. No Meshy.

**December 27, 2026 — Job 7, Phase 17.1.** Suggested in-game prices, not real-world purchases or live code. Chris reviews before implementation. Existing starter saves and purchased equipment are grandfathered; do not charge twice for anything already owned. Use the existing tractor, plow and the models in [vehicles/improved](../vehicles/improved/) per [vehicle inventory](../vehicles/README.md). No new Meshy or unapproved models.

Anchor to existing values: hand crops $1–2, whole fish $4–12, fresh cuts $4–12, smoked foods $10–30, dried hides $10–120; butcher hire $300, smoker hire $400, Home buildings $450–1,500. A new farm should be able to reach its first machine with hand gardening, fishing and market sales; a mature field operation produces much more, so the larger machinery should remain worthwhile. Prices and wages are proposed for play-testing, not measured balance.

| Thing / worker | Price or earnings (game $) | Why |
|---|---:|---|
| **New farm: starter equipment** | $0 | Proposed starting hoe, watering can, basket, basic seeds and already-standing Home buildings/market; preserve existing tutorial and access to essential hand jobs. |
| New farm: starting cash | $100 | Modest seed/supply budget; not enough to bypass the opening loop. |
| **Farm supply store** | | |
| Farm cart | $200 | First useful transport upgrade for crates, reachable early. |
| Plow | $250 | Affordable attachment alongside the first tractor; not a tractor replacement. |
| Seeder | $450 | Useful next step after preparing soil by hand/tractor; adds convenience. |
| Tractor | $1,400 | First substantial machine; achievable without needing a huge harvest. |
| Flat trailer | $450 | Flexible crate/utility cargo space for an owned vehicle or tractor. |
| Grain trailer | $1,250 | Early bulk-hauling expansion once fields are producing. |
| Grain truck | $2,800 | Dedicated field transport; makes sense when a trailer is no longer enough. |
| Harvester | $6,500 | The major field milestone. A mature farm should feel rewarded when it can buy one. |
| Small motor boat | $850 | Accessible optional fishing upgrade, not required to fish. |
| Boat trailer | $250 | Modest additional purchase for moving the boat; no special premium. |
| **Used car and truck lot** | | |
| Older sedan | $550 | Modest transport, perfect for Hal and other town workers. |
| Old pickup | $750 | Practical first farm/hunting/fishing vehicle family; worn but dependable. |
| Better pickup | $1,450 | Upgrade for hauling and appearance; same existing base family if practical. |
| Work van | $1,600 | Extra utility for Walt and future deliveries; do not add the parked distribution feature now. |
| Free vehicle paint/customization | $0 | Chris's existing rule: cosmetic paint at the customization shop costs nothing in-game or real money. No paid cosmetics. |
| **NPC wages (per active game day)** | | |
| Eli Mercer — farmhand | $100/day | Reliable starting farmhand; earns an old pickup in about 8 active days from zero. |
| Owen Harlan — farmhand 2 | $85/day | Useful cargo-handling role; old pickup in about 9 active days. |
| Tess Adler — farmhand 3 | $90/day | Planting specialist; old pickup in about 9 active days. |
| Hal Bennett — market clerk | $70/day | Town commute; older sedan in about 8 active days. |
| Dale Rusk — hunter | $105/day | Long woods trips and hauling; old hunter pickup in about 8 active days. |
| Reed Calder — hunter 2 | $95/day | Trail knowledge; old pickup in about 8 active days. |
| Mae Brooks — hunter 3 | $100/day | Hauling specialist; old pickup in about 8 active days. |
| Walt Kessler — butcher | $110/day | Specialized work; work van in about 15 active days. |
| Gus Voss — smoker | $100/day | Specialist; old smoker pickup in about 8 active days. |
| Earl Finch — fishing worker 1 | $80/day | Patient angler; old fisher pickup in about 10 active days. |
| Micah Torres — fishing worker 2 | $85/day | Hauling fish; old pickup in about 9 active days. |

**Proposed wage rule:** the once-only hiring prices in NEW_WORKERS and existing butcher/smoker hires stay unchanged. Workers' personal savings are simulated job earnings, tracked separately from the player's cash and inventory, credited once per active worked game day; no automatic recurring withdrawal from player cash, no debt, no penalty for choosing to relax, and no free player money. Their own vehicles are purchased from their savings once, assigned a matching owned vehicle and parking spot; existing vehicles remain available. Do not invent vehicle models; use the fifteen model variants already made, and review their appearance. Vehicle purchases are in-game currency only. The estimated days assume zero starting savings and one full wage per active day; these are proposals, not scheduling guarantees. Do not change saving/ownership logic until Chris says yes.

**Next:** review the two store sign mockups, then move to MORE_FISH.md per the handoff. No Meshy approval implied.

## Still Runs Auto expansion — proposed, Dec 27

Chris asked for additional zero-new-asset-cost cars and a shop. Use this already named used-car lot rather than add a duplicate business. Optional modular extra vehicles, compatible parts, restoration projects, test drives, sell/trade and free paint; buy with game currency only. See [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md) for inspected candidate sources and scope. No prices or extra asset imports approved by this proposal. El Cajon remains the starter; test it before adding extra vehicles.

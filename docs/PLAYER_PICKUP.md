# Player pickup — reuse plan

**Dec 27, 2026 · EL CAJON MODEL CHOSEN BY CHRIS; REUSE PLAN AND STAGE 1 APPROVED.** The Salvage Road El Cajon supersedes the generic starter pickup body; the modular asset rule and accessory requirements remain approved. Stage 1 is cleared for Claude Code to implement; no gameplay code has changed yet. This is not authorization for paid Meshy work, wholesale source imports, new dependencies, or later milestones.

## The vehicle

- One original Salvage Road El Cajon coupe-utility as the player vehicle. Reuse the existing procedural model and opening panels, optimizing geometry for OMD first. Previously mocked generic pickup bodies are retired for this player vehicle.
- Free paint customization at Still Runs Auto; no brands. Separate every actual cab door, hood, wheels, steering wheel, tailgate, hitch, cargo and detachable optional accessories. Optional parts are bought with in-game money; paint remains free.
- First-person, enter/exit when stopped, easy automatic driving. Cargo is visible in the open bed, persists, loads/unloads when parked. No mandatory repair, fuel or racing loop for the initial build.
- Keep `vehicles/README.md` and [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md) as the asset/cargo contracts. No new paid model.

## What we can reuse from Chris's other games

Reviewed local checked-out sources; the listed tests exist, but were not run. Confirm ownership and third-party terms before copying. Adapt the small standalone functions to OMD's types and existing simulation, do not copy entire apps, dependencies, assets or world data.

| Game / local revision | Files | Approved reuse plan |
|---|---|---|
| Salvage Road `18193a4` | `src/rules/driving.ts`, `tests/driving.test.ts` | Throttle, reverse only after slowing/stopping, brake, steering limits, resistance. Plain TypeScript; tune for relaxed speed and forgiving handling. |
| Salvage Road | `src/rules/vehicleZones.ts`, `tests/vehicleZones.test.ts` | Front/door/bed interaction zones and side-aware entry/exit; use the El Cajon source measurements and OMD world transforms. |
| Salvage Road | `src/rules/vehicleStorage.ts`, `tests/vehicleStorage.test.ts` | Atomic cargo transfers; OMD inventory IDs and slot rules, not Salvage Road's item catalog. |
| Project Baja `2b138dd` | `viewer/bug_viewer/src/placement/vehicleSurfaces.js`, `src/placement/vehicle.test.js` (same viewer root) | Measured local cargo surfaces, wheel-well clearance, detachable rack availability. Use measured dimensions of the adapted El Cajon. |
| Project Baja | `viewer/bug_viewer/src/game/cargoStack.js` | Compact visual cargo layout if needed; enforce OMD capacity so no visible overlaps. |
| Project Baja | `viewer/bug_viewer/src/vehicle/{sim,config,tire,surfaces}.js` | Later candidate for surface grip, slip and simple suspension feel if the initial driving model needs it. Do not run the whole Baja simulation in parallel. |
| Least Concern `f1d23b3` | `game/src/core/physics.ts` | Existing Rapier bootstrap/reference only if measured OMD collision needs justify it. Not required for prototype. |
| OMD `686079c` locally | `tools/vehicles/vehicles.mjs`, `game/src/player/walker.ts`, `vehicles/README.md` | Current named wheels/tailgate/cargo parts, ground/water/collision integration, camera/player state. Keep the existing world and save model. |

OMD currently uses Three.js and IndexedDB; no Rapier/Cannon in local game package. Start with one light simulation and deterministic collision/terrain integration. No new dependency without approval.

## Three milestones

| Step | Deliverable | Test to pass |
|---|---|---|
| 1 | Parked pickup, all cab doors/hood/tailgate independently open, working cab view, easy enter/exit, basic forward/reverse/braking; empty usable bed | Drive to market and back, reverse and park, exit safely, no wall/water clipping. |
| 2 | Cargo transfer and attachment sockets | Carry harvest crates, cooler/fish and whole game to truck; transport to market or butcher; see cargo and unload exactly once; save/reload preserves it. No duplication or loss. |
| 3 | Purchasable detachable hobby kits and working trailer hookup | Optional cooler/rod rack, utility crates, front game rack where appropriate, hitch existing farm/boat trailer. Test one at a time. |

**Acceptance:** use measured geometry, separate interactive meshes/pivots, no baked cargo; under 15k triangles truck, 1K texture set, meter scale and +Z forward. Keep driving easy. Existing tests + new OMD tests, build check, FPS comparison, Chris playtest. No gameplay approval based on a mockup.

## Current model decision: Salvage Road's El Cajon

**Chris explicitly chose his existing El Cajon as the player vehicle.** This supersedes the generic navy/cream extended-cab pickup body and the earlier pickup mockup shapes. Keep those images as historical references for the accessory ideas only. Keep the original El Cajon name and its own 1960s-style coupe-utility silhouette; do not recreate a real branded vehicle, add a manufacturer logo, or make a different base for each job.

| Existing source (local Salvage Road, revision `18193a4`) | Verified finding |
|---|---|
| `src/render/elCajon.ts` (model history at `84e3add`) | Code-generated Three.js model, exported function `createElCajon(condition)`. Returns body, four independent wheels, 14 named removable body-part groups, and `setHoodOpen`, `setDoorOpen`, `setTailgateOpen`. Actual cabin, bed, engine and steering wheel geometry in source. Original local model, not a newly downloaded GLB. |
| `src/render/rust.ts` | Existing procedural wear shader; adapt to OMD's materials/paint rather than copying survival condition logic. |
| `src/lab/types.ts` | Meter-scaled forward +Z vehicle, bed extension 0.4 m, wheel anchor coordinates. Existing model geometry is centered on the sim chassis, not ground; normalize the vehicle placement for OMD without changing pivots. |
| `src/rules/carParts.ts` | Four wheels + 14 other pieces (18 total); use the existing separability, not compulsory junkyard restoration. |
| `src/rules/driving.ts`, `vehicleZones.ts`, `vehicleStorage.ts` | Approved reusable controls, side/hood/bed interactions and atomic cargo. Keep OMD inventory and save state. |
| Project Baja `2b138dd`, `viewer/bug_viewer/src/cajon/model.js` + `instance.js` | Existing pure Three.js port of the same El Cajon (geometry unchanged), with shared geometry, per-vehicle material copies, named part slots, independent wheel positions and hinge functions. Reuse its instance pattern; it does not lower the source triangle count. No React/R3F dependency required for the adapter. |

**Inspection:** instantiated the restored model in a read-only Node geometry audit with canvas drawing stubbed (not a rendered visual or playtest). 104,650 body triangles + 4 × 9,764 wheel triangles = **143,706 triangles** and 88 mesh objects; body extents about 2.26 × 1.41 × 5.54 m, mirrors included, wheels not included. Hood and each door rotate independently by ±1.15 rad; tailgate lowers by −π/2. Original source has no complete OMD trailer hookup or rack modules. Keep the source model, optimize construction tessellation, rim/tread detail and draw calls (target ≤15,000 triangles for the ordinary OMD vehicle, retain all separate interactive groups). Measure the resulting model, not the mockups. If optimization cannot preserve quality, bring performance measurements and LOD alternatives to Chris instead of silently relaxing the budget.
 
**What remains unchanged:** relaxed driving, free paint, purchasable removable parts, hood rack, separate front game rack, rails, fishing kit, camper platform, trailer hitch and mobile butcher/tannery options. Remeasure mounts/clearance against El Cajon, not the generic truck. No mandatory fuel, repair, salvage quest or vehicle disassembly loop. Ship the already assembled car. No paid Meshy creation, no whole-project imports or new dependency. Credit Chris's original code/model and preserve appropriate third-party notices; verify publication permissions as part of the import. Claude implements the approved Stage 1, checks performance and source attribution; cargo and accessory work remains staged.

## Historical reference: generic pickup visual/geometry review (superseded for player body)

Chris asked to return to the player truck and consider a Meshy upgrade only after visual review. The generic navy/cream 1980s–90s extended-cab appearance was considered here; Chris later superseded it with El Cajon. No official Meshy job has been authorized. The existing local GLBs were inspected, not modified:

| Candidate | Actual triangles | Useful named parts | Decision |
|---|---:|---|---|
| OMD `vehicles/improved/farmhand-pickup.glb` | 3,646 | 4 wheels, tailgate, toolbox, driver, bed and hitch sockets; 1 embedded image | Existing NPC pickup base and low-detail reference, not player model. No independent named doors/cab controls; actual hollow cab not verified. Remove toolbox from default player variant. |
| OMD hunter pickup | 3,742 | Four wheels, tailgate, front rack, cooler, front and bed cargo sockets | Reuse modular accessory and hunter variant pattern, not another player base. |
| Baja `VEH_OldPickup_Drive.glb` | 13,692 | 4 named wheels and wheel liners, no named doors/tailgate | Candidate/reference only; provenance, hatch/cab geometry and three embedded images must be checked before public import. |
| Baja `VEH_M_BlueRustPickup_Drive.glb` | 44,464 | Wheels and liners; no named doors/tailgate | Too heavy for the 15k budget; provenance unresolved. Do not import as-is. |
| Salvage Road `unfinished_pickup.glb` | 3,236 | Many separate wreck body/bed pieces | Wreck reference, not a drivable replacement. Reuse the driving and storage rules instead. |

### Historical functional target (opening/cargo requirements carry over; body shape is superseded)

- Preserve affordable, unbranded workhorse functionality on El Cajon. Low step-in height, clear sightlines through actual cab windows; basic interior shell, floor, seat, dashboard and steering wheel. Door hinges, tailgate, steering/wheel axles and optional parts must remain independent. Use the original El Cajon paint appearance; all paint can be changed for free.
- Empty usable bed from day one. Cargo items are visible, individually attachable and removed one-for-one. Trial a simple six-standard-crate layout (two across, three along) only if measured bed dimensions/clearance fit; larger goods reserve multiple positions. Test crates, whole game, a cooler, feed sacks, milk cans, lumber, packages and trailers. Exact capacity and Stage 2 behavior remain subject to Chris's review; no over-promised simulation.
- For relaxed driving: W/S or arrows for throttle/brake/reverse, A/D or arrows for steering, interactions for open/close and enter/exit while stopped; camera seated at driver eye level. Keep keyboard controls consistent with current game. No compulsory fuel, breakdowns or repairs. Reuse current inventory/save IDs and test atomic transfers once Stage 2 is authorized.
- Superseded Meshy consideration: Chris selected his existing code-generated El Cajon, so do not generate a new vehicle exterior. Keep the complete assembled in-game model under 15k triangles and one 1K texture set/appropriate simple materials. Quote the exact paid job and wait for Chris's explicit approval.

## Chris-confirmed opening panels and accessory shop requirements

**Dec 27 — design requirements approved by Chris; implementation remains staged.** No paid Meshy job authorized.

| Component | Behavior / attachment contract |
|---|---|
| Every cab door | Separate mesh, real hinge pivot, individually opens/closes; same for any rear access door if present. Genuine empty cab, no painted-on openings. |
| Hood | Independent opening hood with hinge axis, unobstructed opening arc and a simple visible engine compartment. Not a requirement for an engine-repair simulation. |
| Tailgate | Independent hinge; lower to load/unload. Cargo bed must really be empty/usable. |
| Tow hitch | Functional rear receiver/attachment socket, trailer separate. Reuse existing flatbed and boat-trailer models when appropriate. Trailer attach/detach and save/load tested. |
| Front game rack | Optional low bumper-mounted rack for secured whole-game proxies or supplies. Preserve hood opening arc, lights, driver's view. Oversize game belongs in the bed or trailer. |
| Bed side rails / utility rack | Optional removable rack for produce crates, sacks, boxes, milk cans, supplies and long goods. Measured bed and wheel-well clearance. |
| Fishing kit | Separate rod holders, lidded cooler and removable tackle container. Fish cargo and fishing equipment stay independent. |
| Utility toolbox / tie-downs | Optional independent cargo/storage attachments; default truck has unobstructed empty bed. |

- Accessories and trailers are purchasable using **in-game money** at Still Runs Auto (not real money). Paint customization remains free. Price/balance and shop interface are later review decisions, not approved numbers.
- Preserve named mount sockets, attachment compatibility, clear cargo volumes and opening arcs. Attach/remove while parked, persist selected parts and trailer connection. Remove/swap attachments back into ownership without deleting goods or duplicating stock. Test each accessory and allowed combinations; no meshes permanently fused to the pickup.
- Stage 1: all existing cab doors, hood, tailgate and simple cab/engine-bay geometry; verify easy driving. Stage 2: actual visible goods transfer and storage. Stage 3: functional optional mounted kits, trailer and accessory shop. Absence of a separate hinge, open cavity or trailer attachment is a blocker; a Meshy preview alone does not satisfy these requirements.

## Modular configurations — Chris's expanded direction, Dec 27

Chris approved the six accessory visual reference and requested a separate hood rack, removable flat camper platform over the rear bed for long trips, and mobile butcher and tannery accessories. These are design requirements, not additional paid model orders or authorization to skip milestone review. One shared El Cajon chassis with interchangeable kits; no six duplicate vehicles. Generic pickup configuration images are conceptual accessory references only; adapt their fit.

| Configuration | Removable equipment | Game use |
|---|---|---|
| Stock / everyday | Empty bed, rear receiver hitch | Default hauling; no mandatory accessory |
| Farm / market | Low flat hood rack, bed side rails, utility rack, separate crates, sacks and milk cans | Crop, dairy, supplies and distribution |
| Hunting | Low front game basket, rails, secured whole-game proxy in bed | Transport whole game to home or Walt; preserve existing field vs. full processing choice |
| Fishing | Rod-holder rack, cooler with own lid, tackle box | Fish and equipment storage; attach boat trailer if desired |
| Camper / long trips | Removable flat slatted bed-top platform with bolt-on legs, separate secured camping bags; keep bed space below accessible | Long-trip supply capacity; no permanent canopy or camper body |
| Mobile processing | Distinct stainless butcher worktop and separately mounted tannery/ leatherwork bench with covered containers, drying frame; optional trailer version | Park & deploy modular stations. Reuse existing game inventory/recipe rules, never duplicate or delete cargo. Actual recipes/yields/price and unlock balance await separate approval. |

- The hood rack must be a shallow tray (not light bar, not roof rack). Compatible mount and cargo clear the driver's sightline and hood travel; remove/stow cargo before opening and provide a separate rack-removal action. Validate geometry before modeling hinges. The front bumper basket is a different optional attachment.
- Flat camper platform is an independent bed-mounted rack, not a new truck or fixed shell. It reserves an appropriate attachment zone and height/clearance. Allow rack removal without losing cargo; mixed storage and clearance tested.
- Mobile butcher and tannery are independent swappable stations with their own input/output storage and compatible mounting sockets. Prefer one kit at a time if physical space or recipe separation requires it. Reuse existing butcher and hide/drying logic; mobile/full yield and tannery recipes are not decided yet. Abstract non-graphic game interactions, no real-world processing how-to. Only deploy/use when parked; stow before driving. No permanent body alteration.
- Accessory mounting in game uses existing inventory/vehicle attachment rules; buy with in-game currency, swap/remove and persist ownership. No need for full mechanical repair or drivetrain disassembly. Exploded concept is an art reference: some components are shown shifted for visibility; actual models must have four separate rollable wheels and intact bed sides, rear hinged tailgate only, measured dimensions/pivots/clearance. Do not send a collage/exploded sheet as one Meshy-generation input.

## Hobbies (proposals, not implementation approval)

See [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md) for ranked activities and the inspected no-new-credit vehicle candidates, paint/repair shop proposal and exact reuse sources. This supersedes the brainstorm ranking below, not the approved El Cajon stages.

| Priority suggestion | Hobby | Reusable system |
|---|---|---|
| 1 | Foraging | Collection/inventory; berries and mushrooms for recipes |
| 2 | Beekeeping | Farm/production; honey and wax |
| 3 | Wildlife photography | Optional discoveries/photo journal, no income required |
| Later | Woodworking, camping, metal detecting, orchards, birdwatching, antique hunting, boating | Reuse modular cargo and existing tools where practical; each gets Chris's approval before implementation. |

**Chris's decision (Dec 27):** approved the reuse plan and Stage 1. Implement Stage 1 first; verify tests, build and Chris's playtest before proceeding to cargo or customization. No Meshy. Stages 2 and 3 remain queued for review.

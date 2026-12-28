# Player pickup — reuse plan

**Dec 27, 2026 · REUSE PLAN AND STAGE 1 APPROVED BY CHRIS.** The pickup appearance and modular asset rule are approved. Stage 1 is cleared for Claude Code to implement; no gameplay code has changed yet. This is not authorization for paid Meshy work, wholesale source imports, new dependencies, or later milestones.

## The vehicle

- One worn navy/cream extended-cab midsize pickup; reuse the original shared OMD pickup base.
- Free paint customization at Still Runs Auto; no brands. Separate driver/passenger doors, wheels, steering wheel, tailgate, hitch, cargo and detachable optional accessories.
- First-person, enter/exit when stopped, easy automatic driving. Cargo is visible in the open bed, persists, loads/unloads when parked. No mandatory repair, fuel or racing loop for the initial build.
- Keep `vehicles/README.md` and [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md) as the asset/cargo contracts. No new paid model.

## What we can reuse from Chris's other games

Reviewed local checked-out sources; the listed tests exist, but were not run. Confirm ownership and third-party terms before copying. Adapt the small standalone functions to OMD's types and existing simulation, do not copy entire apps, dependencies, assets or world data.

| Game / local revision | Files | Approved reuse plan |
|---|---|---|
| Salvage Road `18193a4` | `src/rules/driving.ts`, `tests/driving.test.ts` | Throttle, reverse only after slowing/stopping, brake, steering limits, resistance. Plain TypeScript; tune for relaxed speed and forgiving handling. |
| Salvage Road | `src/rules/vehicleZones.ts`, `tests/vehicleZones.test.ts` | Front/door/bed interaction zones and side-aware entry/exit; use OMD measurements instead of Salvage Road's truck dimensions. |
| Salvage Road | `src/rules/vehicleStorage.ts`, `tests/vehicleStorage.test.ts` | Atomic cargo transfers; OMD inventory IDs and slot rules, not Salvage Road's item catalog. |
| Project Baja `2b138dd` | `viewer/bug_viewer/src/placement/vehicleSurfaces.js`, `src/placement/vehicle.test.js` (same viewer root) | Measured local cargo surfaces, wheel-well clearance, detachable rack availability. Use current OMD pickup dimensions. |
| Project Baja | `viewer/bug_viewer/src/game/cargoStack.js` | Compact visual cargo layout if needed; enforce OMD capacity so no visible overlaps. |
| Project Baja | `viewer/bug_viewer/src/vehicle/{sim,config,tire,surfaces}.js` | Later candidate for surface grip, slip and simple suspension feel if the initial driving model needs it. Do not run the whole Baja simulation in parallel. |
| Least Concern `f1d23b3` | `game/src/core/physics.ts` | Existing Rapier bootstrap/reference only if measured OMD collision needs justify it. Not required for prototype. |
| OMD `686079c` locally | `tools/vehicles/vehicles.mjs`, `game/src/player/walker.ts`, `vehicles/README.md` | Current named wheels/tailgate/cargo parts, ground/water/collision integration, camera/player state. Keep the existing world and save model. |

OMD currently uses Three.js and IndexedDB; no Rapier/Cannon in local game package. Start with one light simulation and deterministic collision/terrain integration. No new dependency without approval.

## Three milestones

| Step | Deliverable | Test to pass |
|---|---|---|
| 1 | Parked pickup, functional door/tailgate, working cab view, easy enter/exit, basic forward/reverse/braking; empty usable bed | Drive to market and back, reverse and park, exit safely, no wall/water clipping. |
| 2 | Cargo transfer and attachment sockets | Carry harvest crates, cooler/fish and whole game to truck; transport to market or butcher; see cargo and unload exactly once; save/reload preserves it. No duplication or loss. |
| 3 | Detachable hobby kits and trailers | Optional cooler/rod rack, utility crates, front game rack where appropriate, hitch existing farm/boat trailer. Test one at a time. |

**Acceptance:** use measured geometry, separate interactive meshes/pivots, no baked cargo; under 15k triangles truck, 1K texture set, meter scale and +Z forward. Keep driving easy. Existing tests + new OMD tests, build check, FPS comparison, Chris playtest. No gameplay approval based on a mockup.

## Hobbies (proposals, not implementation approval)

| Priority suggestion | Hobby | Reusable system |
|---|---|---|
| 1 | Foraging | Collection/inventory; berries and mushrooms for recipes |
| 2 | Beekeeping | Farm/production; honey and wax |
| 3 | Wildlife photography | Optional discoveries/photo journal, no income required |
| Later | Woodworking, camping, metal detecting, orchards, birdwatching, antique hunting, boating | Reuse modular cargo and existing tools where practical; each gets Chris's approval before implementation. |

**Chris's decision (Dec 27):** approved the reuse plan and Stage 1. Implement Stage 1 first; verify tests, build and Chris's playtest before proceeding to cargo or customization. No Meshy. Stages 2 and 3 remain queued for review.

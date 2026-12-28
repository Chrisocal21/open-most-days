# Open Most Days — engineering roadmap and core-release gate

**Chris's direction, Dec 28, 2026:** Chris likes the full rural-life roadmap, companion and mobile game, shared engineering tools and graphics ideas. He wants us to lock in and finish the essentials. **No new major gameplay expansion or major engineering workstream starts until Farming, Fishing, Hunting and Cooking are complete and Chris approves the core.** Future places should be visible in the world before they are functional. **Easy wins are the exception**: choose genuinely small self-contained improvements like photography or hiking, using code/assets already owned, without derailing the core. Existing agreed tasks, core bug fixes and minimum necessary engineering for the core can continue. This is a scope gate, not a wholesale rewrite or permission to reorder Claude's current working task.

## Start here: one task at a time

Chris makes decisions and plays the build. Claude Code in VS Code implements features; ChatGPT maintains these design/reuse/reference docs and art; use the current repository rules for code reviews and tests. The Forge roles are organizing lenses: Nora keeps scope and priorities clear; Walt/Claude owns engineering; Felix/June protect the game loop and user experience; Lou checks regressions; Nico reviews visuals; Edith tracks sources and decisions. This doesn't assert other agents are independently running. No simultaneous edits to Claude's working tree, no blanket implementation permission.

1. Read START_HERE.md, RULES.md, TRACKER.md, TASKS.md and CURRENT_HANDOFF.md. Run git status. **The inspected local checkout at `3445318` had uncommitted changes in CREDITS, MASTER, START_HERE, TRACKER, decisions, tasks, crew and other code.** Do not discard or overwrite; the newest local working state is Claude's responsibility. This documentation pass did not modify it.
2. Finish the current agreed task and its normal checks. Latest GitHub START_HERE reviewed says next farmers market site (19.12), but newer local work may supersede that. Do not re-run finished work or assume remote tracker is current.
3. Give Chris a short checkpoint showing the four core loops (Working / Needs fix / Needs playtest); point at the next **one** task blocking their completeness. Ask him to choose one thing only when a decision is actually needed.
4. Keep new recreation/mobile/companion/large engineering features parked until the release gate. Visual reservations and one separately approved easy win are allowed, not carte blanche.
5. Stop at a clean checkpoint: tested task, safe save, short report, one recommended follow-up. Chris can choose another focused block or stop and resume with notes; do not require a marathon/all-nighter to make progress.

## Gate 1 — finish the actual base game

Completion means a satisfying, reliable **agreed MVP**, not every possible crop, fish, animal, recipe or future model. Existing systems were described as live but many await Chris's playtest. Audit what works rather than assume it is missing; use existing TRACKER tasks, not duplicate tasks or retroactively expand the MVP. Chris and Claude agree what is needed for each core activity and no moving goalposts.

| Core loop | Minimal release proof |
|---|---|
| **Farming / gardening** | Player plants, tends, harvests, stores and sells an available crop; assigned farmhands can do supported work; no missing or doubled goods. Test garden and field with the existing agreed crops, current tools and realistic crew. |
| **Fishing** | Player can travel to water, catch actual available fish, store/prepare and sell or cook one. Verify already planned basic system/hired NPC work if part of the agreed core; do not require every fish species, boat, model or future hobby before completion. |
| **Hunting** | Player can hunt an existing animal, use agreed field or home/butcher processing, transport/storage as supported, sell/cook actual yields. Existing hunter work through approved routes. Verify the existing bear warning/non-harm rule; no added mandatory animal roster. |
| **Cooking** | Ingredients from the real shared inventory become supported prepared meals through existing recipes; sell or consume according to existing rules. Verify stock, timing, and output; no invented items, accidental duplicate consumption or money. |
| **Shared essentials** | Market and inventory accept agreed outputs, save/reload works with existing saves, basic transport/interaction/UI/collisions work, workers can perform assigned supported tasks and market coverage is honest. No new large supply chain, perfect graphics, every NPC, new art, arcade, mobile or companion needed for this gate. |

**Gate passes** when the tested baseline is complete in all four activities, current core dependencies are functioning, save and transaction tests pass, existing target performance rules are checked as appropriate, and Chris gives a yes after actual play. Keep the tracker statuses distinct: built vs tested vs Chris-approved. Avoid self-approval by tools. Any new major feature request waits until gate or explicit revised decision from Chris.

### World visible now, functionality later (Chris requested)

Chris wants future places visually present so the map feels like a real town even while we finish the core. Claude may propose a lightweight **visual-only/closed placeholder pass** using existing structures, procedural simple facades/signs and owned/free assets. Keep budget small, one approved placement batch at a time; don't interrupt current work or spend Meshy credits. Use sites/locations from current world map and actual approved building names/signs; working venue names require Chris approval. Add real footprints only at validated locations without moving existing terrain/save coordinates. Prior existing stand-ins are reused, not regenerated.

| Show in town | Functional state before core gate |
|---|---|
| Tavern/grill and pool/darts venue | Closed exterior/room glimpse; visibly planned, no playable activities |
| Small arcade, bowling alley, mini golf | Reserved plots, signs/low-detail shells where sensible; no games, score or purchase controls |
| Community hall, fairgrounds, future trade shops | Closed/under-development stand-ins; no pretend shop sales, NPC work or fabricated schedule |
| Future hobby equipment or other approved buildings | Static props/display only if already available and cheap; no misleading interact prompt or mandatory purchase |

Mark as **VISUAL STAND-IN / NOT PLAYABLE** in tracker/asset registry and map (optional small "Coming later" or "Closed" label); no locked feature spamming controls, fake employee jobs, fake open business, invented inventory/cash, hidden gameplay loops or unapproved models. Only use physical collision as needed for safety and layout; closed doors/walls consistent with visible building. Plan hollow rooms and separable functional parts during actual building approval; no Meshy until Chris separately approves visual, scope and cost. Nonphysical future tech (companion, mobile, engineering tools) remains in docs, not a fake button that promises unavailable functionality. Once functional, remove placeholder notices and verify actual behavior. **Do not count visual presence as completion.**

### Easy Wins lane — actual small features can be added before core gate with Chris choosing

Chris likes easy wins. Select **one** when it genuinely reuses existing pieces, doesn't expand the scope of the four core systems, does not require a new bespoke renderer/physics/service/major model, can be demonstrated and tested as one compact milestone, and does not block Claude's current core task. Estimate based on actual code; "easy" is not a promise. If it turns into significant work, park it and return to the core. Never use this lane to smuggle in a large expansion.

| Candidate | Small proof | Leave for later |
|---|---|---|
| **Photography** (already task 9.20 / photo mode 15.5) | Use current camera and own photo capture ideas, one clean photo shot/save/export or minimal journal proof. Chris reviews. | Full editing software, large collection system, mobile/cloud gallery or elaborate graphics upgrade. Keep existing approved task and choose small first slice. |
| **Hiking / scenic walks** | Existing world, map and walking; mark a few accessible scenic routes/overlooks, simple trail sign or destination card. No new procedural world or mandatory quests. | Large trail expansion, stamina/survival system, trophy grind or new navigation engine. |
| **Other candidates for Chris to pick** | A readable location sign, a bench/porch interaction if existing Back in the Day sitting code can be adapted trivially, a few authentic NPC lines, one scenic info card. | Whole new venue, full TV/media, long dialogue system, arcade and hobby engines. |

No automatic work on every idea in this list. Chris specifically highlighted photography and hiking as easy-win candidates, not a request to make all expansions now. Reuse existing photos/trails if present. If photography is already the next approved task, preserve its place and reduce scope where useful. Recommend the easiest proven next candidate after the current core checkpoint, not all in parallel.

## Gate 2 — engineering foundations (after core, not before except fixes genuinely required by core)

Technical plan, not big rebuild. Existing code already solves many of these issues. Claude audits current code before adding anything. Apply principles to core bug fixes now only where necessary; schedule larger work one milestone at a time after Chris confirms the core gate. Do not make future features require every foundation item at once.

| Priority | Why / smallest useful proof | Reuse and constraints |
|---|---|---|
| E1 **Save resilience + actual transaction correctness** | Protect player progress. Verify version migration, add an optional bounded rotating backup/restore or explicit export/import only if missing; test a real harvest-to-sale round trip. | Existing `game/src/farm/save.ts` versioned IndexedDB, pure growth/sale/refund tests, normal port/origin rules. Audit existing backup/export first; no reset/format break, no duplicate cash/items, no new cloud. |
| E2 **Separate simulation from rendering incrementally** | Most important scalability seam. Make one job/clock/state transition invokable/testable without Three.js scene/camera; one shared authoritative command + read-only state snapshot. Maintain identical behavior. Measure before extension. | Local `game/src/main.ts` uses renderer.setAnimationLoop, bounded delta time, `land.clock.update`, `gardening.update` and `help.update`. `farm/crew.ts` and view modules mix some presentation with state. Inspect newest code; move only one pure transition first, not wholesale rewrite. Use bounded steps/no catch-up explosion. No claim that a hidden/sleeping browser or closed computer runs the world. Future companion uses this same state/command contract (COMPANION_APP C0). |
| E3 **NPC task lifecycle + diagnostics** | One worker assignment with state Idle / Traveling / Working / Blocked / Off-duty as genuinely appropriate; expose reason (no seeds, destination full, missing equipment) based on real job rules. Check stable task ID, assignment, reservation and cancellation. | `farm/{needs,crew,farmhand,hunter,clerk,stand,supplyLine}.ts`; roster and in-game phone already have job flags/status. Extend, don't replace with AI/LLM or remote worker steering. Compare active and distant jobs so correct outputs occur once. |
| E4 **Data-driven catalog and content validation** | Add one new approved commodity using existing shared IDs and definitions rather than hand wiring every screen. Check recipe inputs/outputs, UI labels, buyer and storage links through a validator. | `farm/garden.ts`, `market.ts`, `kitchen.ts`, `needs.ts`, GOODS_AND_DISTRIBUTION, asset registry, save migration. Actual current code may already contain catalog pieces; extend incrementally, no giant god-file or duplicate economy. |
| E5 **World/graphics scaling** | Compare measured loaded vs heavily populated scene; add one visual LOD/culling or region-load improvement only if this is the true bottleneck. Keep near visuals strong, load/unload distant static detail; simulate distant entities via appropriate existing rules rather than render meshes continuously. | Existing 1600m square land/map, automatic tiers/render scaling, F9 performance reports and instancing; `game/src/land/{world,render,valley,plants}`, `game/src/world`, `graphics`. Do not regenerate terrain, move existing buildings or change job rules/land seed/coordinates. Visually loading chunks must never delete saved crops, NPC tasks or inventory. Keep CPU, GPU and simulation budgets separately measured. |
| E6 **Unified input/mobile readiness** | Shared keyboard/mouse/touch/controller semantic actions plus target tablet feasibility proof; one complete touch loop. | Existing device/browser adaptation task 15.7, [MOBILE_GAME.md](MOBILE_GAME.md). No new engine; actual WebGPU/device tests, fallback audit. |
| E7 **Companion connectivity** | One real authenticated phone command to the running host after prior core/command proof; accurate offline 3D map. | [COMPANION_APP.md](COMPANION_APP.md), same simulation, one save authority; no new provider/cost until approval. No runtime progress when host offline. |
| E8 **Recreation and expansion** | One pool table, then reuse shared input/physics, not a 19-game dump. | [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md), already assessed free sources. Hobbies visible placeholders first. |

This ordering is **recommended dependency sequence, not a task reorder**. Claude chooses actual smallest next step with Chris after the core gate; some independent work can wait or be skipped if audits show unnecessary. Don't hold current core features hostage to a complex future architecture.

## Internal engineering tools — choose only after proven need

| Tool | First useful version |
|---|---|
| Model inspector/registry | Extend current `tools/`, ASSET_TRACKER/PARTS_LIST/CREDITS and source verification. One report for triangle count, dimensions, texture sizes, material count, pivot names, independent functional parts, animation clip names and source/license. Flag duplicates, not automatic paid regeneration. |
| NPC inspector | Developer-only "why is this worker blocked?" from actual task, resource, destination and ownership data. Roster read-only debugging; no production cheat controls. |
| Economy/simulation fixture | Run a bounded deterministic test of one farm day from a documented fixture using pure rules and expected actual goods/cash. Stress recipe/transfers, no altering the player's real save. |
| World layout tools | Start with data-driven existing site/plan definitions plus debug preview of one proposed place and collision boundary. A full editor only if repeated placement iteration justifies it. |
| Performance/regression views | Extend existing report/log/recorder/F9; representative crowded field, workers, market, road, interiors, night and mobile. Report load times, frame times/lows, errors and memory where available. One measurement for changes that matter; do not add constant test overhead to normal game. |

## AAA feel later: enhancements, not core blockers

Original/owned or properly licensed ambience (wind, rain, distant farm sounds), surface-specific footsteps, intentional interior lighting, subtle vehicle/camera behavior, NPC weather/time reactions, ambient town events, dirt/wear/footprints. Reuse existing GRAPHICS.md, known photos/light material work, and previously approved graphics tasks; do not order duplicate effects. Asset/graphics changes after gate unless core requires them or Chris explicitly selects a small verified easy win. Follow the existing performance target and report unmeasured cases. No imported protected music or brand assets.

## Probably Fine Studios shared game toolkit — long-term

When OMD proves a system and a second owned game actually needs it, extract a small stable reusable module (input adapter, vehicle interactions, simulation rules, item/catalog validation, versioned save helpers, map renderer or asset inspector). Do not build a mega-engine before a second real consumer exists. Each module documents version, source/ownership/license, API, tests, compatibility and example. Keep game-specific rules/assets in their own projects; no forced migration of unrelated games. OMD, Least Concern, Project Baja, Salvage Road and other owned projects can benefit later. No repo-wide rewrites or copying third-party code without license and provenance check.

## Claude checkpoint template (keep it short)

```text
DONE / TESTED:
FARM:        working | needs fix | needs Chris
FISH:
HUNT:
COOK:
NEXT CORE TASK: [one current small milestone]
OPTIONAL EASY WIN: [one candidate or none]
VISIBLE STAND-INS: [existing/one proposed placement, not playable]
BLOCKER / DECISION FOR CHRIS: [one thing or none]
```

Run tests per RULES.md (targeted while building, full typecheck/test/build at clean milestone; money, harvests and saves fully tested). Ask Chris before code commit/push per repository rules. No paid Meshy/new service, no claims of tested phone hardware without real tests, no changing his live saved farm for demonstrations. Chris plays one meaningful loop and says yes, fix, or park. Avoid adding another plan instead of finishing the four basics.

**Source status:** documentation only. No code/assets, test changes, provider setup, new task claims or new build-order edits. The gate is Chris's explicit priority; the individual engineering designs and estimates are proposals until Claude reviews actual code and Chris approves a slice.

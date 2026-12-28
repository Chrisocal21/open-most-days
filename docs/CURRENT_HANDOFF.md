# Chris → Claude / ChatGPT: current handoff

## CHRIS'S LATEST PRIORITY — CORE FIRST (Dec 28)

**Read [ENGINEERING_ROADMAP.md](ENGINEERING_ROADMAP.md) first.** Chris approved the long-term direction but explicitly says **no new major expansions or engineering workstreams until Farming, Fishing, Hunting and Cooking are complete and Chris accepts the core.** Genuine blockers/bug fixes and the already-agreed current task continue; no broad refactor. Existing core status must be confirmed from current working tree and tracker; do not mark live systems complete without tests/Chris review.

Two limited exceptions:
- **Visual-only world previews:** Chris wants future places visible now. Reuse low-cost closed shells, approved signs, reserved locations and static stand-ins only; label not playable/coming later, no fake UI, economy or activity. No paid models or new feature code. Keep it small and choose placements with Chris.
- **Easy Wins:** choose one genuinely small, self-contained approved activity such as existing photography/photo mode or walking/hiking/scenic trail destinations; reuse current assets and systems, no big new dependencies. If it stops being easy, park it and finish the core.

Claude: inspect current git status and START_HERE, finish the current agreed milestone, then give Chris a four-core-loop status and **one** next core task. The engineering roadmap is a dependency proposal for after this gate. No automatic 19-game build, tablet overhaul, companion server, shared engine, task reordering or new Meshy. Prior approved direction stays recorded; do not treat scope approval as a start signal.

**Dec 27, 2026 — approved vehicle implementation scope and asset status.** Read this after [START_HERE.md](../START_HERE.md). This page is a compact entry point, not a replacement for the task tracker or detailed source records.

**Update, late Dec 27, 2026 [claude]:** vehicle Stage 1 (9.15) is now the next thing to build. Built since and waiting for Chris's look: Reed and Mae (19.4), the whole home field (18.10), sun through the crop leaves (15.9). They are on Chris's laptop only, not on GitHub. The order after the El Cajon is in [START_HERE.md](../START_HERE.md).

## Build scope — approved

| Order within the vehicle work | Scope | Status |
|---|---|---|
| 1 | Reuse Chris's existing Salvage Road El Cajon (original procedural model, 143,706 triangles; optimize first). Working two doors/hood/tailgate, enter/exit, first-person cab view, forward/reverse, braking and safe collision | **APPROVED to implement; not built/tested by this handoff** |
| 2 | Visible cargo: crops, crates, fish/cooler, whole game. Carry home or to the butcher, load/unload once, save/reload | Queued; review after Stage 1 |
| 3 | Removable racks, optional cargo kits, trailers, paint customization | Queued; review after Stage 2 |

- Free paint customization at Still Runs Auto. Relaxed automatic driving, not a vehicle simulator.
- Salvage Road: adapt small tested driving/interaction rules, with OMD types and dimensions. Project Baja: measured cargo surfaces and optional later grip/suspension. Least Concern: optional collision reference only. No wholesale app copies or new dependencies.
- [PLAYER_PICKUP.md](PLAYER_PICKUP.md) has exact source files, revisions, milestones and acceptance checks.
- [vehicles/README.md](../vehicles/README.md) defines modular nodes, pivots and sockets.
- Integrate when the existing [TRACKER.md](../TRACKER.md) vehicle step comes up; Chris has approved the scope, not a change in the overall build order. Claude Code owns game integration. Stage 1 must pass tests, build and Chris's playtest.

## Asset queue — reuse before generating

| Asset | Status | Next |
|---|---|---|
| Tess/Mae female worker | Visual approved; **no official Meshy order** | One shared body, recolor; Chris selects/prices the job |
| Eight-room bunkhouse | Meshy raw GLB created (30 credits); **not game-ready** | Existing local incoming GLB needs hollow rooms, separate doors and optimization. No duplicate generation |
| Dairy cow, wheat, processing stations, packaging | Visual approved, parked | Inspect owned/free/procedural candidates first |
| Player vehicle — El Cajon | Chris selected existing Salvage Road model; prior generic pickup silhouette superseded | Optimize procedural source, retain opening panels; fit/remap hitch and accessory sockets. No new Meshy |
| Trout, bass, catfish | Visual approved, low-priority hold | No official jobs |
| Other NPCs | Existing or placeholder models first | No paid cosmetic variants |
| Existing crops, machinery, chickens, hunting, fishing and market models | Already recorded | Do not regenerate |

**Every visual approval is art approval only.** Chris must separately authorize each paid Meshy task and its budget. No automatic generation, rigging, animations, credit spend or import. A raw GLB does not count as game-ready. All usable/replaceable parts must be physically separate, named, correctly pivoted, and attachable; rooms and cab interiors must actually be open. Static detail may be baked. Keep an original or licensed source and record verification.

## Read the appropriate canonical markdown

| Subject | Document |
|---|---|
| Asset inventory, reference filenames, origin/license, approvals | [ASSET_TRACKER.md](ASSET_TRACKER.md) |
| Five major asset blockers and complete known backlog | [PRODUCT_BLOCKERS.md](PRODUCT_BLOCKERS.md) |
| Vehicle reuse, tests and later hobby ideas | [PLAYER_PICKUP.md](PLAYER_PICKUP.md) |
| Cross-game reuse, optional hobbies and used-car/parts shop candidates | [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md) |
| Hunter's cargo, quick field processing vs. home/butcher | [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md) |
| NPC personalities, vehicles and visual prompts | [NPC_ROSTER.md](NPC_ROSTER.md), [NPC_CHARACTER_PROMPTS.md](NPC_CHARACTER_PROMPTS.md) |
| Open buildings, cabin, Vern's unusual garage | [TOWN_INTERIORS.md](TOWN_INTERIORS.md) |
| Farm/hunting/fishing goods, restaurants and distribution | [GOODS_AND_DISTRIBUTION.md](GOODS_AND_DISTRIBUTION.md) |
| Current work order, task status and testing | [TRACKER.md](../TRACKER.md), [TASKS.md](TASKS.md) |

## Full rural-life expansion roadmap

Chris asked to plan all hobby ideas in GitHub. [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md) is the canonical roadmap: 17 optional activities, nine dependency slices, locations/buyers, tools and reuse paths, Still Runs Auto expansion, persistence/performance and playtest gates. This is planning approval, not a new build order or blanket implementation authorization. El Cajon remains the selected player model; keep current TRACKER priorities. Pick one expansion with Chris after the preceding playable systems work. No new Meshy or model import by this planning approval.

## Continue from here

- Claude: check git status, read the current tracker, use the approved Stage 1 plan when reaching the vehicle task, and do one tested milestone at a time.
- ChatGPT: check the registry before each mockup. Make one new reference at a time, record the prompt and status, and wait for visual approval. Never remake an existing approved reference or submit it to Meshy without explicit scope and cost approval.
- No game code changed, no new GLB produced, and no Meshy credits spent during this documentation handoff. Prior raw bunkhouse creation is already tracked separately.

## Dec 28 — title philosophy and recreation (Chris approved design direction)

**Open Most Days means the player can choose to take a day off.** A player-operated market is open when the player or an assigned working employee covers it; without coverage it closes. Farmhands can handle assigned farm work; unstaffed manual tasks wait. The player should be free to spend the day living, not be chained to the farm. Exact schedules, role rules and economy balance are pending review.

Chris approved the wider reuse direction and requested pool/darts at a neighborhood bar, an arcade, mini golf, bowling and similar recreation. [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md) records the approved direction, proposed venue concepts, reuse paths and smallest playable phases. No new implementation tasks or build-order changes, no unapproved Meshy, no new GLBs. Select a recreation slice after current blockers with Chris.

## Dec 28 — real phone companion app (Chris requested)

[COMPANION_APP.md](COMPANION_APP.md) is the canonical Claude handoff. Chris wants an actual mobile app controlling NPC assignments while the existing game is running on another computer, including remote access over the internet. Reuse OMD's real map/Contacts/job logic and Ruckus's QR/controller pairing concepts. The PC remains the only authoritative simulation/save; no player movement or direct farming remotely. Start with a small local shared-dispatcher/map proof, then a secure cross-network PWA/relay after provider and cost review. Browser suspension/host-offline limitations are explicit. No new services, accounts, spend, code or deployment authorized by planning; schedule after current priorities.

## Dec 28 — full tablet/mobile game alongside companion

Chris asked to explore playing the full first-person game on tablets/phones **and** retaining the separate NPC-only companion app. [MOBILE_GAME.md](MOBILE_GAME.md) covers actual source reuse, tablet-first touch input, WebGPU/WebGL feasibility, measured performance tiers, and one-save/one-host rules. Start with Chris's Galaxy Tab S10 FE and the existing device/browser adaptation task; choose the implementation timing with Chris and preserve current priorities. Companion remains lightweight and cached-map-capable offline; mobile full game can host it only while actually running. No platform guarantee, app-store publishing, automatic cloud save, new services, code or spending authorized by this planning handoff.

## Dec 28 — consolidated latest direction for Claude (read these three plans)

Chris clarified the desired full tablet/mobile game input choices: **physical keyboard + mouse, a supported wired/Bluetooth physical controller, or comfortable touch-only gameplay**. Touch: left thumb moves/steers, right look/aim zone and original console-style four-button contextual diamond; controller and keyboard/mouse must also navigate gameplay, menus, map and recreation. Chris owns a tablet keyboard and mouse; actual device/controller compatibility untested. No peripheral purchase required.

| Read | Current direction |
|---|---|
| [MOBILE_GAME.md](MOBILE_GAME.md) | Full game, three input modes, tablet-first, real GPU/performance/input tests, one active save host. |
| [COMPANION_APP.md](COMPANION_APP.md) | Separate remote NPC-only app, cached 3D map manipulated by gestures/touchpad, truthful offline data, opt-in secure relay. Can pair to an actively running supported full-game host; no direct player actions. |
| [HOBBIES_AND_REUSE.md](HOBBIES_AND_REUSE.md) | Rural-life recreation, free candidate repos, shared physics/input/session adapters, staffing and venue plan. |

**Chris will ask Claude to fit these into the current plan.** Read START_HERE, RULES and TRACKER for newest order and working-tree state. Align mobile with existing device/browser adaptation task; do not disrupt current work, duplicate systems/assets, assume mobile support without hardware tests, or order new Meshy/paid services. Individual visual designs and implementation sequencing remain for Chris/Claude to review. This is the documentation handoff, not game code/deployment.

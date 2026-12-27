# Open Most Days — NPC cast and vehicles

**Updated:** December 27, 2026  
**Status:** Chris liked the existing roster direction and explicitly requested a hunter cargo truck, field-vs-full animal processing, hollow NPC buildings, and a mysterious garage resident. Broad creative direction accepted; exact dialogue, detailed visuals, balance, new NPC name and schedules remain proposals for review. No live code was changed or phase reordered.

## Creative direction

A small town of believable people with specific, slightly odd habits. The player is never the punchline. People have jobs, friendships, opinions, flaws and routines. Humor comes from understatement, earnest absurdity, ordinary inconvenience and running jokes. No copied game characters, dialogue, brands, exaggerated accents, offensive caricatures, constant chatter, forced quests or comedy that interrupts relaxing play. Most lines are practical or warm; a smaller share are funny, and rare lines reward repeated visits.

**Visuals:** Worn-out but cared-for modern rural clothing, adult realistic proportions, natural Midwest colors, no brands, no new Meshy. Preserve the existing farmhand turnaround. The other appearance notes below describe desired details; compare the real in-game meshes first, and achieve differences with available clothing, colors and existing props. Don't replace a working asset merely to match a sketch.

## Current cast — five workers

| NPC | Current state | Proposed look and voice | Personality, habit and relationship | Vehicle |
|---|---|---|---|---|
| **Eli Mercer** — farmhand | Farmhand exists; name proposed. Existing approved flannel/cap model. | Early/mid-30s; navy cap, faded cream/barn-red/navy flannel, work jeans and muddy boots. Even, brief, dry delivery. | Dependable, practical, proud of getting more done while the player relaxes. Names his tools, quietly resents the weeds' work ethic. Knows the local shortcuts. Never incompetent. | Faded blue work pickup; mismatched fender, toolbox. Tractor remains field machinery. |
| **Hal Bennett** — market clerk | Hal is already the name in `game/src/farm/clerk.ts`; surname proposed. Existing clerk mesh, idle/talk. | Late 50s; faded cream work shirt, dark green apron, old glasses if mesh permits. Warm, measured and conversational. | Makes tiny events sound like local news. Knows regular customers, likes an orderly shelf, calls a busy morning a "rush" even with two people. Excellent at running the market. | Beige older compact sedan; exceptionally clean dashboard, slightly dusty exterior. |
| **Dale Rusk** — hunter | Hunter is built; name proposed. Reuses farmhand mesh with coat/hat in code. | Early 40s; olive field jacket, brown cap, weathered trousers/boots. Quiet, matter-of-fact, never an exaggerated tough guy. | Tracks animals competently; gets distracted describing what birds are up to. Insists the woods have office hours. Friendly outdoorsman, not a threatening loner. | Old olive hunting pickup with a low front game/cargo rack, open bed with rails, cooler and extra cargo room; same V01 base. See [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md). |
| **Walt Kessler** — butcher | Walt is already in `game/src/farm/butcher.ts`; surname proposed. Existing butcher mesh. | Mid-40s; plain light work shirt, apron, clean work boots. Precise, gentle deadpan, short sentences. | Organized, a stickler for clean labels and sharp tools. Has remarkably strong opinions about handwriting. A genuinely caring coworker who quietly helps when business is slow. | Off-white panel van with blank sides and a clean cargo area. |
| **Gus Voss** — smokehouse worker | Gus is already in `game/src/farm/smokehouse.ts`; surname proposed. Existing smoker mesh. | Late 50s; faded maroon overshirt, denim apron or existing apron, soot-worn cap. Relaxed, thoughtful delivery. | Patient smokehouse expert; treats wood selection like a philosophical discipline. A friendly rivalry with Walt over labeling and recipes. Brings unexpected smoked snacks to coworkers. | Two-tone cream/barn-red pickup, wood rack; same base pickup. |

**A sixth worker is planned but not in this cast yet:** someone hired to fish (task 8.3). They will use the `fisherman` model in Chris's library. ChatGPT writes the name and personality: see [CHATGPT_GUIDE.md](CHATGPT_GUIDE.md).

### Sample dialogue (new, original; not implemented)
- **Eli:** "The weeds are putting in overtime. I respect the hustle." / "I named the hoe. Things just went better after that." / "Go enjoy yourself. I've got the field."
- **Hal:** "We sold three jars before lunch. I'm calling it a rush." / "People ask if we're open on Sundays. I tell them we're open most days." / "Your tomatoes are doing better than mine. Don't make it weird."
- **Dale:** "Saw a rabbit with a real attitude. Respectfully, I moved on." / "The woods have office hours. Nobody told the squirrels." / "Nothing today. That's still a pretty good day."
- **Walt:** "Label what you bring me. I'm a butcher, not a detective." / "Gus says the smoke is an ingredient. I say it gets in my laundry." / "Good cuts, good day."
- **Gus:** "Hickory is honest. Applewood has a little bit of showmanship." / "I smoked some cheese once. Now everyone thinks I'm a wizard." / "Walt gave me a label maker. I haven't forgiven him."

## Future residents (creative direction accepted; parked pending feature/phase approval)

Keep the town broader than the farm's five employees. `GAME_DESIGN.md` already places the Millers' farms and a diner, general store and seed store at the Crossroads; the people below are new proposals, not claims about live code. Introduce them when those locations have an approved gameplay purpose, one at a time.

| Resident | Look and character | Example line | Vehicle |
|---|---|---|---|
| **Marlene Miller** — neighbor farmer | 60s; faded denim, practical sunhat. Warm, capable, knows everyone's planting schedule; competitive about tomatoes and cheerfully offers advice. | "I'm not saying your tomatoes are wrong. I'm saying mine have a head start." | Dark red pickup with seed sacks (existing base family). |
| **Jo Raines** — diner owner | 40s; navy apron, rolled sleeves; brisk, generous, suspiciously confident pie forecasts. | "Pie forecast says scattered crumbs by three." | Muted sage sedan (existing base family). |
| **Nina Patel** — seed shop owner | 30s; practical fleece vest, earth-tone trousers; horticulture nerd, dry and cheerful, allergic to gardening misinformation (figuratively). | "Plants don't read the instructions either. I checked." | Pale blue sedan (existing base family). |
| **Denny Kline** — retired neighbor | 60s; worn rain jacket, reading glasses; extremely committed to his homemade weather station, harmlessly eccentric. At first simply a resident, not a new shop or quest. | "My rain gauge disagrees with the forecast. We're working through it." | Faded green pickup (existing base family). |
| **Vernon "Vern" Bell** — garage theorist | Late 50s; former maintenance electrician, faded navy hoodie, plain work jeans, reading glasses. Friendly, intensely curious and socially awkward; thinks the town has hidden patterns. Optional mystery, not a villain or a copy of another game character. | "I'm not saying we're living in a system. I'm saying the system has excellent corn." | Charcoal/primer-gray sedan with mismatched hubcap (V02 family). |

### Vern's discovery
Night: his ordinary house has a conspicuously bright lit garage visible from the street, around 10 pm–2 am (tunable). Day: garage shut; approach/knock at the door and it opens when he is available. No initial map marker or mandatory quest. His fictional evidence is mundane patterns in this world, not real-world conspiracies; leave it ambiguous and funny. Full encounter, interior, schedules and dialogue in [TOWN_INTERIORS.md](TOWN_INTERIORS.md).

## Travel and behavior — proposed design, later implementation

- Give each named NPC a persistent identity, home/parking spot, work spot, usual route, schedule and recognizable vehicle variant. Jobs stay the priority; travel is background ambience, not a new player responsibility.
- Walk locally (rough starting guideline 100–150 m depending on current route/roads); drive longer road trips and park, then walk from the parking spot. Use existing route/road data; no teleporting in the player's view, traffic jams or collisions with the player. Time/route off-camera can be simulated cheaply.
- Mood and dialogue depend on job, weather, time and familiarity; ambient greetings have a cooldown. NPCs may greet each other (Hal/Walt/Gus especially), but don't spam lines. No cutscenes, no forced conversation, no need to see a fully animated driver.
- For the initial driving pass: move/steer wheels, engine audio at sane volume, park reliably, give the character a clean enter/exit transition if visible. Use a seated pose only if existing clips fit. Avoid expensive interiors/door animation until they add value. Traffic does not become a vehicle-driving simulator.
- Three reusable base vehicle families for the five workers; 4th (old wagon) optional later. Separate paint from rubber/glass/metal, make dirt and accessories distinguish owners, keep caches/LODs and share geometry. Suggested targets: near vehicles under about 10–15k triangles, distant under 2k, 1K shared textures; actual laptop F9 performance is the judge.

## Vehicle registry — no new Meshy; no model imported yet

| ID | Source / intended use | License and listing data | Status |
|---|---|---|---|
| V01 pickup | First inspect Chris's existing Project Baja `viewer/bug_viewer/public/models/VEH_M_BlueRustPickup_Drive.glb` (`PARTS_LIST.md` M6; approx. 40k triangles, separate wheels). Eli, Dale and Gus share its base after visual customization and slimming. | Existing asset per `PARTS_LIST.md`; original source/license of that specific truck not verified. Must verify before public import, remove any badges or distinctive brand styling. | Existing candidate, blocked on provenance and optimization. |
| V01 fallback / ambient traffic | [threejs-vehicles](https://askalice.github.io/threejs-worldgen/vehicles/) from [AskAlice/threejs-worldgen](https://github.com/AskAlice/threejs-worldgen), already `PARTS_LIST.md` B4. Pick only neutral car and pickup designs. Procedural vehicle body generation, wheels and road routes, not a downloadable GLB. | Repository Apache-2.0; existing project license copy `licenses/threejs-worldgen-LICENSE.txt`. Current online API in development; compare to project's pinned commit 625146f, don't upgrade/add a library without permission. | Found, inspect exact generic styles; exclude lookalikes and angular stainless pickup. Could bake a neutral shape or adapt smallest permitted part. |
| V02 compact sedan | [Murphy '92](https://sketchfab.com/3d-models/murphy-92-low-poly-model-bae7fbb58bc04de1ab2d62cd056a4652), Daniel Zhabotinsky; generic budget 1990s sedan. Hal first; future residents get paint variants. | Listing: Creative Commons Attribution, free downloadable, 16.4k triangles as listed. | Found candidate; before import inspect downloaded model, exact license/version, styling, content, file format, wheel pivots and dimensions. |
| V03 panel van | [Shvan '92](https://sketchfab.com/3d-models/shvan-92-low-poly-model-09d718c9cf72401b8534d265a06a803f), Daniel Zhabotinsky; generic panel van. Walt. | Listing: Creative Commons Attribution, free downloadable, 23k triangles as listed. Creator mentions a movie-van inspiration; use only if the actual geometry/appearance is sufficiently generic, no iconic styling or branding. | Found conditional candidate; verify exact license and file, simplify and inspect geometry, paint and branding. If unsuitable, make neutral procedural van using original geometry instead. |
| V04 optional wagon | [Fairheaven SW '80](https://sketchfab.com/3d-models/fairheaven-sw-80-low-poly-model-ff4cf29564094dc7bd18a8c18e988dc4), Daniel Zhabotinsky; vintage generic wagon. | Listing: Creative Commons Attribution, 23.2k triangles as listed. | Found but parked; no reason to add a fourth geometry now. |

A **Found** record is an identified candidate, not an asset delivery, legal clearance or a verified working GLB. The Sketchfab pages returned search-indexed listing details; direct page access failed in this session, so download/inspection and precise license version must be checked separately. No vehicle assets have been downloaded, generated, imported, tested, or credited as imported in CREDITS. For any import, first inspect Chris's own library, obtain license evidence, record creator/source/version and modifications in CREDITS, include license text, verify no real brand or recognizable proprietary styling, and add to the registry. Use source links above rather than searching from scratch again.

## Handoff order

1. Chris likes the existing cast. Review the new Vern character, final appearances, proposed names and the details in the new handoffs before implementation.
2. Inspect existing five meshes and actual dialogue; identify reusable clothing/rigging/animations. No duplicate model requests.
3. Verify/trial V01 then V02 and V03, using free sources only; keep traffic and car use light.
4. Claude Code implements the approved work when Chris authorizes the phase. Play-test, check F9, and only then mark it complete.

## Linked handoffs — Dec 27 expansion

- [NPC_CHARACTER_PROMPTS.md](NPC_CHARACTER_PROMPTS.md): ten individual concept/animation prompts, no new models.
- [HUNTING_AND_CARGO.md](HUNTING_AND_CARGO.md): Dale's rack/bed configuration, whole-animal cargo and field vs full yield.
- [TOWN_INTERIORS.md](TOWN_INTERIORS.md): hollow building plan, work/home destinations and Vern's garage discovery.
- [GOODS_AND_DISTRIBUTION.md](GOODS_AND_DISTRIBUTION.md): current inventory, recipes, proposed restaurant buyers and physical delivery loop.

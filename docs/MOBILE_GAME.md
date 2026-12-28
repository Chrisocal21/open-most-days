# Open Most Days — full tablet/mobile game + companion

**Dec 28, 2026; Chris requested examining a full tablet/mobile game in addition to the real-phone companion.** Design/feasibility handoff, no new build order or implementation/deployment/spend authorization. Keep one game, one simulation and one source of gameplay rules. Read [COMPANION_APP.md](COMPANION_APP.md) for the independent remote control feature.

## Product decision

| Experience | Device / purpose | What it can do |
|---|---|---|
| Full game | Existing PC browser, then capable tablets and phones | Actual first-person world, walk/drive/farm/hunt/fish/cook, all game systems and NPC management. |
| Companion | Lightweight mobile browser/installable PWA, on phone or tablet | Explore the gesture-controlled 3D map (cached offline), monitor live world and assign authorized NPC jobs when a full-game host is running. No personal movement, direct harvesting, inventory edits or gameplay simulation. |
| Save handoff (future) | Move a farm between full-game devices | One authoritative save owner at a time. Explicit transfer or later reviewed cloud sync, not two simultaneous simulations. |

**Example:** Play the full game on a Samsung tablet at home, pair the actual phone as companion, check workers while the tablet remains awake and actively running. Or play on the PC and use either tablet or phone as a companion. A full-game host on mobile is subject to the same awake/foreground networking and simulation limits as PC; locking/sleeping stops guaranteed live control. The companion still shows the downloaded map and Offline labels. Do not promise that the full game runs continuously in the background.

**First target:** Chris's Samsung Galaxy Tab S10 FE in landscape (16:10), then other capable Android tablets, iPad, then smaller supported phones with adapted UI. Existing PC remains supported. No assumption that this exact tablet or phone runs the current game well until tested. Portrait phone companion is separate. Optional native app wrappers later only if requested; initial delivery is browser-first, possible installable PWA if proven. No store fees or paid services assumed.

## Current starting point (source review)

Local OMD checkout reviewed at `3445318`; recheck newest repo and worktree before any changes. The current game uses Vite, TypeScript, Three.js 0.186.1, WebGPU and versioned IndexedDB saves. `game/src/main.ts` explicitly checks `navigator.gpu`, probes GPU chip, relies on pointer lock and keyboard/mouse handlers, and advances world via the renderer animation loop. No mobile support is proven. Existing automatic graphics tiers, FPS/performance report and scaling are a major advantage.

| Reuse | What Claude should inspect |
|---|---|
| Game controller and main loop | `game/src/main.ts`, `game/src/player/walker.ts`, `farm/driving.ts`, `farm/gardening.ts`, interaction/reach/held modules. Replace input plumbing only as needed; keep actual rules. |
| Graphics selection and scaling | `game/src/graphics/{auto,probe}.ts`, `game/src/land/render/{quality,renderer,pacing,post,probe}.ts` and existing `docs/GRAPHICS.md`. Current GPU detection / auto-tier plus render-scale logic. F9 and report/recorder tools for comparisons. |
| Terrain / models | `game/src/land`, `game/src/world`, asset registry and existing procedural geometry/GLBs. Reuse real terrain and world, lower quality through LOD and density—not different crops, worker rules, collision boundaries or game map. |
| In-game UI and map | `game/src/phone/{apps,home,phone,icons}.ts`, `map/{map,model,places}.ts`, existing HUD and dialogs. Reuse real contents/actions; adapt layout and interaction for touch. Keep map gesture camera separate from player. |
| Owned UI/UX reference | Artcade tablet workflow and 16:10 layout: `docs/TABLET_ARCADE_FEATURE_MAP.md`, `TABLET_ARCADE_CHATGPT_ART_BRIEF.md`, `TABLET_BUILD_WORKFLOW.md` in Artcade. Review actual files; don't copy its entire engine, just touch-target sizing, responsive and ergonomic patterns. |
| Persistence | `game/src/farm/save.ts`; current normal versioned save stays canonical. Companion spec is separate; no independent game save or duplicate NPC/cash simulation. |

## 1. Touch game interface — landscape first

**Do not make a mini-game, top-down farming version, or browser desktop squeezed onto a tablet.** It is the same full first-person game and world, with comfortable touch controls. Keep touchscreen interactions contextual and minimal, readable on tablets. Suggested control concept (validate through playtest, not final art):

| Input | Default behavior |
|---|---|
| Lower-left virtual thumbstick | Walk, strafe; optional run toggle |
| Drag clear right-side view area | Look around, aim camera; adjustable sensitivity/invert option |
| Contextual right-side action button | Use/interact, talk, plant, harvest, enter vehicle, etc. routed to existing game rules and prompts |
| Held tool button | Use/hold/release for existing actions including tool charge; cancel reliably on focus loss |
| Small inventory/tool strip | Tap/select tools; dedicated open menu where needed, not every item on screen |
| Phone / map / pause buttons | Actual existing J / M / menu actions with touch-safe UI; map gestures are confined to map viewport |
| Vehicle mode | Left-side steering and right-side accelerator/brake, exit/context action. Existing driving logic and collision, not new vehicle sim. |
| Controller/keyboard/mouse | Existing desktop controls remain; optional Bluetooth gamepad / tablet keyboard and mouse support only after test. Respect ability to switch input without double actions. |

- Factor a modest input/action interface so keyboard, mouse, touch and later gamepad generate the same gameplay intents, not separate systems. Use independent pointer IDs/capture for thumbstick/look/action; handle movement vs UI hit areas, release/blur/cancel, orientation, focus, dialogs, entering/exiting driving. Do not depend on pointer lock on touch; only request pointer lock on actual supported desktop user gesture. Menus/maps/dialogs must suspend gameplay input and restore cleanly.
- Use landscape 16:10 tablet (also 4:3 and 16:9), then smaller landscape phones. Design a compact HUD and contextual action area around thumb reach. Target generous 48–56+ CSS-pixel touch targets where possible, safe-area insets, left-handed option, touch sensitivity/size and UI scale. No clutter or permanent huge buttons. Keep horizon/important center view visible, avoid overlap with device notches and browser chrome. On phone portrait offer rotate suggestion for full game; companion remains portrait-friendly. Respect keyboard/mouse on large tablets.
- Mini-game/recreation control adapters consume the same input session contract. No second camera, tool action leaking through dialog, browser scrolling while dragging in play surface, stranded touch input or accidental destructive action.

## 2. Mobile graphics and hardware — prove before expanding

### Existing backend and fallback

- WebGPU is the current OMD prerequisite, and not universally available. On a supported device test actual secure-context adapter/device capabilities, required features/limits, memory behavior and rendering. Don't infer solely from device brand/UA. Existing `main.ts` explicitly fails when `navigator.gpu` is missing; existing GPU probe may also depend on WebGPU details.
- Three.js WebGPURenderer supports a WebGL 2 backend in theory. **This is not a guaranteed OMD fallback:** audit actual TSL/WGSL/custom shader/compute/post-processing/probe/terrain requirements and test backend compatibility feature by feature. Implement only if feasible in a small controlled compatibility proof; don't blindly remove the WebGPU check or claim full compatibility. If unavailable/unstable on the device, present honest supported-device message and companion launch option, preserving desktop.
- Test on Chris's actual Galaxy Tab S10 FE early with the same current live game/build (prefer a test preview rather than pushing changes to production). CPU/GPU/driver, browser versions, memory, thermal limits, battery and loading time differ from desktop. iOS/iPadOS and Android browsers must be verified individually. Desktop browser device emulation is useful for layout/input only, not proof of mobile GPU support.

### Proposed Mobile/Tablet performance tier

Reuse existing automatic tier/resolution architecture before inventing additional paths. Start with current Low and collect benchmark; add a constrained Mobile tier only where measurements justify.

- Adaptive render scale/DPR cap, lower shadow resolution/distance, cheaper ambient and post effects, smaller terrain detail, fewer distant vegetation instances and shorter expensive view distances. Preserve interaction/collision, worker availability and simulation rules.
- Use same models with lightweight LODs and approved compressed/resized textures; instancing/batching and culling, defer optional interiors, dense vegetation effects, cosmetic particles and high-end water/reflections. Keep realism/worn Midwest palette, daylight and recognizable landmarks. No new Meshy.
- Progressive scene/asset loading, free resources on transitions and avoid large upfront allocations. Cache safe static assets when approved; do not ship full unoptimized raw Meshy meshes or duplicated model copies. Use existing loading/quality reports and hard reload behavior carefully; do not accidentally clear a user's save or break upgrade.
- **Initial goal, not guarantee:** stable ~30 FPS on the actual tablet in normal play, without severe dips or heat/memory issues during a realistic 15–30 minute session; offer 60 if device supports it. Phone targets determined by evidence. Measure actual frame timing (including low percentile), loading seconds, stalls, memory where available, thermal stability, battery impact and interaction responsiveness. Test field full of crops, populated market and town, woods/water, farm crew, night, vehicle travel, UI resize/rotation. Never fake performance stats.
- Graphics only may scale down; job economy, farming yield and work assignments remain consistent. Avoid massive duplicate code per device. If a feature needs degradation, document visuals vs actual unavailable gameplay.

## 3. One game save, companion, and device ownership

- PC and full game tablet/phone run the same gameplay code and serialization, but browser IndexedDB is device/browser/origin local. A farm doesn't automatically appear on another device just because it can run the game. No automatic bidirectional sync claim.
- First enable full game with normal local saves per device. For the same farm move between devices, propose explicit version-validated export/import with confirmation, backup original, migration and single-active-host handoff (later milestone; verify existing export abilities first). No new account/cloud sync without Chris reviewing it. Avoid conflicting writes from two devices to same logical farm, never merge currencies/goods/assignments by adding them.
- If a future cloud save is approved, use authenticated versioned snapshots and explicit host lease/epoch (one write authority; stale host rejected, pause/save/release/transfer, reconcile conflict with user). Cross-device authoritative-save transfer is distinct from companion relay. No cloud simulation while all hosts off; would require separate headless architecture. Existing local save works when network fails subject to existing game's offline asset availability.
- Companion connects to exactly one running host—PC, supported tablet or supported phone. Authoritative snapshot/command/role rules from COMPANION_APP apply unchanged. Same miniature map source and protocol; no separate worker AI. If another full-game device takes over that save, invalidate prior companion state and re-pair/explicitly authorize new host from fresh correct epoch. Starting a second device is not permission to take over or mirror live mutable save.
- If the player opens companion on the same device as a full game, prefer in-game phone or clearly warn that switching tabs/background can suspend the full game. Do not promise active host while app is backgrounded, minimized, locked or crashed.
- Full game offline from cached game assets is a possible additional feature, not established by offline companion map. Prove full offline installation/asset caching separately, maintain local saves, handle updates and storage limits; no promise until tested. Companion remains usable for cached static map, explicitly offline workers and unavailable live data even if host off.

## 4. Claude implementation sequence (choose spot with Chris; align existing device-adaptation task)

Read START_HERE, RULES, TRACKER, GRAPHICS, CURRENT_HANDOFF and COMPANION_APP, check git status and current task priorities. Existing task 15.7 mentions adapting to device/browser; extend that instead of making a competing workstream. No interruption of current agreed task and no unapproved production pushes.

| Milestone | Smallest proof | Acceptance |
|---|---|---|
| M0 Device feasibility | Try current desktop build/test preview on target tablet in real browser, collect capability and GPU/load/frame results. Identify WebGPU-only code and assess WebGL 2 backend if needed; no gameplay rewrite. | Know whether supported, crash points and actual performance. Phone companion available as intended route for unsupported full-game devices after it is implemented. |
| M1 Touch movement | Shared input adapter; left stick and right camera drag, pause/menu, proper cancel. Map touch controls using existing M map. | Walk, look, stop, open map/phone, return to walking. No stuck input or desktop regressions. |
| M2 Core touch gameplay | Contextual use/hold/release, tool selection, basic garden/gather and market interaction, drive/exit. | One complete crop-to-sale loop and a short drive on tablet; same inventory/job/save rules. No hidden keyboard requirement. |
| M3 Tablet performance + layout | Constrain current tier, tune LOD/effects/resolution, test full field and populated market. | Actual tablet playtest, reasonable readable HUD, benchmark 15–30 min; desktop comparison. |
| M4 Full mobile phone adaptation | Smaller landscape UI and performance validation on representative phone; portrait companion separate; PWA install/launch only if verified. | Actual supported device matrix, input/full loop verified; unsupported devices clear message, not blank/crash. |
| M5 Host and companion | Reuse COMPANION_APP C milestones. Pair from PC or capable tablet host with real phone; explicit host handoff/optional save transfer only when separately approved. | Test on different networks, disconnect/lock/close host, genuine offline map and no stale worker/balance values. Single host authority, no duplicate money/goods. |

### QA and scope

- Run current `npm test` / `npm run build`, targeted input action unit tests (pointer IDs, modal capture/cancel, hold/release, movement/driving conflicts), browser touch and desktop tests, performance measurements and versioned-save regression tests. Record device/OS/browser/GPU, render settings and measured result. Verify menus/map, camera, walking, tool actions, NPC work/market, vehicles, old saves and actual full loop. Actual device tests necessary—do not declare working based on responsive emulation.
- Add a compact mobile capability/support checklist and keep existing task notes in sync. Chris approves visual controls and actual tablet/phone playtest; one milestone at a time. If targets cannot be met, keep full game PC/tablet where proven and companion as light universal option, discuss compromises rather than make a separate lower-quality game.
- No paid native app build, new engine, paid services, accounts, GLBs, Meshy, mobile-exclusive economy, or premature cloud storage. Browser-first; no forced migration to app stores.
- Official references: [Three.js WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer) describes WebGL 2 fallback; [MDN Navigator.gpu](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/gpu) documents availability/secure context; [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) explains background limitations.

**Status:** Proposed implementation plan only, no mobile performance, backend compatibility, app installation or across-device save sync tested or built in this handoff.

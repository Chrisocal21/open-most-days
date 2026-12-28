# Open Most Days — real-phone companion app

## Latest scope gate — Dec 28 (Chris)

The real-phone companion stays **planned, no new implementation/relay/provider workstream until Farming, Fishing, Hunting and Cooking are complete and Chris approves the core**. Refer to [ENGINEERING_ROADMAP.md](ENGINEERING_ROADMAP.md). Preserve the required interactive cached offline 3D map and truthful unavailable dynamic state. Core-required fixes may continue through existing tasks; do not start the companion early as an easy win, or expose fake app controls. No paid hosting, provider setup or accounts. After the gate, choose one small proof with Chris, using the existing map and common worker commands.

**Chris requested this direction on Dec 28, 2026.** Plan and handoff for Claude. Chris wants a real companion app on a phone (not only the phone already inside the game). When his actual game is running on a home PC or another computer, he can open the real-phone app over Wi-Fi **or cellular/another internet connection** to see the interactive game map and direct his NPC crew. **He cannot walk, drive, harvest, shoot, fish, cook or personally interact with world objects remotely.** The NPCs are the only remotely controllable part of the game. This is a feature direction, not an authorization to provision paid services, introduce accounts, publish, or reorder current tasks. The first proof and any hosted relay should be scheduled with Chris.

## Chris's locked map and offline requirements (Dec 28)

**The companion must always have a usable, gesture-controlled 3D map after its initial map download.** Treat it like a small 3D model/image inside a contained map area on the phone, not a new first-person game or a moving game camera. Rotate, pan, zoom and inspect the map even when the PC is disconnected or the phone has no internet. Use the same terrain, locations and map style as OMD's M map.

**Offline means unavailable, not frozen live data.** The cached map remains usable; all operational information (worker jobs/positions, money, stock, sales, game time, weather, market open/closed and notices) becomes offline/unknown whenever freshness cannot be proven. Show an Offline badge and last successful sync time, but do not display cached numbers, current task claims or last-known markers as current truth. Disable all job changes until a fresh authoritative snapshot is received. No offline command queue or simulation. This overrides any earlier idea to show last-known operational numbers offline.

## 1. Product: your farm, in your pocket

The companion is a second interface to the same live game—not a separate game, neither remote desktop nor a mobile version of the first-person renderer, and not a new idle/clicker simulation.

Example: Chris parks the player at home, leaves OMD running on the PC, opens the app while out, sees Eli working in the garden and a hunter returning to the butcher, taps a hired worker and enables an existing harvesting assignment. The PC's normal job system decides when and how they do it. Later Chris returns to the PC and finds the same world, tasks, stock and save. No remote-generated crops, teleporting workers, fabricated transactions or instant results.

### Phone screens

| Screen | Information / controls |
|---|---|
| Home | Connected/paused/disconnected state, last update, in-game day/time, active workers, work waiting, optional market open/closed from actual coverage. |
| Map | Interactive 3D miniature terrain inside a dedicated map viewport. One-finger orbit, two-finger pan/pinch zoom, map tilt, reset orientation and tap. Cached map works offline; live worker/vehicle markers only on a fresh host snapshot. Static site details remain inspectable. No "Go there" player movement. |
| Crew / Contacts | Existing hired worker IDs, name, role, actual current task, status, carried cargo summary and allowed assignments when live. Set job switches/field strips and stop eligible work only when live. Offline: identities may be shown as offline, job/status/position unknown, controls disabled; never imply current employment or task from a cached roster. |
| Farm / Market | Read-only live production, stock, sales, balance, occupied fields, coop/shed/kitchen states and staffing coverage if available. Offline: balances/quantities are — (Unavailable), site/market state unknown; never $0 or an old total. Manage indirectly by assigning qualified NPC work, not direct item or money edits. |
| Notices | Existing needs/supply warnings; example hen feed running low, harvested crops waiting for packing, market uncovered. No new rules invented just for the phone. |
| Connection | Pair/request access, connected device, actual host health, last sync, reconnect, revoke/unpair. No real GPS, contacts permissions or private phone data. |

Existing in-game jobs and ownership rules govern what can be done. The phone only changes assignments for NPCs who already have permission to work for this save. An autonomous NPC still travels, works, consumes inputs and respects bottlenecks. Do not simulate remote buttons as player actions. Hiring/firing, wage/price changes, shop/property/vehicle purchases, and remote funds transfers are **not in the first scope** and require individual Chris approval even if the game already supports them. Read-only summary of money and products is fine; NPC tasks can create normal sales or spending only through existing validated game rules.

## 2. Reuse actual OMD and Studio technology

Checked a local OMD checkout at `3445318` and Ruckus Live at `b173d76`; recheck actual source before implementation.

| Source | What Claude should reuse |
|---|---|
| `game/src/phone/home.ts` | Existing app definitions (Contacts, Property, Supply line, Smokehouse, Hunter, Clothes, Money, Map, Weather), shared labels, notices, weather and money summaries. Use plain state/formatting functions, not a duplicate business model. |
| `game/src/phone/apps.ts`, `phone/phone.ts`, `phone/icons.ts` | Existing job labels, switches, roster/status, UI interaction patterns. apps.ts currently mutates worker job flags and calls `gardening.changed()`; extract supported mutations into typed, shared command handlers so both real and in-game phones execute the same operation. Do not simply expose those objects over the network. |
| `game/src/farm/needs.ts`, `crew.ts`, `farmhand.ts`, `hunter.ts`, `clerk.ts`, `stand.ts`, `garden.ts` | Worker identifiers, job IDs, hiring restrictions, field-strip assignments, task logic, current work/positions where available, market and inventory. Read actual runtime data; use unavailable/unknown when data isn't exposed. No arbitrary NPC movement or AI overrides. |
| `game/src/map/model.ts` | Existing map is generated from actual valley/biome/terrain data; internal `paint()` draws grass/woods/water, fields, lawns, roads and rail. Export a supported lightweight terrain height mesh or elevation grid, painted surface texture, simplified map props and map bounds (currently 1600 m square centered at origin, 2048 px painted image) from the same source. Do not run full Three.js/WebGPU land generation on the phone. |
| `game/src/map/places.ts`, `map/map.ts`, `world/plan.ts`, `world/sites.ts`, `world/buildings.ts` | Same named places, fields, sites, owned property and coordinates (x east, z south, metres). Add stable IDs and actual host-provided live marker snapshots. The desktop M map's current go/teleport control is deliberately NOT remote functionality. |
| `game/src/main.ts`, `farm/time.ts`, `land/world/clock.ts`, `farm/save.ts` | One host frame/tick clock and one versioned IndexedDB save. Main currently uses `renderer.setAnimationLoop` and a bounded dt; coordinate with pause/visibility/film/renderer state. The companion does not run a second simulation clock or write a save independently. |
| Ruckus Live (`ruckus/web/README.md`, `web/src/ruckus/server`, `web/supabase/ruckus.sql`) | **Strongest existing cross-project reuse.** Ruckus already documents QR/code join, phone controller/host separation, realtime signal/polling paths and expiry. Inspect and adapt pairing/session concepts, not party-game state or database credentials. Its server/Next.js room model is different from OMD; use a separate, least-privilege OMD relay/session namespace and stronger explicit per-device authorization. |
| FieldKit and WX | Optional familiar mobile dashboard/forecast presentation patterns. Read the game clock/weather only, no real-world business or location connections. |

## 3. Recommended architecture (proposal; no paid service authorization)

Start with a mobile **installable progressive web app (PWA)**, responsive portrait layout and browser support, eventually optional native packaging only if Chris wants app-store distribution. Use a small independent entry point in the existing repo/build (proposed `/companion/`); share TypeScript DTOs and existing pure domain helpers. Do not load the game's first-person startup or WebGPU module tree on phones. Add manifest/icons and cache the static app shell and versioned, non-operational map bundle for offline viewing; no caching live private API responses in service worker. If locally retaining previously paired crew identity labels, store only minimal ID/name/role explicitly bound to that selected save; clear on unpair or save switch, mark Offline and roster unverified. Never store live values for offline display. Use HTTPS in production. No new art requirement or mandatory mobile install.

```text
   Real phone (PWA)
   map / assignments / read-only dashboards
              |
          HTTPS / realtime
              |
   authenticated private relay (internet)
   pair, route commands, short-lived snapshots
              |
          HTTPS / realtime
              |
   running OMD tab (PC) — AUTHORITATIVE
   world + NPCs + clock + inventory + IndexedDB save
```

Both clients connect outbound to the relay. No opening an inbound port on Chris's router, exposing his home PC, remote desktop, public game-control endpoint or relying on same Wi-Fi for the finished feature. A local transport/in-memory mock can validate the experience first, but it is not the anywhere feature. A hosted relay is required for the public remote test, with access control. The relay relays and authenticates only; it does not run game time or simulate the farm. Leave production game unchanged until separately approved.

**Recommended first provider review:** adapt Ruckus Live's existing room/pairing architecture and Supabase Realtime/server-side API pattern (if appropriate, private authenticated channels with RLS and separate OMD room data). Only signal changes or transmit compact authorized state; do not copy its public hashed-signal approach as authorization for actual game data or copy any real credentials. Alternative if cleaner for OMD: a small Cloudflare Workers + Durable Object WebSocket relay with one private room per host; use authenticated upgrades/messages and bounded transient room state. Choose **one**, not both, after Claude estimates actual traffic, hosting limits and cost; no provider configuration, secret changes, payment or account creation without Chris approval. A no-account one-time pairing UX is possible; authenticated device/session authorization is still necessary. No promise of unlimited free hosting.

### Pairing and connection

1. Main game's settings or in-game phone gains **Companion: Enable & pair** (off by default). Show an HTTPS link/QR with high-entropy single-use short-expiry invite, or a temporary short code with stringent rate limiting and host on-screen confirmation. Show connected phone session name and revoke/stop control. Do not expose long-lived host credentials in QR codes, URLs or logs.
2. Phone opens companion, pairs with that running host/save only, and receives its scoped, short-lived device credential; distinguish host and controller privileges. Device can reconnect with a valid session; expired/revoked invitations/credentials cannot be reused. Prefer first-party secure HttpOnly cookies for HTTP/session and authenticated private realtime channel or server-issued scoped short-lived token; validate Origin/CSRF where applicable. No plaintext tokens or server/service-role keys in frontend bundle.
3. Host sends first authorized snapshot and map revision. Phone displays actual status and updates. Initial suggested limits (test/tune): markers at ~1 Hz while connected, immediate assignment results, slower counters/notice refresh (1–5 s), heartbeat and liveness expiry; transmit changed fields, use reasonable payload caps, backoff/rate limits, no 60 FPS video/render streaming.
4. Phone sends **intent** only (e.g. set Tess's harvest flag true). Relay checks session/role, validates schema/size/rate; host checks correct save/session epoch, owned/hired worker, allowed job, prerequisites, expected assignment revision and idempotency. Send accepted/rejected acknowledgement only after real handler applies or rejects it; report resulting state. Both phone UIs reflect host response.
5. PC browser closing, host sleeping, connectivity loss, paused/suspended game or active tab changing: keep the locally cached map interactive, show explicit status and last successful sync time, immediately invalidate live operational values/markers when disconnected or past freshness deadline. Worker labels may say Offline; no old money, inventory, tasks or positions displayed as current. Disable commands when host cannot truly process game state. Reconnect via a complete fresh authoritative snapshot for the paired host/save; never replay expired pending commands automatically; in-progress request with unknown outcome is queried/deduped, not blindly retried with a new ID. Revoke old sessions on host reload/save swap or explicitly reauthorize. Another tab/PC opening the same save must not create a competing writable host: bind one host identity/epoch per save; no split-brain or stale command application.

### Shared protocol (illustrative, adapt to real types)

```ts
type CompanionSnapshot = {
  protocolVersion: number;
  sessionEpoch: string;           // new on host/save change
  seq: number;                   // monotonic snapshot order within epoch
  tick: number;
  lastGameTickAt: number;         // independent from socket heartbeat
  gameHours: number;
  status: 'running' | 'paused' | 'suspended';
  mapRevision: string;
  workers: { id: string; role: string; name: string; x?: number; z?: number;
    squareId?: string; task: string; availableJobs: string[];
    assignments: Record<string, boolean>; assignmentRevision: number }[];
  sites: { id: string; status: string }[];
  // minimal read-only counters, notices, actual market coverage and cargo summaries
};
type CompanionCommand = {
  id: string;                     // unique, idempotent
  sessionEpoch: string;
  workerId: string;
  expectedAssignmentRevision: number;
  action: 'set_job' | 'set_field_strip' | 'stop_jobs';
  jobId?: string;
  stripId?: string;
  enabled?: boolean;
};
// Prefer discriminated unions in implementation; validate all untrusted input
// against the actual host-side Job/HuntJob/worker IDs and supported operations.
```

No arbitrary world state patches, raw function invocation, remote keypress, coordinate targeting for the player, direct file/save access, remote code execution, clipboard or filesystem permissions. Explicitly allowlist commands; even a hand-crafted network request cannot move the player, spawn or delete items, set money, teleport NPCs or bypass assignment rules. Do not include unrelated save data, internal renderer or debug information, secrets, real identities or personal data in snapshots. Session isolation/expiry, token revocation, explicit max messages and payload lengths, HTTPS/WSS, authenticated per-room data access, origin validation, safe logging and replay protection are required. Security tests must verify two different saves/devices cannot read or control each other.

## 4. Interactive 3D map as a contained image/model

### Map presentation and controls (required)

Use the existing in-game M map as the visual and coordinate source. The phone presents a tabletop/diorama-like 3D terrain model in a dedicated viewport, with fixed UI around it and live markers layered over it only when authoritative. The user manipulates ONLY the miniature's camera; these gestures must never affect the PC player, game camera or NPCs. No first-person view.

| Input | Behavior within map viewport |
|---|---|
| One-finger drag / mouse drag | Rotate/orbit around the map or selected point; clamp tilt so it stays readable. |
| Two-finger pinch / trackpad pinch or wheel | Zoom toward the map; clamp sensible min/max. |
| Two-finger drag / trackpad pan | Pan map camera within map bounds; no moving the world. |
| Tap/click a site or live worker marker | Open a small info sheet without losing pan/zoom/orbit. Static landmarks remain tappable offline; live worker details only when online. |
| Reset orientation / Home / north | Restore default view or center on named map location, never move player's character. |

Use the desktop map's existing OrbitControls-style behavior as a reference, adapt for touch, trackpad and mouse. Capture gestures only within the map panel; outside it normal app scrolling works. Provide accessible zoom/reset buttons, prevent accidental marker selection after dragging, support portrait/landscape, respect safe areas and keep navigation easy. Touch gestures continue offline.

### Build the lightweight map from OMD world data

- Export a versioned, self-contained static map bundle: simplified elevation/height grid, surface color texture generated by `map/model.ts` paint/valley, terrain extent/origin/square ID, stable named places, public known static building footprints/silhouettes, roads and field outlines from `world/plan.ts`. Do not screenshot or stream a rendered game camera; cache the geometry/texture so it can genuinely orbit. One canonical source rather than hand-painted phone map. Preserve known locations; do not expose hidden discoveries or secret markers.
- OMD's existing map is a separate Three.js WebGPU scene with terrain grid, exaggerated relief and buildings. Reuse its data/geometry generation and visual scale conventions where suitable. Export a small indexed height mesh (suggest ~64–96 cells per side for a first proof, test on Chris's phone; adapt based on visual quality), simple low-poly building silhouettes, and optimized 1K–2K surface texture. Don't ship 320-cell terrain, full trees/world assets, heavy GLBs, or run land generation on phone simply for the map. Cache once per map revision; use a representative static base even if game buildings later change.
- Render as a standalone, small Three.js scene with a mobile-compatible renderer (evaluate WebGL for broad compatibility; no dependency on desktop game's WebGPU initialization), bounded camera, and on-demand redraw on gestures/interpolation. Dispose/release resources on close/hidden; no active game tick. Stretch neither terrain nor screen aspect ratio. Keep offline map camera usable without network. If phone cannot render 3D, offer a clearly labeled cached 2D top-down fallback; 3D remains the intended supported-device experience.
- World coordinates stay metres with x east and z south. Example current square: normalize u=(x+800)/1600 and v=(z+800)/1600 only if actual bounds match; derive from metadata (height scaling included). Project map-local 3D positions to screen, and test known Home, farm fields and market pin alignment against desktop map. Plan for other squares later. Markers belong to actual host coordinates and disappear as soon as stale/offline, never extrapolate off-screen or invent a path.
- Tap a valid field strip to select an eligible worker/assignment **only if** the existing in-game job system supports it and the host is live. Tap other sites for static info or live state when available. No arbitrary pathfinding/teleporting. Dynamic owned buildings/crop state/workers are overlays, not fake permanent facts. If the cached base contains dated layout, label it as downloaded map revision, not current ownership/crop state.

### Offline map package and exact state semantics (required)

- After initial successful map download, cache verified static bundle plus app shell locally, versioned by world/map revision. Make downloads atomic (never replace a good map with partial/corrupt data). Retain usable previous valid map until new one fully loads and verifies; show downloaded map version/last map update where useful. A first-ever offline launch with no map package shows "Map not downloaded yet — connect once" instead of generating fictional terrain. If feasible bundle the base public map with app install; no client-side procedural world generator required.
- Separate immutable base map from live operational fields. Do not persist or restore dynamic snapshots as the offline default. Treat connection, epoch, network/host/tick state and data freshness as distinct. When socket/network disconnects, authorization is lost, host tick/heartbeat exceeds timeout, or active save changes, invalidate the live data atomically across screens. A connected relay is not proof of a running game. Label **Reconnecting**, **Offline**, **Host paused** or **Host suspended** accurately; do not show Live until a fresh complete snapshot with correct epoch/map revision and actual advancing clock/tick is confirmed. If the phone is backgrounded/locked, verify freshness again before restoring Live; use an immediate invalid/pending presentation while checking.
- Offline state screen: cached map + static known places + saved map date/revision, top Offline indicator and last successful sync time. A minimal previously paired roster can show name/avatar/role and **Offline / status unavailable**, not imply hiring status is still current. Hide moving worker/vehicle markers and progress indicators, task labels, job switches' old states, active NPC counts, game clock, weather, market hours/status, sales/stock/revenue/cash totals. Use "—" or "Unavailable" in data fields, not zero, old rounded money, loading forever or guessed value. Clear live notices. Never report "market closed" just because host disconnected; report "Unknown".
- Disable all mutation controls; no optimistic/queued offline assignments, no accumulated catch-up time, no invented NPC activity/revenue. On reconnection discard obsolete snapshots; load current complete authorized state before restoring markers and controls. Query unknown command outcomes by original id; do not resend with new id or claim success from last-known values.
- Keep sensitive live snapshots out of service worker caches, localStorage, map cache and logs. Use map package isolation/version keys, clear per-save identity metadata on unpair/switch. The static world map can be kept for offline viewing. No geographic phone permissions.

## 5. The critical host limitation

Initially requires OMD to be open and actively running on a powered, awake computer, with network connected. The user can be anywhere with internet. Existing game progression is tied to a render/frame loop; inactive/minimized browser pages can throttle or stop animation callbacks and timers. A heartbeat from a transport alone does not prove the world is progressing. Track real simulation tick liveness and show idle/paused/suspended/disconnected honestly. Do not claim it will work with a closed tab, sleeping/offline PC, GPU crash or site closed. Never artificially advance game time from the phone.

Later, propose a low-GPU **"Leave farm running"** host mode: safe stationary player, minimal rendering, existing simulation clock/updates when the host can actually run, explicit status, no forced wake/sleep-system changes. Test how supported host browsers behave when focus changes and monitor turns off; make clear what works. If Chris eventually wants farm to continue while computer is off, that is a significant headless authoritative server/simulation project requiring separate review and migration, not a PWA feature. No background trick, service worker, relay or mobile app is an always-running simulation by itself.

## 6. Build sequence for Claude (preserve current priorities)

Before coding read START_HERE, RULES, TRACKER, CURRENT_HANDOFF and check git status. Do not rewrite or interrupt the current production/market/vehicle or recreation work. No new features forced on all players. Keep it opt-in and disabled by default; choose when to schedule with Chris.

| Milestone | One proof | Gate |
|---|---|---|
| C0 — source audit and in-process contract | Extract one shared typed job dispatcher from live in-game Contacts. Make readonly snapshot of real roster/status/map positions; no external services. | Existing in-game behavior exactly preserved, invalid/unauthorized actions rejected, test old save. |
| C1 — phone UI/local mock | Minimal mobile portrait app with contained gesture-controlled 3D miniature map + crew sheet. Export real OMD map bundle/terrain, cache for offline. Mock transport/two clients locally; change one already-hired worker's real job flag and see in-game Contacts change. | Orbit/pan/pinch/tilt, actual place alignment, map usable without network, shared dispatcher, ACK/error states and offline invalidation. No claim remote internet is ready. |
| C2 — authenticated real phone pairing | After provider/cost approval, use one isolated private relay and QR/code handshake. PC and real phone connected over separate networks (PC internet and phone cellular) with actual snapshot + one authorized command. | Per-room authentication, code expiry/rate limit, host approval, device revoke, host/save isolation and no inbound router exposure. |
| C3 — map and NPC management | Worker status and live positions, job flags, supported strip assignment, hunters/store workers as actual capabilities permit. Read-only market/work notices. | Real actions by NPCs in main game; no player movement, cheats, or direct mutations. |
| C4 — resilience & install | PWA install, versioned offline map package, reconnect, stale/offline/paused statuses, operational data unavailable while stale, mobile safe areas and accessible tap targets. | Airplane mode + host close + reopen app: 3D mapped terrain can be manipulated; no stale money/stock/tasks/markers. Host reload/swaps save/suspends, fresh state/no duplicate commands. No service worker cache leakage. |
| C5 — future opt-in polish | Low-render leave-farm-running prototype; more read-only dashboards; optional approved NPC schedule/route tasks and notices. | Laptop/browser measured; no false always-online claims or provider cost commitments. |

### Acceptance / QA

- Automated unit tests for map projection, snapshot validation, allowlisted command validation, in-game/phone parity, ownership/role checks, duplicate command ID, stale epoch/revision, relay auth and expiry, malformed input, cross-save isolation, reconnect and host status. No actual secret keys in repo or tests.
- Browser playtest: open current farm and place player at a safe spot. Pair from a real or emulated phone, confirm actual PC marker/task/status, assign one valid job from phone and observe PC NPC performs it through existing rules. Change same assignment in PC Contacts and see phone update. Check phone requests cannot move player, directly edit cash/items, activate an unhired worker or enable a wrong-role job. Confirm old save still loads and assignments persist through normal host save.
- Offline acceptance: load map once, turn on airplane mode and close PC game, reopen installed companion. Rotate/tilt, pan, pinch and tap landmarks without network; verify clear Offline labels, blank money/stock/game time, no stale worker coordinates or tasks, disabled controls. Start host again with changed money and assignments: values remain unavailable until fresh current snapshot, then accurately reflect host. Test trackpad/mouse and touch gestures; prove map viewport does not affect PC camera/player. Test failed/partial map update, first-run offline without cached map, save switch, paused host, phone lock, stale messages, and low-spec 2D fallback.
- Cross-network test with real phone on cellular verifies remote access; same Wi-Fi alone does not meet C2. Lock/close phone, pause/minimize/close host, switch saves, revoke device and simulate expired invite; verify fresh snapshots and accurate disabled/stale states. No phantom assignment/stock/revenue or duplicated work on reconnect.
- Run existing `npm test` and `npm run build` in game, plus targeted relay and mobile app checks if added. Verify no startup/per-frame cost when companion disabled, no massive snapshot traffic and no new UI or errors for ordinary players.
- Stop after one working milestone and report what was tested, what is not implemented, the source files/decisions and actual cost or provider assumptions. Ask Chris before code push/deployment, new services or expanding scope. No Meshy.

## References used for the technical design

- [MDN making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) — manifest/HTTPS/mobile app packaging.
- [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) — background tab scheduling limitations; no claim of always-on tab.
- [Supabase Realtime authorization](https://supabase.com/docs/guides/realtime/authorization) — private channel access policy requirements; evaluate with actual plan.
- [Cloudflare Durable Objects WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) — alternate private relay and idle room management; evaluate with actual plan.

No code, deployment, account configuration, spending or simulation changes were made in this planning handoff.

## Full game on tablet and capable phones (separate project direction)

Chris also wants the actual first-person OMD game to run on tablets and mobile phones. See [MOBILE_GAME.md](MOBILE_GAME.md). The companion remains separate and deliberately restricted to map/employee control. A supported mobile full-game device can be a host when it is actually running/awake, just like PC; never imply its game progresses while suspended/locked. One authoritative save/epoch at a time. Full-game cross-device save transfer, mobile GPU/backend compatibility and native packaging are distinct unproven features. No cloud sync or paid provider authorized.

### Full-game controls clarification (Chris, Dec 28)

[Mobile game plan](MOBILE_GAME.md) now requires all three full-game input modes: touch (left thumb movement/steering, right swipe look and contextual original four-button diamond), keyboard + mouse on tablet, and supported physical wired/Bluetooth controllers. A physical gamepad is for the **full game on the host device**, not a way to remotely steer, walk or farm through the companion. The companion retains its contained gesture-controlled offline 3D map, mouse/trackpad support, and authorized NPC assignments only. No stale money, stock, tasks or live markers when offline. Do not tie the companion's UI to any host input mode.

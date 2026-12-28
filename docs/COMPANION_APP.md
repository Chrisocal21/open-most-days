# Open Most Days — real-phone companion app

**Chris requested this direction on Dec 28, 2026.** Plan and handoff for Claude. Chris wants a real companion app on a phone (not only the phone already inside the game). When his actual game is running on a home PC or another computer, he can open the real-phone app over Wi-Fi **or cellular/another internet connection** to see the interactive game map and direct his NPC crew. **He cannot walk, drive, harvest, shoot, fish, cook or personally interact with world objects remotely.** The NPCs are the only remotely controllable part of the game. This is a feature direction, not an authorization to provision paid services, introduce accounts, publish, or reorder current tasks. The first proof and any hosted relay should be scheduled with Chris.

## 1. Product: your farm, in your pocket

The companion is a second interface to the same live game—not a separate game, neither remote desktop nor a mobile version of the first-person renderer, and not a new idle/clicker simulation.

Example: Chris parks the player at home, leaves OMD running on the PC, opens the app while out, sees Eli working in the garden and a hunter returning to the butcher, taps a hired worker and enables an existing harvesting assignment. The PC's normal job system decides when and how they do it. Later Chris returns to the PC and finds the same world, tasks, stock and save. No remote-generated crops, teleporting workers, fabricated transactions or instant results.

### Phone screens

| Screen | Information / controls |
|---|---|
| Home | Connected/paused/disconnected state, last update, in-game day/time, active workers, work waiting, optional market open/closed from actual coverage. |
| Map | Pinch/pan/tap; accurate game terrain, fields, roads, buildings and live worker/vehicle markers when the host exposes actual positions. Toggle worker and site layers; tap to open worker or building info; never a "Go there" button that moves the player. |
| Crew / Contacts | Existing hired worker IDs, name, role, actual current task, status, carried cargo summary and allowed assignments. Set job switches, assign existing field strips where supported, stop eligible assigned work. Tap a worker to see them highlighted on the map. |
| Farm / Market | Read-only production, stock, sales summary, occupied fields, coop/shed/kitchen states and staffing coverage if already available. Manage these indirectly by assigning qualified NPC work, not direct item or money edits. |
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
| `game/src/map/model.ts` | Existing map is generated from actual valley/biome/terrain data; internal `paint()` draws grass/woods/water, fields, lawns, roads and rail. Export a supported lightweight map texture and map bounds (currently 1600 m square centered at origin, 2048 px painted image) from the same source. Do not run full Three.js/WebGPU land generation on the phone. |
| `game/src/map/places.ts`, `map/map.ts`, `world/plan.ts`, `world/sites.ts`, `world/buildings.ts` | Same named places, fields, sites, owned property and coordinates (x east, z south, metres). Add stable IDs and actual host-provided live marker snapshots. The desktop M map's current go/teleport control is deliberately NOT remote functionality. |
| `game/src/main.ts`, `farm/time.ts`, `land/world/clock.ts`, `farm/save.ts` | One host frame/tick clock and one versioned IndexedDB save. Main currently uses `renderer.setAnimationLoop` and a bounded dt; coordinate with pause/visibility/film/renderer state. The companion does not run a second simulation clock or write a save independently. |
| Ruckus Live (`ruckus/web/README.md`, `web/src/ruckus/server`, `web/supabase/ruckus.sql`) | **Strongest existing cross-project reuse.** Ruckus already documents QR/code join, phone controller/host separation, realtime signal/polling paths and expiry. Inspect and adapt pairing/session concepts, not party-game state or database credentials. Its server/Next.js room model is different from OMD; use a separate, least-privilege OMD relay/session namespace and stronger explicit per-device authorization. |
| FieldKit and WX | Optional familiar mobile dashboard/forecast presentation patterns. Read the game clock/weather only, no real-world business or location connections. |

## 3. Recommended architecture (proposal; no paid service authorization)

Start with a mobile **installable progressive web app (PWA)**, responsive portrait layout and browser support, eventually optional native packaging only if Chris wants app-store distribution. Use a small independent entry point in the existing repo/build (proposed `/companion/`); share TypeScript DTOs and existing pure domain helpers. Do not load the game's first-person startup or WebGPU module tree on phones. Add manifest/icons and cache only static app shell/assets; no caching live private API responses in service worker. Use HTTPS in production. No new art requirement or mandatory mobile install.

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
5. PC browser closing, host sleeping, connectivity loss, paused/suspended game or active tab changing: show last known state with timestamp, explicit status, no unconfirmed mutation. Disable commands when host cannot truly process game state. Reconnect via fresh snapshot; never replay expired pending commands automatically; in-progress request with unknown outcome is queried/deduped, not blindly retried with a new ID. Revoke old sessions on host reload/save swap or explicitly reauthorize. Another tab/PC opening the same save must not create a competing writable host: bind one host identity/epoch per save; no split-brain or stale command application.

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

## 4. Interactive map, no separate map project

- Derive base imagery/field boundaries/roads from existing `map/model.ts` paint/valley and `world/plan.ts`; map places and building footprints come from actual world data. Export a versioned cached top-down map asset or tiles for the current world, not a screenshot of a camera frame and not Google Maps. Keep the M map's 3D renderer unchanged; add a small supported serializer/asset export using the same source. Include square ID, origin and bounds, raster dimensions, map revision, dynamic building/site overlays if owned property changes. Reveal only places the player is supposed to know; filter hidden NPC/secret discovery markers.
- World coordinates stay metres with x east and z south. Example current square: normalize u=(x+800)/1600 and v=(z+800)/1600 only if the actual exported bounds still match; derive from metadata rather than hard-code. Test known Home, farm fields and market coordinates against existing map. Plan for other squares later. Do not show worker coordinates that are stale or unknown as if live.
- Render lightweight 2D canvas/DOM overlays, pinch zoom/pan and tap targets. NPC markers interpolate between received positions only for display (no invented destinations, no extrapolating stale state). Vehicle position only when actual host data exists; worker inside vehicle can link its marker, no remote driving. Optional visually distinct cream/navy/red brand treatment and landscape map later, but usable on small phones. Optional future 3D map only if performance evidence justifies it.
- Tap an NPC to show current status, job toggles and read-only site detail. Tap a valid field strip to select an eligible worker/assignment **only if the current in-game job system supports selecting it**; no new arbitrary pathfinding commands. Tap an unrelated location → information only.

## 5. The critical host limitation

Initially requires OMD to be open and actively running on a powered, awake computer, with network connected. The user can be anywhere with internet. Existing game progression is tied to a render/frame loop; inactive/minimized browser pages can throttle or stop animation callbacks and timers. A heartbeat from a transport alone does not prove the world is progressing. Track real simulation tick liveness and show idle/paused/suspended/disconnected honestly. Do not claim it will work with a closed tab, sleeping/offline PC, GPU crash or site closed. Never artificially advance game time from the phone.

Later, propose a low-GPU **"Leave farm running"** host mode: safe stationary player, minimal rendering, existing simulation clock/updates when the host can actually run, explicit status, no forced wake/sleep-system changes. Test how supported host browsers behave when focus changes and monitor turns off; make clear what works. If Chris eventually wants farm to continue while computer is off, that is a significant headless authoritative server/simulation project requiring separate review and migration, not a PWA feature. No background trick, service worker, relay or mobile app is an always-running simulation by itself.

## 6. Build sequence for Claude (preserve current priorities)

Before coding read START_HERE, RULES, TRACKER, CURRENT_HANDOFF and check git status. Do not rewrite or interrupt the current production/market/vehicle or recreation work. No new features forced on all players. Keep it opt-in and disabled by default; choose when to schedule with Chris.

| Milestone | One proof | Gate |
|---|---|---|
| C0 — source audit and in-process contract | Extract one shared typed job dispatcher from live in-game Contacts. Make readonly snapshot of real roster/status/map positions; no external services. | Existing in-game behavior exactly preserved, invalid/unauthorized actions rejected, test old save. |
| C1 — phone UI/local mock | Minimal mobile portrait map + crew list/worker sheet. Use a generated real OMD map, not any other game. Mock transport/two clients locally; change one already-hired worker's real job flag and see in-game Contacts change. | Touch pan/zoom, actual known place alignment, shared dispatcher, ACK and error states. No claim remote internet is ready. |
| C2 — authenticated real phone pairing | After provider/cost approval, use one isolated private relay and QR/code handshake. PC and real phone connected over separate networks (PC internet and phone cellular) with actual snapshot + one authorized command. | Per-room authentication, code expiry/rate limit, host approval, device revoke, host/save isolation and no inbound router exposure. |
| C3 — map and NPC management | Worker status and live positions, job flags, supported strip assignment, hunters/store workers as actual capabilities permit. Read-only market/work notices. | Real actions by NPCs in main game; no player movement, cheats, or direct mutations. |
| C4 — resilience & install | PWA install, reconnect, stale/offline/paused statuses; last-known read-only display, mobile safe areas and accessible tap targets. | Phone app closes/reopens, connection drops, host reload/swaps save/suspends, same state/no duplicate commands. No service worker cache leakage. |
| C5 — future opt-in polish | Low-render leave-farm-running prototype; more read-only dashboards; optional approved NPC schedule/route tasks and notices. | Laptop/browser measured; no false always-online claims or provider cost commitments. |

### Acceptance / QA

- Automated unit tests for map projection, snapshot validation, allowlisted command validation, in-game/phone parity, ownership/role checks, duplicate command ID, stale epoch/revision, relay auth and expiry, malformed input, cross-save isolation, reconnect and host status. No actual secret keys in repo or tests.
- Browser playtest: open current farm and place player at a safe spot. Pair from a real or emulated phone, confirm actual PC marker/task/status, assign one valid job from phone and observe PC NPC performs it through existing rules. Change same assignment in PC Contacts and see phone update. Check phone requests cannot move player, directly edit cash/items, activate an unhired worker or enable a wrong-role job. Confirm old save still loads and assignments persist through normal host save.
- Cross-network test with real phone on cellular verifies remote access; same Wi-Fi alone does not meet C2. Lock/close phone, pause/minimize/close host, switch saves, revoke device and simulate expired invite; verify fresh snapshots and accurate disabled/stale states. No phantom assignment/stock/revenue or duplicated work on reconnect.
- Run existing `npm test` and `npm run build` in game, plus targeted relay and mobile app checks if added. Verify no startup/per-frame cost when companion disabled, no massive snapshot traffic and no new UI or errors for ordinary players.
- Stop after one working milestone and report what was tested, what is not implemented, the source files/decisions and actual cost or provider assumptions. Ask Chris before code push/deployment, new services or expanding scope. No Meshy.

## References used for the technical design

- [MDN making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) — manifest/HTTPS/mobile app packaging.
- [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) — background tab scheduling limitations; no claim of always-on tab.
- [Supabase Realtime authorization](https://supabase.com/docs/guides/realtime/authorization) — private channel access policy requirements; evaluate with actual plan.
- [Cloudflare Durable Objects WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) — alternate private relay and idle room management; evaluate with actual plan.

No code, deployment, account configuration, spending or simulation changes were made in this planning handoff.

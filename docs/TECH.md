# Cold Front — Technical Architecture (`docs/TECH.md`)

This document defines the runtime architecture, networking model, persistence design, itch.io jam packaging requirements, hosting plan, and open design audit risks for **Cold Front**.

---

## 1. Monorepo & Client/Server Split

Cold Front uses an **npm workspaces** TypeScript monorepo split into three packages:

| Package | Path | Runtime | Responsibilities |
| :--- | :--- | :--- | :--- |
| `@cold-front/shared` | `packages/shared` | Node + Browser | Pure deterministic simulation math (`stepBodyHeat`, `stepMoveTowardTarget`, `evaluateMeleeArc`, `ActionBindingRegistry`, enclosed-room/combat helpers), shared constants, tuning values, input/message contracts, unit tests (Vitest). |
| `@cold-front/server` | `packages/server` | Node.js (Colyseus 0.18) | Authoritative shard rooms (`ColdFrontRoom`), fixed-timestep simulation loop, AI mobs & autonomous survivor bots, Shard AI Storyteller, persistence snapshots, guest/OAuth identity, health/CORS endpoints. |
| `@cold-front/client` | `packages/client` | Browser (Vite + Three.js) | Top-down ~58° League-style 3D renderer (55–60° horizon tilt, fixed orientation, no rotation), click-to-move & melee cursor raycasting, data-driven QWER/key binding layer, visual interpolation, roof/canopy occlusion fade, whiteout fog & audio, HUD, guest token storage, local solo+bots preview & offline/error UX. Builds to a static HTML5 bundle for itch.io ZIP submission. |

### Architectural Boundary
- **Zero game rules live only on the client.** Movement bounds, heat/wetness/hunger calculations, weapon hits, door/wall HP, enclosed-room heating, container loot, Claim Stake ownership, and Storyteller events are executed authoritatively on the server.
- Pure simulation functions live in `@cold-front/shared` so both unit tests and future client-side movement prediction share exact math with the server.

---

## 2. Authoritative Simulation & Tick Rate

- **Simulation tick rate:** **20 Hz** target cadence (`50 ms` interval via Colyseus `setSimulationInterval`), passing variable elapsed time capped at `<= 0.25 s` (`250 ms`) to movement and heat steps to protect against host stalls (can tighten to strict fixed-timestep accumulator in Phase 3 if client rollback prediction is added).
- **State patch rate:** Colyseus binary schema patches broadcast at **20 Hz** (tunable to 10–15 Hz if bandwidth spikes under 32 players + 12 bots + mobs).
- **Client rendering:** Runs at native display refresh (`60+ fps` via `requestAnimationFrame`), smoothly interpolating remote entities (`exp(-k * dt)` smoothing) and applying fixed-pitch **~58°** camera tracking (`CAMERA_PITCH_DEGREES = 58`, `CAMERA_HEIGHT = 17.5`, tuned in the 55–60° League-style range with fixed orientation and no camera rotation) centered on the local survivor.
- **Input & action flow:**
  - **Click-to-move:** Right-click (or hold right-click) raycasts the cursor onto the `y = 0` snow plane and sends `moveTarget { x, z }` to the server (`stopMove` on `S`). The server clamps the destination to world bounds and steers the survivor authoritatively via `stepMoveTowardTarget`.
  - **Melee & abilities:** Left-click sends `attack { aimX, aimZ }`; `Q`/`W`/`E`/`R` send `ability { slot, aimX, aimZ }`. The server validates cooldowns, evaluates frontal melee/shove arcs (`evaluateMeleeArc`), applies damage/knockback/buffs, and broadcasts lightweight `combatEvent` visuals.
  - **Data-driven bindings:** `ActionBindingRegistry` (`packages/shared/src/bindings.ts`) maps `KeyboardEvent.code` values to typed actions (`ability_q`..`ability_r`, `stop_move`, `toggle_inventory`, `toggle_build`, `toggle_map`, `interact`) with runtime rebinding, conflict clearing, and dynamic registration for tutorials and future UI menus.

---

## 3. State Schema & Interest Management

### Colyseus Schema (`@colyseus/schema` v5)
State is synchronized using delta-compressed binary schemas:
- **Phase 0 (live today):**
  - `ColdFrontState`: `worldSize`, `players: MapSchema<PlayerState>`, `fires: ArraySchema<FireState>`.
  - `PlayerState`: `id`, `name`, `color`, `x`, `z`, `rotationY`, `heat`, `nearFire`, `isFrozen`, `hp`, `maxHp`, `hasMoveTarget`, `moveTargetX`, `moveTargetZ`, `attackCooldown`, `qCooldown`, `wCooldown`, `eCooldown`, `rCooldown`, `sprintRemaining`, `wrapRemaining`.
  - `FireState`: `id`, `x`, `z`, `warmRadius`.
- **Target Launch Schema (Phases 1–4):**
  - `WorldMeta`: `seed`, `timeOfDay`, `ambientTempC`, `weatherState`, `windDirRad`, `shardHeat`.
  - `PlayerState`: extends with `hp`, `wetness`, `calories`, `stamina`, `partyId`, `equippedWeapon`, `armorSlots`, `wrapState` (`worn` / `pitched` / `none`), `actionState`.
  - `MobState`: `id`, `kind` (`bear` | `stalker` | `hare`), `x`, `z`, `rotY`, `hp`, `aiState`.
  - `StructureState`: `id`, `tileX`, `tileZ`, `edge`, `kind` (`wall` | `door` | `roof` | `hearth` | `crate` | `dry_rack` | `stake` | `wrap` | `stash`), `material`, `hp`, `ownerId`, `partyId`, `enclosed`.
  - `EventFeed` / Storyteller notices via lightweight room broadcast messages rather than permanent schema bloat.

### Interest Management & Anti-Cheat Visibility
- **Spatial chunking (Phase 2+):** World entities are indexed into a 2D spatial hash (16 m × 16 m cells) on the server.
- **Colyseus `StateView` / per-client filtering:**
  - Static terrain is derived deterministically from `worldSize + seed` on the client (zero terrain bytes over the wire).
  - Private data (a player's own inventory, private map notes, hidden Snow Code markers not yet probed) is never broadcast to other clients.
  - During **whiteout blizzards**, players and mobs beyond ~14 m (with buffer for Snow Goggles at 11 m) can be filtered out of `StateView` while keeping distant firelight/smoke beacons visible — saving bandwidth and preventing modified clients from seeing through fog.

---

## 4. Server-Side Bots

- **Goal:** Every persistent shard feels alive even when a single jam judge joins alone.
- **Target floor:** Each shard maintains at least **12 active survivors** (`humans + bots >= 12`).
- **Execution:** Bots run directly inside the `ColdFrontRoom` 20 Hz simulation loop (no loopback WebSocket overhead), sharing the exact same `PlayerState` schema, survival triad (heat/wetness/hunger), combat rules, and drop tables as human players.
- **Behavior FSM (Phase 4):** Finite-state machine (`scavenge` -> `warm_at_fire` -> `build_basic_shelter` -> `flee_or_fight` -> `opportunistic_raid`) with staggered decision intervals (every 250–500 ms) so 12 bots cost `< 1 ms` CPU per tick.
- **Slot yielding:** When a shard approaches its human cap (24–32) or a returning human reconnects to a full home shard, the server cleanly retires an out-of-combat bot to free a slot immediately.

---

## 5. Persistence Snapshots

- **Storage engine:** SQLite (via `better-sqlite3` or Drizzle ORM / `@colyseus/database`) for zero-ops single-node jam deployment, with a schema cleanly portable to Postgres post-jam.
- **Snapshot cadence:** Every **30–60 seconds** (and on graceful `SIGTERM` / room disposal), each shard writes an atomic snapshot:
  - `shards` table: `shard_id`, `seed`, `created_at`, `time_of_day`, `storyteller_state_json`.
  - `characters` table: `character_id`, `owner_id` (guest token or Discord ID), `shard_id`, `pos`, `survival_stats`, `inventory_json`, `map_notes_json`, `last_seen_at`.
  - `structures` & `containers` tables: `structure_id`, `shard_id`, `stake_id`, `owner_id`, `party_id`, `tile_coords`, `material`, `hp`, `contents_json`, `last_visited_at`.
  - `parties` table: `party_id`, `shard_id`, `leader_id`, `member_ids_json`.
- **Corruption protection:** Write new snapshot to a temporary file/transaction and keep the **previous good snapshot** as a rolling backup (`shard-<id>.bak.db` / previous snapshot row) so a mid-write crash can always roll back cleanly.

---

## 6. Guest Identity Tokens, Optional Login & Shard Overflow

- **Zero-login jam compliance:** On first visit, the client generates a UUID (`coldfront_guest_token`) stored in `localStorage` and immediately joins a shard as a guest (`owner_id = "guest:<token>"`). No signup form or email wall ever blocks play.
- **Optional Discord OAuth (Phase 3):** Triggered only when the player clicks **Save progress** in the pause menu. OAuth resolves a `discord_user_id` + display name; the server atomically re-keys the guest's `characters`, `Claim Stake`, `structures`, `containers`, and `party` membership from `guest:<token>` to `discord:<id>` with zero interruption to active gameplay.
- **Shard assignment & overflow:**
  - New players route to the fullest shard below its soft cap (e.g., 24–28 players, hard cap 32).
  - If all active shards are at cap, Colyseus matchmaker automatically creates a new `ColdFrontRoom` shard with a fresh world seed.
  - Returning players are always routed back to their **home shard** (where their base lives). If full of humans, they enter a short home-shard queue rather than being displaced. Friends join a specific shard via its short invite code.

---

## 7. Headless-Bot Load Testing

Before Phase 7 submission (with an early run in Phase 4), we run a Node/TS load harness using `@colyseus/sdk`:
- Spawns **16**, **32**, and **40** headless WebSocket clients (the 40-client run validates automatic overflow to Shard #2).
- Each headless client sends realistic 20 Hz movement inputs, gathers/builds, and interacts near fires/structures.
- **Pass criteria:**
  - Server tick duration P95 `< 15 ms` (budget is `50 ms` at 20 Hz).
  - Node.js RSS memory stays flat and `< 512 MB` across a 15-minute soak with snapshots enabled.
  - Killing and restarting the server restores all persisted characters, structures, and crates without schema errors.

---

## 8. Jam Submission: itch.io HTML5 ZIP, External Server, CORS & WSS

Per official rules at `joinaigamejam.com`, Cold Front is submitted as **ONE free standalone HTML5 ZIP uploaded to itch.io** (or a Spawn browser page) — **NOT** a link to a self-hosted web page.

### itch.io Package Constraints
- **Max compressed ZIP size:** `512 MiB` (target for Cold Front: `< 80 MiB`).
- **Max unpacked size:** `2 GiB`.
- **Max single file size:** `512 MiB`.
- **Max file count:** `10,000` files.
- **No nested archives** inside the ZIP.
- **Relative paths required:** `packages/client/vite.config.ts` sets `base: "./"` so `index.html` and hashed assets load cleanly from itch.io's sandboxed iframe origin (`https://html-classic.itch.zone/...`).

### External Colyseus Server Connectivity (WSS + CORS)
Because the static HTML5 client runs inside itch.io's HTTPS iframe, all network traffic to the authoritative Colyseus server must satisfy browser mixed-content and CORS rules:
1. **TLS / Secure WebSocket (`wss://`):** The external Colyseus server MUST sit behind TLS (e.g., Caddy, Nginx + Let's Encrypt, Fly.io proxy, or Railway TLS) so matchmaking HTTP calls use `https://` and game rooms upgrade over `wss://`. Plain `ws://` is blocked by browsers inside HTTPS itch.io embeds.
2. **CORS Headers:** Custom Express routes (`GET /health`) use the `cors` middleware controlled by `CORS_ORIGINS` (covering `https://html-classic.itch.zone`, `https://itch.io`, and local dev ports). Colyseus's built-in matchmaking HTTP endpoints (`POST /matchmake/joinOrCreate/cold_front`) set their own CORS headers directly, echoing the request `Origin` (or `*` when no `Origin` header is sent); tighten via reverse-proxy or Colyseus CORS config in production if strict origin allowlisting is required.
3. **Server URL Configuration:**
   - **Build-time:** `npm run build --workspace=@cold-front/shared && VITE_SERVER_URL=wss://play.coldfront.example npm run build --workspace=@cold-front/client` builds the shared package and bakes the production server endpoint directly into the itch.io ZIP.
   - **Runtime override:** `?server=wss://...` URL query parameter lets developers or judges point a build at an alternate or local server without rebuilding.
4. **Server-Down / Unreachable Fallback:** If the external server is restarting, overloaded, or offline, the client catches connection/disconnect errors and renders a clear non-crashing **Server Unreachable** overlay displaying the attempted endpoint, reason, and a **Retry Connection** button.
5. **Entry Instructions & No Login:** Reviewers play immediately as guests with no login. The itch.io entry instructions (mirrored in `README.md`) document server availability, single-player viability (1 human works with autonomous bots), and local self-host instructions if anyone inspects the repo.

---

## 9. Hosting Options & Rough Monthly Cost

A single 24–32 player shard (plus bots + SQLite snapshots) needs roughly 1–2 vCPU and 1–2 GB RAM.

| Option | Spec | Rough Cost / Month | Pros / Cons |
| :--- | :--- | :--- | :--- |
| **Hetzner Cloud (CX22 / CPX21) + Caddy TLS** *(Recommended for jam)* | 2–3 vCPU, 4 GB RAM, 40 GB SSD | **$5–$9 / mo** | Best price/performance; handles 3–5 concurrent 32-player shards + automatic HTTPS/WSS via Caddy; full SQLite disk control. |
| **DigitalOcean Droplet + Caddy TLS** | 2 vCPU, 2 GB RAM, 50 GB SSD | **$12–$18 / mo** *(matches ~$13/mo spec baseline)* | Familiar setup, predictable flat billing, easy snapshots. |
| **Fly.io (shared-cpu-2x + Persistent Volume)** | 2 vCPU, 2 GB RAM + 10 GB volume | **$12–$16 / mo** | Built-in TLS/WSS edge termination, simple `fly deploy`, easy regional scaling. |
| **Railway (Hobby + Persistent Volume)** | Usage-based (~1–2 vCPU, 1–2 GB RAM) | **$10–$20 / mo** | Fastest Git-push deploy with built-in HTTPS/WSS; slightly higher cost under sustained streamer traffic. |

**Streamer traffic safety:** Hard cap of 32 humans per shard room + automatic overflow rooms on the same process up to RAM ceiling, with room count cap (`MAX_SHARDS_PER_NODE`) to prevent OOM crashes like the Chomp Kart incident cited in the design spec.

---

## 10. Audit Risks & Open Design Contradictions to Resolve

During the Phase 0 architecture audit against the FROZEN design spec and Item & Systems Compendium, four concrete contradictions/risks were identified for resolution before locking Phases 1–3:

1. **Claim Stake 30-Minute Unbound Rule (Guest Base Theft Risk)**
   - *Finding:* Both specs state that an unsaved guest's Claim Stake becomes **Unbound** after only **30 minutes offline**, allowing *any* player who finds it to hold interact for 3 seconds and claim ownership of the entire base and all linked structures.
   - *Risk:* A guest who steps away for dinner or loses Wi-Fi for 35 minutes can lose total ownership of their base to a passing stranger — far harsher than normal offline raiding (where walls/doors still must be breached).
   - *Options to resolve in Phase 1:* (a) Extend the Unbound timer to 12–24 hours while giving the guest an optional one-click 6-character "Reclaim Code" they can note down, (b) allow anyone to *reclaim* only after 24 hours while keeping normal Axe raiding open 24/7, or (c) keep 30 minutes explicitly as a high-stakes nudge toward Discord login and surface a prominent warning on Claim Stake placement.

2. **Snares & Footprints Listed as Both Launch Features and Cut-Line Items**
   - *Finding:*
     - **Footprints** (~60 s snow tracks) are treated as a core anti-raid / stealth counter-play pillar in the spec and Compendium (tracking raiders, exposing Hidden Entrances and Snow Codes), yet **Week 1's cut line** explicitly lists `dynamic footprints`.
     - **Snares** are listed as a core non-lethal PvP move in `Core survival, base building & PvP` and Snowhare hunting, yet **Week 2's cut line** and Compendium Section 6 tag `Snare & Bear Trap` as `cut-line item`.
   - *Action for Phase 1:* Decide explicitly whether lightweight decal footprints (client-rendered from server position history, cheap to build) are **Protected Launch** or **Cut**, and formally move Snares cleanly to either Launch or Cut-Line so combat & UI scope stay consistent.

3. **Shields & Bandaging Referenced in Item Counter-Play But Missing From the Game**
   - *Finding:* Compendium Section 1 (`Weapons`) states that the **Knife** "gets blocked easily by shields", the **Spear** is countered by "shield block", and **Rocks** "interrupt Bandaging". However, neither shields nor bandages/medical healing items exist anywhere in the Weapons, Armor, or Equipment tables.
   - *Action for Phase 3:* Either (a) cut all shield/bandage references and define blocking as **weapon parry/block** (e.g., Axe/Spear right-click block) and HP recovery as **warmth + well-fed passive regen / Pine Tea**, or (b) add a simple wooden Buckler (off-hand/block) and Cloth/Hide Bandage item to the crafting list.

4. **Map Notes on Death (`UNDECIDED`)**
   - *Finding:* Compendium Section 9 explicitly leaves open whether personal map pins/Snow Code notes persist across death (**Option A**) or wipe on death and drop a lootable 10-minute Map Scrap (**Option B**).
   - *Action for Phase 1/3 playtests:* Default to **Option A** (persist across death) for initial implementation so Snow Codes and Claim Stake recovery work reliably without encouraging external screenshots, then optionally A/B test Option B during Phase 3 PvP playtests.

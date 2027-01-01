# Changelog

All notable changes to **Cold Front** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and dates start from the jam kickoff on **2027-01-01**.

## [Unreleased]

### Added (2027-01-01 — Phases 1–4 Complete Gameplay Build, Placeholder Graphics)
- **Design & Planning Documentation Suite:** Added faithful frozen Markdown specs (`docs/design/WORLD_SPEC.md`, `docs/design/COMPENDIUM.md`, `docs/design/JAM_RULES.md`), master itemized feature catalog (`docs/FEATURES.md`), endgame roadmap with ordered cut line (`docs/ROADMAP.md`), and contradiction audit defaults (`docs/DECISIONS.md`).
- **Phase 1 — World, Survival Triad, Gathering, Crafting, Carried Wrap & Persistence (`SYS-WORLD-01`, `SYS-WATER-01`, `SYS-HEAT-01`, `SYS-WET-01`, `SYS-HUNGER-01`, `SYS-HUDDLE-01`, `SYS-FIRE-01`, `SYS-INV-01`, `EQP-01..03`, `FOD-01..06`, `NET-02`):**
  - Seeded deterministic 4-zone glacier valley (Pine Timberline, Frozen Valley, Glacier Shelf `+35%` wind chill, Frozen River) with harvestable pine trees, stone outcrops, ice ridges, pine forage, snow drifts, salvage crates, creaking thin ice (`1.5 s` break), and open meltwater leads (`100` wetness + `4 heat/s` drain).
  - Coupled Heat / Wetness / Calories survival triad with proximity huddling (`-12%` per neighbor up to 3), `<20` calorie warming/sprint penalty, food spoilage tiers, dry-tinder campfire lighting, Carried Wrap cloak/windbreak pitching (stealable via `F`), `I`/`Tab` Pack & Crafting modal, and atomic 45 s server JSON persistence snapshots with `.bak` backup (`ShardSnapshotStore`).
- **Phase 2 — `2 m × 2 m` Grid Base Building, 4 Materials, Enclosed Heated Rooms, Claim Stake & Snow Codes (`MAT-01..04`, `BLD-01..08`, `CAM-02`, `EQP-04`):**
  - Interactive `B` Grid Build Menu with 3D ghost preview, Snow Bricks / Ice Blocks / Wood / Stone pieces, structural integrity roof collapse (`<2` walls), enclosed-room Hearth `+20 °C` heating & roof occlusion fade-out, Hearth melting adjacent Snow/Ice within 1 tile, Claim Stake (`16 m` radius, party access, 30-min Unbound guest reclaim warning), Storage Crates, Dry Storage Racks (gear drying + Dried Jerky curing), Hidden Entrances, and buried Snow Code stashes probed by Spear or Ice Probe.
- **Phase 3 — Launch Weapons, Armor, Raiding & Valley Map Notes (`WPN-01..06`, `WPN-08`, `ARM-01..02`, `ARM-04..06`, `PVP-03..05`, `SYS-MAP-01`, `ACC-02`):**
  - All 7 launch weapons (Knife, Axe `2×` wood raid bonus, Spear, Bow with 8-arrow cap & wind drift, Ice Pick `40%` armor pierce, Firebrand that scares Polar Bears, Rocks & Snowballs that extinguish Firebrands) and 5 launch armor pieces across 3 slots (`torso`, `outer`, `accessory`, including Snow Goggles `+3 m` whiteout vision).
  - Interactive `M` Valley Map with 4 zones, fires, Claim Stakes, supply drops, up to 20 private Map Notes persisting across death, and optional Discord OAuth hook.
- **Phase 4 — Mobs, Parties, Shard AI Storyteller, Autonomous Bots & Onboarding (`MOB-01..03`, `STY-01`, `SYS-WEATHER-01`, `BOT-01`, `PTY-01`, `ONB-01`, `ONB-02`):**
  - Polar Bear (`180 HP`, Firebrand retreat), Ice Stalker (`220 HP`, whiteout/night hunter that avoids lit fires), Snowhare (`15 HP`, flees within `10 m`), 16-minute day/night weather curve (`-5 °C` to `-25 °C`), 7 paced Storyteller events, `2–6` player Parties with shared Claim Stake permissions & map rally pings, autonomous survivor bots (12 min on server, 6 in Local Preview), skippable Quick-Start Tutorial, and First-Night Dawn Summary modal.
- **Unified Authoritative Simulation & Tests:** Consolidated simulation into `@cold-front/shared` (`ColdFrontSimulation`) so Colyseus multiplayer and static Local Preview run identical logic; expanded Vitest coverage to **48 passing tests** across 11 test files.

### Added (Earlier on 2027-01-01 — Phase 0)
- **League-style controls & server-authoritative click-to-move:** Right-click (and hold-to-steer) ground raycast movement with a visible cyan destination marker, `S` stop command, and suppressed canvas context menu across both authoritative Colyseus multiplayer and Local Preview mode.
- **Left-click melee combat & placeholder health:** Server-validated short-range frontal melee swing (`2.4 m`, `~108°` arc, `0.65 s` cooldown, `15` damage) with `100` placeholder HP, frontal swing telegraph, target hit flash, floating damage numbers, and automatic respawn on defeat.
- **Data-driven key & action binding layer (`ActionBindingRegistry`):** Rebindable, extensible registry in `@cold-front/shared` with Q/W/E/R core actions (**Q** Shove, **W** Warmup Sprint, **E** Carried Wrap, **R** Kindle Surge), HUD QWER action bar with live cooldown sweeps, and pre-registered hooks for `S` (Stop), `I`/`Tab` (Inventory), `B` (Build), `M` (Map), and `F` (Interact).
- **Local Preview + 2 roaming bots on static hosting:** Automatically launches into a playable solo + 2 bots simulation when hosted statically without an external Colyseus server, with formatted connection errors on server retry.
- **Unit tests:** Added `combat.test.ts` (7 tests) and `bindings.test.ts` (6 tests), plus click-to-move and wrap drain tests in `heat.test.ts` (26 tests total).

### Changed
- Tilted the fixed follow camera from `70°` to **`58°`** (`CAMERA_HEIGHT = 17.5`) for a League-style horizon perspective while keeping survivors and nearby snow terrain readable.
- Served the built browser client directly from the Colyseus server port (`2567`) for single-port local previewing and hardened CORS/endpoint URL defaults.

### Planned
- Phase 1: Procedural glacier terrain (4 zones), wetness & hunger triad, Carried Wrap, SQLite persistence snapshots, and shard overflow.
- Phase 2: Grid-snapped base building, 4 materials, enclosed-room heating, Hearth, Storage Crate, Dry Storage Rack, and Claim Stake.
- Phase 3: Lethal & non-lethal PvP, armor tradeoffs, base raiding, and optional Discord OAuth login.
- Phase 4: Polar Bear, Ice Stalker, Snowhare, parties, Shard AI Storyteller, autonomous survivor bots, and skippable tutorial + first-night arc.
- Phases 5–7: Stylized low-poly 3D assets, spatial audio, load testing, itch.io HTML5 ZIP build, and trailer.

### Submitted Build Artifacts
Record every submitted itch.io HTML5 ZIP build here before upload:

| Build / Tag | Date (UTC) | ZIP Filename | Compressed Size | SHA-256 |
| :--- | :--- | :--- | :--- | :--- |
| *(none submitted yet)* | — | — | — | — |

---

## [0.1.0] - 2027-01-01

### Added
- Initial project kickoff scaffold for Asmongold's AI Game Jam 2027.
- npm workspaces TypeScript monorepo (`@cold-front/shared`, `@cold-front/server`, `@cold-front/client`).
- `@cold-front/shared`: world & survival constants, TypeScript contracts, deterministic body-heat (`stepBodyHeat`, `evaluateFireWarmth`) and movement (`stepPlayerMovement`, `normalizeMoveInput`) helpers, plus 11 Vitest unit tests.
- `@cold-front/server`: Colyseus 0.18 authoritative game server (`ColdFrontRoom`) with 20 Hz simulation loop, `@colyseus/schema` state sync (`PlayerState`, `FireState`, `ColdFrontState`), CORS support, and `GET /health` endpoint.
- `@cold-front/client`: Vite + Three.js + TypeScript browser client configured for relative-path static export (`base: "./"` for itch.io HTML5 ZIP), featuring a ~70° top-down camera, flat snow-plane world, WASD/Arrow movement, colored player capsules, placeholder cylinder fire with warm-radius indicator, live Body Heat HUD, instant guest join (no login), and a clear server-unreachable fallback overlay.
- Documentation: `docs/PHASES.md`, `docs/TECH.md`, `AI_DISCLOSURE.md`, `CHANGELOG.md`, and updated `README.md`.

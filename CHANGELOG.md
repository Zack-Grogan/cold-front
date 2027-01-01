# Changelog

All notable changes to **Cold Front** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and dates start from the jam kickoff on **2027-01-01**.

## [Unreleased]

### Added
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

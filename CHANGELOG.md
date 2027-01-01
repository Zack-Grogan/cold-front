# Changelog

All notable changes to **Cold Front** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and dates start from the jam kickoff on **2027-01-01**.

## [Unreleased]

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

# Cold Front

**A top-down 3D browser survival game about not freezing.**  
Zackariah Grogan's entry for **Asmongold's AI Game Jam 2027** (Jan 1–28, 2027).

Cold Front drops you onto a procedurally generated glacier valley where you play directly as a single survivor — no colony or NPC management. Balance body heat, wetness, and hunger; wear your Carried Wrap as a cloak or pitch it as a windbreak (and guard it from thieves); build enclosed heated huts from snow, ice, wood, and stone; ally in small parties or raid rival bases; and survive Polar Bears, Ice Stalkers, and a server-wide Shard AI Storyteller.

> **Current milestone (Phase 0 — Placeholder Graphics Slice):** Authoritative multiplayer vertical slice using Three.js geometric primitives and flat colors only (~58° League-style top-down camera, snow plane, right-click click-to-move, left-click melee swing with placeholder HP & hit feedback, Q/W/E/R action bar backed by a data-driven binding layer, multi-player colored capsules, central cylinder campfire, server-authoritative body heat drain/recovery, and automatic Local Preview + 2 bots on static hosting).

---

## Reviewer & Jam Compliance Info

- **No separate login required:** Open the game and play immediately as a guest (anonymous browser token). Optional account saving (Discord OAuth) is planned for Phase 3 and is never required to play.
- **Players needed:** In the full launch build, **1 player works cleanly** — autonomous server-side survivor bots fill every shard up to 12 minimum active survivors alongside wildlife and Storyteller events, with shards scaling up to 24–32 concurrent players and auto-spawning overflow shards. In today's Phase 0 prototype, open two browser tabs side by side to see live multiplayer movement and heat sync.
- **Submission format & server availability:** The browser client builds as a standalone static HTML5 bundle (`packages/client/dist`, relative paths) for itch.io ZIP submission and connects over secure WebSocket (`wss://`) to an externally hosted Colyseus server. If the game server is temporarily offline or restarting, the client displays a clear **Server Unreachable** notice with a retry button.
- **AI Disclosure:** See [`AI_DISCLOSURE.md`](AI_DISCLOSURE.md) for the complete model/tool log and itch.io public summary.

---

## Tech Stack & Monorepo Layout

- **Client (`packages/client`):** Vite + Three.js + TypeScript + `@colyseus/sdk`
- **Server (`packages/server`):** Node.js + Colyseus 0.18 + `@colyseus/schema` + Express/CORS
- **Shared (`packages/shared`):** Pure TypeScript survival & movement simulation, constants, and Vitest unit tests

```text
cold-front/
├── docs/
│   ├── PHASES.md         # Jan 1–28, 2027 phased roadmap, acceptance tests & cut lines
│   └── TECH.md           # Authoritative architecture, networking, itch.io ZIP & audit risks
├── packages/
│   ├── shared/           # Shared types, constants, heat/movement math & tests
│   ├── server/           # Authoritative Colyseus shard server
│   └── client/           # Three.js top-down 3D browser client
├── AI_DISCLOSURE.md      # Running jam AI-disclosure log & <=1,500-char public summary
└── CHANGELOG.md          # Keep a Changelog history & submission ZIP checksums
```

---

## Local Setup & Running

### Prerequisites
- **Node.js 22.12+** (tested on Node 24) and **npm 10+**

### Install & Run Both Server and Client
```bash
npm install
npm run dev
```

- **Colyseus Server:** `http://localhost:2567` (health check: `GET http://localhost:2567/health`, WebSocket: `ws://localhost:2567`)
- **Browser Client:** `http://localhost:5173`

Open two browser tabs at `http://localhost:5173` (optionally add `?name=Alice` and `?name=Bob`, or `?offline=1` to test the Local Preview + 2 bots mode) to see colored capsules steer via right-click click-to-move, swing at each other with left-click, trigger Q/W/E/R core actions, lose body heat out on the snow, and recover body heat inside the orange fire ring.

### Controls (League-Style, Data-Driven Bindings)

| Input | Action | Details |
| :--- | :--- | :--- |
| **Right-Click** *(or hold)* | Move | Click-to-move with a cyan ground destination marker; holding right-click continuously steers toward cursor (server-authoritative). Browser context menu is suppressed on the canvas. |
| **Left-Click** | Melee Swing | Short-range frontal arc (`2.4 m`, `~108°`, `0.65 s` cooldown, `15` placeholder damage) toward cursor, validated on the server with swing arc visual, hit flash, and floating damage numbers. |
| **`Q`** | **Shove** | Non-lethal frontal push (`2.7 m`, `4 s` cooldown) that knocks nearby survivors/bots back `3.2 m`. |
| **`W`** | **Warmup Sprint** | `+55%` movement speed burst for `2.5 s` (`6 s` cooldown). |
| **`E`** | **Carried Wrap** | Pull your hide wrap tight for `5 s` (`8 s` cooldown), halving ambient cold drain. |
| **`R`** | **Kindle Surge** | Emergency tinder flare (`12 s` cooldown) restoring `+18` body heat instantly. |
| **`S`** | Stop Movement | Immediately cancels the active click-to-move destination. |
| **`I` / `Tab`** | Inventory *(Phase 1)* | Pre-registered in `ActionBindingRegistry` for upcoming inventory UI & tutorials. |
| **`B` / `M` / `F`** | Build / Map / Interact | Pre-registered in `ActionBindingRegistry` for upcoming Phases 1–3 & tutorials. |
| **Scroll Wheel** | Zoom | Adjusts camera zoom (`0.8×–1.25×`) at fixed `58°` pitch (no camera rotation). |

### Scripts
```bash
npm run dev          # Run authoritative server + Vite client concurrently
npm run dev:server   # Run only the Colyseus server (tsx watch)
npm run dev:client   # Run only the Vite client
npm test             # Run shared body-heat & movement unit tests (Vitest)
npm run build        # Build shared, server, and static client export
npm run typecheck    # TypeScript check across all workspaces
```

---

## Static Build & External Server Configuration (itch.io HTML5 ZIP)

To build a standalone static HTML5 client pointed at an external TLS-backed Colyseus server:

```bash
npm run build --workspace=@cold-front/shared
VITE_SERVER_URL=wss://your-colyseus-host npm run build --workspace=@cold-front/client
```

Package the contents of `packages/client/dist/` directly at the root of a single `.zip` (so `index.html` is at the top level of the archive).

You can also override the server endpoint at runtime without rebuilding via query string:

```text
?server=wss://your-colyseus-host
```

On the server side, set `PORT` (default `2567`) and `CORS_ORIGINS` (e.g., `https://html-classic.itch.zone,https://itch.io` or `*` during development).

---

## Project Documentation

- [`docs/PHASES.md`](docs/PHASES.md) — Jan 1–28, 2027 build schedule, acceptance tests, and cut lines
- [`docs/TECH.md`](docs/TECH.md) — Networking, persistence, bots, hosting costs, itch.io packaging, and open design audit risks
- [`CHANGELOG.md`](CHANGELOG.md) — Release history and submitted build artifact checksums
- [`AI_DISCLOSURE.md`](AI_DISCLOSURE.md) — Jam AI disclosure log and submission summary

# AI Disclosure — Cold Front

Running compliance log of every AI model and tool used to build **Cold Front** for **Asmongold's AI Game Jam 2027** (dev window: Jan 1–28, 2027).

---

## Public Summary (itch.io Submission Copy — Max 1,500 Characters, No Links)

> Keep the text inside the block below strictly under 1,500 characters and free of any URLs or links so it can be pasted directly into the jam submission form.

```text
Cold Front is developed with AI assistance across design documentation, programming, and debugging, with all gameplay, architecture, and creative direction overseen by Zackariah Grogan.

Design & Writing: Grok Bot assisted with initial world design research, scope planning, and the Item & Systems Compendium on Jan 1, 2027.

Code & Debugging: A Grok Build cloud agent running Claude Opus 5.6 was started on Jan 1, 2027 and cancelled a few minutes later to manage cost, with no code merged. A Grok Build cloud agent running Gemini Neon implemented the TypeScript monorepo, authoritative Colyseus server with JSON persistence, Three.js top-down client, shared Phase 1-4 simulation (4-zone glacier world, survival triad, inventory/crafting, 2 m grid base building, enclosed heated rooms, Claim Stake, weapons/armor/raiding, Valley Map notes, Polar Bear/Ice Stalker/Snowhare mobs, Shard AI Storyteller, parties, autonomous bots, tutorial, and Local Preview), 48 unit tests, and design/roadmap documentation on Jan 1, 2027.

Art, 3D Models, Audio, Cover & Trailer: No AI-generated art, 3D models, textures, animations, audio, cover art, or trailer assets have been used yet. The current playable build uses only programmatic Three.js geometric primitives and flat colors. This summary will be updated before submission whenever new AI tools or assets are introduced.
```

---

## Detailed AI Usage Log

Categories tracked per jam rules: `code`, `debugging`, `art`, `audio`, `writing`, `cover`, `trailer`.

| Date (2027) | AI Model / Tool | Category | What It Was Used For | Repo Paths / Scope | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2027-01-01 | **Grok Bot** (Zack's AI assistant) | `writing` | Game design research, persistent-world hybrid design spec, scope & cut-line analysis, and Item & Systems Compendium (weapons, food, building materials, armor, mobs, environment, Claim Stake). | Design source specs distilled into `docs/PHASES.md`, `docs/TECH.md`, `README.md` | Starting tuning values authored as playtest baselines. |
| 2027-01-01 | **Claude Opus 5.6** (via Grok Build cloud agent) | `code`, `writing` | Initial kickoff run started on this repository and cancelled a few minutes in to save cost. | None (no branch or commits merged) | Recorded for full transparency. |
| 2027-01-01 | **Gemini Neon** (via Grok Build cloud agent) | `code`, `debugging`, `writing` | Monorepo kickoff scaffold (`shared`, `server`, `client`), authoritative Colyseus server & Three.js placeholder-graphics prototype, shared heat/movement logic and Vitest unit tests, build & live multiplayer verification, plus `docs/PHASES.md`, `docs/TECH.md`, `CHANGELOG.md`, `AI_DISCLOSURE.md`, and `README.md`. | `package.json`, `tsconfig.base.json`, `packages/shared/**`, `packages/server/**`, `packages/client/**`, `docs/PHASES.md`, `docs/TECH.md`, `CHANGELOG.md`, `AI_DISCLOSURE.md`, `README.md` | Placeholder geometric primitives & flat colors only; no AI art or audio generated. |
| 2027-01-01 | **Gemini Neon** (via Grok Build cloud agent) | `code`, `debugging`, `writing` | Replaced WASD with League-style right-click click-to-move, left-click server-validated melee swings with placeholder HP & hit feedback, data-driven Q/W/E/R + UI key binding layer (`ActionBindingRegistry`), 58° camera tilt, static-host Local Preview with 2 roaming bots, and 15 new unit tests (`combat.test.ts`, `bindings.test.ts`, `heat.test.ts`). | `packages/shared/src/**`, `packages/server/src/**`, `packages/client/**`, `vercel.json`, `docs/TECH.md`, `README.md`, `CHANGELOG.md`, `AI_DISCLOSURE.md` | Placeholder geometric primitives & flat colors only; verified across both live 2-client multiplayer and offline preview. |
| 2027-01-01 | **Gemini Neon** (via Grok Build cloud agent) | `code`, `debugging`, `writing` | Added frozen design docs (`WORLD_SPEC.md`, `COMPENDIUM.md`, `JAM_RULES.md`), `FEATURES.md`, `ROADMAP.md`, `DECISIONS.md`; built full Phases 1–4 gameplay across `@cold-front/shared` (`world.ts`, `survival.ts`, `items.ts`, `building.ts`, `mobs.ts`, `storyteller.ts`, `simulation.ts`), Colyseus server + atomic JSON persistence (`persistence.ts`), and Three.js placeholder client + `I`/`B`/`M`/`F` modals, skippable tutorial, Dawn Summary, and Local Preview parity (48 passing Vitest unit tests). | `docs/**`, `packages/shared/src/**`, `packages/server/src/**`, `packages/client/**`, `CHANGELOG.md`, `AI_DISCLOSURE.md` | Placeholder geometric primitives only; verified green typecheck, 48 unit tests, and production build. |

---

## Current Non-AI / Placeholder Status

- **Art & 3D Models:** None generated yet. All visuals are hand-coded Three.js primitive geometries (`PlaneGeometry`, `BoxGeometry`, `CapsuleGeometry`, `CylinderGeometry`, `RingGeometry`, `CircleGeometry`) with flat solid colors.
- **Audio:** None generated or added yet.
- **Cover Art & Trailer:** None generated or added yet.
- **Third-Party Assets:** None added yet (standard open-source runtime libraries only: Three.js, Colyseus, Vite, Express, TypeScript, Vitest).

---

## Template for Future Entries

Copy and append a row to the **Detailed AI Usage Log** table above whenever a new AI model, tool, or asset workflow is used, and update the **Public Summary** (staying ≤ 1,500 characters with no links):

```markdown
| YYYY-MM-DD | **Model / Tool Name** (platform/version) | `code` / `debugging` / `art` / `audio` / `writing` / `cover` / `trailer` | Concise description of what was generated, edited, or debugged. | Exact file paths or folders in repo | Human edits, Blender cleanup, verification, or third-party credits. |
```

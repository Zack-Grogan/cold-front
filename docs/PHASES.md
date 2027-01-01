# Cold Front — Phased Build Plan (Jan 1–28, 2027)

Entry for **Asmongold's AI Game Jam 2027** (dev window: **Jan 1–28, 2027**, submission deadline **Jan 28, 2027, 9:59 PM PT**).  
Design source of truth: [`docs/design/WORLD_SPEC.md`](design/WORLD_SPEC.md) and [`docs/design/COMPENDIUM.md`](design/COMPENDIUM.md). See [`docs/ROADMAP.md`](ROADMAP.md), [`docs/FEATURES.md`](FEATURES.md), and [`docs/DECISIONS.md`](DECISIONS.md) for the endgame timeline, itemized feature IDs, and design audit defaults.

> **Core rule:** Build all core survival, multiplayer, building, combat, mob, and storyteller systems with **placeholder primitive graphics first** (boxes, capsules, cylinders, planes, flat colors). Spend the early budget strictly on gameplay feel, networking, and persistence. Stylized 3D art, animation, audio, and trailer work happen only after the core loop is playable and verified.

---

## Phase Overview

| Phase | Dates (2027) | Focus | Graphics Tier |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Jan 1–2 | Kickoff scaffold & first playable multiplayer slice | Primitives only |
| **Phase 1** | Jan 3–7 | Procedural glacier terrain, core survival triad, wrap, guest persistence & shard overflow | Primitives only |
| **Phase 2** | Jan 8–12 | Grid base building, 4 materials, enclosed-room heat, Claim Stake & stashes | Primitives only |
| **Phase 3** | Jan 13–16 | Lethal & non-lethal PvP, armor tradeoffs, base raiding & optional Discord login | Primitives only |
| **Phase 4** | Jan 17–21 | Mobs (Polar Bear, Ice Stalker, Snowhare), parties, Shard Storyteller, bots & onboarding | Primitives only |
| **Phase 5** | Jan 22–25 | Stylized low-poly 3D art, rigs, animations & readability (**Model Freeze: Jan 25**) | Low-poly 3D |
| **Phase 6** | Jan 25–26 | Spatial audio, weather atmosphere, game feel & balance tuning | Final polish |
| **Phase 7** | Jan 27–28 | Load testing, itch.io HTML5 ZIP packaging, 55 s trailer & jam submission | Release candidate |

---

## Phase 0: Kickoff Scaffold & First Playable Slice (Jan 1–2, 2027)

### Goals
- Stand up the TypeScript monorepo (`shared`, `server`, `client`) with a reproducible local dev workflow.
- Prove authoritative Colyseus networking + Three.js ~70° top-down rendering + server-owned body heat.
- Lock down architecture, phased schedule, changelog, and jam AI disclosure logs.

### Deliverables
- npm workspaces monorepo (`packages/shared`, `packages/server`, `packages/client`).
- Shared pure simulation helpers (`stepBodyHeat`, `stepPlayerMovement`) with Vitest unit tests.
- Colyseus authoritative room (`cold_front`) with 20 Hz simulation tick and `@colyseus/schema` state sync.
- Three.js browser client: ~70° top-down camera, flat snow-plane world, WASD movement, colored player capsules, placeholder cylinder fire with warm-radius ring, Body Heat HUD, guest join without login, and clear offline/server-down message.
- `docs/PHASES.md`, `docs/TECH.md`, `CHANGELOG.md`, `AI_DISCLOSURE.md`, `README.md`.

### Acceptance Tests
- `npm run build`, `npm run typecheck`, and `npm test` all exit `0`.
- Server starts locally and exposes `GET /health`.
- Two browser clients connect simultaneously, render each other as colored capsules, see live WASD movement, and observe body heat draining away from fire and recovering inside the fire ring.
- `packages/client/dist` builds as a relative-path static export (`base: "./"`) suitable for an itch.io HTML5 ZIP.

### Cut Lines
- None — this is the non-negotiable vertical foundation.

---

## Phase 1: Core Survival Loop, Terrain & Guest Persistence (Jan 3–7, 2027)

### Goals
- Turn the flat snow plane into a seeded procedural glacier valley with the full survival triad and portable shelter.
- Establish persistent world snapshots, guest browser tokens, and automatic shard overflow.
- Resolve the open design audit questions documented in `docs/TECH.md`.

### Deliverables
- **Procedural glacier world** (seeded heightmap + 4 zones): pine timberline, frozen valley, glacier shelf, and frozen river/coast (thin ice + meltwater leads).
- **Survival triad** (server-authoritative):
  - Body heat (`0–100`), wetness (`0–100`), hunger/calories (`0–100`).
  - Wetness cold-loss multiplier, sprint sweat, calorie threshold penalties (<20 halves fire warming & locks sprint; 0 drains heat even by fire), huddling (`-12%` heat loss per neighbor, up to 3).
- **Carried Wrap**: wear as cloak (`~30%` heat-loss reduction) or pitch in 4 s as directional windbreak (`~50%` reduction for up to 2 players); anyone can snatch an unattended pitched wrap in 2 s.
- **Fire & Food basics**: Fire Starter (3 s light, fails if tinder >50 wetness), Campfire (90 s/wood, douseable), Cooking Pot / Pine Tea, foraging pine needles & lichen, raw/cooked food spoilage timers.
- **Persistence & Shards**: SQLite (or Postgres) periodic shard snapshots every 30–60 s with previous-snapshot backup; guest token persistence in `localStorage`; shard cap 24–32 with automatic overflow shard spawning and shard invite codes.
- **Design audit resolution**: finalize decisions on Claim Stake 30-min Unbound rule, snares/footprints launch scope, missing shield/bandaging references, and map notes persistence on death.

### Acceptance Tests
- Restarting the server restores the world seed, active campfires, and a returning guest's position and survival stats via their browser token.
- Stepping through thin ice into meltwater spikes wetness to `100` and accelerates heat loss until dried near fire.
- Player B can steal Player A's unattended pitched Carried Wrap within 2 s.
- Connecting beyond a shard's configured cap spawns a second shard automatically.

### Cut Lines
- **Cut first if behind:** ice-hole fishing (`Fishing Line` / `Ice-Hole Fish`), dynamic snow footprints (unless promoted in the Phase 1 audit decision), detailed slope-slip physics on glacier ledges.

---

## Phase 2: Grid Base Building, Enclosed Rooms & Claim Stake (Jan 8–12, 2027)

### Goals
- Ship grid-snapped base building where architecture directly drives survival (heat trapping, dry storage) and PvP (raiding, stealth).

### Deliverables
- **2 m × 2 m tile grid** anchored within 16 m of a free **Claim Stake** (1 active stake per player per shard).
- **4 building materials** with distinct durability, insulation, and weather/fire rules: Snow Bricks (80 HP, melts near fire), Ice Blocks (160 HP, lets faint firelight glow through), Wood (180 HP wall / 140 HP door, axes deal 2× damage), Stone (360 HP, weatherproof, heavy/slow to haul).
- **Building pieces**: walls, lockable doors, roofs (load-bearing check: ≥2 supporting walls; destroying supports collapses unsupported roof tiles).
- **Enclosed-room heat algorithm**: flood-fill / room enclosure check (100% walled + closed door + roofed) traps Hearth heat (`+20 °C`); breaching a wall or door instantly drops indoor temperature to ambient.
- **Base stations**: Hearth/Stove (burns 1 wood / 180 s, survives blizzards, vents smoke column), Storage Crate (12 slots, raidable), Dry Storage Rack (6 slots, 0 wetness, dries wet gear at `4/s`, cures meat to Jerky).
- **Stealth building & Claim Stake rules**: Hidden Entrances, Snow Codes (buried 4-slot stashes + 6 surface markers + Ice Probe/Shovel sweeping), 5-day abandonment decay, and Guest Reclaiming flow (updated per Phase 1 audit decision).

### Acceptance Tests
- Building a 100% enclosed hut with a lit Hearth warms occupants indoors during a cold night; breaking one wall or opening/destroying the door immediately drops room heat.
- Placing a Wet Fur Parka on an indoor Dry Storage Rack reduces its wetness to `0`.
- Destroying supporting walls collapses unsupported roof tiles immediately.
- All placed structures, Claim Stakes, and container inventories survive a server snapshot + full process restart.

### Cut Lines
- **Cut first if behind:** Reinforced Storage Crate tier (300 HP), Snow Code surface marker variations (keep 1 stash type), Hidden Entrances (keep standard lockable doors).

---

## Phase 3: Lethal & Non-Lethal PvP, Armor & Optional Login (Jan 13–16, 2027)

### Goals
- Make combat readable, physical, and tied to temperature/wetness, and add optional account saving without violating the no-login jam rule.

### Deliverables
- **Lethal weapons** (all server-authoritative with clear ground telegraph arcs/lines):
  - Knife (12 dmg, fast, skins prey), Axe (25 dmg, 2× wood structure damage, breaks frontal blocks), Spear (18 melee / 20 thrown retrievable, probes snow), Bow (22 dmg, 22 m range, 8-arrow cap, wind drift), Ice Pick (16 dmg, armor-piercing, mines ice/salvage), Firebrand (10 dmg + warmth/light, scares predators, extinguished by water/snowballs), Rocks (4 dmg + 0.5 s stagger) & Snowballs (0 dmg + 15 wetness + 1.5 s blur).
- **Non-lethal PvP & Defense**: Shove (into meltwater/ice), knock down, fire-dousing (3 s channel), snatching unattended wraps/dropped spears, block and dodge rolls.
- **Armor & Accessories** (3 slots: Torso, Cloak/Outer, Head/Boots): Fur Parka, Oilskin Cloak, Bearskin Mantle, Insulated Boots, Snow Goggles.
- **Base Raiding**: loud Axe/Pick door and crate breaching, loot drops on death, glacier-edge respawn with starter kit.
- **Optional Discord OAuth Login**: "Save progress" available anytime from pause menu; links existing guest character, Claim Stake, base, party, and inventory to the Discord user ID without interrupting play; handles same-shard character conflict resolution.
- **Map Notes (M key)**: up to 20 private 60-character pins per shard (death behavior finalized in Phase 1).

### Acceptance Tests
- Shoving a rival into meltwater sets wetness to `100` and extinguishes a held Firebrand.
- Axe swings break a wooden door and expose the interior room to ambient cold; destroying a Storage Crate drops its contents.
- An unsaved guest can link a Discord account mid-session, reload in a clean browser/incognito window, sign in, and resume on their home shard with their character and Claim Stake intact.
- Reviewers can still play completely as guests without ever seeing a forced login screen.

### Cut Lines
- **Cut first if behind:** Email magic-link login, Throwing Axe, Hide & Bone Vest armor variant, Warning Trap (Bone Rattle), Raid Horn, Snare & Bear Trap (if not promoted in Phase 1).

---

## Phase 4: Mobs, Parties, Shard Storyteller, Bots & Onboarding (Jan 17–21, 2027)

### Goals
- Bring the world alive for solo judges and full shards alike via wildlife, parties, dynamic weather/events, autonomous survivor bots, and a crisp opening experience.

### Deliverables
- **NPC Mobs** (server-side AI):
  - **Polar Bear** (180 HP, 32 bite + knockback, drawn 45 m by cooking meat/blood, retreats after 2 Firebrand hits, drops Bear Meat, Pelt, Bear Fat).
  - **Ice Stalker** (220 HP, 28 claw + 15 chill, hunts only in whiteouts/deep night, avoids indoor Hearths/bright fires, retreats at dawn, drops Frost Core + Bone).
  - **Snowhare** (15 HP, flees within 10 m, drops Snowhare Meat + Hide).
- **Parties (2–6 players)**: invite/join, shared Claim Stake door locks & storage permissions, party rally pings, revive markers (betrayal remains possible).
- **Shard AI Storyteller**: tracks Shard Heat (active players + huts + stored loot), alternates pressure and quiet windows, drives 6–8 event types (afternoon mild window, wind squalls, whiteout blizzard, hungry bear hunt, Ice Stalker night hunt, glacier salvage supply drop, Snowhare burst), and lowers event pressure on offline bases.
- **Autonomous Survivor Bots**: fill every shard up to 12 minimum active survivors (scavenging, lighting fires, building basic shelters, light raiding/combat); never commanded by players; gracefully despawn/yield a slot when a returning human joins a full home shard.
- **Onboarding & First-Night Arc**:
  - 1–3 minute skippable tutorial (Skip button visible from second 0; teaches move/sprint/dodge/attack/interact, HUD/map, gather/craft/wrap/build/fight).
  - First-night open survival arc: starts in afternoon, light non-blocking goals (shelter, food/fuel, survive until dawn), 15–18 min pacing with one blizzard + one monster threat, dawn summary screen (`Continue` or `Log off`).

### Acceptance Tests
- A solo player (reviewer) joining an empty shard sees autonomous survivor bots (total ≥ 12), encounters wildlife, experiences a Storyteller blizzard + Ice Stalker threat, and reaches the dawn summary in ~15–18 minutes.
- Party members can open each other's locked doors and Dry Storage Racks; non-party players cannot.
- Clicking Skip at second 0 of the tutorial drops the player immediately into open survival on a shard.
- Early load test passes with 16 and 32 concurrent simulated clients (humans + bots) without simulation tick drift > 15 ms.

### Cut Lines
- **Cut first if behind:** Arctic Wolf pack mob; dedicated tutorial practice island (fall back to non-blocking open-world tutorial prompts); email login if still unfinished; Ice Stalker custom model (reuse scaled dark humanoid).

---

## Phase 5: Stylized 3D Art, Rigging & Visual Readability (Jan 22–25, 2027)

> **Hard Freeze:** Freeze all new 3D models and rigs at end of day **Jan 25, 2027** (3 days before deadline).

### Goals
- Replace primitive placeholders with a cohesive, stylized low-poly 3D presentation optimized for top-down readability and browser performance.

### Deliverables
- **Characters**: 1 stylized low-poly humanoid base (3,000–6,000 tris, cleaned in Blender, auto-rigged with ~12–14 shared clips: idle, walk, sprint, crouch, swing, throw, bow draw, gather, interact, shove, dodge, shiver, down); parties/armor distinguished by coat color, scarf, mantle/parka mesh swaps, and hand-attached weapons scaled 20–30% larger.
- **Mobs**: Polar Bear quadruped rig (verified in Blender for shoulder/hip weights) and Ice Stalker tall humanoid rig.
- **Environment & Building Kit**: modular low-poly wall, door, roof, Hearth, Storage Crate, Dry Storage Rack, Claim Stake, Carried Wrap (worn + pitched), instanced pines and glacier ice ridges (100–1,000 tris each), unified blue-white / warm-orange palette with flat shading.
- **Readability & Atmosphere**:
  - Camera-occluder fade-out on tree canopies and hut roofs between camera and player.
  - Whiteout fog shrinking clear ground visibility to ~8 m (~11 m with Snow Goggles).
  - Warm orange firelight glowing past fog edges + wind-drifted smoke plumes.
  - Color-and-shape HUD/status markers for colorblind readability.
- Update `AI_DISCLOSURE.md` with every 3D/rigging tool used and exact asset paths.

### Acceptance Tests
- 60 fps on integrated/mid-range laptop GPU in Chrome/Firefox with 16+ survivors, instanced pines, snow particles, and whiteout fog active.
- Weapons and armor silhouettes are distinguishable at default ~70° camera zoom (`1.0×`).
- Walking inside a roofed hut fades the roof cleanly so interior Hearth and crates remain legible.
- Total uncompressed art assets stay well below itch.io ZIP limits (target < 80 MiB total ZIP).

### Cut Lines
- **Cut first if behind:** Extra biome props, decorative cosmetics, unique Snowhare rig (simple hop animation), unique Ice Stalker mesh (scaled dark humanoid + glowing eyes/frost particles).

---

## Phase 6: Audio, Game Feel & Balance Tuning (Jan 25–26, 2027)

### Goals
- Layer spatial audio and tactile feedback so weather, fire, stealth, and raids read through sound as well as sight.

### Deliverables
- Spatial Web Audio / Three.js `AudioListener` soundscape: ambient arctic wind ramping up during squalls/blizzards, fire crackle, footsteps on snow, thin-ice creaking and water splash, Axe/Pick harvesting and loud door-breaching, weapon swings/impacts, Polar Bear roars, Ice Stalker frost cues, HUD alerts.
- Combat & survival polish: subtle screen shake on heavy hits/roof collapse, shiver visual cue, clear telegraph timings, snow particle intensity tied to weather state.
- Full playtest tuning pass on heat drain, calorie drain, weapon TTK, and Storyteller pacing.
- Log any AI-assisted audio tools in `AI_DISCLOSURE.md`.

### Acceptance Tests
- Door-breaching and bear roars are audibly distinguishable from ambient blizzard wind.
- Mute toggle and volume sliders work cleanly from the HUD/pause menu, and browser autoplay restrictions resume audio cleanly on first click/keypress.

### Cut Lines
- **Cut first if behind:** Dynamic music layers (ship crisp wind/fire/SFX soundscape only), per-material footstep variants.

---

## Phase 7: Stability, Packaging, Trailer & Submission (Jan 27–28, 2027)

### Goals
- Prove production stability under full-shard load, package the standalone itch.io HTML5 ZIP, cut the trailer, and submit cleanly with full compliance.

### Deliverables
- **Stability & Load QA**:
  - Headless-bot load test at 32 players + shard overflow to Shard #2 + mid-session server restart verifying persistence snapshot recovery.
  - End-to-end verification of guest play (zero login), Discord login across two browsers/devices, Claim Stake reclaiming, and server-offline error UX.
- **itch.io HTML5 Packaging**:
  - Production static build (`VITE_SERVER_URL=wss://<prod-host> npm run build`) packaged into ONE standalone `.zip` (verify: ≤ 512 MiB compressed, ≤ 2 GiB unpacked, ≤ 512 MiB/file, ≤ 10,000 files, zero nested archives).
  - Record ZIP size and `sha256sum` in `CHANGELOG.md`.
  - Verify live CORS + `wss://` handshake directly from itch.io iframe embed (`*.itch.zone`).
- **Trailer & Storefront**:
  - 55-second trailer with ≥ 35 seconds of unedited real gameplay.
  - Cover art / screenshots, itch.io entry instructions (server setup, availability, players needed — 1 player works with bots), and finalized `AI_DISCLOSURE.md` public summary (≤ 1,500 chars, zero links).

### Acceptance Tests
- Reviewer smoke test in a fresh private browser window on itch.io: game loads with zero login, joins a live shard within 5 seconds, plays smoothly, and displays a clear recovery message when the test server is stopped.
- All jam rules verified: standalone ZIP within limits, public AI disclosure complete and ≤ 1,500 chars with no links, all game-specific code/assets new for Jan 1–28, 2027.

---

## Protected Core vs. Post-Jam Roadmap

- **Protected for launch (do not cut):** Instant guest play, optional Discord login, Claim Stake & guest reclaiming, skippable tutorial, first-night dawn arc, enclosed-room heating, Carried Wrap, lethal + non-lethal PvP, Polar Bear + Ice Stalker, Shard Storyteller, autonomous bots to 12 minimum, persistent 24–32 player shards with auto-overflow.
- **Deferred to post-jam:** Battle Royale mode, Creative mode, passkey login, swimming physics & water animals (walrus/seals), spatial-zoned 100+ / four-digit player shards.

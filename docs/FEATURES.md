# Cold Front — Master Feature Catalog (`docs/FEATURES.md`)

Complete itemized breakdown of every system, weapon, food, building block, armor, equipment, mob, infrastructure, and post-jam feature from [`docs/design/WORLD_SPEC.md`](design/WORLD_SPEC.md) and [`docs/design/COMPENDIUM.md`](design/COMPENDIUM.md).

**Hard Design Rule:** The player **IS** their single survivor character. No colony management, NPC work queues, job assignments, or schedules. Autonomous bots act independently and are never commanded by players.

Every implementation file carries a header tag matching the stable ID below (e.g. `// [BLD-03] Dry Storage: ...`).

---

## Status Legend

- `done` — Implemented, server-authoritative (and mirrored in Local Preview), tested.
- `partial` — Core slice or placeholder implemented; remaining depth or polish arrives in a later phase.
- `todo` — Not yet built.
- `deferred` — Explicitly after the jam (post-Jan 28, 2027).
- `excluded` — Referenced in prose only, never defined in spec (see [`docs/DECISIONS.md`](DECISIONS.md)).

---

## 1. Controls, Camera & Presentation

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `CTL-01` | League-style right-click click-to-move (hold-to-steer, cyan marker, context menu suppressed, `S` stop) | Phase 0 | Launch | `done` | `packages/shared/src/movement.ts`, `packages/shared/src/simulation.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/main.ts`, `packages/client/src/scene.ts` |
| `CTL-02` | Left-click frontal melee swing / ranged fire toward cursor (range, arc, cooldown, hit flash, damage numbers) | Phase 0 / 3 | Launch | `done` | `packages/shared/src/combat.ts`, `packages/shared/src/simulation.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/main.ts`, `packages/client/src/scene.ts` |
| `CTL-03` | Data-driven key & action binding layer (`ActionBindingRegistry`: QWER, S, F, B, I/Tab, M, rebindable) | Phase 0 | Launch | `done` | `packages/shared/src/bindings.ts`, `packages/shared/src/bindings.test.ts`, `packages/client/src/main.ts`, `packages/client/src/hud.ts` |
| `CTL-04` | QWER action bar on HUD with live cooldown sweeps & click-to-cast | Phase 0 | Launch | `done` | `packages/client/src/hud.ts`, `packages/client/index.html`, `packages/client/src/style.css` |
| `CAM-01` | Fixed ~58° League-style follow camera (`0.8×–1.25×` zoom, no rotation) | Phase 0 | Launch | `done` | `packages/shared/src/constants.ts`, `packages/client/src/scene.ts` |
| `CAM-02` | Hut roof occlusion fade-out when inside or near roofed structures | Phase 2 | Launch | `done` | `packages/client/src/scene.ts` |

---

## 2. Core Survival, World & Environment

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `SYS-HEAT-01` | Body heat (`0–100`) draining in cold and recovering near fires/hearths, linked to wetness, hunger, huddling & weather | Phase 1 | Launch | `done` | `packages/shared/src/heat.ts`, `packages/shared/src/survival.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |
| `SYS-WET-01` | Wetness (`0–100`): multiplies cold loss, sprint sweat, meltwater soak (`100`), fire drying (`3/s`) | Phase 1 | Launch | `done` | `packages/shared/src/survival.ts`, `packages/shared/src/survival.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |
| `SYS-HUNGER-01` | Hunger / calories (`0–100`, start `70`, drain ~1/12 s, `<20` halves warming & locks sprint, `0` drains heat by fire, spoilage) | Phase 1 | Launch | `done` | `packages/shared/src/survival.ts`, `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |
| `SYS-HUDDLE-01` | Proximity huddling (`-12%` heat loss per nearby survivor, up to 3 neighbors) | Phase 1 | Launch | `done` | `packages/shared/src/survival.ts`, `packages/shared/src/survival.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |
| `SYS-WORLD-01` | Seeded procedural 4-zone glacier valley (pine timberline, frozen valley, glacier shelf, frozen river) + resource nodes | Phase 1 | Launch | `done` | `packages/shared/src/world.ts`, `packages/shared/src/world.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `SYS-WATER-01` | Thin ice (`1.5 s` creak -> break) & open meltwater leads (`100` wetness + `4 heat/s` drain) | Phase 1 | Launch | `done` | `packages/shared/src/world.ts`, `packages/shared/src/survival.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `SYS-FIRE-01` | Campfires (`4.5 m` warmth, `90 s/wood`, requires dry tinder & `<50` wetness, refuelable, douseable, cooking) | Phase 1 | Launch | `done` | `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts`, `packages/client/src/hud.ts` |
| `SYS-INV-01` | Survivor inventory (`I` / `Tab`), resource gathering (`F`), item consumption & crafting | Phase 1 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/items.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |
| `SYS-WEATHER-01` | Day/night cycle (`-5 °C` afternoon to `-25 °C` night), `40 s` wind squalls, whiteout fog (`8 m` / `11 m` w/ Snow Goggles) | Phase 4 | Launch | `done` | `packages/shared/src/storyteller.ts`, `packages/shared/src/storyteller.test.ts`, `packages/client/src/scene.ts`, `packages/client/src/hud.ts` |
| `SYS-TRACK-01` | Dynamic snow footprints (~60 s trail, faster fade in heavy snow) | Phase 1 | Launch *(cut-line)* | `todo` | *(deferred on cut-line per `DECISIONS.md` #2)* |
| `SYS-MAP-01` | Valley Map (`M`) & private Map Notes (up to 20 pins × 60 chars, persist across death per `DECISIONS.md` #10) | Phase 3 | Launch | `done` | `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |

---

## 3. Weapons & PvP Combat

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WPN-01` | Knife (`12 dmg`, `0.45 s`, starter / `1 stone + 1 wood`, skins prey) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `WPN-02` | Axe (`25 dmg`, `1.1 s`, `2×` wood structure damage, harvests timber, `2 stone + 2 wood + 1 hide`) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `WPN-03` | Spear (`18 melee @ 2.8 m`, probes buried Snow Code stashes, `2 wood + 1 stone + 1 cord`) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `WPN-04` | Bow (`22 dmg`, `22 m` range, `0.9 s` cooldown, `8`-arrow cap, wind drift, `3 wood + 2 cord`) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `WPN-05` | Ice Pick (`16 dmg`, `0.65 s`, ignores `40%` armor, mines ice/stone `1.75×`, `2 salvage + 1 wood`) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `WPN-06` | Firebrand / Torch (`10 dmg`, held warmth offset, scares Polar Bears on 2 hits, extinguished by water/snowballs) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/mobs.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `WPN-07` | Throwing Axe (`22 dmg`, `10 m`, `0.6 s`, retrievable) | Phase 3 | Cut-line | `todo` | *(cut-line per Compendium)* |
| `WPN-08` | Rocks & Snowballs (`12 m`; Rock `4 dmg + 0.5 s stagger`, Snowball `+15 wetness`, extinguishes Firebrand) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `PVP-01` | Non-lethal Shove (`Q`, frontal knockback `3.2 m`; pushes into meltwater for instant `100` wetness) | Phase 0 / 3 | Launch | `done` | `packages/shared/src/combat.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/main.ts` |
| `PVP-02` | Melee Block / Weapon Parry & Dodge | Phase 3 | Launch | `partial` | *(stagger & dodge positioning via click-to-move / `W` Sprint implemented; dedicated parry stance queued for polish)* |
| `PVP-03` | Fire Dousing (`F` on rival campfires extinguishes them) | Phase 3 | Launch | `done` | `packages/shared/src/simulation.ts` |
| `PVP-04` | Snatching unattended pitched wraps (`F` steals pitched wrap per `DECISIONS.md` #9) | Phase 1 / 3 | Launch | `done` | `packages/shared/src/simulation.ts`, `packages/shared/src/simulation.test.ts` |
| `PVP-05` | Base Raiding (door/wall/crate damage, `2×` Axe wood bonus, roof collapse on support breach, crate loot drop, valley-edge respawn w/ starter kit) | Phase 2 / 3 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/simulation.ts`, `packages/shared/src/simulation.test.ts` |

---

## 4. Food & Consumables

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `FOD-01` | Raw & Cooked Bear Meat (Raw `+18 cal`; Cooked `+45 cal + 12 warmth`, cooking near fire attracts bears) | Phase 1 / 4 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/mobs.ts`, `packages/shared/src/simulation.ts` |
| `FOD-02` | Raw & Cooked Snowhare Meat (Raw `+10 cal`; Cooked `+26 cal + 6 warmth`) | Phase 1 / 4 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/mobs.ts`, `packages/shared/src/simulation.ts` |
| `FOD-03` | Ice-Hole Fish (`12 s` fishing channel; Raw `+12 cal`, Cooked `+30 cal + 8 warmth`) | Phase 1 | Cut-line | `todo` | *(cut-line per Compendium & Week 1)* |
| `FOD-04` | Foraged Pine Needles & Pine Tea (`+8 cal` raw; Tea `+14 cal + 18 warmth`) | Phase 1 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/items.test.ts`, `packages/shared/src/simulation.ts` |
| `FOD-05` | Scavenged Ration Tins (`+35 cal`, never spoils, glacier salvage / supply drops) | Phase 1 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `FOD-06` | Rendered Bear Fat (`+25 cal`, crafts Oilskin) & Dried Jerky (`+35 cal`, `3×` shelf life via Dry Rack) | Phase 2 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/building.ts`, `packages/shared/src/building.test.ts` |

---

## 5. Building Materials, Structures & Claim Stake

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `MAT-01` | Snow Bricks (`80 HP`, igloos/low walls/stashes, melts within 1 tile of Hearth per `DECISIONS.md` #4) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/building.test.ts`, `packages/client/src/scene.ts` |
| `MAT-02` | Ice Blocks (`160 HP`, translucent walls/roofs, melts within 1 tile of Hearth per `DECISIONS.md` #4) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/client/src/scene.ts` |
| `MAT-03` | Wood / Timber (`180 HP` wall / `140 HP` door, huts/crates/dry racks/fuel, `2×` Axe damage) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `MAT-04` | Stone (`360 HP`, reinforced walls & Hearths, weather/fire-immune) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/client/src/scene.ts` |
| `BLD-01` | `2 m × 2 m` Grid Snapping, Build Menu (`B`), 3D Ghost Preview, Walls/Doors/Roofs & Structural Integrity (roof ≥2 walls, collapse on breach) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/building.test.ts`, `packages/client/src/scene.ts`, `packages/client/src/hud.ts` |
| `BLD-02` | Enclosed-Room Heated Check (100% walled + closed door + roofed traps Hearth heat; breach lets cold in) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/building.test.ts`, `packages/shared/src/simulation.ts` |
| `BLD-03` | Dry Storage Rack (`4 wood + 2 hide`, dries wet gear via `F`, cures cooked meat to Dried Jerky) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/building.test.ts`, `packages/shared/src/simulation.ts` |
| `BLD-04` | Storage Crate (`4 wood`, `120 HP`, `12` slots, raidable) & Reinforced Crate *(cut-line)* | Phase 2 | Launch *(Reinf. cut-line)* | `done` | `packages/shared/src/building.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `BLD-05` | Hearth / Stove (`6 stone + 2 wood`, `1 wood / 180 s`, heats enclosed room `+20 °C`, blizzard-proof, smoke column) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `BLD-06` | Claim Stake (free anchor, 1/player/shard, `16 m` radius, party permissions, `5`-day decay, `30`-min Unbound guest reclaim per `DECISIONS.md` #1) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/building.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `BLD-07` | Hidden Entrances (disguised snow hatch, owner/party access) | Phase 2 | Launch *(secondary)* | `done` | `packages/shared/src/building.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `BLD-08` | Snow Codes — Buried Stashes (`4` slots under packed snow, `0.33×` spoilage, hidden from strangers until probed by Spear / Ice Probe) | Phase 2 | Launch | `done` | `packages/shared/src/building.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |

---

## 6. Armor, Accessories, Equipment & Traps

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ARM-01` | Fur Parka (`-35%` cold loss dry / `-10%` wet, `10%` cut/bite reduction, Torso slot) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/items.test.ts`, `packages/client/src/hud.ts` |
| `ARM-02` | Oilskin Cloak (`-75%` snow/sweat wetness, `-30%` meltwater soak, `+10%` cold, Outer slot) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/survival.ts` |
| `ARM-03` | Hide & Bone Vest (`30%` melee/arrow reduction, `+5%` cold, `-8%` move speed) | Phase 3 | Cut-line | `todo` | *(cut-line per Compendium & Week 2)* |
| `ARM-04` | Bearskin Mantle (`-40%` cold loss, `35%` bite / `20%` cut reduction, `-12%` move speed, Outer slot) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `ARM-05` | Insulated Boots (`+8%` snow speed, `+10%` cold, Accessory slot) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `ARM-06` | Snow Goggles (`+3 m` whiteout vision: `8 m -> 11 m`, Accessory slot) | Phase 3 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/items.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `EQP-01` | Carried Wrap (starter cloak `-30%` cold loss via `E`; pitch as windbreak `-50%` cold; stealable via `F`) | Phase 1 | Launch | `done` | `packages/shared/src/survival.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts`, `packages/client/src/hud.ts` |
| `EQP-02` | Fire Starter (starter flint & steel; lights campfire/Hearth, fails if wetness `>= 50`) | Phase 1 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `EQP-03` | Cooking Pot / Snow Melter (`2 salvage metal`, brews Pine Tea & cooks meals) | Phase 1 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `EQP-04` | Ice Probe & Shovel (`2 wood + 1 stone`, faster Snow Brick digging & sweeps hidden Snow Codes) | Phase 2 | Launch | `done` | `packages/shared/src/items.ts`, `packages/shared/src/simulation.ts` |
| `EQP-05` | Fishing Line (`2 cord + 1 bone`, `12 s` channel) | Phase 1 | Cut-line | `todo` | *(cut-line per Compendium)* |
| `EQP-06` | Raid Horn (`90 m` alert when non-party breaches door/crate) | Phase 2 | Cut-line | `todo` | *(cut-line per Compendium)* |
| `EQP-07` | Warning Trap / Bone Rattle (`2 bone + 1 cord`, max 3) | Phase 2 | Cut-line | `todo` | *(cut-line per Compendium & Week 2)* |
| `EQP-08` | Snare & Bear Trap (max 3) | Phase 3 | Cut-line | `todo` | *(cut-line per Compendium & Week 2)* |

---

## 7. Mobs, Storyteller, Bots, Parties, Accounts & Onboarding

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `MOB-01` | Polar Bear (`180 HP`, `32` bite + knockback, drawn `45 m` by cooking/blood, retreats on 2 Firebrand hits, Bear Meat/Pelt/Fat) | Phase 4 | Launch | `done` | `packages/shared/src/mobs.ts`, `packages/shared/src/mobs.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `MOB-02` | Ice Stalker (`220 HP`, `28` claw + `15` chill, hunts whiteouts/night only, avoids Hearths/campfires, Frost Core + Bone) | Phase 4 | Launch | `done` | `packages/shared/src/mobs.ts`, `packages/shared/src/mobs.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `MOB-03` | Snowhare (`15 HP`, flees within `10 m`, drops Snowhare Meat + Hide) | Phase 4 | Launch | `done` | `packages/shared/src/mobs.ts`, `packages/shared/src/mobs.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/scene.ts` |
| `MOB-04` | Arctic Wolf *(cut-line / undefined in World Spec)* | — | Excluded / Cut-line | `excluded` | *(see `DECISIONS.md` #3)* |
| `STY-01` | Shard AI Storyteller (`7` paced events: mild afternoon, hare burst, 40 s squall, supply drop, bear hunt, whiteout blizzard, Ice Stalker; Shard Heat scaling & offline dampening) | Phase 4 | Launch | `done` | `packages/shared/src/storyteller.ts`, `packages/shared/src/storyteller.test.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |
| `BOT-01` | Autonomous Survivor Bots (fill shards to `12` on server / `6` in Local Preview, never player-commanded, yield slots to joining humans) | Phase 4 | Launch | `done` | `packages/shared/src/simulation.ts`, `packages/shared/src/simulation.test.ts`, `packages/server/src/rooms/ColdFrontRoom.ts` |
| `PTY-01` | Parties (`2–6` players: create/join 4-char code, shared Claim Stake door & storage access, Shift+Click party rally pings) | Phase 4 | Launch | `done` | `packages/shared/src/simulation.ts`, `packages/shared/src/simulation.test.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/hud.ts` |
| `ACC-01` | Instant Guest Play via Browser Token (zero login required; warns guests about Unbound stakes) | Phase 0 / 1 | Launch | `done` | `packages/client/src/config.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/shared/src/simulation.ts` |
| `ACC-02` | Optional Discord OAuth Login & one-step guest-to-account linking | Phase 3 | Launch | `partial` | `packages/client/index.html`, `packages/client/src/hud.ts` *(UI hook wired; external Discord OAuth credentials/redirect await Zack's decision per `DECISIONS.md` #11)* |
| `ACC-03` | Email magic-link login | Phase 3 | Cut-line | `todo` | *(first login feature to cut per World Spec)* |
| `NET-01` | Persistent `24–32` player Colyseus shards (`maxClients = 32`, 20 Hz authoritative simulation + 10 Hz viewer snapshots) | Phase 0 / 1 | Launch | `done` | `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/server/src/index.ts`, `packages/client/src/network.ts` |
| `NET-02` | Periodic shard JSON snapshots (`45 s` atomic temp-write + `.bak` backup + restart recovery) | Phase 1 | Launch | `done` | `packages/server/src/persistence.ts`, `packages/server/src/persistence.test.ts`, `packages/server/src/rooms/ColdFrontRoom.ts` |
| `NET-03` | Static itch.io HTML5 ZIP export (`base: "./"`), external `wss://` + CORS, Local Preview fallback | Phase 0 | Launch | `done` | `packages/client/vite.config.ts`, `packages/client/src/config.ts`, `packages/server/src/index.ts`, `vercel.json` |
| `ONB-01` | Skippable interactive Quick-Start Tutorial (Skip button visible from second 0; tracks Move, Swing, Gather `F`, Pack `I`, Build `B`, Map `M`) | Phase 4 | Launch | `done` | `packages/client/index.html`, `packages/client/src/hud.ts`, `packages/client/src/main.ts` |
| `ONB-02` | First-night `16`-min open-survival goal tracker (`Shelter`, `Food & Fire`, `Survive Dawn`) & Dawn Summary modal (`Continue` / `Log off`) | Phase 4 | Launch | `done` | `packages/shared/src/storyteller.ts`, `packages/shared/src/simulation.ts`, `packages/client/src/hud.ts` |

---

## 8. Art, Audio, Submission & Post-Jam

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ART-01` | Stylized low-poly 3D humanoid base rig (~12–14 clips), Polar Bear quadruped rig, Ice Stalker rig, modular building kit & instanced pines/ridges | Phase 5 | Launch *(Model Freeze Jan 25)* | `todo` | *(Placeholder Three.js primitives active; stylized art arrives in Phase 5)* |
| `AUD-01` | Spatial Web Audio soundscape (wind/blizzard, fire crackle, footsteps, ice creak, door breach, bear roar, Stalker cue, mute/volume) | Phase 6 | Launch | `todo` | *(Queued for Phase 6)* |
| `SUB-01` | Headless-bot load testing (`16` & `32` players, overflow, crash-recovery), itch.io HTML5 ZIP (`<= 512 MiB`, SHA-256 logged), 55 s trailer (`>= 35 s` unedited gameplay), final AI disclosure | Phase 7 | Launch | `todo` | *(Queued for Phase 7)* |
| `POST-01` | Battle Royale mode | Post-Jam | After Jam | `deferred` | — |
| `POST-02` | Creative mode | Post-Jam | After Jam | `deferred` | — |
| `POST-03` | Passkey login | Post-Jam | After Jam | `deferred` | — |
| `POST-04` | Underwater swimming & water animals (walrus, seals) | Post-Jam | After Jam | `deferred` | — |
| `POST-05` | Spatial-zoned `100+` / four-digit (`1,000+`) single-world shards | Post-Jam | After Jam | `deferred` | — |

---

## 9. Excluded / Undefined Prose References (Do Not Build)

Listed per [`docs/DECISIONS.md`](DECISIONS.md) so they are tracked without creeping into scope:

| ID | Mentioned Feature | Where Referenced | Status |
| :--- | :--- | :--- | :--- |
| `REF-01` | Shields ("blocked easily by shields", "shield block") | Compendium §1 (Knife, Spear) | `excluded` |
| `REF-02` | Bandaging ("Rocks interrupt Bandaging") | Compendium §1 (Rocks) | `excluded` |
| `REF-03` | Revive markers ("shared doors, shared storage and revive markers") | World Spec wishlist table | `excluded` |
| `MOB-04` | Arctic Wolf (cut-line in Compendium, omitted from World Spec) | Compendium §7 | `excluded` |

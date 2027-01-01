# Cold Front — Master Feature Catalog (`docs/FEATURES.md`)

Complete itemized breakdown of every system, weapon, food, building block, armor, equipment, mob, infrastructure, and post-jam feature from [`docs/design/WORLD_SPEC.md`](design/WORLD_SPEC.md) and [`docs/design/COMPENDIUM.md`](design/COMPENDIUM.md).

**Hard Design Rule:** The player **IS** their single survivor character. No colony management, NPC work queues, job assignments, or schedules. Autonomous bots act independently and are never commanded by players.

Every implementation file carries a header tag matching the stable ID below (e.g. `// [BLD-03] Dry Storage: ...`).

---

## Status Legend

- `done` — Implemented, server-authoritative (and mirrored in Local Preview), tested.
- `partial` — Core slice or placeholder implemented; full spec rules arrive in a later phase.
- `todo` — Not yet built.
- `cut-line` — Candidate to drop first if jam schedule tightens.
- `deferred` — Explicitly after the jam (post-Jan 28, 2027).
- `excluded` — Referenced in prose only, never defined in spec (see [`docs/DECISIONS.md`](DECISIONS.md)).

---

## 1. Controls, Camera & Presentation

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `CTL-01` | League-style right-click click-to-move (hold-to-steer, cyan marker, context menu suppressed, `S` stop) | Phase 0 | Launch | `done` | `packages/shared/src/movement.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/main.ts`, `packages/client/src/scene.ts` |
| `CTL-02` | Left-click frontal melee swing toward cursor (range, arc, cooldown, hit flash, damage numbers) | Phase 0 | Launch | `done` | `packages/shared/src/combat.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/main.ts`, `packages/client/src/scene.ts` |
| `CTL-03` | Data-driven key & action binding layer (`ActionBindingRegistry`: QWER, S, F, B, I/Tab, M, rebindable) | Phase 0 | Launch | `done` | `packages/shared/src/bindings.ts`, `packages/shared/src/bindings.test.ts`, `packages/client/src/main.ts`, `packages/client/src/hud.ts` |
| `CTL-04` | QWER action bar on HUD with live cooldown sweeps & click-to-cast | Phase 0 | Launch | `done` | `packages/client/src/hud.ts`, `packages/client/index.html`, `packages/client/src/style.css` |
| `CAM-01` | Fixed ~58° League-style follow camera (`0.8×–1.25×` zoom, no rotation) | Phase 0 | Launch | `done` | `packages/shared/src/constants.ts`, `packages/client/src/scene.ts` |
| `CAM-02` | Hut roof & tree canopy occlusion fade-out when between camera and player | Phase 2 / 5 | Launch | `todo` | *(planned: `packages/client/src/scene.ts`)* |

---

## 2. Core Survival, World & Environment

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `SYS-HEAT-01` | Body heat (`0–100`) draining in cold and recovering near fires/hearths | Phase 0 / 1 | Launch | `partial` | `packages/shared/src/heat.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/hud.ts` |
| `SYS-WET-01` | Wetness (`0–100`): multiplies cold loss, sprint sweat, meltwater soak (`100`), fire drying (`3/s`) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/survival.ts`)* |
| `SYS-HUNGER-01` | Hunger / calories (`0–100`, start `70`, drain ~1/12 s, `<20` halves warming & locks sprint, `0` drains heat by fire, spoilage) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/survival.ts`)* |
| `SYS-HUDDLE-01` | Proximity huddling (`-12%` heat loss per nearby survivor, up to 3 neighbors) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/survival.ts`)* |
| `SYS-WORLD-01` | Seeded procedural 4-zone glacier valley (pine timberline, frozen valley, glacier shelf, frozen river/coast) + resource nodes | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/world.ts`, `packages/client/src/scene.ts`)* |
| `SYS-WATER-01` | Thin ice (`1.5 s` creak -> break) & open meltwater leads (`100` wetness + `4 heat/s` drain) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/world.ts`, `packages/shared/src/survival.ts`)* |
| `SYS-FIRE-01` | Campfires (`4 m` warmth, `90 s/wood`, douseable, cooking, orange firelight & smoke) | Phase 0 / 1 | Launch | `partial` | `packages/shared/src/heat.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/scene.ts` |
| `SYS-INV-01` | Survivor inventory (`I` / `Tab`), resource gathering (`F`), item consumption & crafting | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/client/src/hud.ts`)* |
| `SYS-WEATHER-01` | Day/night cycle (`-5 °C` afternoon to `-25 °C` night), `40 s` wind squalls, whiteout fog (`8 m` / `11 m` w/ Snow Goggles) | Phase 4 | Launch | `todo` | *(planned: `packages/shared/src/storyteller.ts`, `packages/client/src/scene.ts`)* |
| `SYS-TRACK-01` | Dynamic snow footprints (~60 s trail, faster fade in heavy snow) | Phase 1 | Launch *(cut-line)* | `todo` | *(see `DECISIONS.md` #2)* |
| `SYS-MAP-01` | Valley Map (`M`) & private Map Notes (up to 20 pins × 60 chars, persist on death per default) | Phase 3 | Launch | `todo` | *(planned: `packages/client/src/hud.ts`, `packages/shared/src/types.ts`)* |

---

## 3. Weapons & PvP Combat

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `WPN-01` | Knife (`12 dmg`, `0.45 s`, `1.4 m`, starter / `1 stone + 1 wood`, skins prey) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/combat.ts`)* |
| `WPN-02` | Axe (`25 dmg`, `1.1 s`, `1.8 m`, `2×` wood structure damage, harvests timber, `2 stone + 2 wood + 1 hide`) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/combat.ts`)* |
| `WPN-03` | Spear (`18 melee @ 2.8 m` / `20 thrown @ 12 m`, probes snow stashes, `2 wood + 1 stone + 1 cord`) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/combat.ts`)* |
| `WPN-04` | Bow (`22 dmg`, `22 m` range, `0.9 s` draw, `8`-arrow cap, wind drift, `3 wood + 2 cord`) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/combat.ts`)* |
| `WPN-05` | Ice Pick (`16 dmg`, `0.65 s`, `1.6 m`, ignores `40%` armor, mines ice/stone/salvage, `2 salvage + 1 wood`) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/combat.ts`)* |
| `WPN-06` | Firebrand / Torch (`10 dmg`, `+6` warmth held, `90 s` burn, scares bears, extinguished by water/snowballs) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/combat.ts`)* |
| `WPN-07` | Throwing Axe (`22 dmg`, `10 m`, `0.6 s`, retrievable) | Phase 3 | Cut-line | `todo` | *(cut-line per Compendium)* |
| `WPN-08` | Rocks & Snowballs (`12 m`; Rock `4 dmg + 0.5 s stagger`, Snowball `+15 wetness + 1.5 s blur`, extinguishes Firebrand) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/combat.ts`)* |
| `PVP-01` | Non-lethal Shove (`Q`, frontal knockback `3.2 m`; pushes into meltwater for instant `100` wetness) | Phase 0 / 3 | Launch | `done` | `packages/shared/src/combat.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/main.ts` |
| `PVP-02` | Melee Block / Weapon Parry & Dodge | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/combat.ts`)* |
| `PVP-03` | Fire Dousing (`3 s` channel on enemy campfires) | Phase 3 | Launch | `todo` | *(planned: `packages/server/src/rooms/ColdFrontRoom.ts`)* |
| `PVP-04` | Snatching unattended pitched wraps & dropped items (`2 s` pickup) | Phase 1 / 3 | Launch | `todo` | *(planned: `packages/server/src/rooms/ColdFrontRoom.ts`)* |
| `PVP-05` | Base Raiding (door/wall/crate damage, loud breach cue, loot drops, glacier-edge respawn w/ starter kit) | Phase 2 / 3 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`)* |

---

## 4. Food & Consumables

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `FOD-01` | Raw & Cooked Bear Meat (Raw `+18 cal`; Cooked `+45 cal + 12 warmth`, cooking scent attracts bears) | Phase 1 / 4 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `FOD-02` | Raw & Cooked Snowhare Meat (Raw `+10 cal`; Cooked `+26 cal + 6 warmth`) | Phase 1 / 4 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `FOD-03` | Ice-Hole Fish (`12 s` fishing channel; Raw `+12 cal`, Cooked `+30 cal + 8 warmth`) | Phase 1 | Cut-line | `todo` | *(cut-line per Compendium & Week 1)* |
| `FOD-04` | Foraged Pine Needles, Lichen & Pine Tea (`+8 cal` raw; Tea `+14 cal + 18 warmth`) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `FOD-05` | Scavenged Ration Tins (`+35 cal`, never spoils, `2 s` eat, glacier salvage / supply drops) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `FOD-06` | Rendered Bear Fat (`+25 cal` or high-heat Hearth fuel) & Dried Jerky (`+35 cal`, `3×` shelf life via Dry Rack) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`, `packages/shared/src/building.ts`)* |

---

## 5. Building Materials, Structures & Claim Stake

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `MAT-01` | Snow Bricks (`80 HP`, igloos/low walls/stashes, high insulation, blizzard erosion, melts near Hearth) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `MAT-02` | Ice Blocks (`160 HP`, walls/roofs/windbreaks, faint firelight glow, melts within 1 tile of Hearth) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `MAT-03` | Wood / Timber (`180 HP` wall / `140 HP` door, huts/crates/dry racks/fuel, `2×` Axe damage) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `MAT-04` | Stone (`360 HP`, reinforced walls & Hearths, weather/fire-immune, slow/loud to raid) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `BLD-01` | `2 m × 2 m` Grid Snapping, Build Menu (`B`), Walls/Doors/Roofs & Structural Integrity (roof ≥2 walls, collapse on breach) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`, `packages/client/src/scene.ts`)* |
| `BLD-02` | Enclosed-Room Heated Check (100% walled + closed door + roofed traps Hearth heat; breach lets cold in) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `BLD-03` | Dry Storage Rack (`4 wood + 2 hide`, `6` slots, `0` wetness, dries wet gear `4/s` indoors, cures meat to Jerky) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `BLD-04` | Storage Crate (`4 wood`, `120 HP`, `12` slots, raidable) & Reinforced Crate *(cut-line, `300 HP`)* | Phase 2 | Launch *(Reinf. cut-line)* | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `BLD-05` | Hearth / Stove (`6 stone + 2 wood`, `1 wood / 180 s`, heats enclosed room `+20 °C`, blizzard-proof, smoke column) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`, `packages/client/src/scene.ts`)* |
| `BLD-06` | Claim Stake (free anchor, 1/player/shard, `16 m` radius, party permissions, `5`-day decay, Guest Reclaiming) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`)* |
| `BLD-07` | Hidden Entrances (`3 wood + 4 snow + 1 hide`, disguised snow hatch, owner/party or `6 s` Axe pry) | Phase 2 | Launch *(secondary)* | `todo` | *(planned: `packages/shared/src/building.ts`)* |
| `BLD-08` | Snow Codes — Buried Stashes (`4` slots under packed snow + 6 subtle markers, probed by Spear / Ice Probe) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/building.ts`)* |

---

## 6. Armor, Accessories, Equipment & Traps

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ARM-01` | Fur Parka (`-35%` cold loss dry / `-10%` wet, `10%` cut/bite reduction, Torso slot) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `ARM-02` | Oilskin Cloak (`-75%` snow/sweat wetness, `-30%` meltwater soak, `+10%` cold, Outer slot) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `ARM-03` | Hide & Bone Vest (`30%` melee/arrow reduction, `+5%` cold, `-8%` move speed) | Phase 3 | Cut-line | `todo` | *(cut-line per Compendium & Week 2)* |
| `ARM-04` | Bearskin Mantle (`-40%` cold loss, `35%` bite / `20%` cut reduction, `-12%` move speed, Outer slot) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `ARM-05` | Insulated Boots (`+8%` deep snow speed, `+10%` cold, no glacier slip, Accessory slot) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `ARM-06` | Snow Goggles (`+3 m` whiteout vision: `8 m -> 11 m`, Accessory slot) | Phase 3 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `EQP-01` | Carried Wrap (starter cloak `-30%` cold loss; pitch in `4 s` as windbreak `-50%` for 2 players; stealable in `2 s`) | Phase 0 / 1 | Launch | `partial` | `packages/shared/src/heat.ts`, `packages/server/src/rooms/ColdFrontRoom.ts` |
| `EQP-02` | Fire Starter (starter flint & steel; lights campfire/Hearth in `3 s`, fails if tinder `>50` wetness) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `EQP-03` | Cooking Pot / Snow Melter (`2 salvage metal`, brews Pine Tea, `+35%` cooking speed) | Phase 1 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `EQP-04` | Ice Probe & Shovel (`2 wood + 1 stone`, tests thin ice, `+40%` Snow Brick dig, sweeps Snow Codes) | Phase 2 | Launch | `todo` | *(planned: `packages/shared/src/items.ts`)* |
| `EQP-05` | Fishing Line (`2 cord + 1 bone`, `12 s` channel) | Phase 1 | Cut-line | `todo` | *(cut-line per Compendium)* |
| `EQP-06` | Raid Horn (`90 m` alert when non-party breaches door/crate) | Phase 2 | Cut-line | `todo` | *(cut-line per Compendium)* |
| `EQP-07` | Warning Trap / Bone Rattle (`2 bone + 1 cord`, max 3, `35 m` rattle + owner HUD ping) | Phase 2 | Cut-line | `todo` | *(cut-line per Compendium & Week 2)* |
| `EQP-08` | Snare & Bear Trap (max 3; Snare trips `2 s`, Bear Trap `20 dmg + 4 s root`) | Phase 3 | Cut-line | `todo` | *(cut-line per Compendium & Week 2)* |

---

## 7. Mobs, Storyteller, Bots, Parties, Accounts & Onboarding

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `MOB-01` | Polar Bear (`180 HP`, `32` bite + knockback, drawn `45 m` by cooking/blood, retreats on 2 Firebrand hits, Bear Meat/Pelt/Fat) | Phase 4 | Launch | `todo` | *(planned: `packages/shared/src/mobs.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`)* |
| `MOB-02` | Ice Stalker (`220 HP`, `28` claw + `15` chill, hunts whiteouts/night only, avoids Hearths/campfires, Frost Core + Bone) | Phase 4 | Launch | `todo` | *(planned: `packages/shared/src/mobs.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`)* |
| `MOB-03` | Snowhare (`15 HP`, flees within `10 m`, drops Snowhare Meat + Hide) | Phase 4 | Launch | `todo` | *(planned: `packages/shared/src/mobs.ts`, `packages/server/src/rooms/ColdFrontRoom.ts`)* |
| `MOB-04` | Arctic Wolf *(cut-line / undefined in World Spec)* | — | Excluded / Cut-line | `excluded` | *(see `DECISIONS.md` #3)* |
| `STY-01` | Shard AI Storyteller (`6–8` events: mild afternoon, squall, blizzard, bear hunt, Ice Stalker, supply drop, hare burst; Shard Heat scaling; lower pressure on offline bases) | Phase 4 | Launch | `todo` | *(planned: `packages/shared/src/storyteller.ts`)* |
| `BOT-01` | Autonomous Survivor Bots (fill shards to `12` minimum, never player-commanded, yield slots to returning humans) | Phase 4 | Launch | `partial` | `packages/client/src/main.ts` *(Local Preview 2 bots; full server bots in Phase 4)* |
| `PTY-01` | Parties (`2–6` players: create/join code, shared Claim Stake door & storage access, party rally pings) | Phase 4 | Launch | `todo` | *(planned: `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/client/src/hud.ts`)* |
| `ACC-01` | Instant Guest Play via Browser Token (zero login required; warns guests to save progress) | Phase 0 / 1 | Launch | `done` | `packages/client/src/config.ts`, `packages/server/src/rooms/ColdFrontRoom.ts` |
| `ACC-02` | Optional Discord OAuth Login & one-step guest-to-account linking | Phase 3 | Launch | `todo` | *(see `DECISIONS.md` #11)* |
| `ACC-03` | Email magic-link login | Phase 3 | Cut-line | `todo` | *(first login feature to cut per World Spec)* |
| `NET-01` | Persistent `24–32` player Colyseus shards + automatic overflow shard spawning + invite codes | Phase 0 / 1 | Launch | `partial` | `packages/server/src/rooms/ColdFrontRoom.ts`, `packages/server/src/index.ts` |
| `NET-02` | Periodic shard snapshots (`30–60 s`) with previous-snapshot backup & restart recovery | Phase 1 | Launch | `todo` | *(planned: `packages/server/src/persistence.ts`)* |
| `NET-03` | Static itch.io HTML5 ZIP export (`base: "./"`), external `wss://` + CORS, Local Preview fallback | Phase 0 | Launch | `done` | `packages/client/vite.config.ts`, `packages/client/src/config.ts`, `packages/server/src/index.ts`, `vercel.json` |
| `ONB-01` | `1–3` minute skippable tutorial (Skip button visible from second 0; controls, HUD/map, gather/craft/wrap/build/fight) | Phase 4 | Launch | `todo` | *(planned: `packages/client/src/hud.ts`, `packages/client/src/main.ts`)* |
| `ONB-02` | First-night `15–18` min open-survival goal arc & Dawn Summary (`Continue` / `Log off`) | Phase 4 | Launch | `todo` | *(planned: `packages/shared/src/storyteller.ts`, `packages/client/src/hud.ts`)* |

---

## 8. Art, Audio, Submission & Post-Jam

| ID | Feature | Phase | Priority | Status | Implementing Files |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ART-01` | Stylized low-poly 3D humanoid base rig (~12–14 clips), Polar Bear quadruped rig, Ice Stalker rig, modular building kit & instanced pines/ridges | Phase 5 | Launch *(Model Freeze Jan 25)* | `todo` | — |
| `AUD-01` | Spatial Web Audio soundscape (wind/blizzard, fire crackle, footsteps, ice creak, door breach, bear roar, Stalker cue, mute/volume) | Phase 6 | Launch | `todo` | — |
| `SUB-01` | Headless-bot load testing (`16` & `32` players, overflow, crash-recovery), itch.io HTML5 ZIP (`<= 512 MiB`, SHA-256 logged), 55 s trailer (`>= 35 s` unedited gameplay), final AI disclosure | Phase 7 | Launch | `todo` | — |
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

# Cold Front: persistent-world hybrid spec

> A top-down 3D browser survival game combining persistent raiding, base building, heated rooms and a server-wide storyteller. Launches on 24–32 player persistent shards, with instant guest play, optional login and a short skippable tutorial.

*Status: FROZEN world design specification (converted faithfully from the original design canvas with no content changes).*

## Table of Contents

- [Design in brief](#design-in-brief)
- [System mapping](#system-mapping)
- [Reality check & scope verdict](#reality-check--scope-verdict)
- [Presentation: top-down 3D](#presentation-top-down-3d)
- [Core survival, base building & PvP](#core-survival-base-building--pvp)
- [Mechanic by player count](#mechanic-by-player-count)
- [Accounts, guests & offline raiding](#accounts-guests--offline-raiding)
- [Tutorial & first session](#tutorial--first-session)
- [Four-week build plan & cut lines](#four-week-build-plan--cut-lines)
- [AI asset plan & disclosure](#ai-asset-plan--disclosure)
- [Risks & mitigations](#risks--mitigations)
- [Sources](#sources)

---

## Design in brief

Cold Front is a persistent top-down 3D browser survival game set on a procedurally generated glacier valley. You play as a single survivor and look after your own body heat, wetness and hunger while scavenging timber, hunting, building enclosed heated huts with dry storage, forming parties, fighting polar bears and frost monsters, and raiding or allying with other survivors.

- **Genre:** Top-down 3D persistent survival, base building + PvP
- **Player role:** The player is their character and never manages other characters or creatures. Bots are autonomous survivors that fill empty slots; nobody controls or commands them.
- **Launch shard size:** 24–32 concurrent players per shard (ideal balance 16–24; bots fill to 12 minimum)
- **Access & jam compliance:** Instant guest play, optional Discord login, short skippable tutorial + first-night goal
- **Tech stack:** Three.js + TypeScript + Vite client; Colyseus (Node.js) + SQLite/Postgres persistence

> **Starting values:** Every gameplay number below is a starting tuning value for playtests, not a measured result.

---

## System mapping

- **Shard Storyteller:** A server-wide storyteller paces blizzards, polar bear hunts, Ice Stalker attacks and supply drops across the shard. It alternates pressure with quiet periods and scales events to Shard Heat: active players, huts and stored loot. A set of 6–8 event types keeps the world active even when few players are online.
- **Heated rooms:** Walls, a door and a roof form an enclosed room that traps heat from a hearth or stove. Open or unroofed areas stay at the outside temperature. Breaking a door or wall during a raid lets the cold in.

---

## Reality check & scope verdict

Technical limits show which wish-list items can ship cleanly in 28 days and which would sink the jam entry if attempted now:

- Why four-digit shards (1,000+ players in one world) fail in 4 weeks: Colyseus rooms run on a single Node.js process, and its FAQ notes 1,000–2,000 connections only for simple games with small state (https://docs.colyseus.io/faq, https://docs.colyseus.io/scalability). For example, xQc's AI-built Chomp Kart crashed from RAM exhaustion when 500 to ~2,300 viewers flooded in (https://x.com/HCanopy3335/status/2138949445727219944, https://x.com/konemuted/status/2138822121304543310). SpacetimeDB supports larger worlds like BitCraft, but each database still fits in memory on one machine and BitCraft partitions space across multiple databases (https://bitcraftonline.com/news/spacetimedb-and-bitcraft). Switching away from TypeScript + Colyseus mid-jam adds high rewrite risk.
- Why Colyseus + SQLite/Postgres stays the right stack: Colyseus 0.18 includes `@colyseus/database` (Drizzle ORM) for cloud saves and persistence, or a room can snapshot its grid and chests to SQLite/Postgres every 30–60 seconds (https://docs.colyseus.io/database). That handles persistent 24–32 player shards on a single $13/month server.
- Specific capacity verdict: launch with persistent shards capped at 24–32 concurrent players (sweet spot 16–24, bots filling to 12 minimum when quiet), auto-spawning new shards on overflow. After the jam, scale toward 64–100+ via spatial zoning; four-digit single-world shards are a post-jam architecture milestone.
- Meeting the jam's login rule: joinaigamejam.com requires reviewers to play without creating a separate login (https://joinaigamejam.com). Cold Front lets anyone play immediately as a guest, with or without an account. See [Accounts, guests & offline raiding](#accounts-guests--offline-raiding).

| Wish-list item | Verdict | Plan |
| :--- | :--- | :--- |
| Four-digit shards (1,000+ players) | Cut to post-jam | Launch at 24–32 players per shard (bots fill up to 12 minimum); auto-spin extra shards on overflow. |
| Persistent world saves | Survives (launch) | Colyseus + SQLite/Postgres snapshots of huts, storage, fires and world seed every 30–60 s. |
| Base building (huts, storage, dry storage) | Survives (scoped) | Grid-snapped walls, doors, roofs, hearth/stove, storage crate, dry storage rack and warning traps. |
| Parties | Survives (launch) | 2–6 player parties with shared doors, shared storage and revive markers. |
| NPC mobs (polar bears, monsters) | Survives (scoped) | Polar bear (territorial predator) + 1 Storyteller monster (Ice Stalker); bots fill survivor slots. |
| Procedural glacier worlds | Survives (launch) | Seeded heightmap per shard: glacier shelf, pine timberline, frozen valley and meltwater river. |
| Water & water animals | Partial (launch) | Keep thin ice, meltwater leads and fishing holes; cut swimming physics and water animals to post-jam. |
| Three modes (Survival, BR, Creative) | Cut to 1 mode | Launch Persistent Survival only (plus instant Solo+Bots shard for judges). BR and Creative move post-jam. |
| No-login jam rule | Solved (launch) | Instant guest play via a browser token, with optional login to save progress and reclaiming for lost guest bases. |

---

## Presentation: top-down 3D

Top-down 3D uses a fixed near-overhead perspective camera (~70 degrees down, zoom 0.8×–1.25×, no player rotation) looking onto a stylized low-poly 3D glacier valley. Characters, polar bears, the Ice Stalker, weapons, huts, hearths and terrain are all 3D models.

- Camera & readability: tree canopies and hut roofs fade out when between the camera and the player. Whiteouts shrink clear ground fog to ~8 meters; footprints last ~60 seconds; firelight glows orange beyond normal view; wind-drifted smoke marks huts and camps from afar.
- Art direction: stylized low-poly with flat shading and one shared blue-white / warm-orange palette. Budgets: ~3,000–6,000 triangles per character, 100–1,000 per prop/building piece, instanced pines and ice ridges.
- Animation: one rigged low-poly humanoid base (cleaned in Blender, auto-rigged via Mixamo, Meshy or Tripo) sharing ~12–14 clips, with weapons attached to hand bones. Polar bear uses a separate simple quadruped rig; Ice Stalker uses a tall humanoid rig.
- PvP silhouettes: weapons scaled ~20–30% larger than realistic; ground telegraphs show melee arcs, spear lines and bow aim lines; color-and-shape markers keep states readable for colorblind players.

---

## Core survival, base building & PvP

Every survival and building system feeds directly into competitive multiplayer choices:

- **Body heat, wetness & hunger:** Heat (0–100), wetness (0–100) and calories (0–100) link together: wet clothes multiply cold loss, low calories halve warming near fire, and sprinting builds sweat. Huddling near any other survivor cuts heat loss by about 12% per neighbor, up to 3. *(PvP: long chases soak the chaser; starving players must leave warm huts to forage.)*
- **Carried wrap & enclosed huts:** You start with a portable hide wrap (cloak or windbreak). On the shard you can also snap timber/snow walls, doors and roofs to a grid to create an enclosed room that traps heat. *(PvP: wraps enable nomadic raiding; huts hold wealth and dry gear, making them raid targets.)*
- **Hearths, storage & dry storage:** Hearths/stoves burn slower and hotter than campfires and survive blizzards indoors. Storage crates hold loot; dry storage racks protect spare coats/tinder and passively dry wet gear. *(PvP: raiding a hut for dry coats and fuel before a whiteout is worth more than raw weapons.)*
- **Lethal & non-lethal PvP:** Lethal weapons at launch: knife (12 dmg), axe (25 dmg, breaks blocks/wooden doors), spear (18 dmg, throwable), bow (22 dmg, 8-arrow cap). Non-lethal: shove into meltwater/ice, knock down, trip, snare, douse fire, snatch. *(PvP: axes double as raid tools against hut doors; water shoves trigger instant 100 wetness.)*
- **Stealth, defense & recourse:** Whiteouts hide ambushes, snow footprints betray raiders for ~60 s, smoke gives away heated huts. Defense uses blocks, dodges, warning traps and armor-vs-insulation tradeoffs. Raided players get tracks, camp alert horns (if built) and respawn at a glacier edge with starter gear. *(PvP: offline/away raiding leaves clear tracks and smoke so victims can counter-raid.)*
- **Parties:** 2–6 player parties share door locks and storage access. *(PvP: small parties defend huts together, but betrayal inside or between parties stays possible.)*
- **Procedural glacier terrain & water:** Each shard rolls a unique seed with 4 zones: pine timberline (wood/shelter), frozen valley (starter cover), glacier shelf (crevasses, high wind, rich salvage), and frozen river/coast (thin ice, meltwater leads, fishing holes). *(PvP: high-value salvage sits on the windiest glacier ridges, pulling parties into contact.)*
- **NPC mobs & Shard AI Storyteller:** Polar bears roam the glacier/coast and are drawn to cooked meat and blood. The Shard AI Storyteller paces blizzards, bear hunts, supply drops and the Ice Stalker monster based on Shard Heat (players + huts + loot). *(PvP: Storyteller supply drops and Ice Stalker hunts force rival parties into the same clearing.)*

---

## Mechanic by player count

*Design balance estimates across shard sizes; launch target is 24–32 max per shard (sweet spot 16–24, bots filling to 12 minimum).*

| System | 1 (judge + bots) | About 8 | 16–24 (ideal) | 32 (launch cap) | 100+ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Body heat, wetness & hunger | Works; bots set pace | Works | Best | Works | Works |
| Carried wrap & enclosed huts | Works | Good | Best | Good | Land-claim clutter |
| Dry storage & raidable crates | Bots raid lightly | Good | Best | Good | Constant offline raiding |
| Lethal & non-lethal PvP | Works vs bots | Good | Best | Good | Zerg/mob chaos |
| Shard AI Storyteller | Tuned for solo + bots | Good | Best | Good | Events feel impersonal |
| Polar bears & Ice Stalker | Works | Good | Best | Good | Mobs get farmed fast |
| Parties | With autonomous bots | Good | Best | Good | Anonymous crowds |
| Stealth, tracks & firelight | Works | Good | Best | Tracks overlap | Unreadable |

---

## Accounts, guests & offline raiding

Login is never required. Anyone can choose Play as guest and start right away, including judges, who must be able to play without creating a separate login. Saving progress to an account is optional.

- **Discord login:** Discord OAuth is the login method at launch, since jam entrants and much of the audience already use Discord. The server stores only the Discord user ID and display name.
- **Email login:** An email magic link is a second option for players who don't use Discord. It is the first login feature to cut if time runs short. Passkeys can be added after the jam.
- **Characters, bases & shards:** Each account has one character per shard. A character record stores the account ID (or guest ID), shard ID, position, survival stats and inventory. Every base, door and container stores its owner's ID and shard ID. Logging in restores the character on that same shard, with access to its base.
- **Full shards:** New players go to the fullest shard that has room; if every shard is full, a new shard with a new generated world starts automatically. Friends can join a specific shard with its invite code. When a returning player finds their home shard full, a bot leaves to free a slot; if every slot is a real player, they enter a short queue. They are never moved to another shard, because their base stays on the home shard.
- **Guest progress:** A guest is tied to a random token stored in their browser, so closing and reopening the same browser restores their character and base. Clearing browser data, using a private window or switching devices loses that link. The game warns guests at the start, and again after they first build, that progress will be lost unless they save it.
- **Saving a guest:** Save progress is always available in the pause menu. Logging in links the existing guest character, base, party membership and inventory to the account in one step, with no interruption to play. If that account already has a character on the same shard, the player chooses which character to keep; the other character's base transfers to the account as well.
- **Reclaiming a lost guest base:** The first thing a player builds is a free Claim Stake, which anchors everything they build around it. If an unsaved guest loses their progress, their base stays in the world. When the guest owner has been offline for 30 minutes, the Claim Stake shows as Unbound. The returning player joins the same shard by choosing it from the shard list or entering its code, walks back to the base, and holds interact on the Claim Stake for 3 seconds. The base, every linked structure and all remaining contents become theirs, with no cost or penalty. While the guest is online, or within 30 minutes of leaving, the stake stays bound.
- **Reclaiming & raids:** Guest bases and account bases can both be raided at any time. Reclaiming only returns what is still there: items already stolen stay with the raider, and destroyed walls or containers stay destroyed. Lost character inventory that was carried, rather than stored, is not restored. A guest base whose Claim Stake is Unbound can also be claimed by another player who finds it; saving to an account prevents that. Account-owned bases never become Unbound.

Offline raiding: bases can be raided whether or not their owner is online. Offline raiding can be frustrating, but protecting offline bases would fill the map with dead, permanently untouched bases and less contested ground, which would hurt the game more. There is no raid protection.

- The storyteller lowers event pressure on bases whose owners are offline, so offline bases are less often targeted by monsters or blizzards. Other players can still raid them.
- Abandoned bases decay after 5 days without their owner visiting, returning the land to the world.
- Reinforced storage takes longer to break than a basic crate, and breaking it is loud, but it can always be broken.
- Raiders leave footprints in the snow, and owners can follow them and recover stolen goods.

---

## Tutorial & first session

A 1–3 minute tutorial teaches the basics, and a Skip button is available from the first second. It runs in a small practice area, then drops the player straight into open survival on a shard.

- **Controls:** Move, sprint, dodge, aim, attack and interact.
- **Finding information:** Read the HUD and temperature, open the map and inspect objects, animals and other players.
- **Doing things:** Gather resources, craft a simple item, pitch and pack up the wrap, build a basic structure, and fight a practice target.

Open survival meets the jam requirement of at least 15 minutes with a clear beginning and end through the first night. The session begins when the player enters the shard in the afternoon. Light goals appear without blocking play: find shelter, secure food and fuel, and survive until dawn. The storyteller paces the first night with a blizzard and one monster threat, and dawn arrives about 15–18 minutes after entering. Dawn shows a short first-night summary and offers Continue or Log off; continuing keeps the same character in the same world. Later goals, such as surviving the first week, give the same gentle rhythm. If the player dies before dawn, they respawn and the first-night goal carries on. A judge alone on a shard still meets autonomous survivor bots, polar bears and storyteller events.

---

## Four-week build plan & cut lines

Persistent saving, optional login, grid base building, procedural glacier terrain, polar bears and the Shard Storyteller on top of top-down 3D PvP is an aggressive 28-day scope. Every week has a hard cut line so a playable, judge-ready persistent build ships on Jan 28. Login, guest saves and base reclaiming take about 2 days. The short tutorial and the simpler survival and party systems leave room for an extra half day of survival polish in week 1, an extra half day of combat and party testing in week 3, and polish and load testing in week 4.

1. **Week 1: glacier shard, rig, survival & guests** — Seeded procedural glacier/timberline terrain in Three.js, top-down camera, heat/wetness/hunger with half a day to tune survival feel, Colyseus persistent room with SQLite/Postgres snapshots, anonymous guest join with guest tokens, shard overflow, and 1 cleaned+rigged humanoid base. Cut line: fishing holes, dynamic footprints.
2. **Week 2: base building, PvP & login** — Grid-snapped walls, doors, roofs (enclosed-room heat check), Claim Stake, hearth, storage crate, dry storage rack. Lethal weapons (knife, axe, spear, bow), block/dodge, non-lethal shove/douse/snatch, door raiding. Add Discord OAuth and saving a guest to an account, about 1 day. Cut line: email login, warning traps, snares, armor variants.
3. **Week 3: mobs, parties, Storyteller & reclaiming** — Polar bear quadruped AI, Ice Stalker event monster, 2–6 player parties with shared doors and storage, Shard Storyteller (6–8 events + Shard Heat scaling), autonomous survivor bots, base reclaiming and decay, the 1–3 minute skippable tutorial, and the first-night goals and dawn summary. If time remains, add email login. Spend half a day on party permission testing and early load testing at 16 and 32 players. Cut line: email login if not done, Ice Stalker custom model (reuse scaled dark humanoid rig), reinforced storage tier.
4. **Week 4: polish, stability & trailer** — Lighting, whiteout fog, snow particles, audio, extra combat and building polish, persistence crash-recovery test, a full-shard load test with save/restart and overflow to a new shard, tests for guest play, Discord login across devices and base reclaiming, and a 55-second trailer (35+ seconds unedited gameplay). Freeze new models 3 days before deadline. Cut line: extra biome props, decorative cosmetics.

Guest play, Discord login, base reclaiming and the skippable tutorial are protected. If time runs very short, the tutorial becomes a few prompts in the open world rather than a separate practice area.

Post-jam roadmap: Battle Royale mode, Creative mode, passkey login, underwater swimming and water animals (walrus/seals), and spatial-zoned 100+ / four-digit player shards.

---

## AI asset plan & disclosure

- Characters: 1 AI-generated low-poly humanoid (Tripo or Meshy), cleaned in Blender and auto-rigged (Mixamo, Meshy or Tripo) with ~12–14 shared clips. Parties and gear distinguished by coat color, scarf and attached weapons.
- NPC mobs: 1 polar bear (quadruped auto-rig in Tripo or Meshy, verified in Blender for shoulder/hip deformation) and 1 Ice Stalker (tall humanoid rig sharing bipedal motion presets).
- Building kit & glacier props: modular low-poly wall, door, roof, hearth, crate, dry rack, pines and ice ridges generated in Tripo/Meshy or modeled simply in Blender, unified to one palette.
- Shaders, code & audio: snow particles, whiteout fog, firelight, Colyseus persistence, Storyteller state machine and UI built with AI coding assistants; wind, fire, bear and combat audio AI-assisted.
- Caveat: AI 3D meshes and auto-rigs need Blender cleanup (remeshing fused geometry, fixing shoulder weights, keeping carried wraps as simple attached meshes). https://cellcog.ai/blog/ai-3d-character-rigging-tested/
- Disclosure: every AI tool used for ideation, code, 3D models, rigging, animation, audio and the trailer will be disclosed on the jam submission, with Mixamo and any third-party assets credited.

---

## Risks & mitigations

- **Scope overload:** Persistent multiplayer survival + 3D PvP is huge for 28 days. *(Mitigation: strict cut lines, 1 launch mode, small building kit (6 pieces), 2 mob types, 1 humanoid rig.)*
- **Offline raiding & griefing:** Raiders wiping new players' or offline players' huts. *(Mitigation: no raid protection; storyteller lowers event pressure on offline bases, abandoned bases decay, reinforced storage takes longer to break; loud axe door-breaching, snow tracks and respawn with starter kit.)*
- **Empty shards or solo judge:** Persistent worlds feel dead with 1 player online. *(Mitigation: bots fill every shard to at least 12 active survivors, plus polar bears and the Shard Storyteller.)*
- **Server crashes under streamer traffic:** Chomp Kart crashed at 500–2,300 players on one server. *(Mitigation: hard cap of 24–32 players per shard with automatic overflow to new shards.)*
- **Persistence corruption:** World saves breaking across restarts. *(Mitigation: simple JSON/SQLite snapshots of tile grid + chests every 60 s with previous-snapshot backup.)*

---

## Sources

- [Asmongold's AI Game Jam rules](https://joinaigamejam.com)
- [Colyseus FAQ & Scalability](https://docs.colyseus.io/faq)
- [Colyseus Database](https://docs.colyseus.io/database)
- [BitCraft: SpacetimeDB and BitCraft](https://bitcraftonline.com/news/spacetimedb-and-bitcraft)
- [CellCog: AI 3D Character Rigging Tested](https://cellcog.ai/blog/ai-3d-character-rigging-tested/)

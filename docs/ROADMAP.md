# Cold Front — Endgame Roadmap (`docs/ROADMAP.md`)

Endgame schedule for **Cold Front** from kickoff (**Jan 1, 2027**) through final jam submission (**Jan 28, 2027, 9:59 PM PT**), aligned with [`docs/PHASES.md`](PHASES.md) and [`docs/FEATURES.md`](FEATURES.md).

> **Submission Deadline:** **Thursday, January 28, 2027, 9:59 PM PT** (Asmongold's AI Game Jam 2027).  
> **Community Voting (Trailers Only):** Jan 29–31, 2027 → **Finals:** Feb 1, 2027.  
> **Build Philosophy:** Placeholder geometric primitives & flat colors through Phase 4 (all core gameplay logic, networking, and persistence verified first), followed by stylized low-poly 3D art (Hard Model Freeze **Jan 25**), spatial audio, load testing, itch.io HTML5 ZIP packaging, and a **≤ 60 s trailer** (target 55 s, ≥ 35 s unedited gameplay).

---

## Master Phase Timeline (Jan 1–28, 2027)

| Phase | Dates (2027) | Core Milestone | Feature IDs |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Jan 1–2 | Kickoff scaffold, League controls, melee, QWER binding layer, 58° camera, Local Preview | `CTL-01..04`, `CAM-01`, `PVP-01`, `ACC-01`, `NET-03`, `SYS-HEAT-01` (v1), `SYS-FIRE-01` (v1) |
| **Phase 1** | Jan 3–7 | Seeded 4-zone glacier valley, thin ice/meltwater, wetness + hunger + huddling, inventory/crafting (`I`/`Tab`), gather (`F`), Carried Wrap, campfires & world snapshots | `SYS-HEAT-01`, `SYS-WET-01`, `SYS-HUNGER-01`, `SYS-HUDDLE-01`, `SYS-WORLD-01`, `SYS-WATER-01`, `SYS-FIRE-01`, `SYS-INV-01`, `EQP-01..03`, `FOD-01..05`, `NET-01`, `NET-02`, `PVP-04` |
| **Phase 2** | Jan 8–12 | `2 m × 2 m` grid base building (`B`), 4 materials, structural integrity, enclosed heated rooms, Hearth, Storage Crate, Dry Storage Rack, Claim Stake, Snow Codes & roof fade | `MAT-01..04`, `BLD-01..08`, `EQP-04`, `FOD-06`, `CAM-02` |
| **Phase 3** | Jan 13–16 | Full weapon kit (Knife, Axe, Spear, Bow, Ice Pick, Firebrand, Rocks/Snowballs), armor tradeoffs, non-lethal PvP & base raiding, Valley Map & Notes (`M`), optional Discord OAuth | `WPN-01..06`, `WPN-08`, `ARM-01..02`, `ARM-04..06`, `PVP-02..05`, `SYS-MAP-01`, `ACC-02` |
| **Phase 4** | Jan 17–21 | Polar Bear, Ice Stalker, Snowhare, Parties (`2–6`), Shard AI Storyteller + day/night/blizzards, autonomous survivor bots (fill to 12), skippable tutorial & 15–18 min first-night dawn arc | `MOB-01..03`, `STY-01`, `SYS-WEATHER-01`, `PTY-01`, `BOT-01`, `ONB-01`, `ONB-02` |
| **Phase 5** | Jan 22–25 | Stylized low-poly 3D art, 1 humanoid rig + 12–14 clips, Polar Bear & Ice Stalker rigs, modular building kit, whiteout fog/smoke/firelight (**Hard Model Freeze: Jan 25, 11:59 PM PT**) | `ART-01`, `CAM-02` (final shader polish) |
| **Phase 6** | Jan 25–26 | Spatial Web Audio soundscape (wind, fire, creaks, breaches, roars), game feel, combat & survival balance tuning | `AUD-01` |
| **Phase 7** | Jan 27–28 (9:59 PM PT) | Headless-bot load testing (16 & 32 players + overflow + crash recovery), itch.io HTML5 ZIP build & SHA-256 verification, 55 s trailer (≥35 s unedited gameplay), final AI disclosure & upload | `SUB-01` |

---

## Hard Cut Line (Ordered Drop List If Time Runs Short)

Items are dropped strictly from top to bottom to protect the launch core:

1. **Email magic-link login (`ACC-03`)** — Guest play + optional Discord OAuth is sufficient.
2. **Fishing Line & Ice-Hole Fish (`EQP-05`, `FOD-03`)** — Thin ice & meltwater stay; fishing channel cuts cleanly.
3. **Throwing Axe (`WPN-07`) & Hide/Bone Vest (`ARM-03`)** — 7 launch weapons and 5 core armor pieces remain.
4. **Warning Trap (`EQP-07`), Raid Horn (`EQP-06`), Snare & Bear Trap (`EQP-08`)** — Core raiding, sound cues, and combat remain intact.
5. **Reinforced Storage Crate tier (`BLD-04` reinforced variant)** — Standard raidable Storage Crate + Dry Storage Rack remain.
6. **Hidden Entrances (`BLD-07`) & extra Snow Code visual markers** — Keep core lockable doors and 1 Snow Code stash marker.
7. **Dynamic snow footprints (`SYS-TRACK-01`)** — Cut if bandwidth/render budget tightens.
8. **Ice Stalker custom 3D mesh** — Reuse a scaled dark humanoid rig with glowing eyes & frost particles.
9. **Dedicated tutorial practice island** — Keep `ONB-01` as a skippable non-blocking open-world prompt sequence (Skip visible from second 0).
10. **Extra biome props & decorative cosmetics** — Keep core pine, rock, ridge, and building kit only.

### Protected Core (Never Cut)
- Instant zero-login guest play (`ACC-01`) + clear server instructions for judges.
- 15–18 minute playable first-night loop with clear beginning (afternoon) and ending (Dawn Summary, `ONB-02`) that works cleanly for a solo reviewer with autonomous bots (`BOT-01`).
- Survival triad (heat, wetness, hunger, huddling), Carried Wrap, enclosed heated rooms (`BLD-02`), Claim Stake (`BLD-06`), lethal + non-lethal PvP, Polar Bear + Ice Stalker, Shard Storyteller, and persistent 24–32 player shards with auto-overflow (`NET-01`, `NET-02`).
- Compliant standalone itch.io HTML5 ZIP (`<= 512 MiB`, `base: "./"`, external `wss://` + CORS, `<= 1,500`-char link-free AI disclosure) and ≤ 60 s trailer.

---

## Submission Day Checklist (Jan 28, 2027 — Target Lock by 7:00 PM PT, Deadline 9:59 PM PT)

- [ ] **Jan 25 (EOD PT):** Hard freeze on new 3D models & rigs (`ART-01`).
- [ ] **Jan 27:** Complete 16-player & 32-player headless load tests, shard overflow test, persistence restart recovery test, and live WSS/CORS check from itch.io test upload.
- [ ] **Jan 28, 3:00 PM PT:** Freeze gameplay code; cut final 55-second trailer (`>= 35 s` unedited gameplay, strictly `<= 60 s`).
- [ ] **Jan 28, 6:00 PM PT:** Build production itch.io HTML5 ZIP (`VITE_SERVER_URL=wss://<prod-host>`), verify `< 512 MiB` compressed / `< 2 GiB` unpacked / no nested archives, record ZIP size and `sha256sum` in `CHANGELOG.md`.
- [ ] **Jan 28, 7:30 PM PT:** Verify final `AI_DISCLOSURE.md` public summary (`<= 1,500` chars, zero links), upload ZIP + trailer + screenshots + server/reviewer instructions to itch.io, and smoke-test in a fresh private browser window with no login.
- [ ] **Jan 28, 9:59 PM PT:** Official submission deadline.

---

## After-the-Jam Roadmap (Post–Jan 28, 2027)

- **`POST-01` Battle Royale Mode:** Shrinking cold-front match variant with escalating whiteouts and last-survivor ending.
- **`POST-02` Creative Mode:** Free-build sandbox shard for testing base layouts and enclosed-room designs.
- **`POST-03` Passkey Login:** Passwordless WebAuthn account persistence alongside Discord/email.
- **`POST-04` Swimming & Water Animals:** Open-water swimming physics, walrus, and seals along coastal leads.
- **`POST-05` Spatial-Zoned Large Shards (`100+` → `1,000+`):** Multi-process spatial zoning / distributed persistence so single glacier worlds scale past 32 players without RAM exhaustion.

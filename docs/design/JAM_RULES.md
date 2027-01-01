# Multiplayer-first jam directions: research first, then answers

*Archived jam rules & research document (`docs/design/JAM_RULES.md`) for Asmongold's AI Game Jam 2027 (submission deadline: Jan 28, 2027, 9:59 PM PT).*

## 0. Two rule corrections (check these before planning around them)

The official rules page, [joinaigamejam.com](https://joinaigamejam.com), and its FAQ code ([community.js](https://joinaigamejam.com/community.js)) say something different from the brief:

- **Gameplay minimum is 15 minutes, not 30.** "Provide at least 15 minutes of gameplay with a clear beginning and ending. Repeated matches, roguelike runs and procedurally generated content count." The FAQ adds: "The same 15 minutes of gameplay and clear beginning and ending apply to single-player and multiplayer games, including MMOs… Explain server setup, availability and how many players are needed so organizers can review it."
- **The trailer can be at most 60 seconds, not at least 60.** It "must include at least 30 seconds of unedited gameplay across one or more clips… A 63-second trailer is too long."
- Other rules that matter for a multiplayer game: reviewers "must be able to play without… creating a separate login." The jam says "Do not ask jam members to playtest, including by direct message." Community voting (Jan 29–31, then the Feb 1 finals) is **trailers only**, so $90k of the prizes is decided by people watching, not playing. Judges play the build.
- Some third-party write-ups still say 30 minutes and 60+ seconds ([AgentsPulse](https://agentspulse.github.io/tutorials/asmongold-ai-game-jam/)). The official site is the one to trust, but it's worth confirming with jam staff. The directions below are built to fill 30 minutes anyway.

### Submission Packaging & Disclosure Summary (Official Rules)
- **Submission artifact:** ONE free standalone ZIP on itch.io (max `512 MiB` compressed, `2 GiB` unpacked, `512 MiB` per file, `10,000` files, no nested archives) or a Spawn page running in the browser — NOT a self-hosted web URL.
- **No login for reviewers:** Instant guest play required.
- **Instructions field:** Must explain server setup, availability, and players needed (1 player works with bots).
- **AI disclosure:** Every AI tool & use (`code`, `debugging`, `art`, `audio`, `writing`, `cover`, `trailer`); public summary ≤ `1,500` characters with no links.
- **Deadline:** January 28, 2027, 9:59 PM PT.

## 1. Research

### a) AI-built games shipped in roughly the last 4–8 weeks

**Which models exist.** Grok 5 is real and in beta. Posts describe xQc building games with "Grok 5 beta" alongside Lauren Tan (@poteto) ([CiderDiva_](https://x.com/CiderDiva_/status/2138809404183220346)). One post calls it "a 1.8 trillion parameter model" ([webtkdev](https://x.com/webtkdev/status/2138840135164940511)). Other models named in posts: **Claude Opus 5.5 and 5.6**, **GPT-6.3 Astra**, and **Fable**. "Fable" refers to **Claude Fable 5 / 5.2**, an Anthropic model that people use for game code and 3D assets ([froessell](https://x.com/froessell/status/2123699452909097253), [grok on Saltline](https://x.com/grok/status/2133159509430296687)).

**What worked:**
- **Chomp Kart (xQc + poteto, Grok 5, Dec 31/Jan 1).** A multiplayer kart game that one clip account compared to Agar.io ([konemuted](https://x.com/konemuted/status/2138810850987389094)). It drew a flood of viewers: "Over 10,000 users in the 1st hour" ([xQc_dailyy](https://x.com/xQc_dailyy/status/2138840613542097138)). This is the strongest evidence that a streamer's chat will pile into a browser multiplayer game.
- **A browser multiplayer superhero game made with Claude Opus 5.6.** "Make a room, invite friends" ([khalidmkhatib](https://x.com/khalidmkhatib/status/2137278812413206765)).
- **A multiplayer battle game built in 10 days.** "13.1 billion AI tokens. Claude Opus 5.6 wrote the code, Astra 6.3 made the sounds," with every model built in code ([umnoai](https://x.com/umnoai/status/2138608492454056148)).
- **A Dune "slither with sandworms" multiplayer browser game.** Made in about 48 hours by someone with no game-dev experience, using Opus 5.6 ([deni_ersht](https://x.com/deni_ersht/status/2136470370395791558), [Aiinplan](https://x.com/Aiinplan/status/2136892305777041822)).
- **Small multiplayer browser games built in about a day with Claude,** such as Jingle Splat ([thehappydevOx](https://x.com/thehappydevOx/status/2135424613609800088)) and a GTA-2-style multiplayer game from one prompt ([ruben_j](https://x.com/ruben_j/status/2130818915718615217)).
- **Vibe Jam 2026.** It had 945 entries, and 45% of the 414 listed games have online multiplayer. The winner was "A Game About Capybaras Delivering Food," and #2, Fanto's Mega-Mart, is also online multiplayer ([GamesByAI](https://gamesbyai.win/jams/vibe-jam-2026/), [levels.io](https://levels.io/vibe-jam-2026-winners-quality)).

**What flopped or hit limits:**
- **Chomp Kart crashed under its own crowd.** "Nearly 500 viewers joined and played until the server crashed" ([konemuted](https://x.com/konemuted/status/2138822121304543310)). Other posts say 2,000 viewers ([drahirt](https://x.com/drahirt/status/2138825365573292306)) or 2,300 ([DarthSsirc](https://x.com/DarthSsirc/status/2138979937671405937)). One post describes xQc raising the target from 150 to 500 players per server, after which "The server runs out of memory. The game crashes" ([HCanopy3335](https://x.com/HCanopy3335/status/2138949445727219944)).
- **Hosting limits and cost.** The agent reported "your chomp-kart server is using all of the Ohio capacity" ([_Aquarelle](https://x.com/_Aquarelle/status/2138921171164782842)). xQc reportedly called his bank to cap his card because of AWS costs ([KaelClips_](https://x.com/KaelClips_/status/2138878211199291672)).
- **Cheating and lag.** Some players "spawn as giant karts," and xQc asked "Is this guy cheating?" ([RevizualTV](https://x.com/RevizualTV/status/2138843691179778135)). Another player reported "rubber banding and lag" with a leaderboard of four to five hundred ([Zangling8386](https://x.com/Zangling8386/status/2138941940045340894)).
- **Multiplayer gets cut when time runs out.** A jam entrant ran out of AI plan quota before the deadline, "so I couldn't add multiplayer" ([safwanmalikkk](https://x.com/safwanmalikkk/status/2134146358604902645)).
- **Playable is not the same as fun.** "Asmongold went from prompt to playable in about 14 minutes on stream. Getting my own multiplayer AI game to actually feel fun took 2 days," including a bug where two players grabbed the same item until they added a server-side lock ([AndyImpLabs](https://x.com/AndyImpLabs/status/2133623271832649838)).
- **Feature creep.** xQc reportedly said Grok 5 is very fast "but it still adds too many features to games" ([KRISLOPERJAMES](https://x.com/KRISLOPERJAMES/status/2139050139402764537)).
- **Plan limits.** One dev "ran out of GPT PRO $500 dollar tier in 3 days" ([codingcoop](https://x.com/codingcoop/status/2135560500314591699)).

### b) Can a browser game hold 100–500 players in one session?

- **Colyseus.** Its FAQ says a small cloud server (1 vCPU, 1 GB RAM) "can typically handle 1,000-2,000 concurrent connections for simple games. For complex games with large state, expect fewer." It also recommends State View to cut per-client traffic, and notes that Colyseus 0.18 includes client prediction and lag compensation ([Colyseus FAQ](https://docs.colyseus.io/faq)). Each room runs inside a single process ([Colyseus scalability](https://docs.colyseus.io/scalability)). One developer says a Colyseus game on Cloudflare supports "256 simultaneous players" ([jaredepicpower](https://x.com/jaredepicpower/status/2126737325136793734)). That's a self-report, not a benchmark.
- **SpacetimeDB.** It's built so "an indie developer can create an MMORPG or at least a large multiplayer game," but each database has to fit in memory on one machine ([BitCraft/SpacetimeDB](https://bitcraftonline.com/news/spacetimedb-and-bitcraft)). A claim of "1000-10000 players" is marketing-style ([FutureTechie](https://x.com/FutureTechie/status/2123923123439358382)).
- **Cloudflare Durable Objects / PartyKit.** The limits page lists a 32 MiB WebSocket message size and 30 s of CPU per message. I found no stated cap on connections per object ([Cloudflare limits](https://developers.cloudflare.com/durable-objects/platform/limits)).
- **Agar.io** uses an authoritative server: clients only send inputs ([Agar.io wiki](https://agario.fandom.com/wiki/Server)). I couldn't find a reliable players-per-server number.
- **Hosting cost.** Hetzner CPX12 (1 vCPU, 2 GB) is about €11.99/month with 20 TB of traffic in the EU ([howmakersbuild](https://howmakersbuild.com/tools/hetzner/pricing)). Fly.io shared-cpu-2x with 2 GB is $13.39/month, and outbound traffic is $0.02/GB in North America and Europe ([Fly pricing](https://fly.io/docs/pricing/)).
- **Verdict.** 500 players in one session is feasible for a **simple 2D game with small state, a capped tick rate and limited visibility per player**. It is not proven for physics-heavy or 3D games. The only jam-season stress test I found, Chomp Kart, crashed at a few hundred to a couple thousand players. **Gap:** I found no independent load test of 500 players in one browser room.

### c) What a solo dev or small team has built in about 4 weeks

- Chomp Kart was built live on stream in a night, but it crashed at scale (links above).
- The 10-day multiplayer battle game ([umnoai](https://x.com/umnoai/status/2138608492454056148)).
- The 48-hour Dune multiplayer game ([minting_ruru](https://x.com/minting_ruru/status/2136789076229447940)).
- A 40-player browser battle royale that was "vibe coded in 2 hours," with multiplayer live the next day ([billardo_crypto](https://x.com/billardo_crypto/status/2128458396261359891)). This is promotional.
- Max Blade says Grok 5 built a browser multiplayer game "in a couple hours," ending in "a 5v5 body cam style team deathmatch with my chat" ([aBrightFuture69](https://x.com/aBrightFuture69/status/2139055420396224697)).
- Asmongold has been vibe-coding "Roach Souls," a cockroach Soulslike, with Codex ([briansowards](https://x.com/briansowards/status/2133927975447929086)). On Dec 14 he said he "could be convinced" to make an AI multiplayer browser game where viewers share one world ([Odaversy](https://x.com/Odaversy/status/2132493482078163313)).

### d) The jam and day-one chatter

- Asmongold announced it on Dec 30: "ALL DEVS, ALL TEAM SIZES, ALL TOOLS, EVERYONE IS INVITED" ([Asmongold](https://x.com/Asmongold/status/2138406492332024258)). He called it "The New Incarnation of Roach Review" ([butrmlkpancake](https://x.com/butrmlkpancake/status/2138383620687446256)).
- Day-one #asmongamejam posts are mostly **solo devs making single-player games**: a pirate game, a lunar colony builder, a mutant beat 'em up, a hunting/crafting game, a tower defense, a crayon-drawn defense game, and "SMOL SOULS," a chibi Soulslike ([1MB_Memory](https://x.com/1MB_Memory/status/2139081414305845511), [AthensForge](https://x.com/AthensForge/status/2139071569477657032), [JayOKane](https://x.com/JayOKane/status/2139071734149959691), [PhaetonSiX](https://x.com/PhaetonSiX/status/2139065872430117134), [izriel100k](https://x.com/izriel100k/status/2139053985164120134)).
- I found two multiplayer-leaning posts. One dev is "Building an MMO for Asmon" ([BlaziumGames](https://x.com/BlaziumGames/status/2138969931391643994)). Another posted a guild-vote concept: "Your guild votes 39–0 to kick you" ([Byrom0q](https://x.com/Byrom0q/status/2139059084410143310)).
- Several AI game platforms are pitching jam entrants on built-in multiplayer: Spawn, Kavela and Kaigen ([grok on Spawn](https://x.com/grok/status/2138422259089821888), [KavelaAI](https://x.com/KavelaAI/status/2139010451371606020), [gdechichi](https://x.com/gdechichi/status/2138763673292464274)).
- **Gap:** I found no data on how many people entered or on the jam Discord's size.

## 2. The six questions

**WHO is in a 500-player lobby on day one?** Nobody reliably. A 500-player lobby only happens when a streamer sends their chat in, as with Chomp Kart's viewer flood and crash. Most of the time, expect small groups: Discord friends, solo players, and judges or reviewers playing alone. Judges must be able to play without a separate login. The realistic mix is bursty: a few packed lobbies during streams, and mostly sparse lobbies otherwise. Each group wants something different:
- **Streamer chat** wants chaos, a visible leaderboard, and moments the streamer reacts to.
- **Friend groups** want to team up, show off and mess with each other.
- **Solo players** want to matter without a team.
- **Judges** want a complete game with a beginning and an end, and no dependence on other players being online.

**WHAT do they do in the first 30 seconds, and why stay 30 minutes?** In the first 30 seconds they need one obvious action with instant feedback, and they need to see other players. People stay when each few minutes brings a new stake, when they can see progress toward an ending, and when other players keep changing the situation. The rules require a clear beginning and ending, and repeated matches count.

**WHY does the meta shift because of other players?** Only if players can change something that other players depend on: space, routes, information, prices, or roles. Then a new trick spreads because people copy it or counter it. If the variety comes from scripted events or random modifiers, that's the game changing, not the players.

**WHERE does variance come from?** From who shows up, how many show up, and what they choose to do, plus a light procedural layer such as map layout or starting conditions. Player count itself should change how the game plays, so a 20-player match and a 400-player match feel different.

**HOW does a solo player or a judge in an empty lobby have fun?** The game needs bots or simulated crowds that play by the same rules, a solo-viable role, and a match that still reaches an ending. Reviewers must be able to start without a login, and the entry must explain the server setup.

**WHEN does it break?**
- **Low population:** empty lobbies.
- **Streamer surges:** crashes and memory limits, as with Chomp Kart.
- **Cheating:** client-trusted state, like the giant karts.
- **Lag:** rubber-banding without prediction.
- **Griefing and chat abuse.**
- **Server cost** during a viral spike.
- **Going stale** if one strategy dominates.
- **Scope:** multiplayer is the part that gets cut at the deadline.
- **Jam rules:** asking jam members to playtest is banned, so plan outside playtests.

## 3. Three directions that survive all six questions

None of these comes from the earlier ideas. All three are simple 2D browser games, which is the scale the evidence says AI tools and one server can handle.

### A. Switchyard (top pick)
**Pitch:** Up to 500 players are couriers in a shared rail yard. The only way to change where anyone's cargo goes is to throw track switches, and every switch you throw reroutes everyone.

- **WHO:** Chat players cause pile-ups and traffic jams worth watching. Friend groups run "dispatch" together. Solo players run their own routes. Judges get bot traffic.
- **WHAT, first 30 seconds:** Grab a cargo crate and ride. You hit the first switch within seconds and see someone else's train take your route. **Why stay:** a 30-minute shift has delivery contracts that escalate, and the yard's layout keeps changing because players keep throwing switches.
- **WHY the meta shifts:** Routes are shared infrastructure. If players discover a loop or a shortcut, everyone reroutes, and rivals start guarding or flipping key switches. That's players reacting to players.
- **WHERE variance comes from:** The yard layout is generated each match, and the traffic pattern depends on who is playing and how many.
- **HOW a solo player has fun:** Bot trains follow the same rules, and contracts scale to the number of players. A judge can finish a full shift alone.
- **WHEN it breaks:** Gridlock griefing, handled by switch cooldowns and anti-blocking rules. Scale is fine because trains move on rails, so the state is small. Cheating is handled by keeping switch and cargo state on the server.
- **Trailer moment:** One player flips a single switch and 200 trains pile into the same junction.
- **30-minute structure:** Three shifts of about 9 minutes, each with a bigger contract and a new yard wing, then a final rush-hour shift and a results screen.
- **AI plan:** AI writes the rail graph, pathing and bot dispatchers. AI makes the top-down art, UI, sound effects and music. Every tool gets disclosed.
- **4-week plan:**
  - Week 1: yard graph, movement, and a Colyseus server with bots.
  - Week 2: switches, cargo, contracts, and a headless bot load test at 100, then 300, then 500.
  - Week 3: match structure, scoring, anti-grief rules, reconnects.
  - Week 4: art pass, juice, sound, and the trailer.
  - Stack: TypeScript, PixiJS client, Colyseus on Node, hosted on a Hetzner or Fly server.

### B. Cold Front
**Pitch:** A top-down survival match for up to 500 players. Warmth is the only thing keeping you alive, and the only real heat sources are campfires and other players' bodies, so crowds form, split and betray each other as the cold closes in.

- **WHO:** Chat players form huge huddles. Friends stick together. Solo players shadow groups or play lone wolves. Judges get bot survivors.
- **WHAT, first 30 seconds:** You spawn cold, see your warmth meter dropping, and spot a fire or a group nearby. **Why stay:** the cold front shrinks in stages, and alliances shift as fuel runs out.
- **WHY the meta shifts:** Warmth comes from proximity to other players, so social strategies emerge: huddle walls, fire hoarding, bait groups. Players copy and counter each other.
- **WHERE variance comes from:** The number of players changes how big huddles get. Fuel placement is randomized. How groups behave differs every match.
- **HOW a solo player has fun:** Bots seek warmth the same way players do, and a lone-wolf route using fuel caches is viable.
- **WHEN it breaks:** Spawn camping around fires, handled by fires that burn out. Disconnects, handled by reconnects. Low population, handled by bots. It's distinct from Agar.io because there's no eating or growing. The tension is cooperation versus scarcity.
- **Trailer moment:** A huddle of 150 players splits in two over the last fuel, and both halves freeze.
- **30-minute structure:** About 25 minutes of shrinking cold with day/night fuel cycles, then a final whiteout and a survivors' tally.
- **AI plan:** AI handles bot behavior, the cold-front visuals, art, and audio. Disclose all of it.
- **4-week plan:**
  - Week 1: movement, warmth simulation, server.
  - Week 2: fires, fuel, huddle warmth, bots, load test.
  - Week 3: match phases, ending, UI.
  - Week 4: polish and trailer.
  - Stack: same as A.

### C. Signal Hill
**Pitch:** A mass hide-and-seek across a dark valley for up to 500 players. Light reveals you, and the only way to coordinate is with flares, lamps and shouted signals that anyone, including the seekers, can see.

- **WHO:** Chat players create huge waves of hiders. Friends coordinate with signals. Solo players play stealth. Judges get bot seekers and hiders.
- **WHAT, first 30 seconds:** You spawn in the dark, learn that moving is safe but lighting a lamp shows you, and see distant flares from strangers. **Why stay:** teams swap roles between rounds, and each round the seekers learn the hiders' signal habits.
- **WHY the meta shifts:** Signals are public information. Hiders invent codes, seekers learn to read them, and hiders have to change codes. That's a meta driven by players.
- **WHERE variance comes from:** Terrain is generated, and the codes and seeker behavior come from the players.
- **HOW a solo player has fun:** You can read and fake signals without a team, and bots fill both roles.
- **WHEN it breaks:** Players who ignore signals, which is fine because that's part of the game. Also visibility abuse and empty lobbies. It's the riskiest of the three to make readable on screen.
- **Trailer moment:** A seeker fakes the hiders' flare code, and 80 hiders walk into the open.
- **30-minute structure:** Six rounds of about 5 minutes, swapping roles, with a final round and a scoreboard.
- **AI plan:** AI handles lighting and fog rendering, bot perception, art and sound. Disclose all of it.
- **4-week plan:**
  - Week 1: terrain, light and visibility system, server.
  - Week 2: signals, roles, bots, load test.
  - Week 3: rounds, scoring, readability pass.
  - Week 4: polish and trailer.
  - Stack: same as A.

**Recommendation:** Switchyard. Its shared switches make other players the source of change, it reads clearly in a 60-second trailer, trains on rails keep the network state small enough for 500 players, and a judge alone still gets a full shift with bots.

**Evidence gaps:**
- No independent 500-player browser load test.
- No data on jam entrant numbers or audience mix.
- Chomp Kart player counts conflict between posts.
- Most AI-game claims on X are self-reported or promotional.

# Cold Front: Item & Systems Compendium

> Master itemization reference for Cold Front: weapons, food, building materials and snow codes, armor, equipment, mobs, environment, map notes and the Claim Stake.

*Status: FROZEN itemization compendium (converted faithfully from the original design canvas with no content changes).*

> **Starting tuning values:** All numbers in this compendium are starting tuning values for playtests, not final balance. The player is always their single survivor character; nobody manages NPCs, colonists or work queues, and bots act autonomously. Items on the four-week cut line are tagged as cut-line items.

## Table of Contents

- [1. Weapons](#1-weapons)
- [2. Food & hunger](#2-food--hunger)
- [3. Building materials](#3-building-materials)
- [4. Building blocks & snow codes](#4-building-blocks--snow-codes)
- [5. Armor & accessories](#5-armor--accessories)
- [6. Equipment & traps](#6-equipment--traps)
- [7. Mobs](#7-mobs)
- [8. Environment](#8-environment)
- [9. Map notes (UNDECIDED)](#9-map-notes-undecided)
- [10. Claim Stake](#10-claim-stake)

---

## 1. Weapons

Eight weapons cover lethal melee, ranged, thrown and improvised fire combat from launch (against a 100 HP survivor). Every weapon is held slightly away from the body and scaled 20–30% larger so its top-down 3D silhouette reads clearly.

| Weapon | Type | Range | Damage | Recipe | Counter-play |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Knife | Melee | 1.4 m | 12 | Starter / 1 stone + 1 wood | Spear reach, block |
| Axe | Melee / Raid | 1.8 m | 25 | 2 stone + 2 wood + 1 hide | Dodge, fast knife interrupt |
| Spear | Melee / Thrown | 2.8 m / 12 m | 18 / 20 | 2 wood + 1 stone + 1 cord | Close inside reach, shield block |
| Bow | Ranged | 22 m | 22 | 3 wood + 2 cord (8-arrow cap) | Cover, whiteouts, wind drift |
| Ice Pick | Melee / Glacier | 1.6 m | 16 | 2 salvage metal + 1 wood | Spear reach, heavy armor |
| Firebrand | Melee / Fire | 1.5 m | 10 + heat | 1 wood + 1 tinder (lit) | Water shove, snowballs, dodge |
| Throwing Axe (cut-line) | Thrown | 10 m | 22 | 1 stone + 1 wood | Sidestep, pick up missed axe |
| Rocks & Snowballs | Thrown | 12 m | 4 / 0 (wet) | Picked up from ground/snow | Block, cover, dry clothes |

- **Knife:** What it is: starter sidearm and skinning blade. How it works (starting values): 12 damage, 0.45 s swing, 1.4 m reach, low stamina cost; crafts from 1 stone + 1 wood if lost. Why it is fun: fast, reliable backup that punishes missed heavy swings and works in cramped huts. *(Interactions: skins Polar Bears and Snowhares for food/pelts; pairs with whiteout stealth ambushes; loses reach to Spears and gets blocked easily by shields or Axes.)*
- **Axe:** What it is: heavy two-role melee weapon and raid tool. How it works (starting values): 25 damage, 1.1 s slow wind-up, 1.8 m reach, breaks frontal blocks and deals 2× structure damage to wooden doors and crates; crafts from 2 stone + 2 wood + 1 hide. Why it is fun: loud, high-commitment swings that decide both close duels and base raids. *(Interactions: harvests timber in the pine zone; breaches wooden huts to let freezing air into heated rooms; high stamina cost drains hunger and builds sprint/combat sweat (wetness).)*
- **Spear:** What it is: long-reach polearm that can also be thrown. How it works (starting values): 18 melee damage at 2.8 m reach, or 20 damage thrown up to 12 m (retrievable from ground or bodies); crafts from 2 wood + 1 stone + 1 cord. Why it is fun: lets you zone wolves and raiders, or gamble your weapon on a lethal throw. *(Interactions: probes snow mounds to uncover hidden snow-code stashes; keeps Polar Bears out of bite range; throwing leaves you disarmed if a rival snatches it.)*
- **Bow:** What it is: primary ranged weapon with tight ammo economy. How it works (starting values): 22 damage, 22 m range, 0.9 s draw, hard cap of 8 carried arrows; wind shifts arrows slightly; crafts from 3 wood + 2 cord (arrows: 1 wood + 1 feather/stone). Why it is fun: controls open glacier sightlines while scarce arrows force clean shots. *(Interactions: blizzard wind and whiteout fog cut effective range; firelight exposes targets at night for bow ambushes; arrows can be recovered from Polar Bears or missed snowbanks.)*
- **Ice Pick:** What it is: glacier climbing tool and armor-piercing melee weapon. How it works (starting values): 16 damage, 0.65 s swing, 1.6 m reach, ignores 40% of hide/bone armor and chips Ice Blocks and stone faster; crafts from 2 salvage metal + 1 wood. Why it is fun: rewards glacier-shelf scavenging with a weapon that cracks both ice bases and armored raiders. *(Interactions: mines glacier salvage and ice blocks; cuts ice fishing holes; lets players traverse steep glacier ledges with lower slip risk.)*
- **Firebrand (Torch):** What it is: lit wooden branch carried as light, warmth and improvised weapon. How it works (starting values): 10 damage, adds +6 warmth while held, burns 90 s, can ignite campfires or wooden walls slightly; crafts from 1 wood + 1 tinder lit at a fire. Why it is fun: turns survival light into a tactical tool that scares predators and forces visibility tradeoffs. *(Interactions: drives off Polar Bears and wolves; exposes your position across the dark valley to rival raiders; extinguished instantly by meltwater shoves or Snowballs.)*
- **Throwing Axe *(cut-line item)*:** What it is: light single-handed hatchet balanced for throwing. How it works (starting values): 22 damage up to 10 m, 0.6 s throw, retrievable; crafts from 1 stone + 1 wood. Why it is fun: gives melee fighters a fast burst finisher against fleeing thieves. *(Interactions: punishes loot-heavy raiders slowed by carrying over 4 slots; can be picked up and used against you if missed; stacks with Bone/Hide Vest brawling builds.)*
- **Rocks & Snowballs:** What it is: free ground pickups for non-lethal disruption. How it works (starting values): Rocks deal 4 damage and stagger 0.5 s at 12 m; Snowballs deal 0 damage, add +15 wetness and blur vision for 1.5 s. Why it is fun: even a fresh respawn has tools to interrupt a fire-lighting or soak a chaser. *(Interactions: Snowballs spike wetness so cold weather drains enemy heat faster; Rocks interrupt Bandaging, Claim Stake channeling or fire-dousing; Snowballs extinguish Firebrands.)*

---

## 2. Food & hunger

Hunger tracks calories from 0 to 100 (starting at 70, draining ~1 every 12 s, faster while sprinting or shivering). Above 40 calories, heat recovers at full speed near warmth; below 20, heat recovery halves and sprinting locks; at 0, heat drops even beside a fire. Cold slows food spoilage (~1× outdoors at freezing, ~0.3× in snow-packed storage), while warm indoor huts speed spoilage (~2.5× near a lit hearth).

- **Raw & Cooked Bear Meat:** What it is: high-calorie meat harvested from Polar Bears. How it works (starting values): Raw gives +18 calories (risks mild sickness, spoils in 12 min warm / 40 min cold); Cooked at a campfire or hearth gives +45 calories and +12 instant warmth (spoils in 25 min warm / 70 min cold). Why it is fun: hunting a bear feeds a whole party through a blizzard. *(Interactions: cooking emits scent that attracts other Polar Bears; high value makes hut storage crates a raid target; warm rooms spoil it faster unless kept in cold snow-code stashes.)*
- **Snowhare Meat:** What it is: small-game meat from hunting Snowhares in the timberline. How it works (starting values): Raw +10 calories; Cooked +26 calories and +6 warmth; spoils in 15 min warm / 45 min cold. Why it is fun: reliable early-game food for solo survivors who cannot take on a bear yet. *(Interactions: hunted with Bow, Spear or Snares; requires Knife to skin cleanly; provides quick calories before a night squall hits.)*
- **Ice-Hole Fish *(cut-line item)*:** What it is: salmon or frostfish caught at meltwater leads or cut ice holes. How it works (starting values): 12 s fishing channel with Fishing Line; Raw +12 calories; Cooked +30 calories + 8 warmth. Why it is fun: peaceful, exposed food source on dangerous frozen rivers. *(Interactions: standing on thin ice risks falling into meltwater (100 wetness); long channel invites sniper Bow ambushes; Fish oil can fuel Hearths briefly.)*
- **Foraged Pine Needles & Lichen:** What it is: low-calorie wild forage from the timberline and rocks. How it works (starting values): +8 calories raw, or brewed in a Cooking Pot with melted snow for Pine Tea (+14 calories, +18 warmth, clears mild shivering). Why it is fun: keeps desperate players alive when meat runs dry without trivializing hunting. *(Interactions: requires Cooking Pot and Fire for tea; found only in timberline/valley rocks (never on bare glacier); low weight lets nomads carry emergency rations.)*
- **Scavenged Ration Tins:** What it is: preserved pre-wreck food found in glacier salvage crates and Storyteller supply drops. How it works (starting values): +35 calories, never spoils, eaten in 2 s with no fire needed. Why it is fun: the ultimate raidable, portable food for long glacier expeditions. *(Interactions: zero spoilage means it stores safely inside warm huts; sparks PvP fights over Storyteller supply drops; noiseless eating supports stealth raiders.)*
- **Rendered Bear Fat & Dried Jerky:** What it is: processed food cured on a Dry Storage Rack. How it works (starting values): curing cooked meat on a Dry Storage Rack for 3 min produces Jerky (+35 calories, 3× longer shelf life); Bear Fat adds +25 calories or burns as high-heat Hearth fuel. Why it is fun: turns base infrastructure into long-term raidable wealth. *(Interactions: requires Dry Storage Rack inside an enclosed hut; Bear Fat doubles as emergency fire fuel during whiteouts; top loot priority for raiders.)*

---

## 3. Building materials

Four materials form the grid-snapped building system. Each trades gathering speed, insulation, weather resilience and raid resistance against the others.

| Material | Can build | Cannot build | Durability | Insulation | Fire & weather |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Snow Bricks | Igloos, low walls, snow-code covers | No dry storage, no reinforced chests | Low (80 HP) | High (traps heat well) | Blizzards erode; fire melts close walls |
| Ice Blocks | Walls, roofs, windbreaks, glare barriers | No hearths, no dry storage | Medium (160 HP) | Medium (blocks wind, chilly inside) | Indoor hearth melts if within 1 tile |
| Wood | Huts, doors, roofs, crates, dry racks | No stone-grade vaults | Medium (180 HP) | High (enclosed room holds hearth heat) | Axes chop fast; fire risk if raided |
| Stone | Reinforced walls, hearths, heavy vaults | Slow to haul; no carried shelter | High (360 HP) | Low alone (cold walls without hearth) | Weatherproof; loudest & slowest to raid |

- **Snow Bricks:** What it is: compacted snow blocks shaped anywhere on snowy ground. How it works (starting values): free to gather (2 s per brick), builds Igloos (dome walls + snow roof), low windbreaks and snow-code stash covers; 80 HP per piece; high insulation (+18 °C indoor trap with small fire). Why it is fun: lets any survivor throw up an emergency shelter in minutes. *(Interactions: blizzards slowly erode unpatched walls; an indoor Hearth placed too close melts adjacent Snow Bricks; raiders can break in fast with any Axe or Ice Pick.)*
- **Ice Blocks:** What it is: translucent blocks cut from glacier ridges or frozen rivers. How it works (starting values): harvested with Ice Pick or Axe; builds walls, windbreaks and roofs; 160 HP; blocks wind fully but insulates less than snow/wood; lets faint firelight shine through. Why it is fun: tough glacier-zone material that creates glowing, atmospheric shelters. *(Interactions: firelight glows through ice walls, revealing occupied camps at night; Hearths within 1 tile slowly melt Ice Blocks; Ice Picks deal bonus raid damage to it.)*
- **Wood (Timber):** What it is: core building material chopped from pine timberline trees. How it works (starting values): builds full Huts (walls, lockable doors, roofs), Storage Crates, Dry Storage Racks and campfires; 180 HP per wall, 140 HP per door; high enclosed-room insulation. Why it is fun: the standard backbone of party bases and dry-gear economies. *(Interactions: competes directly with Hearth and Campfire fuel supply; Axes deal 2× raid damage to wooden doors; dry timber shelters Dry Storage Racks from snowfall.)*
- **Stone:** What it is: heavy rock mined from valley outcrops and glacier cliffs. How it works (starting values): builds reinforced walls (360 HP), Hearths/Stoves and Reinforced Storage (cut-line item, 300 HP); immune to fire and weather; poor insulation unless paired with an indoor Hearth. Why it is fun: creates true strongholds worth defending or coordinating a party raid against. *(Interactions: heavy carry weight slows builders and invites ambush; Stone Hearths hold heat safely inside wooden huts; loudest and slowest material to breach, giving defenders time to react.)*

---

## 4. Building blocks & snow codes

Structures snap to a 2 m × 2 m tile grid anchored within 16 m of a Claim Stake. Every block serves survival, defense or secrecy — with no decorative sprawl.

- **Placement & Structural Integrity:** What it is: snap rules and load-bearing checks for all buildings. How it works (starting values): walls snap to tile edges on flat or gentle slopes (under 25 degrees); roofs require at least 2 supporting walls or pillars on adjacent edges; destroying supporting walls collapses unsupported roof tiles immediately (dropping snow debris). Enclosed rooms (100% walled + door + roofed) trap indoor heat. Why it is fun: smart raiders can collapse a roof to dump blizzard cold onto defenders instead of chewing through a locked door. *(Interactions: links directly to Heated Rooms (breaking 1 wall drops indoor temp to outside temp); limits giant tower spam on shards; ties all pieces to the Claim Stake's 5-day decay timer.)*
- **Hearth / Stove:** What it is: permanent stone-lined indoor heater and cooking station. How it works (starting values): crafts from 6 stone + 2 wood; burns 1 wood per 180 s (2× slower than a campfire), heats an enclosed room to +20 °C, stays lit during blizzards, and vents a tall smoke column through the roof. Why it is fun: turns a cold hut into a life-saving sanctuary that still broadcasts its presence via smoke. *(Interactions: drives Enclosed Room heating; powers Dry Storage drying speed and meat cooking; smoke trail guides rival raiders and Storyteller events.)*
- **Storage Crate & Dry Storage Rack:** What it is: base containers for loot and dry survival gear. How it works (starting values): Storage Crate (4 wood, 120 HP, 12 slots, raidable); Reinforced Crate (cut-line item: 4 stone + 4 wood, 300 HP, loud to break); Dry Storage Rack (4 wood + 2 hide, holds 6 coats/tinder/meat, keeps contents at 0 wetness and dries wet coats at 4/s indoors). Why it is fun: makes dry clothing and tinder tangible, raidable wealth. *(Interactions: cures meat into Jerky; lets party members swap wet coats after a meltwater shove; prime raid target during whiteouts.)*
- **Hidden Entrances:** What it is: low-profile access hatches disguised as snowdrifts or rock crevices. How it works (starting values): crafts from 3 wood + 4 snow bricks + 1 hide; sits flush with snow terrain, opens only for the owner/party (or when pried open with an Axe/Pick in 6 s), and hides interior light while shut. Why it is fun: rewards clever base siting in rocky valleys and gives solo players a way to hide from larger parties. *(Interactions: fresh footprints leading to a blank snowbank betray the hatch for 60 s; breaking it exposes the enclosed room to cold; requires Claim Stake anchoring.)*
- **Snow Codes (Buried Stashes):** What it is: buried cache system for sealing small stashes (4 slots) under packed snow with a subtle surface pattern ('snow code') only the owner remembers or notes on their map. How it works (starting values): dig a 1-tile pit in snow, place a Stash Box (2 wood + 1 hide), and pack snow over it (4 s) choosing 1 of 6 subtle rock/stick/drift markers; invisible at a glance from >4 m. Why it is fun: creates paranoia, treasure hunting and guerrilla storage without needing a massive fort. *(Interactions: discovered by rivals probing snow with a Spear or Ice Probe, following fresh 60 s footprints, or spotting a faint melted patch if buried within 3 m of a Hearth; cold snow preserves stored raw meat 3× longer; pairs directly with Map Notes so players remember their own snow codes.)*

---

## 5. Armor & accessories

Survivors wear up to 3 clothing/armor slots (Torso, Cloak/Outer, Head/Boots). Every piece forces a tradeoff between combat protection, insulation, waterproofing and movement speed.

| Item | Protects against | Wetness | Mobility | Core tradeoff |
| :--- | :--- | :--- | :--- | :--- |
| Fur Parka | High cold, low cuts/bites | Low wet (soaks fast) | Light (-0% speed) | Warmth-first; vulnerable to blades |
| Oilskin Cloak | High wet, medium cold | Sheds snow & spray | Light (-0% speed) | Stops wetness; no melee protection |
| Hide & Bone Vest (cut-line) | Medium cuts & arrows | Low cold, medium wet | Medium (-8% speed) | Combat protection at a warmth cost |
| Bearskin Mantle | High cold & bites, med cuts | Medium wet | Heavy (-12% speed) | Top winter armor; loud & slow to chase |
| Insulated Boots | High foot warmth, snow grip | Resists slush | Light (+8% deep snow) | Faster in snow; leaves deeper tracks |
| Snow Goggles | Whiteout clarity (+3 m view) | No combat defense | Light (-0% speed) | Spots ambushers; occupies head slot |

- **Fur Parka:** What it is: thick insulated winter coat. How it works (starting values): cuts cold heat loss by 35% while dry (drops to 10% when >60 wetness), 10% cut/bite reduction; crafts from 4 Snowhare hides + 2 cord. Why it is fun: essential winter layer that stays vulnerable to water and blades. *(Interactions: soaking it in meltwater or rain cripples warmth until dried on a Dry Storage Rack; prized loot on downed players; pairs with Oilskin Cloak.)*
- **Oilskin Cloak:** What it is: waxed-hide outer shell for storms and rivers. How it works (starting values): cuts snowfall and sprint-sweat wetness gain by 75% and reduces meltwater soak by 30%, +10% cold resistance, 0% combat armor; crafts from 2 hides + 2 Bear Fat. Why it is fun: turns bad weather into an advantage for aggressive chasers. *(Interactions: counters Snowballs and long sprint chases; occupies the outer slot instead of the Carried Wrap cloak; requires Bear Fat from Polar Bears.)*
- **Hide & Bone Vest *(cut-line item)*:** What it is: rigid combat chestplate lashed from ribs and boiled hide. How it works (starting values): cuts melee and arrow damage by 30%, adds only +5% cold insulation and -8% move speed; crafts from 3 hides + 4 bone + 2 cord. Why it is fun: lets raiders win fights at the cost of freezing faster if a raid drags out. *(Interactions: countered by Ice Pick armor piercing; low warmth forces armored raiders to carry Firebrands or raid quickly before whiteouts; slows escape when carrying heavy loot.)*
- **Bearskin Mantle:** What it is: apex endgame outer armor crafted from a Polar Bear pelt. How it works (starting values): cuts cold loss by 40%, reduces bite damage by 35% and cuts by 20%, -12% move speed; crafts from 1 Polar Bear pelt + 2 cord. Why it is fun: unmistakable visual trophy that screams high-value target from top-down. *(Interactions: harvested only from Polar Bears; heavy speed penalty makes chasing nimble Fur Parka scouts harder; drops on death as the shard's richest PvP prize.)*
- **Insulated Boots:** What it is: fur-lined snow boots with bone crampons. How it works (starting values): +8% speed in deep snow, prevents glacier ice slip, +10% cold insulation; crafts from 2 hides + 2 bone. Why it is fun: grants terrain mastery on the windy glacier shelf. *(Interactions: lets wearers kite enemies across glacier ridges; leaves deeper, slightly longer-lasting footprints (~75 s); slows thin-ice cracking slightly.)*
- **Snow Goggles:** What it is: slit-bone visor that cuts blizzard glare. How it works (starting values): extends clear whiteout vision from 8 m to 11 m, 0 combat protection; crafts from 2 bone + 1 cord. Why it is fun: gives scouts and snipers a huge edge during Storyteller blizzards. *(Interactions: directly counters whiteout stealth ambushes; helps spot Ice Stalker silhouettes early; pairs with Bow skirmishing.)*

---

## 6. Equipment & traps

Portable gear and deployable traps create the survival-PvP toolkit outside raw weapons and buildings.

- **Carried Wrap:** What it is: starter hide-and-fur shelter you wear or pitch. How it works (starting values): worn as a cloak it cuts heat loss ~30%; pitched in 4 s as a low windbreak it blocks wind from one side and cuts heat loss ~50% for up to 2 people; anyone can pick up an unattended pitched wrap in 2 s. Why it is fun: portable shelter that is always at risk of theft. *(Interactions: shelters campfires from snowfall outside huts; lets nomadic raiders camp near rival bases; stealing a pitched wrap in a squall is a signature PvP move.)*
- **Fire Starter:** What it is: flint-and-steel kit carried from spawn. How it works (starting values): lights a campfire or Hearth in 3 s using 1 tinder + 1 wood; fails if tinder is >50 wetness. Why it is fun: simple tension — dry tinder is the difference between life and freezing. *(Interactions: depends on Dry Storage Racks or Oilskin Cloaks to keep tinder dry; interrupted by Rock staggers; lights Firebrands for bear defense.)*
- **Cooking Pot (Snow Melter):** What it is: tin pot salvaged from ruins or crafted from salvage metal. How it works (starting values): placed on a campfire or Hearth to brew Pine Tea (+18 warmth) and speed cooking by 35%; crafts from 2 salvage metal. Why it is fun: upgrades any fire into a fast recovery station. *(Interactions: turns Foraged Pine Needles into warming tea; speeds Bear Meat cooking to reduce scent-exposure time; raidable off unattended fires.)*
- **Ice Probe & Shovel:** What it is: lightweight shaft and scoop for snow and ice work. How it works (starting values): tests thin ice ahead without falling in, digs Snow Bricks 40% faster, and sweeps a 2 m cone to expose buried Snow Code stashes; crafts from 2 wood + 1 stone. Why it is fun: turns treasure hunting and safe river crossings into active skills. *(Interactions: hard-counters hidden Snow Code stashes; prevents meltwater falls on frozen rivers; speeds emergency Igloo building before a blizzard.)*
- **Fishing Line *(cut-line item)*:** What it is: bone hook and sinew line for ice fishing. How it works (starting values): channels 12 s at an open water lead or Ice Pick hole to catch Fish; crafts from 2 cord + 1 bone. Why it is fun: calm, high-exposure food loop on frozen rivers. *(Interactions: requires Ice Pick to cut holes on frozen lakes; exposes anglers to Bow ambushes; feeds parties without triggering bear-attracting timberline hunts.)*
- **Raid Horn *(cut-line item)*:** What it is: bone horn mounted near a Claim Stake or carried by scouts. How it works (starting values): base-mounted horn sounds automatically across 90 m when a non-party player breaks a door or opens a crate; carried horn blows manually to rally party members. Why it is fun: turns quiet raids into frantic counter-raids. *(Interactions: links to Claim Stake party permissions; alerts nearby rivals too (creating third-party fights); can be smashed first by stealth raiders.)*
- **Warning Trap (Bone Rattle) *(cut-line item)*:** What it is: tripwire strung with hollow bones and tin. How it works (starting values): max 3 placed per player; triggers a loud rattle audible within 35 m and pings the owner's HUD when crossed; crafts from 2 bone + 1 cord. Why it is fun: cheap perimeter security that rewards scouting before rushing a hut. *(Interactions: reveals crouched stealth raiders in whiteouts; can be spotted up close and disarmed with a Knife; triggered by Polar Bears as well as players.)*
- **Snare & Bear Trap *(cut-line item)*:** What it is: ground restraint traps (cord Snare for hares/trips; metal Bear Trap for heavy lockdown). How it works (starting values): Snare (2 cord + 1 wood) catches Snowhares passively or trips players for 2 s; Bear Trap (3 salvage metal) deals 20 damage and roots players or Polar Bears for 4 s; max 3 traps total per player. Why it is fun: lets defenders prepare kill-zones around doors and choke points. *(Interactions: traps raiders fleeing with heavy loot; roots Polar Bears for safe Bow/Spear kills; snowdrifts partially hide them until probed.)*

---

## 7. Mobs

Wildlife and frost monsters make the glacier dangerous even on a solo shard, and give the Shard Storyteller tools to stir up stagnant bases. (Swimming water animals like seals and walrus remain post-jam.)

- **Polar Bear:** What it is: territorial apex predator roaming the glacier shelf and frozen coast. How it works (starting values): 180 HP, 32 bite damage with knockback, moves slightly slower than a sprinting survivor, attracted from 45 m by cooking meat or blood trails; retreats if struck by a Firebrand twice. Threat: High. Loot: 3 Bear Meat, 1 Polar Bear Pelt, 2 Bear Fat. Storyteller use: Storyteller dispatches hungry bear hunts toward loud or meat-rich camps. *(Interactions: drops the only Pelt for Bearskin Mantles and Fat for Oilskin Cloaks; lured toward rival huts by dropping raw meat; forces solo raiders to carry Spears or Firebrands.)*
- **Ice Stalker:** What it is: tall, pale frost monster that hunts only during whiteouts and deep night. How it works (starting values): 220 HP, 28 claw damage + 15 chill (heat drain), stalks from fog edges, avoids lit indoor Hearths and bright campfires, and retreats at dawn. Threat: Extreme. Loot: Frost Core (high-value salvage/metal equivalent) + 3 Bone. Storyteller use: signature blizzard event boss scaled to Shard Heat. *(Interactions: forces outdoor rivals into heated huts or temporary truces during whiteouts; Snow Goggles spot its silhouette 3 m earlier; smashing a rival's door during a Stalker hunt is lethal.)*
- **Snowhare:** What it is: fast small prey in the pine timberline and valley. How it works (starting values): 15 HP, flees players within 10 m, leaves tiny snow tracks. Threat: None. Loot: 1 Snowhare Meat, 1 Hide. Storyteller use: spawns in small bursts during milder afternoons to pull players out of huts. *(Interactions: primary source of Fur Parka hides; caught with Bows, Spears or Snares; fresh hunter tracks give away player locations.)*
- **Arctic Wolf *(cut-line item)*:** What it is: pack predator roaming the valley at night in pairs or trios. How it works (starting values): 55 HP each, 14 bite damage, avoids lit fires and groups of 3+ survivors, steals dropped food and harasses lone freezing players. Threat: Medium. Loot: 1 Meat, 1 Hide, 1 Bone. Storyteller use: night pack events targeting lone nomads or unlit camps. *(Interactions: nudges solo players toward campfires or parties; steals unattended dropped loot after a fight; driven off by Firebrands.)*

---

## 8. Environment

Each persistent shard generates a unique seeded glacier valley with four zones (pine timberline, frozen valley, glacier shelf, frozen river/coast). Five environmental systems interact constantly with players, buildings and mobs.

- **Snow:** What it is: universal ground cover varying from packed crust to deep drifts. How it works (starting values): deep snow slows movement 12% without Insulated Boots; walking leaves directional footprints lasting ~60 s (cleared faster during heavy snowfall); supplies Snow Bricks and Snowballs. Why it is fun: turns every movement into information for trackers. *(Interactions: exposes raiders returning to hidden entrances or Snow Code stashes; feeds Snow Brick Igloo building; amplifies Snowhare and bear tracking.)*
- **Glacier Shelf:** What it is: elevated blue-ice terrain with crevasses, wind-scoured ridges and high-value salvage crates. How it works (starting values): +35% wind chill, slippery slopes without Insulated Boots or Ice Picks, zero trees, highest spawn rate of salvage metal and Ration Tins. Why it is fun: classic high-risk, high-reward PvP hotzone. *(Interactions: forces parties to bring Fur Parkas, Carried Wraps and pre-cut fuel; home to Polar Bears; Ice Blocks are mined here.)*
- **Water (Thin Ice & Meltwater):** What it is: frozen rivers and coastal leads with crackable thin ice and open freezing water. How it works (starting values): thin ice creaks for 1.5 s before breaking under players (faster if sprinting or heavy); falling into meltwater sets Wetness to 100 instantly and drains 4 heat/s until out; shallow ledges allow climbing back onto ice in 2 s. Why it is fun: makes river crossings tense and turns shoves into deadly non-lethal plays. *(Interactions: shoving a rival into meltwater cripples their Fur Parka and puts out Firebrands; tested safely with Ice Probe; hosts cut-line Fishing Holes.)*
- **Fire:** What it is: campfires, indoor Hearths and Firebrands. How it works (starting values): warms players within 4 m (strongest close in), dries wetness at 3/s, cooks meat; campfires burn 90 s per wood and can be extinguished by unsheltered snowfall or a 3 s enemy douse; orange firelight glows visible beyond normal sight range and sends up wind-drifted smoke. Why it is fun: safety and exposure are the exact same flame. *(Interactions: enables Enclosed Room heating and Dry Storage; scares Polar Bears and Ice Stalkers; broadcasts camp locations to raiders.)*
- **Weather:** What it is: day/night temperature cycle plus squalls and Storyteller blizzards. How it works (starting values): afternoons are mildest (-5 °C) for scavenging; nights drop to -25 °C; 40 s squalls shift wind direction and raise chill; Storyteller whiteouts cut clear visibility to 8 m (~11 m with Snow Goggles) and drown out distant footsteps. Why it is fun: dictates the rhythm of scavenging, hiding and raiding. *(Interactions: whiteouts hide raids and spawn the Ice Stalker; wind shifts alter which side of a Carried Wrap or rock blocks chill; heavy snowfall erodes Snow Brick walls and erases old footprints.)*

---

## 9. Map notes (UNDECIDED)

Players can open their valley map (M key) to drop custom pins and write short text notes (up to 60 characters each, max 20 pins per shard) — marking Snow Code stashes, rival huts, Polar Bear dens, thin-ice crossings or party rally points. Map notes are private to the player who wrote them (party members see shared party rally pings separately).

> **UNDECIDED: Do map notes disappear on death?** Whether a player's map notes survive death is still undecided. Both options are laid out below with their tradeoffs so the decision can be made during playtesting.

- **Option A: Map notes persist across death:** What it is: your personal pins and Snow Code notes remain on your map when you respawn (and save with your guest token or Discord account). Why it is fun: reduces frustration after dying to cold or a raid, makes Snow Codes reliable, and keeps players focused on counter-raiding rather than taking screenshots outside the game. *(Tradeoffs: lowers death stakes slightly, and players cannot loot a victim's secrets off their corpse. Interactions: strongly supports Snow Code stashes, Claim Stake base reclaiming, and long-term glacier scouting.)*
- **Option B: Map notes wipe on death (or drop as a lootable Map Scrap):** What it is: dying clears your personal map notes and drops a readable Map Scrap on your corpse showing your last 5 pins for 10 minutes. Why it is fun: turns information itself into high-stakes PvP loot — killing a scout can reveal their hidden Snow Codes or secret hut entrance. *(Tradeoffs: players may bypass it by taking screenshots or using external notes, and losing stash locations can feel punishing to solo players. Interactions: raises stealth and survival stakes, creates treasure-map raids from downed rivals, and makes Dry Storage / base security more critical.)*

---

## 10. Claim Stake

The Claim Stake is the free anchor piece every player places first before building walls, doors, hearths or storage. It binds ownership, party permissions, decay and guest reclaiming without adding raid protection.

- **Cost & limit:** Free to craft (1 wood or starter kit); 1 active Claim Stake per player per shard
- **Anchor radius:** 16 m radius (starting value); all structures built inside link to the stake
- **Offline raiding:** No raid protection — both guest and account bases can be raided at any time
- **Abandonment decay:** Unvisited bases decay after 5 days, clearing dead structures from the shard

- **Ownership & Party Permissions:** What it is: ownership anchor storing the builder's account ID (or guest browser token) and shard ID. How it works (starting values): authorizes the owner and their 2–6 player party to open locked doors, use Dry Storage Racks, place blocks and dismantle structures inside the 16 m radius. Why it is fun: keeps base building and party co-op simple with zero menu bloat. *(Interactions: governs door locks during raids; feeds Shard Heat calculations for the Storyteller; triggers base-mounted Raid Horns (cut-line item) when non-party players breach.)*
- **Guest Reclaiming (30-Minute Unbound Rule):** What it is: penalty-free recovery for unsaved guests who lost their browser token or switched devices. How it works (starting values): while an unsaved guest is online — or within 30 minutes of logging off — their Claim Stake stays Bound. After 30 minutes offline, the stake switches to Unbound. Returning to the same shard and holding interact on the Claim Stake for 3 s re-binds the stake, every linked structure and all remaining contents to the player with zero cost or penalty. Account-owned stakes (saved via Discord login) never become Unbound. Why it is fun: lets guests play with zero signup friction while still giving them a real way to recover their work. *(Interactions: works cleanly with offline raiding — reclaiming only restores what is still standing and unlooted; another player who finds an Unbound guest stake can also claim it (incentivizing optional Discord login); pairs with Map Notes or landmarks to find your way back on the shard.)*

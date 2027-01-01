// Unified server-authoritative simulation engine shared between Colyseus server & Local Preview
// [SYS-WORLD-01] [SYS-WATER-01] [SYS-HEAT-01] [SYS-WET-01] [SYS-HUNGER-01] [SYS-HUDDLE-01]
// [SYS-FIRE-01] [SYS-INV-01] [BLD-01..08] [WPN-01..06, WPN-08] [ARM-01..02, ARM-04..06]
// [PVP-01..05] [SYS-MAP-01] [MOB-01..03] [STY-01] [SYS-WEATHER-01] [PTY-01] [BOT-01] [ONB-02]

import {
  ABILITY_E_COOLDOWN_SEC,
  ABILITY_Q_COOLDOWN_SEC,
  ABILITY_Q_KNOCKBACK,
  ABILITY_Q_RANGE,
  ABILITY_R_COOLDOWN_SEC,
  ABILITY_R_HEAT_BURST,
  ABILITY_W_COOLDOWN_SEC,
  ABILITY_W_DURATION_SEC,
  ABILITY_W_SPEED_MULTIPLIER,
  HEALTH_MAX,
  HEAT_MAX,
  PLAYER_SPEED,
  WORLD_SIZE,
} from "./constants.js";
import {
  applyDamage,
  computeAimAngle,
  computeKnockbackPosition,
  evaluateMeleeArc,
  tickCooldown,
} from "./combat.js";
import {
  BUILD_RECIPES,
  HEARTH_FUEL_PER_WOOD_SECONDS,
  collapseUnsupportedRoofs,
  evaluateEnclosedHeatedTiles,
  findBlockingClaimStake,
  getBuildRecipe,
  hasStructureAccess,
  stepStructures,
  tileKey,
  tileToWorld,
  worldToTile,
  type BuildingMaterial,
  type SnowCodePattern,
  type StructureKind,
  type StructurePiece,
} from "./building.js";
import {
  ITEM_DEFS,
  addItem,
  computeArmorModifiers,
  countItem,
  craftRecipe,
  createStarterInventory,
  hasIngredients,
  removeItem,
  tickInventorySpoilage,
  type ArmorSlot,
  type InventorySlot,
  type ItemId,
} from "./items.js";
import {
  MOB_STATS,
  applyFirebrandToMob,
  createMob,
  stepMobs,
  type MobEntity,
} from "./mobs.js";
import { clampWorldPosition, stepMoveTowardTarget } from "./movement.js";
import {
  createStorytellerState,
  stepStoryteller,
  type StorytellerState,
} from "./storyteller.js";
import {
  CALORIES_MAX,
  CALORIES_START,
  SPOILAGE_MULTIPLIER_COLD_STASH,
  SPOILAGE_MULTIPLIER_OUTDOORS,
  SPOILAGE_MULTIPLIER_WARM_ROOM,
  stepSurvivalTriad,
  type PitchedWrapSource,
} from "./survival.js";
import type { AbilitySlot, CombatVisualEvent, FireSource, Vec2 } from "./types.js";
import {
  findWaterPatchAt,
  generateProceduralWorld,
  getBiomeZoneAt,
  getZoneWindChillMultiplier,
  stepWaterPatches,
  type BiomeZone,
  type ResourceNode,
  type WaterPatch,
} from "./world.js";

export interface CampfireEntity extends FireSource {
  ownerId: string;
  fuelSeconds: number;
}

export interface ProjectileEntity {
  id: string;
  ownerId: string;
  kind: "arrow" | "spear" | "rock" | "snowball";
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  wetnessInflicted: number;
  staggerSec: number;
  lifeSeconds: number;
}

export interface SupplyDropEntity {
  id: string;
  x: number;
  z: number;
  looted: boolean;
  items: InventorySlot[];
}

export interface MapNote {
  id: string;
  x: number;
  z: number;
  text: string;
}

export interface PartyState {
  id: string;
  code: string;
  leaderId: string;
  memberIds: string[];
  rallyPing?: { x: number; z: number; by: string; expiresAtMs: number };
}

export interface SurvivorEntity {
  id: string;
  name: string;
  isBot: boolean;
  isBoundAccount: boolean;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  hasMoveTarget: boolean;
  facing: number;
  health: number;
  heat: number;
  wetness: number;
  calories: number;
  nearFire: boolean;
  inEnclosedRoom: boolean;
  huddleCount: number;
  zone: BiomeZone;
  attackCooldown: number;
  staggerRemaining: number;
  qCooldown: number;
  wCooldown: number;
  eCooldown: number;
  rCooldown: number;
  sprintRemaining: number;
  wrapActive: boolean;
  firebrandLit: boolean;
  equippedWeapon: ItemId;
  armor: Partial<Record<ArmorSlot, ItemId>>;
  inventory: InventorySlot[];
  mapNotes: MapNote[];
  partyId?: string;
  deaths: number;
  nightsSurvived: number;
  kills: number;
  structuresBuilt: number;
  botThinkTimer: number;
  lastActiveAtMs: number;
}

export interface SimEventMessage {
  type: "combat" | "toast" | "dawn" | "raid_alert";
  targetPlayerId?: string;
  text?: string;
  combat?: CombatVisualEvent;
}

export interface WorldSnapshotData {
  version: number;
  seed: number;
  worldSize: number;
  storyteller: StorytellerState;
  fires: CampfireEntity[];
  pitchedWraps: PitchedWrapSource[];
  structures: StructurePiece[];
  supplyDrops: SupplyDropEntity[];
  parties: PartyState[];
  savedSurvivors: Array<
    Pick<
      SurvivorEntity,
      | "id"
      | "name"
      | "isBoundAccount"
      | "x"
      | "z"
      | "health"
      | "heat"
      | "wetness"
      | "calories"
      | "equippedWeapon"
      | "armor"
      | "inventory"
      | "mapNotes"
      | "partyId"
      | "deaths"
      | "nightsSurvived"
      | "kills"
      | "structuresBuilt"
      | "lastActiveAtMs"
    >
  >;
}

export interface ViewerStateSnapshot {
  seed: number;
  worldSize: number;
  storyteller: StorytellerState;
  players: Array<{
    id: string;
    name: string;
    isBot: boolean;
    x: number;
    z: number;
    facing: number;
    health: number;
    heat: number;
    wetness: number;
    calories: number;
    nearFire: boolean;
    inEnclosedRoom: boolean;
    huddleCount: number;
    zone: BiomeZone;
    qCooldown: number;
    wCooldown: number;
    eCooldown: number;
    rCooldown: number;
    sprintRemaining: number;
    wrapActive: boolean;
    firebrandLit: boolean;
    equippedWeapon: ItemId;
    armor: Partial<Record<ArmorSlot, ItemId>>;
    partyId?: string;
    deaths: number;
    nightsSurvived: number;
    kills: number;
    structuresBuilt: number;
  }>;
  selfInventory: InventorySlot[];
  selfMapNotes: MapNote[];
  selfParty?: PartyState;
  selfVisibilityRadius: number;
  fires: CampfireEntity[];
  pitchedWraps: PitchedWrapSource[];
  nodes: ResourceNode[];
  waterPatches: WaterPatch[];
  structures: StructurePiece[];
  heatedTileKeys: string[];
  mobs: MobEntity[];
  projectiles: ProjectileEntity[];
  supplyDrops: SupplyDropEntity[];
}

export interface SimulationOptions {
  seed?: number;
  minTotalSurvivors?: number; // [BOT-01] default 12 on server, 6 in Local Preview
}

const BOT_NAMES = [
  "Kestrel",
  "Boreal",
  "Soren",
  "Tundra",
  "Maren",
  "Vesper",
  "Torin",
  "Glacier",
  "Freya",
  "Rime",
  "Oskar",
  "Sable",
];

export class ColdFrontSimulation {
  readonly seed: number;
  readonly worldSize: number;
  readonly minTotalSurvivors: number;

  storyteller: StorytellerState;
  nodes: ResourceNode[];
  waterPatches: WaterPatch[];
  fires: CampfireEntity[] = [];
  pitchedWraps: PitchedWrapSource[] = [];
  structures: StructurePiece[] = [];
  heatedTiles = new Set<string>();
  mobs: MobEntity[] = [];
  projectiles: ProjectileEntity[] = [];
  supplyDrops: SupplyDropEntity[] = [];
  survivors = new Map<string, SurvivorEntity>();
  parties = new Map<string, PartyState>();

  private nextId = 1;
  private eventQueue: SimEventMessage[] = [];
  private nowMs = Date.now();

  constructor(options: SimulationOptions = {}) {
    this.seed = options.seed ?? 20270101;
    this.worldSize = WORLD_SIZE;
    this.minTotalSurvivors = options.minTotalSurvivors ?? 6;

    const generated = generateProceduralWorld(this.seed, this.worldSize);
    this.nodes = generated.nodes;
    this.waterPatches = generated.waterPatches;
    this.storyteller = createStorytellerState();

    // Starter valley campfires so newcomers see smoke and warmth landmarks immediately
    this.fires.push(
      { id: "fire-central", ownerId: "world", x: 0, z: 0, warmRadius: 4.8, fuelSeconds: 900 },
      { id: "fire-west", ownerId: "world", x: -16, z: -8, warmRadius: 4.5, fuelSeconds: 720 },
      { id: "fire-north", ownerId: "world", x: 14, z: -12, warmRadius: 4.5, fuelSeconds: 720 }
    );

    this.spawnInitialMobs();
    this.rebalanceBots();
  }

  private allocId(prefix: string): string {
    return `${prefix}-${this.nextId++}`;
  }

  private spawnInitialMobs(): void {
    // [MOB-01] Polar Bears on Glacier Shelf & Frozen River
    this.mobs.push(
      createMob(this.allocId("bear"), "polar_bear", 24, -18),
      createMob(this.allocId("bear"), "polar_bear", 18, 20)
    );
    // [MOB-03] Snowhares in Pine Timberline & Frozen Valley
    this.mobs.push(
      createMob(this.allocId("hare"), "snowhare", -18, 4),
      createMob(this.allocId("hare"), "snowhare", -24, -12),
      createMob(this.allocId("hare"), "snowhare", -8, -16),
      createMob(this.allocId("hare"), "snowhare", 6, -14)
    );
  }

  addHumanSurvivor(id: string, name?: string, isBoundAccount = false): SurvivorEntity {
    const existing = this.survivors.get(id);
    if (existing) {
      existing.lastActiveAtMs = this.nowMs;
      return existing;
    }

    const angle = (this.survivors.size * 1.9) % (Math.PI * 2);
    const x = Math.cos(angle) * 4.5;
    const z = Math.sin(angle) * 4.5;
    const survivor = this.createSurvivorEntity(
      id,
      name || `Survivor-${id.slice(0, 4)}`,
      false,
      isBoundAccount,
      x,
      z
    );
    this.survivors.set(id, survivor);
    this.rebalanceBots();
    return survivor;
  }

  removeHumanSurvivor(id: string): void {
    const s = this.survivors.get(id);
    if (!s || s.isBot) return;
    s.lastActiveAtMs = this.nowMs;
    this.survivors.delete(id);
    this.rebalanceBots();
  }

  private createSurvivorEntity(
    id: string,
    name: string,
    isBot: boolean,
    isBoundAccount: boolean,
    x: number,
    z: number
  ): SurvivorEntity {
    return {
      id,
      name,
      isBot,
      isBoundAccount,
      x,
      z,
      targetX: x,
      targetZ: z,
      hasMoveTarget: false,
      facing: 0,
      health: HEALTH_MAX,
      heat: HEAT_MAX,
      wetness: 0,
      calories: CALORIES_START,
      nearFire: true,
      inEnclosedRoom: false,
      huddleCount: 0,
      zone: getBiomeZoneAt(x, z, this.seed),
      attackCooldown: 0,
      staggerRemaining: 0,
      qCooldown: 0,
      wCooldown: 0,
      eCooldown: 0,
      rCooldown: 0,
      sprintRemaining: 0,
      wrapActive: false,
      firebrandLit: false,
      equippedWeapon: "knife",
      armor: {},
      inventory: createStarterInventory(),
      mapNotes: [],
      deaths: 0,
      nightsSurvived: 0,
      kills: 0,
      structuresBuilt: 0,
      botThinkTimer: 1.5,
      lastActiveAtMs: this.nowMs,
    };
  }

  /**
   * [BOT-01] Maintains shard population up to minTotalSurvivors; bots gracefully yield
   * slots as human players join.
   */
  rebalanceBots(): void {
    const humans = Array.from(this.survivors.values()).filter((s) => !s.isBot);
    const bots = Array.from(this.survivors.values()).filter((s) => s.isBot);
    const targetBots = Math.max(0, this.minTotalSurvivors - humans.length);

    while (bots.length > targetBots) {
      const removed = bots.pop();
      if (removed) this.survivors.delete(removed.id);
    }

    while (bots.length < targetBots) {
      const idx = bots.length;
      const botId = `bot-${idx + 1}`;
      if (this.survivors.has(botId)) break;
      const angle = (idx / Math.max(1, targetBots)) * Math.PI * 2;
      const dist = 7 + (idx % 3) * 5;
      const bot = this.createSurvivorEntity(
        botId,
        BOT_NAMES[idx % BOT_NAMES.length],
        true,
        false,
        Math.cos(angle) * dist,
        Math.sin(angle) * dist
      );
      this.survivors.set(botId, bot);
      bots.push(bot);
    }
  }

  // ---- Player Input Actions ----

  setMoveTarget(playerId: string, x: number, z: number): void {
    const p = this.survivors.get(playerId);
    if (!p || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const clamped = clampWorldPosition({ x, z }, this.worldSize / 2);
    p.targetX = clamped.x;
    p.targetZ = clamped.z;
    p.hasMoveTarget = true;
    p.lastActiveAtMs = this.nowMs;
  }

  stopMove(playerId: string): void {
    const p = this.survivors.get(playerId);
    if (!p) return;
    p.targetX = p.x;
    p.targetZ = p.z;
    p.hasMoveTarget = false;
  }

  equipItem(playerId: string, itemId: ItemId): { ok: boolean; reason?: string } {
    const p = this.survivors.get(playerId);
    if (!p) return { ok: false, reason: "Unknown survivor." };
    if (countItem(p.inventory, itemId) <= 0) {
      return { ok: false, reason: "You do not carry that item." };
    }
    const def = ITEM_DEFS[itemId];
    if (def.weapon) {
      p.equippedWeapon = itemId;
      p.firebrandLit = itemId === "firebrand";
      return { ok: true };
    }
    if (def.armor) {
      p.armor[def.armor.slot] = itemId;
      return { ok: true };
    }
    return { ok: false, reason: "Item cannot be equipped." };
  }

  eatItem(playerId: string, itemId: ItemId): { ok: boolean; reason?: string } {
    const p = this.survivors.get(playerId);
    if (!p) return { ok: false, reason: "Unknown survivor." };
    const def = ITEM_DEFS[itemId];
    if (!def.food) return { ok: false, reason: "That item is not edible." };
    if (!removeItem(p.inventory, itemId, 1)) {
      return { ok: false, reason: "None left in inventory." };
    }
    p.calories = Math.min(CALORIES_MAX, p.calories + def.food.calories);
    p.heat = Math.min(HEAT_MAX, p.heat + def.food.warmth);
    this.pushToast(playerId, `Ate ${def.name} (+${def.food.calories} cal${def.food.warmth ? `, +${def.food.warmth} heat` : ""}).`);
    return { ok: true };
  }

  craft(playerId: string, recipeId: string): { ok: boolean; reason?: string } {
    const p = this.survivors.get(playerId);
    if (!p) return { ok: false, reason: "Unknown survivor." };
    const res = craftRecipe(p.inventory, recipeId, p.nearFire || p.inEnclosedRoom);
    if (res.ok && res.output) {
      this.pushToast(playerId, `Crafted ${ITEM_DEFS[res.output].name}.`);
    } else if (res.reason) {
      this.pushToast(playerId, res.reason);
    }
    return res;
  }

  /**
   * [SYS-FIRE-01] Places a campfire with dry tinder (requires wetness < 50).
   */
  placeCampfire(playerId: string): { ok: boolean; reason?: string } {
    const p = this.survivors.get(playerId);
    if (!p) return { ok: false, reason: "Unknown survivor." };
    if (p.wetness >= 50) {
      this.pushToast(playerId, "Too wet to light a campfire (wetness must be under 50%).");
      return { ok: false, reason: "Wetness too high." };
    }
    if (!hasIngredients(p.inventory, { wood: 2, tinder: 1 })) {
      this.pushToast(playerId, "Need 2 Timber + 1 Dry Tinder to light a campfire.");
      return { ok: false, reason: "Missing wood or tinder." };
    }
    removeItem(p.inventory, "wood", 2);
    removeItem(p.inventory, "tinder", 1);
    const fx = p.x + Math.sin(p.facing) * 1.8;
    const fz = p.z + Math.cos(p.facing) * 1.8;
    this.fires.push({
      id: this.allocId("fire"),
      ownerId: p.id,
      x: fx,
      z: fz,
      warmRadius: 4.5,
      fuelSeconds: 180,
    });
    this.pushToast(playerId, "Lit a campfire (burns 90 s per Timber).");
    return { ok: true };
  }

  /**
   * [EQP-01, PVP-04] Pitches the Carried Wrap onto the ground as a shared windbreak (-50% cold loss).
   * Per DECISIONS.md #9, unattended pitched wraps can be picked up/stolen via F.
   */
  pitchCarriedWrap(playerId: string): { ok: boolean; reason?: string } {
    const p = this.survivors.get(playerId);
    if (!p) return { ok: false, reason: "Unknown survivor." };
    if (countItem(p.inventory, "carried_wrap") <= 0) {
      this.pushToast(playerId, "You do not have a Carried Wrap in your pack.");
      return { ok: false, reason: "No carried wrap." };
    }
    removeItem(p.inventory, "carried_wrap", 1);
    p.wrapActive = false;
    this.pitchedWraps.push({
      id: this.allocId("wrap"),
      ownerId: p.id,
      x: p.x + Math.sin(p.facing) * 1.6,
      z: p.z + Math.cos(p.facing) * 1.6,
      radius: 3.0,
    });
    this.pushToast(playerId, "Pitched Carried Wrap windbreak (-50% heat loss; pick up with F).");
    return { ok: true };
  }

  /**
   * [BLD-01..08] Snaps and places a building piece onto the 2 m x 2 m grid.
   */
  buildStructure(
    playerId: string,
    kind: StructureKind,
    material: BuildingMaterial,
    worldX: number,
    worldZ: number,
    snowCodePattern: SnowCodePattern = "crossed_sticks"
  ): { ok: boolean; reason?: string; structure?: StructurePiece } {
    const p = this.survivors.get(playerId);
    if (!p) return { ok: false, reason: "Unknown survivor." };
    const recipe = getBuildRecipe(kind, material);
    if (!recipe) return { ok: false, reason: "Unknown build recipe." };

    const { tileX, tileZ } = worldToTile({ x: worldX, z: worldZ });
    const snapped = tileToWorld(tileX, tileZ);

    if (Math.hypot(snapped.x - p.x, snapped.z - p.z) > 8.5) {
      this.pushToast(playerId, "Move closer to place that structure.");
      return { ok: false, reason: "Too far to build." };
    }

    // Check enemy Claim Stake protection
    const blocking = findBlockingClaimStake(
      snapped,
      this.structures,
      p.id,
      p.partyId,
      this.nowMs
    );
    if (blocking && kind !== "snow_stash") {
      this.pushToast(playerId, "Blocked by another survivor's active Claim Stake.");
      return { ok: false, reason: "Claim Stake protected." };
    }

    // 1 Claim Stake per player per shard
    if (kind === "claim_stake") {
      const existingIdx = this.structures.findIndex(
        (s) => s.kind === "claim_stake" && s.ownerId === p.id
      );
      if (existingIdx >= 0) {
        this.structures.splice(existingIdx, 1);
      }
    }

    // Prevent exact duplicate same-kind tile overlap
    const duplicate = this.structures.find(
      (s) => s.tileX === tileX && s.tileZ === tileZ && s.kind === kind
    );
    if (duplicate) {
      this.pushToast(playerId, "A piece of that type already occupies this tile.");
      return { ok: false, reason: "Tile occupied." };
    }

    if (!hasIngredients(p.inventory, recipe.cost)) {
      this.pushToast(playerId, `Missing materials for ${recipe.label}.`);
      return { ok: false, reason: "Missing materials." };
    }

    for (const [id, needed] of Object.entries(recipe.cost)) {
      if (needed && needed > 0) removeItem(p.inventory, id as ItemId, needed);
    }

    const piece: StructurePiece = {
      id: this.allocId("bld"),
      kind: recipe.kind,
      material: recipe.material,
      tileX,
      tileZ,
      x: snapped.x,
      z: snapped.z,
      hp: recipe.maxHp,
      maxHp: recipe.maxHp,
      ownerId: p.id,
      ownerBound: p.isBoundAccount,
      partyId: p.partyId,
      isOpen: kind === "door" || kind === "hidden_hatch" ? false : undefined,
      fuelSeconds: kind === "hearth" ? HEARTH_FUEL_PER_WOOD_SECONDS : undefined,
      storage:
        kind === "crate" || kind === "dry_rack" || kind === "snow_stash"
          ? []
          : undefined,
      snowCodePattern: kind === "snow_stash" ? snowCodePattern : undefined,
      revealed: kind === "snow_stash" ? false : undefined,
      lastActiveAtMs: this.nowMs,
    };

    this.structures.push(piece);
    p.structuresBuilt += 1;
    if (kind === "roof") {
      const collapsed = collapseUnsupportedRoofs(this.structures);
      if (collapsed.includes(piece.id)) {
        // Refund ingredients if roof had < 2 walls
        for (const [id, needed] of Object.entries(recipe.cost)) {
          if (needed && needed > 0) addItem(p.inventory, id as ItemId, needed);
        }
        this.pushToast(playerId, "Roof requires at least 2 adjacent walls for support.");
        return { ok: false, reason: "Needs 2 supporting walls." };
      }
    }

    this.heatedTiles = evaluateEnclosedHeatedTiles(this.structures);
    this.pushToast(
      playerId,
      kind === "claim_stake" && !p.isBoundAccount
        ? "Placed Unbound Claim Stake (16 m). Note: unsaved guest stakes become reclaimable after 30 min offline."
        : `Built ${recipe.label}.`
    );
    return { ok: true, structure: piece };
  }

  /**
   * [CTL-02, BLD-03..08, PVP-03..04] Context-sensitive F Interact key:
   * - Loot supply drops
   * - Pick up / steal pitched Carried Wrap
   * - Open/close own or party doors & hidden hatches
   * - Refuel campfire/hearth OR douse an enemy campfire [PVP-03]
   * - Deposit/retrieve cooked meat on Dry Storage Rack or items in Crate/Snow Stash
   * - Probe hidden Snow Code stashes when holding Spear or Ice Probe
   * - Harvest nearest resource node (pine tree, stone, ice ridge, forage, salvage crate)
   */
  interact(playerId: string): { ok: boolean; action?: string } {
    const p = this.survivors.get(playerId);
    if (!p) return { ok: false };
    p.lastActiveAtMs = this.nowMs;

    // 1. Glacier Supply Drop
    for (const drop of this.supplyDrops) {
      if (!drop.looted && Math.hypot(drop.x - p.x, drop.z - p.z) <= 3.2) {
        drop.looted = true;
        for (const slot of drop.items) {
          addItem(p.inventory, slot.itemId, slot.qty);
        }
        this.pushToast(playerId, "Looted Glacier Supply Drop (+Ration Tins, Salvage Metal, Timber).");
        return { ok: true, action: "supply_drop" };
      }
    }

    // 2. Pitched Carried Wrap (pickup or steal per DECISIONS.md #9)
    for (let i = this.pitchedWraps.length - 1; i >= 0; i--) {
      const wrap = this.pitchedWraps[i];
      if (Math.hypot(wrap.x - p.x, wrap.z - p.z) <= 3.0) {
        this.pitchedWraps.splice(i, 1);
        addItem(p.inventory, "carried_wrap", 1);
        const stolen = wrap.ownerId !== p.id;
        this.pushToast(
          playerId,
          stolen ? "Snatched an unattended Carried Wrap!" : "Packed up your Carried Wrap."
        );
        return { ok: true, action: stolen ? "steal_wrap" : "pickup_wrap" };
      }
    }

    // 3. Probe hidden Snow Code stashes with Spear or Ice Probe
    const canProbe =
      p.equippedWeapon === "spear" || countItem(p.inventory, "ice_probe") > 0;
    if (canProbe) {
      for (const s of this.structures) {
        if (
          s.kind === "snow_stash" &&
          !s.revealed &&
          s.ownerId !== p.id &&
          Math.hypot(s.x - p.x, s.z - p.z) <= 3.5
        ) {
          s.revealed = true;
          this.pushToast(playerId, "Probed the snow and uncovered a hidden Snow Code stash!");
          return { ok: true, action: "probe_stash" };
        }
      }
    }

    // 4. Structures within 3.2 m (doors, hearths, dry racks, crates, stashes)
    for (const s of this.structures) {
      if (Math.hypot(s.x - p.x, s.z - p.z) > 3.2) continue;

      if (s.kind === "door" || s.kind === "hidden_hatch") {
        if (hasStructureAccess(s, p.id, p.partyId, this.nowMs)) {
          s.isOpen = !s.isOpen;
          this.heatedTiles = evaluateEnclosedHeatedTiles(this.structures);
          this.pushToast(playerId, s.isOpen ? "Opened door." : "Closed & locked door.");
          return { ok: true, action: "toggle_door" };
        }
        this.pushToast(playerId, "Locked! Break through with an Axe or Ice Pick.");
        return { ok: false };
      }

      if (s.kind === "hearth") {
        if (removeItem(p.inventory, "wood", 1)) {
          s.fuelSeconds = (s.fuelSeconds ?? 0) + HEARTH_FUEL_PER_WOOD_SECONDS;
          this.heatedTiles = evaluateEnclosedHeatedTiles(this.structures);
          this.pushToast(playerId, "Added Timber to Hearth (+180 s indoor heat).");
          return { ok: true, action: "fuel_hearth" };
        }
        this.pushToast(playerId, "Need Timber to refuel the Hearth.");
        return { ok: false };
      }

      if (s.kind === "dry_rack" && s.storage) {
        // Withdraw Dried Jerky first, else dry wetness / deposit cooked meat
        const jerkyIdx = s.storage.findIndex((sl) => sl.itemId === "dried_jerky");
        if (jerkyIdx >= 0) {
          const slot = s.storage[jerkyIdx];
          addItem(p.inventory, "dried_jerky", slot.qty);
          s.storage.splice(jerkyIdx, 1);
          this.pushToast(playerId, `Collected ${slot.qty} Dried Jerky from Dry Storage Rack.`);
          return { ok: true, action: "take_jerky" };
        }
        if (removeItem(p.inventory, "cooked_bear_meat", 1)) {
          s.storage.push({ itemId: "cooked_bear_meat", qty: 1 });
          this.pushToast(playerId, "Hung Cooked Bear Meat on Dry Rack to cure into Jerky.");
          return { ok: true, action: "cure_meat" };
        }
        if (removeItem(p.inventory, "cooked_hare_meat", 1)) {
          s.storage.push({ itemId: "cooked_hare_meat", qty: 1 });
          this.pushToast(playerId, "Hung Cooked Hare Meat on Dry Rack to cure into Jerky.");
          return { ok: true, action: "cure_meat" };
        }
        p.wetness = Math.max(0, p.wetness - 25);
        this.pushToast(playerId, "Warmed & dried wet gear on the Dry Storage Rack (-25% wetness).");
        return { ok: true, action: "dry_gear" };
      }

      if ((s.kind === "crate" || s.kind === "snow_stash") && s.storage) {
        const canOpen =
          hasStructureAccess(s, p.id, p.partyId, this.nowMs) ||
          (s.kind === "snow_stash" && s.revealed);
        if (!canOpen) {
          this.pushToast(playerId, "Locked storage — raid with an Axe.");
          return { ok: false };
        }
        if (s.storage.length > 0) {
          for (const sl of s.storage) addItem(p.inventory, sl.itemId, sl.qty);
          s.storage = [];
          this.pushToast(playerId, `Withdrew stored items from ${s.kind === "crate" ? "Storage Crate" : "Snow Stash"}.`);
          return { ok: true, action: "withdraw_storage" };
        }
        // Store perishable food or spare timber/stone
        const toStash: ItemId[] = [
          "cooked_bear_meat",
          "cooked_hare_meat",
          "raw_bear_meat",
          "ration_tin",
          "wood",
          "stone",
        ];
        for (const itemId of toStash) {
          if (removeItem(p.inventory, itemId, 1)) {
            addItem(s.storage, itemId, 1);
            this.pushToast(playerId, `Stashed 1 ${ITEM_DEFS[itemId].name}.`);
            return { ok: true, action: "deposit_storage" };
          }
        }
      }
    }

    // 5. Campfires: refuel own/world fire, OR douse enemy campfire [PVP-03]
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      if (Math.hypot(f.x - p.x, f.z - p.z) > 3.0) continue;
      if (f.ownerId !== "world" && f.ownerId !== p.id) {
        this.fires.splice(i, 1);
        this.pushToast(playerId, "Doused rival survivor's campfire! [PVP-03]");
        return { ok: true, action: "douse_fire" };
      }
      if (removeItem(p.inventory, "wood", 1)) {
        f.fuelSeconds += 90;
        this.pushToast(playerId, "Stoked campfire with Timber (+90 s burn).");
        return { ok: true, action: "refuel_fire" };
      }
    }

    // 6. Harvest nearest living resource node within 3.6 m
    let bestNode: ResourceNode | null = null;
    let bestDist = 3.6;
    for (const node of this.nodes) {
      if (node.hp <= 0) continue;
      const dist = Math.hypot(node.x - p.x, node.z - p.z);
      if (dist < bestDist) {
        bestDist = dist;
        bestNode = node;
      }
    }

    if (bestNode) {
      const toolBonus =
        p.equippedWeapon === "axe" && bestNode.kind === "pine_tree"
          ? 30
          : p.equippedWeapon === "ice_pick" &&
              (bestNode.kind === "stone_outcrop" || bestNode.kind === "ice_ridge")
            ? 35
            : countItem(p.inventory, "ice_probe") > 0 && bestNode.kind === "snow_drift"
              ? 25
              : 20;
      bestNode.hp = Math.max(0, bestNode.hp - toolBonus);
      const yieldText = this.grantNodeHarvest(p, bestNode.kind);
      if (bestNode.hp <= 0) {
        bestNode.respawnTimer = 90;
      }
      this.pushToast(playerId, yieldText);
      return { ok: true, action: "harvest" };
    }

    this.pushToast(playerId, "Nothing within reach — move near trees, rocks, salvage, doors, or fires and press F.");
    return { ok: false };
  }

  private grantNodeHarvest(p: SurvivorEntity, kind: ResourceNode["kind"]): string {
    switch (kind) {
      case "pine_tree":
        addItem(p.inventory, "wood", 2);
        addItem(p.inventory, "tinder", 1);
        return "Chopped Pine Tree (+2 Timber, +1 Dry Tinder).";
      case "stone_outcrop":
        addItem(p.inventory, "stone", 2);
        addItem(p.inventory, "rock", 1);
        return "Mined Stone Outcrop (+2 Stone, +1 Rock).";
      case "ice_ridge":
        addItem(p.inventory, "ice_block", 2);
        return "Chipped Ice Ridge (+2 Ice Blocks).";
      case "pine_forage":
        addItem(p.inventory, "pine_needles", 2);
        addItem(p.inventory, "tinder", 1);
        return "Foraged Pine Needles (+2 Pine Needles, +1 Dry Tinder).";
      case "snow_drift":
        addItem(p.inventory, "snow_brick", 2);
        addItem(p.inventory, "snowball", 2);
        return "Packed Snow Drift (+2 Snow Bricks, +2 Snowballs).";
      case "salvage_crate":
        addItem(p.inventory, "salvage_metal", 2);
        addItem(p.inventory, "ration_tin", 1);
        addItem(p.inventory, "hide", 1);
        return "Looted Glacier Salvage (+2 Salvage Metal, +1 Ration Tin, +1 Hide).";
    }
  }

  /**
   * [CTL-01, WPN-01..06, WPN-08, PVP-05] Server-authoritative left-click attack:
   * Handles melee weapons, ranged projectiles (bow/rock/snowball), mob combat, and loud structure raiding.
   */
  performAttack(playerId: string, aimX: number, aimZ: number): CombatVisualEvent | null {
    const attacker = this.survivors.get(playerId);
    if (!attacker || attacker.attackCooldown > 0 || attacker.staggerRemaining > 0) {
      return null;
    }

    const weaponDef = ITEM_DEFS[attacker.equippedWeapon]?.weapon ?? ITEM_DEFS.knife.weapon!;
    attacker.facing = computeAimAngle(
      { x: attacker.x, z: attacker.z },
      { x: aimX, z: aimZ }
    );
    attacker.attackCooldown = weaponDef.cooldownSec;
    attacker.lastActiveAtMs = this.nowMs;

    const swingEvent: CombatVisualEvent = {
      kind: "swing",
      actorId: attacker.id,
      x: attacker.x,
      z: attacker.z,
      angle: attacker.facing,
    };
    this.eventQueue.push({ type: "combat", combat: swingEvent });

    // Ranged projectile path (Bow, Rock, Snowball)
    if (weaponDef.ranged && weaponDef.projectileKind) {
      if (weaponDef.projectileKind === "arrow") {
        if (!removeItem(attacker.inventory, "arrow", 1)) {
          this.pushToast(playerId, "Out of Arrows! Craft more in Inventory (I).");
          return null;
        }
      } else if (weaponDef.projectileKind === "rock") {
        if (!removeItem(attacker.inventory, "rock", 1)) {
          this.pushToast(playerId, "No Rocks left.");
          return null;
        }
      } else if (weaponDef.projectileKind === "snowball") {
        removeItem(attacker.inventory, "snowball", 1);
      }

      const speed = weaponDef.projectileKind === "arrow" ? 22 : 15;
      this.projectiles.push({
        id: this.allocId("proj"),
        ownerId: attacker.id,
        kind: weaponDef.projectileKind,
        x: attacker.x + Math.sin(attacker.facing) * 0.9,
        z: attacker.z + Math.cos(attacker.facing) * 0.9,
        vx: Math.sin(attacker.facing) * speed,
        vz: Math.cos(attacker.facing) * speed,
        damage: weaponDef.damage,
        wetnessInflicted: weaponDef.wetnessInflicted ?? 0,
        staggerSec: weaponDef.staggerSec ?? 0,
        lifeSeconds: weaponDef.range / speed,
      });

      return swingEvent;
    }

    // Melee arc vs survivors
    const targets: Array<{ id: string; x: number; z: number }> = [];
    for (const [id, other] of this.survivors) {
      if (id === attacker.id) continue;
      if (attacker.partyId && other.partyId === attacker.partyId) continue;
      targets.push({ id, x: other.x, z: other.z });
    }

    const meleeHits = evaluateMeleeArc(
      { x: attacker.x, z: attacker.z },
      attacker.facing,
      targets,
      { range: weaponDef.range, arcRad: weaponDef.arcRad ?? Math.PI * 0.6 }
    );

    for (const hit of meleeHits) {
      const target = this.survivors.get(hit.targetId);
      if (!target) continue;
      const armorMods = computeArmorModifiers(target.armor, target.wetness);
      const effectiveArmor = armorMods.damageReduction * (1 - (weaponDef.armorPierce ?? 0));
      const dmg = Math.max(1, Math.round(weaponDef.damage * (1 - effectiveArmor)));
      const { hp: nextHealth, defeated } = applyDamage(target.health, dmg);
      target.health = nextHealth;

      const knocked = computeKnockbackPosition(
        { x: attacker.x, z: attacker.z },
        { x: target.x, z: target.z },
        1.1,
        attacker.facing,
        this.worldSize / 2
      );
      target.x = knocked.x;
      target.z = knocked.z;
      target.hasMoveTarget = false;

      if (defeated) {
        attacker.kills += 1;
        this.respawnSurvivor(target);
      }

      this.eventQueue.push({
        type: "combat",
        combat: {
          kind: "hit",
          actorId: attacker.id,
          targetId: target.id,
          x: target.x,
          z: target.z,
          amount: dmg,
        },
      });
    }

    // Melee arc vs mobs (Polar Bear, Ice Stalker, Snowhare)
    const mobHits = evaluateMeleeArc(
      { x: attacker.x, z: attacker.z },
      attacker.facing,
      this.mobs.map((m) => ({ id: m.id, x: m.x, z: m.z })),
      { range: weaponDef.range + 0.5, arcRad: weaponDef.arcRad ?? Math.PI * 0.65 }
    );
    for (const mh of mobHits) {
      const idx = this.mobs.findIndex((m) => m.id === mh.targetId);
      if (idx < 0) continue;
      const mob = this.mobs[idx];
      mob.hp -= weaponDef.damage;
      if (weaponDef.scaresBears && attacker.firebrandLit) {
        if (applyFirebrandToMob(mob)) {
          this.pushToast(playerId, "The Polar Bear recoils from your Firebrand and retreats!");
        }
      }
      this.eventQueue.push({
        type: "combat",
        combat: {
          kind: "hit",
          actorId: attacker.id,
          targetId: mob.id,
          x: mob.x,
          z: mob.z,
          amount: weaponDef.damage,
        },
      });
      if (mob.hp <= 0) {
        this.onMobKilled(attacker, mob, idx);
      }
    }

    // [PVP-05] Loud raiding: melee damage vs enemy structures
    for (let i = this.structures.length - 1; i >= 0; i--) {
      const s = this.structures[i];
      if (s.ownerId === attacker.id) continue;
      if (attacker.partyId && s.partyId === attacker.partyId) continue;
      if (Math.hypot(s.x - attacker.x, s.z - attacker.z) > weaponDef.range + 0.9) continue;

      let mult = 1.0;
      if (s.material === "wood" && weaponDef.woodStructureMultiplier) {
        mult = weaponDef.woodStructureMultiplier;
      } else if (
        (s.material === "ice" || s.material === "stone") &&
        weaponDef.iceStoneMultiplier
      ) {
        mult = weaponDef.iceStoneMultiplier;
      }
      const structDmg = Math.round(weaponDef.damage * mult);
      s.hp -= structDmg;
      this.eventQueue.push({
        type: "combat",
        combat: {
          kind: "hit",
          actorId: attacker.id,
          targetId: s.id,
          x: s.x,
          z: s.z,
          amount: structDmg,
        },
      });
      if (s.hp <= 0) {
        if (s.storage && s.storage.length > 0) {
          for (const sl of s.storage) addItem(attacker.inventory, sl.itemId, sl.qty);
          this.pushToast(playerId, "Broke open enemy storage and claimed the loot!");
        } else {
          this.pushToast(playerId, `Breached enemy ${s.kind}!`);
        }
        this.structures.splice(i, 1);
        collapseUnsupportedRoofs(this.structures);
        this.heatedTiles = evaluateEnclosedHeatedTiles(this.structures);
      }
      break;
    }

    return swingEvent;
  }

  /**
   * [CTL-03, PVP-01] Q Shove, W Warmup Sprint, E Carried Wrap Cloak, R Kindle Surge.
   */
  triggerAbility(
    playerId: string,
    slot: AbilitySlot,
    aimX?: number,
    aimZ?: number
  ): boolean {
    const p = this.survivors.get(playerId);
    if (!p) return false;
    p.lastActiveAtMs = this.nowMs;

    if (slot === "Q") {
      if (p.qCooldown > 0) return false;
      p.qCooldown = ABILITY_Q_COOLDOWN_SEC;
      if (typeof aimX === "number" && typeof aimZ === "number") {
        p.facing = computeAimAngle({ x: p.x, z: p.z }, { x: aimX, z: aimZ });
      }
      for (const [id, other] of this.survivors) {
        if (id === p.id) continue;
        if (Math.hypot(other.x - p.x, other.z - p.z) > ABILITY_Q_RANGE) continue;
        const pushed = computeKnockbackPosition(
          { x: p.x, z: p.z },
          { x: other.x, z: other.z },
          ABILITY_Q_KNOCKBACK,
          p.facing,
          this.worldSize / 2
        );
        other.x = pushed.x;
        other.z = pushed.z;
        other.hasMoveTarget = false;
      }
      this.eventQueue.push({
        type: "combat",
        combat: {
          kind: "shove",
          actorId: p.id,
          x: p.x,
          z: p.z,
          angle: p.facing,
        },
      });
      return true;
    }

    if (slot === "W") {
      if (p.wCooldown > 0) return false;
      if (p.calories < 20) {
        this.pushToast(playerId, "Too hungry to sprint (<20 cal) — eat food first!");
        return false;
      }
      p.wCooldown = ABILITY_W_COOLDOWN_SEC;
      p.sprintRemaining = ABILITY_W_DURATION_SEC;
      return true;
    }

    if (slot === "E") {
      if (p.eCooldown > 0) return false;
      if (countItem(p.inventory, "carried_wrap") <= 0) {
        this.pushToast(playerId, "No Carried Wrap in pack.");
        return false;
      }
      p.eCooldown = ABILITY_E_COOLDOWN_SEC;
      p.wrapActive = !p.wrapActive;
      this.pushToast(
        playerId,
        p.wrapActive
          ? "Wrapped hide cloak (-30% cold loss, -15% speed)."
          : "Stowed Carried Wrap."
      );
      return true;
    }

    if (slot === "R") {
      if (p.rCooldown > 0) return false;
      p.rCooldown = ABILITY_R_COOLDOWN_SEC;
      p.heat = Math.min(HEAT_MAX, p.heat + ABILITY_R_HEAT_BURST);
      for (const other of this.survivors.values()) {
        if (other.id === p.id) continue;
        if (Math.hypot(other.x - p.x, other.z - p.z) <= 5.0) {
          other.heat = Math.min(HEAT_MAX, other.heat + ABILITY_R_HEAT_BURST * 0.75);
        }
      }
      this.eventQueue.push({
        type: "combat",
        combat: {
          kind: "kindle",
          actorId: p.id,
          x: p.x,
          z: p.z,
          amount: ABILITY_R_HEAT_BURST,
        },
      });
      return true;
    }

    return false;
  }

  // ---- [SYS-MAP-01] Private Map Notes (max 20 x 60 chars, persisted across death per DECISIONS.md #10) ----

  addMapNote(playerId: string, x: number, z: number, text: string): boolean {
    const p = this.survivors.get(playerId);
    if (!p) return false;
    const clean = text.trim().slice(0, 60);
    if (!clean) return false;
    if (p.mapNotes.length >= 20) {
      p.mapNotes.shift();
    }
    p.mapNotes.push({ id: this.allocId("note"), x, z, text: clean });
    return true;
  }

  deleteMapNote(playerId: string, noteId: string): boolean {
    const p = this.survivors.get(playerId);
    if (!p) return false;
    const idx = p.mapNotes.findIndex((n) => n.id === noteId);
    if (idx < 0) return false;
    p.mapNotes.splice(idx, 1);
    return true;
  }

  // ---- [PTY-01] Parties (2-6 players, shared Claim Stake permissions & rally pings) ----

  createParty(playerId: string): PartyState | null {
    const p = this.survivors.get(playerId);
    if (!p) return null;
    this.leaveParty(playerId);
    const code = Math.random().toString(36).slice(2, 6).toUpperCase();
    const party: PartyState = {
      id: this.allocId("pty"),
      code,
      leaderId: playerId,
      memberIds: [playerId],
    };
    this.parties.set(party.id, party);
    p.partyId = party.id;
    this.syncOwnedStructuresParty(p.id, party.id);
    this.pushToast(playerId, `Created party [${code}] — share code to link doors & Claim Stakes.`);
    return party;
  }

  joinPartyByCode(playerId: string, code: string): PartyState | null {
    const p = this.survivors.get(playerId);
    if (!p) return null;
    const normalized = code.trim().toUpperCase();
    const target = Array.from(this.parties.values()).find((pt) => pt.code === normalized);
    if (!target || target.memberIds.length >= 6) {
      this.pushToast(playerId, "Party code not found or party is full (max 6).");
      return null;
    }
    this.leaveParty(playerId);
    target.memberIds.push(playerId);
    p.partyId = target.id;
    this.syncOwnedStructuresParty(p.id, target.id);
    this.pushToast(playerId, `Joined party [${target.code}] (${target.memberIds.length}/6).`);
    return target;
  }

  leaveParty(playerId: string): void {
    const p = this.survivors.get(playerId);
    if (!p || !p.partyId) return;
    const party = this.parties.get(p.partyId);
    if (party) {
      party.memberIds = party.memberIds.filter((id) => id !== playerId);
      if (party.memberIds.length === 0) {
        this.parties.delete(party.id);
      } else if (party.leaderId === playerId) {
        party.leaderId = party.memberIds[0];
      }
    }
    p.partyId = undefined;
    this.syncOwnedStructuresParty(p.id, undefined);
  }

  setPartyRallyPing(playerId: string, x: number, z: number): boolean {
    const p = this.survivors.get(playerId);
    if (!p || !p.partyId) return false;
    const party = this.parties.get(p.partyId);
    if (!party) return false;
    party.rallyPing = { x, z, by: p.name, expiresAtMs: this.nowMs + 30_000 };
    return true;
  }

  private syncOwnedStructuresParty(ownerId: string, partyId: string | undefined): void {
    for (const s of this.structures) {
      if (s.ownerId === ownerId) {
        s.partyId = partyId;
      }
    }
  }

  // ---- Main 20 Hz Authoritative Simulation Tick ----

  step(dtSeconds: number): SimEventMessage[] {
    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return [];
    this.nowMs += Math.round(dtSeconds * 1000);

    // 1. Storyteller & Day/Night cycle
    const activeHumans = Array.from(this.survivors.values()).filter((s) => !s.isBot).length;
    const storyRes = stepStoryteller(
      this.storyteller,
      dtSeconds,
      activeHumans,
      this.structures.length,
      0
    );
    if (storyRes.triggeredEvent) {
      this.onStorytellerEvent(storyRes.triggeredEvent);
    }
    if (storyRes.dawnJustArrived) {
      for (const s of this.survivors.values()) {
        s.nightsSurvived += 1;
      }
      this.eventQueue.push({
        type: "dawn",
        text: `Dawn of Day ${this.storyteller.dayNumber} — You survived the Cold Front!`,
      });
    }

    // 2. Campfire fuel & resource node respawns
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const fire = this.fires[i];
      if (fire.ownerId !== "world") {
        fire.fuelSeconds -= dtSeconds;
        if (fire.fuelSeconds <= 0) {
          this.fires.splice(i, 1);
        }
      }
    }

    for (const node of this.nodes) {
      if (node.hp <= 0 && node.respawnTimer > 0) {
        node.respawnTimer -= dtSeconds;
        if (node.respawnTimer <= 0) {
          node.hp = node.maxHp;
        }
      }
    }

    // 3. Structures (Hearth fuel + Snow/Ice melting + Dry Rack curing)
    const structStep = stepStructures(this.structures, dtSeconds);
    if (structStep.meltedIds.length > 0) {
      this.heatedTiles = evaluateEnclosedHeatedTiles(this.structures);
    }

    // 4. Autonomous Survivor Bots [BOT-01]
    this.stepBots(dtSeconds);

    // 5. Survivor movement, thin ice/meltwater, survival triad & spoilage
    const waterOccupants = new Map<string, number>();
    const allPositions = new Map<string, Vec2>();
    for (const s of this.survivors.values()) {
      allPositions.set(s.id, { x: s.x, z: s.z });
    }

    for (const p of this.survivors.values()) {
      p.attackCooldown = tickCooldown(p.attackCooldown, dtSeconds);
      p.staggerRemaining = tickCooldown(p.staggerRemaining, dtSeconds);
      p.qCooldown = tickCooldown(p.qCooldown, dtSeconds);
      p.wCooldown = tickCooldown(p.wCooldown, dtSeconds);
      p.eCooldown = tickCooldown(p.eCooldown, dtSeconds);
      p.rCooldown = tickCooldown(p.rCooldown, dtSeconds);
      p.sprintRemaining = tickCooldown(p.sprintRemaining, dtSeconds);

      const armorMods = computeArmorModifiers(p.armor, p.wetness);
      let moveSpeed = PLAYER_SPEED * armorMods.speedMultiplier;
      if (p.sprintRemaining > 0 && p.calories >= 20) {
        moveSpeed *= ABILITY_W_SPEED_MULTIPLIER;
      }
      if (p.wrapActive) {
        moveSpeed *= 0.85;
      }
      if (p.staggerRemaining > 0) {
        moveSpeed *= 0.25;
      }

      if (p.hasMoveTarget) {
        const prevX = p.x;
        const prevZ = p.z;
        const step = stepMoveTowardTarget(
          { x: p.x, z: p.z },
          { x: p.targetX, z: p.targetZ },
          dtSeconds,
          moveSpeed,
          this.worldSize / 2
        );
        // Basic collision vs closed walls/doors
        if (!this.isPositionBlocked(step.x, step.z, p.id, p.partyId)) {
          p.x = step.x;
          p.z = step.z;
        } else {
          p.x = prevX;
          p.z = prevZ;
          p.hasMoveTarget = false;
        }
        if (step.rotationY !== null) {
          p.facing = step.rotationY;
        }
        if (step.arrived) p.hasMoveTarget = false;
      }

      p.zone = getBiomeZoneAt(p.x, p.z, this.seed);
      const water = findWaterPatchAt({ x: p.x, z: p.z }, this.waterPatches);
      if (water) {
        waterOccupants.set(water.id, moveSpeed);
      }
      const inMeltwater = water?.kind === "meltwater";
      if (inMeltwater && p.firebrandLit) {
        p.firebrandLit = false;
      }

      const tile = worldToTile({ x: p.x, z: p.z });
      p.inEnclosedRoom = this.heatedTiles.has(tileKey(tile.tileX, tile.tileZ));

      const neighbors: Vec2[] = [];
      for (const [otherId, pos] of allPositions) {
        if (otherId !== p.id) neighbors.push(pos);
      }

      const triad = stepSurvivalTriad({
        heat: p.heat,
        wetness: p.wetness,
        calories: p.calories,
        pos: { x: p.x, z: p.z },
        fires: this.fires,
        pitchedWraps: this.pitchedWraps,
        neighborPositions: neighbors,
        dtSeconds,
        inMeltwater,
        inEnclosedHeatedRoom: p.inEnclosedRoom,
        isSprinting: p.sprintRemaining > 0 && p.hasMoveTarget,
        isWearingWrapCloak: p.wrapActive,
        hasFirebrandLit: p.firebrandLit,
        ambientTempC: this.storyteller.ambientTempC,
        zoneWindChill: getZoneWindChillMultiplier(p.zone),
        isSnowing:
          this.storyteller.weather === "snowing" ||
          this.storyteller.weather === "whiteout",
        armorColdReduction: armorMods.coldReduction,
        armorWetnessReduction: armorMods.wetnessReduction,
      });

      p.heat = triad.heat;
      p.wetness = triad.wetness;
      p.calories = triad.calories;
      p.nearFire = triad.nearFire;
      p.huddleCount = triad.huddleCount;

      // Freezing damage when body heat hits 0
      if (triad.isFrozen) {
        p.health = Math.max(0, p.health - 4.5 * dtSeconds);
        if (p.health <= 0) {
          this.respawnSurvivor(p);
        }
      }

      // Spoilage tick on carried food
      const spoilMult = p.inEnclosedRoom
        ? SPOILAGE_MULTIPLIER_WARM_ROOM
        : SPOILAGE_MULTIPLIER_OUTDOORS;
      tickInventorySpoilage(p.inventory, dtSeconds, spoilMult);
    }

    // Spoilage tick on stored containers (crates vs buried Snow Stashes)
    for (const s of this.structures) {
      if (!s.storage || s.storage.length === 0) continue;
      const inWarm = this.heatedTiles.has(tileKey(s.tileX, s.tileZ));
      const mult =
        s.kind === "snow_stash"
          ? SPOILAGE_MULTIPLIER_COLD_STASH
          : inWarm
            ? SPOILAGE_MULTIPLIER_WARM_ROOM
            : SPOILAGE_MULTIPLIER_OUTDOORS;
      tickInventorySpoilage(s.storage, dtSeconds, mult);
    }

    stepWaterPatches(this.waterPatches, waterOccupants, dtSeconds);

    // 6. Projectiles (Arrows with wind drift, Rocks, Snowballs)
    this.stepProjectiles(dtSeconds);

    // 7. Wildlife & Threat Mobs (Polar Bear, Ice Stalker, Snowhare)
    const isNightOrWhiteout =
      this.storyteller.dayPhase === "night" ||
      this.storyteller.weather === "whiteout";
    const mobHits = stepMobs(
      this.mobs,
      Array.from(this.survivors.values()).map((s) => ({
        id: s.id,
        x: s.x,
        z: s.z,
        isCookingOrBloodied: s.nearFire || s.health < 65,
        isAlive: s.health > 0,
      })),
      this.fires,
      isNightOrWhiteout,
      dtSeconds
    );
    for (const mh of mobHits) {
      const target = this.survivors.get(mh.targetId);
      if (!target) continue;
      const armorMods = computeArmorModifiers(target.armor, target.wetness);
      const dmg = Math.max(1, Math.round(mh.damage * (1 - armorMods.biteReduction)));
      const res = applyDamage(target.health, dmg);
      target.health = res.hp;
      target.heat = Math.max(0, target.heat - mh.chillInflicted);
      if (res.defeated) {
        this.respawnSurvivor(target);
      }
      this.eventQueue.push({
        type: "combat",
        combat: {
          kind: "hit",
          actorId: mh.mobId,
          targetId: target.id,
          x: target.x,
          z: target.z,
          amount: dmg,
        },
      });
    }

    const drained = this.eventQueue;
    this.eventQueue = [];
    return drained;
  }

  private stepProjectiles(dtSeconds: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.lifeSeconds -= dtSeconds;

      // Apply Storyteller wind drift to arrows
      if (proj.kind === "arrow") {
        proj.vx += this.storyteller.windX * dtSeconds * 0.9;
        proj.vz += this.storyteller.windZ * dtSeconds * 0.9;
      }

      proj.x += proj.vx * dtSeconds;
      proj.z += proj.vz * dtSeconds;

      let hit = false;
      for (const s of this.survivors.values()) {
        if (s.id === proj.ownerId) continue;
        if (Math.hypot(s.x - proj.x, s.z - proj.z) <= 0.95) {
          hit = true;
          if (proj.damage > 0) {
            const armorMods = computeArmorModifiers(s.armor, s.wetness);
            const dmg = Math.max(1, Math.round(proj.damage * (1 - armorMods.damageReduction)));
            const res = applyDamage(s.health, dmg);
            s.health = res.hp;
            if (res.defeated) this.respawnSurvivor(s);
          }
          if (proj.wetnessInflicted > 0) {
            s.wetness = Math.min(100, s.wetness + proj.wetnessInflicted);
            if (proj.kind === "snowball" && s.firebrandLit) {
              s.firebrandLit = false;
              this.pushToast(s.id, "A snowball extinguished your Firebrand!");
            }
          }
          if (proj.staggerSec > 0) {
            s.staggerRemaining = Math.max(s.staggerRemaining, proj.staggerSec);
          }
          break;
        }
      }

      if (!hit) {
        for (let mIdx = this.mobs.length - 1; mIdx >= 0; mIdx--) {
          const mob = this.mobs[mIdx];
          if (Math.hypot(mob.x - proj.x, mob.z - proj.z) <= 1.25) {
            hit = true;
            mob.hp -= proj.damage;
            const shooter = this.survivors.get(proj.ownerId);
            if (mob.hp <= 0 && shooter) {
              this.onMobKilled(shooter, mob, mIdx);
            }
            break;
          }
        }
      }

      if (hit || proj.lifeSeconds <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private stepBots(dtSeconds: number): void {
    for (const bot of this.survivors.values()) {
      if (!bot.isBot) continue;
      bot.botThinkTimer -= dtSeconds;
      if (bot.botThinkTimer > 0) continue;
      bot.botThinkTimer = 2.0 + (bot.id.length % 3) * 0.6;

      // Cold bots head toward nearest lit campfire
      if (bot.heat < 45 && this.fires.length > 0) {
        let best = this.fires[0];
        let bestDist = Infinity;
        for (const f of this.fires) {
          const d = Math.hypot(f.x - bot.x, f.z - bot.z);
          if (d < bestDist) {
            bestDist = d;
            best = f;
          }
        }
        this.setMoveTarget(bot.id, best.x + 1.8, best.z + 1.2);
        continue;
      }

      // Hungry bots eat food if they have any
      if (bot.calories < 35 && countItem(bot.inventory, "ration_tin") > 0) {
        this.eatItem(bot.id, "ration_tin");
      }

      // Otherwise roam toward a nearby resource node or valley waypoint
      const angle = (this.nowMs * 0.0004 + bot.x * 0.3 + bot.id.length * 1.7) % (Math.PI * 2);
      const radius = 10 + (bot.id.length * 4) % 18;
      this.setMoveTarget(bot.id, Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
  }

  private onStorytellerEvent(event: StorytellerState["activeEvent"]): void {
    if (event === "supply_drop") {
      const angle = (this.storyteller.elapsedSeconds * 0.7) % (Math.PI * 2);
      const x = Math.cos(angle) * 20;
      const z = Math.sin(angle) * 18;
      this.supplyDrops.push({
        id: this.allocId("drop"),
        x: Number(x.toFixed(1)),
        z: Number(z.toFixed(1)),
        looted: false,
        items: [
          { itemId: "ration_tin", qty: 2 },
          { itemId: "salvage_metal", qty: 3 },
          { itemId: "wood", qty: 4 },
        ],
      });
    } else if (event === "snowhare_burst") {
      if (this.mobs.filter((m) => m.kind === "snowhare").length < 8) {
        this.mobs.push(
          createMob(this.allocId("hare"), "snowhare", -16, -6),
          createMob(this.allocId("hare"), "snowhare", -12, 8)
        );
      }
    } else if (event === "ice_stalker_hunt") {
      if (!this.mobs.some((m) => m.kind === "ice_stalker")) {
        this.mobs.push(createMob(this.allocId("stalker"), "ice_stalker", 22, -16));
      }
    }
    this.eventQueue.push({
      type: "toast",
      text: `Storyteller: ${this.storyteller.eventTitle}`,
    });
  }

  private onMobKilled(killer: SurvivorEntity, mob: MobEntity, idx: number): void {
    this.mobs.splice(idx, 1);
    killer.kills += 1;
    const drops = MOB_STATS[mob.kind].drops;
    for (const d of drops) {
      addItem(killer.inventory, d.itemId, d.qty);
    }
    this.pushToast(
      killer.id,
      `Defeated ${mob.kind.replace("_", " ")} (+${drops.map((d) => `${d.qty} ${ITEM_DEFS[d.itemId].name}`).join(", ")}).`
    );
  }

  private isPositionBlocked(
    x: number,
    z: number,
    playerId: string,
    partyId: string | undefined
  ): boolean {
    for (const s of this.structures) {
      if (s.kind !== "wall" && s.kind !== "door" && s.kind !== "hidden_hatch") continue;
      if ((s.kind === "door" || s.kind === "hidden_hatch") && s.isOpen) continue;
      if (
        (s.kind === "door" || s.kind === "hidden_hatch") &&
        hasStructureAccess(s, playerId, partyId, this.nowMs)
      ) {
        // Owner/party can brush through closed door smoothly if walking closely
        continue;
      }
      if (Math.abs(x - s.x) < 1.0 && Math.abs(z - s.z) < 1.0) {
        return true;
      }
    }
    return false;
  }

  private respawnSurvivor(p: SurvivorEntity): void {
    p.deaths += 1;
    p.health = HEALTH_MAX;
    p.heat = HEAT_MAX;
    p.wetness = 0;
    p.calories = CALORIES_START;
    p.hasMoveTarget = false;
    p.wrapActive = false;
    p.firebrandLit = false;
    p.equippedWeapon = "knife";
    p.armor = {};
    // [DECISIONS.md #10] Preserve private Map Notes across death; reset pack to starter kit
    p.inventory = createStarterInventory();
    const angle = (p.deaths * 2.1 + p.id.length) % (Math.PI * 2);
    p.x = Math.cos(angle) * 24;
    p.z = Math.sin(angle) * 18;
    p.targetX = p.x;
    p.targetZ = p.z;
    this.pushToast(p.id, "You froze or fell — respawned at the valley edge with starter gear (Map Notes kept).");
  }

  private pushToast(targetPlayerId: string, text: string): void {
    this.eventQueue.push({ type: "toast", targetPlayerId, text });
  }

  // ---- Snapshot Export / Import for [NET-02] Server Persistence & Viewer Sync ----

  exportPersistenceSnapshot(): WorldSnapshotData {
    return {
      version: 1,
      seed: this.seed,
      worldSize: this.worldSize,
      storyteller: { ...this.storyteller },
      fires: this.fires.map((f) => ({ ...f })),
      pitchedWraps: this.pitchedWraps.map((w) => ({ ...w })),
      structures: this.structures.map((s) => ({
        ...s,
        storage: s.storage ? s.storage.map((sl) => ({ ...sl })) : undefined,
      })),
      supplyDrops: this.supplyDrops.map((d) => ({
        ...d,
        items: d.items.map((sl) => ({ ...sl })),
      })),
      parties: Array.from(this.parties.values()).map((pt) => ({
        ...pt,
        memberIds: [...pt.memberIds],
      })),
      savedSurvivors: Array.from(this.survivors.values())
        .filter((s) => !s.isBot)
        .map((s) => ({
          id: s.id,
          name: s.name,
          isBoundAccount: s.isBoundAccount,
          x: s.x,
          z: s.z,
          health: s.health,
          heat: s.heat,
          wetness: s.wetness,
          calories: s.calories,
          equippedWeapon: s.equippedWeapon,
          armor: { ...s.armor },
          inventory: s.inventory.map((sl) => ({ ...sl })),
          mapNotes: s.mapNotes.map((n) => ({ ...n })),
          partyId: s.partyId,
          deaths: s.deaths,
          nightsSurvived: s.nightsSurvived,
          kills: s.kills,
          structuresBuilt: s.structuresBuilt,
          lastActiveAtMs: s.lastActiveAtMs,
        })),
    };
  }

  importPersistenceSnapshot(data: WorldSnapshotData): void {
    if (!data || data.version !== 1) return;
    this.storyteller = { ...data.storyteller };
    this.fires = data.fires.map((f) => ({ ...f }));
    this.pitchedWraps = data.pitchedWraps.map((w) => ({ ...w }));
    this.structures = data.structures.map((s) => ({
      ...s,
      storage: s.storage ? s.storage.map((sl) => ({ ...sl })) : undefined,
    }));
    this.supplyDrops = data.supplyDrops.map((d) => ({
      ...d,
      items: d.items.map((sl) => ({ ...sl })),
    }));
    this.parties.clear();
    for (const pt of data.parties) {
      this.parties.set(pt.id, { ...pt, memberIds: [...pt.memberIds] });
    }
    this.heatedTiles = evaluateEnclosedHeatedTiles(this.structures);
  }

  getViewerSnapshot(viewerId: string): ViewerStateSnapshot {
    const viewer = this.survivors.get(viewerId);
    const armorMods = viewer
      ? computeArmorModifiers(viewer.armor, viewer.wetness)
      : { whiteoutVisionBonus: 0 };
    const visRadius =
      this.storyteller.visibilityRadius + (armorMods.whiteoutVisionBonus ?? 0);

    return {
      seed: this.seed,
      worldSize: this.worldSize,
      storyteller: { ...this.storyteller },
      players: Array.from(this.survivors.values()).map((s) => ({
        id: s.id,
        name: s.name,
        isBot: s.isBot,
        x: s.x,
        z: s.z,
        facing: s.facing,
        health: s.health,
        heat: s.heat,
        wetness: s.wetness,
        calories: s.calories,
        nearFire: s.nearFire,
        inEnclosedRoom: s.inEnclosedRoom,
        huddleCount: s.huddleCount,
        zone: s.zone,
        qCooldown: s.qCooldown,
        wCooldown: s.wCooldown,
        eCooldown: s.eCooldown,
        rCooldown: s.rCooldown,
        sprintRemaining: s.sprintRemaining,
        wrapActive: s.wrapActive,
        firebrandLit: s.firebrandLit,
        equippedWeapon: s.equippedWeapon,
        armor: { ...s.armor },
        partyId: s.partyId,
        deaths: s.deaths,
        nightsSurvived: s.nightsSurvived,
        kills: s.kills,
        structuresBuilt: s.structuresBuilt,
      })),
      selfInventory: viewer ? viewer.inventory.map((sl) => ({ ...sl })) : [],
      selfMapNotes: viewer ? viewer.mapNotes.map((n) => ({ ...n })) : [],
      selfParty:
        viewer && viewer.partyId ? this.parties.get(viewer.partyId) : undefined,
      selfVisibilityRadius: visRadius,
      fires: this.fires,
      pitchedWraps: this.pitchedWraps,
      nodes: this.nodes,
      waterPatches: this.waterPatches,
      structures: this.structures.filter(
        (s) =>
          s.kind !== "snow_stash" ||
          s.ownerId === viewerId ||
          (viewer?.partyId && s.partyId === viewer.partyId) ||
          s.revealed
      ),
      heatedTileKeys: Array.from(this.heatedTiles),
      mobs: this.mobs,
      projectiles: this.projectiles,
      supplyDrops: this.supplyDrops,
    };
  }
}

export { BUILD_RECIPES };

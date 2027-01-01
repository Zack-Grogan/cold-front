// [BLD-01] 2 m x 2 m grid base building, wall/door/roof placement, structural integrity & enclosed room heating
// [MAT-01..04] Building materials: Snow Bricks (80 HP), Ice Blocks (160 HP), Wood (180/140 HP), Stone (360 HP)
// [BLD-02] Hearth / Stove (+20 C indoor heating, blizzard-proof, melts Snow/Ice within 1 tile per DECISIONS.md #4)
// [BLD-03] Dry Storage Rack (dries wet gear at 4/s, cures cooked meat into Dried Jerky)
// [BLD-04] Storage Crate (12 slots, raidable)
// [BLD-05] Lockable doors & windows (owner + party access)
// [BLD-06] Claim Stake (free 1/player/shard, 16 m radius, 5-day decay, 30-min Unbound guest reclaim per DECISIONS.md #1)
// [BLD-07] Hidden Entrances (disguised hatch/door)
// [BLD-08] Snow Codes (buried 4-slot stash with 6 marker patterns, 0.33x spoilage, revealed by Spear/Ice Probe)

import type { InventorySlot, ItemId } from "./items.js";
import type { Vec2 } from "./types.js";

export const GRID_TILE_SIZE = 2;
export const CLAIM_STAKE_RADIUS = 16;
export const CLAIM_STAKE_DECAY_SECONDS = 5 * 24 * 60 * 60; // 5 days
export const UNBOUND_CLAIM_RECLAIM_SECONDS = 30 * 60; // 30 minutes per DECISIONS.md #1
export const HEARTH_FUEL_PER_WOOD_SECONDS = 180;
export const HEARTH_MELT_DAMAGE_PER_SEC = 1.2; // [DECISIONS.md #4] melts Snow/Ice within 1 tile
export const DRY_RACK_CURE_SECONDS = 45;

export type BuildingMaterial = "snow" | "ice" | "wood" | "stone";

export type StructureKind =
  | "claim_stake"
  | "wall"
  | "door"
  | "roof"
  | "hearth"
  | "crate"
  | "dry_rack"
  | "hidden_hatch"
  | "snow_stash";

export type SnowCodePattern =
  | "crossed_sticks"
  | "three_stones"
  | "bone_arrow"
  | "ice_cairn"
  | "pine_ring"
  | "twin_notch";

export interface StructurePiece {
  id: string;
  kind: StructureKind;
  material: BuildingMaterial;
  tileX: number;
  tileZ: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  ownerId: string;
  ownerBound: boolean; // false for unsaved guest (Unbound 30-min reclaim window)
  partyId?: string;
  isOpen?: boolean; // for door / hidden_hatch
  fuelSeconds?: number; // for hearth
  storage?: InventorySlot[]; // for crate / dry_rack / snow_stash
  cureProgress?: number; // seconds toward curing cooked meat on dry_rack
  snowCodePattern?: SnowCodePattern;
  revealed?: boolean; // for snow_stash
  lastActiveAtMs: number;
}

export interface BuildRecipe {
  kind: StructureKind;
  material: BuildingMaterial;
  label: string;
  maxHp: number;
  cost: Partial<Record<ItemId, number>>;
}

export const BUILD_RECIPES: readonly BuildRecipe[] = [
  { kind: "claim_stake", material: "wood", label: "Claim Stake (Free)", maxHp: 200, cost: {} },
  { kind: "wall", material: "snow", label: "Snow Brick Wall", maxHp: 80, cost: { snow_brick: 2 } },
  { kind: "wall", material: "ice", label: "Ice Block Wall", maxHp: 160, cost: { ice_block: 2 } },
  { kind: "wall", material: "wood", label: "Timber Wall", maxHp: 180, cost: { wood: 2 } },
  { kind: "wall", material: "stone", label: "Stone Wall", maxHp: 360, cost: { stone: 3 } },
  { kind: "door", material: "wood", label: "Timber Door", maxHp: 140, cost: { wood: 2 } },
  { kind: "door", material: "snow", label: "Snow Door", maxHp: 80, cost: { snow_brick: 2 } },
  { kind: "roof", material: "snow", label: "Snow Roof", maxHp: 80, cost: { snow_brick: 2 } },
  { kind: "roof", material: "ice", label: "Ice Roof", maxHp: 140, cost: { ice_block: 2 } },
  { kind: "roof", material: "wood", label: "Timber Roof", maxHp: 160, cost: { wood: 2 } },
  { kind: "hearth", material: "stone", label: "Hearth / Stove", maxHp: 240, cost: { stone: 6, wood: 2 } },
  { kind: "crate", material: "wood", label: "Storage Crate (12 slots)", maxHp: 120, cost: { wood: 4 } },
  { kind: "dry_rack", material: "wood", label: "Dry Storage Rack", maxHp: 100, cost: { wood: 4, hide: 2 } },
  { kind: "hidden_hatch", material: "snow", label: "Hidden Entrance", maxHp: 100, cost: { snow_brick: 2, wood: 1 } },
  { kind: "snow_stash", material: "snow", label: "Snow Code Stash (4 slots)", maxHp: 60, cost: { snow_brick: 1 } },
];

export function worldToTile(pos: Vec2): { tileX: number; tileZ: number } {
  return {
    tileX: Math.round(pos.x / GRID_TILE_SIZE),
    tileZ: Math.round(pos.z / GRID_TILE_SIZE),
  };
}

export function tileToWorld(tileX: number, tileZ: number): Vec2 {
  return {
    x: tileX * GRID_TILE_SIZE,
    z: tileZ * GRID_TILE_SIZE,
  };
}

export function tileKey(tileX: number, tileZ: number): string {
  return `${tileX},${tileZ}`;
}

export function getBuildRecipe(
  kind: StructureKind,
  material: BuildingMaterial
): BuildRecipe | undefined {
  return (
    BUILD_RECIPES.find((r) => r.kind === kind && r.material === material) ??
    BUILD_RECIPES.find((r) => r.kind === kind)
  );
}

/**
 * Checks whether a survivor can open/use or build within a structure's permissions
 * (owner, same party, or Unbound guest stake left offline > 30 minutes).
 */
export function hasStructureAccess(
  structure: StructurePiece,
  playerId: string,
  playerPartyId: string | undefined,
  nowMs: number
): boolean {
  if (structure.ownerId === playerId) return true;
  if (playerPartyId && structure.partyId && structure.partyId === playerPartyId) {
    return true;
  }
  // [DECISIONS.md #1] Unbound guest Claim Stake becomes reclaimable after 30 min offline
  if (
    structure.kind === "claim_stake" &&
    !structure.ownerBound &&
    nowMs - structure.lastActiveAtMs >= UNBOUND_CLAIM_RECLAIM_SECONDS * 1000
  ) {
    return true;
  }
  return false;
}

/**
 * Checks if a build coordinate is protected by someone else's active Claim Stake.
 */
export function findBlockingClaimStake(
  pos: Vec2,
  structures: readonly StructurePiece[],
  builderId: string,
  builderPartyId: string | undefined,
  nowMs: number
): StructurePiece | null {
  for (const s of structures) {
    if (s.kind !== "claim_stake") continue;
    const dist = Math.hypot(pos.x - s.x, pos.z - s.z);
    if (dist <= CLAIM_STAKE_RADIUS) {
      if (!hasStructureAccess(s, builderId, builderPartyId, nowMs)) {
        return s;
      }
    }
  }
  return null;
}

/**
 * [BLD-01] Structural integrity check: roofs require at least 2 adjacent or
 * same-tile vertical supports (walls or closed/open doors/hatches).
 * Returns IDs of collapsed roofs and mutates the structures array.
 */
export function collapseUnsupportedRoofs(structures: StructurePiece[]): string[] {
  const supportKeys = new Set<string>();
  for (const s of structures) {
    if (s.kind === "wall" || s.kind === "door" || s.kind === "hidden_hatch") {
      supportKeys.add(tileKey(s.tileX, s.tileZ));
    }
  }

  const collapsed: string[] = [];
  for (let i = structures.length - 1; i >= 0; i--) {
    const s = structures[i];
    if (s.kind !== "roof") continue;

    let supports = 0;
    const checkOffsets = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (const [dx, dz] of checkOffsets) {
      if (supportKeys.has(tileKey(s.tileX + dx, s.tileZ + dz))) {
        supports++;
      }
    }

    if (supports < 2) {
      collapsed.push(s.id);
      structures.splice(i, 1);
    }
  }

  return collapsed;
}

/**
 * [BLD-01, BLD-02] Evaluates which grid tiles are inside a fully enclosed,
 * roofed room heated by a lit Hearth/Stove.
 * A room is enclosed when every reachable interior tile has a roof and is
 * bounded on all 4 cardinal sides by walls or closed doors/hatches.
 */
export function evaluateEnclosedHeatedTiles(
  structures: readonly StructurePiece[]
): Set<string> {
  const barriers = new Set<string>();
  const roofs = new Set<string>();
  const litHearths: StructurePiece[] = [];

  for (const s of structures) {
    const key = tileKey(s.tileX, s.tileZ);
    if (s.kind === "wall") {
      barriers.add(key);
    } else if ((s.kind === "door" || s.kind === "hidden_hatch") && !s.isOpen) {
      barriers.add(key);
    } else if (s.kind === "roof") {
      roofs.add(key);
    } else if (s.kind === "hearth" && (s.fuelSeconds ?? 0) > 0) {
      litHearths.push(s);
    }
  }

  const heatedTiles = new Set<string>();
  const maxRoomTiles = 36;

  for (const hearth of litHearths) {
    const startKey = tileKey(hearth.tileX, hearth.tileZ);
    if (!roofs.has(startKey)) continue;

    const visited = new Set<string>([startKey]);
    const queue: Array<[number, number]> = [[hearth.tileX, hearth.tileZ]];
    let isLeaking = false;

    while (queue.length > 0) {
      const [tx, tz] = queue.shift()!;
      if (!roofs.has(tileKey(tx, tz))) {
        isLeaking = true;
        break;
      }

      const dirs: Array<[number, number]> = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dz] of dirs) {
        const nx = tx + dx;
        const nz = tz + dz;
        const nKey = tileKey(nx, nz);
        if (barriers.has(nKey) || visited.has(nKey)) continue;

        if (!roofs.has(nKey) || visited.size >= maxRoomTiles) {
          isLeaking = true;
          break;
        }
        visited.add(nKey);
        queue.push([nx, nz]);
      }
      if (isLeaking) break;
    }

    if (!isLeaking) {
      for (const key of visited) {
        heatedTiles.add(key);
      }
    }
  }

  return heatedTiles;
}

/**
 * Steps active Hearths (fuel burn + melting Snow/Ice within 1 tile per DECISIONS.md #4)
 * and Dry Storage Racks (curing cooked meat into Dried Jerky [FOD-06]).
 */
export function stepStructures(
  structures: StructurePiece[],
  dtSeconds: number
): { meltedIds: string[]; curedCount: number } {
  const meltedIds: string[] = [];
  let curedCount = 0;
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return { meltedIds, curedCount };
  }

  const litHearths: StructurePiece[] = [];
  for (const s of structures) {
    if (s.kind === "hearth" && (s.fuelSeconds ?? 0) > 0) {
      s.fuelSeconds = Math.max(0, (s.fuelSeconds ?? 0) - dtSeconds);
      if (s.fuelSeconds > 0) {
        litHearths.push(s);
      }
    }

    // [BLD-03, FOD-06] Dry Storage Rack cures cooked meat into Dried Jerky
    if (s.kind === "dry_rack" && s.storage && s.storage.length > 0) {
      const meatSlot = s.storage.find(
        (slot) =>
          slot.itemId === "cooked_bear_meat" || slot.itemId === "cooked_hare_meat"
      );
      if (meatSlot) {
        s.cureProgress = (s.cureProgress ?? 0) + dtSeconds;
        if (s.cureProgress >= DRY_RACK_CURE_SECONDS) {
          s.cureProgress = 0;
          meatSlot.qty -= 1;
          if (meatSlot.qty <= 0) {
            const idx = s.storage.indexOf(meatSlot);
            if (idx >= 0) s.storage.splice(idx, 1);
          }
          const jerky = s.storage.find((slot) => slot.itemId === "dried_jerky");
          if (jerky) {
            jerky.qty += 1;
          } else {
            s.storage.push({ itemId: "dried_jerky", qty: 1, spoilRemaining: 12600 });
          }
          curedCount++;
        }
      }
    }
  }

  // [DECISIONS.md #4] Lit Hearths slowly melt adjacent Snow/Ice structures within 1 grid tile
  if (litHearths.length > 0) {
    for (let i = structures.length - 1; i >= 0; i--) {
      const s = structures[i];
      if (s.material !== "snow" && s.material !== "ice") continue;
      if (s.kind === "snow_stash") continue;

      const nearLitHearth = litHearths.some(
        (h) =>
          Math.abs(h.tileX - s.tileX) <= 1 && Math.abs(h.tileZ - s.tileZ) <= 1
      );
      if (nearLitHearth) {
        s.hp -= HEARTH_MELT_DAMAGE_PER_SEC * dtSeconds;
        if (s.hp <= 0) {
          meltedIds.push(s.id);
          structures.splice(i, 1);
        }
      }
    }
  }

  if (meltedIds.length > 0) {
    collapseUnsupportedRoofs(structures);
  }

  return { meltedIds, curedCount };
}

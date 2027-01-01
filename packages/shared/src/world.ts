// [SYS-WORLD-01] Seeded procedural 4-zone glacier valley (timberline, valley, glacier shelf, frozen river)
// [SYS-WATER-01] Thin ice creaking (1.5 s) and open meltwater leads

import { WORLD_HALF_SIZE, WORLD_SIZE } from "./constants.js";
import type { Vec2 } from "./types.js";

export type BiomeZone =
  | "frozen_valley"
  | "pine_timberline"
  | "glacier_shelf"
  | "frozen_river";

export type ResourceNodeKind =
  | "pine_tree"
  | "stone_outcrop"
  | "ice_ridge"
  | "pine_forage"
  | "salvage_crate"
  | "snow_drift";

export interface ResourceNode {
  id: string;
  kind: ResourceNodeKind;
  zone: BiomeZone;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  respawnTimer: number;
}

export interface WaterPatch {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: "thin_ice" | "meltwater";
  creakProgress: number; // 0..1.5 seconds before cracking into meltwater
  refreezeTimer: number;
}

export interface GeneratedWorld {
  seed: number;
  worldSize: number;
  nodes: ResourceNode[];
  waterPatches: WaterPatch[];
}

export const THIN_ICE_BREAK_SECONDS = 1.5;
export const THIN_ICE_REFREEZE_SECONDS = 45;

/**
 * Deterministic 32-bit PRNG (Mulberry32) so client and server generate the exact
 * same glacier valley layout from a single integer seed.
 */
export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Classifies any world coordinate into one of the four glacier valley zones.
 */
export function getBiomeZoneAt(x: number, z: number, seed = 1337): BiomeZone {
  const phase = ((seed % 97) / 97) * Math.PI * 2;
  const riverCenterZ = 16 + Math.sin(x * 0.08 + phase) * 5.5;
  if (Math.abs(z - riverCenterZ) < 6.5 && x > -26) {
    return "frozen_river";
  }
  if (x > 10 && z < 8) {
    return "glacier_shelf";
  }
  if (x < -10) {
    return "pine_timberline";
  }
  return "frozen_valley";
}

export function getZoneWindChillMultiplier(zone: BiomeZone): number {
  switch (zone) {
    case "glacier_shelf":
      return 1.35; // +35% wind chill per Compendium §8
    case "frozen_river":
      return 1.15;
    case "pine_timberline":
      return 0.85; // Trees shelter from wind
    case "frozen_valley":
    default:
      return 1.0;
  }
}

export function getZoneDisplayName(zone: BiomeZone): string {
  switch (zone) {
    case "pine_timberline":
      return "Pine Timberline";
    case "glacier_shelf":
      return "Glacier Shelf";
    case "frozen_river":
      return "Frozen River";
    case "frozen_valley":
    default:
      return "Frozen Valley";
  }
}

export function generateProceduralWorld(
  seed: number,
  worldSize = WORLD_SIZE
): GeneratedWorld {
  const rng = createSeededRng(seed);
  const half = worldSize / 2 - 4;
  const nodes: ResourceNode[] = [];
  const waterPatches: WaterPatch[] = [];

  const isTooCloseToSpawnOrNodes = (x: number, z: number, minDist: number): boolean => {
    if (Math.hypot(x, z) < 7.5) return true;
    for (const n of nodes) {
      if (Math.hypot(n.x - x, n.z - z) < minDist) return true;
    }
    return false;
  };

  let nodeId = 1;
  const spawnNodes = (
    kind: ResourceNodeKind,
    targetZone: BiomeZone,
    count: number,
    maxHp: number,
    minSpacing: number
  ) => {
    let attempts = 0;
    let placed = 0;
    while (placed < count && attempts < count * 25) {
      attempts++;
      const x = (rng() * 2 - 1) * half;
      const z = (rng() * 2 - 1) * half;
      const zone = getBiomeZoneAt(x, z, seed);
      if (zone !== targetZone) continue;
      if (isTooCloseToSpawnOrNodes(x, z, minSpacing)) continue;

      nodes.push({
        id: `node-${nodeId++}`,
        kind,
        zone,
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        hp: maxHp,
        maxHp,
        respawnTimer: 0,
      });
      placed++;
    }
  };

  // Pine Timberline: timber & pine needle forage
  spawnNodes("pine_tree", "pine_timberline", 24, 60, 3.8);
  spawnNodes("pine_forage", "pine_timberline", 10, 20, 3.2);

  // Frozen Valley: starter trees, rocks, forage & snow drifts
  spawnNodes("pine_tree", "frozen_valley", 8, 60, 4.5);
  spawnNodes("stone_outcrop", "frozen_valley", 10, 80, 4.2);
  spawnNodes("pine_forage", "frozen_valley", 6, 20, 3.5);
  spawnNodes("snow_drift", "frozen_valley", 8, 25, 4.0);

  // Glacier Shelf: ice ridges, stone outcrops, high-value salvage crates
  spawnNodes("ice_ridge", "glacier_shelf", 12, 70, 4.2);
  spawnNodes("stone_outcrop", "glacier_shelf", 6, 80, 4.5);
  spawnNodes("salvage_crate", "glacier_shelf", 8, 40, 5.5);

  // Frozen River: thin ice & open meltwater leads along the river course
  const phase = ((seed % 97) / 97) * Math.PI * 2;
  let patchIdx = 1;
  for (let x = -22; x <= half - 2; x += 7.5) {
    const z = 16 + Math.sin(x * 0.08 + phase) * 5.5;
    if (Math.abs(z) > WORLD_HALF_SIZE - 4) continue;
    const isMeltwater = patchIdx % 3 === 0;
    waterPatches.push({
      id: `water-${patchIdx++}`,
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      radius: isMeltwater ? 3.2 : 3.6,
      kind: isMeltwater ? "meltwater" : "thin_ice",
      creakProgress: 0,
      refreezeTimer: 0,
    });
  }

  return {
    seed,
    worldSize,
    nodes,
    waterPatches,
  };
}

/**
 * Checks whether a survivor stands on thin ice or inside open meltwater.
 */
export function findWaterPatchAt(
  pos: Vec2,
  patches: readonly WaterPatch[]
): WaterPatch | null {
  for (const patch of patches) {
    const dist = Math.hypot(pos.x - patch.x, pos.z - patch.z);
    if (dist <= patch.radius) {
      return patch;
    }
  }
  return null;
}

/**
 * Advances thin-ice creaking under weight and gradual refreezing of broken ice.
 */
export function stepWaterPatches(
  patches: WaterPatch[],
  occupantSpeeds: Map<string, number>,
  dtSeconds: number
): void {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;

  for (const patch of patches) {
    if (patch.kind === "thin_ice") {
      const weightSpeed = occupantSpeeds.get(patch.id);
      if (weightSpeed !== undefined) {
        // Sprinting cracks thin ice 40% faster
        const crackRate = weightSpeed > 6.5 ? 1.4 : 1.0;
        patch.creakProgress += dtSeconds * crackRate;
        if (patch.creakProgress >= THIN_ICE_BREAK_SECONDS) {
          patch.kind = "meltwater";
          patch.creakProgress = 0;
          patch.refreezeTimer = THIN_ICE_REFREEZE_SECONDS;
        }
      } else if (patch.creakProgress > 0) {
        patch.creakProgress = Math.max(0, patch.creakProgress - dtSeconds * 0.5);
      }
    } else if (patch.refreezeTimer > 0) {
      patch.refreezeTimer = Math.max(0, patch.refreezeTimer - dtSeconds);
      if (patch.refreezeTimer <= 0) {
        patch.kind = "thin_ice";
      }
    }
  }
}

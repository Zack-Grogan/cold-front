// [MOB-01] Polar Bear (180 HP, 32 bite + knockback, drawn 45 m by cooking/blood, retreats on 2 Firebrand hits)
// [MOB-02] Ice Stalker (220 HP, 28 claw + 15 chill, whiteout/night only, avoids lit fires/Hearths, retreats at dawn)
// [MOB-03] Snowhare (15 HP, flees within 10 m, drops Snowhare Meat + Hide)

import { clampWorldPosition } from "./movement.js";
import type { FireSource, Vec2 } from "./types.js";
import type { ItemId } from "./items.js";

export type MobKind = "polar_bear" | "ice_stalker" | "snowhare";

export interface MobEntity {
  id: string;
  kind: MobKind;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  facing: number;
  attackCooldown: number;
  firebrandHits: number;
  fleeTimer: number;
  wanderTimer: number;
  wanderTargetX: number;
  wanderTargetZ: number;
}

export interface MobStats {
  maxHp: number;
  speed: number;
  damage: number;
  attackRange: number;
  attackCooldown: number;
  aggroRange: number;
  chillInflicted: number;
  knockback: number;
  drops: Array<{ itemId: ItemId; qty: number }>;
}

export const MOB_STATS: Record<MobKind, MobStats> = {
  polar_bear: {
    maxHp: 180,
    speed: 4.3,
    damage: 32,
    attackRange: 2.3,
    attackCooldown: 1.6,
    aggroRange: 18,
    chillInflicted: 0,
    knockback: 3.4,
    drops: [
      { itemId: "raw_bear_meat", qty: 3 },
      { itemId: "bear_pelt", qty: 1 },
      { itemId: "bear_fat", qty: 2 },
    ],
  },
  ice_stalker: {
    maxHp: 220,
    speed: 4.8,
    damage: 28,
    attackRange: 2.4,
    attackCooldown: 1.4,
    aggroRange: 26,
    chillInflicted: 15,
    knockback: 2.0,
    drops: [
      { itemId: "frost_core", qty: 1 },
      { itemId: "bone", qty: 3 },
    ],
  },
  snowhare: {
    maxHp: 15,
    speed: 5.4,
    damage: 0,
    attackRange: 0,
    attackCooldown: 0,
    aggroRange: 10,
    chillInflicted: 0,
    knockback: 0,
    drops: [
      { itemId: "raw_hare_meat", qty: 1 },
      { itemId: "hide", qty: 1 },
    ],
  },
};

export interface MobTarget {
  id: string;
  x: number;
  z: number;
  isCookingOrBloodied?: boolean;
  isAlive: boolean;
}

export interface MobHitResult {
  mobId: string;
  mobKind: MobKind;
  targetId: string;
  damage: number;
  chillInflicted: number;
  knockback: number;
}

export function createMob(
  id: string,
  kind: MobKind,
  x: number,
  z: number
): MobEntity {
  const stats = MOB_STATS[kind];
  return {
    id,
    kind,
    x,
    z,
    homeX: x,
    homeZ: z,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    facing: 0,
    attackCooldown: 0,
    firebrandHits: 0,
    fleeTimer: 0,
    wanderTimer: 2,
    wanderTargetX: x,
    wanderTargetZ: z,
  };
}

/**
 * Applies a Firebrand hit to a Polar Bear; 2 hits send it retreating!
 */
export function applyFirebrandToMob(mob: MobEntity): boolean {
  if (mob.kind !== "polar_bear") return false;
  mob.firebrandHits += 1;
  if (mob.firebrandHits >= 2) {
    mob.fleeTimer = 14;
    mob.firebrandHits = 0;
    return true;
  }
  return false;
}

/**
 * Steps all active wildlife & threat mobs (Polar Bear, Ice Stalker, Snowhare) for one tick.
 * Returns any melee hits landed on survivors this tick.
 */
export function stepMobs(
  mobs: MobEntity[],
  targets: readonly MobTarget[],
  fires: readonly FireSource[],
  isNightOrWhiteout: boolean,
  dtSeconds: number
): MobHitResult[] {
  const hits: MobHitResult[] = [];
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return hits;

  for (let i = mobs.length - 1; i >= 0; i--) {
    const mob = mobs[i];
    const stats = MOB_STATS[mob.kind];
    mob.attackCooldown = Math.max(0, mob.attackCooldown - dtSeconds);
    mob.fleeTimer = Math.max(0, mob.fleeTimer - dtSeconds);

    // [MOB-02] Ice Stalker retreats when dawn breaks
    if (mob.kind === "ice_stalker" && !isNightOrWhiteout) {
      mob.fleeTimer = Math.max(mob.fleeTimer, 5);
    }

    // Find nearest living survivor
    let nearest: MobTarget | null = null;
    let nearestDist = Infinity;
    for (const t of targets) {
      if (!t.isAlive) continue;
      const dist = Math.hypot(t.x - mob.x, t.z - mob.z);
      const effectiveAggro =
        mob.kind === "polar_bear" && t.isCookingOrBloodied ? 45 : stats.aggroRange;
      if (dist <= effectiveAggro && dist < nearestDist) {
        nearestDist = dist;
        nearest = t;
      }
    }

    let moveX = 0;
    let moveZ = 0;

    // [MOB-02] Ice Stalker avoids lit fires/Hearths within 6.5 m
    if (mob.kind === "ice_stalker") {
      for (const fire of fires) {
        const dx = mob.x - fire.x;
        const dz = mob.z - fire.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 6.5 && dist > 0.01) {
          moveX = dx / dist;
          moveZ = dz / dist;
          break;
        }
      }
    }

    if (moveX === 0 && moveZ === 0) {
      if (mob.fleeTimer > 0 && nearest) {
        const dx = mob.x - nearest.x;
        const dz = mob.z - nearest.z;
        const dist = Math.hypot(dx, dz) || 1;
        moveX = dx / dist;
        moveZ = dz / dist;
      } else if (mob.kind === "snowhare") {
        // [MOB-03] Snowhare bolts away from players within 10 m
        if (nearest) {
          const dx = mob.x - nearest.x;
          const dz = mob.z - nearest.z;
          const dist = Math.hypot(dx, dz) || 1;
          moveX = dx / dist;
          moveZ = dz / dist;
        }
      } else if (nearest) {
        // Polar Bear / Ice Stalker chase & strike
        if (nearestDist <= stats.attackRange) {
          mob.facing = Math.atan2(nearest.x - mob.x, nearest.z - mob.z);
          if (mob.attackCooldown <= 0) {
            mob.attackCooldown = stats.attackCooldown;
            hits.push({
              mobId: mob.id,
              mobKind: mob.kind,
              targetId: nearest.id,
              damage: stats.damage,
              chillInflicted: stats.chillInflicted,
              knockback: stats.knockback,
            });
          }
        } else {
          const dx = nearest.x - mob.x;
          const dz = nearest.z - mob.z;
          const dist = Math.hypot(dx, dz) || 1;
          moveX = dx / dist;
          moveZ = dz / dist;
        }
      } else {
        // Gentle patrol around home coordinate
        mob.wanderTimer -= dtSeconds;
        if (mob.wanderTimer <= 0) {
          mob.wanderTimer = 3.5 + ((mob.id.length * 1.7) % 3);
          const angle = (mob.x * 1.3 + mob.z * 0.7 + mob.wanderTimer) % (Math.PI * 2);
          mob.wanderTargetX = mob.homeX + Math.cos(angle) * 6;
          mob.wanderTargetZ = mob.homeZ + Math.sin(angle) * 6;
        }
        const dx = mob.wanderTargetX - mob.x;
        const dz = mob.wanderTargetZ - mob.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.6) {
          moveX = (dx / dist) * 0.5;
          moveZ = (dz / dist) * 0.5;
        }
      }
    }

    if (moveX !== 0 || moveZ !== 0) {
      const next = clampWorldPosition({
        x: mob.x + moveX * stats.speed * dtSeconds,
        z: mob.z + moveZ * stats.speed * dtSeconds,
      });
      mob.x = next.x;
      mob.z = next.z;
      mob.facing = Math.atan2(moveX, moveZ);
    }
  }

  return hits;
}

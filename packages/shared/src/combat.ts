import {
  HEALTH_MAX,
  MELEE_ARC_RAD,
  MELEE_RANGE,
  PLAYER_RADIUS,
  WORLD_HALF_SIZE,
} from "./constants.js";
import { clamp } from "./heat.js";
import { clampWorldPosition } from "./movement.js";
import type { CombatTarget, MeleeArcOptions, MeleeHit, Vec2 } from "./types.js";

/**
 * Normalizes an angle difference to [-PI, PI].
 */
export function normalizeAngleDiff(angleRad: number): number {
  let diff = angleRad;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Computes yaw angle (matching Three.js Y-rotation where +Z is 0 and +X is +PI/2)
 * from an origin point toward an aim point on the snow plane.
 */
export function computeAimAngle(origin: Vec2, aimPoint: Vec2, fallbackAngle = 0): number {
  const dx = aimPoint.x - origin.x;
  const dz = aimPoint.z - origin.z;
  if (Math.hypot(dx, dz) < 1e-4) {
    return fallbackAngle;
  }
  return Math.atan2(dx, dz);
}

/**
 * Evaluates which targets fall inside a frontal melee cone/arc.
 * Accounts for target capsule radius so edge hits feel fair and crisp.
 */
export function evaluateMeleeArc(
  attackerPos: Vec2,
  aimAngleRad: number,
  targets: readonly CombatTarget[],
  options: Partial<MeleeArcOptions> = {}
): MeleeHit[] {
  const range = options.range ?? MELEE_RANGE;
  const arcRad = options.arcRad ?? MELEE_ARC_RAD;
  const halfArc = arcRad / 2;

  if (range <= 0 || arcRad <= 0) {
    return [];
  }

  const hits: MeleeHit[] = [];

  for (const target of targets) {
    const dx = target.x - attackerPos.x;
    const dz = target.z - attackerPos.z;
    const dist = Math.hypot(dx, dz);
    const targetRadius = target.radius ?? PLAYER_RADIUS;

    if (dist > range + targetRadius) {
      continue;
    }

    // If overlapping right on top of the attacker, always register inside arc.
    if (dist < 1e-4) {
      hits.push({ targetId: target.id, distance: 0 });
      continue;
    }

    const angleToTarget = Math.atan2(dx, dz);
    const diff = Math.abs(normalizeAngleDiff(angleToTarget - aimAngleRad));

    // Allow a small angular forgiveness based on capsule radius at close distance.
    const angularForgiveness = Math.asin(Math.min(1, targetRadius / Math.max(dist, targetRadius)));
    if (diff <= halfArc + angularForgiveness * 0.35) {
      hits.push({ targetId: target.id, distance: dist });
    }
  }

  hits.sort((a, b) => a.distance - b.distance);
  return hits;
}

export function isCooldownReady(cooldownRemaining: number): boolean {
  return !Number.isFinite(cooldownRemaining) || cooldownRemaining <= 0;
}

export function tickCooldown(cooldownRemaining: number, dtSeconds: number): number {
  if (!Number.isFinite(cooldownRemaining) || cooldownRemaining <= 0) return 0;
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return cooldownRemaining;
  return Math.max(0, cooldownRemaining - dtSeconds);
}

export function applyDamage(
  currentHp: number,
  damage: number,
  maxHp = HEALTH_MAX
): { hp: number; defeated: boolean } {
  const safeDamage = Number.isFinite(damage) ? Math.max(0, damage) : 0;
  const nextHp = clamp(currentHp - safeDamage, 0, maxHp);
  return {
    hp: nextHp,
    defeated: nextHp <= 0,
  };
}

/**
 * Computes a world-clamped knockback destination away from the attacker.
 */
export function computeKnockbackPosition(
  originPos: Vec2,
  targetPos: Vec2,
  knockbackDistance: number,
  fallbackAngleRad = 0,
  worldHalfSize = WORLD_HALF_SIZE
): Vec2 {
  const dx = targetPos.x - originPos.x;
  const dz = targetPos.z - originPos.z;
  const dist = Math.hypot(dx, dz);

  const dirX = dist > 1e-4 ? dx / dist : Math.sin(fallbackAngleRad);
  const dirZ = dist > 1e-4 ? dz / dist : Math.cos(fallbackAngleRad);

  return clampWorldPosition(
    {
      x: targetPos.x + dirX * knockbackDistance,
      z: targetPos.z + dirZ * knockbackDistance,
    },
    worldHalfSize
  );
}

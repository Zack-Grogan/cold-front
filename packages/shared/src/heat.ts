import {
  HEAT_AMBIENT_DRAIN_PER_SEC,
  HEAT_FIRE_RECOVERY_PER_SEC,
  HEAT_MAX,
  HEAT_MIN,
} from "./constants.js";
import type { FireSource, HeatStepConfig, HeatStepResult, Vec2 } from "./types.js";

export const DEFAULT_HEAT_CONFIG: HeatStepConfig = {
  minHeat: HEAT_MIN,
  maxHeat: HEAT_MAX,
  ambientDrainPerSec: HEAT_AMBIENT_DRAIN_PER_SEC,
  fireRecoveryPerSec: HEAT_FIRE_RECOVERY_PER_SEC,
  drainMultiplier: 1.0,
};

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function distance2D(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.hypot(dx, dz);
}

/**
 * Computes whether a position is warmed by any active fire source and returns
 * a normalized warmth factor in [0.5, 1.0] (strongest close to the fire).
 */
export function evaluateFireWarmth(
  playerPos: Vec2,
  fires: readonly FireSource[]
): { nearFire: boolean; warmthFactor: number } {
  let bestWarmth = 0;

  for (const fire of fires) {
    if (fire.warmRadius <= 0) continue;
    const dist = distance2D(playerPos.x, playerPos.z, fire.x, fire.z);
    if (dist <= fire.warmRadius) {
      const proximity = 1 - dist / fire.warmRadius;
      const factor = 0.5 + 0.5 * proximity;
      if (factor > bestWarmth) {
        bestWarmth = factor;
      }
    }
  }

  return {
    nearFire: bestWarmth > 0,
    warmthFactor: bestWarmth,
  };
}

/**
 * Advances a survivor's body heat for one authoritative simulation tick.
 */
export function stepBodyHeat(
  currentHeat: number,
  playerPos: Vec2,
  fires: readonly FireSource[],
  dtSeconds: number,
  overrides?: Partial<HeatStepConfig>
): HeatStepResult {
  const config: HeatStepConfig = {
    ...DEFAULT_HEAT_CONFIG,
    ...overrides,
  };

  const clampedStart = clamp(currentHeat, config.minHeat, config.maxHeat);
  const { nearFire, warmthFactor } = evaluateFireWarmth(playerPos, fires);

  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return {
      heat: clampedStart,
      nearFire,
      isFrozen: clampedStart <= config.minHeat,
      delta: 0,
    };
  }

  const drainScale = Number.isFinite(config.drainMultiplier)
    ? Math.max(0, config.drainMultiplier)
    : 1.0;

  const rawDelta = nearFire
    ? config.fireRecoveryPerSec * warmthFactor * dtSeconds
    : -config.ambientDrainPerSec * drainScale * dtSeconds;

  const nextHeat = clamp(clampedStart + rawDelta, config.minHeat, config.maxHeat);

  return {
    heat: nextHeat,
    nearFire,
    isFrozen: nextHeat <= config.minHeat,
    delta: nextHeat - clampedStart,
  };
}

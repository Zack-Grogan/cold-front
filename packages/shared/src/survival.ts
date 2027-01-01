// [SYS-HEAT-01] Body heat (0-100) linked to wetness, calories, huddling, weather, fires & heated rooms
// [SYS-WET-01] Wetness (0-100): multiplies cold loss, sprint sweat, meltwater soak, fire drying
// [SYS-HUNGER-01] Hunger/calories (0-100): threshold penalties (<20 halves warming, 0 drains by fire) & spoilage
// [SYS-HUDDLE-01] Proximity huddling: -12% heat loss per nearby survivor, up to 3 neighbors

import {
  HEAT_AMBIENT_DRAIN_PER_SEC,
  HEAT_FIRE_RECOVERY_PER_SEC,
  HEAT_MAX,
  HEAT_MIN,
} from "./constants.js";
import { clamp, distance2D, evaluateFireWarmth } from "./heat.js";
import type { FireSource, Vec2 } from "./types.js";

export const WETNESS_MIN = 0;
export const WETNESS_MAX = 100;
export const CALORIES_MIN = 0;
export const CALORIES_MAX = 100;
export const CALORIES_START = 70;

export const HUDDLE_RADIUS = 3.2;
export const HUDDLE_MAX_NEIGHBORS = 3;
export const HUDDLE_REDUCTION_PER_NEIGHBOR = 0.12;

export const FIRE_DRY_RATE_PER_SEC = 3.0;
export const MELTWATER_HEAT_DRAIN_PER_SEC = 4.0;
export const SPRINT_SWEAT_PER_SEC = 2.2;
export const CALORIE_BASE_DRAIN_PER_SEC = 1 / 12; // ~1 calorie every 12 s per Compendium §2

// [DECISIONS.md #5] Standardized 3-tier spoilage multipliers
export const SPOILAGE_MULTIPLIER_OUTDOORS = 1.0;
export const SPOILAGE_MULTIPLIER_WARM_ROOM = 2.5;
export const SPOILAGE_MULTIPLIER_COLD_STASH = 1 / 3; // 3x slower spoilage

export interface PitchedWrapSource {
  id: string;
  ownerId: string;
  x: number;
  z: number;
  radius: number;
}

export interface SurvivalStepInput {
  heat: number;
  wetness: number;
  calories: number;
  pos: Vec2;
  fires: readonly FireSource[];
  pitchedWraps: readonly PitchedWrapSource[];
  neighborPositions: readonly Vec2[];
  dtSeconds: number;
  inMeltwater: boolean;
  inEnclosedHeatedRoom: boolean;
  isSprinting: boolean;
  isWearingWrapCloak: boolean;
  hasFirebrandLit: boolean;
  ambientTempC: number; // e.g. -5 afternoon, -25 night
  zoneWindChill: number; // 1.0 valley, 1.35 glacier shelf, 0.85 timberline
  isSnowing: boolean;
  armorColdReduction: number; // e.g. 0.35 Fur Parka, 0.40 Bearskin Mantle
  armorWetnessReduction: number; // e.g. 0.75 Oilskin Cloak
}

export interface SurvivalStepResult {
  heat: number;
  wetness: number;
  calories: number;
  nearFire: boolean;
  isFrozen: boolean;
  huddleCount: number;
  shelteredByWrap: boolean;
  canSprint: boolean;
}

export function countHuddleNeighbors(
  pos: Vec2,
  neighborPositions: readonly Vec2[]
): number {
  let count = 0;
  for (const neighbor of neighborPositions) {
    if (distance2D(pos.x, pos.z, neighbor.x, neighbor.z) <= HUDDLE_RADIUS) {
      count++;
      if (count >= HUDDLE_MAX_NEIGHBORS) break;
    }
  }
  return count;
}

export function isShelteredByPitchedWrap(
  pos: Vec2,
  pitchedWraps: readonly PitchedWrapSource[]
): boolean {
  for (const wrap of pitchedWraps) {
    if (distance2D(pos.x, pos.z, wrap.x, wrap.z) <= wrap.radius) {
      return true;
    }
  }
  return false;
}

/**
 * Steps the full linked Cold Front survival triad (body heat, wetness, calories)
 * for one simulation tick.
 */
export function stepSurvivalTriad(input: SurvivalStepInput): SurvivalStepResult {
  const dt = Number.isFinite(input.dtSeconds) && input.dtSeconds > 0 ? input.dtSeconds : 0;

  let heat = clamp(input.heat, HEAT_MIN, HEAT_MAX);
  let wetness = clamp(input.wetness, WETNESS_MIN, WETNESS_MAX);
  let calories = clamp(input.calories, CALORIES_MIN, CALORIES_MAX);

  const fireEval = evaluateFireWarmth(input.pos, input.fires);
  const nearWarmth = fireEval.nearFire || input.inEnclosedHeatedRoom;
  const huddleCount = countHuddleNeighbors(input.pos, input.neighborPositions);
  const shelteredByWrap = isShelteredByPitchedWrap(input.pos, input.pitchedWraps);

  if (dt <= 0) {
    return {
      heat,
      wetness,
      calories,
      nearFire: nearWarmth,
      isFrozen: heat <= HEAT_MIN,
      huddleCount,
      shelteredByWrap,
      canSprint: calories >= 20,
    };
  }

  // 1. Wetness update
  const wetResist = clamp(input.armorWetnessReduction, 0, 0.9);
  if (input.inMeltwater) {
    // Meltwater instantly soaks survivor (Oilskin reduces initial/ongoing soak slightly)
    const targetWet = input.armorWetnessReduction >= 0.5 ? 70 : WETNESS_MAX;
    wetness = Math.max(wetness, targetWet);
  } else {
    let wetDelta = 0;
    if (input.isSprinting) {
      wetDelta += SPRINT_SWEAT_PER_SEC * (1 - wetResist);
    }
    if (input.isSnowing && !input.inEnclosedHeatedRoom && !shelteredByWrap) {
      wetDelta += 1.2 * (1 - wetResist);
    }
    if (nearWarmth) {
      wetDelta -= FIRE_DRY_RATE_PER_SEC;
    } else if (!input.isSnowing) {
      wetDelta -= 0.25;
    }
    wetness = clamp(wetness + wetDelta * dt, WETNESS_MIN, WETNESS_MAX);
  }

  // 2. Hunger / calories update
  const shivering = heat < 35;
  const hungerMult = (input.isSprinting ? 2.0 : 1.0) * (shivering ? 1.5 : 1.0);
  calories = clamp(
    calories - CALORIE_BASE_DRAIN_PER_SEC * hungerMult * dt,
    CALORIES_MIN,
    CALORIES_MAX
  );

  // 3. Body heat update (coupled to wetness, calories, huddling, wrap, armor, room, weather)
  if (input.inMeltwater) {
    heat = clamp(heat - MELTWATER_HEAT_DRAIN_PER_SEC * dt, HEAT_MIN, HEAT_MAX);
  } else if (nearWarmth && calories > 0) {
    // Below 20 calories halves fire recovery; at 0 calories heat drops even beside fire
    const calorieWarmScale = calories < 20 ? 0.5 : 1.0;
    const baseWarmth = input.inEnclosedHeatedRoom
      ? HEAT_FIRE_RECOVERY_PER_SEC * 1.15
      : HEAT_FIRE_RECOVERY_PER_SEC * fireEval.warmthFactor;
    heat = clamp(heat + baseWarmth * calorieWarmScale * dt, HEAT_MIN, HEAT_MAX);
  } else {
    // Ambient cold drain
    // Mild afternoon (-5 C) = 1.0x; deep night (-25 C) = ~1.8x
    const tempSeverity = clamp(1 + (-5 - input.ambientTempC) * 0.04, 0.65, 2.2);
    const wetPenalty = 1 + (wetness / 100) * 1.1;
    const huddleFactor = 1 - huddleCount * HUDDLE_REDUCTION_PER_NEIGHBOR;
    const wrapFactor = shelteredByWrap
      ? 0.5 // Pitched wrap windbreak cuts heat loss ~50%
      : input.isWearingWrapCloak
        ? 0.7 // Worn wrap cloak cuts heat loss ~30%
        : 1.0;
    const armorColdFactor = 1 - clamp(input.armorColdReduction, 0, 0.75);
    const firebrandOffset = input.hasFirebrandLit ? 0.65 : 1.0;
    const starvingPenalty = calories <= 0 ? 1.35 : 1.0;

    const drainPerSec =
      HEAT_AMBIENT_DRAIN_PER_SEC *
      tempSeverity *
      input.zoneWindChill *
      wetPenalty *
      huddleFactor *
      wrapFactor *
      armorColdFactor *
      firebrandOffset *
      starvingPenalty;

    heat = clamp(heat - drainPerSec * dt, HEAT_MIN, HEAT_MAX);
  }

  return {
    heat,
    wetness,
    calories,
    nearFire: nearWarmth,
    isFrozen: heat <= HEAT_MIN,
    huddleCount,
    shelteredByWrap,
    canSprint: calories >= 20,
  };
}

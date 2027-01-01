import {
  MOVE_ARRIVAL_EPSILON,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  WORLD_HALF_SIZE,
} from "./constants.js";
import { clamp } from "./heat.js";
import type { MoveInput, Vec2 } from "./types.js";

export function normalizeMoveInput(input: MoveInput): MoveInput {
  const rawX = Number.isFinite(input.dx) ? input.dx : 0;
  const rawZ = Number.isFinite(input.dz) ? input.dz : 0;
  const len = Math.hypot(rawX, rawZ);
  if (len < 1e-6) {
    return { dx: 0, dz: 0 };
  }
  const scale = len > 1 ? 1 / len : 1;
  return {
    dx: rawX * scale,
    dz: rawZ * scale,
  };
}

export function clampWorldPosition(
  pos: Vec2,
  worldHalfSize = WORLD_HALF_SIZE
): Vec2 {
  const maxCoord = Math.max(0, worldHalfSize - PLAYER_RADIUS);
  return {
    x: clamp(Number.isFinite(pos.x) ? pos.x : 0, -maxCoord, maxCoord),
    z: clamp(Number.isFinite(pos.z) ? pos.z : 0, -maxCoord, maxCoord),
  };
}

export function stepPlayerMovement(
  pos: Vec2,
  input: MoveInput,
  dtSeconds: number,
  speed = PLAYER_SPEED,
  worldHalfSize = WORLD_HALF_SIZE
): { x: number; z: number; rotationY: number | null } {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return { x: pos.x, z: pos.z, rotationY: null };
  }

  const normalized = normalizeMoveInput(input);
  const clamped = clampWorldPosition(
    {
      x: pos.x + normalized.dx * speed * dtSeconds,
      z: pos.z + normalized.dz * speed * dtSeconds,
    },
    worldHalfSize
  );

  const moved = Math.abs(normalized.dx) > 1e-4 || Math.abs(normalized.dz) > 1e-4;
  const rotationY = moved ? Math.atan2(normalized.dx, normalized.dz) : null;

  return { x: clamped.x, z: clamped.z, rotationY };
}

/**
 * Authoritatively steers a survivor toward a click-to-move destination on the
 * snow plane without overshooting, clamping within world boundaries.
 */
export function stepMoveTowardTarget(
  pos: Vec2,
  target: Vec2,
  dtSeconds: number,
  speed = PLAYER_SPEED,
  worldHalfSize = WORLD_HALF_SIZE,
  arrivalEpsilon = MOVE_ARRIVAL_EPSILON
): { x: number; z: number; rotationY: number | null; arrived: boolean } {
  const clampedTarget = clampWorldPosition(target, worldHalfSize);
  const dx = clampedTarget.x - pos.x;
  const dz = clampedTarget.z - pos.z;
  const dist = Math.hypot(dx, dz);

  if (dist <= arrivalEpsilon) {
    return {
      x: clampedTarget.x,
      z: clampedTarget.z,
      rotationY: null,
      arrived: true,
    };
  }

  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0 || speed <= 0) {
    return {
      x: pos.x,
      z: pos.z,
      rotationY: Math.atan2(dx, dz),
      arrived: false,
    };
  }

  const stepDist = speed * dtSeconds;
  const rotationY = Math.atan2(dx, dz);

  if (stepDist >= dist) {
    return {
      x: clampedTarget.x,
      z: clampedTarget.z,
      rotationY,
      arrived: true,
    };
  }

  const ratio = stepDist / dist;
  const nextPos = clampWorldPosition(
    {
      x: pos.x + dx * ratio,
      z: pos.z + dz * ratio,
    },
    worldHalfSize
  );

  return {
    x: nextPos.x,
    z: nextPos.z,
    rotationY,
    arrived: false,
  };
}

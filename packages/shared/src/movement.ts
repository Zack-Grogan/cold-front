import { PLAYER_RADIUS, PLAYER_SPEED, WORLD_HALF_SIZE } from "./constants.js";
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
  const maxCoord = Math.max(0, worldHalfSize - PLAYER_RADIUS);

  const nextX = clamp(pos.x + normalized.dx * speed * dtSeconds, -maxCoord, maxCoord);
  const nextZ = clamp(pos.z + normalized.dz * speed * dtSeconds, -maxCoord, maxCoord);

  const moved = Math.abs(normalized.dx) > 1e-4 || Math.abs(normalized.dz) > 1e-4;
  const rotationY = moved ? Math.atan2(normalized.dx, normalized.dz) : null;

  return { x: nextX, z: nextZ, rotationY };
}

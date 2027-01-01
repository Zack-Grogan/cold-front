import { describe, expect, it } from "vitest";
import {
  DEFAULT_HEAT_CONFIG,
  FIRE_DEFAULT_WARM_RADIUS,
  HEAT_AMBIENT_DRAIN_PER_SEC,
  HEAT_FIRE_RECOVERY_PER_SEC,
  HEAT_MAX,
  HEAT_MIN,
  PLAYER_RADIUS,
  WORLD_HALF_SIZE,
  evaluateFireWarmth,
  normalizeMoveInput,
  stepBodyHeat,
  stepMoveTowardTarget,
  stepPlayerMovement,
  type FireSource,
} from "./index.js";

const centralFire: FireSource = {
  id: "campfire-1",
  x: 0,
  z: 0,
  warmRadius: FIRE_DEFAULT_WARM_RADIUS,
};

describe("shared body-heat simulation", () => {
  it("drains body heat over time when away from fire", () => {
    const result = stepBodyHeat(80, { x: 15, z: 0 }, [centralFire], 2);
    expect(result.nearFire).toBe(false);
    expect(result.isFrozen).toBe(false);
    expect(result.heat).toBeCloseTo(80 - HEAT_AMBIENT_DRAIN_PER_SEC * 2, 5);
    expect(result.delta).toBeLessThan(0);
  });

  it("clamps body heat at 0 and marks survivor as frozen", () => {
    const result = stepBodyHeat(1, { x: 20, z: 20 }, [centralFire], 10);
    expect(result.heat).toBe(HEAT_MIN);
    expect(result.isFrozen).toBe(true);
    expect(result.nearFire).toBe(false);
  });

  it("recovers body heat when inside a fire's warm radius", () => {
    const result = stepBodyHeat(50, { x: 0, z: 0 }, [centralFire], 1);
    expect(result.nearFire).toBe(true);
    expect(result.isFrozen).toBe(false);
    expect(result.heat).toBeCloseTo(50 + HEAT_FIRE_RECOVERY_PER_SEC, 5);
    expect(result.delta).toBeGreaterThan(0);
  });

  it("warms faster at the center of the fire than at the outer warm edge", () => {
    const atCenter = stepBodyHeat(40, { x: 0, z: 0 }, [centralFire], 1);
    const atEdge = stepBodyHeat(
      40,
      { x: FIRE_DEFAULT_WARM_RADIUS, z: 0 },
      [centralFire],
      1
    );
    expect(atCenter.nearFire).toBe(true);
    expect(atEdge.nearFire).toBe(true);
    expect(atCenter.delta).toBeGreaterThan(atEdge.delta);
    expect(atEdge.delta).toBeCloseTo(HEAT_FIRE_RECOVERY_PER_SEC * 0.5, 5);
  });

  it("drains heat when standing just outside the fire's warm radius", () => {
    const result = stepBodyHeat(
      60,
      { x: FIRE_DEFAULT_WARM_RADIUS + 0.05, z: 0 },
      [centralFire],
      1
    );
    expect(result.nearFire).toBe(false);
    expect(result.delta).toBeCloseTo(-HEAT_AMBIENT_DRAIN_PER_SEC, 5);
  });

  it("clamps body heat at maximum when warming near fire", () => {
    const result = stepBodyHeat(99, { x: 0.5, z: 0.5 }, [centralFire], 5);
    expect(result.heat).toBe(HEAT_MAX);
    expect(result.nearFire).toBe(true);
  });

  it("selects the strongest warmth factor across multiple overlapping fires", () => {
    const farFire: FireSource = { id: "far", x: 6, z: 0, warmRadius: 4 };
    const nearFire: FireSource = { id: "near", x: 3, z: 0, warmRadius: 4 };

    const farThenNear = evaluateFireWarmth({ x: 3, z: 0 }, [farFire, nearFire]);
    const nearThenFar = evaluateFireWarmth({ x: 3, z: 0 }, [nearFire, farFire]);

    expect(farThenNear.nearFire).toBe(true);
    expect(farThenNear.warmthFactor).toBeCloseTo(1, 5);
    expect(nearThenFar.nearFire).toBe(true);
    expect(nearThenFar.warmthFactor).toBeCloseTo(1, 5);
  });

  it("returns unchanged clamped heat when dtSeconds is zero or negative", () => {
    const zero = stepBodyHeat(72, { x: 10, z: 10 }, [centralFire], 0);
    const neg = stepBodyHeat(72, { x: 0, z: 0 }, [centralFire], -1);
    expect(zero.heat).toBe(72);
    expect(zero.delta).toBe(0);
    expect(neg.heat).toBe(72);
    expect(neg.delta).toBe(0);
  });

  it("respects custom heat config overrides including Carried Wrap drain multiplier", () => {
    const result = stepBodyHeat(50, { x: 20, z: 0 }, [], 2, {
      ...DEFAULT_HEAT_CONFIG,
      ambientDrainPerSec: 5,
      drainMultiplier: 0.5,
    });
    expect(result.heat).toBe(45);
  });
});

describe("shared movement & click-to-move helpers", () => {
  it("normalizes diagonal input so diagonal speed never exceeds 1", () => {
    const normalized = normalizeMoveInput({ dx: 1, dz: 1 });
    expect(Math.hypot(normalized.dx, normalized.dz)).toBeCloseTo(1, 5);
  });

  it("clamps player movement inside the snow-plane world boundaries", () => {
    const moved = stepPlayerMovement(
      { x: WORLD_HALF_SIZE - 0.5, z: 0 },
      { dx: 1, dz: 0 },
      5
    );
    expect(moved.x).toBeCloseTo(WORLD_HALF_SIZE - PLAYER_RADIUS, 5);
    expect(moved.rotationY).not.toBeNull();
  });

  it("steers toward a click-to-move destination without overshooting", () => {
    const step1 = stepMoveTowardTarget({ x: 0, z: 0 }, { x: 10, z: 0 }, 0.5, 6);
    expect(step1.x).toBeCloseTo(3, 5);
    expect(step1.z).toBeCloseTo(0, 5);
    expect(step1.arrived).toBe(false);

    const stepArrive = stepMoveTowardTarget({ x: 9, z: 0 }, { x: 10, z: 0 }, 0.5, 6);
    expect(stepArrive.x).toBeCloseTo(10, 5);
    expect(stepArrive.arrived).toBe(true);
  });

  it("clamps click-to-move destinations outside the world edge", () => {
    const clamped = stepMoveTowardTarget(
      { x: WORLD_HALF_SIZE - 1, z: 0 },
      { x: WORLD_HALF_SIZE + 50, z: 0 },
      2,
      10
    );
    expect(clamped.x).toBeCloseTo(WORLD_HALF_SIZE - PLAYER_RADIUS, 5);
    expect(clamped.arrived).toBe(true);
  });
});

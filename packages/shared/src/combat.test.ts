import { describe, expect, it } from "vitest";
import {
  ABILITY_Q_KNOCKBACK,
  HEALTH_MAX,
  MELEE_ARC_RAD,
  MELEE_DAMAGE,
  MELEE_RANGE,
  PLAYER_RADIUS,
  WORLD_HALF_SIZE,
  applyDamage,
  computeAimAngle,
  computeKnockbackPosition,
  evaluateMeleeArc,
  isCooldownReady,
  tickCooldown,
  type CombatTarget,
} from "./index.js";

describe("shared melee hit & combat logic", () => {
  it("hits a target directly in front within melee range", () => {
    const aimAngle = computeAimAngle({ x: 0, z: 0 }, { x: 2, z: 0 });
    const targets: CombatTarget[] = [{ id: "enemy-1", x: 1.8, z: 0 }];
    const hits = evaluateMeleeArc({ x: 0, z: 0 }, aimAngle, targets, {
      range: MELEE_RANGE,
      arcRad: MELEE_ARC_RAD,
    });
    expect(hits).toHaveLength(1);
    expect(hits[0].targetId).toBe("enemy-1");
  });

  it("misses targets outside melee range (even accounting for capsule radius)", () => {
    const aimAngle = computeAimAngle({ x: 0, z: 0 }, { x: 5, z: 0 });
    const targets: CombatTarget[] = [
      { id: "far-enemy", x: MELEE_RANGE + PLAYER_RADIUS + 0.25, z: 0 },
    ];
    const hits = evaluateMeleeArc({ x: 0, z: 0 }, aimAngle, targets, {
      range: MELEE_RANGE,
      arcRad: MELEE_ARC_RAD,
    });
    expect(hits).toHaveLength(0);
  });

  it("misses targets behind or outside the frontal melee arc", () => {
    // Aiming along +X
    const aimAngle = computeAimAngle({ x: 0, z: 0 }, { x: 1, z: 0 });
    const targets: CombatTarget[] = [
      { id: "behind", x: -1.5, z: 0 },
      { id: "side-outside", x: 0, z: 2.0 },
    ];
    const hits = evaluateMeleeArc({ x: 0, z: 0 }, aimAngle, targets, {
      range: MELEE_RANGE,
      arcRad: MELEE_ARC_RAD,
    });
    expect(hits).toHaveLength(0);
  });

  it("returns multiple targets inside the frontal arc sorted closest-first", () => {
    const aimAngle = computeAimAngle({ x: 0, z: 0 }, { x: 0, z: 5 });
    const targets: CombatTarget[] = [
      { id: "further", x: 0.4, z: 2.2 },
      { id: "closer", x: -0.2, z: 1.1 },
      { id: "behind", x: 0, z: -1.2 },
    ];
    const hits = evaluateMeleeArc({ x: 0, z: 0 }, aimAngle, targets);
    expect(hits.map((h) => h.targetId)).toEqual(["closer", "further"]);
  });

  it("enforces cooldown gating and ticks cooldown down to zero", () => {
    expect(isCooldownReady(0)).toBe(true);
    expect(isCooldownReady(0.3)).toBe(false);
    expect(tickCooldown(0.65, 0.25)).toBeCloseTo(0.4, 5);
    expect(tickCooldown(0.2, 0.5)).toBe(0);
  });

  it("applies damage and clamps health at zero", () => {
    const hit1 = applyDamage(HEALTH_MAX, MELEE_DAMAGE);
    expect(hit1.hp).toBe(HEALTH_MAX - MELEE_DAMAGE);
    expect(hit1.defeated).toBe(false);

    const lethal = applyDamage(10, MELEE_DAMAGE);
    expect(lethal.hp).toBe(0);
    expect(lethal.defeated).toBe(true);
  });

  it("computes knockback away from attacker and clamps to world boundaries", () => {
    const pushed = computeKnockbackPosition(
      { x: 0, z: 0 },
      { x: 1, z: 0 },
      ABILITY_Q_KNOCKBACK
    );
    expect(pushed.x).toBeCloseTo(1 + ABILITY_Q_KNOCKBACK, 5);
    expect(pushed.z).toBeCloseTo(0, 5);

    const edgePushed = computeKnockbackPosition(
      { x: WORLD_HALF_SIZE - 2, z: 0 },
      { x: WORLD_HALF_SIZE - 1, z: 0 },
      ABILITY_Q_KNOCKBACK
    );
    expect(edgePushed.x).toBeCloseTo(WORLD_HALF_SIZE - PLAYER_RADIUS, 5);
  });
});

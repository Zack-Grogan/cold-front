import { describe, expect, it } from "vitest";
import {
  applyFirebrandToMob,
  createMob,
  stepMobs,
} from "./mobs.js";

describe("Phase 4 mobs (Polar Bear, Ice Stalker, Snowhare)", () => {
  it("makes Polar Bear retreat after 2 Firebrand hits and attack survivors in range", () => {
    const bear = createMob("bear-1", "polar_bear", 0, 0);
    expect(bear.maxHp).toBe(180);

    const hits = stepMobs(
      [bear],
      [{ id: "p1", x: 1.5, z: 0, isAlive: true }],
      [],
      false,
      0.1
    );
    expect(hits.length).toBe(1);
    expect(hits[0].damage).toBe(32);

    expect(applyFirebrandToMob(bear)).toBe(false);
    expect(applyFirebrandToMob(bear)).toBe(true);
    expect(bear.fleeTimer).toBeGreaterThan(0);
  });

  it("keeps Ice Stalker away from lit fires and makes Snowhare flee within 10 m", () => {
    const stalker = createMob("stalker-1", "ice_stalker", 3, 0);
    const hare = createMob("hare-1", "snowhare", 5, 0);

    stepMobs(
      [stalker, hare],
      [{ id: "p1", x: 0, z: 0, isAlive: true }],
      [{ id: "fire-1", x: 0, z: 0, warmRadius: 4.5 }],
      true,
      0.5
    );

    // Stalker backed away from the fire at (0,0)
    expect(stalker.x).toBeGreaterThan(3);
    // Snowhare fled away from the survivor at (0,0)
    expect(hare.x).toBeGreaterThan(5);
  });
});

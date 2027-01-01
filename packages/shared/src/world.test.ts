import { describe, expect, it } from "vitest";
import {
  THIN_ICE_BREAK_SECONDS,
  findWaterPatchAt,
  generateProceduralWorld,
  getBiomeZoneAt,
  getZoneWindChillMultiplier,
  stepWaterPatches,
} from "./world.js";

describe("Phase 1 procedural glacier world & thin ice", () => {
  it("generates deterministic 4-zone terrain and resource nodes from a seed", () => {
    const w1 = generateProceduralWorld(4242);
    const w2 = generateProceduralWorld(4242);

    expect(w1.nodes.length).toBeGreaterThan(40);
    expect(w1.waterPatches.length).toBeGreaterThan(4);
    expect(w1.nodes[0]).toEqual(w2.nodes[0]);
    expect(w1.waterPatches[0]).toEqual(w2.waterPatches[0]);

    const zones = new Set(w1.nodes.map((n) => n.zone));
    expect(zones.has("pine_timberline")).toBe(true);
    expect(zones.has("frozen_valley")).toBe(true);
    expect(zones.has("glacier_shelf")).toBe(true);
    expect(getBiomeZoneAt(0, 16, 4242)).toBe("frozen_river");
  });

  it("applies +35% wind chill on the Glacier Shelf and wind shelter in Pine Timberline", () => {
    expect(getZoneWindChillMultiplier("glacier_shelf")).toBeCloseTo(1.35, 5);
    expect(getZoneWindChillMultiplier("pine_timberline")).toBeLessThan(1.0);
  });

  it("cracks thin ice into open meltwater after 1.5 s under a player", () => {
    const world = generateProceduralWorld(1337);
    const thinIce = world.waterPatches.find((p) => p.kind === "thin_ice");
    expect(thinIce).toBeDefined();
    if (!thinIce) return;

    const found = findWaterPatchAt({ x: thinIce.x, z: thinIce.z }, world.waterPatches);
    expect(found?.id).toBe(thinIce.id);

    const occupants = new Map([[thinIce.id, 5.5]]);
    stepWaterPatches(world.waterPatches, occupants, THIN_ICE_BREAK_SECONDS + 0.1);
    expect(thinIce.kind).toBe("meltwater");
  });
});

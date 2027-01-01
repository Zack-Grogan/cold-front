import { describe, expect, it } from "vitest";
import {
  CALORIES_START,
  HUDDLE_MAX_NEIGHBORS,
  countHuddleNeighbors,
  stepSurvivalTriad,
} from "./survival.js";
import type { FireSource } from "./types.js";

const fire: FireSource = { id: "f1", x: 0, z: 0, warmRadius: 4.5 };

describe("Phase 1 survival triad (heat, wetness, hunger, huddling, wrap)", () => {
  it("increases cold heat loss when wet and dries wetness near fire", () => {
    const dry = stepSurvivalTriad({
      heat: 80,
      wetness: 0,
      calories: CALORIES_START,
      pos: { x: 20, z: 0 },
      fires: [fire],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 2,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -10,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });

    const soaked = stepSurvivalTriad({
      heat: 80,
      wetness: 90,
      calories: CALORIES_START,
      pos: { x: 20, z: 0 },
      fires: [fire],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 2,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -10,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });

    expect(soaked.heat).toBeLessThan(dry.heat);

    const drying = stepSurvivalTriad({
      heat: 60,
      wetness: 80,
      calories: CALORIES_START,
      pos: { x: 1, z: 0 },
      fires: [fire],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 2,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -10,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });
    expect(drying.wetness).toBeLessThan(80);
    expect(drying.heat).toBeGreaterThan(60);
  });

  it("halves fire recovery below 20 calories, locks sprint, and drains heat at 0 calories", () => {
    const fed = stepSurvivalTriad({
      heat: 50,
      wetness: 0,
      calories: 60,
      pos: { x: 0, z: 0 },
      fires: [fire],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 1,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -10,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });

    const hungry = stepSurvivalTriad({
      heat: 50,
      wetness: 0,
      calories: 10,
      pos: { x: 0, z: 0 },
      fires: [fire],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 1,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -10,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });

    const starving = stepSurvivalTriad({
      heat: 50,
      wetness: 0,
      calories: 0,
      pos: { x: 0, z: 0 },
      fires: [fire],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 1,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -10,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });

    expect(hungry.heat - 50).toBeCloseTo((fed.heat - 50) * 0.5, 4);
    expect(hungry.canSprint).toBe(false);
    expect(starving.heat).toBeLessThan(50);
  });

  it("reduces cold heat loss by 12% per huddling neighbor up to 3, and 50% near pitched wrap", () => {
    expect(
      countHuddleNeighbors({ x: 0, z: 0 }, [
        { x: 1, z: 0 },
        { x: 0, z: 2 },
        { x: -2, z: 0 },
        { x: 1, z: 1 },
      ])
    ).toBe(HUDDLE_MAX_NEIGHBORS);

    const solo = stepSurvivalTriad({
      heat: 80,
      wetness: 0,
      calories: 70,
      pos: { x: 20, z: 0 },
      fires: [],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 2,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -15,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });

    const wrapped = stepSurvivalTriad({
      heat: 80,
      wetness: 0,
      calories: 70,
      pos: { x: 20, z: 0 },
      fires: [],
      pitchedWraps: [{ id: "w1", ownerId: "p1", x: 21, z: 0, radius: 3 }],
      neighborPositions: [],
      dtSeconds: 2,
      inMeltwater: false,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -15,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });

    expect(wrapped.shelteredByWrap).toBe(true);
    expect(80 - wrapped.heat).toBeCloseTo((80 - solo.heat) * 0.5, 4);
  });

  it("sets wetness to 100 and drains 4 heat/s in open meltwater", () => {
    const res = stepSurvivalTriad({
      heat: 70,
      wetness: 10,
      calories: 70,
      pos: { x: 0, z: 16 },
      fires: [],
      pitchedWraps: [],
      neighborPositions: [],
      dtSeconds: 2,
      inMeltwater: true,
      inEnclosedHeatedRoom: false,
      isSprinting: false,
      isWearingWrapCloak: false,
      hasFirebrandLit: false,
      ambientTempC: -5,
      zoneWindChill: 1.0,
      isSnowing: false,
      armorColdReduction: 0,
      armorWetnessReduction: 0,
    });
    expect(res.wetness).toBe(100);
    expect(res.heat).toBeCloseTo(62, 5);
  });
});

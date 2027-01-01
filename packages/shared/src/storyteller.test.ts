import { describe, expect, it } from "vitest";
import {
  DAY_CYCLE_SECONDS,
  computeShardHeat,
  createStorytellerState,
  stepStoryteller,
} from "./storyteller.js";

describe("Phase 4 Shard AI Storyteller & Day/Night Weather", () => {
  it("progresses from mild afternoon (-5 C) through deep night (-25 C) to dawn", () => {
    const st = createStorytellerState();
    expect(st.dayPhase).toBe("afternoon");
    expect(st.ambientTempC).toBe(-5);

    // Advance into deep night
    stepStoryteller(st, DAY_CYCLE_SECONDS * 0.6, 4, 20);
    expect(st.dayPhase).toBe("night");
    expect(st.ambientTempC).toBe(-25);

    // Advance to dawn
    const dawnRes = stepStoryteller(st, DAY_CYCLE_SECONDS * 0.32, 4, 20);
    expect(st.dayPhase).toBe("dawn");
    expect(st.dawnReached).toBe(true);
    expect(dawnRes.dawnJustArrived).toBe(true);
  });

  it("dampens Shard Heat when offline bases dominate the shard", () => {
    const activeHeat = computeShardHeat(8, 30, 0);
    const offlineHeat = computeShardHeat(8, 30, 0.9);
    expect(offlineHeat).toBeLessThan(activeHeat);
  });
});

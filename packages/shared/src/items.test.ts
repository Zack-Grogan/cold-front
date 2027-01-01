import { describe, expect, it } from "vitest";
import {
  SPOILAGE_MULTIPLIER_COLD_STASH,
  SPOILAGE_MULTIPLIER_WARM_ROOM,
} from "./survival.js";
import {
  addItem,
  computeArmorModifiers,
  countItem,
  craftRecipe,
  createStarterInventory,
  tickInventorySpoilage,
} from "./items.js";

describe("Phase 1/3 items, crafting, armor & spoilage", () => {
  it("enforces the 8-arrow hard carry cap and crafts recipes with/without fire", () => {
    const inv = createStarterInventory();
    addItem(inv, "arrow", 20);
    expect(countItem(inv, "arrow")).toBe(8);

    addItem(inv, "pine_needles", 2);
    const noFire = craftRecipe(inv, "cook-pine-tea", false);
    expect(noFire.ok).toBe(false);

    const byFire = craftRecipe(inv, "cook-pine-tea", true);
    expect(byFire.ok).toBe(true);
    expect(countItem(inv, "pine_tea")).toBe(1);
  });

  it("applies 2.5x warm-room spoilage and 3x slower cold-stash spoilage", () => {
    const warmInv = [{ itemId: "raw_bear_meat" as const, qty: 1, spoilRemaining: 100 }];
    const coldInv = [{ itemId: "raw_bear_meat" as const, qty: 1, spoilRemaining: 100 }];

    tickInventorySpoilage(warmInv, 40, SPOILAGE_MULTIPLIER_WARM_ROOM);
    tickInventorySpoilage(coldInv, 40, SPOILAGE_MULTIPLIER_COLD_STASH);

    expect(warmInv.length).toBe(0); // 40 * 2.5 = 100 -> spoiled
    expect(coldInv.length).toBe(1);
    expect(coldInv[0].spoilRemaining).toBeCloseTo(100 - 40 / 3, 4);
  });

  it("reduces Fur Parka cold protection when wetness exceeds 60", () => {
    const dry = computeArmorModifiers({ torso: "fur_parka", accessory: "snow_goggles" }, 10);
    const wet = computeArmorModifiers({ torso: "fur_parka", accessory: "snow_goggles" }, 80);

    expect(dry.coldReduction).toBeGreaterThan(wet.coldReduction);
    expect(dry.whiteoutVisionBonus).toBe(3);
  });
});

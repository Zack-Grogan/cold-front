import { describe, expect, it } from "vitest";
import {
  ActionBindingRegistry,
  DEFAULT_ACTION_BINDINGS,
  formatKeyCode,
} from "./index.js";

describe("data-driven key & action binding layer", () => {
  it("resolves default Q/W/E/R ability slots and core UI keys (I/Tab, B, M, S)", () => {
    const registry = new ActionBindingRegistry(DEFAULT_ACTION_BINDINGS);

    expect(registry.resolveActionForKey("KeyQ")?.action).toBe("ability_q");
    expect(registry.resolveActionForKey("KeyW")?.action).toBe("ability_w");
    expect(registry.resolveActionForKey("KeyE")?.action).toBe("ability_e");
    expect(registry.resolveActionForKey("KeyR")?.action).toBe("ability_r");
    expect(registry.resolveActionForKey("KeyS")?.action).toBe("stop_move");
    expect(registry.resolveActionForKey("KeyI")?.action).toBe("toggle_inventory");
    expect(registry.resolveActionForKey("Tab")?.action).toBe("toggle_inventory");
    expect(registry.resolveActionForKey("KeyB")?.action).toBe("toggle_build");
    expect(registry.resolveActionForKey("KeyM")?.action).toBe("toggle_map");
  });

  it("returns Q, W, E, R ability slots in order", () => {
    const registry = new ActionBindingRegistry();
    expect(registry.getAbilitySlots().map((s) => s.slot)).toEqual(["Q", "W", "E", "R"]);
  });

  it("rebinds an action and clears conflicting keys from other actions", () => {
    const registry = new ActionBindingRegistry();
    const ok = registry.rebind("ability_q", ["Digit1"]);
    expect(ok).toBe(true);
    expect(registry.resolveActionForKey("Digit1")?.action).toBe("ability_q");
    expect(registry.resolveActionForKey("KeyQ")).toBeUndefined();
    expect(registry.getPrimaryKeyLabel("ability_q")).toBe("1");

    // Rebinding ability_w to Digit1 removes Digit1 from ability_q
    registry.rebind("ability_w", ["Digit1"]);
    expect(registry.resolveActionForKey("Digit1")?.action).toBe("ability_w");
    expect(registry.get("ability_q")?.keyCodes).toEqual([]);
  });

  it("registers new actions dynamically for future systems", () => {
    const registry = new ActionBindingRegistry();
    registry.register({
      action: "toggle_party",
      label: "Party Menu",
      shortLabel: "Party",
      description: "Manage 2-6 player party invites.",
      category: "ui",
      keyCodes: ["KeyP"],
    });
    expect(registry.resolveActionForKey("KeyP")?.action).toBe("toggle_party");
    expect(registry.getPrimaryKeyLabel("toggle_party")).toBe("P");
  });

  it("serializes and reapplies custom binding overrides cleanly", () => {
    const source = new ActionBindingRegistry();
    source.rebind("ability_r", ["KeyT"]);
    const saved = source.serializeOverrides();

    const restored = new ActionBindingRegistry();
    restored.applyOverrides(saved);
    expect(restored.resolveActionForKey("KeyT")?.action).toBe("ability_r");
    expect(restored.resolveActionForKey("KeyR")).toBeUndefined();
  });

  it("formats KeyboardEvent.code labels cleanly for HUD & tutorials", () => {
    expect(formatKeyCode("KeyQ")).toBe("Q");
    expect(formatKeyCode("Digit4")).toBe("4");
    expect(formatKeyCode("Tab")).toBe("Tab");
    expect(formatKeyCode("Space")).toBe("Space");
  });
});

import {
  ABILITY_E_COOLDOWN_SEC,
  ABILITY_Q_COOLDOWN_SEC,
  ABILITY_R_COOLDOWN_SEC,
  ABILITY_W_COOLDOWN_SEC,
} from "./constants.js";
import type { ActionBinding, ActionId } from "./types.js";

/**
 * Data-driven default key & action bindings for Cold Front.
 * Q/W/E/R drive the four core action slots; additional keys (S, I/Tab, B, M, F)
 * are pre-registered so tutorials, rebinding UI, and Phases 1–4 share one map.
 */
export const DEFAULT_ACTION_BINDINGS: readonly ActionBinding[] = [
  {
    action: "ability_q",
    label: "Shove",
    shortLabel: "Shove",
    description: "Non-lethal frontal push that knocks nearby survivors back.",
    category: "ability",
    keyCodes: ["KeyQ"],
    slot: "Q",
    cooldownSec: ABILITY_Q_COOLDOWN_SEC,
  },
  {
    action: "ability_w",
    label: "Warmup Sprint",
    shortLabel: "Sprint",
    description: "2.5 s burst of +55% movement speed for chases or escaping cold.",
    category: "ability",
    keyCodes: ["KeyW"],
    slot: "W",
    cooldownSec: ABILITY_W_COOLDOWN_SEC,
  },
  {
    action: "ability_e",
    label: "Carried Wrap",
    shortLabel: "Wrap",
    description: "Pull your hide wrap tight for 5 s, halving ambient cold drain.",
    category: "ability",
    keyCodes: ["KeyE"],
    slot: "E",
    cooldownSec: ABILITY_E_COOLDOWN_SEC,
  },
  {
    action: "ability_r",
    label: "Kindle Surge",
    shortLabel: "Kindle",
    description: "Emergency tinder flare restoring +18 body heat instantly.",
    category: "ability",
    keyCodes: ["KeyR"],
    slot: "R",
    cooldownSec: ABILITY_R_COOLDOWN_SEC,
  },
  {
    action: "stop_move",
    label: "Stop Movement",
    shortLabel: "Stop",
    description: "Immediately cancel the current click-to-move destination.",
    category: "movement",
    keyCodes: ["KeyS"],
  },
  {
    action: "toggle_inventory",
    label: "Inventory",
    shortLabel: "Bag",
    description: "Open or close survivor inventory (Phase 1).",
    category: "ui",
    keyCodes: ["KeyI", "Tab"],
  },
  {
    action: "toggle_build",
    label: "Build Menu",
    shortLabel: "Build",
    description: "Open grid base-building menu (Phase 2).",
    category: "ui",
    keyCodes: ["KeyB"],
  },
  {
    action: "toggle_map",
    label: "Valley Map",
    shortLabel: "Map",
    description: "Open valley map & notes (Phase 3).",
    category: "ui",
    keyCodes: ["KeyM"],
  },
  {
    action: "interact",
    label: "Interact",
    shortLabel: "Use",
    description: "Interact with fires, wraps, crates, or Claim Stakes.",
    category: "interaction",
    keyCodes: ["KeyF"],
  },
];

export function formatKeyCode(code: string): string {
  if (code.startsWith("Key") && code.length === 4) {
    return code.slice(3).toUpperCase();
  }
  if (code.startsWith("Digit") && code.length === 6) {
    return code.slice(5);
  }
  if (code === "Space") return "Space";
  return code;
}

export class ActionBindingRegistry {
  private readonly bindings = new Map<ActionId, ActionBinding>();

  constructor(initial: readonly ActionBinding[] = DEFAULT_ACTION_BINDINGS) {
    for (const entry of initial) {
      this.bindings.set(entry.action, {
        ...entry,
        keyCodes: [...entry.keyCodes],
      });
    }
  }

  getAll(): ActionBinding[] {
    return Array.from(this.bindings.values()).map((b) => ({
      ...b,
      keyCodes: [...b.keyCodes],
    }));
  }

  get(action: ActionId): ActionBinding | undefined {
    const found = this.bindings.get(action);
    return found ? { ...found, keyCodes: [...found.keyCodes] } : undefined;
  }

  getAbilitySlots(): ActionBinding[] {
    const order = ["Q", "W", "E", "R"];
    return this.getAll()
      .filter((b) => b.category === "ability" && b.slot)
      .sort((a, b) => order.indexOf(a.slot ?? "") - order.indexOf(b.slot ?? ""));
  }

  /**
   * Resolves a KeyboardEvent.code (e.g., "KeyQ", "Tab") to its bound action.
   */
  resolveActionForKey(keyCode: string): ActionBinding | undefined {
    for (const binding of this.bindings.values()) {
      if (binding.keyCodes.includes(keyCode)) {
        return { ...binding, keyCodes: [...binding.keyCodes] };
      }
    }
    return undefined;
  }

  /**
   * Rebinds an existing action to one or more key codes, removing those codes
   * from any conflicting actions so key presses stay unambiguous.
   */
  rebind(action: ActionId, keyCodes: readonly string[]): boolean {
    const existing = this.bindings.get(action);
    if (!existing) return false;

    const cleaned = Array.from(
      new Set(keyCodes.map((k) => k.trim()).filter(Boolean))
    );

    for (const [otherAction, otherBinding] of this.bindings.entries()) {
      if (otherAction === action) continue;
      otherBinding.keyCodes = otherBinding.keyCodes.filter(
        (code) => !cleaned.includes(code)
      );
    }

    existing.keyCodes = cleaned;
    return true;
  }

  /**
   * Registers a new action (or updates an existing definition) at runtime so
   * future phases or plugins can extend controls cleanly.
   */
  register(binding: ActionBinding): void {
    const cleanedCodes = Array.from(
      new Set(binding.keyCodes.map((k) => k.trim()).filter(Boolean))
    );

    for (const [otherAction, otherBinding] of this.bindings.entries()) {
      if (otherAction === binding.action) continue;
      otherBinding.keyCodes = otherBinding.keyCodes.filter(
        (code) => !cleanedCodes.includes(code)
      );
    }

    this.bindings.set(binding.action, {
      ...binding,
      keyCodes: cleanedCodes,
    });
  }

  getPrimaryKeyLabel(action: ActionId): string {
    const binding = this.bindings.get(action);
    if (!binding || binding.keyCodes.length === 0) return "—";
    return formatKeyCode(binding.keyCodes[0]);
  }

  serializeOverrides(): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const [action, binding] of this.bindings.entries()) {
      out[action] = [...binding.keyCodes];
    }
    return out;
  }

  applyOverrides(overrides: Record<string, unknown>): void {
    for (const [action, codes] of Object.entries(overrides)) {
      if (!Array.isArray(codes)) continue;
      const valid = codes.filter((c): c is string => typeof c === "string");
      this.rebind(action as ActionId, valid);
    }
  }
}

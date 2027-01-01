// [SYS-INV-01] Survivor inventory, resource items, crafting recipes & consumables
// [WPN-01..06, WPN-08] Launch weapons (Knife, Axe, Spear, Bow, Ice Pick, Firebrand, Rocks/Snowballs)
// [FOD-01..02, FOD-04..06] Launch foods & spoilage timers
// [ARM-01..02, ARM-04..06] Launch armor across 3 slots (torso, outer, accessory)
// [EQP-01..04] Portable equipment (Carried Wrap, Fire Starter, Cooking Pot, Ice Probe & Shovel)

export type ItemId =
  // Raw resources
  | "wood"
  | "stone"
  | "snow_brick"
  | "ice_block"
  | "hide"
  | "cord"
  | "bone"
  | "tinder"
  | "salvage_metal"
  | "bear_pelt"
  | "bear_fat"
  | "frost_core"
  | "arrow"
  // Weapons
  | "knife"
  | "axe"
  | "spear"
  | "bow"
  | "ice_pick"
  | "firebrand"
  | "rock"
  | "snowball"
  // Food
  | "raw_bear_meat"
  | "cooked_bear_meat"
  | "raw_hare_meat"
  | "cooked_hare_meat"
  | "pine_needles"
  | "pine_tea"
  | "ration_tin"
  | "dried_jerky"
  // Armor (3 slots per DECISIONS.md #6: torso, outer, accessory)
  | "fur_parka"
  | "oilskin_cloak"
  | "bearskin_mantle"
  | "insulated_boots"
  | "snow_goggles"
  // Equipment
  | "carried_wrap"
  | "fire_starter"
  | "cooking_pot"
  | "ice_probe";

export type ArmorSlot = "torso" | "outer" | "accessory";

export interface WeaponStats {
  damage: number;
  range: number;
  cooldownSec: number;
  arcRad?: number;
  ranged?: boolean;
  projectileKind?: "arrow" | "spear" | "rock" | "snowball";
  woodStructureMultiplier?: number;
  iceStoneMultiplier?: number;
  armorPierce?: number; // 0..1
  wetnessInflicted?: number;
  staggerSec?: number;
  heldWarmthBonus?: boolean;
  scaresBears?: boolean;
}

export interface FoodStats {
  calories: number;
  warmth: number;
  spoilSeconds: number; // 0 = never spoils
  cookResult?: ItemId;
}

export interface ArmorStats {
  slot: ArmorSlot;
  coldReduction: number;
  wetColdReduction?: number; // when wetness > 60
  wetnessReduction: number;
  damageReduction: number;
  biteReduction: number;
  speedModifier: number; // e.g. -0.12 or +0.08
  whiteoutVisionBonus?: number; // +3 m for Snow Goggles
}

export interface ItemDefinition {
  id: ItemId;
  name: string;
  category: "resource" | "weapon" | "food" | "armor" | "equipment";
  maxStack: number;
  description: string;
  weapon?: WeaponStats;
  food?: FoodStats;
  armor?: ArmorStats;
}

export interface InventorySlot {
  itemId: ItemId;
  qty: number;
  spoilRemaining?: number; // seconds until spoiled (for perishable foods)
}

export interface CraftRecipe {
  id: string;
  output: ItemId;
  outputQty: number;
  ingredients: Partial<Record<ItemId, number>>;
  requiresFire?: boolean;
  requiresPot?: boolean;
  label: string;
}

export const ITEM_DEFS: Record<ItemId, ItemDefinition> = {
  // Resources
  wood: { id: "wood", name: "Timber", category: "resource", maxStack: 30, description: "Chopped pine timber for huts, doors, crates, and fire fuel." },
  stone: { id: "stone", name: "Stone", category: "resource", maxStack: 30, description: "Heavy rock for Hearths, strong walls, and tools." },
  snow_brick: { id: "snow_brick", name: "Snow Brick", category: "resource", maxStack: 30, description: "Compacted snow block for fast emergency Igloos and stashes." },
  ice_block: { id: "ice_block", name: "Ice Block", category: "resource", maxStack: 20, description: "Translucent glacier ice block that lets firelight glow through." },
  hide: { id: "hide", name: "Hide", category: "resource", maxStack: 16, description: "Animal hide from Snowhares or salvage for coats and racks." },
  cord: { id: "cord", name: "Cord", category: "resource", maxStack: 20, description: "Sinew/fiber lashing for spears, bows, and winter gear." },
  bone: { id: "bone", name: "Bone", category: "resource", maxStack: 20, description: "Sturdy bone for boots, goggles, and tools." },
  tinder: { id: "tinder", name: "Dry Tinder", category: "resource", maxStack: 16, description: "Dry kindling required to start campfires and Hearths." },
  salvage_metal: { id: "salvage_metal", name: "Salvage Metal", category: "resource", maxStack: 16, description: "Wreckage metal from the Glacier Shelf for Ice Picks and Pots." },
  bear_pelt: { id: "bear_pelt", name: "Polar Bear Pelt", category: "resource", maxStack: 4, description: "Apex trophy pelt used to craft a Bearskin Mantle." },
  bear_fat: { id: "bear_fat", name: "Bear Fat", category: "resource", maxStack: 12, description: "+25 cal or high-heat fuel; crafts Oilskin Cloaks.", food: { calories: 25, warmth: 6, spoilSeconds: 2400 } },
  frost_core: { id: "frost_core", name: "Frost Core", category: "resource", maxStack: 4, description: "Rare trophy dropped by the Ice Stalker (counts as high-value salvage)." },
  arrow: { id: "arrow", name: "Arrows", category: "resource", maxStack: 8, description: "Hard cap of 8 carried arrows for the Bow." },

  // Weapons [WPN-01..06, WPN-08]
  knife: {
    id: "knife",
    name: "Knife",
    category: "weapon",
    maxStack: 1,
    description: "Fast starter sidearm & skinning blade (12 dmg, 0.45 s, 1.4 m).",
    weapon: { damage: 12, range: 1.8, cooldownSec: 0.45, arcRad: Math.PI * 0.6 },
  },
  axe: {
    id: "axe",
    name: "Axe",
    category: "weapon",
    maxStack: 1,
    description: "Heavy melee & raid tool (25 dmg, 1.1 s, 2x damage vs wood).",
    weapon: { damage: 25, range: 2.2, cooldownSec: 1.1, arcRad: Math.PI * 0.65, woodStructureMultiplier: 2.0 },
  },
  spear: {
    id: "spear",
    name: "Spear",
    category: "weapon",
    maxStack: 1,
    description: "Long-reach polearm (18 dmg @ 2.8 m; probes Snow Code stashes).",
    weapon: { damage: 18, range: 2.8, cooldownSec: 0.75, arcRad: Math.PI * 0.42 },
  },
  bow: {
    id: "bow",
    name: "Bow",
    category: "weapon",
    maxStack: 1,
    description: "Ranged hunter bow (22 dmg, 22 m range, uses Arrows, wind drift).",
    weapon: { damage: 22, range: 22, cooldownSec: 0.9, ranged: true, projectileKind: "arrow" },
  },
  ice_pick: {
    id: "ice_pick",
    name: "Ice Pick",
    category: "weapon",
    maxStack: 1,
    description: "Glacier tool & armor-piercer (16 dmg, ignores 40% armor, chips Ice/Stone).",
    weapon: { damage: 16, range: 2.0, cooldownSec: 0.65, arcRad: Math.PI * 0.55, armorPierce: 0.4, iceStoneMultiplier: 1.75 },
  },
  firebrand: {
    id: "firebrand",
    name: "Firebrand",
    category: "weapon",
    maxStack: 1,
    description: "Lit torch (+6 warmth held, scares Polar Bears, 10 dmg).",
    weapon: { damage: 10, range: 1.9, cooldownSec: 0.6, arcRad: Math.PI * 0.6, heldWarmthBonus: true, scaresBears: true },
  },
  rock: {
    id: "rock",
    name: "Rock",
    category: "weapon",
    maxStack: 6,
    description: "Thrown disruption rock (4 dmg, 0.5 s stagger, 12 m).",
    weapon: { damage: 4, range: 12, cooldownSec: 0.6, ranged: true, projectileKind: "rock", staggerSec: 0.5 },
  },
  snowball: {
    id: "snowball",
    name: "Snowball",
    category: "weapon",
    maxStack: 8,
    description: "Free non-lethal throw (+15 wetness, extinguishes Firebrands).",
    weapon: { damage: 0, range: 12, cooldownSec: 0.55, ranged: true, projectileKind: "snowball", wetnessInflicted: 15 },
  },

  // Food [FOD-01..02, FOD-04..06]
  raw_bear_meat: {
    id: "raw_bear_meat",
    name: "Raw Bear Meat",
    category: "food",
    maxStack: 6,
    description: "+18 cal raw (cook at fire for +45 cal & +12 warmth).",
    food: { calories: 18, warmth: 0, spoilSeconds: 2400, cookResult: "cooked_bear_meat" },
  },
  cooked_bear_meat: {
    id: "cooked_bear_meat",
    name: "Cooked Bear Meat",
    category: "food",
    maxStack: 6,
    description: "+45 cal, +12 instant warmth. Cure on Dry Rack for Jerky.",
    food: { calories: 45, warmth: 12, spoilSeconds: 4200 },
  },
  raw_hare_meat: {
    id: "raw_hare_meat",
    name: "Raw Hare Meat",
    category: "food",
    maxStack: 8,
    description: "+10 cal raw (cook at fire for +26 cal & +6 warmth).",
    food: { calories: 10, warmth: 0, spoilSeconds: 2700, cookResult: "cooked_hare_meat" },
  },
  cooked_hare_meat: {
    id: "cooked_hare_meat",
    name: "Cooked Hare Meat",
    category: "food",
    maxStack: 8,
    description: "+26 cal, +6 instant warmth.",
    food: { calories: 26, warmth: 6, spoilSeconds: 2700 },
  },
  pine_needles: {
    id: "pine_needles",
    name: "Pine Needles",
    category: "food",
    maxStack: 12,
    description: "+8 cal raw, or brew into Pine Tea (+14 cal, +18 warmth).",
    food: { calories: 8, warmth: 0, spoilSeconds: 0, cookResult: "pine_tea" },
  },
  pine_tea: {
    id: "pine_tea",
    name: "Pine Tea",
    category: "food",
    maxStack: 6,
    description: "+14 cal, +18 instant warmth; clears mild shivering.",
    food: { calories: 14, warmth: 18, spoilSeconds: 0 },
  },
  ration_tin: {
    id: "ration_tin",
    name: "Ration Tin",
    category: "food",
    maxStack: 6,
    description: "+35 cal, never spoils, eaten without fire.",
    food: { calories: 35, warmth: 0, spoilSeconds: 0 },
  },
  dried_jerky: {
    id: "dried_jerky",
    name: "Dried Jerky",
    category: "food",
    maxStack: 10,
    description: "+35 cal cured on a Dry Storage Rack (3x shelf life).",
    food: { calories: 35, warmth: 4, spoilSeconds: 12600 },
  },

  // Armor [ARM-01..02, ARM-04..06]
  fur_parka: {
    id: "fur_parka",
    name: "Fur Parka",
    category: "armor",
    maxStack: 1,
    description: "Torso: -35% cold loss while dry (-10% when soaked), 10% cut/bite armor.",
    armor: { slot: "torso", coldReduction: 0.35, wetColdReduction: 0.1, wetnessReduction: 0, damageReduction: 0.1, biteReduction: 0.1, speedModifier: 0 },
  },
  oilskin_cloak: {
    id: "oilskin_cloak",
    name: "Oilskin Cloak",
    category: "armor",
    maxStack: 1,
    description: "Outer: -75% snow/sweat wetness, -30% meltwater soak, +10% cold resist.",
    armor: { slot: "outer", coldReduction: 0.1, wetnessReduction: 0.75, damageReduction: 0, biteReduction: 0, speedModifier: 0 },
  },
  bearskin_mantle: {
    id: "bearskin_mantle",
    name: "Bearskin Mantle",
    category: "armor",
    maxStack: 1,
    description: "Outer: -40% cold loss, 35% bite / 20% cut armor, -12% move speed.",
    armor: { slot: "outer", coldReduction: 0.4, wetnessReduction: 0.25, damageReduction: 0.2, biteReduction: 0.35, speedModifier: -0.12 },
  },
  insulated_boots: {
    id: "insulated_boots",
    name: "Insulated Boots",
    category: "armor",
    maxStack: 1,
    description: "Accessory: +8% snow speed, +10% cold resist, prevents glacier slip.",
    armor: { slot: "accessory", coldReduction: 0.1, wetnessReduction: 0.2, damageReduction: 0, biteReduction: 0, speedModifier: 0.08 },
  },
  snow_goggles: {
    id: "snow_goggles",
    name: "Snow Goggles",
    category: "armor",
    maxStack: 1,
    description: "Accessory: +3 m clear vision in whiteouts (8 m -> 11 m).",
    armor: { slot: "accessory", coldReduction: 0.05, wetnessReduction: 0, damageReduction: 0, biteReduction: 0, speedModifier: 0, whiteoutVisionBonus: 3 },
  },

  // Equipment [EQP-01..04]
  carried_wrap: { id: "carried_wrap", name: "Carried Wrap", category: "equipment", maxStack: 1, description: "Starter hide wrap: wear (-30% cold) or pitch as a stealable windbreak (-50% cold)." },
  fire_starter: { id: "fire_starter", name: "Fire Starter", category: "equipment", maxStack: 1, description: "Flint-and-steel kit to ignite campfires & Hearths with dry tinder." },
  cooking_pot: { id: "cooking_pot", name: "Cooking Pot", category: "equipment", maxStack: 1, description: "Brews Pine Tea and speeds cooking at campfires or Hearths." },
  ice_probe: { id: "ice_probe", name: "Ice Probe & Shovel", category: "equipment", maxStack: 1, description: "Tests thin ice, digs Snow Bricks faster, and reveals buried Snow Code stashes." },
};

export const CRAFT_RECIPES: readonly CraftRecipe[] = [
  { id: "craft-cord", label: "Cord (x2)", output: "cord", outputQty: 2, ingredients: { pine_needles: 2 } },
  { id: "craft-knife", label: "Knife", output: "knife", outputQty: 1, ingredients: { stone: 1, wood: 1 } },
  { id: "craft-axe", label: "Axe", output: "axe", outputQty: 1, ingredients: { stone: 2, wood: 2, hide: 1 } },
  { id: "craft-spear", label: "Spear", output: "spear", outputQty: 1, ingredients: { wood: 2, stone: 1, cord: 1 } },
  { id: "craft-bow", label: "Bow", output: "bow", outputQty: 1, ingredients: { wood: 3, cord: 2 } },
  { id: "craft-arrows", label: "Arrows (x4)", output: "arrow", outputQty: 4, ingredients: { wood: 1, stone: 1 } },
  { id: "craft-ice-pick", label: "Ice Pick", output: "ice_pick", outputQty: 1, ingredients: { salvage_metal: 2, wood: 1 } },
  { id: "craft-firebrand", label: "Firebrand", output: "firebrand", outputQty: 1, ingredients: { wood: 1, tinder: 1 }, requiresFire: true },
  { id: "craft-snowball", label: "Snowballs (x3)", output: "snowball", outputQty: 3, ingredients: { snow_brick: 1 } },
  { id: "craft-fur-parka", label: "Fur Parka", output: "fur_parka", outputQty: 1, ingredients: { hide: 4, cord: 2 } },
  { id: "craft-oilskin", label: "Oilskin Cloak", output: "oilskin_cloak", outputQty: 1, ingredients: { hide: 2, bear_fat: 2 } },
  { id: "craft-bearskin", label: "Bearskin Mantle", output: "bearskin_mantle", outputQty: 1, ingredients: { bear_pelt: 1, cord: 2 } },
  { id: "craft-boots", label: "Insulated Boots", output: "insulated_boots", outputQty: 1, ingredients: { hide: 2, bone: 2 } },
  { id: "craft-goggles", label: "Snow Goggles", output: "snow_goggles", outputQty: 1, ingredients: { bone: 2, cord: 1 } },
  { id: "craft-pot", label: "Cooking Pot", output: "cooking_pot", outputQty: 1, ingredients: { salvage_metal: 2 } },
  { id: "craft-probe", label: "Ice Probe & Shovel", output: "ice_probe", outputQty: 1, ingredients: { wood: 2, stone: 1 } },
  // Cooking recipes at a lit fire/hearth
  { id: "cook-pine-tea", label: "Brew Pine Tea", output: "pine_tea", outputQty: 1, ingredients: { pine_needles: 1 }, requiresFire: true },
  { id: "cook-hare", label: "Cook Hare Meat", output: "cooked_hare_meat", outputQty: 1, ingredients: { raw_hare_meat: 1 }, requiresFire: true },
  { id: "cook-bear", label: "Cook Bear Meat", output: "cooked_bear_meat", outputQty: 1, ingredients: { raw_bear_meat: 1 }, requiresFire: true },
];

export function countItem(inv: readonly InventorySlot[], itemId: ItemId): number {
  let total = 0;
  for (const slot of inv) {
    if (slot.itemId === itemId) total += slot.qty;
  }
  return total;
}

export function addItem(
  inv: InventorySlot[],
  itemId: ItemId,
  qty: number
): number {
  if (qty <= 0) return 0;
  const def = ITEM_DEFS[itemId];
  let remaining = qty;

  // Enforce arrow carry cap (8) cleanly
  if (itemId === "arrow") {
    const current = countItem(inv, "arrow");
    remaining = Math.min(remaining, Math.max(0, def.maxStack - current));
  }

  for (const slot of inv) {
    if (remaining <= 0) break;
    if (slot.itemId === itemId && slot.qty < def.maxStack) {
      const space = def.maxStack - slot.qty;
      const add = Math.min(space, remaining);
      slot.qty += add;
      remaining -= add;
    }
  }

  while (remaining > 0 && inv.length < 24) {
    const add = Math.min(def.maxStack, remaining);
    inv.push({
      itemId,
      qty: add,
      spoilRemaining: def.food && def.food.spoilSeconds > 0 ? def.food.spoilSeconds : undefined,
    });
    remaining -= add;
  }

  return qty - remaining;
}

export function removeItem(
  inv: InventorySlot[],
  itemId: ItemId,
  qty: number
): boolean {
  if (qty <= 0) return true;
  if (countItem(inv, itemId) < qty) return false;

  let remaining = qty;
  for (let i = inv.length - 1; i >= 0 && remaining > 0; i--) {
    const slot = inv[i];
    if (slot.itemId !== itemId) continue;
    const take = Math.min(slot.qty, remaining);
    slot.qty -= take;
    remaining -= take;
    if (slot.qty <= 0) {
      inv.splice(i, 1);
    }
  }
  return true;
}

export function hasIngredients(
  inv: readonly InventorySlot[],
  ingredients: Partial<Record<ItemId, number>>
): boolean {
  for (const [id, needed] of Object.entries(ingredients)) {
    if (!needed || needed <= 0) continue;
    if (countItem(inv, id as ItemId) < needed) return false;
  }
  return true;
}

export function craftRecipe(
  inv: InventorySlot[],
  recipeId: string,
  nearFire: boolean
): { ok: boolean; reason?: string; output?: ItemId } {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, reason: "Unknown recipe." };
  if (recipe.requiresFire && !nearFire) {
    return { ok: false, reason: "Stand near a lit campfire or Hearth." };
  }
  if (!hasIngredients(inv, recipe.ingredients)) {
    return { ok: false, reason: "Missing required ingredients." };
  }

  for (const [id, needed] of Object.entries(recipe.ingredients)) {
    if (needed && needed > 0) {
      removeItem(inv, id as ItemId, needed);
    }
  }

  addItem(inv, recipe.output, recipe.outputQty);
  return { ok: true, output: recipe.output };
}

export function tickInventorySpoilage(
  inv: InventorySlot[],
  dtSeconds: number,
  spoilageMultiplier: number
): ItemId[] {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0 || spoilageMultiplier <= 0) {
    return [];
  }
  const spoiled: ItemId[] = [];
  for (let i = inv.length - 1; i >= 0; i--) {
    const slot = inv[i];
    if (slot.spoilRemaining === undefined) continue;
    slot.spoilRemaining -= dtSeconds * spoilageMultiplier;
    if (slot.spoilRemaining <= 0) {
      spoiled.push(slot.itemId);
      inv.splice(i, 1);
    }
  }
  return spoiled;
}

export function createStarterInventory(): InventorySlot[] {
  const inv: InventorySlot[] = [];
  addItem(inv, "knife", 1);
  addItem(inv, "carried_wrap", 1);
  addItem(inv, "fire_starter", 1);
  addItem(inv, "wood", 4);
  addItem(inv, "stone", 2);
  addItem(inv, "tinder", 2);
  addItem(inv, "ration_tin", 1);
  addItem(inv, "snowball", 3);
  return inv;
}

export interface EffectiveArmorModifiers {
  coldReduction: number;
  wetnessReduction: number;
  damageReduction: number;
  biteReduction: number;
  speedMultiplier: number;
  whiteoutVisionBonus: number;
}

export function computeArmorModifiers(
  equipped: Partial<Record<ArmorSlot, ItemId>>,
  wetness: number
): EffectiveArmorModifiers {
  let coldReduction = 0;
  let wetnessReduction = 0;
  let damageReduction = 0;
  let biteReduction = 0;
  let speedDelta = 0;
  let whiteoutVisionBonus = 0;

  for (const itemId of Object.values(equipped)) {
    if (!itemId) continue;
    const armor = ITEM_DEFS[itemId]?.armor;
    if (!armor) continue;
    const effectiveCold =
      wetness > 60 && armor.wetColdReduction !== undefined
        ? armor.wetColdReduction
        : armor.coldReduction;
    coldReduction = Math.min(0.75, coldReduction + effectiveCold);
    wetnessReduction = Math.min(0.85, wetnessReduction + armor.wetnessReduction);
    damageReduction = Math.min(0.6, damageReduction + armor.damageReduction);
    biteReduction = Math.min(0.6, biteReduction + armor.biteReduction);
    speedDelta += armor.speedModifier;
    whiteoutVisionBonus += armor.whiteoutVisionBonus ?? 0;
  }

  return {
    coldReduction,
    wetnessReduction,
    damageReduction,
    biteReduction,
    speedMultiplier: Math.max(0.7, 1 + speedDelta),
    whiteoutVisionBonus,
  };
}

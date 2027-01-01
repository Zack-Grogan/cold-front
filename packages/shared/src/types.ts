export interface Vec2 {
  x: number;
  z: number;
}

export interface MoveInput {
  dx: number;
  dz: number;
}

export interface MoveTargetMessage {
  x: number;
  z: number;
}

export interface AttackMessage {
  aimX: number;
  aimZ: number;
}

export type AbilitySlot = "Q" | "W" | "E" | "R";

export interface AbilityMessage {
  slot: AbilitySlot;
  aimX?: number;
  aimZ?: number;
}

export type ActionId =
  | "ability_q"
  | "ability_w"
  | "ability_e"
  | "ability_r"
  | "stop_move"
  | "toggle_inventory"
  | "toggle_build"
  | "toggle_map"
  | "interact"
  | (string & {});

export type ActionCategory = "ability" | "movement" | "ui" | "interaction";

export interface ActionBinding {
  action: ActionId;
  label: string;
  shortLabel: string;
  description: string;
  category: ActionCategory;
  keyCodes: string[];
  slot?: AbilitySlot;
  cooldownSec?: number;
}

export interface FireSource {
  id: string;
  x: number;
  z: number;
  warmRadius: number;
}

export interface HeatStepConfig {
  minHeat: number;
  maxHeat: number;
  ambientDrainPerSec: number;
  fireRecoveryPerSec: number;
  drainMultiplier: number;
}

export interface HeatStepResult {
  heat: number;
  nearFire: boolean;
  isFrozen: boolean;
  delta: number;
}

export interface CombatTarget {
  id: string;
  x: number;
  z: number;
  radius?: number;
}

export interface MeleeArcOptions {
  range: number;
  arcRad: number;
}

export interface MeleeHit {
  targetId: string;
  distance: number;
}

export interface CombatVisualEvent {
  kind: "swing" | "hit" | "shove" | "kindle";
  actorId: string;
  targetId?: string;
  x: number;
  z: number;
  angle?: number;
  amount?: number;
}

export interface PlayerSnapshot {
  id: string;
  name: string;
  color: string;
  x: number;
  z: number;
  rotationY: number;
  heat: number;
  nearFire: boolean;
  isFrozen: boolean;
  hp: number;
  maxHp: number;
  hasMoveTarget: boolean;
  moveTargetX: number;
  moveTargetZ: number;
  attackCooldown: number;
  qCooldown: number;
  wCooldown: number;
  eCooldown: number;
  rCooldown: number;
  sprintRemaining: number;
  wrapRemaining: number;
}

export interface JoinOptions {
  guestToken?: string;
  name?: string;
}

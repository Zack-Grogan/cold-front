export interface Vec2 {
  x: number;
  z: number;
}

export interface MoveInput {
  dx: number;
  dz: number;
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
}

export interface HeatStepResult {
  heat: number;
  nearFire: boolean;
  isFrozen: boolean;
  delta: number;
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
}

export interface JoinOptions {
  guestToken?: string;
  name?: string;
}

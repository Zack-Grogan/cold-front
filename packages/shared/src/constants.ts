export const ROOM_NAME = "cold_front";
export const DEFAULT_SERVER_PORT = 2567;

export const TICK_RATE_HZ = 20;
export const TICK_INTERVAL_MS = 1000 / TICK_RATE_HZ;

export const WORLD_SIZE = 80;
export const WORLD_HALF_SIZE = WORLD_SIZE / 2;

export const PLAYER_RADIUS = 0.45;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_SPEED = 5.5;

export const CAMERA_PITCH_DEGREES = 70;
export const CAMERA_HEIGHT = 20;

export const HEAT_MIN = 0;
export const HEAT_MAX = 100;
export const HEAT_START = 85;
export const HEAT_AMBIENT_DRAIN_PER_SEC = 2.4;
export const HEAT_FIRE_RECOVERY_PER_SEC = 10.5;
export const FIRE_DEFAULT_WARM_RADIUS = 4.5;

export const PLAYER_COLORS: readonly string[] = [
  "#d9534f",
  "#2e86de",
  "#27ae60",
  "#f39c12",
  "#8e44ad",
  "#16a085",
  "#e84393",
  "#d35400",
];

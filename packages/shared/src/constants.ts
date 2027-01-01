export const ROOM_NAME = "cold_front";
export const DEFAULT_SERVER_PORT = 2567;

export const TICK_RATE_HZ = 20;
export const TICK_INTERVAL_MS = 1000 / TICK_RATE_HZ;

export const WORLD_SIZE = 80;
export const WORLD_HALF_SIZE = WORLD_SIZE / 2;

export const PLAYER_RADIUS = 0.45;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_SPEED = 5.5;
export const MOVE_ARRIVAL_EPSILON = 0.14;

export const CAMERA_PITCH_DEGREES = 58;
export const CAMERA_HEIGHT = 17.5;

export const HEAT_MIN = 0;
export const HEAT_MAX = 100;
export const HEAT_START = 85;
export const HEAT_AMBIENT_DRAIN_PER_SEC = 2.4;
export const HEAT_FIRE_RECOVERY_PER_SEC = 10.5;
export const FIRE_DEFAULT_WARM_RADIUS = 4.5;

export const HEALTH_MAX = 100;
export const HEALTH_RESPAWN_DELAY_SEC = 2.5;

export const MELEE_RANGE = 2.4;
export const MELEE_ARC_RAD = Math.PI * 0.6; // ~108 degree frontal arc
export const MELEE_COOLDOWN_SEC = 0.65;
export const MELEE_DAMAGE = 15;

export const ABILITY_Q_COOLDOWN_SEC = 4.0;
export const ABILITY_Q_RANGE = 2.7;
export const ABILITY_Q_ARC_RAD = Math.PI * 0.55;
export const ABILITY_Q_KNOCKBACK = 3.2;

export const ABILITY_W_COOLDOWN_SEC = 6.0;
export const ABILITY_W_DURATION_SEC = 2.5;
export const ABILITY_W_SPEED_MULTIPLIER = 1.55;

export const ABILITY_E_COOLDOWN_SEC = 8.0;
export const ABILITY_E_DURATION_SEC = 5.0;
export const ABILITY_E_DRAIN_MULTIPLIER = 0.5;

export const ABILITY_R_COOLDOWN_SEC = 12.0;
export const ABILITY_R_HEAT_BURST = 18;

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

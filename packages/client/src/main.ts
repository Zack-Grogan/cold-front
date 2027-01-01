import "./style.css";
import {
  FIRE_DEFAULT_WARM_RADIUS,
  HEAT_START,
  PLAYER_COLORS,
  WORLD_HALF_SIZE,
  WORLD_SIZE,
  stepBodyHeat,
  stepPlayerMovement,
  type FireSource,
  type MoveInput,
  type PlayerSnapshot,
} from "@cold-front/shared";
import { getConfiguredServerUrl, getPreferredName } from "./config";
import { ColdFrontHud } from "./hud";
import { GameNetwork, type WorldSnapshot } from "./network";
import { ColdFrontScene } from "./scene";

interface LocalBot {
  state: PlayerSnapshot;
  patrolX: number;
  patrolZ: number;
  warming: boolean;
}

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const scene = new ColdFrontScene(canvas);

const pressedKeys = new Set<string>();
let offlineMode = false;

const offlineFires: FireSource[] = [
  { id: "campfire-center", x: 0, z: 0, warmRadius: FIRE_DEFAULT_WARM_RADIUS },
];

const offlinePlayer: PlayerSnapshot = {
  id: "local-solo",
  name: getPreferredName() ?? "Survivor-YOU",
  color: PLAYER_COLORS[0] ?? "#d9534f",
  x: 6.5,
  z: 0,
  rotationY: -Math.PI / 2,
  heat: HEAT_START,
  nearFire: false,
  isFrozen: false,
};

const offlineBots: LocalBot[] = [
  {
    state: {
      id: "bot-north",
      name: "Bot-North",
      color: PLAYER_COLORS[1] ?? "#2e86de",
      x: -5.2,
      z: -4.8,
      rotationY: 0.7,
      heat: 78,
      nearFire: false,
      isFrozen: false,
    },
    patrolX: -8.5,
    patrolZ: -6.5,
    warming: false,
  },
  {
    state: {
      id: "bot-south",
      name: "Bot-South",
      color: PLAYER_COLORS[2] ?? "#27ae60",
      x: -2.2,
      z: 3.1,
      rotationY: -0.4,
      heat: 68,
      nearFire: true,
      isFrozen: false,
    },
    patrolX: -6.0,
    patrolZ: 8.5,
    warming: true,
  },
];

function getOfflineSnapshot(): WorldSnapshot {
  return {
    roomId: "local-preview",
    sessionId: offlinePlayer.id,
    worldSize: WORLD_SIZE,
    players: [
      { ...offlinePlayer },
      ...offlineBots.map((bot) => ({ ...bot.state })),
    ],
    fires: offlineFires,
  };
}

function stepOfflineBot(bot: LocalBot, dtSeconds: number): void {
  if (bot.state.heat < 55) {
    bot.warming = true;
  } else if (bot.state.heat > 92) {
    bot.warming = false;
  }

  const targetX = bot.warming ? (bot.patrolX > 0 ? 1.8 : -1.8) : bot.patrolX;
  const targetZ = bot.warming ? (bot.patrolZ > 0 ? 1.8 : -1.8) : bot.patrolZ;
  const dx = targetX - bot.state.x;
  const dz = targetZ - bot.state.z;
  const dist = Math.hypot(dx, dz);

  const input: MoveInput =
    dist > 0.6 ? { dx: dx / dist, dz: dz / dist } : { dx: 0, dz: 0 };

  const moved = stepPlayerMovement(
    { x: bot.state.x, z: bot.state.z },
    input,
    dtSeconds,
    3.6,
    WORLD_HALF_SIZE
  );
  bot.state.x = moved.x;
  bot.state.z = moved.z;
  if (moved.rotationY !== null) {
    bot.state.rotationY = moved.rotationY;
  }

  const heatStep = stepBodyHeat(
    bot.state.heat,
    { x: bot.state.x, z: bot.state.z },
    offlineFires,
    dtSeconds
  );
  bot.state.heat = heatStep.heat;
  bot.state.nearFire = heatStep.nearFire;
  bot.state.isFrozen = heatStep.isFrozen;
}

function stepOfflineSimulation(dtSeconds: number): void {
  const moved = stepPlayerMovement(
    { x: offlinePlayer.x, z: offlinePlayer.z },
    readMoveInput(),
    dtSeconds,
    undefined,
    WORLD_HALF_SIZE
  );
  offlinePlayer.x = moved.x;
  offlinePlayer.z = moved.z;
  if (moved.rotationY !== null) {
    offlinePlayer.rotationY = moved.rotationY;
  }

  const heatStep = stepBodyHeat(
    offlinePlayer.heat,
    { x: offlinePlayer.x, z: offlinePlayer.z },
    offlineFires,
    dtSeconds
  );
  offlinePlayer.heat = heatStep.heat;
  offlinePlayer.nearFire = heatStep.nearFire;
  offlinePlayer.isFrozen = heatStep.isFrozen;

  for (const bot of offlineBots) {
    stepOfflineBot(bot, dtSeconds);
  }

  const snapshot = getOfflineSnapshot();
  scene.applySnapshot(snapshot);
  hud.update(snapshot);
}

function startOfflinePreview(isStaticPreview: boolean): void {
  offlineMode = true;
  offlinePlayer.x = 6.5;
  offlinePlayer.z = 0;
  offlinePlayer.heat = HEAT_START;
  offlinePlayer.nearFire = false;
  offlinePlayer.isFrozen = false;
  hud.setOfflineSolo(isStaticPreview);
  const snapshot = getOfflineSnapshot();
  scene.applySnapshot(snapshot);
  hud.update(snapshot);
}

const network = new GameNetwork({
  onConnected: (roomId) => {
    offlineMode = false;
    hud.setConnected(roomId);
    pushInput();
  },
  onState: (snapshot) => {
    if (offlineMode) return;
    scene.applySnapshot(snapshot);
    hud.update(snapshot);
  },
  onDisconnected: (reason, endpoint) => {
    if (offlineMode) return;
    hud.setDisconnected(reason, endpoint);
  },
});

const hud = new ColdFrontHud(
  () => {
    offlineMode = false;
    hud.setConnecting();
    void network.connect();
  },
  () => {
    startOfflinePreview(false);
  }
);

function readMoveInput(): MoveInput {
  let dx = 0;
  let dz = 0;
  if (pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp")) dz -= 1;
  if (pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown")) dz += 1;
  if (pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft")) dx -= 1;
  if (pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight")) dx += 1;
  return { dx, dz };
}

function pushInput(): void {
  if (offlineMode) return;
  network.sendInput(readMoveInput());
}

window.addEventListener("keydown", (event) => {
  if (
    event.code === "KeyW" ||
    event.code === "KeyA" ||
    event.code === "KeyS" ||
    event.code === "KeyD" ||
    event.code === "ArrowUp" ||
    event.code === "ArrowDown" ||
    event.code === "ArrowLeft" ||
    event.code === "ArrowRight"
  ) {
    pressedKeys.add(event.code);
    pushInput();
  }
});

window.addEventListener("keyup", (event) => {
  if (pressedKeys.delete(event.code)) {
    pushInput();
  }
});

window.addEventListener("blur", () => {
  pressedKeys.clear();
  pushInput();
});

let lastFrameTime = performance.now();
function frame(now: number): void {
  const dtSeconds = Math.min((now - lastFrameTime) / 1000, 0.1);
  lastFrameTime = now;
  if (offlineMode) {
    stepOfflineSimulation(dtSeconds);
  }
  scene.render(dtSeconds);
  requestAnimationFrame(frame);
}

const configuredServer = getConfiguredServerUrl();
if (configuredServer) {
  hud.setConnecting();
  void network.connect(configuredServer);
} else {
  startOfflinePreview(true);
}
requestAnimationFrame(frame);

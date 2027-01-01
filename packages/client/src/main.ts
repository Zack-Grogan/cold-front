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
import { getPreferredName } from "./config";
import { ColdFrontHud } from "./hud";
import { GameNetwork, type WorldSnapshot } from "./network";
import { ColdFrontScene } from "./scene";

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const scene = new ColdFrontScene(canvas);

const pressedKeys = new Set<string>();
let offlineMode = false;

const offlineFires: FireSource[] = [
  { id: "campfire-center", x: 0, z: 0, warmRadius: FIRE_DEFAULT_WARM_RADIUS },
];

const offlinePlayer: PlayerSnapshot = {
  id: "local-solo",
  name: getPreferredName() ?? "Survivor-SOLO",
  color: PLAYER_COLORS[0] ?? "#d9534f",
  x: 6.5,
  z: 0,
  rotationY: -Math.PI / 2,
  heat: HEAT_START,
  nearFire: false,
  isFrozen: false,
};

function getOfflineSnapshot(): WorldSnapshot {
  return {
    roomId: "offline-solo",
    sessionId: offlinePlayer.id,
    worldSize: WORLD_SIZE,
    players: [{ ...offlinePlayer }],
    fires: offlineFires,
  };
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
    offlineMode = true;
    offlinePlayer.x = 6.5;
    offlinePlayer.z = 0;
    offlinePlayer.heat = HEAT_START;
    offlinePlayer.nearFire = false;
    offlinePlayer.isFrozen = false;
    hud.setOfflineSolo();
    const snapshot = getOfflineSnapshot();
    scene.applySnapshot(snapshot);
    hud.update(snapshot);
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

hud.setConnecting();
void network.connect();
requestAnimationFrame(frame);

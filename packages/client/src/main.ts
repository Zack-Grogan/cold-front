import "./style.css";
import type { MoveInput } from "@cold-front/shared";
import { ColdFrontHud } from "./hud";
import { GameNetwork } from "./network";
import { ColdFrontScene } from "./scene";

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const scene = new ColdFrontScene(canvas);

const pressedKeys = new Set<string>();

const network = new GameNetwork({
  onConnected: (roomId) => {
    hud.setConnected(roomId);
    pushInput();
  },
  onState: (snapshot) => {
    scene.applySnapshot(snapshot);
    hud.update(snapshot);
  },
  onDisconnected: (reason, endpoint) => {
    hud.setDisconnected(reason, endpoint);
  },
});

const hud = new ColdFrontHud(() => {
  hud.setConnecting();
  void network.connect();
});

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
  scene.render(dtSeconds);
  requestAnimationFrame(frame);
}

hud.setConnecting();
void network.connect();
requestAnimationFrame(frame);

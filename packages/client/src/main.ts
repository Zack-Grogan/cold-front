import "./style.css";
import {
  ABILITY_E_COOLDOWN_SEC,
  ABILITY_E_DRAIN_MULTIPLIER,
  ABILITY_E_DURATION_SEC,
  ABILITY_Q_ARC_RAD,
  ABILITY_Q_COOLDOWN_SEC,
  ABILITY_Q_KNOCKBACK,
  ABILITY_Q_RANGE,
  ABILITY_R_COOLDOWN_SEC,
  ABILITY_R_HEAT_BURST,
  ABILITY_W_COOLDOWN_SEC,
  ABILITY_W_DURATION_SEC,
  ABILITY_W_SPEED_MULTIPLIER,
  ActionBindingRegistry,
  FIRE_DEFAULT_WARM_RADIUS,
  HEALTH_MAX,
  HEAT_MAX,
  HEAT_START,
  MELEE_ARC_RAD,
  MELEE_COOLDOWN_SEC,
  MELEE_DAMAGE,
  MELEE_RANGE,
  PLAYER_COLORS,
  PLAYER_SPEED,
  WORLD_HALF_SIZE,
  WORLD_SIZE,
  applyDamage,
  clamp,
  clampWorldPosition,
  computeAimAngle,
  computeKnockbackPosition,
  evaluateMeleeArc,
  isCooldownReady,
  stepBodyHeat,
  stepMoveTowardTarget,
  tickCooldown,
  type AbilitySlot,
  type CombatVisualEvent,
  type FireSource,
  type PlayerSnapshot,
  type Vec2,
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
const bindings = new ActionBindingRegistry();

let offlineMode = false;
let rightMouseDown = false;
let lastPointerClientX = window.innerWidth / 2;
let lastPointerClientY = window.innerHeight / 2;
let lastMoveSendTime = 0;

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
  hp: HEALTH_MAX,
  maxHp: HEALTH_MAX,
  hasMoveTarget: false,
  moveTargetX: 6.5,
  moveTargetZ: 0,
  attackCooldown: 0,
  qCooldown: 0,
  wCooldown: 0,
  eCooldown: 0,
  rCooldown: 0,
  sprintRemaining: 0,
  wrapRemaining: 0,
};

const offlineBots: LocalBot[] = [
  {
    state: {
      id: "bot-north",
      name: "Bot-North",
      color: PLAYER_COLORS[1] ?? "#2e86de",
      x: 3.4,
      z: -2.4,
      rotationY: 0.7,
      heat: 78,
      nearFire: true,
      isFrozen: false,
      hp: HEALTH_MAX,
      maxHp: HEALTH_MAX,
      hasMoveTarget: false,
      moveTargetX: 3.4,
      moveTargetZ: -2.4,
      attackCooldown: 0,
      qCooldown: 0,
      wCooldown: 0,
      eCooldown: 0,
      rCooldown: 0,
      sprintRemaining: 0,
      wrapRemaining: 0,
    },
    patrolX: -7.5,
    patrolZ: -5.5,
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
      hp: HEALTH_MAX,
      maxHp: HEALTH_MAX,
      hasMoveTarget: false,
      moveTargetX: -2.2,
      moveTargetZ: 3.1,
      attackCooldown: 0,
      qCooldown: 0,
      wCooldown: 0,
      eCooldown: 0,
      rCooldown: 0,
      sprintRemaining: 0,
      wrapRemaining: 0,
    },
    patrolX: -5.5,
    patrolZ: 7.5,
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

function handleCombatVisualEvent(event: CombatVisualEvent): void {
  scene.triggerCombatEvent(event);
  if (event.kind === "hit" && event.amount) {
    hud.spawnFloatingText(`-${event.amount}`, "hit", event.x, event.z);
  } else if (event.kind === "kindle" && event.amount) {
    hud.spawnFloatingText(`+${event.amount} Heat`, "heat", event.x, event.z);
  } else if (event.kind === "shove") {
    hud.spawnFloatingText("SHOVE", "shove", event.x, event.z);
  }
}

function triggerOfflineAttack(aimPoint: Vec2): void {
  if (!isCooldownReady(offlinePlayer.attackCooldown)) return;
  const aimAngle = computeAimAngle(
    { x: offlinePlayer.x, z: offlinePlayer.z },
    aimPoint,
    offlinePlayer.rotationY
  );
  offlinePlayer.rotationY = aimAngle;
  offlinePlayer.attackCooldown = MELEE_COOLDOWN_SEC;

  handleCombatVisualEvent({
    kind: "swing",
    actorId: offlinePlayer.id,
    x: offlinePlayer.x,
    z: offlinePlayer.z,
    angle: aimAngle,
  });

  const hits = evaluateMeleeArc(
    { x: offlinePlayer.x, z: offlinePlayer.z },
    aimAngle,
    offlineBots.map((b) => ({ id: b.state.id, x: b.state.x, z: b.state.z })),
    { range: MELEE_RANGE, arcRad: MELEE_ARC_RAD }
  );

  for (const hit of hits) {
    const bot = offlineBots.find((b) => b.state.id === hit.targetId);
    if (!bot) continue;
    const dmg = applyDamage(bot.state.hp, MELEE_DAMAGE, bot.state.maxHp);
    bot.state.hp = dmg.hp;

    handleCombatVisualEvent({
      kind: "hit",
      actorId: offlinePlayer.id,
      targetId: bot.state.id,
      x: bot.state.x,
      z: bot.state.z,
      amount: MELEE_DAMAGE,
    });

    if (dmg.defeated) {
      bot.state.hp = bot.state.maxHp;
      bot.state.x = bot.patrolX;
      bot.state.z = bot.patrolZ;
      bot.state.heat = HEAT_START;
      hud.showToast(`${bot.state.name} downed & respawned`);
    }
  }
}

function triggerOfflineAbility(slot: AbilitySlot, aimPoint: Vec2 | null): void {
  if (slot === "Q" && isCooldownReady(offlinePlayer.qCooldown)) {
    const aimAngle = aimPoint
      ? computeAimAngle(
          { x: offlinePlayer.x, z: offlinePlayer.z },
          aimPoint,
          offlinePlayer.rotationY
        )
      : offlinePlayer.rotationY;
    offlinePlayer.rotationY = aimAngle;
    offlinePlayer.qCooldown = ABILITY_Q_COOLDOWN_SEC;

    handleCombatVisualEvent({
      kind: "shove",
      actorId: offlinePlayer.id,
      x: offlinePlayer.x,
      z: offlinePlayer.z,
      angle: aimAngle,
    });

    const hits = evaluateMeleeArc(
      { x: offlinePlayer.x, z: offlinePlayer.z },
      aimAngle,
      offlineBots.map((b) => ({ id: b.state.id, x: b.state.x, z: b.state.z })),
      { range: ABILITY_Q_RANGE, arcRad: ABILITY_Q_ARC_RAD }
    );

    for (const hit of hits) {
      const bot = offlineBots.find((b) => b.state.id === hit.targetId);
      if (!bot) continue;
      const pushed = computeKnockbackPosition(
        { x: offlinePlayer.x, z: offlinePlayer.z },
        { x: bot.state.x, z: bot.state.z },
        ABILITY_Q_KNOCKBACK,
        aimAngle,
        WORLD_HALF_SIZE
      );
      bot.state.x = pushed.x;
      bot.state.z = pushed.z;
    }
  } else if (slot === "W" && isCooldownReady(offlinePlayer.wCooldown)) {
    offlinePlayer.wCooldown = ABILITY_W_COOLDOWN_SEC;
    offlinePlayer.sprintRemaining = ABILITY_W_DURATION_SEC;
  } else if (slot === "E" && isCooldownReady(offlinePlayer.eCooldown)) {
    offlinePlayer.eCooldown = ABILITY_E_COOLDOWN_SEC;
    offlinePlayer.wrapRemaining = ABILITY_E_DURATION_SEC;
  } else if (slot === "R" && isCooldownReady(offlinePlayer.rCooldown)) {
    offlinePlayer.rCooldown = ABILITY_R_COOLDOWN_SEC;
    offlinePlayer.heat = clamp(offlinePlayer.heat + ABILITY_R_HEAT_BURST, 0, HEAT_MAX);
    handleCombatVisualEvent({
      kind: "kindle",
      actorId: offlinePlayer.id,
      x: offlinePlayer.x,
      z: offlinePlayer.z,
      amount: ABILITY_R_HEAT_BURST,
    });
  }
}

function stepOfflineBot(bot: LocalBot, dtSeconds: number): void {
  if (bot.state.heat < 55) {
    bot.warming = true;
  } else if (bot.state.heat > 92) {
    bot.warming = false;
  }

  const targetX = bot.warming ? (bot.patrolX > 0 ? 1.8 : -1.8) : bot.patrolX;
  const targetZ = bot.warming ? (bot.patrolZ > 0 ? 1.8 : -1.8) : bot.patrolZ;

  const moved = stepMoveTowardTarget(
    { x: bot.state.x, z: bot.state.z },
    { x: targetX, z: targetZ },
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
  offlinePlayer.attackCooldown = tickCooldown(offlinePlayer.attackCooldown, dtSeconds);
  offlinePlayer.qCooldown = tickCooldown(offlinePlayer.qCooldown, dtSeconds);
  offlinePlayer.wCooldown = tickCooldown(offlinePlayer.wCooldown, dtSeconds);
  offlinePlayer.eCooldown = tickCooldown(offlinePlayer.eCooldown, dtSeconds);
  offlinePlayer.rCooldown = tickCooldown(offlinePlayer.rCooldown, dtSeconds);
  offlinePlayer.sprintRemaining = tickCooldown(offlinePlayer.sprintRemaining, dtSeconds);
  offlinePlayer.wrapRemaining = tickCooldown(offlinePlayer.wrapRemaining, dtSeconds);

  const speed =
    PLAYER_SPEED *
    (offlinePlayer.sprintRemaining > 0 ? ABILITY_W_SPEED_MULTIPLIER : 1);

  if (offlinePlayer.hasMoveTarget) {
    const moved = stepMoveTowardTarget(
      { x: offlinePlayer.x, z: offlinePlayer.z },
      { x: offlinePlayer.moveTargetX, z: offlinePlayer.moveTargetZ },
      dtSeconds,
      speed,
      WORLD_HALF_SIZE
    );
    offlinePlayer.x = moved.x;
    offlinePlayer.z = moved.z;
    if (moved.rotationY !== null) {
      offlinePlayer.rotationY = moved.rotationY;
    }
    if (moved.arrived) {
      offlinePlayer.hasMoveTarget = false;
    }
  }

  const heatStep = stepBodyHeat(
    offlinePlayer.heat,
    { x: offlinePlayer.x, z: offlinePlayer.z },
    offlineFires,
    dtSeconds,
    {
      drainMultiplier:
        offlinePlayer.wrapRemaining > 0 ? ABILITY_E_DRAIN_MULTIPLIER : 1.0,
    }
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
  offlinePlayer.hp = HEALTH_MAX;
  offlinePlayer.heat = HEAT_START;
  offlinePlayer.nearFire = false;
  offlinePlayer.isFrozen = false;
  offlinePlayer.hasMoveTarget = false;
  offlinePlayer.attackCooldown = 0;
  offlinePlayer.qCooldown = 0;
  offlinePlayer.wCooldown = 0;
  offlinePlayer.eCooldown = 0;
  offlinePlayer.rCooldown = 0;
  offlinePlayer.sprintRemaining = 0;
  offlinePlayer.wrapRemaining = 0;
  hud.setOfflineSolo(isStaticPreview);
  const snapshot = getOfflineSnapshot();
  scene.applySnapshot(snapshot);
  hud.update(snapshot);
}

function issueMoveCommand(clientX: number, clientY: number, force = false): void {
  const now = performance.now();
  if (!force && now - lastMoveSendTime < 50) return;

  const ground = scene.screenToGround(clientX, clientY);
  if (!ground) return;
  const clamped = clampWorldPosition(ground, WORLD_HALF_SIZE);
  lastMoveSendTime = now;

  if (offlineMode) {
    offlinePlayer.moveTargetX = clamped.x;
    offlinePlayer.moveTargetZ = clamped.z;
    offlinePlayer.hasMoveTarget = true;
  } else {
    network.sendMoveTarget({ x: clamped.x, z: clamped.z });
  }
}

function issueStopCommand(): void {
  if (offlineMode) {
    offlinePlayer.hasMoveTarget = false;
  } else {
    network.sendStopMove();
  }
}

function issueAttackCommand(clientX: number, clientY: number): void {
  const ground = scene.screenToGround(clientX, clientY);
  if (!ground) return;

  if (offlineMode) {
    triggerOfflineAttack(ground);
  } else {
    network.sendAttack({ aimX: ground.x, aimZ: ground.z });
  }
}

function issueAbilityCommand(slot: AbilitySlot): void {
  const aimPoint = scene.screenToGround(lastPointerClientX, lastPointerClientY);
  if (offlineMode) {
    triggerOfflineAbility(slot, aimPoint);
  } else {
    network.sendAbility({
      slot,
      aimX: aimPoint?.x,
      aimZ: aimPoint?.z,
    });
  }
}

const network = new GameNetwork({
  onConnected: (roomId) => {
    offlineMode = false;
    hud.setConnected(roomId);
  },
  onState: (snapshot) => {
    if (offlineMode) return;
    scene.applySnapshot(snapshot);
    hud.update(snapshot);
  },
  onCombatEvent: (event) => {
    if (offlineMode) return;
    handleCombatVisualEvent(event);
  },
  onDisconnected: (reason, endpoint) => {
    if (offlineMode) return;
    hud.setDisconnected(reason, endpoint);
  },
});

const hud = new ColdFrontHud(
  bindings,
  () => {
    offlineMode = false;
    hud.setConnecting();
    void network.connect();
  },
  () => {
    startOfflinePreview(false);
  },
  (slot) => {
    issueAbilityCommand(slot);
  }
);

// Suppress browser context menu on the game canvas for right-click click-to-move.
canvas.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

canvas.addEventListener("pointerdown", (event) => {
  lastPointerClientX = event.clientX;
  lastPointerClientY = event.clientY;

  if (event.button === 2) {
    event.preventDefault();
    rightMouseDown = true;
    issueMoveCommand(event.clientX, event.clientY, true);
  } else if (event.button === 0) {
    issueAttackCommand(event.clientX, event.clientY);
  }
});

window.addEventListener("pointermove", (event) => {
  lastPointerClientX = event.clientX;
  lastPointerClientY = event.clientY;
  if (rightMouseDown) {
    issueMoveCommand(event.clientX, event.clientY, false);
  }
});

window.addEventListener("pointerup", (event) => {
  if (event.button === 2) {
    rightMouseDown = false;
  }
});

window.addEventListener("blur", () => {
  rightMouseDown = false;
});

window.addEventListener("keydown", (event) => {
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable)
  ) {
    return;
  }

  const bound = bindings.resolveActionForKey(event.code);
  if (!bound) return;

  if (event.code === "Tab") {
    event.preventDefault();
  }

  if (bound.category === "ability" && bound.slot) {
    issueAbilityCommand(bound.slot);
  } else if (bound.action === "stop_move") {
    issueStopCommand();
  } else if (bound.action === "toggle_inventory") {
    hud.showToast("Inventory (I / Tab) — coming in Phase 1");
  } else if (bound.action === "toggle_build") {
    hud.showToast("Grid Build Menu (B) — coming in Phase 2");
  } else if (bound.action === "toggle_map") {
    hud.showToast("Valley Map & Notes (M) — coming in Phase 3");
  } else if (bound.action === "interact") {
    hud.showToast("Interact (F) — wired for fires, wraps & Claim Stakes");
  }
});

let lastFrameTime = performance.now();
function frame(now: number): void {
  const dtSeconds = Math.min((now - lastFrameTime) / 1000, 0.1);
  lastFrameTime = now;

  if (rightMouseDown) {
    issueMoveCommand(lastPointerClientX, lastPointerClientY, false);
  }

  if (offlineMode) {
    stepOfflineSimulation(dtSeconds);
  }

  scene.render(dtSeconds);
  hud.updateFloatingText(dtSeconds, (x, y, z) => scene.worldToScreen(x, y, z));
  requestAnimationFrame(frame);
}

const forceOffline =
  new URLSearchParams(window.location.search).get("offline") === "1";
const configuredServer = forceOffline ? null : getConfiguredServerUrl();
if (configuredServer) {
  hud.setConnecting();
  void network.connect(configuredServer);
} else {
  startOfflinePreview(true);
}
requestAnimationFrame(frame);

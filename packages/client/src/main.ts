// Cold Front Client Entrypoint
// Runs identical Phase 1-4 gameplay against Colyseus multiplayer OR Local Preview (ColdFrontSimulation)

import "./style.css";
import {
  ActionBindingRegistry,
  ColdFrontSimulation,
  WORLD_HALF_SIZE,
  clampWorldPosition,
  type AbilitySlot,
  type BuildingMaterial,
  type CombatVisualEvent,
  type ItemId,
  type StructureKind,
} from "@cold-front/shared";
import { getConfiguredServerUrl, getPreferredName } from "./config";
import { ColdFrontHud } from "./hud";
import { GameNetwork } from "./network";
import { ColdFrontScene } from "./scene";

const LOCAL_PLAYER_ID = "local-solo";

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const scene = new ColdFrontScene(canvas);
const bindings = new ActionBindingRegistry();

let offlineMode = false;
let localSim: ColdFrontSimulation | null = null;
let rightMouseDown = false;
let lastPointerClientX = window.innerWidth / 2;
let lastPointerClientY = window.innerHeight / 2;
let lastMoveSendTime = 0;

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

function flushLocalEvents(
  events: ReturnType<ColdFrontSimulation["step"]>
): void {
  for (const ev of events) {
    if (ev.type === "combat" && ev.combat) {
      handleCombatVisualEvent(ev.combat);
    } else if (ev.type === "toast" && ev.text) {
      if (!ev.targetPlayerId || ev.targetPlayerId === LOCAL_PLAYER_ID) {
        hud.showToast(ev.text);
      }
    } else if (ev.type === "dawn" && ev.text) {
      hud.showDawnSummary(ev.text);
    }
  }
}

function startOfflinePreview(isStaticPreview: boolean): void {
  offlineMode = true;
  localSim = new ColdFrontSimulation({ seed: 20270101, minTotalSurvivors: 6 });
  localSim.addHumanSurvivor(
    LOCAL_PLAYER_ID,
    getPreferredName() ?? "Survivor-YOU",
    false
  );
  hud.setOfflineSolo(isStaticPreview);
  const snap = localSim.getViewerSnapshot(LOCAL_PLAYER_ID);
  scene.applyViewerSnapshot(snap, LOCAL_PLAYER_ID);
  hud.update(snap, LOCAL_PLAYER_ID);
}

function issueMoveCommand(clientX: number, clientY: number, force = false): void {
  const now = performance.now();
  if (!force && now - lastMoveSendTime < 50) return;

  const ground = scene.screenToGround(clientX, clientY);
  if (!ground) return;
  const clamped = clampWorldPosition(ground, WORLD_HALF_SIZE);
  lastMoveSendTime = now;

  hud.markTutorialStep("move");
  scene.setMoveDestination(clamped);

  if (offlineMode && localSim) {
    localSim.setMoveTarget(LOCAL_PLAYER_ID, clamped.x, clamped.z);
  } else {
    network.sendMoveTarget({ x: clamped.x, z: clamped.z });
  }
}

function issueStopCommand(): void {
  scene.setMoveDestination(null);
  if (offlineMode && localSim) {
    localSim.stopMove(LOCAL_PLAYER_ID);
  } else {
    network.sendStopMove();
  }
}

function issueAttackOrBuild(clientX: number, clientY: number): void {
  const ground = scene.screenToGround(clientX, clientY);
  if (!ground) return;

  const selectedBuild = hud.getSelectedBuild();
  if (selectedBuild) {
    if (offlineMode && localSim) {
      localSim.buildStructure(
        LOCAL_PLAYER_ID,
        selectedBuild.kind,
        selectedBuild.material,
        ground.x,
        ground.z
      );
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendBuild(selectedBuild.kind, selectedBuild.material, ground.x, ground.z);
    }
    return;
  }

  hud.markTutorialStep("attack");
  if (offlineMode && localSim) {
    localSim.performAttack(LOCAL_PLAYER_ID, ground.x, ground.z);
    flushLocalEvents(localSim.step(0.001));
  } else {
    network.sendAttack({ aimX: ground.x, aimZ: ground.z });
  }
}

function issueAbilityCommand(slot: AbilitySlot): void {
  const aimPoint = scene.screenToGround(lastPointerClientX, lastPointerClientY);
  if (offlineMode && localSim) {
    localSim.triggerAbility(LOCAL_PLAYER_ID, slot, aimPoint?.x, aimPoint?.z);
    flushLocalEvents(localSim.step(0.001));
  } else {
    network.sendAbility({ slot, aimX: aimPoint?.x, aimZ: aimPoint?.z });
  }
}

function issueInteract(): void {
  hud.markTutorialStep("interact");
  if (offlineMode && localSim) {
    localSim.interact(LOCAL_PLAYER_ID);
    flushLocalEvents(localSim.step(0.001));
  } else {
    network.sendInteract();
  }
}

const network = new GameNetwork({
  onConnected: (roomId) => {
    offlineMode = false;
    localSim = null;
    hud.setConnected(roomId);
  },
  onWorldSnapshot: (snapshot, sessionId) => {
    if (offlineMode) return;
    scene.applyViewerSnapshot(snapshot, sessionId);
    hud.update(snapshot, sessionId);
  },
  onCombatEvent: (event) => {
    if (offlineMode) return;
    handleCombatVisualEvent(event);
  },
  onToast: (text) => {
    if (offlineMode) return;
    hud.showToast(text);
  },
  onDawnSummary: (text) => {
    if (offlineMode) return;
    hud.showDawnSummary(text);
  },
  onDisconnected: (reason, endpoint) => {
    if (offlineMode) return;
    hud.setDisconnected(reason, endpoint);
  },
});

const hud = new ColdFrontHud(bindings, {
  onRetry: () => {
    offlineMode = false;
    hud.setConnecting();
    void network.connect();
  },
  onPlayOffline: () => startOfflinePreview(false),
  onAbilityClick: (slot) => issueAbilityCommand(slot),
  onInteract: () => issueInteract(),
  onCraft: (recipeId: string) => {
    if (offlineMode && localSim) {
      localSim.craft(LOCAL_PLAYER_ID, recipeId);
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendCraft(recipeId);
    }
  },
  onEat: (itemId: ItemId) => {
    if (offlineMode && localSim) {
      localSim.eatItem(LOCAL_PLAYER_ID, itemId);
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendEat(itemId);
    }
  },
  onEquip: (itemId: ItemId) => {
    if (offlineMode && localSim) {
      localSim.equipItem(LOCAL_PLAYER_ID, itemId);
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendEquip(itemId);
    }
  },
  onPlaceCampfire: () => {
    if (offlineMode && localSim) {
      localSim.placeCampfire(LOCAL_PLAYER_ID);
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendPlaceCampfire();
    }
  },
  onPitchWrap: () => {
    if (offlineMode && localSim) {
      localSim.pitchCarriedWrap(LOCAL_PLAYER_ID);
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendPitchWrap();
    }
  },
  onSelectBuild: (sel: { kind: StructureKind; material: BuildingMaterial } | null) => {
    const g = scene.screenToGround(lastPointerClientX, lastPointerClientY);
    scene.setBuildPreview(sel !== null, g, sel?.kind);
  },
  onMapNoteAdd: (x: number, z: number, text: string) => {
    if (offlineMode && localSim) {
      localSim.addMapNote(LOCAL_PLAYER_ID, x, z, text);
    } else {
      network.sendMapNoteAdd(x, z, text);
    }
  },
  onMapNoteDelete: (noteId: string) => {
    if (offlineMode && localSim) {
      localSim.deleteMapNote(LOCAL_PLAYER_ID, noteId);
    } else {
      network.sendMapNoteDelete(noteId);
    }
  },
  onPartyCreate: () => {
    if (offlineMode && localSim) {
      localSim.createParty(LOCAL_PLAYER_ID);
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendPartyCreate();
    }
  },
  onPartyJoin: (code: string) => {
    if (offlineMode && localSim) {
      localSim.joinPartyByCode(LOCAL_PLAYER_ID, code);
      flushLocalEvents(localSim.step(0.001));
    } else {
      network.sendPartyJoin(code);
    }
  },
  onPartyLeave: () => {
    if (offlineMode && localSim) {
      localSim.leaveParty(LOCAL_PLAYER_ID);
    } else {
      network.sendPartyLeave();
    }
  },
  onPartyPing: (x: number, z: number) => {
    if (offlineMode && localSim) {
      localSim.setPartyRallyPing(LOCAL_PLAYER_ID, x, z);
    } else {
      network.sendPartyPing(x, z);
    }
  },
});

// Suppress browser context menu on canvas for right-click click-to-move
canvas.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

canvas.addEventListener("pointerdown", (event) => {
  if (hud.isModalOpen()) return;
  lastPointerClientX = event.clientX;
  lastPointerClientY = event.clientY;

  if (event.button === 2) {
    event.preventDefault();
    rightMouseDown = true;
    issueMoveCommand(event.clientX, event.clientY, true);
  } else if (event.button === 0) {
    issueAttackOrBuild(event.clientX, event.clientY);
  }
});

window.addEventListener("pointermove", (event) => {
  lastPointerClientX = event.clientX;
  lastPointerClientY = event.clientY;
  if (rightMouseDown && !hud.isModalOpen()) {
    issueMoveCommand(event.clientX, event.clientY, false);
  }
  const sel = hud.getSelectedBuild();
  if (sel) {
    const g = scene.screenToGround(event.clientX, event.clientY);
    scene.setBuildPreview(true, g, sel.kind);
  }
});

window.addEventListener("pointerup", (event) => {
  if (event.button === 2) rightMouseDown = false;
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

  if (event.code === "Escape") {
    hud.closeModals();
    hud.closeBuildMenu();
    return;
  }

  const bound = bindings.resolveActionForKey(event.code);
  if (!bound) return;

  if (event.code === "Tab") event.preventDefault();

  if (bound.category === "ability" && bound.slot) {
    issueAbilityCommand(bound.slot);
  } else if (bound.action === "stop_move") {
    issueStopCommand();
  } else if (bound.action === "toggle_inventory") {
    hud.toggleInventory();
  } else if (bound.action === "toggle_build") {
    hud.toggleBuildMenu();
  } else if (bound.action === "toggle_map") {
    hud.toggleMapModal();
  } else if (bound.action === "interact") {
    issueInteract();
  }
});

let lastFrameTime = performance.now();
function frame(now: number): void {
  const dtSeconds = Math.min((now - lastFrameTime) / 1000, 0.1);
  lastFrameTime = now;

  if (rightMouseDown && !hud.isModalOpen()) {
    issueMoveCommand(lastPointerClientX, lastPointerClientY, false);
  }

  if (offlineMode && localSim) {
    const events = localSim.step(dtSeconds);
    flushLocalEvents(events);
    const snap = localSim.getViewerSnapshot(LOCAL_PLAYER_ID);
    const me = localSim.survivors.get(LOCAL_PLAYER_ID);
    if (me && !me.hasMoveTarget) {
      scene.setMoveDestination(null);
    }
    scene.applyViewerSnapshot(snap, LOCAL_PLAYER_ID);
    hud.update(snap, LOCAL_PLAYER_ID);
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

// [NET-01] Colyseus multiplayer client bridge supporting full Phase 1-4 actions & snapshots

import { Client, type Room } from "@colyseus/sdk";
import {
  ROOM_NAME,
  type AbilityMessage,
  type AttackMessage,
  type BuildingMaterial,
  type CombatVisualEvent,
  type ItemId,
  type JoinOptions,
  type MoveTargetMessage,
  type SnowCodePattern,
  type StructureKind,
  type ViewerStateSnapshot,
} from "@cold-front/shared";
import { getOrCreateGuestToken, getPreferredName, getServerUrl } from "./config";

export interface NetworkHandlers {
  onConnected: (roomId: string, sessionId: string, endpoint: string) => void;
  onWorldSnapshot: (snapshot: ViewerStateSnapshot, sessionId: string, roomId: string) => void;
  onCombatEvent: (event: CombatVisualEvent) => void;
  onToast: (text: string) => void;
  onDawnSummary: (text: string) => void;
  onDisconnected: (reason: string, endpoint: string) => void;
}

function formatConnectionError(error: unknown): string {
  if (typeof error === "string" && error.trim() && error !== "[object Object]") {
    return error.trim();
  }
  if (error instanceof Error) {
    const msg = error.message?.trim();
    if (msg && msg !== "[object Object]") {
      return msg;
    }
  }
  if (error && typeof error === "object") {
    const rec = error as Record<string, unknown>;
    const candidate = rec.message ?? rec.error ?? rec.statusText;
    if (typeof candidate === "string" && candidate.trim() && candidate !== "[object Object]") {
      return candidate.trim();
    }
    if (typeof rec.status === "number") {
      return `Could not reach the multiplayer server (HTTP ${rec.status}).`;
    }
  }
  return "Could not reach the multiplayer game server.";
}

export class GameNetwork {
  private room: Room | null = null;
  private endpoint = getServerUrl();

  constructor(private readonly handlers: NetworkHandlers) {}

  getEndpoint(): string {
    return this.endpoint;
  }

  async connect(explicitEndpoint?: string): Promise<void> {
    this.endpoint = explicitEndpoint ?? getServerUrl();
    if (this.room) {
      const previousRoom = this.room;
      this.room = null;
      await previousRoom.leave().catch(() => {});
    }

    const joinOptions: JoinOptions = {
      guestToken: getOrCreateGuestToken(),
      name: getPreferredName(),
    };

    try {
      const client = new Client(this.endpoint);
      const room = await client.joinOrCreate(ROOM_NAME, joinOptions);
      this.room = room;

      this.handlers.onConnected(room.roomId, room.sessionId, this.endpoint);

      room.onMessage("worldSnapshot", (payload: ViewerStateSnapshot) => {
        if (this.room !== room) return;
        this.handlers.onWorldSnapshot(payload, room.sessionId, room.roomId);
      });

      room.onMessage("combatEvent", (payload: CombatVisualEvent) => {
        if (this.room !== room) return;
        this.handlers.onCombatEvent(payload);
      });

      room.onMessage("toast", (payload: { text?: string }) => {
        if (this.room !== room || !payload?.text) return;
        this.handlers.onToast(payload.text);
      });

      room.onMessage("dawnSummary", (payload: { text?: string }) => {
        if (this.room !== room || !payload?.text) return;
        this.handlers.onDawnSummary(payload.text);
      });

      room.onLeave((code) => {
        if (this.room !== room) return;
        this.room = null;
        this.handlers.onDisconnected(
          `Disconnected from server (close code ${code}).`,
          this.endpoint
        );
      });

      room.onError((code, message) => {
        if (this.room !== room) return;
        this.handlers.onDisconnected(
          `Server room error (${code}): ${message ?? "Unknown error"}`,
          this.endpoint
        );
      });
    } catch (error) {
      this.handlers.onDisconnected(formatConnectionError(error), this.endpoint);
    }
  }

  sendMoveTarget(target: MoveTargetMessage): void {
    this.room?.send("moveTarget", target);
  }

  sendStopMove(): void {
    this.room?.send("stopMove");
  }

  sendAttack(attack: AttackMessage): void {
    this.room?.send("attack", attack);
  }

  sendAbility(ability: AbilityMessage): void {
    this.room?.send("ability", ability);
  }

  sendInteract(): void {
    this.room?.send("interact");
  }

  sendCraft(recipeId: string): void {
    this.room?.send("craft", { recipeId });
  }

  sendEat(itemId: ItemId): void {
    this.room?.send("eat", { itemId });
  }

  sendEquip(itemId: ItemId): void {
    this.room?.send("equip", { itemId });
  }

  sendPlaceCampfire(): void {
    this.room?.send("placeCampfire");
  }

  sendPitchWrap(): void {
    this.room?.send("pitchWrap");
  }

  sendBuild(
    kind: StructureKind,
    material: BuildingMaterial,
    x: number,
    z: number,
    snowCodePattern?: SnowCodePattern
  ): void {
    this.room?.send("build", { kind, material, x, z, snowCodePattern });
  }

  sendMapNoteAdd(x: number, z: number, text: string): void {
    this.room?.send("mapNoteAdd", { x, z, text });
  }

  sendMapNoteDelete(noteId: string): void {
    this.room?.send("mapNoteDelete", { noteId });
  }

  sendPartyCreate(): void {
    this.room?.send("partyCreate");
  }

  sendPartyJoin(code: string): void {
    this.room?.send("partyJoin", { code });
  }

  sendPartyLeave(): void {
    this.room?.send("partyLeave");
  }

  sendPartyPing(x: number, z: number): void {
    this.room?.send("partyPing", { x, z });
  }
}

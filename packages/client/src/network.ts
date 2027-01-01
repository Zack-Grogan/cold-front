import { Client, type Room } from "@colyseus/sdk";
import {
  HEALTH_MAX,
  ROOM_NAME,
  type AbilityMessage,
  type AttackMessage,
  type CombatVisualEvent,
  type FireSource,
  type JoinOptions,
  type MoveTargetMessage,
  type PlayerSnapshot,
} from "@cold-front/shared";
import { getOrCreateGuestToken, getPreferredName, getServerUrl } from "./config";

export interface WorldSnapshot {
  roomId: string;
  sessionId: string;
  worldSize: number;
  players: PlayerSnapshot[];
  fires: FireSource[];
}

interface RawPlayerState {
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

interface RawFireState {
  id: string;
  x: number;
  z: number;
  warmRadius: number;
}

interface RawRoomState {
  worldSize: number;
  players: { forEach: (cb: (value: RawPlayerState, key: string) => void) => void };
  fires: Iterable<RawFireState>;
}

export interface NetworkHandlers {
  onConnected: (roomId: string, sessionId: string, endpoint: string) => void;
  onState: (snapshot: WorldSnapshot) => void;
  onCombatEvent: (event: CombatVisualEvent) => void;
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
  private room: Room<RawRoomState> | null = null;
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
      const room = await client.joinOrCreate<RawRoomState>(ROOM_NAME, joinOptions);
      this.room = room;

      this.handlers.onConnected(room.roomId, room.sessionId, this.endpoint);

      room.onStateChange((state) => {
        if (this.room !== room) return;
        this.handlers.onState(this.extractSnapshot(room, state));
      });

      room.onMessage("combatEvent", (payload: CombatVisualEvent) => {
        if (this.room !== room) return;
        this.handlers.onCombatEvent(payload);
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
    if (!this.room) return;
    this.room.send("moveTarget", target);
  }

  sendStopMove(): void {
    if (!this.room) return;
    this.room.send("stopMove");
  }

  sendAttack(attack: AttackMessage): void {
    if (!this.room) return;
    this.room.send("attack", attack);
  }

  sendAbility(ability: AbilityMessage): void {
    if (!this.room) return;
    this.room.send("ability", ability);
  }

  private extractSnapshot(
    room: Room<RawRoomState>,
    state: RawRoomState
  ): WorldSnapshot {
    const players: PlayerSnapshot[] = [];
    if (state.players && typeof state.players.forEach === "function") {
      state.players.forEach((p, key) => {
        players.push({
          id: p.id || key,
          name: p.name,
          color: p.color,
          x: p.x,
          z: p.z,
          rotationY: p.rotationY,
          heat: p.heat,
          nearFire: p.nearFire,
          isFrozen: p.isFrozen,
          hp: p.hp ?? HEALTH_MAX,
          maxHp: p.maxHp ?? HEALTH_MAX,
          hasMoveTarget: Boolean(p.hasMoveTarget),
          moveTargetX: p.moveTargetX ?? p.x,
          moveTargetZ: p.moveTargetZ ?? p.z,
          attackCooldown: p.attackCooldown ?? 0,
          qCooldown: p.qCooldown ?? 0,
          wCooldown: p.wCooldown ?? 0,
          eCooldown: p.eCooldown ?? 0,
          rCooldown: p.rCooldown ?? 0,
          sprintRemaining: p.sprintRemaining ?? 0,
          wrapRemaining: p.wrapRemaining ?? 0,
        });
      });
    }

    const fires: FireSource[] = [];
    if (state.fires) {
      for (const f of state.fires) {
        fires.push({
          id: f.id,
          x: f.x,
          z: f.z,
          warmRadius: f.warmRadius,
        });
      }
    }

    return {
      roomId: room.roomId,
      sessionId: room.sessionId,
      worldSize: state.worldSize || 80,
      players,
      fires,
    };
  }
}

import { Room, type Client } from "colyseus";
import {
  FIRE_DEFAULT_WARM_RADIUS,
  HEAT_START,
  PLAYER_COLORS,
  TICK_INTERVAL_MS,
  WORLD_HALF_SIZE,
  normalizeMoveInput,
  stepBodyHeat,
  stepPlayerMovement,
  type FireSource,
  type JoinOptions,
  type MoveInput,
} from "@cold-front/shared";
import { ColdFrontState, FireState, PlayerState } from "../schema/ColdFrontState.js";

const SPAWN_RING_RADIUS = 6.5;

function sanitizeName(rawName: unknown, fallbackSuffix: string): string {
  if (typeof rawName === "string") {
    const cleaned = rawName.trim().replace(/[^a-zA-Z0-9 _-]/g, "").slice(0, 18);
    if (cleaned.length > 0) return cleaned;
  }
  return `Survivor-${fallbackSuffix}`;
}

export class ColdFrontRoom extends Room<{ state: ColdFrontState }> {
  maxClients = 32;

  private playerInputs = new Map<string, MoveInput>();
  private joinCounter = 0;

  onCreate(): void {
    this.setState(new ColdFrontState());

    const centralFire = new FireState();
    centralFire.id = "campfire-center";
    centralFire.x = 0;
    centralFire.z = 0;
    centralFire.warmRadius = FIRE_DEFAULT_WARM_RADIUS;
    this.state.fires.push(centralFire);

    this.onMessage("input", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const payload = message as Partial<MoveInput>;
      const normalized = normalizeMoveInput({
        dx: Number(payload.dx ?? 0),
        dz: Number(payload.dz ?? 0),
      });
      this.playerInputs.set(client.sessionId, normalized);
    });

    this.setSimulationInterval((deltaTimeMs) => {
      this.stepSimulation(deltaTimeMs);
    }, TICK_INTERVAL_MS);
  }

  onJoin(client: Client, options?: JoinOptions): void {
    const index = this.joinCounter++;
    const angle = (index * 2.39996) % (Math.PI * 2);
    const spawnX = Math.cos(angle) * SPAWN_RING_RADIUS;
    const spawnZ = Math.sin(angle) * SPAWN_RING_RADIUS;

    const player = new PlayerState();
    player.id = client.sessionId;
    player.name = sanitizeName(options?.name, client.sessionId.slice(0, 4).toUpperCase());
    player.color = PLAYER_COLORS[index % PLAYER_COLORS.length] ?? "#2e86de";
    player.x = spawnX;
    player.z = spawnZ;
    player.rotationY = Math.atan2(-spawnX, -spawnZ);
    player.heat = HEAT_START;
    player.nearFire = false;
    player.isFrozen = false;

    this.state.players.set(client.sessionId, player);
    this.playerInputs.set(client.sessionId, { dx: 0, dz: 0 });
  }

  onLeave(client: Client): void {
    this.state.players.delete(client.sessionId);
    this.playerInputs.delete(client.sessionId);
  }

  private stepSimulation(deltaTimeMs: number): void {
    const dtSeconds = Math.min(deltaTimeMs / 1000, 0.25);

    const fires: FireSource[] = [];
    for (const fire of this.state.fires) {
      fires.push({
        id: fire.id,
        x: fire.x,
        z: fire.z,
        warmRadius: fire.warmRadius,
      });
    }

    this.state.players.forEach((player, sessionId) => {
      const input = this.playerInputs.get(sessionId) ?? { dx: 0, dz: 0 };
      const moved = stepPlayerMovement(
        { x: player.x, z: player.z },
        input,
        dtSeconds,
        undefined,
        WORLD_HALF_SIZE
      );

      player.x = moved.x;
      player.z = moved.z;
      if (moved.rotationY !== null) {
        player.rotationY = moved.rotationY;
      }

      const heatStep = stepBodyHeat(
        player.heat,
        { x: player.x, z: player.z },
        fires,
        dtSeconds
      );

      player.heat = heatStep.heat;
      player.nearFire = heatStep.nearFire;
      player.isFrozen = heatStep.isFrozen;
    });
  }
}

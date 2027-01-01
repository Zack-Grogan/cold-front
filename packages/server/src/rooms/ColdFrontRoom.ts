import { Room, type Client } from "colyseus";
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
  TICK_INTERVAL_MS,
  WORLD_HALF_SIZE,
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
  type AbilityMessage,
  type AttackMessage,
  type CombatTarget,
  type CombatVisualEvent,
  type FireSource,
  type JoinOptions,
  type MoveTargetMessage,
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

  private joinCounter = 0;

  onCreate(): void {
    this.setState(new ColdFrontState());

    const centralFire = new FireState();
    centralFire.id = "campfire-center";
    centralFire.x = 0;
    centralFire.z = 0;
    centralFire.warmRadius = FIRE_DEFAULT_WARM_RADIUS;
    this.state.fires.push(centralFire);

    this.onMessage("moveTarget", (client, message: unknown) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !message || typeof message !== "object") return;
      const payload = message as Partial<MoveTargetMessage>;
      const rawX = Number(payload.x);
      const rawZ = Number(payload.z);
      if (!Number.isFinite(rawX) || !Number.isFinite(rawZ)) return;

      const clamped = clampWorldPosition({ x: rawX, z: rawZ }, WORLD_HALF_SIZE);
      player.moveTargetX = clamped.x;
      player.moveTargetZ = clamped.z;
      player.hasMoveTarget = true;
    });

    this.onMessage("stopMove", (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      player.hasMoveTarget = false;
    });

    this.onMessage("attack", (client, message: unknown) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !isCooldownReady(player.attackCooldown)) return;

      const payload = (message && typeof message === "object"
        ? message
        : {}) as Partial<AttackMessage>;
      const aimX = Number.isFinite(Number(payload.aimX))
        ? Number(payload.aimX)
        : player.x + Math.sin(player.rotationY);
      const aimZ = Number.isFinite(Number(payload.aimZ))
        ? Number(payload.aimZ)
        : player.z + Math.cos(player.rotationY);

      const aimAngle = computeAimAngle(
        { x: player.x, z: player.z },
        { x: aimX, z: aimZ },
        player.rotationY
      );
      player.rotationY = aimAngle;
      player.attackCooldown = MELEE_COOLDOWN_SEC;

      this.emitCombatEvent({
        kind: "swing",
        actorId: client.sessionId,
        x: player.x,
        z: player.z,
        angle: aimAngle,
      });

      const targets = this.collectOtherTargets(client.sessionId);
      const hits = evaluateMeleeArc(
        { x: player.x, z: player.z },
        aimAngle,
        targets,
        { range: MELEE_RANGE, arcRad: MELEE_ARC_RAD }
      );

      for (const hit of hits) {
        const victim = this.state.players.get(hit.targetId);
        if (!victim) continue;
        const dmg = applyDamage(victim.hp, MELEE_DAMAGE, victim.maxHp);
        victim.hp = dmg.hp;

        this.emitCombatEvent({
          kind: "hit",
          actorId: client.sessionId,
          targetId: hit.targetId,
          x: victim.x,
          z: victim.z,
          amount: MELEE_DAMAGE,
        });

        if (dmg.defeated) {
          this.respawnPlayer(victim);
        }
      }
    });

    this.onMessage("ability", (client, message: unknown) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !message || typeof message !== "object") return;
      const payload = message as Partial<AbilityMessage>;
      const slot = payload.slot;

      if (slot === "Q" && isCooldownReady(player.qCooldown)) {
        const aimX = Number.isFinite(Number(payload.aimX))
          ? Number(payload.aimX)
          : player.x + Math.sin(player.rotationY);
        const aimZ = Number.isFinite(Number(payload.aimZ))
          ? Number(payload.aimZ)
          : player.z + Math.cos(player.rotationY);
        const aimAngle = computeAimAngle(
          { x: player.x, z: player.z },
          { x: aimX, z: aimZ },
          player.rotationY
        );
        player.rotationY = aimAngle;
        player.qCooldown = ABILITY_Q_COOLDOWN_SEC;

        this.emitCombatEvent({
          kind: "shove",
          actorId: client.sessionId,
          x: player.x,
          z: player.z,
          angle: aimAngle,
        });

        const hits = evaluateMeleeArc(
          { x: player.x, z: player.z },
          aimAngle,
          this.collectOtherTargets(client.sessionId),
          { range: ABILITY_Q_RANGE, arcRad: ABILITY_Q_ARC_RAD }
        );

        for (const hit of hits) {
          const victim = this.state.players.get(hit.targetId);
          if (!victim) continue;
          const pushed = computeKnockbackPosition(
            { x: player.x, z: player.z },
            { x: victim.x, z: victim.z },
            ABILITY_Q_KNOCKBACK,
            aimAngle,
            WORLD_HALF_SIZE
          );
          victim.x = pushed.x;
          victim.z = pushed.z;
          victim.hasMoveTarget = false;
        }
      } else if (slot === "W" && isCooldownReady(player.wCooldown)) {
        player.wCooldown = ABILITY_W_COOLDOWN_SEC;
        player.sprintRemaining = ABILITY_W_DURATION_SEC;
      } else if (slot === "E" && isCooldownReady(player.eCooldown)) {
        player.eCooldown = ABILITY_E_COOLDOWN_SEC;
        player.wrapRemaining = ABILITY_E_DURATION_SEC;
      } else if (slot === "R" && isCooldownReady(player.rCooldown)) {
        player.rCooldown = ABILITY_R_COOLDOWN_SEC;
        player.heat = clamp(player.heat + ABILITY_R_HEAT_BURST, 0, HEAT_MAX);
        this.emitCombatEvent({
          kind: "kindle",
          actorId: client.sessionId,
          x: player.x,
          z: player.z,
          amount: ABILITY_R_HEAT_BURST,
        });
      }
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
    player.hp = HEALTH_MAX;
    player.maxHp = HEALTH_MAX;
    player.hasMoveTarget = false;
    player.moveTargetX = spawnX;
    player.moveTargetZ = spawnZ;

    this.state.players.set(client.sessionId, player);
  }

  onLeave(client: Client): void {
    this.state.players.delete(client.sessionId);
  }

  private collectOtherTargets(excludeId: string): CombatTarget[] {
    const targets: CombatTarget[] = [];
    this.state.players.forEach((other, sessionId) => {
      if (sessionId === excludeId) return;
      targets.push({ id: sessionId, x: other.x, z: other.z });
    });
    return targets;
  }

  private respawnPlayer(player: PlayerState): void {
    const angle = (this.joinCounter++ * 2.39996) % (Math.PI * 2);
    player.x = Math.cos(angle) * SPAWN_RING_RADIUS;
    player.z = Math.sin(angle) * SPAWN_RING_RADIUS;
    player.rotationY = Math.atan2(-player.x, -player.z);
    player.hp = player.maxHp;
    player.heat = HEAT_START;
    player.hasMoveTarget = false;
    player.moveTargetX = player.x;
    player.moveTargetZ = player.z;
  }

  private emitCombatEvent(event: CombatVisualEvent): void {
    this.broadcast("combatEvent", event);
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

    this.state.players.forEach((player) => {
      player.attackCooldown = tickCooldown(player.attackCooldown, dtSeconds);
      player.qCooldown = tickCooldown(player.qCooldown, dtSeconds);
      player.wCooldown = tickCooldown(player.wCooldown, dtSeconds);
      player.eCooldown = tickCooldown(player.eCooldown, dtSeconds);
      player.rCooldown = tickCooldown(player.rCooldown, dtSeconds);
      player.sprintRemaining = tickCooldown(player.sprintRemaining, dtSeconds);
      player.wrapRemaining = tickCooldown(player.wrapRemaining, dtSeconds);

      const moveSpeed =
        PLAYER_SPEED * (player.sprintRemaining > 0 ? ABILITY_W_SPEED_MULTIPLIER : 1);

      if (player.hasMoveTarget) {
        const moved = stepMoveTowardTarget(
          { x: player.x, z: player.z },
          { x: player.moveTargetX, z: player.moveTargetZ },
          dtSeconds,
          moveSpeed,
          WORLD_HALF_SIZE
        );
        player.x = moved.x;
        player.z = moved.z;
        if (moved.rotationY !== null) {
          player.rotationY = moved.rotationY;
        }
        if (moved.arrived) {
          player.hasMoveTarget = false;
        }
      }

      const heatStep = stepBodyHeat(
        player.heat,
        { x: player.x, z: player.z },
        fires,
        dtSeconds,
        {
          drainMultiplier:
            player.wrapRemaining > 0 ? ABILITY_E_DRAIN_MULTIPLIER : 1.0,
        }
      );

      player.heat = heatStep.heat;
      player.nearFire = heatStep.nearFire;
      player.isFrozen = heatStep.isFrozen;
    });
  }
}

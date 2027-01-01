// [NET-01] Colyseus authoritative shard room (32 max clients, 20 Hz simulation tick)
// [NET-02] Periodic JSON snapshot persistence & restart recovery
// [ACC-01] Zero-login guest token play

import path from "node:path";
import { Room, type Client } from "colyseus";
import {
  ColdFrontSimulation,
  PLAYER_COLORS,
  TICK_INTERVAL_MS,
  type AbilityMessage,
  type AttackMessage,
  type BuildingMaterial,
  type ItemId,
  type JoinOptions,
  type MoveTargetMessage,
  type SnowCodePattern,
  type StructureKind,
  type WorldSnapshotData,
} from "@cold-front/shared";
import { ColdFrontState, FireState, PlayerState } from "../schema/ColdFrontState.js";
import {
  DEFAULT_SNAPSHOT_INTERVAL_MS,
  ShardSnapshotStore,
} from "../persistence.js";

function sanitizeName(rawName: unknown, fallbackSuffix: string): string {
  if (typeof rawName === "string") {
    const cleaned = rawName.trim().replace(/[^a-zA-Z0-9 _-]/g, "").slice(0, 18);
    if (cleaned.length > 0) return cleaned;
  }
  return `Survivor-${fallbackSuffix}`;
}

export class ColdFrontRoom extends Room<{ state: ColdFrontState }> {
  maxClients = 32;

  private sim!: ColdFrontSimulation;
  private snapshotStore!: ShardSnapshotStore;
  private joinCounter = 0;
  private tickCount = 0;
  private lastPersistAtMs = Date.now();
  private playerColors = new Map<string, string>();

  onCreate(): void {
    this.setState(new ColdFrontState());

    const snapshotPath =
      process.env.COLD_FRONT_SNAPSHOT_PATH ??
      path.resolve(process.cwd(), "data/shard-snapshot.json");
    this.snapshotStore = new ShardSnapshotStore({ filePath: snapshotPath });

    const saved = this.snapshotStore.load<WorldSnapshotData>();
    this.sim = new ColdFrontSimulation({
      seed: saved?.seed ?? 20270101,
      minTotalSurvivors: 12,
    });
    if (saved) {
      this.sim.importPersistenceSnapshot(saved);
    }

    this.syncSchemaState();

    // ---- Movement & Combat [CTL-01..03] ----
    this.onMessage("moveTarget", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const payload = message as Partial<MoveTargetMessage>;
      this.sim.setMoveTarget(client.sessionId, Number(payload.x), Number(payload.z));
    });

    this.onMessage("stopMove", (client) => {
      this.sim.stopMove(client.sessionId);
    });

    this.onMessage("attack", (client, message: unknown) => {
      const payload = (message && typeof message === "object"
        ? message
        : {}) as Partial<AttackMessage>;
      const survivor = this.sim.survivors.get(client.sessionId);
      if (!survivor) return;
      const aimX = Number.isFinite(Number(payload.aimX))
        ? Number(payload.aimX)
        : survivor.x + Math.sin(survivor.facing);
      const aimZ = Number.isFinite(Number(payload.aimZ))
        ? Number(payload.aimZ)
        : survivor.z + Math.cos(survivor.facing);
      this.sim.performAttack(client.sessionId, aimX, aimZ);
    });

    this.onMessage("ability", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const payload = message as Partial<AbilityMessage>;
      if (
        payload.slot === "Q" ||
        payload.slot === "W" ||
        payload.slot === "E" ||
        payload.slot === "R"
      ) {
        this.sim.triggerAbility(
          client.sessionId,
          payload.slot,
          typeof payload.aimX === "number" ? payload.aimX : undefined,
          typeof payload.aimZ === "number" ? payload.aimZ : undefined
        );
      }
    });

    // ---- Survival, Inventory, Crafting & Building [SYS-INV-01, BLD-01..08] ----
    this.onMessage("interact", (client) => {
      this.sim.interact(client.sessionId);
    });

    this.onMessage("craft", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const recipeId = String((message as { recipeId?: unknown }).recipeId ?? "");
      this.sim.craft(client.sessionId, recipeId);
    });

    this.onMessage("eat", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const itemId = String((message as { itemId?: unknown }).itemId ?? "") as ItemId;
      this.sim.eatItem(client.sessionId, itemId);
    });

    this.onMessage("equip", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const itemId = String((message as { itemId?: unknown }).itemId ?? "") as ItemId;
      this.sim.equipItem(client.sessionId, itemId);
    });

    this.onMessage("placeCampfire", (client) => {
      this.sim.placeCampfire(client.sessionId);
    });

    this.onMessage("pitchWrap", (client) => {
      this.sim.pitchCarriedWrap(client.sessionId);
    });

    this.onMessage("build", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const m = message as {
        kind?: StructureKind;
        material?: BuildingMaterial;
        x?: number;
        z?: number;
        snowCodePattern?: SnowCodePattern;
      };
      if (!m.kind || !m.material) return;
      this.sim.buildStructure(
        client.sessionId,
        m.kind,
        m.material,
        Number(m.x ?? 0),
        Number(m.z ?? 0),
        m.snowCodePattern
      );
    });

    // ---- Valley Map Notes [SYS-MAP-01] & Parties [PTY-01] ----
    this.onMessage("mapNoteAdd", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const m = message as { x?: number; z?: number; text?: string };
      this.sim.addMapNote(
        client.sessionId,
        Number(m.x ?? 0),
        Number(m.z ?? 0),
        String(m.text ?? "")
      );
    });

    this.onMessage("mapNoteDelete", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const noteId = String((message as { noteId?: unknown }).noteId ?? "");
      this.sim.deleteMapNote(client.sessionId, noteId);
    });

    this.onMessage("partyCreate", (client) => {
      this.sim.createParty(client.sessionId);
    });

    this.onMessage("partyJoin", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const code = String((message as { code?: unknown }).code ?? "");
      this.sim.joinPartyByCode(client.sessionId, code);
    });

    this.onMessage("partyLeave", (client) => {
      this.sim.leaveParty(client.sessionId);
    });

    this.onMessage("partyPing", (client, message: unknown) => {
      if (!message || typeof message !== "object") return;
      const m = message as { x?: number; z?: number };
      this.sim.setPartyRallyPing(client.sessionId, Number(m.x ?? 0), Number(m.z ?? 0));
    });

    this.setSimulationInterval((deltaTimeMs) => {
      this.stepSimulation(deltaTimeMs);
    }, TICK_INTERVAL_MS);
  }

  onJoin(client: Client, options?: JoinOptions): void {
    const index = this.joinCounter++;
    const name = sanitizeName(
      options?.name,
      client.sessionId.slice(0, 4).toUpperCase()
    );
    const color = PLAYER_COLORS[index % PLAYER_COLORS.length] ?? "#2e86de";
    this.playerColors.set(client.sessionId, color);

    this.sim.addHumanSurvivor(client.sessionId, name, false);
    this.syncSchemaState();
    client.send("worldSnapshot", this.sim.getViewerSnapshot(client.sessionId));
  }

  onLeave(client: Client): void {
    this.sim.removeHumanSurvivor(client.sessionId);
    this.playerColors.delete(client.sessionId);
    this.syncSchemaState();
  }

  onDispose(): void {
    try {
      this.snapshotStore.save(this.sim.exportPersistenceSnapshot());
    } catch (err) {
      console.error("[cold-front] Failed to persist shard snapshot on dispose:", err);
    }
  }

  private stepSimulation(deltaTimeMs: number): void {
    const dtSeconds = Math.min(deltaTimeMs / 1000, 0.25);
    const events = this.sim.step(dtSeconds);

    for (const ev of events) {
      if (ev.type === "combat" && ev.combat) {
        this.broadcast("combatEvent", ev.combat);
      } else if (ev.type === "toast" && ev.text) {
        if (ev.targetPlayerId) {
          const targetClient = this.clients.find(
            (c) => c.sessionId === ev.targetPlayerId
          );
          targetClient?.send("toast", { text: ev.text });
        } else {
          this.broadcast("toast", { text: ev.text });
        }
      } else if (ev.type === "dawn" && ev.text) {
        this.broadcast("dawnSummary", { text: ev.text });
      }
    }

    this.syncSchemaState();

    // Broadcast rich viewer snapshot at 10 Hz (every 2nd tick)
    this.tickCount++;
    if (this.tickCount % 2 === 0) {
      for (const client of this.clients) {
        client.send("worldSnapshot", this.sim.getViewerSnapshot(client.sessionId));
      }
    }

    // Periodic atomic JSON snapshot save [NET-02]
    const now = Date.now();
    if (now - this.lastPersistAtMs >= DEFAULT_SNAPSHOT_INTERVAL_MS) {
      this.lastPersistAtMs = now;
      try {
        this.snapshotStore.save(this.sim.exportPersistenceSnapshot());
      } catch (err) {
        console.error("[cold-front] Failed periodic snapshot save:", err);
      }
    }
  }

  private syncSchemaState(): void {
    // Sync campfires into Colyseus schema
    this.state.fires.clear();
    for (const f of this.sim.fires) {
      const fs = new FireState();
      fs.id = f.id;
      fs.x = f.x;
      fs.z = f.z;
      fs.warmRadius = f.warmRadius;
      this.state.fires.push(fs);
    }

    // Sync players + bots into Colyseus schema
    const activeIds = new Set<string>();
    let idx = 0;
    for (const s of this.sim.survivors.values()) {
      activeIds.add(s.id);
      let ps = this.state.players.get(s.id);
      if (!ps) {
        ps = new PlayerState();
        ps.id = s.id;
        ps.name = s.name;
        ps.color =
          this.playerColors.get(s.id) ??
          PLAYER_COLORS[idx % PLAYER_COLORS.length] ??
          "#2e86de";
        this.state.players.set(s.id, ps);
      }
      ps.x = s.x;
      ps.z = s.z;
      ps.rotationY = s.facing;
      ps.heat = s.heat;
      ps.nearFire = s.nearFire;
      ps.isFrozen = s.heat <= 0;
      ps.hp = s.health;
      ps.maxHp = 100;
      ps.hasMoveTarget = s.hasMoveTarget;
      ps.moveTargetX = s.targetX;
      ps.moveTargetZ = s.targetZ;
      ps.attackCooldown = s.attackCooldown;
      ps.qCooldown = s.qCooldown;
      ps.wCooldown = s.wCooldown;
      ps.eCooldown = s.eCooldown;
      ps.rCooldown = s.rCooldown;
      ps.sprintRemaining = s.sprintRemaining;
      ps.wrapRemaining = s.wrapActive ? 5 : 0;
      idx++;
    }

    for (const existingId of Array.from(this.state.players.keys())) {
      if (!activeIds.has(existingId)) {
        this.state.players.delete(existingId);
      }
    }
  }
}

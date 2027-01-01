import type {
  AbilitySlot,
  ActionBinding,
  ActionBindingRegistry,
} from "@cold-front/shared";
import type { WorldSnapshot } from "./network";

interface AbilitySlotElements {
  button: HTMLButtonElement;
  keyEl: HTMLSpanElement;
  cdMaskEl: HTMLDivElement;
  cdTextEl: HTMLSpanElement;
  cooldownMax: number;
}

interface FloatingItem {
  el: HTMLDivElement;
  worldX: number;
  worldY: number;
  worldZ: number;
  age: number;
  duration: number;
}

export class ColdFrontHud {
  private readonly badgeEl = document.getElementById("connection-badge")!;
  private readonly shardInfoEl = document.getElementById("shard-info")!;
  private readonly playerCountEl = document.getElementById("player-count")!;
  private readonly playerListEl = document.getElementById("player-list")!;
  private readonly actionBarEl = document.getElementById("action-bar")!;
  private readonly hpValueEl = document.getElementById("hp-value")!;
  private readonly hpFillEl = document.getElementById("hp-fill")!;
  private readonly heatStatusEl = document.getElementById("heat-status")!;
  private readonly heatValueEl = document.getElementById("heat-value")!;
  private readonly heatFillEl = document.getElementById("heat-fill")!;
  private readonly toastEl = document.getElementById("toast-banner")!;
  private readonly floatingLayerEl = document.getElementById("floating-text-layer")!;
  private readonly errorOverlayEl = document.getElementById("error-overlay")!;
  private readonly errorMessageEl = document.getElementById("error-message")!;
  private readonly errorEndpointEl = document.getElementById("error-endpoint")!;
  private readonly retryBtnEl = document.getElementById("retry-btn")!;
  private readonly offlineBtnEl = document.getElementById("offline-btn")!;

  private readonly abilitySlots = new Map<AbilitySlot, AbilitySlotElements>();
  private readonly floatingItems: FloatingItem[] = [];
  private toastTimer: number | null = null;

  constructor(
    private readonly bindings: ActionBindingRegistry,
    onRetry: () => void,
    onPlayOffline: () => void,
    onAbilityClick: (slot: AbilitySlot) => void
  ) {
    this.retryBtnEl.addEventListener("click", onRetry);
    this.offlineBtnEl.addEventListener("click", onPlayOffline);
    this.renderActionBar(onAbilityClick);
  }

  private renderActionBar(onAbilityClick: (slot: AbilitySlot) => void): void {
    this.actionBarEl.innerHTML = "";
    this.abilitySlots.clear();

    const slots: ActionBinding[] = this.bindings.getAbilitySlots();
    for (const binding of slots) {
      if (!binding.slot) continue;
      const slot = binding.slot;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "ability-slot";
      button.title = `${binding.label} — ${binding.description}`;
      button.addEventListener("click", (e) => {
        e.stopPropagation();
        onAbilityClick(slot);
      });

      const keyEl = document.createElement("span");
      keyEl.className = "ability-key";
      keyEl.textContent = this.bindings.getPrimaryKeyLabel(binding.action);

      const nameEl = document.createElement("span");
      nameEl.className = "ability-name";
      nameEl.textContent = binding.shortLabel;

      const cdMaskEl = document.createElement("div");
      cdMaskEl.className = "ability-cd-mask";

      const cdTextEl = document.createElement("span");
      cdTextEl.className = "ability-cd-text";

      button.append(keyEl, nameEl, cdMaskEl, cdTextEl);
      this.actionBarEl.append(button);

      this.abilitySlots.set(slot, {
        button,
        keyEl,
        cdMaskEl,
        cdTextEl,
        cooldownMax: binding.cooldownSec ?? 1,
      });
    }
  }

  refreshKeyLabels(): void {
    for (const binding of this.bindings.getAbilitySlots()) {
      if (!binding.slot) continue;
      const slotEls = this.abilitySlots.get(binding.slot);
      if (slotEls) {
        slotEls.keyEl.textContent = this.bindings.getPrimaryKeyLabel(binding.action);
      }
    }
  }

  showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove("hidden");
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add("hidden");
      this.toastTimer = null;
    }, 2200);
  }

  spawnFloatingText(
    text: string,
    variant: "hit" | "heat" | "shove",
    worldX: number,
    worldZ: number
  ): void {
    const el = document.createElement("div");
    el.className = `floating-text floating-${variant}`;
    el.textContent = text;
    this.floatingLayerEl.append(el);

    this.floatingItems.push({
      el,
      worldX,
      worldY: 2.1,
      worldZ,
      age: 0,
      duration: 0.9,
    });
  }

  updateFloatingText(
    dtSeconds: number,
    project: (x: number, y: number, z: number) => { x: number; y: number } | null
  ): void {
    for (let i = this.floatingItems.length - 1; i >= 0; i--) {
      const item = this.floatingItems[i];
      item.age += dtSeconds;
      const t = item.age / item.duration;
      if (t >= 1) {
        item.el.remove();
        this.floatingItems.splice(i, 1);
        continue;
      }

      const projected = project(item.worldX, item.worldY + t * 1.1, item.worldZ);
      if (!projected) {
        item.el.style.opacity = "0";
        continue;
      }
      item.el.style.left = `${projected.x}px`;
      item.el.style.top = `${projected.y}px`;
      item.el.style.opacity = String(Math.max(0, 1 - t * t));
    }
  }

  setConnecting(): void {
    this.badgeEl.textContent = "Connecting...";
    this.badgeEl.className = "badge badge-connecting";
    this.errorOverlayEl.classList.add("hidden");
  }

  setConnected(roomId: string): void {
    this.badgeEl.textContent = "Connected";
    this.badgeEl.className = "badge badge-connected";
    this.shardInfoEl.textContent = `Guest mode · Shard ${roomId}`;
    this.errorOverlayEl.classList.add("hidden");
  }

  setOfflineSolo(isStaticPreview = false): void {
    this.badgeEl.textContent = isStaticPreview ? "Local Preview" : "Solo Offline";
    this.badgeEl.className = "badge badge-connecting";
    this.shardInfoEl.textContent = isStaticPreview
      ? "Playable local sim + 2 bots · Pass ?server=wss://... for multiplayer"
      : "Local solo preview · No server connected";
    this.errorOverlayEl.classList.add("hidden");
  }

  setDisconnected(reason: string, endpoint: string): void {
    this.badgeEl.textContent = "Offline";
    this.badgeEl.className = "badge badge-offline";
    this.errorMessageEl.textContent = reason;
    this.errorEndpointEl.textContent = `Server endpoint: ${endpoint}`;
    this.errorOverlayEl.classList.remove("hidden");
  }

  update(snapshot: WorldSnapshot): void {
    this.playerCountEl.textContent = String(snapshot.players.length);

    const sorted = [...snapshot.players].sort((a, b) => {
      if (a.id === snapshot.sessionId) return -1;
      if (b.id === snapshot.sessionId) return 1;
      return a.name.localeCompare(b.name);
    });

    this.playerListEl.innerHTML = "";
    for (const player of sorted) {
      const li = document.createElement("li");
      li.className = "player-row";

      const nameWrap = document.createElement("span");
      nameWrap.className = "player-name-wrap";

      const swatch = document.createElement("span");
      swatch.className = "player-swatch";
      swatch.style.backgroundColor = player.color;

      const name = document.createElement("span");
      name.className = "player-name";
      name.textContent =
        player.id === snapshot.sessionId ? `${player.name} (You)` : player.name;

      nameWrap.append(swatch, name);

      const stats = document.createElement("span");
      stats.className = "player-stats";

      const hp = document.createElement("span");
      hp.className = "player-hp";
      hp.textContent = `HP ${Math.round(player.hp)}`;

      const heat = document.createElement("span");
      heat.className = "player-heat";
      heat.textContent = `${Math.round(player.heat)}°`;

      stats.append(hp, heat);
      li.append(nameWrap, stats);
      this.playerListEl.append(li);
    }

    const me = snapshot.players.find((p) => p.id === snapshot.sessionId);
    if (!me) return;

    const hpPct = Math.max(0, Math.min(100, (me.hp / Math.max(1, me.maxHp)) * 100));
    this.hpValueEl.textContent = `${Math.round(me.hp)} / ${Math.round(me.maxHp)}`;
    this.hpFillEl.style.width = `${hpPct.toFixed(1)}%`;

    const heatPct = Math.max(0, Math.min(100, me.heat));
    this.heatValueEl.textContent = `${Math.round(heatPct)} / 100`;
    this.heatFillEl.style.width = `${heatPct.toFixed(1)}%`;

    if (me.isFrozen) {
      this.heatStatusEl.textContent = "FREEZING";
      this.heatStatusEl.className = "heat-status status-frozen";
      this.heatFillEl.style.background = "linear-gradient(90deg, #dc2626, #ef4444)";
    } else if (me.nearFire) {
      this.heatStatusEl.textContent = "Warming";
      this.heatStatusEl.className = "heat-status status-warming";
      this.heatFillEl.style.background = "linear-gradient(90deg, #f97316, #fbbf24)";
    } else {
      this.heatStatusEl.textContent = me.wrapRemaining > 0 ? "Wrapped" : "Chilling";
      this.heatStatusEl.className = "heat-status status-chilling";
      this.heatFillEl.style.background =
        heatPct < 30
          ? "linear-gradient(90deg, #2563eb, #ef4444)"
          : "linear-gradient(90deg, #0284c7, #38bdf8)";
    }

    this.updateSlot("Q", me.qCooldown, false);
    this.updateSlot("W", me.wCooldown, me.sprintRemaining > 0);
    this.updateSlot("E", me.eCooldown, me.wrapRemaining > 0);
    this.updateSlot("R", me.rCooldown, false);
  }

  private updateSlot(slot: AbilitySlot, remaining: number, active: boolean): void {
    const els = this.abilitySlots.get(slot);
    if (!els) return;

    const onCd = remaining > 0.05;
    els.button.classList.toggle("on-cooldown", onCd);
    els.button.classList.toggle("is-active", active);

    if (onCd) {
      const pct = Math.min(100, (remaining / Math.max(0.1, els.cooldownMax)) * 100);
      els.cdMaskEl.style.height = `${pct.toFixed(1)}%`;
      els.cdTextEl.textContent =
        remaining >= 1 ? `${remaining.toFixed(1)}s` : `${remaining.toFixed(1)}`;
    } else {
      els.cdMaskEl.style.height = "0%";
      els.cdTextEl.textContent = "";
    }
  }
}

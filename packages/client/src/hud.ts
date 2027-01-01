import type { WorldSnapshot } from "./network";

export class ColdFrontHud {
  private readonly badgeEl = document.getElementById("connection-badge")!;
  private readonly shardInfoEl = document.getElementById("shard-info")!;
  private readonly playerCountEl = document.getElementById("player-count")!;
  private readonly playerListEl = document.getElementById("player-list")!;
  private readonly heatStatusEl = document.getElementById("heat-status")!;
  private readonly heatValueEl = document.getElementById("heat-value")!;
  private readonly heatFillEl = document.getElementById("heat-fill")!;
  private readonly errorOverlayEl = document.getElementById("error-overlay")!;
  private readonly errorMessageEl = document.getElementById("error-message")!;
  private readonly errorEndpointEl = document.getElementById("error-endpoint")!;
  private readonly retryBtnEl = document.getElementById("retry-btn")!;
  private readonly offlineBtnEl = document.getElementById("offline-btn")!;

  constructor(onRetry: () => void, onPlayOffline: () => void) {
    this.retryBtnEl.addEventListener("click", onRetry);
    this.offlineBtnEl.addEventListener("click", onPlayOffline);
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

      const heat = document.createElement("span");
      heat.className = "player-heat";
      heat.textContent = `${Math.round(player.heat)}%`;

      li.append(nameWrap, heat);
      this.playerListEl.append(li);
    }

    const me = snapshot.players.find((p) => p.id === snapshot.sessionId);
    if (!me) return;

    const heatPct = Math.max(0, Math.min(100, me.heat));
    this.heatValueEl.textContent = `${Math.round(heatPct)} / 100`;
    this.heatFillEl.style.width = `${heatPct.toFixed(1)}%`;

    if (me.isFrozen) {
      this.heatStatusEl.textContent = "FREEZING";
      this.heatStatusEl.className = "heat-status status-frozen";
      this.heatFillEl.style.background = "linear-gradient(90deg, #dc2626, #ef4444)";
    } else if (me.nearFire) {
      this.heatStatusEl.textContent = "Warming by Fire";
      this.heatStatusEl.className = "heat-status status-warming";
      this.heatFillEl.style.background = "linear-gradient(90deg, #f97316, #fbbf24)";
    } else {
      this.heatStatusEl.textContent = "Chilling";
      this.heatStatusEl.className = "heat-status status-chilling";
      this.heatFillEl.style.background =
        heatPct < 30
          ? "linear-gradient(90deg, #2563eb, #ef4444)"
          : "linear-gradient(90deg, #0284c7, #38bdf8)";
    }
  }
}

// [CTL-03, SYS-INV-01, BLD-01..08, SYS-MAP-01, PTY-01, ONB-01, ONB-02, ACC-02]
// Complete Cold Front HUD, Inventory/Crafting, Grid Build Menu, Valley Map & Notes, Party, Tutorial & Dawn Summary

import {
  BUILD_RECIPES,
  CRAFT_RECIPES,
  ITEM_DEFS,
  PLAYER_COLORS,
  getZoneDisplayName,
  hasIngredients,
  type AbilitySlot,
  type ActionBinding,
  type ActionBindingRegistry,
  type BuildingMaterial,
  type ItemId,
  type StructureKind,
  type ViewerStateSnapshot,
} from "@cold-front/shared";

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

export interface HudCallbacks {
  onRetry: () => void;
  onPlayOffline: () => void;
  onAbilityClick: (slot: AbilitySlot) => void;
  onInteract: () => void;
  onCraft: (recipeId: string) => void;
  onEat: (itemId: ItemId) => void;
  onEquip: (itemId: ItemId) => void;
  onPlaceCampfire: () => void;
  onPitchWrap: () => void;
  onSelectBuild: (selection: { kind: StructureKind; material: BuildingMaterial } | null) => void;
  onMapNoteAdd: (x: number, z: number, text: string) => void;
  onMapNoteDelete: (noteId: string) => void;
  onPartyCreate: () => void;
  onPartyJoin: (code: string) => void;
  onPartyLeave: () => void;
  onPartyPing: (x: number, z: number) => void;
}

export class ColdFrontHud {
  private readonly badgeEl = document.getElementById("connection-badge")!;
  private readonly shardInfoEl = document.getElementById("shard-info")!;
  private readonly zoneBadgeEl = document.getElementById("zone-badge")!;
  private readonly tempBadgeEl = document.getElementById("temp-badge")!;
  private readonly storytellerEl = document.getElementById("storyteller-banner")!;
  private readonly goalShelterEl = document.getElementById("goal-shelter")!;
  private readonly goalFoodEl = document.getElementById("goal-food")!;
  private readonly goalDawnEl = document.getElementById("goal-dawn")!;

  private readonly tutorialCardEl = document.getElementById("tutorial-card")!;
  private readonly tutorialStepsEl = document.getElementById("tutorial-steps")!;
  private readonly tutorialSkipBtn = document.getElementById("tutorial-skip-btn")!;

  private readonly playerCountEl = document.getElementById("player-count")!;
  private readonly playerListEl = document.getElementById("player-list")!;
  private readonly actionBarEl = document.getElementById("action-bar")!;
  private readonly weaponBadgeEl = document.getElementById("weapon-badge")!;
  private readonly hpValueEl = document.getElementById("hp-value")!;
  private readonly hpFillEl = document.getElementById("hp-fill")!;
  private readonly heatStatusEl = document.getElementById("heat-status")!;
  private readonly heatValueEl = document.getElementById("heat-value")!;
  private readonly heatFillEl = document.getElementById("heat-fill")!;
  private readonly wetValueEl = document.getElementById("wet-value")!;
  private readonly wetFillEl = document.getElementById("wet-fill")!;
  private readonly calValueEl = document.getElementById("cal-value")!;
  private readonly calFillEl = document.getElementById("cal-fill")!;
  private readonly toastEl = document.getElementById("toast-banner")!;
  private readonly floatingLayerEl = document.getElementById("floating-text-layer")!;

  private readonly buildDockEl = document.getElementById("build-dock")!;
  private readonly buildListEl = document.getElementById("build-list")!;
  private readonly inventoryModalEl = document.getElementById("inventory-modal")!;
  private readonly armorSlotsBarEl = document.getElementById("armor-slots-bar")!;
  private readonly invItemsEl = document.getElementById("inv-items")!;
  private readonly craftListEl = document.getElementById("craft-list")!;

  private readonly mapModalEl = document.getElementById("map-modal")!;
  private readonly mapCanvas = document.getElementById("valley-map-canvas") as HTMLCanvasElement;
  private readonly noteCountEl = document.getElementById("note-count")!;
  private readonly noteTextInput = document.getElementById("note-text-input") as HTMLInputElement;
  private readonly mapNotesListEl = document.getElementById("map-notes-list")!;
  private readonly partyBoxEl = document.getElementById("party-box")!;

  private readonly dawnModalEl = document.getElementById("dawn-modal")!;
  private readonly dawnSummaryTextEl = document.getElementById("dawn-summary-text")!;
  private readonly dawnStatsEl = document.getElementById("dawn-stats")!;

  private readonly errorOverlayEl = document.getElementById("error-overlay")!;
  private readonly errorMessageEl = document.getElementById("error-message")!;
  private readonly errorEndpointEl = document.getElementById("error-endpoint")!;

  private readonly abilitySlots = new Map<AbilitySlot, AbilitySlotElements>();
  private readonly floatingItems: FloatingItem[] = [];
  private toastTimer: number | null = null;
  private latestSnapshot: ViewerStateSnapshot | null = null;
  private latestSessionId = "";

  private selectedBuild: { kind: StructureKind; material: BuildingMaterial } | null = null;
  private tutorialDone = {
    move: false,
    attack: false,
    interact: false,
    inventory: false,
    build: false,
    map: false,
  };
  private tutorialDismissed = false;

  constructor(
    private readonly bindings: ActionBindingRegistry,
    private readonly cb: HudCallbacks
  ) {
    document.getElementById("retry-btn")!.addEventListener("click", cb.onRetry);
    document.getElementById("offline-btn")!.addEventListener("click", cb.onPlayOffline);

    document.getElementById("btn-interact")!.addEventListener("click", () => cb.onInteract());
    document.getElementById("btn-inventory")!.addEventListener("click", () => this.toggleInventory());
    document.getElementById("btn-build")!.addEventListener("click", () => this.toggleBuildMenu());
    document.getElementById("btn-map")!.addEventListener("click", () => this.toggleMapModal());

    document.getElementById("inv-close-btn")!.addEventListener("click", () => this.closeModals());
    document.getElementById("map-close-btn")!.addEventListener("click", () => this.closeModals());
    document.getElementById("build-close-btn")!.addEventListener("click", () => this.closeBuildMenu());

    document.getElementById("btn-place-fire")!.addEventListener("click", () => cb.onPlaceCampfire());
    document.getElementById("btn-pitch-wrap")!.addEventListener("click", () => cb.onPitchWrap());
    document.getElementById("btn-discord-stub")!.addEventListener("click", () => {
      this.showToast("Discord OAuth is optional (DECISIONS.md #11) — Guest progress is saved locally.");
    });

    document.getElementById("dawn-continue-btn")!.addEventListener("click", () => {
      this.dawnModalEl.classList.add("hidden");
    });
    document.getElementById("dawn-logoff-btn")!.addEventListener("click", () => {
      this.dawnModalEl.classList.add("hidden");
      this.showToast("Session saved! Close tab or continue exploring anytime.");
    });

    this.tutorialSkipBtn.addEventListener("click", () => {
      this.tutorialDismissed = true;
      this.tutorialCardEl.classList.add("hidden");
    });

    this.mapCanvas.addEventListener("click", (ev) => {
      if (!this.latestSnapshot) return;
      const rect = this.mapCanvas.getBoundingClientRect();
      const nx = (ev.clientX - rect.left) / rect.width;
      const nz = (ev.clientY - rect.top) / rect.height;
      const half = this.latestSnapshot.worldSize / 2;
      const wx = Number(((nx * 2 - 1) * half).toFixed(1));
      const wz = Number(((nz * 2 - 1) * half).toFixed(1));

      if (ev.shiftKey && this.latestSnapshot.selfParty) {
        cb.onPartyPing(wx, wz);
        this.showToast("Dropped Party Rally Ping on Valley Map!");
        return;
      }

      const label = this.noteTextInput.value.trim() || "Marked spot";
      cb.onMapNoteAdd(wx, wz, label);
      this.noteTextInput.value = "";
      this.showToast(`Pinned Map Note "${label}" at (${wx}, ${wz}).`);
    });

    this.renderActionBar(cb.onAbilityClick);
    this.renderBuildDock();
    this.renderTutorial();
  }

  markTutorialStep(step: keyof ColdFrontHud["tutorialDone"]): void {
    if (this.tutorialDismissed || this.tutorialDone[step]) return;
    this.tutorialDone[step] = true;
    this.renderTutorial();
    if (Object.values(this.tutorialDone).every(Boolean)) {
      window.setTimeout(() => {
        this.tutorialDismissed = true;
        this.tutorialCardEl.classList.add("hidden");
      }, 1500);
    }
  }

  private renderTutorial(): void {
    if (this.tutorialDismissed) return;
    const steps: Array<[keyof ColdFrontHud["tutorialDone"], string]> = [
      ["move", "R-Click Move"],
      ["attack", "L-Click Swing"],
      ["interact", "F Gather/Use"],
      ["inventory", "I Pack & Craft"],
      ["build", "B Build Hut"],
      ["map", "M Map & Notes"],
    ];
    this.tutorialStepsEl.innerHTML = steps
      .map(
        ([k, label]) =>
          `<span class="tut-step ${this.tutorialDone[k] ? "done" : ""}">${
            this.tutorialDone[k] ? "✓" : "○"
          } ${label}</span>`
      )
      .join("");
  }

  isModalOpen(): boolean {
    return (
      !this.inventoryModalEl.classList.contains("hidden") ||
      !this.mapModalEl.classList.contains("hidden") ||
      !this.dawnModalEl.classList.contains("hidden")
    );
  }

  isBuildModeActive(): boolean {
    return !this.buildDockEl.classList.contains("hidden") && this.selectedBuild !== null;
  }

  getSelectedBuild(): { kind: StructureKind; material: BuildingMaterial } | null {
    return this.isBuildModeActive() ? this.selectedBuild : null;
  }

  closeModals(): void {
    this.inventoryModalEl.classList.add("hidden");
    this.mapModalEl.classList.add("hidden");
  }

  closeBuildMenu(): void {
    this.buildDockEl.classList.add("hidden");
    this.selectedBuild = null;
    this.cb.onSelectBuild(null);
  }

  toggleInventory(): void {
    this.markTutorialStep("inventory");
    const open = this.inventoryModalEl.classList.contains("hidden");
    this.closeModals();
    if (open) {
      this.inventoryModalEl.classList.remove("hidden");
      this.renderInventoryModal();
    }
  }

  toggleBuildMenu(): void {
    this.markTutorialStep("build");
    const open = this.buildDockEl.classList.contains("hidden");
    if (open) {
      this.closeModals();
      this.buildDockEl.classList.remove("hidden");
      if (!this.selectedBuild) {
        this.selectedBuild = { kind: "claim_stake", material: "wood" };
      }
      this.cb.onSelectBuild(this.selectedBuild);
      this.renderBuildDock();
    } else {
      this.closeBuildMenu();
    }
  }

  toggleMapModal(): void {
    this.markTutorialStep("map");
    const open = this.mapModalEl.classList.contains("hidden");
    this.closeModals();
    if (open) {
      this.mapModalEl.classList.remove("hidden");
      this.renderMapModal();
    }
  }

  showDawnSummary(text: string): void {
    this.dawnSummaryTextEl.textContent = text;
    const me = this.latestSnapshot?.players.find((p) => p.id === this.latestSessionId);
    if (me) {
      this.dawnStatsEl.innerHTML = `
        <div>Nights Survived: <b>${me.nightsSurvived}</b></div>
        <div>Structures Built: <b>${me.structuresBuilt}</b></div>
        <div>Kills / Hunts: <b>${me.kills}</b></div>
        <div>Falls: <b>${me.deaths}</b></div>
      `;
    }
    this.dawnModalEl.classList.remove("hidden");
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

  private renderBuildDock(): void {
    this.buildListEl.innerHTML = "";
    for (const recipe of BUILD_RECIPES) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isSelected =
        this.selectedBuild?.kind === recipe.kind &&
        this.selectedBuild?.material === recipe.material;
      btn.className = `build-btn ${isSelected ? "selected" : ""}`;
      const costText =
        Object.entries(recipe.cost)
          .map(([id, qty]) => `${qty} ${ITEM_DEFS[id as ItemId]?.name ?? id}`)
          .join(", ") || "Free";
      btn.textContent = `${recipe.label} (${costText})`;
      btn.addEventListener("click", () => {
        this.selectedBuild = { kind: recipe.kind, material: recipe.material };
        this.cb.onSelectBuild(this.selectedBuild);
        this.renderBuildDock();
      });
      this.buildListEl.append(btn);
    }
  }

  private renderInventoryModal(): void {
    const snap = this.latestSnapshot;
    if (!snap) return;
    const me = snap.players.find((p) => p.id === this.latestSessionId);
    if (!me) return;

    this.armorSlotsBarEl.innerHTML = `
      <span>Torso: <b>${me.armor.torso ? ITEM_DEFS[me.armor.torso].name : "None"}</b></span>
      <span>Outer: <b>${me.armor.outer ? ITEM_DEFS[me.armor.outer].name : "None"}</b></span>
      <span>Accessory: <b>${me.armor.accessory ? ITEM_DEFS[me.armor.accessory].name : "None"}</b></span>
    `;

    this.invItemsEl.innerHTML = "";
    if (snap.selfInventory.length === 0) {
      this.invItemsEl.innerHTML = `<div class="item-sub">Pack is empty — press F near trees, rocks, or salvage crates.</div>`;
    }
    for (const slot of snap.selfInventory) {
      const def = ITEM_DEFS[slot.itemId];
      const row = document.createElement("div");
      row.className = "item-row";

      const info = document.createElement("div");
      const spoilTxt =
        slot.spoilRemaining !== undefined
          ? ` · spoils ${Math.ceil(slot.spoilRemaining / 60)}m`
          : "";
      info.innerHTML = `<div><b>${def.name}</b> ×${slot.qty}${spoilTxt}</div><div class="item-sub">${def.description}</div>`;

      const actions = document.createElement("div");
      if (def.food) {
        const eatBtn = document.createElement("button");
        eatBtn.type = "button";
        eatBtn.className = "btn-mini";
        eatBtn.textContent = "Eat";
        eatBtn.addEventListener("click", () => this.cb.onEat(slot.itemId));
        actions.append(eatBtn);
      }
      if (def.weapon || def.armor) {
        const eqBtn = document.createElement("button");
        eqBtn.type = "button";
        eqBtn.className = "btn-mini";
        const isEquipped =
          me.equippedWeapon === slot.itemId ||
          Object.values(me.armor).includes(slot.itemId);
        eqBtn.textContent = isEquipped ? "Equipped" : "Equip";
        eqBtn.disabled = isEquipped;
        eqBtn.addEventListener("click", () => this.cb.onEquip(slot.itemId));
        actions.append(eqBtn);
      }

      row.append(info, actions);
      this.invItemsEl.append(row);
    }

    // Craft & Cook list
    this.craftListEl.innerHTML = "";
    for (const recipe of CRAFT_RECIPES) {
      const canCraft =
        hasIngredients(snap.selfInventory, recipe.ingredients) &&
        (!recipe.requiresFire || me.nearFire || me.inEnclosedRoom);

      const row = document.createElement("div");
      row.className = "item-row";
      const costText = Object.entries(recipe.ingredients)
        .map(([id, qty]) => `${qty} ${ITEM_DEFS[id as ItemId]?.name ?? id}`)
        .join(" + ");
      const fireTag = recipe.requiresFire ? " · Needs Fire" : "";

      const info = document.createElement("div");
      info.innerHTML = `<div><b>${recipe.label}</b></div><div class="item-sub">${costText}${fireTag}</div>`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-mini";
      btn.textContent = "Craft";
      btn.disabled = !canCraft;
      btn.addEventListener("click", () => this.cb.onCraft(recipe.id));

      row.append(info, btn);
      this.craftListEl.append(row);
    }
  }

  private renderMapModal(): void {
    const snap = this.latestSnapshot;
    if (!snap) return;

    // 1. Draw 2D Valley Map
    const ctx = this.mapCanvas.getContext("2d");
    if (ctx) {
      const w = this.mapCanvas.width;
      const h = this.mapCanvas.height;
      const half = snap.worldSize / 2;
      const toX = (wx: number) => ((wx + half) / snap.worldSize) * w;
      const toY = (wz: number) => ((wz + half) / snap.worldSize) * h;

      // Zone backgrounds
      ctx.fillStyle = "#e2effa";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#cde3d8"; // Pine Timberline (west)
      ctx.fillRect(0, 0, toX(-10), h);
      ctx.fillStyle = "#bae0f8"; // Glacier Shelf (NE)
      ctx.fillRect(toX(10), 0, w - toX(10), toY(8));
      ctx.fillStyle = "#7ab4de"; // Frozen River (south)
      ctx.fillRect(toX(-26), toY(10), w - toX(-26), toY(22) - toY(10));

      // Fires (orange dots)
      for (const f of snap.fires) {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(toX(f.x), toY(f.z), 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Claim Stakes (green squares)
      for (const s of snap.structures) {
        if (s.kind !== "claim_stake") continue;
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(toX(s.x) - 4, toY(s.z) - 4, 8, 8);
      }

      // Supply Drops (bright amber diamonds)
      for (const d of snap.supplyDrops) {
        if (d.looted) continue;
        ctx.fillStyle = "#facc15";
        ctx.fillRect(toX(d.x) - 4, toY(d.z) - 4, 8, 8);
      }

      // Party Rally Ping
      if (snap.selfParty?.rallyPing) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toX(snap.selfParty.rallyPing.x), toY(snap.selfParty.rallyPing.z), 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Private Map Notes
      ctx.font = "10px sans-serif";
      for (const note of snap.selfMapNotes) {
        const nx = toX(note.x);
        const ny = toY(note.z);
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.fillText(note.text.slice(0, 14), nx + 5, ny + 3);
      }

      // Players
      for (const p of snap.players) {
        ctx.fillStyle = p.id === this.latestSessionId ? "#ef4444" : "#334155";
        ctx.beginPath();
        ctx.arc(toX(p.x), toY(p.z), p.id === this.latestSessionId ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Private Map Notes list
    this.noteCountEl.textContent = String(snap.selfMapNotes.length);
    this.mapNotesListEl.innerHTML = "";
    for (const note of snap.selfMapNotes) {
      const row = document.createElement("div");
      row.className = "item-row";
      const labelSpan = document.createElement("span");
      labelSpan.textContent = `${note.text} `;
      const coordSpan = document.createElement("span");
      coordSpan.className = "item-sub";
      coordSpan.textContent = `(${note.x}, ${note.z})`;
      labelSpan.append(coordSpan);
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn-mini";
      del.textContent = "×";
      del.addEventListener("click", () => this.cb.onMapNoteDelete(note.id));
      row.append(labelSpan, del);
      this.mapNotesListEl.append(row);
    }

    // 3. Party controls [PTY-01]
    this.partyBoxEl.innerHTML = "";
    if (snap.selfParty) {
      const info = document.createElement("div");
      info.textContent = `Active Party Code: ${snap.selfParty.code} (${snap.selfParty.memberIds.length}/6) · Shift+Click map to Rally Ping`;
      const leaveBtn = document.createElement("button");
      leaveBtn.type = "button";
      leaveBtn.className = "btn-mini";
      leaveBtn.textContent = "Leave Party";
      leaveBtn.addEventListener("click", () => this.cb.onPartyLeave());
      this.partyBoxEl.append(info, leaveBtn);
    } else {
      const createBtn = document.createElement("button");
      createBtn.type = "button";
      createBtn.className = "btn-mini";
      createBtn.textContent = "Create Party (2–6 players)";
      createBtn.addEventListener("click", () => this.cb.onPartyCreate());

      const joinRow = document.createElement("div");
      joinRow.style.display = "flex";
      joinRow.style.gap = "6px";
      const input = document.createElement("input");
      input.placeholder = "Enter 4-char party code";
      input.maxLength = 6;
      const joinBtn = document.createElement("button");
      joinBtn.type = "button";
      joinBtn.className = "btn-mini";
      joinBtn.textContent = "Join";
      joinBtn.addEventListener("click", () => {
        if (input.value.trim()) this.cb.onPartyJoin(input.value.trim());
      });
      joinRow.append(input, joinBtn);
      this.partyBoxEl.append(createBtn, joinRow);
    }
  }

  showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove("hidden");
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add("hidden");
      this.toastTimer = null;
    }, 2800);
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
    this.floatingItems.push({ el, worldX, worldY: 2.1, worldZ, age: 0, duration: 0.9 });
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
    this.shardInfoEl.textContent = `Multiplayer Shard ${roomId}`;
    this.errorOverlayEl.classList.add("hidden");
  }

  setOfflineSolo(isStaticPreview = false): void {
    this.badgeEl.textContent = isStaticPreview ? "Local Preview" : "Solo Offline";
    this.badgeEl.className = "badge badge-connecting";
    this.shardInfoEl.textContent = isStaticPreview
      ? "Full Phases 1–4 Local Sim + Autonomous Bots · ?server=wss://... for MP"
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

  update(snapshot: ViewerStateSnapshot, sessionId: string): void {
    this.latestSnapshot = snapshot;
    this.latestSessionId = sessionId;

    this.playerCountEl.textContent = String(snapshot.players.length);

    const sorted = [...snapshot.players].sort((a, b) => {
      if (a.id === sessionId) return -1;
      if (b.id === sessionId) return 1;
      return a.name.localeCompare(b.name);
    });

    this.playerListEl.innerHTML = "";
    sorted.forEach((player, idx) => {
      const li = document.createElement("li");
      li.className = "player-row";
      const color = PLAYER_COLORS[idx % PLAYER_COLORS.length] ?? "#2e86de";

      const nameWrap = document.createElement("span");
      nameWrap.className = "player-name-wrap";
      const swatch = document.createElement("span");
      swatch.className = "player-swatch";
      swatch.style.backgroundColor = color;
      const nameSpan = document.createElement("span");
      nameSpan.className = "player-name";
      nameSpan.textContent =
        player.id === sessionId ? `${player.name} (You)` : player.name;
      nameWrap.append(swatch, nameSpan);

      const stats = document.createElement("span");
      stats.className = "player-stats";
      const hpSpan = document.createElement("span");
      hpSpan.className = "player-hp";
      hpSpan.textContent = `HP ${Math.round(player.health)}`;
      const heatSpan = document.createElement("span");
      heatSpan.className = "player-heat";
      heatSpan.textContent = `${Math.round(player.heat)}°`;
      stats.append(hpSpan, heatSpan);

      li.append(nameWrap, stats);
      this.playerListEl.append(li);
    });

    const me = snapshot.players.find((p) => p.id === sessionId);
    if (!me) return;

    // Weather, zone, Storyteller & first-night goals
    this.zoneBadgeEl.textContent = getZoneDisplayName(me.zone);
    const phaseLabel =
      snapshot.storyteller.dayPhase.charAt(0).toUpperCase() +
      snapshot.storyteller.dayPhase.slice(1);
    this.tempBadgeEl.textContent = `Day ${snapshot.storyteller.dayNumber} · ${phaseLabel} · ${snapshot.storyteller.ambientTempC}°C`;
    this.storytellerEl.textContent = snapshot.storyteller.eventTitle;

    const hasShelter = me.structuresBuilt > 0 || me.inEnclosedRoom;
    const hasFoodAndFire = me.calories >= 50 && me.nearFire;
    this.goalShelterEl.textContent = `${hasShelter ? "✓" : "○"} Shelter`;
    this.goalShelterEl.className = hasShelter ? "done" : "";
    this.goalFoodEl.textContent = `${hasFoodAndFire ? "✓" : "○"} Food & Fire`;
    this.goalFoodEl.className = hasFoodAndFire ? "done" : "";
    this.goalDawnEl.textContent = `${me.nightsSurvived > 0 ? "✓" : "○"} Survive Dawn`;
    this.goalDawnEl.className = me.nightsSurvived > 0 ? "done" : "";

    // Active weapon badge
    const weaponName = ITEM_DEFS[me.equippedWeapon]?.name ?? me.equippedWeapon;
    const huddleTag = me.huddleCount > 0 ? ` · Huddle ×${me.huddleCount}` : "";
    this.weaponBadgeEl.textContent = `Weapon: ${weaponName}${me.inEnclosedRoom ? " · Indoors (+20°C)" : ""}${huddleTag}`;

    // 4 Survival meters
    this.hpValueEl.textContent = String(Math.round(me.health));
    this.hpFillEl.style.width = `${Math.max(0, Math.min(100, me.health)).toFixed(1)}%`;

    this.heatValueEl.textContent = String(Math.round(me.heat));
    this.heatFillEl.style.width = `${Math.max(0, Math.min(100, me.heat)).toFixed(1)}%`;

    this.wetValueEl.textContent = `${Math.round(me.wetness)}%`;
    this.wetFillEl.style.width = `${Math.max(0, Math.min(100, me.wetness)).toFixed(1)}%`;

    this.calValueEl.textContent = String(Math.round(me.calories));
    this.calFillEl.style.width = `${Math.max(0, Math.min(100, me.calories)).toFixed(1)}%`;

    if (me.heat <= 0) {
      this.heatStatusEl.textContent = "FREEZING";
      this.heatStatusEl.className = "heat-status status-frozen";
    } else if (me.inEnclosedRoom) {
      this.heatStatusEl.textContent = "Hearth";
      this.heatStatusEl.className = "heat-status status-warming";
    } else if (me.nearFire) {
      this.heatStatusEl.textContent = "Warming";
      this.heatStatusEl.className = "heat-status status-warming";
    } else {
      this.heatStatusEl.textContent = me.wrapActive ? "Wrapped" : "Chilling";
      this.heatStatusEl.className = "heat-status status-chilling";
    }

    this.updateSlot("Q", me.qCooldown, false);
    this.updateSlot("W", me.wCooldown, me.sprintRemaining > 0);
    this.updateSlot("E", me.eCooldown, me.wrapActive);
    this.updateSlot("R", me.rCooldown, false);

    // Refresh open modal content smoothly
    if (!this.inventoryModalEl.classList.contains("hidden")) {
      this.renderInventoryModal();
    }
    if (!this.mapModalEl.classList.contains("hidden")) {
      this.renderMapModal();
    }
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
      els.cdTextEl.textContent = `${remaining.toFixed(1)}s`;
    } else {
      els.cdMaskEl.style.height = "0%";
      els.cdTextEl.textContent = "";
    }
  }
}

// [CAM-01] Fixed 58-degree follow camera with scroll zoom (0.8x - 1.25x)
// [CAM-02] Roof occlusion fade-out when survivor enters an enclosed structure
// [SYS-WORLD-01, SYS-WATER-01, BLD-01..08, MOB-01..03, SYS-WEATHER-01] Placeholder 3D primitives renderer

import * as THREE from "three";
import {
  ABILITY_Q_ARC_RAD,
  ABILITY_Q_RANGE,
  CAMERA_HEIGHT,
  CAMERA_PITCH_DEGREES,
  CLAIM_STAKE_RADIUS,
  GRID_TILE_SIZE,
  MELEE_ARC_RAD,
  MELEE_RANGE,
  PLAYER_COLORS,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  WORLD_SIZE,
  tileToWorld,
  worldToTile,
  type BuildingMaterial,
  type CampfireEntity,
  type CombatVisualEvent,
  type MobEntity,
  type PitchedWrapSource,
  type ProjectileEntity,
  type ResourceNode,
  type StructureKind,
  type StructurePiece,
  type SupplyDropEntity,
  type Vec2,
  type ViewerStateSnapshot,
  type WaterPatch,
} from "@cold-front/shared";

interface PlayerVisual {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  localRing: THREE.Mesh;
  wrapRing: THREE.Mesh;
  sprintRing: THREE.Mesh;
  firebrandMesh: THREE.Mesh;
  baseColor: string;
  isFrozen: boolean;
  hitFlashRemaining: number;
  targetPos: THREE.Vector3;
  targetRotY: number;
}

interface FireVisual {
  group: THREE.Group;
  flameMesh: THREE.Mesh;
  light: THREE.PointLight;
}

interface TransientEffect {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  expandSpeed: number;
}

const CAMERA_PITCH_RAD = THREE.MathUtils.degToRad(CAMERA_PITCH_DEGREES);
const BASE_CAMERA_OFFSET_Z = CAMERA_HEIGHT / Math.tan(CAMERA_PITCH_RAD);
const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const MATERIAL_COLORS: Record<BuildingMaterial, string> = {
  snow: "#e8f4fc",
  ice: "#7dd3fc",
  wood: "#9a6337",
  stone: "#64748b",
};

export class ColdFrontScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly fog: THREE.Fog;

  private readonly playerVisuals = new Map<string, PlayerVisual>();
  private readonly fireVisuals = new Map<string, FireVisual>();
  private readonly nodeVisuals = new Map<string, THREE.Group>();
  private readonly waterVisuals = new Map<string, THREE.Mesh>();
  private readonly wrapVisuals = new Map<string, THREE.Group>();
  private readonly structureVisuals = new Map<string, { group: THREE.Group; piece: StructurePiece }>();
  private readonly mobVisuals = new Map<string, THREE.Group>();
  private readonly projectileVisuals = new Map<string, THREE.Mesh>();
  private readonly dropVisuals = new Map<string, THREE.Group>();
  private readonly effects: TransientEffect[] = [];

  private readonly moveMarkerGroup: THREE.Group;
  private readonly moveMarkerRing: THREE.Mesh;
  private readonly buildGhostMesh: THREE.Mesh;

  private localSessionId = "";
  private localColorMap = new Map<string, string>();
  private cameraTarget = new THREE.Vector3(0, 0, 0);
  private zoomFactor = 1.0;
  private elapsedSeconds = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#b8d4ec");
    this.fog = new THREE.Fog("#b8d4ec", 30, 88);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.5,
      180
    );
    this.updateCameraTransform();

    this.hemiLight = new THREE.HemisphereLight("#e8f4ff", "#7fa2c2", 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight("#f5faff", 0.85);
    this.sunLight.position.set(18, 32, 14);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.buildSnowWorld();

    const marker = this.createMoveMarker();
    this.moveMarkerGroup = marker.group;
    this.moveMarkerRing = marker.ring;
    this.moveMarkerGroup.visible = false;
    this.scene.add(this.moveMarkerGroup);

    // [BLD-01] 2m x 2m grid build preview ghost
    this.buildGhostMesh = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_TILE_SIZE * 0.95, 2.0, GRID_TILE_SIZE * 0.95),
      new THREE.MeshBasicMaterial({
        color: "#38bdf8",
        transparent: true,
        opacity: 0.4,
        wireframe: false,
      })
    );
    this.buildGhostMesh.visible = false;
    this.scene.add(this.buildGhostMesh);

    window.addEventListener("resize", this.handleResize);
    window.addEventListener("wheel", this.handleWheel, { passive: true });
  }

  private buildSnowWorld(): void {
    // Base snow valley plane
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
      new THREE.MeshStandardMaterial({ color: "#e6f0f8", roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // [SYS-WORLD-01] Visual zone tint pads for the 4 glacier valley zones
    const addZonePad = (x: number, z: number, w: number, h: number, color: string) => {
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({ color, roughness: 0.96 })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, 0.005, z);
      pad.receiveShadow = true;
      this.scene.add(pad);
    };
    // Pine Timberline (west)
    addZonePad(-25, 0, 30, WORLD_SIZE, "#d4e6de");
    // Glacier Shelf (northeast)
    addZonePad(25, -16, 30, 48, "#cce8fa");
    // Frozen River belt (south)
    addZonePad(6, 16, 68, 13, "#9ec5e6");

    // 2m building grid helper
    const grid = new THREE.GridHelper(
      WORLD_SIZE,
      WORLD_SIZE / GRID_TILE_SIZE,
      "#bdd3e6",
      "#d2e3f0"
    );
    grid.position.y = 0.012;
    this.scene.add(grid);

    // Perimeter glacier ridge walls
    const borderMat = new THREE.MeshStandardMaterial({ color: "#9dbbd6", roughness: 0.9 });
    const half = WORLD_SIZE / 2;
    const edges: Array<[number, number, number, number]> = [
      [0, -half, WORLD_SIZE + 1, 1],
      [0, half, WORLD_SIZE + 1, 1],
      [-half, 0, 1, WORLD_SIZE],
      [half, 0, 1, WORLD_SIZE],
    ];
    for (const [x, z, w, depth] of edges) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, depth), borderMat);
      wall.position.set(x, 0.7, z);
      wall.receiveShadow = true;
      this.scene.add(wall);
    }
  }

  private createMoveMarker(): { group: THREE.Group; ring: THREE.Mesh } {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.52, 28),
      new THREE.MeshBasicMaterial({
        color: "#0ea5e9",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    group.add(ring);

    const centerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 16),
      new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.95 })
    );
    centerDot.rotation.x = -Math.PI / 2;
    centerDot.position.y = 0.055;
    group.add(centerDot);
    return { group, ring };
  }

  screenToGround(clientX: number, clientY: number): Vec2 | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hitPoint = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(GROUND_PLANE, hitPoint)) {
      return null;
    }
    return { x: hitPoint.x, z: hitPoint.z };
  }

  worldToScreen(x: number, y: number, z: number): { x: number; y: number } | null {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
    };
  }

  setBuildPreview(
    active: boolean,
    worldPos: Vec2 | null,
    kind?: StructureKind
  ): void {
    if (!active || !worldPos) {
      this.buildGhostMesh.visible = false;
      return;
    }
    const { tileX, tileZ } = worldToTile(worldPos);
    const snapped = tileToWorld(tileX, tileZ);
    const y = kind === "roof" ? 2.25 : 1.0;
    this.buildGhostMesh.scale.y = kind === "roof" ? 0.15 : kind === "snow_stash" ? 0.2 : 1.0;
    this.buildGhostMesh.position.set(snapped.x, y, snapped.z);
    this.buildGhostMesh.visible = true;
  }

  setMoveDestination(pos: Vec2 | null): void {
    if (!pos) {
      this.moveMarkerGroup.visible = false;
    } else {
      this.moveMarkerGroup.visible = true;
      this.moveMarkerGroup.position.set(pos.x, 0, pos.z);
    }
  }

  triggerCombatEvent(event: CombatVisualEvent): void {
    if (event.kind === "swing") {
      this.spawnArcEffect(
        event.x,
        event.z,
        event.angle ?? 0,
        MELEE_RANGE,
        MELEE_ARC_RAD,
        "#f8fafc",
        0.22
      );
    } else if (event.kind === "shove") {
      this.spawnArcEffect(
        event.x,
        event.z,
        event.angle ?? 0,
        ABILITY_Q_RANGE,
        ABILITY_Q_ARC_RAD,
        "#38bdf8",
        0.28
      );
    } else if (event.kind === "kindle") {
      this.spawnBurstRing(event.x, event.z, "#fb923c", 0.45);
    } else if (event.kind === "hit" && event.targetId) {
      const targetVisual = this.playerVisuals.get(event.targetId);
      if (targetVisual) {
        targetVisual.hitFlashRemaining = 0.22;
      }
    }
  }

  private spawnArcEffect(
    x: number,
    z: number,
    aimAngleRad: number,
    range: number,
    arcRad: number,
    color: string,
    duration: number
  ): void {
    const planeCenterAngle = aimAngleRad - Math.PI / 2;
    const thetaStart = planeCenterAngle - arcRad / 2;
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.55, range, 20, 1, thetaStart, arcRad),
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.08, z);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, expandSpeed: 0.55 });
  }

  private spawnBurstRing(x: number, z: number, color: string, duration: number): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 1.35, 32),
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.09, z);
    this.scene.add(mesh);
    this.effects.push({ mesh, age: 0, duration, expandSpeed: 3.4 });
  }

  applyViewerSnapshot(snapshot: ViewerStateSnapshot, sessionId: string): void {
    this.localSessionId = sessionId;
    const me = snapshot.players.find((p) => p.id === sessionId);

    // [SYS-WEATHER-01] Dynamic day/night lighting & whiteout visibility fog
    const isNight = snapshot.storyteller.dayPhase === "night";
    const isDusk = snapshot.storyteller.dayPhase === "dusk";
    const isWhiteout = snapshot.storyteller.weather === "whiteout";
    const skyColor = isWhiteout
      ? "#d9eaf7"
      : isNight
        ? "#1e334d"
        : isDusk
          ? "#5a7ca3"
          : "#b8d4ec";
    this.scene.background = new THREE.Color(skyColor);
    this.fog.color.set(skyColor);

    const vis = snapshot.selfVisibilityRadius;
    this.fog.near = Math.max(4, vis * 0.55);
    this.fog.far = Math.max(vis + 10, vis * 1.9);

    this.sunLight.intensity = isNight ? 0.32 : isDusk ? 0.55 : 0.85;
    this.hemiLight.intensity = isNight ? 0.45 : isDusk ? 0.7 : 0.95;

    this.syncWaterPatches(snapshot.waterPatches);
    this.syncNodes(snapshot.nodes);
    this.syncFires(snapshot.fires);
    this.syncPitchedWraps(snapshot.pitchedWraps);
    this.syncStructures(snapshot.structures, me?.inEnclosedRoom ?? false, me ?? null);
    this.syncMobs(snapshot.mobs);
    this.syncProjectiles(snapshot.projectiles);
    this.syncSupplyDrops(snapshot.supplyDrops);
    this.syncPlayers(snapshot.players);
  }

  private syncWaterPatches(patches: WaterPatch[]): void {
    const activeIds = new Set<string>();
    for (const p of patches) {
      activeIds.add(p.id);
      let mesh = this.waterVisuals.get(p.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.CircleGeometry(p.radius, 24),
          new THREE.MeshStandardMaterial({ color: "#7dd3fc", roughness: 0.25 })
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(p.x, 0.02, p.z);
        this.waterVisuals.set(p.id, mesh);
        this.scene.add(mesh);
      }
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (p.kind === "meltwater") {
        mat.color.set("#0c4a6e");
        mat.roughness = 0.12;
      } else if (p.creakProgress > 0.1) {
        mat.color.set("#bae6fd");
        mat.emissive.set("#f97316");
        mat.emissiveIntensity = 0.25;
      } else {
        mat.color.set("#93c5fd");
        mat.emissive.set("#000000");
        mat.emissiveIntensity = 0;
      }
    }
    for (const [id, mesh] of this.waterVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(mesh);
        this.scene.remove(mesh);
        this.waterVisuals.delete(id);
      }
    }
  }

  private syncNodes(nodes: ResourceNode[]): void {
    const activeIds = new Set<string>();
    for (const node of nodes) {
      if (node.hp <= 0) continue;
      activeIds.add(node.id);
      let group = this.nodeVisuals.get(node.id);
      if (!group) {
        group = this.createNodeVisual(node);
        this.nodeVisuals.set(node.id, group);
        this.scene.add(group);
      }
      const scale = 0.65 + 0.35 * (node.hp / Math.max(1, node.maxHp));
      group.scale.setScalar(scale);
    }
    for (const [id, group] of this.nodeVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(group);
        this.scene.remove(group);
        this.nodeVisuals.delete(id);
      }
    }
  }

  private createNodeVisual(node: ResourceNode): THREE.Group {
    const g = new THREE.Group();
    g.position.set(node.x, 0, node.z);

    if (node.kind === "pine_tree") {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.28, 1.3, 8),
        new THREE.MeshStandardMaterial({ color: "#6b4423", roughness: 0.9 })
      );
      trunk.position.y = 0.65;
      trunk.castShadow = true;
      g.add(trunk);

      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 2.7, 8),
        new THREE.MeshStandardMaterial({ color: "#1e5631", roughness: 0.85 })
      );
      foliage.position.y = 2.3;
      foliage.castShadow = true;
      g.add(foliage);
    } else if (node.kind === "stone_outcrop") {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.85, 0),
        new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.92 })
      );
      rock.position.y = 0.55;
      rock.castShadow = true;
      g.add(rock);
    } else if (node.kind === "ice_ridge") {
      const ice = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 2.0, 5),
        new THREE.MeshStandardMaterial({
          color: "#7dd3fc",
          roughness: 0.2,
          transparent: true,
          opacity: 0.85,
        })
      );
      ice.position.y = 1.0;
      g.add(ice);
    } else if (node.kind === "pine_forage") {
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 6),
        new THREE.MeshStandardMaterial({ color: "#2d6a4f", roughness: 0.9 })
      );
      bush.position.y = 0.35;
      g.add(bush);
    } else if (node.kind === "salvage_crate") {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.85, 1.05),
        new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.7 })
      );
      crate.position.y = 0.425;
      crate.castShadow = true;
      g.add(crate);
    } else {
      const drift = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 10, 6),
        new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.95 })
      );
      drift.scale.y = 0.45;
      drift.position.y = 0.2;
      g.add(drift);
    }
    return g;
  }

  private syncPitchedWraps(wraps: PitchedWrapSource[]): void {
    const activeIds = new Set<string>();
    for (const w of wraps) {
      activeIds.add(w.id);
      let g = this.wrapVisuals.get(w.id);
      if (!g) {
        g = new THREE.Group();
        const tent = new THREE.Mesh(
          new THREE.ConeGeometry(1.1, 1.35, 4),
          new THREE.MeshStandardMaterial({ color: "#92623a", roughness: 0.9 })
        );
        tent.position.y = 0.68;
        tent.castShadow = true;
        g.add(tent);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(w.radius - 0.1, w.radius, 32),
          new THREE.MeshBasicMaterial({
            color: "#d97706",
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.45,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.03;
        g.add(ring);

        this.wrapVisuals.set(w.id, g);
        this.scene.add(g);
      }
      g.position.set(w.x, 0, w.z);
    }
    for (const [id, g] of this.wrapVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(g);
        this.scene.remove(g);
        this.wrapVisuals.delete(id);
      }
    }
  }

  private syncStructures(
    structures: StructurePiece[],
    viewerIndoors: boolean,
    viewerPos: { x: number; z: number } | null
  ): void {
    const activeIds = new Set<string>();
    for (const s of structures) {
      activeIds.add(s.id);
      let entry = this.structureVisuals.get(s.id);
      if (!entry) {
        const group = this.createStructureVisual(s);
        entry = { group, piece: s };
        this.structureVisuals.set(s.id, entry);
        this.scene.add(group);
      }
      entry.piece = s;
      entry.group.position.set(s.x, 0, s.z);

      // Update door open/closed state
      if (s.kind === "door" || s.kind === "hidden_hatch") {
        entry.group.rotation.y = s.isOpen ? Math.PI / 2 : 0;
      }

      // [CAM-02] Roof occlusion fade-out when survivor enters a roofed room
      if (s.kind === "roof") {
        const nearViewer =
          viewerIndoors ||
          (viewerPos !== null && Math.hypot(viewerPos.x - s.x, viewerPos.z - s.z) < 4.5);
        entry.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshStandardMaterial;
            mat.transparent = true;
            mat.opacity = nearViewer ? 0.18 : 0.92;
          }
        });
      }
    }

    for (const [id, entry] of this.structureVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(entry.group);
        this.scene.remove(entry.group);
        this.structureVisuals.delete(id);
      }
    }
  }

  private createStructureVisual(s: StructurePiece): THREE.Group {
    const g = new THREE.Group();
    const color = MATERIAL_COLORS[s.material] ?? "#cbd5e1";

    if (s.kind === "claim_stake") {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8),
        new THREE.MeshStandardMaterial({ color: "#78350f" })
      );
      pole.position.y = 1.25;
      g.add(pole);

      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.45, 0.08),
        new THREE.MeshStandardMaterial({
          color: s.ownerBound ? "#22c55e" : "#f59e0b",
          emissive: s.ownerBound ? "#15803d" : "#b45309",
          emissiveIntensity: 0.4,
        })
      );
      banner.position.set(0.4, 2.15, 0);
      g.add(banner);

      const claimRing = new THREE.Mesh(
        new THREE.RingGeometry(CLAIM_STAKE_RADIUS - 0.14, CLAIM_STAKE_RADIUS, 64),
        new THREE.MeshBasicMaterial({
          color: s.ownerBound ? "#4ade80" : "#fbbf24",
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.3,
        })
      );
      claimRing.rotation.x = -Math.PI / 2;
      claimRing.position.y = 0.025;
      g.add(claimRing);
    } else if (s.kind === "wall") {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(GRID_TILE_SIZE, 2.2, GRID_TILE_SIZE),
        new THREE.MeshStandardMaterial({
          color,
          roughness: s.material === "ice" ? 0.2 : 0.85,
          transparent: s.material === "ice",
          opacity: s.material === "ice" ? 0.78 : 1,
        })
      );
      wall.position.y = 1.1;
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.add(wall);
    } else if (s.kind === "door" || s.kind === "hidden_hatch") {
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(GRID_TILE_SIZE * 0.9, 2.0, 0.35),
        new THREE.MeshStandardMaterial({
          color: s.kind === "hidden_hatch" ? "#dbeafe" : "#7c4a21",
          roughness: 0.8,
        })
      );
      door.position.y = 1.0;
      door.castShadow = true;
      g.add(door);
    } else if (s.kind === "roof") {
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(GRID_TILE_SIZE * 1.04, 0.26, GRID_TILE_SIZE * 1.04),
        new THREE.MeshStandardMaterial({ color, roughness: 0.85, transparent: true, opacity: 0.92 })
      );
      roof.position.y = 2.3;
      g.add(roof);
    } else if (s.kind === "hearth") {
      const stove = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.1, 1.2),
        new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.9 })
      );
      stove.position.y = 0.55;
      g.add(stove);

      const ember = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 10, 8),
        new THREE.MeshStandardMaterial({
          color: "#ff6b1a",
          emissive: "#ff4500",
          emissiveIntensity: 1.3,
        })
      );
      ember.position.y = 0.85;
      g.add(ember);

      const smoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.4, 3.6, 8),
        new THREE.MeshBasicMaterial({ color: "#cbd5e1", transparent: true, opacity: 0.35 })
      );
      smoke.position.y = 3.0;
      g.add(smoke);
    } else if (s.kind === "crate") {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.85, 1.1),
        new THREE.MeshStandardMaterial({ color: "#a16207", roughness: 0.85 })
      );
      crate.position.y = 0.425;
      g.add(crate);
    } else if (s.kind === "dry_rack") {
      const rack = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.3, 0.35),
        new THREE.MeshStandardMaterial({ color: "#b45309", roughness: 0.85 })
      );
      rack.position.y = 0.65;
      g.add(rack);
    } else if (s.kind === "snow_stash") {
      const mound = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 0.45, 6),
        new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.95 })
      );
      mound.position.y = 0.22;
      g.add(mound);
    }
    return g;
  }

  private syncMobs(mobs: MobEntity[]): void {
    const activeIds = new Set<string>();
    for (const mob of mobs) {
      activeIds.add(mob.id);
      let g = this.mobVisuals.get(mob.id);
      if (!g) {
        g = this.createMobVisual(mob);
        this.mobVisuals.set(mob.id, g);
        this.scene.add(g);
      }
      g.position.set(mob.x, 0, mob.z);
      g.rotation.y = mob.facing;
    }
    for (const [id, g] of this.mobVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(g);
        this.scene.remove(g);
        this.mobVisuals.delete(id);
      }
    }
  }

  private createMobVisual(mob: MobEntity): THREE.Group {
    const g = new THREE.Group();
    if (mob.kind === "polar_bear") {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 1.05, 2.0),
        new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.85 })
      );
      body.position.y = 0.65;
      body.castShadow = true;
      g.add(body);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.65, 0.75),
        new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.85 })
      );
      head.position.set(0, 0.95, 1.15);
      g.add(head);
    } else if (mob.kind === "ice_stalker") {
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.5, 1.65, 6, 10),
        new THREE.MeshStandardMaterial({
          color: "#1e293b",
          emissive: "#0ea5e9",
          emissiveIntensity: 0.35,
          roughness: 0.3,
        })
      );
      body.position.y = 1.35;
      body.castShadow = true;
      g.add(body);

      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.14, 0.2),
        new THREE.MeshBasicMaterial({ color: "#38bdf8" })
      );
      eye.position.set(0, 1.9, 0.45);
      g.add(eye);
    } else {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.35, 0.6),
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 })
      );
      body.position.y = 0.2;
      g.add(body);
    }
    return g;
  }

  private syncProjectiles(projectiles: ProjectileEntity[]): void {
    const activeIds = new Set<string>();
    for (const proj of projectiles) {
      activeIds.add(proj.id);
      let mesh = this.projectileVisuals.get(proj.id);
      if (!mesh) {
        const color =
          proj.kind === "snowball"
            ? "#ffffff"
            : proj.kind === "rock"
              ? "#64748b"
              : "#f59e0b";
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(proj.kind === "arrow" ? 0.14 : 0.2, 8, 8),
          new THREE.MeshBasicMaterial({ color })
        );
        this.projectileVisuals.set(proj.id, mesh);
        this.scene.add(mesh);
      }
      mesh.position.set(proj.x, 1.1, proj.z);
    }
    for (const [id, mesh] of this.projectileVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(mesh);
        this.scene.remove(mesh);
        this.projectileVisuals.delete(id);
      }
    }
  }

  private syncSupplyDrops(drops: SupplyDropEntity[]): void {
    const activeIds = new Set<string>();
    for (const drop of drops) {
      if (drop.looted) continue;
      activeIds.add(drop.id);
      let g = this.dropVisuals.get(drop.id);
      if (!g) {
        g = new THREE.Group();
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 1.0, 1.3),
          new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.6 })
        );
        crate.position.y = 0.5;
        g.add(crate);

        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.24, 14, 10),
          new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.45 })
        );
        beam.position.y = 7.5;
        g.add(beam);

        g.position.set(drop.x, 0, drop.z);
        this.dropVisuals.set(drop.id, g);
        this.scene.add(g);
      }
    }
    for (const [id, g] of this.dropVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(g);
        this.scene.remove(g);
        this.dropVisuals.delete(id);
      }
    }
  }

  private syncFires(fires: CampfireEntity[]): void {
    const activeIds = new Set<string>();
    for (const fire of fires) {
      activeIds.add(fire.id);
      let visual = this.fireVisuals.get(fire.id);
      if (!visual) {
        visual = this.createFireVisual(fire);
        this.fireVisuals.set(fire.id, visual);
        this.scene.add(visual.group);
      }
      visual.group.position.set(fire.x, 0, fire.z);
    }

    for (const [id, visual] of this.fireVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(visual.group);
        this.scene.remove(visual.group);
        this.fireVisuals.delete(id);
      }
    }
  }

  private createFireVisual(fire: CampfireEntity): FireVisual {
    const group = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.15, 0.35, 12),
      new THREE.MeshStandardMaterial({ color: "#5c4636", roughness: 0.9 })
    );
    base.position.y = 0.175;
    base.castShadow = true;
    group.add(base);

    const flameMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.58, 1.25, 10),
      new THREE.MeshStandardMaterial({
        color: "#ff6b1a",
        emissive: "#ff5500",
        emissiveIntensity: 1.1,
        roughness: 0.4,
      })
    );
    flameMesh.position.y = 0.85;
    group.add(flameMesh);

    const warmRing = new THREE.Mesh(
      new THREE.RingGeometry(fire.warmRadius - 0.14, fire.warmRadius, 48),
      new THREE.MeshBasicMaterial({
        color: "#f97316",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
      })
    );
    warmRing.rotation.x = -Math.PI / 2;
    warmRing.position.y = 0.03;
    group.add(warmRing);

    const light = new THREE.PointLight("#ff8c3a", 4.5, fire.warmRadius * 3.2, 1.5);
    light.position.set(0, 2.0, 0);
    group.add(light);

    return { group, flameMesh, light };
  }

  private syncPlayers(players: ViewerStateSnapshot["players"]): void {
    const activeIds = new Set<string>();
    players.forEach((player, idx) => {
      activeIds.add(player.id);
      if (!this.localColorMap.has(player.id)) {
        this.localColorMap.set(
          player.id,
          PLAYER_COLORS[idx % PLAYER_COLORS.length] ?? "#2e86de"
        );
      }
      const color = this.localColorMap.get(player.id) ?? "#2e86de";
      let visual = this.playerVisuals.get(player.id);
      if (!visual) {
        visual = this.createPlayerVisual(player.x, player.z, player.facing, color, player.id === this.localSessionId);
        this.playerVisuals.set(player.id, visual);
        this.scene.add(visual.group);
      }

      visual.targetPos.set(player.x, 0, player.z);
      visual.targetRotY = player.facing;
      visual.baseColor = color;
      visual.isFrozen = player.heat <= 0;
      visual.localRing.visible = player.id === this.localSessionId;
      visual.wrapRing.visible = player.wrapActive;
      visual.sprintRing.visible = player.sprintRemaining > 0;
      visual.firebrandMesh.visible = player.firebrandLit;
    });

    for (const [id, visual] of this.playerVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(visual.group);
        this.scene.remove(visual.group);
        this.playerVisuals.delete(id);
      }
    }
  }

  private createPlayerVisual(
    x: number,
    z: number,
    facing: number,
    color: string,
    isLocal: boolean
  ): PlayerVisual {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const capsuleLength = Math.max(0.2, PLAYER_HEIGHT - PLAYER_RADIUS * 2);
    const bodyMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(PLAYER_RADIUS, capsuleLength, 6, 12),
      new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 })
    );
    bodyMesh.position.y = PLAYER_HEIGHT / 2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 })
    );
    visor.position.set(0, PLAYER_HEIGHT * 0.72, PLAYER_RADIUS * 0.85);
    group.add(visor);

    const wrapRing = new THREE.Mesh(
      new THREE.CylinderGeometry(PLAYER_RADIUS + 0.12, PLAYER_RADIUS + 0.16, 0.65, 12),
      new THREE.MeshStandardMaterial({ color: "#8b5a2b", roughness: 0.9 })
    );
    wrapRing.position.y = PLAYER_HEIGHT * 0.45;
    wrapRing.visible = false;
    group.add(wrapRing);

    const firebrandMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: "#fb923c" })
    );
    firebrandMesh.position.set(0.5, 1.35, 0.45);
    firebrandMesh.visible = false;
    group.add(firebrandMesh);

    const sprintRing = new THREE.Mesh(
      new THREE.RingGeometry(PLAYER_RADIUS + 0.34, PLAYER_RADIUS + 0.48, 24),
      new THREE.MeshBasicMaterial({
        color: "#fbbf24",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      })
    );
    sprintRing.rotation.x = -Math.PI / 2;
    sprintRing.position.y = 0.045;
    sprintRing.visible = false;
    group.add(sprintRing);

    const localRing = new THREE.Mesh(
      new THREE.RingGeometry(PLAYER_RADIUS + 0.16, PLAYER_RADIUS + 0.3, 28),
      new THREE.MeshBasicMaterial({
        color: "#0f172a",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    );
    localRing.rotation.x = -Math.PI / 2;
    localRing.position.y = 0.04;
    localRing.visible = isLocal;
    group.add(localRing);

    return {
      group,
      bodyMesh,
      localRing,
      wrapRing,
      sprintRing,
      firebrandMesh,
      baseColor: color,
      isFrozen: false,
      hitFlashRemaining: 0,
      targetPos: new THREE.Vector3(x, 0, z),
      targetRotY: facing,
    };
  }

  private disposeObject(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        for (const mat of obj.material) mat.dispose();
      } else {
        obj.material.dispose();
      }
    });
  }

  render(dtSeconds: number): void {
    this.elapsedSeconds += dtSeconds;
    const lerpAlpha = 1 - Math.exp(-16 * dtSeconds);

    for (const [id, visual] of this.playerVisuals) {
      visual.group.position.lerp(visual.targetPos, lerpAlpha);
      visual.group.rotation.y = visual.targetRotY;

      const mat = visual.bodyMesh.material as THREE.MeshStandardMaterial;
      if (visual.hitFlashRemaining > 0) {
        visual.hitFlashRemaining = Math.max(0, visual.hitFlashRemaining - dtSeconds);
        mat.color.set("#ffffff");
        mat.emissive.set("#ef4444");
        mat.emissiveIntensity = 0.85;
      } else {
        mat.color.set(visual.isFrozen ? "#7dd3fc" : visual.baseColor);
        mat.emissive.set("#000000");
        mat.emissiveIntensity = 0;
      }

      if (id === this.localSessionId) {
        this.cameraTarget.lerp(visual.group.position, 1 - Math.exp(-10 * dtSeconds));
      }
    }

    if (this.moveMarkerGroup.visible) {
      const pulse = 0.92 + Math.sin(this.elapsedSeconds * 10) * 0.12;
      this.moveMarkerRing.scale.set(pulse, pulse, 1);
    }

    for (const visual of this.fireVisuals.values()) {
      const pulse = 1 + Math.sin(this.elapsedSeconds * 7.5) * 0.08;
      visual.flameMesh.scale.set(1, pulse, 1);
      visual.light.intensity = 4.2 + Math.sin(this.elapsedSeconds * 9.0) * 0.5;
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const eff = this.effects[i];
      eff.age += dtSeconds;
      const progress = eff.age / eff.duration;
      if (progress >= 1) {
        this.disposeObject(eff.mesh);
        this.scene.remove(eff.mesh);
        this.effects.splice(i, 1);
        continue;
      }
      const scale = 1 + eff.age * eff.expandSpeed;
      eff.mesh.scale.set(scale, scale, 1);
      const mat = eff.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - progress) * 0.72;
    }

    this.updateCameraTransform();
    this.renderer.render(this.scene, this.camera);
  }

  private updateCameraTransform(): void {
    const height = CAMERA_HEIGHT * this.zoomFactor;
    const offsetZ = BASE_CAMERA_OFFSET_Z * this.zoomFactor;
    this.camera.position.set(
      this.cameraTarget.x,
      height,
      this.cameraTarget.z + offsetZ
    );
    this.camera.lookAt(this.cameraTarget.x, 0, this.cameraTarget.z);
  }

  private readonly handleResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private readonly handleWheel = (event: WheelEvent): void => {
    const delta = event.deltaY > 0 ? 0.06 : -0.06;
    this.zoomFactor = THREE.MathUtils.clamp(this.zoomFactor + delta, 0.8, 1.25);
  };
}

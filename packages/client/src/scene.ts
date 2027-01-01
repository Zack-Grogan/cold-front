import * as THREE from "three";
import {
  ABILITY_Q_ARC_RAD,
  ABILITY_Q_RANGE,
  CAMERA_HEIGHT,
  CAMERA_PITCH_DEGREES,
  MELEE_ARC_RAD,
  MELEE_RANGE,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  WORLD_SIZE,
  type CombatVisualEvent,
  type FireSource,
  type PlayerSnapshot,
  type Vec2,
} from "@cold-front/shared";
import type { WorldSnapshot } from "./network";

interface PlayerVisual {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  localRing: THREE.Mesh;
  wrapRing: THREE.Mesh;
  sprintRing: THREE.Mesh;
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

export class ColdFrontScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly raycaster = new THREE.Raycaster();
  private readonly playerVisuals = new Map<string, PlayerVisual>();
  private readonly fireVisuals = new Map<string, FireVisual>();
  private readonly effects: TransientEffect[] = [];

  private readonly moveMarkerGroup: THREE.Group;
  private readonly moveMarkerRing: THREE.Mesh;

  private localSessionId = "";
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
    this.scene.fog = new THREE.Fog("#b8d4ec", 34, 92);

    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.5,
      180
    );
    this.updateCameraTransform();

    this.buildLights();
    this.buildSnowWorld();

    const marker = this.createMoveMarker();
    this.moveMarkerGroup = marker.group;
    this.moveMarkerRing = marker.ring;
    this.moveMarkerGroup.visible = false;
    this.scene.add(this.moveMarkerGroup);

    window.addEventListener("resize", this.handleResize);
    window.addEventListener("wheel", this.handleWheel, { passive: true });
  }

  private buildLights(): void {
    const hemi = new THREE.HemisphereLight("#e8f4ff", "#7fa2c2", 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight("#f5faff", 0.85);
    sun.position.set(18, 32, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    const d = 32;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);
  }

  private buildSnowWorld(): void {
    const groundGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE);
    const groundMat = new THREE.MeshStandardMaterial({
      color: "#e6f0f8",
      roughness: 0.95,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(WORLD_SIZE, WORLD_SIZE / 2, "#bdd3e6", "#d2e3f0");
    grid.position.y = 0.01;
    this.scene.add(grid);

    const borderMat = new THREE.MeshStandardMaterial({
      color: "#9dbbd6",
      roughness: 0.9,
    });
    const half = WORLD_SIZE / 2;
    const borderThickness = 0.8;
    const borderHeight = 0.6;
    const edges: Array<[number, number, number, number]> = [
      [0, -half, WORLD_SIZE + borderThickness, borderThickness],
      [0, half, WORLD_SIZE + borderThickness, borderThickness],
      [-half, 0, borderThickness, WORLD_SIZE],
      [half, 0, borderThickness, WORLD_SIZE],
    ];
    for (const [x, z, w, depth] of edges) {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(w, borderHeight, depth),
        borderMat
      );
      wall.position.set(x, borderHeight / 2, z);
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
      new THREE.MeshBasicMaterial({
        color: "#38bdf8",
        transparent: true,
        opacity: 0.95,
      })
    );
    centerDot.rotation.x = -Math.PI / 2;
    centerDot.position.y = 0.055;
    group.add(centerDot);

    return { group, ring };
  }

  /**
   * Intersects a pointer screen coordinate with the y = 0 snow plane.
   */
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

  /**
   * Projects a 3D world point to viewport CSS coordinates for floating damage/heat numbers.
   */
  worldToScreen(x: number, y: number, z: number): { x: number; y: number } | null {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
    };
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
    // Three.js RingGeometry angles start at +X and go CCW in XY; after rotating
    // -PI/2 around X, local +X stays +X and local +Y maps to -Z.
    // Our aimAngleRad has 0 along +Z and +PI/2 along +X, so convert to plane angle:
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

    this.effects.push({
      mesh,
      age: 0,
      duration,
      expandSpeed: 0.55,
    });
  }

  private spawnBurstRing(
    x: number,
    z: number,
    color: string,
    duration: number
  ): void {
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

    this.effects.push({
      mesh,
      age: 0,
      duration,
      expandSpeed: 3.4,
    });
  }

  applySnapshot(snapshot: WorldSnapshot): void {
    this.localSessionId = snapshot.sessionId;
    this.syncFires(snapshot.fires);
    this.syncPlayers(snapshot.players);

    const me = snapshot.players.find((p) => p.id === snapshot.sessionId);
    if (me && me.hasMoveTarget) {
      this.moveMarkerGroup.visible = true;
      this.moveMarkerGroup.position.set(me.moveTargetX, 0, me.moveTargetZ);
    } else {
      this.moveMarkerGroup.visible = false;
    }
  }

  private syncFires(fires: FireSource[]): void {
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

  private createFireVisual(fire: FireSource): FireVisual {
    const group = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.15, 0.35, 12),
      new THREE.MeshStandardMaterial({ color: "#5c4636", roughness: 0.9 })
    );
    base.position.y = 0.175;
    base.castShadow = true;
    base.receiveShadow = true;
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
        opacity: 0.55,
      })
    );
    warmRing.rotation.x = -Math.PI / 2;
    warmRing.position.y = 0.03;
    group.add(warmRing);

    const warmFill = new THREE.Mesh(
      new THREE.CircleGeometry(fire.warmRadius, 48),
      new THREE.MeshBasicMaterial({
        color: "#fb923c",
        transparent: true,
        opacity: 0.12,
      })
    );
    warmFill.rotation.x = -Math.PI / 2;
    warmFill.position.y = 0.02;
    group.add(warmFill);

    const light = new THREE.PointLight("#ff8c3a", 4.5, fire.warmRadius * 3.2, 1.5);
    light.position.set(0, 2.0, 0);
    group.add(light);

    return { group, flameMesh, light };
  }

  private syncPlayers(players: PlayerSnapshot[]): void {
    const activeIds = new Set<string>();
    for (const player of players) {
      activeIds.add(player.id);
      let visual = this.playerVisuals.get(player.id);
      if (!visual) {
        visual = this.createPlayerVisual(player);
        this.playerVisuals.set(player.id, visual);
        this.scene.add(visual.group);
      }

      visual.targetPos.set(player.x, 0, player.z);
      visual.targetRotY = player.rotationY;
      visual.baseColor = player.color;
      visual.isFrozen = player.isFrozen;
      visual.localRing.visible = player.id === this.localSessionId;
      visual.wrapRing.visible = player.wrapRemaining > 0;
      visual.sprintRing.visible = player.sprintRemaining > 0;
    }

    for (const [id, visual] of this.playerVisuals) {
      if (!activeIds.has(id)) {
        this.disposeObject(visual.group);
        this.scene.remove(visual.group);
        this.playerVisuals.delete(id);
      }
    }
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

  private createPlayerVisual(player: PlayerSnapshot): PlayerVisual {
    const group = new THREE.Group();
    group.position.set(player.x, 0, player.z);

    const capsuleLength = Math.max(0.2, PLAYER_HEIGHT - PLAYER_RADIUS * 2);
    const bodyMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(PLAYER_RADIUS, capsuleLength, 6, 12),
      new THREE.MeshStandardMaterial({
        color: player.color,
        roughness: 0.65,
        metalness: 0.05,
      })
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

    // Carried Wrap visual indicator (placeholder hide cylinder band)
    const wrapRing = new THREE.Mesh(
      new THREE.CylinderGeometry(PLAYER_RADIUS + 0.12, PLAYER_RADIUS + 0.16, 0.65, 12),
      new THREE.MeshStandardMaterial({
        color: "#8b5a2b",
        roughness: 0.9,
      })
    );
    wrapRing.position.y = PLAYER_HEIGHT * 0.45;
    wrapRing.visible = false;
    group.add(wrapRing);

    // Sprint ground ring indicator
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
    localRing.visible = player.id === this.localSessionId;
    group.add(localRing);

    return {
      group,
      bodyMesh,
      localRing,
      wrapRing,
      sprintRing,
      baseColor: player.color,
      isFrozen: player.isFrozen,
      hitFlashRemaining: 0,
      targetPos: new THREE.Vector3(player.x, 0, player.z),
      targetRotY: player.rotationY,
    };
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

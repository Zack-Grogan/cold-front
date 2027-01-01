import * as THREE from "three";
import {
  CAMERA_HEIGHT,
  CAMERA_PITCH_DEGREES,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  WORLD_SIZE,
  type FireSource,
  type PlayerSnapshot,
} from "@cold-front/shared";
import type { WorldSnapshot } from "./network";

interface PlayerVisual {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  localRing: THREE.Mesh;
  targetPos: THREE.Vector3;
  targetRotY: number;
}

interface FireVisual {
  group: THREE.Group;
  flameMesh: THREE.Mesh;
  light: THREE.PointLight;
}

const CAMERA_PITCH_RAD = THREE.MathUtils.degToRad(CAMERA_PITCH_DEGREES);
const BASE_CAMERA_OFFSET_Z = CAMERA_HEIGHT / Math.tan(CAMERA_PITCH_RAD);

export class ColdFrontScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly playerVisuals = new Map<string, PlayerVisual>();
  private readonly fireVisuals = new Map<string, FireVisual>();

  private localSessionId = "";
  private cameraTarget = new THREE.Vector3(0, 0, 0);
  private zoomFactor = 1.0;
  private elapsedSeconds = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#b8d4ec");
    this.scene.fog = new THREE.Fog("#b8d4ec", 32, 85);

    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.5,
      160
    );
    this.updateCameraTransform();

    this.buildLights();
    this.buildSnowWorld();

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
    // Flat snow-plane ground (placeholder geometry + flat color)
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

    // Subtle 2 m tile reference grid matching the 2 m x 2 m building spec
    const grid = new THREE.GridHelper(WORLD_SIZE, WORLD_SIZE / 2, "#bdd3e6", "#d2e3f0");
    grid.position.y = 0.01;
    this.scene.add(grid);

    // Low placeholder border walls marking the shard boundary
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

  applySnapshot(snapshot: WorldSnapshot): void {
    this.localSessionId = snapshot.sessionId;
    this.syncFires(snapshot.fires);
    this.syncPlayers(snapshot.players);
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

    // Base firepit stone/wood cylinder
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.15, 0.35, 12),
      new THREE.MeshStandardMaterial({ color: "#5c4636", roughness: 0.9 })
    );
    base.position.y = 0.175;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Placeholder flame cylinder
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

    // Warm-radius ring on snow plane so players see the exact heat recovery zone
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
      visual.localRing.visible = player.id === this.localSessionId;

      const mat = visual.bodyMesh.material as THREE.MeshStandardMaterial;
      mat.color.set(player.isFrozen ? "#7dd3fc" : player.color);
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

    // Small facing visor box so top-down orientation reads immediately
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 })
    );
    visor.position.set(0, PLAYER_HEIGHT * 0.72, PLAYER_RADIUS * 0.85);
    group.add(visor);

    // Subtle ground ring under the local player's capsule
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

      if (id === this.localSessionId) {
        this.cameraTarget.lerp(visual.group.position, 1 - Math.exp(-10 * dtSeconds));
      }
    }

    // Gentle placeholder flame pulse
    for (const visual of this.fireVisuals.values()) {
      const pulse = 1 + Math.sin(this.elapsedSeconds * 7.5) * 0.08;
      visual.flameMesh.scale.set(1, pulse, 1);
      visual.light.intensity = 4.2 + Math.sin(this.elapsedSeconds * 9.0) * 0.5;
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

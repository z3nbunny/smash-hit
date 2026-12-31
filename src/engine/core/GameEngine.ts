import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { CAMERA_CONFIG, ENGINE_CONFIG } from '../config/constants';
import { TuningManager, type TuningConfig } from '../config/TuningManager';
import { CameraRig } from './CameraRig';
import { DeckNavigator, type DeckNavCommand } from './DeckNavigator';
import { InputManager } from './InputManager';
import { Entity } from '../entities/Entity';
import { GreyboxProp } from '../entities/GreyboxProp';
import { GreyboxApartment } from '../stage/GreyboxApartment';

/**
 * Core 60Hz deterministic simulation & Three.js rendering orchestrator.
 *
 * Strictly decoupled from React: UI state changes enter via setter methods and
 * leave via lightweight callback hooks wired inside the `/src/bridge` boundary.
 */
export class GameEngine {
  private static instance: GameEngine | null = null;
  private static rapierInitPromise: Promise<void> | null = null;

  private readonly tuning = TuningManager.getInstance();
  private readonly deckNavigator = new DeckNavigator();
  private unsubscribeTuning: (() => void) | null = null;

  private onTuningToggle: ((slot: number) => void) | null = null;
  private onPauseToggle: (() => void) | null = null;
  private onDeckNavCommand: ((cmd: DeckNavCommand) => void) | null = null;

  private scene: THREE.Scene | null = null;
  private cameraRig: CameraRig | null = null;
  private inputManager: InputManager | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private world: RAPIER.World | null = null;
  private apartment: GreyboxApartment | null = null;

  private readonly entities = new Map<string, Entity>();
  private readonly trackedPositions: THREE.Vector3[] = [];

  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private tickCount = 0;
  private sessionId = 0;
  private isRunning = false;

  private simulationFrozen = false;
  private deckOwnerSlot: number | null = null;
  private backdropHex = '#e6e0d5';

  // Temporary sandbox verification state (replaced by Fighter FSM in #28)
  private debugYawBias = 0;
  private readonly heldDebugKeys = new Set<string>();
  private testBlockAirJumpsUsed = 0;

  private constructor() {}

  public static getInstance(): GameEngine {
    if (!GameEngine.instance) {
      GameEngine.instance = new GameEngine();
    }
    return GameEngine.instance;
  }

  public setOnTuningToggle(callback: ((slot: number) => void) | null): void {
    this.onTuningToggle = callback;
  }

  public setOnPauseToggle(callback: (() => void) | null): void {
    this.onPauseToggle = callback;
  }

  public setOnDeckNavCommand(callback: ((cmd: DeckNavCommand) => void) | null): void {
    this.onDeckNavCommand = callback;
  }

  public setSimulationFrozen(frozen: boolean): void {
    this.simulationFrozen = frozen;
  }

  /**
   * Assigns which player controller slot currently owns the Tuning Deck.
   * While assigned, that slot's inputs route exclusively to {@link DeckNavigator}
   * while the player's physical body continues simulating live in the room.
   */
  public setDeckOwnerSlot(slot: number | null): void {
    if (this.deckOwnerSlot !== slot) {
      this.deckOwnerSlot = slot;
      this.deckNavigator.reset();
    }
  }

  /**
   * Updates the 3D void color behind the apartment from the active ThemeBlueprint.
   */
  public setBackdropColor(hexColor: string): void {
    this.backdropHex = hexColor;
    if (this.scene) {
      this.scene.background = new THREE.Color(hexColor);
    }
  }

  public async init(canvas: HTMLCanvasElement): Promise<void> {
    this.dispose();
    const currentSession = ++this.sessionId;

    if (!GameEngine.rapierInitPromise) {
      GameEngine.rapierInitPromise = RAPIER.init();
    }
    await GameEngine.rapierInitPromise;

    if (currentSession !== this.sessionId) {
      return;
    }

    const config = this.tuning.getConfig();

    // 1. Three.js Scene & Theme-Synced Studio Backdrop
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(this.backdropHex);
    this.scene = scene;

    // 2. Constrained Pivot CameraRig & 4-Player InputManager
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    this.cameraRig = new CameraRig(width / height);
    this.inputManager = new InputManager();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    // 4. Warm Daylight-Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x7d7468, 0.85);
    scene.add(hemiLight);

    const overheadLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
    overheadLight.position.set(2.5, 9, 3.5);
    overheadLight.castShadow = true;
    overheadLight.shadow.mapSize.set(1024, 1024);
    overheadLight.shadow.camera.near = 1;
    overheadLight.shadow.camera.far = 24;
    overheadLight.shadow.camera.left = -7;
    overheadLight.shadow.camera.right = 7;
    overheadLight.shadow.camera.top = 7;
    overheadLight.shadow.camera.bottom = -7;
    scene.add(overheadLight);

    // 5. Rapier3D Physics World
    const world = new RAPIER.World({ x: 0, y: config.world.gravity, z: 0 });
    world.timestep = ENGINE_CONFIG.FIXED_DT;
    this.world = world;

    // 6. Greybox Loft Apartment (default 6.2m ceiling) & Verification Props
    this.apartment = new GreyboxApartment(scene, world, config.world.roomHeight);
    this.spawnGreyboxTestProps(scene, world, config);

    // 7. Subscribe to live TuningDeck changes
    this.unsubscribeTuning = this.tuning.subscribe(this.handleTuningChange);

    // 8. Listeners & 60Hz Loop
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleDebugKeyDown);
    window.addEventListener('keyup', this.handleDebugKeyUp);

    this.lastTime = performance.now();
    this.accumulator = 0;
    this.tickCount = 0;
    this.debugYawBias = 0;
    this.testBlockAirJumpsUsed = 0;
    this.isRunning = true;
    this.rafId = requestAnimationFrame(this.loop);

    console.info(
      `[GameEngine] Initialized (${ENGINE_CONFIG.TICK_RATE}Hz, ${config.world.roomHeight}m loft). Select/Tab: Tuning Deck | Start/Esc: Pause.`
    );
  }

  public addEntity(entity: Entity): void {
    this.entities.set(entity.id, entity);
  }

  public getTickCount(): number {
    return this.tickCount;
  }

  private handleTuningChange = (config: TuningConfig): void => {
    if (!this.world || !this.scene) return;

    this.world.gravity = { x: 0, y: config.world.gravity, z: 0 };

    for (const entity of this.entities.values()) {
      const count = entity.rigidBody.numColliders();
      for (let i = 0; i < count; i++) {
        entity.rigidBody.collider(i).setRestitution(config.world.propRestitution);
      }
      entity.rigidBody.wakeUp();
    }

    if (this.apartment && Math.abs(this.apartment.roomHeight - config.world.roomHeight) > 0.01) {
      this.apartment.dispose(this.scene, this.world);
      this.apartment = new GreyboxApartment(this.scene, this.world, config.world.roomHeight);

      const safeMaxY = config.world.roomHeight - 0.6;
      for (const entity of this.entities.values()) {
        const pos = entity.rigidBody.translation();
        if (pos.y > safeMaxY) {
          entity.rigidBody.setTranslation({ x: pos.x, y: safeMaxY, z: pos.z }, true);
        }
      }
    }
  };

  private spawnGreyboxTestProps(
    scene: THREE.Scene,
    world: RAPIER.World,
    config: TuningConfig
  ): void {
    const dropA = new GreyboxProp(scene, world, {
      id: 'test_prop_1',
      size: [0.7, 0.7, 0.7],
      position: [-2.4, 3.2, -1.2],
      color: 0x3e6990,
      restitution: config.world.propRestitution,
    });
    dropA.rigidBody.setAngvel({ x: 2.5, y: 1.2, z: -1.8 }, true);
    this.addEntity(dropA);

    const dropB = new GreyboxProp(scene, world, {
      id: 'test_prop_2',
      size: [0.55, 0.9, 0.55],
      position: [2.4, 2.4, 1.4],
      color: 0xc85a32,
      restitution: config.world.propRestitution,
    });
    dropB.rigidBody.setLinvel({ x: -2.2, y: 0, z: 0.5 }, true);
    this.addEntity(dropB);
  }

  private loop = (now: number): void => {
    if (!this.isRunning) return;
    this.rafId = requestAnimationFrame(this.loop);

    const frameTime = Math.min(
      (now - this.lastTime) / 1000,
      ENGINE_CONFIG.MAX_FRAME_TIME
    );
    this.lastTime = now;
    this.accumulator += frameTime;

    while (this.accumulator >= ENGINE_CONFIG.FIXED_DT) {
      this.fixedUpdate(ENGINE_CONFIG.FIXED_DT);
      this.accumulator -= ENGINE_CONFIG.FIXED_DT;
    }

    const alpha = this.simulationFrozen ? 1 : this.accumulator / ENGINE_CONFIG.FIXED_DT;
    this.render(alpha, frameTime);
  };

  private fixedUpdate(dt: number): void {
    if (!this.world || !this.inputManager) return;

    // 1. Always poll inputs so Start/Select and controller deck navigation work even while frozen
    this.inputManager.poll();

    for (const input of this.inputManager.getAllInputs()) {
      if (!input.connected) continue;

      if (input.buttons.start.justPressed) {
        this.onPauseToggle?.();
      }

      if (input.buttons.select.justPressed) {
        this.onTuningToggle?.(input.slot);
        break;
      }
    }

    // 2. Route owning player's controller inputs exclusively to the Tuning Deck
    if (this.deckOwnerSlot !== null) {
      const ownerInput = this.inputManager.getPlayerInput(this.deckOwnerSlot);
      if (ownerInput.connected) {
        const navCommands = this.deckNavigator.poll(ownerInput);
        for (const cmd of navCommands) {
          this.onDeckNavCommand?.(cmd);
        }
      }
    }

    // 3. Skip physics stepping while explicitly paused/frozen via Start or Deck switch
    if (this.simulationFrozen) {
      return;
    }

    this.handleInputVerification();

    // Temporary debug camera pivot testing (Q / E)
    const maxYawRad = THREE.MathUtils.degToRad(CAMERA_CONFIG.MAX_YAW_DEG);
    const pivotSpeed = 1.4;
    if (this.heldDebugKeys.has('KeyQ')) {
      this.debugYawBias = Math.max(this.debugYawBias - pivotSpeed * dt, -maxYawRad);
    }
    if (this.heldDebugKeys.has('KeyE')) {
      this.debugYawBias = Math.min(this.debugYawBias + pivotSpeed * dt, maxYawRad);
    }

    // 4. Capture transforms & step entity logic
    for (const entity of this.entities.values()) {
      entity.capturePreviousTransform();
      entity.fixedUpdate(dt);
    }

    // 5. Step Rapier physics at 60Hz
    this.world.step();
    this.tickCount += 1;
  }

  /**
   * Temporary verification harness hooked to live TuningManager parameters.
   * Demonstrates live-physics input detach when Slot 0 owns the Tuning Deck.
   */
  private handleInputVerification(): void {
    if (!this.inputManager) return;

    // Input detaches while P1 owns the Tuning Deck, but Rapier physics keep running live
    if (this.deckOwnerSlot === 0) return;

    const p1 = this.inputManager.getPlayerInput(0);
    const testBlock = this.entities.get('test_prop_1');
    if (!p1.connected || !testBlock) return;

    const loco = this.tuning.getConfig().locomotion;
    const pos = testBlock.rigidBody.translation();
    const isNearFloor = pos.y <= 0.42;

    if (isNearFloor) {
      this.testBlockAirJumpsUsed = 0;
    }

    if (p1.moveX !== 0 || p1.moveZ !== 0) {
      const vel = testBlock.rigidBody.linvel();
      testBlock.rigidBody.setLinvel(
        { x: p1.moveX * loco.runSpeed, y: vel.y, z: p1.moveZ * loco.runSpeed },
        true
      );
    }

    if (p1.buttons.a.justPressed) {
      const canAirJump =
        loco.infiniteAirJumps || this.testBlockAirJumpsUsed < loco.maxAirJumps;

      if (isNearFloor || canAirJump) {
        if (!isNearFloor && !loco.infiniteAirJumps) {
          this.testBlockAirJumpsUsed += 1;
        }
        const vel = testBlock.rigidBody.linvel();
        testBlock.rigidBody.setLinvel(
          { x: vel.x, y: loco.fullHopVy, z: vel.z },
          true
        );
      }
    }
  }

  private render(alpha: number, renderDt: number): void {
    if (!this.renderer || !this.scene || !this.cameraRig || !this.apartment) return;

    this.trackedPositions.length = 0;
    for (const entity of this.entities.values()) {
      entity.syncVisual(alpha);
      this.trackedPositions.push(entity.mesh.position);
    }

    this.cameraRig.update(
      renderDt,
      this.trackedPositions,
      this.apartment.getOccludableMeshes(),
      this.debugYawBias
    );

    this.renderer.render(this.scene, this.cameraRig.camera);
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.cameraRig) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.cameraRig.resize(width, height);
    this.renderer.setSize(width, height, false);
  };

  private handleDebugKeyDown = (event: KeyboardEvent): void => {
    this.heldDebugKeys.add(event.code);
  };

  private handleDebugKeyUp = (event: KeyboardEvent): void => {
    this.heldDebugKeys.delete(event.code);
  };

  public dispose(): void {
    this.sessionId += 1;
    this.isRunning = false;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.unsubscribeTuning) {
      this.unsubscribeTuning();
      this.unsubscribeTuning = null;
    }

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleDebugKeyDown);
    window.removeEventListener('keyup', this.handleDebugKeyUp);
    this.heldDebugKeys.clear();

    if (this.inputManager) {
      this.inputManager.dispose();
      this.inputManager = null;
    }

    if (this.scene && this.world) {
      for (const entity of this.entities.values()) {
        entity.dispose(this.scene, this.world);
      }
      this.entities.clear();

      if (this.apartment) {
        this.apartment.dispose(this.scene, this.world);
        this.apartment = null;
      }
    }

    if (this.world) {
      this.world.free();
      this.world = null;
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    this.scene = null;
    this.cameraRig = null;
  }
}
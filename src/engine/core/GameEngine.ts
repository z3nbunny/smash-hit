import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { CAMERA_CONFIG, ENGINE_CONFIG } from '../config/constants';
import { CameraRig } from './CameraRig';
import { InputManager, type ActionButton } from './InputManager';
import { Entity } from '../entities/Entity';
import { GreyboxProp } from '../entities/GreyboxProp';
import { GreyboxApartment } from '../stage/GreyboxApartment';

const LOGGED_BUTTONS: readonly ActionButton[] = [
  'a',
  'b',
  'x',
  'y',
  'lb',
  'rb',
  'lt',
  'rt',
];

export class GameEngine {
  private static instance: GameEngine | null = null;
  private static rapierInitPromise: Promise<void> | null = null;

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

  // Temporary debug camera pivot (Q / E) until match camera polish
  private debugYawBias = 0;
  private readonly heldDebugKeys = new Set<string>();

  private constructor() {}

  public static getInstance(): GameEngine {
    if (!GameEngine.instance) {
      GameEngine.instance = new GameEngine();
    }
    return GameEngine.instance;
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

    // 1. Three.js Scene & Void Background
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b10);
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

    // 4. Lighting
    const hemiLight = new THREE.HemisphereLight(0xf5efe6, 0x2a2730, 0.65);
    scene.add(hemiLight);

    const overheadLight = new THREE.DirectionalLight(0xfff1dc, 1.4);
    overheadLight.position.set(2.5, 7, 3.5);
    overheadLight.castShadow = true;
    overheadLight.shadow.mapSize.set(1024, 1024);
    overheadLight.shadow.camera.near = 1;
    overheadLight.shadow.camera.far = 20;
    overheadLight.shadow.camera.left = -7;
    overheadLight.shadow.camera.right = 7;
    overheadLight.shadow.camera.top = 7;
    overheadLight.shadow.camera.bottom = -7;
    scene.add(overheadLight);

    // 5. Rapier3D Physics World
    const world = new RAPIER.World({ x: 0, y: ENGINE_CONFIG.GRAVITY, z: 0 });
    world.timestep = ENGINE_CONFIG.FIXED_DT;
    this.world = world;

    // 6. Greybox Windowless Apartment & Physics Verification Props
    this.apartment = new GreyboxApartment(scene, world);
    this.spawnGreyboxTestProps(scene, world);

    // 7. Listeners & 60Hz Loop
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleDebugKeyDown);
    window.addEventListener('keyup', this.handleDebugKeyUp);

    this.lastTime = performance.now();
    this.accumulator = 0;
    this.tickCount = 0;
    this.debugYawBias = 0;
    this.isRunning = true;
    this.rafId = requestAnimationFrame(this.loop);

    console.info(
      `[GameEngine] Initialized (${ENGINE_CONFIG.TICK_RATE}Hz). Wake up a controller or use WASD + Space/J/K/L/U/O/Shift.`
    );
  }

  public addEntity(entity: Entity): void {
    this.entities.set(entity.id, entity);
  }

  public getTickCount(): number {
    return this.tickCount;
  }

  private spawnGreyboxTestProps(scene: THREE.Scene, world: RAPIER.World): void {
    const dropA = new GreyboxProp(scene, world, {
      id: 'test_prop_1',
      size: [0.7, 0.7, 0.7],
      position: [-2.4, 3.2, -1.2],
      color: 0x4c8bf5,
      restitution: 0.45,
    });
    dropA.rigidBody.setAngvel({ x: 2.5, y: 1.2, z: -1.8 }, true);
    this.addEntity(dropA);

    const dropB = new GreyboxProp(scene, world, {
      id: 'test_prop_2',
      size: [0.55, 0.9, 0.55],
      position: [2.4, 2.4, 1.4],
      color: 0xe05252,
      restitution: 0.35,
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

    const alpha = this.accumulator / ENGINE_CONFIG.FIXED_DT;
    this.render(alpha, frameTime);
  };

  private fixedUpdate(dt: number): void {
    if (!this.world || !this.inputManager) return;

    // 1. Poll 4-player Gamepad / Keyboard inputs
    this.inputManager.poll();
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

    // 2. Capture transforms & step entity logic
    for (const entity of this.entities.values()) {
      entity.capturePreviousTransform();
      entity.fixedUpdate(dt);
    }

    // 3. Step Rapier physics at 60Hz
    this.world.step();
    this.tickCount += 1;
  }

  /**
   * Temporary #27 verification harness: lets you push the blue block with Stick/WASD,
   * pop it with A/Space, and inspect frame-exact heldFrames in DevTools Console.
   * Replaced by Fighter FSM in #28.
   */
  private handleInputVerification(): void {
    if (!this.inputManager) return;

    const p1 = this.inputManager.getPlayerInput(0);
    const testBlock = this.entities.get('test_prop_1');

    if (p1.connected && testBlock) {
      if (p1.moveX !== 0 || p1.moveZ !== 0) {
        const vel = testBlock.rigidBody.linvel();
        testBlock.rigidBody.setLinvel(
          { x: p1.moveX * 6, y: vel.y, z: p1.moveZ * 6 },
          true
        );
      }

      if (p1.buttons.a.justPressed) {
        const vel = testBlock.rigidBody.linvel();
        testBlock.rigidBody.setLinvel({ x: vel.x, y: 9.5, z: vel.z }, true);
      }
    }

    for (const input of this.inputManager.getAllInputs()) {
      if (!input.connected) continue;
      for (const btnName of LOGGED_BUTTONS) {
        const btn = input.buttons[btnName];
        if (btn.justReleased) {
          console.info(
            `[Input P${input.slot + 1} (${input.source})] ${btnName.toUpperCase()} released after ${btn.lastHeldFrames}f`
          );
        }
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
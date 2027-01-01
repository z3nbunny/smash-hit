import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { Entity } from "./Entity";
import type { PlayerInputState } from "../core/InputManager";
import { TuningManager } from "../config/TuningManager";

export type FighterState =
  | "Idle"
  | "Run"
  | "JumpSquat"
  | "Airborne"
  | "DiveWindup"
  | "Dive"
  | "StoneSink"
  | "Prone";

export interface FighterSpawnOptions {
  slot: number;
  position: [number, number, number];
  color: number;
  restitution: number;
}

const FLOOR_CONTACT_EPSILON = 0.58;
const SHORT_DIVE_VY = -8.5;
const FULL_DIVE_VY = -16.5;
const DIVE_MAX_FRAMES = 26;
const DIVE_WINDUP_DEFAULT_FRAMES = 4;
const STONE_SINK_TERMINAL_VY = -28.0;
const STONE_SINK_IMPACT_THRESHOLD = -11.5;
const PRONE_SLIDE_DECAY = 0.84;
const PRONE_MIN_FRAMES = 8;
const PRONE_MAX_FRAMES = 34;

/**
 * Controllable 3D arena fighter entity backed by a Rapier3D dynamic body.
 *
 * Reads live parameters from {@link TuningManager} each 60Hz tick so balance
 * edits in the Tuning Deck take effect without recreating entities.
 */
export class Fighter extends Entity {
  public readonly slot: number;
  public state: FighterState = "Idle";

  private readonly tuning = TuningManager.getInstance();
  private readonly baseMeshScale = new THREE.Vector3(1, 1, 1);

  private latestInput: PlayerInputState | null = null;
  private inputDetached = false;

  private jumpSquatFramesRemaining = 0;
  private jumpHeldDuringSquat = false;
  private jumpSquatElapsedFrames = 0;
  private airJumpsUsed = 0;

  private diveWindupFramesRemaining = 0;
  private diveHeldDuringWindup = false;
  private diveWindupElapsedFrames = 0;
  private diveFramesRemaining = 0;
  private enteredAirFromDive = false;

  private proneFrames = 0;
  private lastImpactSpeed = 0;

  constructor(
    scene: THREE.Scene,
    world: RAPIER.World,
    options: FighterSpawnOptions,
  ) {
    const size: [number, number, number] = [0.7, 1.0, 0.7];
    const [x, y, z] = options.position;

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size[0], size[1], size[2]),
      new THREE.MeshStandardMaterial({
        color: options.color,
        flatShading: true,
        roughness: 0.4,
        metalness: 0.08,
      }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y, z)
      .lockRotations()
      .setCcdEnabled(true);
    const rigidBody = world.createRigidBody(bodyDesc);

    const colliderDesc = RAPIER.ColliderDesc.cuboid(
      size[0] / 2,
      size[1] / 2,
      size[2] / 2,
    )
      .setRestitution(options.restitution)
      .setFriction(0.55);
    world.createCollider(colliderDesc, rigidBody);

    super(`fighter_p${options.slot + 1}`, mesh, rigidBody);
    this.slot = options.slot;
  }

  /**
   * Supplies the latest 60Hz slot input and whether the Tuning Deck owns this slot.
   */
  public setInput(input: PlayerInputState, inputDetached: boolean): void {
    this.inputDetached = inputDetached;
    this.latestInput = input;
  }

  /**
   * Peak downward speed (m/s, positive) recorded on the most recent sink/dive landing.
   * Reserved for `#37`/`#38` floor-tile impact damage hooks.
   */
  public getLastImpactSpeed(): number {
    return this.lastImpactSpeed;
  }

  public fixedUpdate(dt: number): void {
    const config = this.tuning.getConfig();
    const loco = config.locomotion;
    const gravity = config.world.gravity;

    const pos = this.rigidBody.translation();
    const vel = this.rigidBody.linvel();
    const grounded = pos.y <= FLOOR_CONTACT_EPSILON && Math.abs(vel.y) < 1.35;

    if (grounded && this.state !== "JumpSquat" && this.state !== "Prone") {
      this.airJumpsUsed = 0;
    }

    const input =
      !this.inputDetached && this.latestInput?.connected
        ? this.latestInput
        : null;
    const moveX = input ? input.moveX : 0;
    const moveZ = input ? input.moveZ : 0;
    const hasMove = Math.hypot(moveX, moveZ) > 0.05;
    const wantsSink = Boolean(
      input && (input.buttons.lt.isHeld || input.buttons.rt.isHeld),
    );

    switch (this.state) {
      case "Idle":
      case "Run": {
        this.setVisualPose("upright");
        if (!grounded) {
          this.state = "Airborne";
          break;
        }
        this.applyHorizontalVelocity(moveX, moveZ, loco.runSpeed, vel.y);
        this.state = hasMove ? "Run" : "Idle";

        if (input?.buttons.a.justPressed) {
          this.beginJumpSquat(loco.jumpSquatFrames, input.buttons.a.isHeld);
        }
        break;
      }

      case "JumpSquat": {
        this.setVisualPose("squat");
        if (input?.buttons.a.justReleased) {
          this.jumpHeldDuringSquat = false;
        }
        if (this.jumpHeldDuringSquat) {
          this.jumpSquatElapsedFrames += 1;
        }
        this.applyHorizontalVelocity(moveX, moveZ, loco.runSpeed * 0.85, vel.y);
        this.advanceJumpSquat(
          loco.jumpSquatFrames,
          loco.shortHopVy,
          loco.fullHopVy,
          vel.x,
          vel.z,
        );
        break;
      }

      case "Airborne": {
        this.setVisualPose("upright");
        if (wantsSink && vel.y <= 1.5) {
          this.state = "StoneSink";
          break;
        }

        if (input?.buttons.y.justPressed) {
          this.beginDiveWindup(loco.diveWindupFrames, input.buttons.y.isHeld);
          break;
        }

        const airDrag = 1 - config.world.airFriction;
        const targetVx = hasMove ? moveX * loco.runSpeed : vel.x * airDrag;
        const targetVz = hasMove ? moveZ * loco.runSpeed : vel.z * airDrag;
        this.rigidBody.setLinvel({ x: targetVx, y: vel.y, z: targetVz }, true);

        this.tryAirJump(
          input,
          loco.infiniteAirJumps,
          loco.maxAirJumps,
          loco.fullHopVy,
          targetVx,
          targetVz,
        );

        if (grounded) {
          this.handleLanding(vel.y, false);
        }
        break;
      }

      case "DiveWindup": {
        this.setVisualPose("squat");
        if (input?.buttons.y.justReleased) {
          this.diveHeldDuringWindup = false;
        }
        if (this.diveHeldDuringWindup) {
          this.diveWindupElapsedFrames += 1;
        }

        const airDrag = 1 - config.world.airFriction;
        const holdVx = hasMove
          ? moveX * loco.diveHorizontalSpeed
          : vel.x * airDrag;
        const holdVz = hasMove
          ? moveZ * loco.diveHorizontalSpeed
          : vel.z * airDrag;
        this.rigidBody.setLinvel(
          { x: holdVx, y: vel.y * 0.4, z: holdVz },
          true,
        );

        this.diveWindupFramesRemaining -= 1;
        if (this.diveWindupFramesRemaining <= 0) {
          const effectiveHold = this.diveHeldDuringWindup
            ? Math.max(loco.diveWindupFrames, this.diveWindupElapsedFrames)
            : Math.max(1, this.diveWindupElapsedFrames);
          const t = this.computeHoldCurve(effectiveHold, loco.diveWindupFrames);
          const launchVy =
            loco.shortDiveVy + (loco.fullDiveVy - loco.shortDiveVy) * t;

          const launchVx = moveX * loco.diveHorizontalSpeed;
          const launchVz = moveZ * loco.diveHorizontalSpeed;

          this.diveFramesRemaining = loco.diveMaxFrames;
          this.enteredAirFromDive = false;
          this.rigidBody.setLinvel(
            { x: launchVx, y: launchVy, z: launchVz },
            true,
          );
          this.state = "Dive";
        }

        if (grounded) {
          this.handleLanding(vel.y, false);
        }
        break;
      }

      case "Dive": {
        this.setVisualPose("dive");
        this.diveFramesRemaining -= 1;

        const airDrag = 1 - config.world.airFriction;
        const driftSpeed = loco.runSpeed * loco.diveAirDriftMult;
        const targetVx = hasMove ? moveX * driftSpeed : vel.x * airDrag;
        const targetVz = hasMove ? moveZ * driftSpeed : vel.z * airDrag;
        const nextVy = Math.max(
          vel.y + gravity * 0.35 * dt,
          STONE_SINK_TERMINAL_VY,
        );

        this.rigidBody.setLinvel({ x: targetVx, y: nextVy, z: targetVz }, true);

        if (wantsSink) {
          this.state = "StoneSink";
          break;
        }

        if (grounded) {
          this.handleLanding(vel.y, true);
          break;
        }

        if (this.diveFramesRemaining <= 0) {
          this.enteredAirFromDive = true;
          this.state = "Airborne";
        }
        break;
      }

      case "StoneSink": {
        this.setVisualPose("sink");
        const extraAccel =
          gravity * Math.max(0, loco.stoneSinkGravityMult - 1) * dt;
        const nextVy = Math.max(vel.y + extraAccel, STONE_SINK_TERMINAL_VY);
        const targetVx = hasMove ? moveX * loco.runSpeed * 0.45 : vel.x * 0.94;
        const targetVz = hasMove ? moveZ * loco.runSpeed * 0.45 : vel.z * 0.94;
        this.rigidBody.setLinvel({ x: targetVx, y: nextVy, z: targetVz }, true);

        if (grounded) {
          this.handleLanding(vel.y, true);
        } else if (!wantsSink && this.diveFramesRemaining <= 0) {
          this.state = "Airborne";
        }
        break;
      }

      case "Prone": {
        this.setVisualPose("prone");
        this.proneFrames += 1;

        const slideVx = vel.x * PRONE_SLIDE_DECAY;
        const slideVz = vel.z * PRONE_SLIDE_DECAY;
        this.rigidBody.setLinvel({ x: slideVx, y: vel.y, z: slideVz }, true);

        const canCancel = this.proneFrames >= PRONE_MIN_FRAMES;
        if (canCancel && input?.buttons.a.justPressed) {
          this.beginJumpSquat(loco.jumpSquatFrames, input.buttons.a.isHeld);
          break;
        }

        const speedSq = slideVx * slideVx + slideVz * slideVz;
        const settled =
          this.proneFrames >= PRONE_MAX_FRAMES ||
          (canCancel && speedSq < 0.35 && !hasMove);
        if (settled) {
          this.setVisualPose("upright");
          this.state = hasMove ? "Run" : "Idle";
        }
        break;
      }
    }
  }

  private beginJumpSquat(frames: number, isHeld: boolean): void {
    this.jumpSquatFramesRemaining = Math.max(1, frames);
    this.jumpSquatElapsedFrames = 0;
    this.jumpHeldDuringSquat = isHeld;
    this.state = "JumpSquat";
  }

  private beginDiveWindup(frames: number, isHeld: boolean): void {
    this.diveWindupFramesRemaining = Math.max(
      1,
      frames || DIVE_WINDUP_DEFAULT_FRAMES,
    );
    this.diveWindupElapsedFrames = 0;
    this.diveHeldDuringWindup = isHeld;
    this.state = "DiveWindup";
  }

  private tryAirJump(
    input: PlayerInputState | null,
    infiniteAirJumps: boolean,
    maxAirJumps: number,
    fullHopVy: number,
    vx: number,
    vz: number,
  ): void {
    if (!input?.buttons.a.justPressed) return;
    const canAirJump = infiniteAirJumps || this.airJumpsUsed < maxAirJumps;
    if (!canAirJump) return;

    if (!infiniteAirJumps) {
      this.airJumpsUsed += 1;
    }
    this.diveFramesRemaining = 0;
    this.enteredAirFromDive = false;
    this.rigidBody.setLinvel({ x: vx, y: fullHopVy, z: vz }, true);
  }

  private handleLanding(impactVy: number, fromDiveOrSink: boolean): void {
    this.airJumpsUsed = 0;
    this.diveFramesRemaining = 0;
    this.lastImpactSpeed = Math.max(0, -impactVy);

    const heavyImpact = impactVy <= STONE_SINK_IMPACT_THRESHOLD;
    if (fromDiveOrSink || this.enteredAirFromDive || heavyImpact) {
      this.enteredAirFromDive = false;
      this.proneFrames = 0;
      this.state = "Prone";
      return;
    }

    this.state = "Idle";
  }

  private advanceJumpSquat(
    windowFrames: number,
    shortHopVy: number,
    fullHopVy: number,
    vx: number,
    vz: number,
  ): void {
    this.jumpSquatFramesRemaining -= 1;
    if (this.jumpSquatFramesRemaining > 0) return;

    const effectiveHold = this.jumpHeldDuringSquat
      ? Math.max(windowFrames, this.jumpSquatElapsedFrames)
      : Math.max(1, this.jumpSquatElapsedFrames);
    const t = this.computeHoldCurve(effectiveHold, windowFrames);
    const launchVy = shortHopVy + (fullHopVy - shortHopVy) * t;

    this.rigidBody.setLinvel({ x: vx, y: launchVy, z: vz }, true);
    this.airJumpsUsed = 0;
    this.diveFramesRemaining = 0;
    this.enteredAirFromDive = false;
    this.state = "Airborne";
  }

  private applyHorizontalVelocity(
    moveX: number,
    moveZ: number,
    speed: number,
    currentVy: number,
  ): void {
    this.rigidBody.setLinvel(
      { x: moveX * speed, y: currentVy, z: moveZ * speed },
      true,
    );
  }

  private computeHoldCurve(
    heldFrames: number,
    windowFrames: number,
    exponent = 0.8,
  ): number {
    const denom = Math.max(1, windowFrames - 1);
    const rawT = Math.min(Math.max((heldFrames - 1) / denom, 0), 1);
    return Math.pow(rawT, exponent);
  }

  private setVisualPose(
    pose: "upright" | "squat" | "dive" | "sink" | "prone",
  ): void {
    if (pose === "prone") {
      this.mesh.scale.set(
        this.baseMeshScale.x * 1.22,
        this.baseMeshScale.y * 0.48,
        this.baseMeshScale.z * 1.22,
      );
      return;
    }
    if (pose === "squat") {
      this.mesh.scale.set(
        this.baseMeshScale.x * 1.12,
        this.baseMeshScale.y * 0.76,
        this.baseMeshScale.z * 1.12,
      );
      return;
    }
    if (pose === "sink") {
      this.mesh.scale.set(
        this.baseMeshScale.x * 0.88,
        this.baseMeshScale.y * 1.18,
        this.baseMeshScale.z * 0.88,
      );
      return;
    }
    if (pose === "dive") {
      this.mesh.scale.set(
        this.baseMeshScale.x * 0.94,
        this.baseMeshScale.y * 0.94,
        this.baseMeshScale.z * 1.16,
      );
      return;
    }
    this.mesh.scale.copy(this.baseMeshScale);
  }
}

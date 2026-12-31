import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { Entity } from "./Entity";
import type { PlayerInputState } from "../core/InputManager";
import { TuningManager } from "../config/TuningManager";

export type FighterState = "Idle" | "Run" | "JumpSquat" | "Airborne";

export interface FighterSpawnOptions {
  slot: number;
  position: [number, number, number];
  color: number;
  restitution: number;
}

const FLOOR_CONTACT_EPSILON = 0.56;

export class Fighter extends Entity {
  public readonly slot: number;
  public state: FighterState = "Idle";

  private readonly tuning = TuningManager.getInstance();
  private jumpSquatFramesRemaining = 0;
  private jumpHeldDuringSquat = false;
  private airJumpsUsed = 0;
  private inputDetached = false;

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

  public setInput(input: PlayerInputState, inputDetached: boolean): void {
    this.inputDetached = inputDetached;
    this.latestInput = input;
  }

  private latestInput: PlayerInputState | null = null;

  public fixedUpdate(_dt: number): void {
    const loco = this.tuning.getConfig().locomotion;
    const pos = this.rigidBody.translation();
    const vel = this.rigidBody.linvel();
    const grounded = pos.y <= FLOOR_CONTACT_EPSILON && Math.abs(vel.y) < 1.2;

    if (grounded && this.state !== "JumpSquat") {
      this.airJumpsUsed = 0;
    }

    if (
      this.inputDetached ||
      !this.latestInput ||
      !this.latestInput.connected
    ) {
      if (this.state === "JumpSquat") {
        this.advanceJumpSquat(loco.shortHopVy, loco.fullHopVy, vel.x, vel.z);
      } else {
        this.state = grounded ? "Idle" : "Airborne";
      }
      return;
    }

    const input = this.latestInput;
    const hasMove = Math.hypot(input.moveX, input.moveZ) > 0.05;

    switch (this.state) {
      case "Idle":
      case "Run": {
        if (!grounded) {
          this.state = "Airborne";
          break;
        }
        this.applyHorizontalVelocity(
          input.moveX,
          input.moveZ,
          loco.runSpeed,
          vel.y,
        );
        this.state = hasMove ? "Run" : "Idle";

        if (input.buttons.a.justPressed) {
          this.jumpSquatFramesRemaining = Math.max(1, loco.jumpSquatFrames);
          this.jumpHeldDuringSquat = input.buttons.a.isHeld;
          this.state = "JumpSquat";
        }
        break;
      }

      case "JumpSquat": {
        // Track whether A is still held during the prejump squat window
        if (input.buttons.a.justReleased) {
          this.jumpHeldDuringSquat = false;
        }
        this.applyHorizontalVelocity(
          input.moveX,
          input.moveZ,
          loco.runSpeed * 0.85,
          vel.y,
        );
        this.advanceJumpSquat(loco.shortHopVy, loco.fullHopVy, vel.x, vel.z);
        break;
      }

      case "Airborne": {
        const airDrag = 1 - this.tuning.getConfig().world.airFriction;
        const targetVx = hasMove
          ? input.moveX * loco.runSpeed
          : vel.x * airDrag;
        const targetVz = hasMove
          ? input.moveZ * loco.runSpeed
          : vel.z * airDrag;
        this.rigidBody.setLinvel({ x: targetVx, y: vel.y, z: targetVz }, true);

        const canAirJump =
          loco.infiniteAirJumps || this.airJumpsUsed < loco.maxAirJumps;

        if (input.buttons.a.justPressed && canAirJump) {
          if (!loco.infiniteAirJumps) {
            this.airJumpsUsed += 1;
          }
          this.rigidBody.setLinvel(
            { x: targetVx, y: loco.fullHopVy, z: targetVz },
            true,
          );
        }

        if (grounded) {
          this.state = hasMove ? "Run" : "Idle";
        }
        break;
      }
    }
  }

  private advanceJumpSquat(
    shortHopVy: number,
    fullHopVy: number,
    vx: number,
    vz: number,
  ): void {
    this.jumpSquatFramesRemaining -= 1;
    if (this.jumpSquatFramesRemaining > 0) return;

    const launchVy = this.jumpHeldDuringSquat ? fullHopVy : shortHopVy;
    this.rigidBody.setLinvel({ x: vx, y: launchVy, z: vz }, true);
    this.airJumpsUsed = 0;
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
}

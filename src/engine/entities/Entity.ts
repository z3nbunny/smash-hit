import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';

export abstract class Entity {
  public readonly id: string;
  public readonly mesh: THREE.Object3D;
  public readonly rigidBody: RAPIER.RigidBody;

  private readonly prevPosition = new THREE.Vector3();
  private readonly prevQuaternion = new THREE.Quaternion();
  private readonly currPosition = new THREE.Vector3();
  private readonly currQuaternion = new THREE.Quaternion();

  constructor(id: string, mesh: THREE.Object3D, rigidBody: RAPIER.RigidBody) {
    this.id = id;
    this.mesh = mesh;
    this.rigidBody = rigidBody;

    this.capturePreviousTransform();
    this.syncVisual(1);
  }

  /**
   * Snapshots physics state immediately before Rapier steps so render() can interpolate.
   */
  public capturePreviousTransform(): void {
    const t = this.rigidBody.translation();
    const r = this.rigidBody.rotation();
    this.prevPosition.set(t.x, t.y, t.z);
    this.prevQuaternion.set(r.x, r.y, r.z, r.w);
  }

  /**
   * Called once per deterministic 60Hz tick before physics stepping.
   */
  public abstract fixedUpdate(dt: number): void;

  /**
   * Syncs the Three.js visual transform to the interpolated Rapier body transform.
   */
  public syncVisual(alpha: number): void {
    const t = this.rigidBody.translation();
    const r = this.rigidBody.rotation();

    this.currPosition.set(t.x, t.y, t.z);
    this.currQuaternion.set(r.x, r.y, r.z, r.w);

    this.mesh.position.lerpVectors(this.prevPosition, this.currPosition, alpha);
    this.mesh.quaternion.slerpQuaternions(this.prevQuaternion, this.currQuaternion, alpha);
  }

  /**
   * Releases GPU geometry/materials and removes the rigid body from Rapier.
   */
  public dispose(scene: THREE.Scene, world: RAPIER.World): void {
    scene.remove(this.mesh);

    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => mat.dispose());
        } else {
          child.material.dispose();
        }
      }
    });

    if (world.bodies.contains(this.rigidBody.handle)) {
      world.removeRigidBody(this.rigidBody);
    }
  }
}
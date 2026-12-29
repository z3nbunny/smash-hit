import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Entity } from './Entity';

export interface GreyboxPropOptions {
  id: string;
  size: [number, number, number];
  position: [number, number, number];
  color: number;
  restitution?: number;
}

export class GreyboxProp extends Entity {
  constructor(
    scene: THREE.Scene,
    world: RAPIER.World,
    options: GreyboxPropOptions
  ) {
    const [w, h, d] = options.size;
    const [x, y, z] = options.position;

    const geometry = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshStandardMaterial({
      color: options.color,
      flatShading: true,
      roughness: 0.35,
      metalness: 0.1,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y, z)
      .setCcdEnabled(true);
    const rigidBody = world.createRigidBody(bodyDesc);

    // Rapier cuboids use half-extents
    const colliderDesc = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
      .setRestitution(options.restitution ?? 0.35)
      .setFriction(0.6);
    world.createCollider(colliderDesc, rigidBody);

    super(options.id, mesh, rigidBody);
  }

  public fixedUpdate(_dt: number): void {
    // Pure physics body for greybox verification
  }
}
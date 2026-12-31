import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

interface StaticSurface {
  name: string;
  size: [number, number, number];
  position: [number, number, number];
  color: number;
  occludable: boolean;
}

export class GreyboxApartment {
  public readonly roomHeight: number;

  private readonly root = new THREE.Group();
  private readonly bodies: RAPIER.RigidBody[] = [];
  private readonly occludableMeshes: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene, world: RAPIER.World, roomHeight = 6.2) {
    this.roomHeight = roomHeight;
    this.root.name = 'greybox_windowless_apartment';

    const roomW = 10;
    const roomH = roomHeight;
    const roomD = 8;
    const thickness = 0.3;

    const surfaces: StaticSurface[] = [
      // Floor (never fades out)
      {
        name: 'tile_floor_base',
        size: [roomW, thickness, roomD],
        position: [0, -thickness / 2, 0],
        color: 0x6e5b4b,
        occludable: false,
      },
      // Ceiling (full solid mesh; fades dynamically when blocking camera)
      {
        name: 'tile_ceiling_base',
        size: [roomW, thickness, roomD],
        position: [0, roomH + thickness / 2, 0],
        color: 0x3b3942,
        occludable: true,
      },
      // Back wall (North)
      {
        name: 'tile_wall_north',
        size: [roomW, roomH, thickness],
        position: [0, roomH / 2, -roomD / 2 - thickness / 2],
        color: 0x9b9589,
        occludable: true,
      },
      // Left wall (West)
      {
        name: 'tile_wall_west',
        size: [thickness, roomH, roomD],
        position: [-roomW / 2 - thickness / 2, roomH / 2, 0],
        color: 0x8a8478,
        occludable: true,
      },
      // Right wall (East)
      {
        name: 'tile_wall_east',
        size: [thickness, roomH, roomD],
        position: [roomW / 2 + thickness / 2, roomH / 2, 0],
        color: 0x8a8478,
        occludable: true,
      },
      // Front wall (South - full solid mesh; fades dynamically when blocking camera)
      {
        name: 'tile_wall_south',
        size: [roomW, roomH, thickness],
        position: [0, roomH / 2, roomD / 2 + thickness / 2],
        color: 0x8a8478,
        occludable: true,
      },
    ];

    for (const surface of surfaces) {
      this.createStaticSurface(world, surface);
    }

    // Visual marker for the single apartment exit door on the North wall
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.25, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0x4a3425,
        flatShading: true,
        roughness: 0.75,
      })
    );
    doorMesh.name = 'tile_door_marker';
    doorMesh.position.set(-2.2, 1.125, -roomD / 2 + 0.04);
    doorMesh.receiveShadow = true;
    this.root.add(doorMesh);

    // Subtle height-reference stripe at 2.1m (standard top-bunk / door lintel height)
    const bunkLineMat = new THREE.MeshBasicMaterial({ color: 0x5c574f });
    const bunkRef = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.2, 0.03, 0.03), bunkLineMat);
    bunkRef.position.set(0, 2.1, -roomD / 2 + 0.02);
    this.root.add(bunkRef);

    // Subtle floor grid lines to make 3D depth & spacing easy to read during prototyping
    const grid = new THREE.GridHelper(roomW, 10, 0x2b241e, 0x4a3d33);
    grid.position.y = 0.005;
    grid.scale.set(1, 1, roomD / roomW);
    this.root.add(grid);

    scene.add(this.root);
  }

  public getOccludableMeshes(): THREE.Mesh[] {
    return this.occludableMeshes;
  }

  private createStaticSurface(world: RAPIER.World, surface: StaticSurface): void {
    const [w, h, d] = surface.size;
    const [x, y, z] = surface.position;

    const geometry = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshStandardMaterial({
      color: surface.color,
      flatShading: true,
      roughness: 0.85,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = surface.name;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    this.root.add(mesh);

    if (surface.occludable) {
      this.occludableMeshes.push(mesh);
    }

    const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z);
    const rigidBody = world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setFriction(0.8);
    world.createCollider(colliderDesc, rigidBody);

    this.bodies.push(rigidBody);
  }

  public dispose(scene: THREE.Scene, world: RAPIER.World): void {
    scene.remove(this.root);
    this.occludableMeshes.length = 0;

    this.root.traverse((child) => {
      if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => mat.dispose());
        } else {
          child.material.dispose();
        }
      }
    });

    for (const body of this.bodies) {
      if (world.bodies.contains(body.handle)) {
        world.removeRigidBody(body);
      }
    }
    this.bodies.length = 0;
  }
}
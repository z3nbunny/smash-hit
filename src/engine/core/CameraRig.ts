import * as THREE from 'three';
import { CAMERA_CONFIG } from '../config/constants';

export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;

  private readonly raycaster = new THREE.Raycaster();
  private readonly currentFocus = new THREE.Vector3(0, 1.0, 0);
  private readonly targetFocus = new THREE.Vector3(0, 1.0, 0);
  private readonly bounds = new THREE.Box3();
  private readonly boundingSphere = new THREE.Sphere();
  private readonly rayDir = new THREE.Vector3();
  private readonly meshBounds = new THREE.Box3();

  private currentDistance = 9.5;
  private currentYaw = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(CAMERA_CONFIG.FOV, aspect, 0.1, 100);
    this.applyCameraTransform();
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
  }

  public update(
    dt: number,
    targetPositions: THREE.Vector3[],
    occludableMeshes: THREE.Mesh[],
    yawBiasRad = 0
  ): void {
    // 1. Frame bounding box of all active targets
    if (targetPositions.length > 0) {
      this.bounds.makeEmpty();
      for (const pos of targetPositions) {
        this.bounds.expandByPoint(pos);
      }
      this.bounds.getBoundingSphere(this.boundingSphere);
      this.targetFocus.copy(this.boundingSphere.center);
      this.targetFocus.y = Math.max(this.targetFocus.y, 0.8);
    } else {
      this.boundingSphere.radius = 1.5;
      this.targetFocus.set(0, 1.0, 0);
    }

    // 2. Compute required distance to keep all targets comfortably in frame
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * this.camera.aspect);
    const limitingFov = Math.min(vFovRad, hFovRad);
    const paddedRadius = this.boundingSphere.radius + CAMERA_CONFIG.FRAME_PADDING;

    const desiredDistance = THREE.MathUtils.clamp(
      paddedRadius / Math.sin(limitingFov / 2),
      CAMERA_CONFIG.MIN_DISTANCE,
      CAMERA_CONFIG.MAX_DISTANCE
    );

    // 3. Constrained Pivot: smooth subtle yaw clamped strictly to ±30°
    const maxYawRad = THREE.MathUtils.degToRad(CAMERA_CONFIG.MAX_YAW_DEG);
    const autoYaw = this.targetFocus.x * CAMERA_CONFIG.YAW_FROM_X_FACTOR;
    const desiredYaw = THREE.MathUtils.clamp(
      autoYaw + yawBiasRad,
      -maxYawRad,
      maxYawRad
    );

    // 4. Frame-rate independent exponential smoothing
    const smoothT = 1 - Math.exp(-CAMERA_CONFIG.SMOOTH_SPEED * dt);
    this.currentFocus.lerp(this.targetFocus, smoothT);
    this.currentDistance = THREE.MathUtils.lerp(
      this.currentDistance,
      desiredDistance,
      smoothT
    );
    this.currentYaw = THREE.MathUtils.lerp(this.currentYaw, desiredYaw, smoothT);

    this.applyCameraTransform();

    // 5. Dynamically fade any walls/ceiling blocking sightlines to targets
    this.updateWallOcclusion(dt, targetPositions, occludableMeshes);
  }

  private applyCameraTransform(): void {
    const pitchRad = THREE.MathUtils.degToRad(CAMERA_CONFIG.PITCH_DEG);
    const horizDist = this.currentDistance * Math.cos(pitchRad);

    const offsetX = Math.sin(this.currentYaw) * horizDist;
    const offsetY = Math.sin(pitchRad) * this.currentDistance;
    const offsetZ = Math.cos(this.currentYaw) * horizDist;

    this.camera.position.set(
      this.currentFocus.x + offsetX,
      this.currentFocus.y + offsetY,
      this.currentFocus.z + offsetZ
    );
    this.camera.lookAt(this.currentFocus);
  }

  private updateWallOcclusion(
    dt: number,
    targetPositions: THREE.Vector3[],
    occludableMeshes: THREE.Mesh[]
  ): void {
    const occluding = new Set<THREE.Mesh>();

    // Check sightlines to each target + the group focus point
    const sightPoints: THREE.Vector3[] = [...targetPositions, this.currentFocus];

    for (const point of sightPoints) {
      this.rayDir.subVectors(point, this.camera.position);
      const distanceToTarget = this.rayDir.length();
      if (distanceToTarget < 0.01) continue;

      this.rayDir.divideScalar(distanceToTarget);
      this.raycaster.set(this.camera.position, this.rayDir);
      this.raycaster.near = 0.05;
      this.raycaster.far = distanceToTarget;

      const hits = this.raycaster.intersectObjects(occludableMeshes, false);
      for (const hit of hits) {
        if (hit.object instanceof THREE.Mesh) {
          occluding.add(hit.object);
        }
      }
    }

    // Also fade any wall/ceiling mesh if the camera lens sits inside its bounds
    for (const mesh of occludableMeshes) {
      this.meshBounds.setFromObject(mesh);
      if (this.meshBounds.containsPoint(this.camera.position)) {
        occluding.add(mesh);
      }
    }

    // Smoothly interpolate opacity; toggle transparent/depthWrite only on state change
    const fadeT = 1 - Math.exp(-CAMERA_CONFIG.OCCLUSION_FADE_SPEED * dt);

    for (const mesh of occludableMeshes) {
      const material = mesh.material;
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;

      const targetOpacity = occluding.has(mesh)
        ? CAMERA_CONFIG.OCCLUSION_FADE_OPACITY
        : 1.0;

      material.opacity = THREE.MathUtils.lerp(material.opacity, targetOpacity, fadeT);
      if (Math.abs(material.opacity - targetOpacity) < 0.005) {
        material.opacity = targetOpacity;
      }

      const shouldBeTransparent = material.opacity < 0.99;
      if (material.transparent !== shouldBeTransparent) {
        material.transparent = shouldBeTransparent;
        material.depthWrite = !shouldBeTransparent;
        material.needsUpdate = true;
      }
    }
  }
}
# Technical Architecture Specification — 3D Arena Brawler

**Version:** 0.1.0  
**Stack:** TypeScript (Strict) · Vite · Three.js · `@dimforge/rapier3d-compat` · React · Zustand

---

## 1. Core Architectural Principle: Strict Two-Layer Decoupling

To prevent 60Hz game loop logic from tangling with React's render lifecycle, the codebase enforces a hard boundary between **Engine** and **UI**:

1. **Simulation & Rendering Layer (`/src/engine`):** Pure, Object-Oriented TypeScript. Owns the 60Hz deterministic tick, Three.js scene graph, Rapier3D physics world, HTML5 Gamepad polling, and Web Audio graph. **Rule: Zero React imports are allowed inside `/src/engine`.**
2. **Presentation & Menu Layer (`/src/ui`):** Stateless/reactive React components using centralized design tokens (`/src/ui/styles/theme.ts`) for Character Select, Stage Select (Room Stock Modal), and the idle-triggered minimalist HUD.
3. **The Bridge (`/src/bridge/gameStore.ts`):** A lightweight Zustand store + typed event emitter. React writes pre-match configuration (`MatchConfig`) before boot; the Engine pushes throttled, low-frequency HUD snapshots (e.g., idle bar visibility, HP/Stamina/Notch states, match end) without triggering 60fps React re-renders.

---

## 2. Repository Directory Structure

```text
brawler-project/
├── docs/
│   ├── GDD.md                     # Living Game Design Document
│   ├── ARCHITECTURE.md            # This document
│   └── COMBAT_MATH.md             # (Phase 2) Detailed frame data & knockback tables
├── public/
│   └── assets/
│       ├── models/                # .glb arenas & future props
│       ├── textures/              # Transparent shadow-indented crack PNGs / normal maps
│       └── audio/                 # Street ambience stems, impact SFX, fallback radio tracks
├── src/
│   ├── engine/                    # PURE OOP TYPESCRIPT (No React)
│   │   ├── config/
│   │   │   └── constants.ts       # Single source of truth (TICK_RATE, HP tiers, multipliers)
│   │   ├── core/
│   │   │   ├── GameEngine.ts      # Singleton orchestrator, Three.js & Rapier init, 60Hz loop
│   │   │   ├── InputManager.ts    # 4-player Gamepad polling, deadzones, heldFrames tracker
│   │   │   └── CameraRig.ts       # Shared 4-player framing camera & room cutaway manager
│   │   ├── entities/
│   │   │   ├── Entity.ts          # Abstract base class (id, mesh, rigidBody, update, dispose)
│   │   │   ├── Fighter.ts         # Composes FSM, AnatomyRig, ShieldOutline, VitalitySystem
│   │   │   ├── StageTile.ts       # Destructible Floor/Wall/Door/Prop tile + owned decals
│   │   │   ├── Item.ts            # Base grabbable/throwable dynamic rigid body
│   │   │   ├── FoodItem.ts        # Consumable subclass (upfront burst + HoT tick profile)
│   │   │   ├── WeaponItem.ts      # Melee/throwable weapon subclass
│   │   │   └── AudioItem.ts       # Destructible Radio/Phone/Tablet + light flicker
│   │   ├── combat/
│   │   │   ├── StateMachine.ts    # Generic OOP State Pattern engine + IFighterState
│   │   │   ├── states/            # Idle, Run, JumpSquat, Airborne, StoneSink, Prone, Guard, Holding...
│   │   │   ├── AnatomyRig.ts      # 7-zone bone spheres & Rapier contact-point resolver
│   │   │   ├── CrystalRigBuilder.ts # Procedural faceted fighter + floating joint generator
│   │   │   └── VitalitySystem.ts  # HP, Trauma Notches, Stamina, Hit Effectiveness & HoT queue
│   │   ├── stage/
│   │   │   ├── StageLoader.ts     # Parses .glb/procedural room nodes & socket_* spawner
│   │   │   └── CrackProjector.ts  # Three.js DecalGeometry slicer & tile attachment manager
│   │   └── audio/
│   │       ├── MediaStreamAdapter.ts   # Unified interface for WebAudio / YouTube / Spotify
│   │       ├── DiegeticRadioAudio.ts   # Web Audio filter chain (highpass, waveshaper, stutter)
│   │       └── ExteriorAmbienceManager.ts # Windowless apartment street scheduler & door occlusion
│   ├── bridge/
│   │   └── gameStore.ts           # Zustand bridge syncing MatchConfig & throttled HUD snapshots
│   ├── ui/                        # REACT PRESENTATION LAYER
│   │   ├── styles/
│   │   │   └── theme.ts           # Centralized colors, typography, spacing, transitions
│   │   ├── components/            # Atomic reusable UI (Modal, CounterPill, NotchedBar)
│   │   └── screens/               # CharacterSelect, StageSelect (Room Stock), MinimalHUD
│   └── main.tsx                   # Mounts full-viewport <canvas> + React UI overlay
├── index.html
├── package.json
└── tsconfig.json
```

---

## 3. Deterministic 60Hz Fixed-Timestep Loop

Combat feel (4-frame short-hops, guard-chord i-frames, knockback arcs, and food recovery ticks) must behave identically on 60Hz laptops and 144Hz monitors. `GameEngine` decouples simulation from display refresh rate using a fixed-timestep accumulator:

```ts
const FIXED_DT = 1 / 60; // 16.6667ms per simulation tick
const MAX_FRAME_TIME = 0.1; // Spiral-of-death clamp if browser tab pauses

private loop = (now: number): void => {
  requestAnimationFrame(this.loop);

  const frameTime = Math.min((now - this.lastTime) / 1000, MAX_FRAME_TIME);
  this.lastTime = now;
  this.accumulator += frameTime;

  while (this.accumulator >= FIXED_DT) {
    this.fixedUpdate(FIXED_DT); // 1. Poll Input -> 2. Step FSMs -> 3. Step Rapier -> 4. Resolve Collisions
    this.accumulator -= FIXED_DT;
  }

  const alpha = this.accumulator / FIXED_DT;
  this.render(alpha); // Sync visual meshes & render Three.js scene
};
```

---

## 4. Object-Oriented Class Hierarchy & Composition

Inheritance is kept shallow (max 2 levels); complex entity capabilities use **Composition**.

### Inheritance Tree

- `Entity` _(abstract)_ — Guarantees unique `id`, `mesh: THREE.Object3D`, `rigidBody: RAPIER.RigidBody`, `fixedUpdate(dt)`, and `dispose()` (prevents GPU geometry/material memory leaks on match reset).
  - `Fighter`
  - `StageTile` _(Floor, Wall, Door, Prop tiers)_
  - `Item` _(Base dynamic rigid body with `holdSocket` attachment and parabolic throw physics)_
    - `FoodItem`
    - `WeaponItem`
    - `AudioItem`

### `Fighter` Composition

Rather than a monolithic character class, `Fighter` coordinates five focused subsystems:

1. **`FighterStateMachine`:** Executes the active `IFighterState` (`enter()`, `update(dt, input)`, `exit()`). Eliminates nested boolean spaghetti (`isProne && !isAirborne && isHoldingItem`).
2. **`AnatomyRig`:** Holds the procedural `RigSegment` hierarchy, floating joint pivots, universal `holdSocket`, and `resolveImpactZone(contactPoint)` distance checker against the 7 damage-multiplier zones.
3. **`ShieldOutline`:** Controls the shared inverted-hull `ShaderMaterial` uniform (`uThickness`) mapped to `shieldHP`.
4. **`VitalitySystem`:** Tracks HP, Trauma Notch thresholds, Stamina, Hit Effectiveness decay/recovery, and active `FoodBuff[]` tick timers.
5. **`RAPIER.KinematicCharacterController`:** Handles responsive 3D sliding along floors, walls, slopes, and stairs without sluggish dynamic-body inertia.

---

## 5. Rapier3D Physics Allocation Strategy

| World Object                                 | Rapier Body Type                                          | Collision & Flags                      | Rationale                                                                                                               |
| :------------------------------------------- | :-------------------------------------------------------- | :------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| **Arena Walls / Floors / Ceilings**          | `Fixed`                                                   | Box/Convex colliders                   | Zero movement overhead; stores `tileId` in `collider.userData`.                                                         |
| **Fighters**                                 | `KinematicPositionBased` + `KinematicCharacterController` | Capsule collider + CCD                 | Frame-exact arcade movement, custom gravity, crisp short-hops, and deterministic knockback decay without ragdoll drift. |
| **Loose / Thrown Items & Props**             | `Dynamic`                                                 | Box/Convex + `setCcdEnabled(true)`     | True parabolic flight, wall bounces, and tumbling without tunneling through thin walls at high launch speeds.           |
| **Attack Hitboxes, Grabs & Drawer Triggers** | `Sensor` Colliders                                        | Sphere/Capsule attached to bone/socket | Detects combat overlaps and drawer proximity without physically pushing bodies until combat logic confirms a hit.       |

### Anatomical Impact Detection Flow

1. During `HITSTUN`, `TUMBLE`, or `SHIELD_CRUMPLE`, `Fighter` monitors Rapier character-controller collision manifolds.
2. On surface contact exceeding minimum velocity, `AnatomyRig.resolveImpactZone(contactPoint)` finds the nearest bone world position (`Head`, `Torso`, `Shoulder`, `Thigh`, `Safe`).
3. If non-safe (`multiplier > 0`), `Fighter` takes `impactSpeed * multiplier` damage, reflects velocity off the surface normal, and emits a `SurfaceImpactEvent(contactPoint, normal, damage)` to `StageTile` and `CrackProjector`.

---

## 6. Destructible Tiles & Persistent Decal Ownership

To ensure overlapping cracks survive on neighboring tiles when one tile shatters:

1. `CrackProjector.stamp(hitPoint, hitNormal, radius)` queries all intact `StageTile` instances whose bounding box intersects the impact radius.
2. For each intersecting tile, Three.js `DecalGeometry` clips a custom decal mesh strictly to that tile's surface geometry with `polygonOffset: true` (incremented slightly per layer to prevent Z-fighting).
3. The sliced decal mesh is attached directly to that tile via `tile.mesh.attach(decalMesh)` and pushed to `tile.decals[]`.
4. When `tile.hp` drops below `25%` (Floor tier), `tile.mesh` subtly drops/tilts (`-2cm Y`, `2°` tilt) as a diegetic collapse warning.
5. When `tile.hp <= 0`, `tile.destroy()` disposes its geometry, its Rapier collider, and _only its own_ child decals—spawning debris and activating any linked hidden `StageSocket` item, while adjacent tiles keep their intact half of every overlapping crack.

---

## 7. Centralized Configuration & UI Styling

- **Engine Tuning (`/src/engine/config/constants.ts`):** All frame counts (`JUMPSQUAT_FRAMES = 4`, `IDLE_HUD_DELAY_FRAMES = 60`), gravity scales (`FAST_FALL_MULT = 1.5`, `STONE_SINK_MULT = 3.0`), tile HP tiers (`PROP = 35`, `WALL = 100`, `FLOOR = 350`), and anatomy multipliers live in typed `const` objects—zero magic numbers in class logic.
- **UI Theme (`/src/ui/styles/theme.ts`):** Centralized color palette, typography scale, spacing tokens, and minimal fade transition timings shared across all React overlays.

---

## 8. Audio Abstraction Layer (`MediaStreamAdapter`)

Because Web Audio API (`THREE.PositionalAudio`), YouTube IFrame API, and Spotify Web Playback SDK have different browser CORS/DRM boundaries, `AudioItem` talks exclusively to a unified interface:

```ts
export interface IMediaStreamAdapter {
  play(): void;
  pause(): void;
  updateSpatialPosition(
    itemPos: THREE.Vector3,
    listenerPos: THREE.Vector3,
  ): void;
  setDamageTier(tier: 0 | 1 | 2 | 3): void; // 0=Clean, 1=Cracked, 2=Shorting, 3=Dead
  getFlickerIntensity(): number; // Drives Tablet emissive screen & PointLight
  dispose(): void;
}
```

- `WebAudioAdapter` — Full `THREE.PositionalAudio` + live `BiquadFilterNode`, `WaveShaperNode`, and `AnalyserNode`.
- `YouTubeAudioAdapter` — Wraps YouTube IFrame Player (preserving ads) using distance-based `setVolume()`, `setPlaybackRate()`, and impact pause/resume stutter timers.
- `SpotifyAudioAdapter` — Wraps Spotify Web Playback SDK (PKCE OAuth) with volume and pause/seek glitch simulation.

---

## 9. Blender `.glb` & Procedural Naming Conventions

Whether a stage is built procedurally in Three.js (Alpha 0.1) or exported from Blender/Blockbench as `.glb` (Alpha 0.2+), `StageLoader` parses nodes strictly by prefix:

| Node Prefix              | Parsed Engine Behavior                                                           |
| :----------------------- | :------------------------------------------------------------------------------- |
| `spawn_p1` .. `spawn_p4` | Fighter starting coordinates and initial facing rotation.                        |
| `tile_floor_*`           | Destructible `StageTile` (Tier: Floor, `350 HP`, `18 DMG` threshold).            |
| `tile_wall_*`            | Destructible `StageTile` (Tier: Wall, `100 HP`, `10 DMG` threshold).             |
| `tile_door_*`            | Destructible `StageTile` linked to `ExteriorAmbienceManager` low-pass occlusion. |
| `prop_*`                 | Dynamic or destructible furniture (`35 HP`, `5 DMG` threshold).                  |
| `socket_food_open_*`     | Open surface spawn point for Food/Drinks (tables, counters).                     |
| `socket_weapon_open_*`   | Open spawn point for Weapons (corners, racks).                                   |
| `socket_music_open_*`    | Open spawn point for `AudioItem` (Radio/Phone/Tablet).                           |
| `socket_<cat>_drawer_*`  | Hidden item linked to an interactive drawer `Sensor`.                            |
| `socket_<cat>_impact_*`  | Hidden item exposed when its parent wall/floor `StageTile` hits `0 HP`.          |

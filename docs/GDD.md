# Game Design Document (GDD) — 3D Arena Brawler (Working Title)

**Version:** 0.1.1 (Consolidated Pre-Implementation Baseline)  
**Target Platform:** Modern Desktop/Laptop Web Browsers (Fullscreen WebGL/WebGPU + HTML5 Gamepad API)  
**Players:** 2–4 Local Multiplayer (Controller-First, Keyboard Debug Fallback)

---

## 1. Core Pillars & Aesthetic Philosophy

1. **Tactile Synthesis (_Power Stone_ × _Super Smash Bros._):** Full 3D arena movement, throwable furniture, and destructible rooms paired with frame-tight platform fighter state machines, short-hops, invincible dodges, and inverse-HP knockback scaling.
2. **Strict Diegetic Minimalism:** Crisp late-90s / early-2000s low-poly clarity (Dreamcast / N64 era) without arcade visual clutter.
   - **Banned Visuals:** No hit-sparks, no glowing charge auras, no dotted projectile trajectory lines, no permanently docked screen-corner HUDs.
   - **Permitted Diegetic Feedback:** Physical posture shifts (hunching below Trauma Notches, buckling knees under guard drain), minimal sweat drops on face impacts, sprint dust, plaster/wood debris, and inverted-hull black guard outlines.
3. **Finite Room Economy:** Items never spawn out of thin air mid-match. Every round starts with a player-configured room stock (in plain sight or hidden in drawers, walls, and floors). As food is consumed and props/tiles shatter, the room stays permanently trashed, shifting late-game combat into raw survival.

---

## 2. Minimalist & Context-Sensitive HUD

During active combat exchanges, the screen is **100% UI-free**. Players read match status through physical animation, movement speed, crystal dulling/fractures, and guard outline thickness.

- **Idle-Triggered Status Reveal:** When an individual fighter remains still (`IDLE` or `PRONE` without taking or dealing hits) for `1.0 second` (60 frames), a subtle, low-contrast status bar gently fades in (anchored cleanly above that fighter or peeking gently from their screen edge) and fades out the moment they move.
- **Notched Health Bar:** Segmented by structural **Trauma Notches** (visual indents/lines along the bar, e.g., at 75%, 50%, and 25% HP).

---

## 3. Vitality, Stamina, Knockback & Food Metabolics

Health, Stamina, Hit Effectiveness, and Knockback form a single interconnected physiological system.

### 3.1 Health (HP) & Trauma Notches

- **Fast Natural Regeneration:** HP regenerates automatically at a brisk pace when out of hitstun/combat.
- **Notch Threshold Penalties:** Dropping below a Trauma Notch triggers two effects:
  1. **Diegetic Posture & Material Shift:** Animations blend into a visibly fatigued/hunched stance (or lowered core on non-bipeds) and crystal surface roughness subtly dulls until healed past the notch.
  2. **Recovery Delay Gate:** Natural HP regeneration slows or pauses briefly at each crossed notch boundary—requiring a longer uninterrupted rest (or food consumption) to push back over the threshold.

### 3.2 Stamina & Hit Effectiveness (Power Scaling)

- **Linked Ceiling:** As HP drops, Stamina decreases alongside it.
- **Recovery Speed Hierarchy:** When resting, **Hit Effectiveness** recovers _fastest_ (near-immediate after a brief pause), followed by **Stamina** (very fast), followed by **HP** (fast, gated by Trauma Notches).
- **Fatigue Damage Scaling:** As HP/Stamina fall—and as attacks are chained without pausing—outgoing hits lose impact and deal reduced damage/knockback. Pausing briefly snaps Hit Effectiveness back to full, rewarding deliberate spacing over button-mashing.

### 3.3 Inverse-HP Knockback Scaling

Knockback scales inversely with current HP rather than using an upward percentage counter:

$$\text{Knockback Velocity} = \text{Base Knockback} + \left(\text{Attack Force} \times \left(1 + k \cdot \frac{\text{Max HP} - \text{Current HP}}{\text{Max HP}}\right)^2\right)$$

At full HP, fighters stay heavy and grounded; at critical HP, even a light hit or tossed object launches them across the room at high velocity.

### 3.4 Food & Drink Metabolics (Upfront Burst + Periodic Ticks)

Pressing `X` while holding food or drink consumes it for an **immediate burst** followed by **periodic recovery ticks** every $N$ frames:

| Archetype               | Example   | Upfront HP | Upfront Stamina | Tick Recovery (HP / Stamina)      | Duration      | Tactical Role                                                                 |
| :---------------------- | :-------- | :--------- | :-------------- | :-------------------------------- | :------------ | :---------------------------------------------------------------------------- |
| **Heavy Meal**          | Hamburger | Moderate   | Moderate        | Steady high pulses every 30 ticks | Long (~8s)    | Sustained recovery; pushes cleanly through multiple Trauma Notches over time. |
| **Fast Sugar / Liquid** | Smoothie  | High Burst | Massive Burst   | Small short trickle               | Short (~2.5s) | Emergency mid-fight rescue for immediate stamina and knockback survival.      |

---

## 4. Controller Mapping & Locomotion (Xbox Standard Layout)

| Input            | Grounded Default                                                                                                  | Airborne                                                                                          | Holding Item (`HOLDING_ITEM`)                                                | Holding Opponent (`HOLDING_CHAR`)                                 |
| :--------------- | :---------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| **Left Stick**   | 3D Horizontal Movement                                                                                            | Air Drift / Wall-Jump Angle                                                                       | 3D Movement (Carrying)                                                       | **Directional Throw** (Hurls foe)                                 |
| **`A` (Bottom)** | **Tap (`<4f`):** Short-Hop<br>**Hold:** Full Variable Jump                                                        | Wall Jump (wall contact)<br>Ceiling Rebound ($V_y > 8\text{ m/s}$)                                | Jump / Short-Hop with item                                                   | _TBD Prototype Test:_ Tap Jump-Carry vs. Hold Up-Throw            |
| **`Y` (Top)**    | **Hold:** Dive-Dodge to `PRONE`<br>(`Release` stands; `Prone + A` jumps straight up, directional if stick tilted) | **Tap:** Fast-Fall ($1.5\times g$)<br>**Hold:** Stone-Sink ($3\times g$, safe hands/feet landing) | **Floor Smash / Spike** (Slams item straight down)                           | **Piledriver / Floor Slam** (Drives foe straight down into floor) |
| **`B` (Right)**  | Physical / Melee Attack                                                                                           | Aerial Physical Attack                                                                            | **Weapon Strike** (Swing item)                                               | **Pummel / Hold Strike**                                          |
| **`X` (Left)**   | Character Special Attack                                                                                          | Aerial Special Attack                                                                             | **Food:** Eat/Drink<br>**Weapon:** Character Weapon Special                  | **Special Grapple**                                               |
| **`LB / RB`**    | Grab Item / Opponent / Search Drawer                                                                              | **Mid-Air Snatch** (Catch flying item or airborne foe)                                            | **Tap:** Quick High-Arc Toss<br>**Hold & Release:** Charged Line-Drive Pitch | **Release / Forward Shove**                                       |
| **`LT / RT`**    | **Hold:** Guard (Dark Outline)<br>**+ Stick / `A` / `Y`:** Invincible Dodge                                       | Air Guard / **+ Stick / `A` / `Y`:** Air Dodge                                                    | Drop / Guard Transition                                                      | —                                                                 |

### Parabolic Throws (No HUD Arc)

All thrown items follow gravity-driven parabolic trajectories ($\mathbf{P}(t) = \mathbf{P}_0 + \mathbf{V}_0 t + \frac{1}{2}\mathbf{g}t^2$). Aiming is communicated entirely through character body language:

- **Tap `LB/RB`:** Quick underhand/chest-pass high lob (~35° launch angle, moderate speed) for tossing over tables/obstacles.
- **Hold `LB/RB`:** Character twists torso and pulls arm back into a pitch wind-up; releasing launches a fast, flatter line-drive parabola (~12° launch angle, high velocity).

---

## 5. Defense, Dodging & 7-Zone Anatomical Impact System

### 5.1 Diegetic Black-Outline Guard (`LT` / `RT`)

- Holding `LT` or `RT` puts the fighter in a braced stance and renders a solid dark inverted-hull outline around their silhouette.
- **Depletion:** Outline thickness shrinks continuously while held and drops sharply when blocking hits. _(No flashing red indicator—integrity is read from outline thickness and trembling/buckling stance)._
- **Guard Break (`shieldHP == 0`):** Outline snaps off, fighter takes flat Guard Break damage, and enters `SHIELD_CRUMPLE`:
  - _Grounded:_ Spontaneously collapses hard onto the floor.
  - _Airborne:_ Plummets uncontrollably into the floor below, triggering anatomical impact damage on landing.
- **Guard-Chord Dodges:** Holding `LT/RT` + Left Stick, `A`, or `Y` executes a directional roll/step, upward evade, or floor drop with brief invincibility frames (`i-frames`).

### 5.2 Anatomical Surface Impact Multipliers

Landing on **hands or feet** (including during a held `Y` Stone-Sink) deals `0` damage. Impacting walls, floors, ceilings, or furniture with any other body zone while in `HITSTUN`, `TUMBLE`, or `SHIELD_CRUMPLE` deals velocity-scaled impact damage based on the closest bone sphere to the Rapier contact point:

| Body Zone                   | Mapped Rig Nodes                                     | Impact Multiplier | Tactical Context                                                          |
| :-------------------------- | :--------------------------------------------------- | :---------------- | :------------------------------------------------------------------------ |
| **Safe Extremities**        | Hands, Feet, Paws, Talons, Cane Tip, Wheelchair Rims | **0.0x**          | Safe landings, `Y` stone-dives, wall kicks, ceiling rebounds.             |
| **Thighs / Lower Limbs**    | `UpLeg`, `LowLeg`, Hind Struts                       | **0.8x**          | Grazing furniture edges or angled skids.                                  |
| **Shoulders / Upper Limbs** | `Shoulder`, `UpperArm`, Front Leg Mounts, Wing Spans | **1.0x**          | Side-checking into walls, doorframes, or pillars.                         |
| **Torso / Spine**           | `Spine`, `Chest`, `Pelvis`, Hex Drum                 | **1.2x**          | Flat back-slams into drywall or guard-break belly-flops.                  |
| **Head / Core**             | `Head`, `Neck`, Alien Central Sphere                 | **1.8x**          | Piledrivers, ceiling spikes, and head-first wall slams (+ bonus hitstun). |

---

## 6. Roster & Procedural Crystal Fighter Archetypes

Early builds use procedural faceted geometric fighters (`flatShading: true`, subtle iridescence/transmission) with **floating joint gaps (3–4cm)** instead of skinned meshes—avoiding joint clipping and enabling crisp procedural animation.

### Phase 1 Starting Roster (4 Fighters)

1. **Biped Humanoid _(Starter Prototype)_:** Single-terminated hexagonal quartz prism head, tapered octagonal torso, 2 floating arms, 2 floating legs. Balanced baseline.
2. **Canineoid _(4-Legged)_:** Horizontal spine prism, pointed snout (`holdSocket` at jaws), 4 floating segmented legs (`0.0x` paws). Low horizontal profile ducks high swings; longer horizontal torso is vulnerable to downward `Y` spikes.
3. **Hexagonal Tri-Ped Alien _(3-Legged)_:** Squat hexagonal prism body (`1.0m` diameter), centered spherical/circular Head (`0.333m` — exactly 1/3 body diameter, protruding equally from top and bottom center), 3 radial floating legs at `0°`, `120°`, `240°`. Omnidirectional movement; dual-pole exposed `1.8x` head core.
4. **Avian / Bird _(2 Wings, 2 Legs)_:** Keeled breastbone prism, beak prism, 2 taloned legs (`holdSocket` at talons), 2 multi-segment wing rigs. Lighter weight, superior air-drift, aerial talon grabs.

### Phase 2 Planned Roster

5. **Fighter with Cane:** Biped rig with a permanent `0.0x` hurtbox Cane prop providing disjointed melee reach, mid-range hook grabs, and vaulting jumps.
6. **Wheelchair Fighter:** Upper-body Biped rig seated in a rigid geometric frame with two rotating faceted wheels (`0.0x` safe landing/wall-rebound rims), high rolling momentum, wheel-parries, and wheelie hops.

---

## 7. Stage Setup, Socket Spawning & Tiered Room Destruction

### 7.1 Pre-Match "Room Stock" Setup

Accessed via a quick-toggle banner/modal on the Stage Select screen:

- Players choose exact starting counts for **Food/Drinks**, **Weapons (Sword, etc.)**, and **Music Props (Radio/Phone/Tablet)**, plus **Placement Visibility** (`Open`, `Hidden`, or `Mixed`).
- At match start, the engine parses `socket_*` markers in the stage and Fisher-Yates shuffles valid locations so hidden stash positions stay unpredictable every round.
- **Hidden Access:** Drawers/cabinets open via a committed `LB/RB` interact rummage; wall cavities and sub-floor stashes burst open when their covering tiles break from high-velocity impacts.

### 7.2 Structural Tile Tiers & Persistent Overlapping Cracks

Impacts exceeding a tile's minimum damage threshold stamp shadow-indented transparent crack textures across the impacted tile and any neighboring tiles within the blast radius. When a tile hits `0 HP`, it plays its destruction break and disappears—while neighboring intact tiles preserve their overlapping portions of those crack decals.

| Structural Tier       | Base HP  | Min Impact Threshold | Crack Capacity | Destruction Behavior                                                                                                                                        |
| :-------------------- | :------- | :------------------- | :------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Furniture / Props** | `35 HP`  | `5 DMG`              | 1–2 Decals     | Splinters rapidly into debris; exposes covered items.                                                                                                       |
| **Wall Tiles**        | `100 HP` | `10 DMG`             | 3–4 Decals     | Cracks on solid launches; breaks to reveal wall cavities.                                                                                                   |
| **Floor Tiles**       | `350 HP` | `18 DMG`             | 8–12 Decals    | Heavily reinforced. Accumulates dense crack webs and visibly sags/tilts below 25% HP before caving in to expose sub-floor stashes or lower-level drop pits. |

---

## 8. Diegetic Audio & Stage 1: Windowless Apartment

There is no non-diegetic background soundtrack.

### 8.1 Destructible Audio Props (`AudioItem`: Radio, Phone, Tablet)

- Clearly labeled as `[Music]` items in Stage Setup. Can be carried, swung, or thrown.
- **Tablet Visual Treatment:** Flickering white/blue emissive screen + short-range `PointLight` pulsing with audio amplitude/playback state (no literal video texture).
- **4-Stage HP Degradation:**
  - `100–70% HP`: Clean playback, smooth screen flicker.
  - `69–35% HP`: Blown speaker high-pass (`350Hz+`) + overdrive curve (or periodic volume dips on external SDKs).
  - `34–1% HP`: Pitch warble, rapid stutter/chopping, erratic playback rate drops & strobe flicker.
  - `0% HP`: Brief static pop, shatters into debris, screen dies, permanent silence for remainder of match.
- **Supported Sources:** CORS-enabled Internet Radio / Local File Drop (full 3D spatial + live Web Audio filters), YouTube IFrame API (intentional unskipped ads + volume/rate/stutter degradation), and Spotify Web Playback SDK (Premium OAuth + SDK volume/stutter control).

### 8.2 Windowless Apartment Exterior Acoustics

- Stage 1 is an enclosed apartment with **four walls, floor, ceiling, and one solid door (zero windows)**.
- An invisible exterior emitter moves along a street path outside the door, scheduling randomized events (ice cream truck, trash truck, distant sirens, road traffic).
- Exterior audio routes through a `~400Hz` low-pass occlusion filter. As the apartment door tiles accumulate impact damage or break open, the low-pass cutoff dynamically opens (`400Hz` -> `2200Hz`), letting street noise bleed loudly into the room.

---

---

## 9. Match Rules, Localized Disability, Climbing & Combat Feel

### 9.1 Stocks & Win Conditions (Default: 5 Stocks)

Matches use a **Stock system (default 5 stocks)**. A fighter loses 1 stock when any of the following occurs:

1. **Ring-Out (Loss of Arena Contact):** Launched cleanly through a broken wall or floor into the surrounding void/blackness.
2. **Failed Ledge Recovery:** Knocked through a wall/floor and loses their grip on the crumbling ledge before climbing back inside.
3. **Total Incapacitation KO:** Cumulative damage across all anatomical zones reaches critical failure, rendering the fighter physically unable to move.

### 9.2 Ledge Grabbing, Climbing & Desperation Hold

- **Wall/Floor Ledge Hang:** Fighters knocked out of a broken wall or floor hole can catch the crumbling edge (`LB/RB` or directional contact) and climb back into the arena.
- **Stamina & Injury Drain:** Hanging grip drains continuously, accelerating sharply if the fighter is exhausted or has damaged **Shoulders/Arms**.
- **Manual Desperation Hold:** Once stamina bottoms out, the player can fight off falling for a brief extra window via active manual input (continuously holding `LB/RB` and/or pressing the Left Stick into the ledge) until grip fails completely.

### 9.3 Localized Limb Damage & The Unified "Meta Meter"

Each body zone tracks localized injury alongside overall vitality:

- **Legs / Thighs (`0.8x`):** High damage massively reduces movement speed and kick potency (e.g., directional kick attacks or kick-focused archetypes).
- **Shoulders / Arms (`1.0x`):** High damage reduces punch damage and ledge-hanging/climbing grip stamina.
- **Torso (`1.2x`) & Head (`1.8x`):** Drive rapid knockback vulnerability and total incapacitation.
- **The Meta Meter (Idle-Revealed HUD):** Averages localized zone health, integrated Stamina, Trauma Notches, and Special charge/readiness into one subtle, minimalist gauge that fades in only when a fighter pauses.

### 9.4 Combat Feel, Grab Escape & Starter Moveset

- **Archetype-Unique Movesets:** Core `B` (Physical) and `X` (Special) kits vary widely per fighter (classic 3-hit combos, kick-dominant styles, spell tags/cards, etc.), anchored by 4 foundational archetypes.
- **Universal Physical Impact (3-Tier Hybrid Ragdoll — No Arcade Hitstop):** Designed to work across all model types (crystals, plush/teddy bears, and organic creatures) without hit-sparks or freeze-frames:
  1. **Light/Medium Hits (Spring-Bone Flinch):** Applies damped angular spring impulses directly to the struck bone chain while preserving crisp kinematic control.
  2. **Heavy Launches (`TUMBLE` — Active Ragdoll):** Enables Rapier joint physics across the 7 anatomy zones with soft spring motors so limbs flail and fold realistically against walls and furniture.
  3. **Guard Break / KO (Full Limp Ragdoll):** Cuts joint motor stiffness to `0` for genuine physical collapse.
  4. **Diegetic Injury & Material Cues:** Localized limb damage reduces joint stiffness on that limb (causing damaged arms/legs to visibly droop or buckle), paired with material-appropriate micro-debris (fluff, dust, sweat) and soft 3D attack magnetism.
- **Active Grab Escape (`HOLDING_CHAR`):** Hold duration scales with the victim's Meta Meter. The held player actively shaves time off the hold by struggling (stick wiggles, attempting attacks)—with struggle efficiency scaled by the health of the specific limb used.
- **Starter Biped `X` Special — Close-Range Energy Blast:** A short-range concussive blast (~1–2 ft optimal range). Deals heavier damage/force than standard `B` strikes point-blank, with steep damage falloff over distance.

### 9.5 Camera & Full-Room Occlusion

- **Constrained Pivot Camera:** Dynamically tracks and slightly orbits ($\pm 30^\circ$) to frame all fighters without flipping stick controls, shifting cleanly around exterior corners during ledge-hangs.
- **Full 3D Model + Dynamic Wall Fading:** Arenas are modeled completely in 3D from all sides; any wall or ceiling tiles obstructing the camera sightline smoothly fade or cull in real time.

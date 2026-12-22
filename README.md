# 3D Arena Brawler (Working Title)

A zero-install, browser-based 2–4 player local couch brawler fusing **3D environmental arena combat** (_Power Stone_) with **frame-accurate platform fighter mechanics** (_Super Smash Bros._), rendered in a tactile, diegetic late-90s / early-2000s low-poly style.

Open the URL, go fullscreen, wake up up to four controllers, and fight.

---

## Core Design Pillars

- **Instant Couch Play:** Zero downloads. Runs natively in modern desktop/laptop browsers via WebGL/WebGPU and the HTML5 Gamepad API.
- **Strict Diegetic Minimalism:** No hit-sparks, glowing charge auras, trajectory lines, or permanently docked HUD clutter. Match state is communicated through character posture, shrinking black guard outlines, dust/debris, and subtle idle-revealed health bars.
- **Finite Room Economy:** Items never spawn from thin air mid-match. Players configure starting room stock (open or hidden in drawers, walls, and floors) before the fight—as food is eaten and furniture/walls shatter, the arena stays permanently trashed.
- **Diegetic Soundscape:** Music plays from physical, destructible radios, phones, and tablets inside the room (with live Web Audio distortion as they take damage) alongside muffled exterior street sounds bleeding through the apartment door.

---

## Tech Stack

- **Language:** TypeScript (Strict Mode, Object-Oriented Engine Architecture)
- **Build Tool:** Vite
- **3D Rendering:** Three.js
- **3D Physics:** `@dimforge/rapier3d-compat` (Rust/WASM deterministic physics)
- **UI Overlay & State Bridge:** React + Zustand (pre-match menus, Room Stock modal, minimalist HUD)

---

## Documentation

- [**Game Design Document (`docs/GDD.md`)**](docs/GDD.md) — Core mechanics, Xbox controller layout, 7-zone anatomy multipliers, vitality/food metabolics, crystal fighter roster, destructible tile tiers, and diegetic audio rules.
- [**Technical Architecture (`docs/ARCHITECTURE.md`)**](docs/ARCHITECTURE.md) — Decoupled Engine/UI layers, 60Hz fixed-timestep loop, OOP class hierarchy, Rapier3D physics allocation, decal slicing, and Blender `.glb` socket conventions.

---

## Roadmap

- **Phase 1 — Repo & Engine Core:** Documentation baseline, Vite/TS/React scaffold, 60Hz `GameEngine` loop, 4-player `InputManager`.
- **Phase 2 — Alpha 0.1 (First Playable Couch Build):** Procedural Crystal Biped fighter, FSM locomotion (`A`/`Y` vertical symmetry, wall/ceiling rebounds), `LT/RT` black-outline guard & dodges, `LB/RB` grab & parabolic throws, core `B`/`X` combat, HP/Stamina/Knockback, 1 Food + 1 Sword, Windowless Apartment greybox.
- **Phase 3 — Alpha 0.2 (Destruction, Roster & Audio):** Reinforced tile tiers (`35/100/350 HP`), persistent `DecalGeometry` overlapping cracks, Room Stock modal + hidden drawers/stashes, Canineoid / Hex-Alien / Avian crystal rigs, destructible `AudioItem` (Radio/YouTube/Spotify) + street ambience.
- **Phase 4 — Expansion:** Phase 2 fighters (Cane Fighter, Wheelchair Fighter), additional arenas, Blender `.glb` art passes.

---

## Local Development _(Available after Issue 1.2)_

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Type-check and build for production
npm run build
```

---

## Git & Contribution Workflow

- `main` remains clean and buildable at all times.
- Every GitHub Issue is developed on a dedicated branch (`setup/*`, `feat/*`, `fix/*`, `docs/*`).
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`docs:`, `feat:`, `fix:`, `refactor:`, `chore:`) and reference issue numbers (`Closes #2`).

# Smash-Hit — Engineering & Modder-First Rules

This project is a **3D Physics Arena Brawler** built with **100% Customizability** as a core architectural pillar. Every contribution—human or AI—must follow these non-negotiable standards.

## 1. Strict Separation of Concerns

- **`src/engine/`** — Pure TypeScript simulation, Three.js rendering, Rapier3D physics, FSMs, and config registries. **ZERO React imports, ZERO DOM UI styling.**
- **`src/bridge/`** — Thin Zustand state store and typed event buses connecting `/src/engine` and `/src/ui`. No physics math or rendering logic here.
- **`src/ui/`** — Small, single-responsibility React components. Components must NEVER mutate Rapier bodies or Three.js meshes directly; dispatch through `/src/bridge` or manager APIs.

## 2. 100% Customizability & Blueprint-First Design

- **No Magic Numbers:** All gameplay, physics, combat, vitality, stage, and audio parameters live in `TuningManager` (`TuningBlueprint`), never hardcoded inside entity classes.
- **No Hardcoded UI Colors or Fonts:** All UI surfaces, ink, accents, borders, radii, and fonts must reference CSS custom properties (`var(--ui-*)`, `var(--font-*)`) driven by `ThemeManager` (`ThemeBlueprint`).
- **Versioned JSON Schemas:** Rulesets (`TuningBlueprint`), UI themes (`ThemeBlueprint`), stages (`StageBlueprint`), and characters (`FighterBlueprint`) must include `schemaVersion` and `type`, and must sanitize/clamp all imported values safely so malformed user/modder JSON can never crash the engine.

## 3. Componentization & TypeScript Strictness

- Keep React components focused and modular (prefer ~100–180 lines per file; split sub-panels into feature folders like `src/ui/components/tuning/`).
- Obey Vite 9 / TS strict flags: use `import type` for type-only imports, never use `enum` (use `as const` objects + union types), and never use constructor parameter properties (`constructor(private x: number)`).
- Always run `npx tsc --noEmit` before committing.

## 4. Verbose, Modder-Ready Documentation

- Document every public class, interface, config field, and state transition with JSDoc specifying **purpose**, **units** (`m`, `m/s`, `frames`, `Hz`, `s`), and **invariants**.
- Update `docs/GDD.md`, `docs/ARCHITECTURE.md`, and `docs/CODING_STANDARDS.md` whenever a core mechanic or architectural boundary changes.

## 5. Git & Project Workflow

- Never commit directly to `main`; branch per issue (`feat/...`, `fix/...`, `chore/...`).
- Reference the exact GitHub issue number (`Closes #XX`) in every PR body.

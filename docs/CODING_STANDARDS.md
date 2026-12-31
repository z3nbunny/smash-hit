# Coding Standards & Modding Architecture

**Smash-Hit** is designed to be a tight, responsive 3D physics brawler first—and a 100% customizable, modder-friendly platform underneath. Following these rules ensures new features never paint future creators or modders into a corner.

## Directory Contracts

| Folder                 | Allowed Responsibilities                                                                                            | Strictly Forbidden                                    |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------- |
| `src/engine/config/`   | Versioned blueprint schemas, factory defaults, `TuningManager`, static engine invariants (`TICK_RATE`, `FIXED_DT`). | React, DOM styling.                                   |
| `src/engine/core/`     | `GameEngine` loop, `CameraRig`, `InputManager`, `DeckNavigator`, audio managers.                                    | React, JSX, CSS.                                      |
| `src/engine/entities/` | `Entity` base class, `Fighter`, `Item`, `StageTile`, `AudioItem`.                                                   | Reading hardcoded numbers instead of `TuningManager`. |
| `src/engine/combat/`   | FSMs, `AnatomyRig`, `VitalitySystem`, hitboxes, ragdoll tiers.                                                      | UI state or DOM queries.                              |
| `src/bridge/`          | Zustand store (`gameStore.ts`), typed event buses (`deckNavBus.ts`).                                                | Physics stepping, Three.js scene manipulation.        |
| `src/ui/styles/`       | `ThemeBlueprint`, `ThemeManager`, CSS custom property injection.                                                    | Component layout logic.                               |
| `src/ui/components/`   | Modular, single-responsibility UI pieces grouped by feature folder.                                                 | Hardcoded hex/RGBA theme colors or raw font names.    |

## Blueprint JSON Contract (Modder API)

All user-editable and shareable assets follow one consistent envelope:

```json
{
  "schemaVersion": 1,
  "type": "tuning | theme | stage | fighter",
  "name": "Human-Readable Cartridge Name",
  "config": {}
}
```

Every importer MUST:

1. Validate structure defensively (`unknown` input, never trust external JSON).
2. Fall back gracefully to factory defaults for missing keys (forward/backward compatibility).
3. Clamp all numeric values to safe physics bounds so imported files cannot produce `NaN`, `Infinity`, or negative dimensions.

## CSS Custom Property Tokens

UI components must only consume semantic tokens from `:root`:

- **Surfaces:** `--ui-canvas-backdrop`, `--ui-surface`, `--ui-surface-translucent`, `--ui-surface-elevated`, `--ui-surface-recessed`
- **Ink & Borders:** `--ui-ink`, `--ui-ink-muted`, `--ui-border`, `--ui-border-strong`
- **Accents:** `--ui-accent-primary`, `--ui-accent-secondary`, `--ui-accent-warning`, `--ui-accent-positive`, `--ui-accent-danger`
- **Typography:** `--font-display`, `--font-body`, `--font-mono`
- **Layout:** `--ui-radius-sm`, `--ui-radius-md`, `--ui-shadow-panel`

## Documentation & JSDoc Conventions

- Include units in JSDoc comments on all physical or temporal fields (`@remarks Units: meters/second`, `60Hz frames`, `seconds`).
- Explain _why_ non-obvious invariants exist (e.g., why `DeckNavigator` runs even when `simulationFrozen` is `true`, or why `TuningShield` refuses activation during `HITSTUN`).

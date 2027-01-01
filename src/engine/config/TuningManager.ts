export const TUNING_SCHEMA_VERSION = 1;

export interface WorldTuning {
  gravity: number;
  roomHeight: number;
  propRestitution: number;
  airFriction: number;
}

export interface LocomotionTuning {
  runSpeed: number;
  shortHopVy: number;
  fullHopVy: number;
  jumpSquatFrames: number;
  maxAirJumps: number;
  infiniteAirJumps: boolean;
  fastFallGravityMult: number;
  stoneSinkGravityMult: number;
  wallJumpVy: number;
  wallJumpSquatFrames: number;
  wallSlideSpeed: number;
  ladderStaminaMult: number;
  sheerWallStaminaMult: number;
  ceilingStaminaMult: number;
  /** Pre-dive windup frames before launch (mirrors jumpSquatFrames). Units: 60Hz frames. */
  diveWindupFrames: number;
  /** Vertical launch velocity for a quick-tap short dive. Units: m/s (negative = down). */
  shortDiveVy: number;
  /** Vertical launch velocity for a held full dive. Units: m/s (negative = down). */
  fullDiveVy: number;
  /** Maximum horizontal takeoff speed at 100% stick tilt (0.0 stick = pure vertical drop). Units: m/s. */
  diveHorizontalSpeed: number;
  /** Mid-dive air steering speed multiplier applied after takeoff. Units: dimensionless. */
  diveAirDriftMult: number;
  /** Maximum active frames before a dive transitions back to Airborne. Units: 60Hz frames. */
  diveMaxFrames: number;
}

export interface CombatTuning {
  /** Global multiplier applied to inverse-HP knockback velocity. */
  knockbackScale: number;
  /** Soft 3D attack facing magnetism half-angle (degrees). */
  attackMagnetismDeg: number;
  /** Damped spring stiffness for Tier 1 flinch impulses. */
  springBoneStiffness: number;
  /** Launch speed threshold (m/s) that promotes hits into Tier 2 Active Ragdoll. */
  activeRagdollThreshold: number;
  /** Base grab escape duration before victim Meta Meter scaling (60Hz frames). */
  grabEscapeBaseFrames: number;
  /** Normal LT/RT Guard outline integrity pool. */
  shieldMaxHp: number;
  /** Passive drain rate while holding normal LT/RT Guard (HP/sec). */
  shieldDrainPerSec: number;
  /** When ON, the Tuning Forcefield absorbs infinite damage while editing. */
  tuningShieldInfinite: boolean;
  /**
   * Tuning Forcefield integrity pool (0 = zero protection; >0 absorbs 100% damage/KB
   * with zero passive decay until broken). Clean exit before break refreshes to 100%.
   */
  tuningShieldHp: number;
  /**
   * Full combat recharge time (seconds) after the Tuning Forcefield has been broken.
   * Lower values recharge nearly instantly; higher values enforce a long cooldown.
   */
  tuningShieldRechargeSec: number;
}

export interface VitalityTuning {
  maxHp: number;
  maxStamina: number;
  hpRegenPerSec: number;
  staminaRegenPerSec: number;
  effectivenessRegenPerSec: number;
  legInjurySpeedPenalty: number;
  armInjuryPowerPenalty: number;
  foodBurstHeal: number;
  foodHotDurationSec: number;
}

export interface StageAudioTuning {
  propHp: number;
  wallHp: number;
  floorHp: number;
  floorMinDamage: number;
  maxFloorDecals: number;
  doorClosedLowpassHz: number;
  doorBrokenLowpassHz: number;
}

export interface TuningConfig {
  world: WorldTuning;
  locomotion: LocomotionTuning;
  combat: CombatTuning;
  vitality: VitalityTuning;
  stageAudio: StageAudioTuning;
}

export type TuningCategory = keyof TuningConfig;

export interface TuningBlueprint {
  schemaVersion: number;
  type: "tuning";
  name: string;
  config: TuningConfig;
}

export interface TuningPreset {
  id: string;
  name: string;
  builtIn: boolean;
  config: TuningConfig;
}

export interface RangeFieldDescriptor {
  kind: "range";
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export interface ToggleFieldDescriptor {
  kind: "toggle";
  key: string;
  label: string;
  hint?: string;
}

export type TuningFieldDescriptor =
  | RangeFieldDescriptor
  | ToggleFieldDescriptor;

export interface TuningCategoryDescriptor {
  id: TuningCategory;
  label: string;
  code: string;
  fields: readonly TuningFieldDescriptor[];
}

export const FACTORY_DEFAULTS: TuningConfig = {
  world: {
    gravity: -24.0,
    roomHeight: 6.2,
    propRestitution: 0.4,
    airFriction: 0.04,
  },
  locomotion: {
    runSpeed: 7.5,
    shortHopVy: 9.0,
    fullHopVy: 14.0,
    jumpSquatFrames: 4,
    maxAirJumps: 1,
    infiniteAirJumps: false,
    fastFallGravityMult: 1.5,
    stoneSinkGravityMult: 3.0,
    diveWindupFrames: 4,
    shortDiveVy: -8.5,
    fullDiveVy: -16.5,
    diveHorizontalSpeed: 10.5,
    diveAirDriftMult: 0.85,
    diveMaxFrames: 26,
    wallJumpVy: 13.0,
    wallJumpSquatFrames: 3,
    wallSlideSpeed: 2.6,
    ladderStaminaMult: 0.2,
    sheerWallStaminaMult: 1.0,
    ceilingStaminaMult: 1.4,
  },
  combat: {
    knockbackScale: 1.0,
    attackMagnetismDeg: 28,
    springBoneStiffness: 18.0,
    activeRagdollThreshold: 14.0,
    grabEscapeBaseFrames: 90,
    shieldMaxHp: 100,
    shieldDrainPerSec: 12,
    tuningShieldInfinite: false,
    tuningShieldHp: 60,
    tuningShieldRechargeSec: 15.0,
  },
  vitality: {
    maxHp: 100,
    maxStamina: 100,
    hpRegenPerSec: 6.5,
    staminaRegenPerSec: 18.0,
    effectivenessRegenPerSec: 35.0,
    legInjurySpeedPenalty: 0.35,
    armInjuryPowerPenalty: 0.35,
    foodBurstHeal: 18,
    foodHotDurationSec: 6.0,
  },
  stageAudio: {
    propHp: 35,
    wallHp: 100,
    floorHp: 350,
    floorMinDamage: 18,
    maxFloorDecals: 12,
    doorClosedLowpassHz: 400,
    doorBrokenLowpassHz: 2200,
  },
};

export const TUNING_CATEGORIES: readonly TuningCategoryDescriptor[] = [
  {
    id: "world",
    label: "World",
    code: "01",
    fields: [
      {
        kind: "range",
        key: "gravity",
        label: "Gravity",
        min: -45,
        max: -4,
        step: 0.5,
        unit: "m/s²",
      },
      {
        kind: "range",
        key: "roomHeight",
        label: "Loft Ceiling Height",
        min: 4.0,
        max: 10.0,
        step: 0.2,
        unit: "m",
      },
      {
        kind: "range",
        key: "propRestitution",
        label: "Prop Bounce",
        min: 0.0,
        max: 0.95,
        step: 0.05,
      },
      {
        kind: "range",
        key: "airFriction",
        label: "Air Drag",
        min: 0.0,
        max: 0.25,
        step: 0.01,
      },
    ],
  },
  {
    id: "locomotion",
    label: "Move",
    code: "02",
    fields: [
      {
        kind: "toggle",
        key: "infiniteAirJumps",
        label: "Infinite Air Jumps",
        hint: "Overrides Max Air Jumps",
      },
      {
        kind: "range",
        key: "maxAirJumps",
        label: "Max Air Jumps",
        min: 0,
        max: 6,
        step: 1,
      },
      {
        kind: "range",
        key: "runSpeed",
        label: "Run Speed",
        min: 3.0,
        max: 16.0,
        step: 0.5,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "shortHopVy",
        label: "Short-Hop Vy",
        min: 4.0,
        max: 18.0,
        step: 0.5,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "fullHopVy",
        label: "Full-Hop Vy",
        min: 6.0,
        max: 24.0,
        step: 0.5,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "jumpSquatFrames",
        label: "JumpSquat Frames",
        min: 1,
        max: 8,
        step: 1,
        unit: "f",
      },
      {
        kind: "range",
        key: "wallJumpVy",
        label: "Wall-Jump Vy",
        min: 6.0,
        max: 22.0,
        step: 0.5,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "wallJumpSquatFrames",
        label: "Wall Prejump Pause",
        min: 1,
        max: 8,
        step: 1,
        unit: "f",
      },
      {
        kind: "range",
        key: "wallSlideSpeed",
        label: "Wall Slide Speed",
        min: 0.0,
        max: 8.0,
        step: 0.2,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "diveWindupFrames",
        label: "Dive Windup",
        min: 1,
        max: 12,
        step: 1,
        unit: "f",
      },
      {
        kind: "range",
        key: "shortDiveVy",
        label: "Short Dive Vy",
        min: -24,
        max: -2,
        step: 0.5,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "fullDiveVy",
        label: "Full Dive Vy",
        min: -30,
        max: -6,
        step: 0.5,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "diveHorizontalSpeed",
        label: "Dive Takeoff Speed",
        min: 0,
        max: 20,
        step: 0.5,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "diveAirDriftMult",
        label: "Dive Air Drift",
        min: 0,
        max: 2.0,
        step: 0.05,
        unit: "x",
      },
      {
        kind: "range",
        key: "diveMaxFrames",
        label: "Dive Duration",
        min: 8,
        max: 60,
        step: 1,
        unit: "f",
      },
      {
        kind: "range",
        key: "fastFallGravityMult",
        label: "Fast-Fall Mult",
        min: 1.0,
        max: 3.0,
        step: 0.1,
        unit: "x",
      },
      {
        kind: "range",
        key: "stoneSinkGravityMult",
        label: "Stone-Sink Mult",
        min: 1.5,
        max: 5.0,
        step: 0.1,
        unit: "x",
      },
      {
        kind: "range",
        key: "ladderStaminaMult",
        label: "Ladder Drain Mult",
        min: 0.0,
        max: 1.0,
        step: 0.05,
        unit: "x",
      },
      {
        kind: "range",
        key: "sheerWallStaminaMult",
        label: "Sheer Wall Drain",
        min: 0.2,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        kind: "range",
        key: "ceilingStaminaMult",
        label: "Ceiling Drain Mult",
        min: 0.2,
        max: 3.0,
        step: 0.1,
        unit: "x",
      },
    ],
  },
  {
    id: "combat",
    label: "Combat",
    code: "03",
    fields: [
      {
        kind: "range",
        key: "knockbackScale",
        label: "Knockback Scale",
        min: 0.3,
        max: 2.5,
        step: 0.05,
        unit: "x",
      },
      {
        kind: "range",
        key: "attackMagnetismDeg",
        label: "Soft Magnetism Cone",
        min: 0,
        max: 60,
        step: 2,
        unit: "°",
      },
      {
        kind: "range",
        key: "springBoneStiffness",
        label: "Spring-Bone Stiffness",
        min: 4,
        max: 40,
        step: 1,
      },
      {
        kind: "range",
        key: "activeRagdollThreshold",
        label: "Active Ragdoll Launch",
        min: 4,
        max: 30,
        step: 1,
        unit: "m/s",
      },
      {
        kind: "range",
        key: "grabEscapeBaseFrames",
        label: "Grab Escape Base",
        min: 30,
        max: 180,
        step: 5,
        unit: "f",
      },
      {
        kind: "range",
        key: "shieldMaxHp",
        label: "Guard Shield HP",
        min: 30,
        max: 200,
        step: 5,
      },
      {
        kind: "range",
        key: "shieldDrainPerSec",
        label: "Guard Drain Rate",
        min: 2,
        max: 35,
        step: 1,
        unit: "/s",
      },
      {
        kind: "toggle",
        key: "tuningShieldInfinite",
        label: "Infinite Tuning Shield",
        hint: "Unbreakable forcefield while editing",
      },
      {
        kind: "range",
        key: "tuningShieldHp",
        label: "Tuning Shield HP",
        min: 0,
        max: 250,
        step: 5,
      },
      {
        kind: "range",
        key: "tuningShieldRechargeSec",
        label: "Tuning Shield Recharge",
        min: 0.2,
        max: 60.0,
        step: 0.2,
        unit: "s",
      },
    ],
  },
  {
    id: "vitality",
    label: "Vital",
    code: "04",
    fields: [
      {
        kind: "range",
        key: "maxHp",
        label: "Max HP",
        min: 50,
        max: 250,
        step: 10,
      },
      {
        kind: "range",
        key: "maxStamina",
        label: "Max Stamina",
        min: 50,
        max: 250,
        step: 10,
      },
      {
        kind: "range",
        key: "hpRegenPerSec",
        label: "HP Regen Rate",
        min: 0,
        max: 25,
        step: 0.5,
        unit: "/s",
      },
      {
        kind: "range",
        key: "staminaRegenPerSec",
        label: "Stamina Regen",
        min: 2,
        max: 50,
        step: 1,
        unit: "/s",
      },
      {
        kind: "range",
        key: "effectivenessRegenPerSec",
        label: "Effectiveness Regen",
        min: 5,
        max: 80,
        step: 5,
        unit: "/s",
      },
      {
        kind: "range",
        key: "legInjurySpeedPenalty",
        label: "Leg Injury Penalty",
        min: 0,
        max: 0.7,
        step: 0.05,
        unit: "x",
      },
      {
        kind: "range",
        key: "armInjuryPowerPenalty",
        label: "Arm Injury Penalty",
        min: 0,
        max: 0.7,
        step: 0.05,
        unit: "x",
      },
      {
        kind: "range",
        key: "foodBurstHeal",
        label: "Food Burst Heal",
        min: 5,
        max: 50,
        step: 1,
      },
      {
        kind: "range",
        key: "foodHotDurationSec",
        label: "Food HoT Duration",
        min: 1,
        max: 15,
        step: 0.5,
        unit: "s",
      },
    ],
  },
  {
    id: "stageAudio",
    label: "Stage",
    code: "05",
    fields: [
      {
        kind: "range",
        key: "propHp",
        label: "Prop Tile HP",
        min: 10,
        max: 150,
        step: 5,
      },
      {
        kind: "range",
        key: "wallHp",
        label: "Wall / Door HP",
        min: 25,
        max: 300,
        step: 5,
      },
      {
        kind: "range",
        key: "floorHp",
        label: "Floor Tile HP",
        min: 80,
        max: 600,
        step: 10,
      },
      {
        kind: "range",
        key: "floorMinDamage",
        label: "Floor Min Damage",
        min: 0,
        max: 40,
        step: 1,
      },
      {
        kind: "range",
        key: "maxFloorDecals",
        label: "Max Floor Cracks",
        min: 2,
        max: 24,
        step: 1,
      },
      {
        kind: "range",
        key: "doorClosedLowpassHz",
        label: "Closed Door Lowpass",
        min: 150,
        max: 1200,
        step: 50,
        unit: "Hz",
      },
      {
        kind: "range",
        key: "doorBrokenLowpassHz",
        label: "Broken Door Lowpass",
        min: 800,
        max: 6000,
        step: 100,
        unit: "Hz",
      },
    ],
  },
];

function cloneConfig(config: TuningConfig): TuningConfig {
  return {
    world: { ...config.world },
    locomotion: { ...config.locomotion },
    combat: { ...config.combat },
    vitality: { ...config.vitality },
    stageAudio: { ...config.stageAudio },
  };
}

function buildPresetConfig(overrides: {
  [K in TuningCategory]?: Partial<TuningConfig[K]>;
}): TuningConfig {
  const base = cloneConfig(FACTORY_DEFAULTS);
  return {
    world: { ...base.world, ...overrides.world },
    locomotion: { ...base.locomotion, ...overrides.locomotion },
    combat: { ...base.combat, ...overrides.combat },
    vitality: { ...base.vitality, ...overrides.vitality },
    stageAudio: { ...base.stageAudio, ...overrides.stageAudio },
  };
}

const BUILT_IN_PRESETS: readonly TuningPreset[] = [
  {
    id: "builtin:standard-loft",
    name: "Standard Loft (Default)",
    builtIn: true,
    config: cloneConfig(FACTORY_DEFAULTS),
  },
  {
    id: "builtin:moon-gravity",
    name: "Moon Gravity",
    builtIn: true,
    config: buildPresetConfig({
      world: { gravity: -9.5, roomHeight: 7.4, propRestitution: 0.65 },
      locomotion: { maxAirJumps: 2, fullHopVy: 11.5, wallSlideSpeed: 1.0 },
      combat: { knockbackScale: 1.25 },
    }),
  },
  {
    id: "builtin:infinite-sandbox",
    name: "Infinite Jump Sandbox",
    builtIn: true,
    config: buildPresetConfig({
      world: { gravity: -20.0, roomHeight: 8.2, propRestitution: 0.5 },
      locomotion: {
        infiniteAirJumps: true,
        runSpeed: 9.5,
        wallJumpSquatFrames: 2,
      },
    }),
  },
  {
    id: "builtin:glass-room",
    name: "Glass Room",
    builtIn: true,
    config: buildPresetConfig({
      world: { propRestitution: 0.55 },
      combat: { knockbackScale: 1.45, activeRagdollThreshold: 9.0 },
      stageAudio: { propHp: 15, wallHp: 45, floorHp: 140, floorMinDamage: 8 },
    }),
  },
];

const ACTIVE_STORAGE_KEY = "smash-hit:tuning:active:v1";
const PRESETS_STORAGE_KEY = "smash-hit:tuning:presets:v1";

export type TuningListener = (config: TuningConfig) => void;

export class TuningManager {
  private static instance: TuningManager | null = null;

  private activeConfig: TuningConfig;
  private activePresetId: string | null = "builtin:standard-loft";
  private userPresets: TuningPreset[] = [];
  private readonly listeners = new Set<TuningListener>();

  private constructor() {
    this.userPresets = this.loadUserPresets();
    this.activeConfig = this.loadActiveConfig();
    this.syncActivePresetMatch();
  }

  public static getInstance(): TuningManager {
    if (!TuningManager.instance) {
      TuningManager.instance = new TuningManager();
    }
    return TuningManager.instance;
  }

  public getConfig(): TuningConfig {
    return this.activeConfig;
  }

  public getActivePresetId(): string | null {
    return this.activePresetId;
  }

  public getPresets(): TuningPreset[] {
    return [...BUILT_IN_PRESETS, ...this.userPresets];
  }

  public subscribe(listener: TuningListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setField<C extends TuningCategory, K extends keyof TuningConfig[C]>(
    category: C,
    key: K,
    value: TuningConfig[C][K],
  ): void {
    const sanitized = this.sanitizeField(category, String(key), value);
    if (this.activeConfig[category][key] === sanitized) return;

    this.activeConfig = {
      ...this.activeConfig,
      [category]: {
        ...this.activeConfig[category],
        [key]: sanitized,
      },
    };
    this.activePresetId = null;
    this.persistActive();
    this.emit();
  }

  public resetField<C extends TuningCategory, K extends keyof TuningConfig[C]>(
    category: C,
    key: K,
  ): void {
    this.setField(category, key, FACTORY_DEFAULTS[category][key]);
  }

  public resetCategory(category: TuningCategory): void {
    this.activeConfig = {
      ...this.activeConfig,
      [category]: { ...FACTORY_DEFAULTS[category] },
    };
    this.syncActivePresetMatch();
    this.persistActive();
    this.emit();
  }

  public resetAll(): void {
    this.activeConfig = cloneConfig(FACTORY_DEFAULTS);
    this.activePresetId = "builtin:standard-loft";
    this.persistActive();
    this.emit();
  }

  public applyPreset(presetId: string): boolean {
    const preset = this.getPresets().find((p) => p.id === presetId);
    if (!preset) return false;

    this.activeConfig = this.sanitizeConfig(preset.config);
    this.activePresetId = preset.id;
    this.persistActive();
    this.emit();
    return true;
  }

  public saveUserPreset(rawName: string): TuningPreset | null {
    const name = rawName.trim().slice(0, 32);
    if (!name) return null;

    const existing = this.userPresets.find(
      (p) => p.name.toLowerCase() === name.toLowerCase(),
    );

    if (existing) {
      existing.config = cloneConfig(this.activeConfig);
      this.activePresetId = existing.id;
      this.persistUserPresets();
      this.emit();
      return existing;
    }

    const created: TuningPreset = {
      id: `user:${Date.now().toString(36)}`,
      name,
      builtIn: false,
      config: cloneConfig(this.activeConfig),
    };
    this.userPresets = [...this.userPresets, created];
    this.activePresetId = created.id;
    this.persistUserPresets();
    this.emit();
    return created;
  }

  public deleteUserPreset(presetId: string): boolean {
    const before = this.userPresets.length;
    this.userPresets = this.userPresets.filter((p) => p.id !== presetId);
    if (this.userPresets.length === before) return false;

    if (this.activePresetId === presetId) {
      this.activePresetId = null;
    }
    this.persistUserPresets();
    this.emit();
    return true;
  }

  public exportBlueprintJson(name = "Custom House Rules"): string {
    const blueprint: TuningBlueprint = {
      schemaVersion: TUNING_SCHEMA_VERSION,
      type: "tuning",
      name,
      config: cloneConfig(this.activeConfig),
    };
    return JSON.stringify(blueprint);
  }

  public importBlueprintJson(
    rawJson: string,
  ): { ok: true; name: string } | { ok: false; error: string } {
    try {
      const parsed: unknown = JSON.parse(rawJson.trim());
      if (!parsed || typeof parsed !== "object") {
        return { ok: false, error: "Blueprint must be a JSON object." };
      }

      const record = parsed as Record<string, unknown>;
      const rawConfig =
        record.type === "tuning" &&
        record.config &&
        typeof record.config === "object"
          ? record.config
          : record;

      this.activeConfig = this.sanitizeConfig(rawConfig);
      this.activePresetId = null;
      this.persistActive();
      this.emit();

      const importedName =
        typeof record.name === "string" && record.name.trim()
          ? record.name.trim()
          : "Imported Blueprint";
      return { ok: true, name: importedName };
    } catch {
      return { ok: false, error: "Invalid JSON syntax." };
    }
  }

  private sanitizeField(
    category: TuningCategory,
    key: string,
    rawValue: unknown,
  ): unknown {
    const catDesc = TUNING_CATEGORIES.find((c) => c.id === category);
    const fieldDesc = catDesc?.fields.find((f) => f.key === key);
    const fallback = (
      FACTORY_DEFAULTS[category] as unknown as Record<string, unknown>
    )[key];

    if (!fieldDesc) return fallback;

    if (fieldDesc.kind === "toggle") {
      return typeof rawValue === "boolean" ? rawValue : Boolean(fallback);
    }

    if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
      return fallback;
    }

    const clamped = Math.min(Math.max(rawValue, fieldDesc.min), fieldDesc.max);
    // Avoid IEEE-754 slider drift (e.g., 0.30000000000000004)
    return Math.round(clamped * 1000) / 1000;
  }

  private sanitizeConfig(raw: unknown): TuningConfig {
    const result = cloneConfig(FACTORY_DEFAULTS);
    if (!raw || typeof raw !== "object") return result;

    const source = raw as Record<string, unknown>;
    for (const catDesc of TUNING_CATEGORIES) {
      const rawCat = source[catDesc.id];
      if (!rawCat || typeof rawCat !== "object") continue;

      const srcCat = rawCat as Record<string, unknown>;
      const dstCat = result[catDesc.id] as unknown as Record<string, unknown>;
      for (const field of catDesc.fields) {
        if (field.key in srcCat) {
          dstCat[field.key] = this.sanitizeField(
            catDesc.id,
            field.key,
            srcCat[field.key],
          );
        }
      }
    }
    return result;
  }

  private syncActivePresetMatch(): void {
    const activeStr = JSON.stringify(this.activeConfig);
    const matched = this.getPresets().find(
      (preset) => JSON.stringify(preset.config) === activeStr,
    );
    this.activePresetId = matched ? matched.id : null;
  }

  private loadActiveConfig(): TuningConfig {
    try {
      const raw = window.localStorage.getItem(ACTIVE_STORAGE_KEY);
      if (!raw) return cloneConfig(FACTORY_DEFAULTS);
      return this.sanitizeConfig(JSON.parse(raw));
    } catch {
      return cloneConfig(FACTORY_DEFAULTS);
    }
  }

  private loadUserPresets(): TuningPreset[] {
    try {
      const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === "object"),
        )
        .map((item, idx) => ({
          id: typeof item.id === "string" ? item.id : `user:loaded-${idx}`,
          name:
            typeof item.name === "string" && item.name.trim()
              ? item.name.trim()
              : `Preset ${idx + 1}`,
          builtIn: false,
          config: this.sanitizeConfig(item.config),
        }));
    } catch {
      return [];
    }
  }

  private persistActive(): void {
    try {
      window.localStorage.setItem(
        ACTIVE_STORAGE_KEY,
        JSON.stringify(this.activeConfig),
      );
    } catch {
      // Ignore storage quota errors in restricted browser contexts
    }
  }

  private persistUserPresets(): void {
    try {
      window.localStorage.setItem(
        PRESETS_STORAGE_KEY,
        JSON.stringify(this.userPresets),
      );
    } catch {
      // Ignore storage quota errors in restricted browser contexts
    }
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.activeConfig);
    }
  }
}

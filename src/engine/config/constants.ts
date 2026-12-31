export const ENGINE_CONFIG = {
  TICK_RATE: 60,
  FIXED_DT: 1 / 60,
  MAX_FRAME_TIME: 0.1,
  GRAVITY: -24.0,
} as const;

export const MATCH_RULES = {
  DEFAULT_STOCKS: 5,
  MAX_PLAYERS: 4,
  IDLE_HUD_DELAY_FRAMES: 60, // 1.0s still before Meta Meter fades in
} as const;

export const INPUT_CONFIG = {
  STICK_DEADZONE: 0.15,
  TRIGGER_THRESHOLD: 0.25,
  JUMPSQUAT_FRAMES: 4,
  THROW_TAP_MAX_FRAMES: 12,
  CEILING_REBOUND_WINDOW_FRAMES: 6,
  CEILING_REBOUND_MIN_VY: 8.0,
} as const;

export const LOCOMOTION_CONFIG = {
  SHORT_HOP_VY: 9.0,
  FULL_HOP_VY: 14.0,
  FAST_FALL_GRAVITY_MULT: 1.5,
  STONE_SINK_GRAVITY_MULT: 3.0,
  WALL_JUMP_VY: 13.0,
} as const;

export const ANATOMY_MULTIPLIERS = {
  SAFE: 0.0,      // Hands, Feet, Paws, Talons, Cane tip, Wheelchair rims
  THIGH: 0.8,     // Legs / Lower limbs
  SHOULDER: 1.0,  // Shoulders & Arms
  TORSO: 1.2,     // Spine / Chest / Pelvis
  HEAD: 1.8,      // Head / Central Core
} as const;

export type AnatomyZone = keyof typeof ANATOMY_MULTIPLIERS;

export const VITALITY_CONFIG = {
  MAX_HP: 100,
  MAX_STAMINA: 100,
  TRAUMA_NOTCHES: [75, 50, 25] as const,
  SHIELD_MAX_HP: 100,
  SHIELD_DRAIN_PER_SEC: 12,
  SHIELD_MAX_OUTLINE_THICKNESS: 0.035,
} as const;

export const TILE_TIERS = {
  PROP: { hp: 35, minDamage: 5, maxDecals: 2 },
  WALL: { hp: 100, minDamage: 10, maxDecals: 4 },
  DOOR: { hp: 100, minDamage: 10, maxDecals: 4 },
  FLOOR: { hp: 350, minDamage: 18, maxDecals: 12, sagThresholdRatio: 0.25 },
} as const;

export type TileTier = keyof typeof TILE_TIERS;

export const CAMERA_CONFIG = {
  FOV: 48,
  MAX_YAW_DEG: 30,
  PITCH_DEG: 28,
  MIN_DISTANCE: 6.5,
  MAX_DISTANCE: 14.5,
  FRAME_PADDING: 2.2,
  SMOOTH_SPEED: 6.0,
  YAW_FROM_X_FACTOR: 0.08,
  OCCLUSION_FADE_OPACITY: 0.07,
  OCCLUSION_FADE_SPEED: 11.0,
} as const;
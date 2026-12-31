import type { PlayerInputState } from './InputManager';

export type DeckNavCommand =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'prevTab'
  | 'nextTab'
  | 'activate'
  | 'resetField';

const STICK_NAV_THRESHOLD = 0.55;
/** Frames held before directional auto-repeat engages (60Hz frames). */
const REPEAT_INITIAL_DELAY_FRAMES = 16;
/** Frames between repeated steps while holding a direction (60Hz frames). */
const REPEAT_INTERVAL_FRAMES = 4;

/**
 * Pure-TypeScript 60Hz input translator for controller-driven Tuning Deck editing.
 * Handles D-Pad + Left Stick repeat timing cleanly without React dependencies.
 */
export class DeckNavigator {
  private vertDir: -1 | 0 | 1 = 0;
  private vertFrames = 0;

  private horizDir: -1 | 0 | 1 = 0;
  private horizFrames = 0;

  public reset(): void {
    this.vertDir = 0;
    this.vertFrames = 0;
    this.horizDir = 0;
    this.horizFrames = 0;
  }

  /**
   * Evaluates the owning player's current 60Hz input state and returns any
   * discrete UI navigation commands fired on this tick.
   */
  public poll(input: PlayerInputState): DeckNavCommand[] {
    const commands: DeckNavCommand[] = [];
    const { buttons } = input;

    // 1. Channel tab switching (LB / RB)
    if (buttons.lb.justPressed) commands.push('prevTab');
    if (buttons.rb.justPressed) commands.push('nextTab');

    // 2. Toggle activation (A) & single-field factory reset (X)
    if (buttons.a.justPressed) commands.push('activate');
    if (buttons.x.justPressed) commands.push('resetField');

    // 3. Vertical focus navigation (D-Pad Up/Down or Left Stick Y)
    let rawVert: -1 | 0 | 1 = 0;
    if (buttons.dpadUp.isHeld || input.moveZ <= -STICK_NAV_THRESHOLD) {
      rawVert = -1;
    } else if (buttons.dpadDown.isHeld || input.moveZ >= STICK_NAV_THRESHOLD) {
      rawVert = 1;
    }

    if (this.advanceAxis(rawVert, 'vert')) {
      commands.push(rawVert === -1 ? 'up' : 'down');
    }

    // 4. Horizontal slider stepping (D-Pad Left/Right or Left Stick X)
    let rawHoriz: -1 | 0 | 1 = 0;
    if (buttons.dpadLeft.isHeld || input.moveX <= -STICK_NAV_THRESHOLD) {
      rawHoriz = -1;
    } else if (buttons.dpadRight.isHeld || input.moveX >= STICK_NAV_THRESHOLD) {
      rawHoriz = 1;
    }

    if (this.advanceAxis(rawHoriz, 'horiz')) {
      commands.push(rawHoriz === -1 ? 'left' : 'right');
    }

    return commands;
  }

  private advanceAxis(dir: -1 | 0 | 1, axis: 'vert' | 'horiz'): boolean {
    if (axis === 'vert') {
      if (dir === 0) {
        this.vertDir = 0;
        this.vertFrames = 0;
        return false;
      }
      if (dir !== this.vertDir) {
        this.vertDir = dir;
        this.vertFrames = 1;
        return true;
      }
      this.vertFrames += 1;
      return (
        this.vertFrames >= REPEAT_INITIAL_DELAY_FRAMES &&
        (this.vertFrames - REPEAT_INITIAL_DELAY_FRAMES) % REPEAT_INTERVAL_FRAMES === 0
      );
    }

    if (dir === 0) {
      this.horizDir = 0;
      this.horizFrames = 0;
      return false;
    }
    if (dir !== this.horizDir) {
      this.horizDir = dir;
      this.horizFrames = 1;
      return true;
    }
    this.horizFrames += 1;
    return (
      this.horizFrames >= REPEAT_INITIAL_DELAY_FRAMES &&
      (this.horizFrames - REPEAT_INITIAL_DELAY_FRAMES) % REPEAT_INTERVAL_FRAMES === 0
    );
  }
}
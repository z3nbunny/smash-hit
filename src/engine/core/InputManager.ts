import { INPUT_CONFIG, MATCH_RULES } from '../config/constants';

export type ActionButton =
  | 'a'
  | 'b'
  | 'x'
  | 'y'
  | 'lb'
  | 'rb'
  | 'lt'
  | 'rt'
  | 'select'
  | 'start';

export type InputSource = 'gamepad' | 'keyboard' | 'none';

export interface ButtonState {
  isHeld: boolean;
  justPressed: boolean;
  justReleased: boolean;
  heldFrames: number;
  /** Exact frame count held on the tick this button is released (for short-hop / tap-throw checks). */
  lastHeldFrames: number;
}

export interface PlayerInputState {
  readonly slot: number;
  connected: boolean;
  source: InputSource;
  /** Horizontal left/right (-1 to +1, mapped to World X). */
  moveX: number;
  /** Forward/back (-1 north to +1 south, mapped to World Z). */
  moveZ: number;
  readonly buttons: Record<ActionButton, ButtonState>;
}

const ALL_BUTTONS: readonly ActionButton[] = [
  'a',
  'b',
  'x',
  'y',
  'lb',
  'rb',
  'lt',
  'rt',
  'select',
  'start',
];

/** W3C Standard Gamepad ("Xbox") button indices */
const STANDARD_GAMEPAD_MAP: Record<ActionButton, number> = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  select: 8,
  start: 9,
};

/** Keyboard fallback bindings mapped to Player Slot 0 */
const KEYBOARD_BUTTON_MAP: Record<ActionButton, readonly string[]> = {
  a: ['Space'],
  b: ['KeyJ'],
  x: ['KeyK'],
  y: ['KeyL'],
  lb: ['KeyU'],
  rb: ['KeyO'],
  lt: ['ShiftLeft', 'KeyI'],
  rt: ['ShiftRight'],
  select: ['Tab'],
  start: ['Enter'],
};

const PREVENT_DEFAULT_KEYS = new Set<string>([
  'Space',
  'Tab',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

function isTextInputFocused(): boolean {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  const tag = active.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable;
}

export class InputManager {
  private readonly slots: PlayerInputState[] = [];
  private readonly heldKeys = new Set<string>();
  private keyboardActive = false;

  constructor() {
    for (let slot = 0; slot < MATCH_RULES.MAX_PLAYERS; slot++) {
      this.slots.push(this.createEmptySlot(slot));
    }

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
  }

  /**
   * Call once at the start of every 60Hz fixedUpdate() tick.
   */
  public poll(): void {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const typingInUi = isTextInputFocused();

    for (let slot = 0; slot < MATCH_RULES.MAX_PLAYERS; slot++) {
      const state = this.slots[slot];
      const pad = gamepads[slot] ?? null;

      if (pad && pad.connected) {
        state.connected = true;
        state.source = 'gamepad';

        const stick = this.applyRadialDeadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
        state.moveX = stick.x;
        state.moveZ = stick.z;

        for (const button of ALL_BUTTONS) {
          const isDown = this.readGamepadButton(pad, button);
          this.advanceButtonState(state.buttons[button], isDown);
        }
      } else if (slot === 0 && this.keyboardActive) {
        state.connected = true;
        state.source = 'keyboard';

        if (typingInUi) {
          state.moveX = 0;
          state.moveZ = 0;
          for (const button of ALL_BUTTONS) {
            this.advanceButtonState(state.buttons[button], false);
          }
        } else {
          const stick = this.readKeyboardStick();
          state.moveX = stick.x;
          state.moveZ = stick.z;

          for (const button of ALL_BUTTONS) {
            const isDown = this.readKeyboardButton(button);
            this.advanceButtonState(state.buttons[button], isDown);
          }
        }
      } else {
        state.connected = false;
        state.source = 'none';
        state.moveX = 0;
        state.moveZ = 0;

        for (const button of ALL_BUTTONS) {
          this.advanceButtonState(state.buttons[button], false);
        }
      }
    }
  }

  public getPlayerInput(slot: number): PlayerInputState {
    if (slot < 0 || slot >= this.slots.length) {
      throw new RangeError(`Invalid player input slot: ${slot}`);
    }
    return this.slots[slot];
  }

  public getAllInputs(): readonly PlayerInputState[] {
    return this.slots;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    this.heldKeys.clear();
  }

  private createEmptySlot(slot: number): PlayerInputState {
    const buttons = {} as Record<ActionButton, ButtonState>;
    for (const button of ALL_BUTTONS) {
      buttons[button] = {
        isHeld: false,
        justPressed: false,
        justReleased: false,
        heldFrames: 0,
        lastHeldFrames: 0,
      };
    }

    return {
      slot,
      connected: false,
      source: 'none',
      moveX: 0,
      moveZ: 0,
      buttons,
    };
  }

  private advanceButtonState(btn: ButtonState, isDown: boolean): void {
    const wasHeld = btn.isHeld;

    btn.justPressed = isDown && !wasHeld;
    btn.justReleased = !isDown && wasHeld;
    btn.isHeld = isDown;

    if (isDown) {
      btn.heldFrames = wasHeld ? btn.heldFrames + 1 : 1;
      btn.lastHeldFrames = 0;
    } else if (wasHeld) {
      btn.lastHeldFrames = btn.heldFrames;
      btn.heldFrames = 0;
    } else {
      btn.heldFrames = 0;
      btn.lastHeldFrames = 0;
    }
  }

  private applyRadialDeadzone(rawX: number, rawY: number): { x: number; z: number } {
    const magnitude = Math.hypot(rawX, rawY);
    const deadzone = INPUT_CONFIG.STICK_DEADZONE;

    if (magnitude < deadzone) {
      return { x: 0, z: 0 };
    }

    const normalizedMag = Math.min((magnitude - deadzone) / (1 - deadzone), 1);
    const scale = normalizedMag / magnitude;

    return {
      x: rawX * scale,
      z: rawY * scale,
    };
  }

  private readGamepadButton(pad: Gamepad, button: ActionButton): boolean {
    const index = STANDARD_GAMEPAD_MAP[button];
    const gpButton = pad.buttons[index];
    if (!gpButton) return false;

    if (button === 'lt' || button === 'rt') {
      return gpButton.pressed || gpButton.value >= INPUT_CONFIG.TRIGGER_THRESHOLD;
    }

    return gpButton.pressed;
  }

  private readKeyboardStick(): { x: number; z: number } {
    let x = 0;
    let z = 0;

    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) x -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) x += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) z -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) z += 1;

    const mag = Math.hypot(x, z);
    if (mag > 1) {
      x /= mag;
      z /= mag;
    }

    return { x, z };
  }

  private readKeyboardButton(button: ActionButton): boolean {
    const codes = KEYBOARD_BUTTON_MAP[button];
    for (const code of codes) {
      if (this.heldKeys.has(code)) return true;
    }
    return false;
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (isTextInputFocused()) return;

    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }
    this.keyboardActive = true;
    this.heldKeys.add(event.code);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.heldKeys.delete(event.code);
  };

  private handleWindowBlur = (): void => {
    this.heldKeys.clear();
  };

  private handleGamepadConnected = (event: GamepadEvent): void => {
    const { index, id, mapping } = event.gamepad;
    console.info(
      `[InputManager] Controller connected on Slot ${index + 1}: "${id}" (mapping: ${mapping || 'non-standard'})`
    );
  };

  private handleGamepadDisconnected = (event: GamepadEvent): void => {
    console.info(`[InputManager] Controller disconnected from Slot ${event.gamepad.index + 1}`);
  };
}
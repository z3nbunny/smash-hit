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
  | 'start'
  | 'dpadUp'
  | 'dpadDown'
  | 'dpadLeft'
  | 'dpadRight';

export type InputSource = 'gamepad' | 'keyboard' | 'none';

export interface ButtonState {
  isHeld: boolean;
  justPressed: boolean;
  justReleased: boolean;
  heldFrames: number;
  lastHeldFrames: number;
}

export interface PlayerInputState {
  readonly slot: number;
  connected: boolean;
  source: InputSource;
  moveX: number;
  moveZ: number;
  readonly buttons: Record<ActionButton, ButtonState>;
}

const ALL_BUTTONS: readonly ActionButton[] = [
  'a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt',
  'select', 'start', 'dpadUp', 'dpadDown', 'dpadLeft', 'dpadRight',
];

const STANDARD_GAMEPAD_MAP: Record<ActionButton, number> = {
  a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7,
  select: 8, start: 9, dpadUp: 12, dpadDown: 13, dpadLeft: 14, dpadRight: 15,
};

interface KeyboardProfile {
  moveLeft: string[];
  moveRight: string[];
  moveUp: string[];
  moveDown: string[];
  buttons: Record<ActionButton, readonly string[]>;
}

/** Keyboard Player A: WASD + Space/J/K/L, Tab (Select), Esc/P (Start), Arrows for D-Pad. */
const KEYBOARD_PROFILE_1: KeyboardProfile = {
  moveLeft: ['KeyA'],
  moveRight: ['KeyD'],
  moveUp: ['KeyW'],
  moveDown: ['KeyS'],
  buttons: {
    a: ['Space'],
    b: ['KeyJ'],
    x: ['KeyK'],
    y: ['KeyL'],
    lb: ['KeyU', 'BracketLeft'],
    rb: ['KeyO', 'BracketRight'],
    lt: ['ShiftLeft', 'KeyI'],
    rt: ['ShiftRight'],
    select: ['Tab'],
    start: ['Escape', 'KeyP'],
    dpadUp: ['ArrowUp'],
    dpadDown: ['ArrowDown'],
    dpadLeft: ['ArrowLeft'],
    dpadRight: ['ArrowRight'],
  },
};

/** Keyboard Player B: Numpad/IJKL-style secondary layout so two people can share one keyboard. */
const KEYBOARD_PROFILE_2: KeyboardProfile = {
  moveLeft: ['Numpad4'],
  moveRight: ['Numpad6'],
  moveUp: ['Numpad8'],
  moveDown: ['Numpad5'],
  buttons: {
    a: ['Numpad0', 'Slash'],
    b: ['Numpad1', 'Period'],
    x: ['Numpad2', 'Comma'],
    y: ['Numpad3', 'Quote'],
    lb: ['Numpad7', 'Semicolon'],
    rb: ['Numpad9', 'Backslash'],
    lt: ['NumpadSubtract'],
    rt: ['NumpadAdd'],
    select: ['Backspace'],
    start: ['NumpadEnter'],
    dpadUp: [],
    dpadDown: [],
    dpadLeft: [],
    dpadRight: [],
  },
};

const KEYBOARD_PROFILES: readonly KeyboardProfile[] = [
  KEYBOARD_PROFILE_1,
  KEYBOARD_PROFILE_2,
];

const PREVENT_DEFAULT_KEYS = new Set<string>([
  'Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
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
  private keyboardSlotCount = 2;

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

  /** Sets how many virtual keyboard players (0–2) fill open gamepad slots. */
  public setKeyboardSlotCount(count: 0 | 1 | 2): void {
    this.keyboardSlotCount = count;
  }

  public poll(): void {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const typingInUi = isTextInputFocused();
    const occupiedByGamepad = new Set<number>();

    // Pass 1: Bind physical gamepads to their hardware slots
    for (let slot = 0; slot < MATCH_RULES.MAX_PLAYERS; slot++) {
      const state = this.slots[slot];
      const pad = gamepads[slot] ?? null;

      if (pad && pad.connected) {
        occupiedByGamepad.add(slot);
        state.connected = true;
        state.source = 'gamepad';

        const stick = this.applyRadialDeadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
        state.moveX = stick.x;
        state.moveZ = stick.z;

        for (const button of ALL_BUTTONS) {
          this.advanceButtonState(state.buttons[button], this.readGamepadButton(pad, button));
        }
      }
    }

    // Pass 2: Assign up to 2 keyboard profiles into the first open slots
    let nextProfileIndex = 0;
    const kbAssignments = new Map<number, KeyboardProfile>();
    if (this.keyboardActive && !typingInUi && this.keyboardSlotCount > 0) {
      for (let slot = 0; slot < MATCH_RULES.MAX_PLAYERS; slot++) {
        if (occupiedByGamepad.has(slot)) continue;
        if (nextProfileIndex >= this.keyboardSlotCount) break;
        kbAssignments.set(slot, KEYBOARD_PROFILES[nextProfileIndex]);
        nextProfileIndex += 1;
      }
    }

    for (let slot = 0; slot < MATCH_RULES.MAX_PLAYERS; slot++) {
      if (occupiedByGamepad.has(slot)) continue;
      const state = this.slots[slot];
      const profile = kbAssignments.get(slot);

      if (profile) {
        state.connected = true;
        state.source = 'keyboard';
        const stick = this.readKeyboardStick(profile);
        state.moveX = stick.x;
        state.moveZ = stick.z;

        for (const button of ALL_BUTTONS) {
          const isDown = profile.buttons[button].some((code) => this.heldKeys.has(code));
          this.advanceButtonState(state.buttons[button], isDown);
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
        isHeld: false, justPressed: false, justReleased: false,
        heldFrames: 0, lastHeldFrames: 0,
      };
    }
    return { slot, connected: false, source: 'none', moveX: 0, moveZ: 0, buttons };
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
    if (magnitude < deadzone) return { x: 0, z: 0 };

    const normalizedMag = Math.min((magnitude - deadzone) / (1 - deadzone), 1);
    const scale = normalizedMag / magnitude;
    return { x: rawX * scale, z: rawY * scale };
  }

  private readGamepadButton(pad: Gamepad, button: ActionButton): boolean {
    const gpButton = pad.buttons[STANDARD_GAMEPAD_MAP[button]];
    if (!gpButton) return false;
    if (button === 'lt' || button === 'rt') {
      return gpButton.pressed || gpButton.value >= INPUT_CONFIG.TRIGGER_THRESHOLD;
    }
    return gpButton.pressed;
  }

  private readKeyboardStick(profile: KeyboardProfile): { x: number; z: number } {
    let x = 0;
    let z = 0;
    if (profile.moveLeft.some((c) => this.heldKeys.has(c))) x -= 1;
    if (profile.moveRight.some((c) => this.heldKeys.has(c))) x += 1;
    if (profile.moveUp.some((c) => this.heldKeys.has(c))) z -= 1;
    if (profile.moveDown.some((c) => this.heldKeys.has(c))) z += 1;

    const mag = Math.hypot(x, z);
    if (mag > 1) { x /= mag; z /= mag; }
    return { x, z };
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (isTextInputFocused()) return;
    if (PREVENT_DEFAULT_KEYS.has(event.code)) event.preventDefault();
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
    console.info(
      `[InputManager] Controller connected on Slot ${event.gamepad.index + 1}: "${event.gamepad.id}"`
    );
  };

  private handleGamepadDisconnected = (event: GamepadEvent): void => {
    console.info(`[InputManager] Controller disconnected from Slot ${event.gamepad.index + 1}`);
  };
}
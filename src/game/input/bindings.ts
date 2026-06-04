import type { InputAction } from "./actions";

/**
 * Keyboard bindings keyed by `KeyboardEvent.code`.
 * This is the single source of truth for key mappings; scenes resolve codes
 * through `actionForKeyCode` instead of hardcoding key checks.
 */
export const KEYBOARD_BINDINGS: Record<InputAction, string[]> = {
  moveLeft: ["KeyA", "ArrowLeft"],
  moveRight: ["KeyD", "ArrowRight"],
  jump: ["KeyW", "ArrowUp"],
  interact: ["KeyE", "Enter"],
  scan: ["Space"],
  switchCharacter: ["Tab", "KeyQ"],
  pause: ["Escape"],
};

const CODE_TO_ACTION: Record<string, InputAction> = Object.entries(
  KEYBOARD_BINDINGS,
).reduce((map, [action, codes]) => {
  codes.forEach((code) => {
    map[code] = action as InputAction;
  });
  return map;
}, {} as Record<string, InputAction>);

export function actionForKeyCode(code: string): InputAction | undefined {
  return CODE_TO_ACTION[code];
}

export function isHandledKeyCode(code: string): boolean {
  return code in CODE_TO_ACTION;
}

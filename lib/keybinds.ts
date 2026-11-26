export type ActionKey = 'forward' | 'back' | 'left' | 'right' | 'sprint';

export type Keybinds = Record<ActionKey, string>;

export const ACTION_LABELS: Record<ActionKey, string> = {
  forward: 'İleri',
  back: 'Geri',
  left: 'Sol',
  right: 'Sağ',
  sprint: 'Koş',
};

/** Değerler KeyboardEvent.code — klavye düzeninden bağımsızdır. */
export const DEFAULT_KEYBINDS: Keybinds = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
};

export const KEYBINDS_KEY = 'tubitak:keybinds';
export const SENSITIVITY_KEY = 'tubitak:lookSensitivity';
export const KEYBINDS_EVENT = 'tubitak:keybinds';

export const DEFAULT_SENSITIVITY = 1;

const CODES: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Space: 'Boşluk',
  ShiftLeft: 'Sol Shift',
  ShiftRight: 'Sağ Shift',
  ControlLeft: 'Sol Ctrl',
  ControlRight: 'Sağ Ctrl',
  AltLeft: 'Sol Alt',
  AltRight: 'Sağ Alt',
  Tab: 'Tab',
  Enter: 'Enter',
};

/** Kod → ekranda görünen kısa etiket. */
export function keyLabel(code: string): string {
  if (CODES[code]) return CODES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return code;
}

function sanitize(raw: unknown): Keybinds {
  const source = (raw ?? {}) as Partial<Keybinds>;
  const result = { ...DEFAULT_KEYBINDS };
  for (const action of Object.keys(DEFAULT_KEYBINDS) as ActionKey[]) {
    const value = source[action];
    if (typeof value === 'string' && value.length > 0 && value.length <= 24) {
      result[action] = value;
    }
  }
  return result;
}

export function loadKeybinds(): Keybinds {
  if (typeof window === 'undefined') return { ...DEFAULT_KEYBINDS };
  try {
    const raw = window.localStorage.getItem(KEYBINDS_KEY);
    return sanitize(raw ? JSON.parse(raw) : null);
  } catch {
    return { ...DEFAULT_KEYBINDS };
  }
}

export function saveKeybinds(binds: Keybinds): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEYBINDS_KEY, JSON.stringify(sanitize(binds)));
  window.dispatchEvent(new Event(KEYBINDS_EVENT));
}

export function loadSensitivity(): number {
  if (typeof window === 'undefined') return DEFAULT_SENSITIVITY;
  const raw = Number(window.localStorage.getItem(SENSITIVITY_KEY));
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_SENSITIVITY;
  return Math.min(2.5, Math.max(0.3, raw));
}

export function saveSensitivity(value: number): void {
  if (typeof window === 'undefined') return;
  const clamped = Math.min(2.5, Math.max(0.3, value));
  window.localStorage.setItem(SENSITIVITY_KEY, String(clamped));
  window.dispatchEvent(new Event(KEYBINDS_EVENT));
}

/** The keys a shortcut may end in, besides letters, digits and F1–F24, as Electron names them. */
const namedKeys: ReadonlySet<string> = new Set<string>([
  'Plus',
  'Space',
  'Tab',
  'Backspace',
  'Delete',
  'Insert',
  'Return',
  'Enter',
  'Up',
  'Down',
  'Left',
  'Right',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Escape',
  'Esc',
  '-',
  '=',
  '[',
  ']',
  ';',
  "'",
  ',',
  '.',
  '/',
  '\\',
  '`',
]);

const modifierOrder: ReadonlyArray<string> = ['Ctrl', 'Alt', 'Shift', 'Cmd'];

/** What the browser says about a key press, for turning it into a shortcut. */
export interface KeyPress {
  readonly key: string;
  readonly code: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
}

/**
 * A shortcut in one spelling, so two can be compared: `CmdOrCtrl` becomes the platform's key,
 * aliases become one name, and the modifiers come in one order.
 * @param accelerator The shortcut, as Electron spells it (`CmdOrCtrl+Shift+T`).
 * @param platform As `process.platform` names it.
 * @returns Returns the shortcut, or `undefined` when it isn't one.
 */
export function normalizeAccelerator(accelerator: string, platform: string): string | undefined {
  const parts: ReadonlyArray<string> = accelerator.split('+').map((part: string): string => part.trim());
  // `Plus` is the key; a trailing empty part means the shortcut ended in "+".
  if (parts.length === 0 || parts.some((part: string): boolean => part === '')) {
    return undefined;
  }
  const key: string = parts.at(-1) ?? '';
  const modifiers: Set<string> = new Set<string>();
  for (const part of parts.slice(0, -1)) {
    const modifier: string | undefined = modifierOf(part, platform);
    if (modifier === undefined) {
      return undefined;
    }
    modifiers.add(modifier);
  }
  const named: string | undefined = keyOf(key);
  if (named === undefined) {
    return undefined;
  }
  return [...modifierOrder.filter((modifier: string): boolean => modifiers.has(modifier)), named].join('+');
}

/**
 * Whether a shortcut can be one the user sets: a key with at least one of ⌘, ⌃ or ⌥ (or a function
 * key alone), so typing in a page is never taken over.
 */
export function isUsableAccelerator(accelerator: string, platform: string): boolean {
  const normalized: string | undefined = normalizeAccelerator(accelerator, platform);
  if (normalized === undefined) {
    return false;
  }
  const parts: ReadonlyArray<string> = normalized.split('+');
  const key: string = parts.at(-1) ?? '';
  return (
    /^F\d{1,2}$/.test(key) || parts.some((part: string): boolean => part === 'Cmd' || part === 'Ctrl' || part === 'Alt')
  );
}

/**
 * The shortcut a key press makes, as Electron spells it, or `undefined` while only modifiers are
 * held.
 * @param press The key press.
 * @param platform As `process.platform` names it.
 */
export function acceleratorOfKeyPress(press: KeyPress, platform: string): string | undefined {
  const key: string | undefined = keyOfPress(press);
  if (key === undefined) {
    return undefined;
  }
  const modifiers: Array<string> = [];
  if (press.ctrlKey) {
    modifiers.push('Ctrl');
  }
  if (press.altKey) {
    modifiers.push('Alt');
  }
  if (press.shiftKey) {
    modifiers.push('Shift');
  }
  if (press.metaKey) {
    modifiers.push(platform === 'darwin' ? 'Cmd' : 'Super');
  }
  return [...modifiers, key].join('+');
}

/**
 * A shortcut as the platform shows it: `⇧⌘T` on a Mac, `Ctrl+Shift+T` elsewhere.
 * @param accelerator The shortcut, as Electron spells it.
 * @param platform As `process.platform` names it.
 */
export function describeAccelerator(accelerator: string, platform: string): string {
  const normalized: string | undefined = normalizeAccelerator(accelerator, platform);
  if (normalized === undefined) {
    return accelerator;
  }
  if (platform !== 'darwin') {
    return normalized;
  }
  const symbols: Readonly<Record<string, string>> = { Ctrl: '⌃', Alt: '⌥', Shift: '⇧', Cmd: '⌘' };
  const keys: Readonly<Record<string, string>> = {
    Plus: '+',
    Left: '←',
    Right: '→',
    Up: '↑',
    Down: '↓',
    Return: '↩',
    Enter: '↩',
    Escape: '⎋',
    Esc: '⎋',
    Tab: '⇥',
    Backspace: '⌫',
    Delete: '⌦',
    Space: 'Space',
  };
  return normalized
    .split('+')
    .map((part: string): string => symbols[part] ?? keys[part] ?? part)
    .join('');
}

function modifierOf(part: string, platform: string): string | undefined {
  switch (part.toLowerCase()) {
    case 'cmdorctrl':
    case 'commandorcontrol':
      return platform === 'darwin' ? 'Cmd' : 'Ctrl';
    case 'cmd':
    case 'command':
    case 'super':
    case 'meta':
      return 'Cmd';
    case 'ctrl':
    case 'control':
      return 'Ctrl';
    case 'alt':
    case 'option':
    case 'altgr':
      return 'Alt';
    case 'shift':
      return 'Shift';
    default:
      return undefined;
  }
}

function keyOf(key: string): string | undefined {
  if (/^[A-Za-z0-9]$/.test(key)) {
    return key.toUpperCase();
  }
  if (/^F([1-9]|1\d|2[0-4])$/.test(key)) {
    return key;
  }
  if (key === 'Enter') {
    return 'Return';
  }
  if (key === 'Esc') {
    return 'Escape';
  }
  return namedKeys.has(key) ? key : undefined;
}

// The key itself, by where it is on the keyboard (so ⌥ or ⇧ changing the character doesn't matter).
function keyOfPress(press: KeyPress): string | undefined {
  const code: string = press.code;
  if (/^Key[A-Z]$/.test(code)) {
    return code.slice(3);
  }
  if (/^Digit\d$/.test(code)) {
    return code.slice(5);
  }
  if (/^F\d{1,2}$/.test(code)) {
    return code;
  }
  const codes: Readonly<Record<string, string>> = {
    BracketLeft: '[',
    BracketRight: ']',
    Minus: '-',
    Equal: '=',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    Backquote: '`',
    Space: 'Space',
    Tab: 'Tab',
    Enter: 'Return',
    Backspace: 'Backspace',
    Delete: 'Delete',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    Home: 'Home',
    End: 'End',
    PageUp: 'PageUp',
    PageDown: 'PageDown',
  };
  return codes[code];
}

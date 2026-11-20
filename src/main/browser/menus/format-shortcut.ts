const macSymbols: Readonly<Record<string, string>> = {
  CmdOrCtrl: '⌘',
  CommandOrControl: '⌘',
  Cmd: '⌘',
  Command: '⌘',
  Ctrl: '⌃',
  Control: '⌃',
  Alt: '⌥',
  Option: '⌥',
  Shift: '⇧',
  Left: '←',
  Right: '→',
  Up: '↑',
  Down: '↓',
  Enter: '↩',
  Backspace: '⌫',
  Plus: '+',
};
const macOrder: ReadonlyArray<string> = ['⌃', '⌥', '⇧', '⌘'];

/**
 * Shows an Electron accelerator in the platform's own notation: `⇧⌘T` on macOS, `Ctrl+Shift+T`
 * elsewhere. Ported from Neo.
 * @param accelerator The accelerator, such as `CmdOrCtrl+Shift+T`.
 * @param platform The platform, as `process.platform` names it.
 * @returns Returns the shortcut as the menu shows it.
 */
export function formatShortcut(accelerator: string, platform: string): string {
  const parts: ReadonlyArray<string> = accelerator.split('+');
  if (platform !== 'darwin') {
    return parts
      .map((part: string): string => (part === 'CmdOrCtrl' || part === 'CommandOrControl' ? 'Ctrl' : part))
      .join('+');
  }
  const mapped: ReadonlyArray<string> = parts.map((part: string): string => macSymbols[part] ?? part.toUpperCase());
  const modifiers: Array<string> = mapped
    .filter((part: string): boolean => macOrder.includes(part))
    .sort((left: string, right: string): number => macOrder.indexOf(left) - macOrder.indexOf(right));
  return [...modifiers, ...mapped.filter((part: string): boolean => !macOrder.includes(part))].join('');
}

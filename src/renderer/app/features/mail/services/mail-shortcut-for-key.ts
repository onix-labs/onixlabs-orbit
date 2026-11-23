import { MailShortcut } from './mail-shortcut';

const shortcuts: ReadonlyMap<string, MailShortcut> = new Map<string, MailShortcut>([
  ['j', MailShortcut.Next],
  ['k', MailShortcut.Previous],
  ['n', MailShortcut.NextUnread],
  ['r', MailShortcut.Reply],
  ['a', MailShortcut.ReplyAll],
  ['f', MailShortcut.Forward],
  ['e', MailShortcut.Archive],
  ['#', MailShortcut.Delete],
  ['v', MailShortcut.Move],
  ['!', MailShortcut.Junk],
  ['x', MailShortcut.ToggleSelected],
  ['z', MailShortcut.Undo],
  ['c', MailShortcut.Compose],
  ['?', MailShortcut.Help],
  ['Escape', MailShortcut.ClearSelection],
]);

/** Keys most layouts need Shift for. */
const shiftedKeys: ReadonlySet<string> = new Set<string>(['#', '!', '?']);

/**
 * The shortcut a key press means, as in Gmail and Outlook's Gmail-style keys. Presses with Ctrl,
 * Command or Alt belong to the app and the system, except ⌘A (Ctrl+A off the Mac), which selects
 * every message; `#`, `!` and `?` are allowed Shift, which most layouts need.
 * @param event The key press.
 * @returns Returns the shortcut, or `undefined` for none.
 */
export function mailShortcutForKey(event: KeyboardEvent): MailShortcut | undefined {
  if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'a') {
    return MailShortcut.SelectAll;
  }
  if (event.ctrlKey || event.metaKey || event.altKey || (event.shiftKey && !shiftedKeys.has(event.key))) {
    return undefined;
  }
  return shortcuts.get(event.key);
}

import { MailShortcut } from './mail-shortcut';

const shortcuts: ReadonlyMap<string, MailShortcut> = new Map<string, MailShortcut>([
  ['j', MailShortcut.Next],
  ['k', MailShortcut.Previous],
  ['r', MailShortcut.Reply],
  ['a', MailShortcut.ReplyAll],
  ['f', MailShortcut.Forward],
  ['e', MailShortcut.Archive],
  ['#', MailShortcut.Delete],
  ['c', MailShortcut.Compose],
]);

/**
 * The shortcut a key press means, as in Gmail and Outlook's Gmail-style keys. Presses with Ctrl,
 * Command or Alt belong to the app and the system; `#` is allowed Shift, which most layouts need.
 * @param event The key press.
 * @returns Returns the shortcut, or `undefined` for none.
 */
export function mailShortcutForKey(event: KeyboardEvent): MailShortcut | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey || (event.shiftKey && event.key !== '#')) {
    return undefined;
  }
  return shortcuts.get(event.key);
}

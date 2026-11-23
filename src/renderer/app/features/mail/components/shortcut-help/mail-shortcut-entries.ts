import type { ShortcutEntry } from './shortcut-entry';

/**
 * Every mail shortcut, as the help sheet lists them.
 */
export const mailShortcutEntries: ReadonlyArray<ShortcutEntry> = [
  { keys: ['J'], does: 'Next message' },
  { keys: ['K'], does: 'Previous message' },
  { keys: ['N'], does: 'Next unread message' },
  { keys: ['R'], does: 'Reply' },
  { keys: ['A'], does: 'Reply to all' },
  { keys: ['F'], does: 'Forward' },
  { keys: ['C'], does: 'New message' },
  { keys: ['E'], does: 'Archive' },
  { keys: ['#'], does: 'Delete' },
  { keys: ['V'], does: 'Move to a folder' },
  { keys: ['!'], does: 'Move to Junk' },
  { keys: ['X'], does: 'Select the open message, or not' },
  { keys: ['⌘', 'A'], does: 'Select every message listed' },
  { keys: ['⌘', 'Click'], does: 'Select a message, or not' },
  { keys: ['⇧', 'Click'], does: 'Select every message up to this one' },
  { keys: ['Esc'], does: 'Clear the selection' },
  { keys: ['Z'], does: 'Undo the last move, archive or delete' },
  { keys: ['?'], does: 'Show these shortcuts' },
];

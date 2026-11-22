import { EditorShortcut } from './editor-shortcut';

/**
 * The editor shortcut a key press with ⌘ (Ctrl elsewhere) stands for: ⌘B, ⌘I and ⌘K, and with ⇧
 * 7, 8 and 9 for a numbered list, a bulleted list and a quote, by the key's place, whatever the
 * keyboard layout prints on it.
 * @param event The key press.
 * @returns Returns the shortcut, if it is one.
 */
export function editorShortcutFor(event: KeyboardEvent): EditorShortcut | undefined {
  if (event.shiftKey) {
    switch (event.code) {
      case 'Digit7':
        return EditorShortcut.Numbered;
      case 'Digit8':
        return EditorShortcut.Bulleted;
      case 'Digit9':
        return EditorShortcut.Quote;
      default:
        return undefined;
    }
  }
  switch (event.key.toLowerCase()) {
    case 'b':
      return EditorShortcut.Bold;
    case 'i':
      return EditorShortcut.Italic;
    case 'k':
      return EditorShortcut.Link;
    default:
      return undefined;
  }
}

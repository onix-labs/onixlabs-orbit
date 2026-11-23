/**
 * One line of the shortcut help sheet: the keys, and what they do.
 */
export interface ShortcutEntry {
  readonly keys: ReadonlyArray<string>;
  readonly does: string;
}

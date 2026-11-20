/**
 * The form of a title used to match `[[links]]` to notes: trimmed, single-spaced and lower case,
 * so `[[Project plan]]` finds "Project  Plan".
 * @param title The title.
 * @returns Returns the key.
 */
export function titleKey(title: string): string {
  return title.trim().replace(/\s+/g, ' ').toLowerCase();
}

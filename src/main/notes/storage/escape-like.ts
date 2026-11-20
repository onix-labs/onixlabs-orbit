/**
 * Escapes `%`, `_` and `\` for a `LIKE … ESCAPE '\'` pattern, so typed text matches literally.
 * @param text The text.
 * @returns Returns the escaped text.
 */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (character: string): string => `\\${character}`);
}

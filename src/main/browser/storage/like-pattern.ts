/**
 * Turns words to find into a SQL `LIKE` pattern that matches them anywhere, with `%`, `_` and `\`
 * in the words taken literally (the query must say `ESCAPE '\'`).
 * @param text The words.
 * @returns Returns the pattern.
 */
export function likePattern(text: string): string {
  return `%${text.trim().replace(/[\\%_]/g, (character: string): string => `\\${character}`)}%`;
}

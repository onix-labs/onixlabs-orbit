/**
 * A list's name as quick add compares it: lower case, with spaces, hyphens and underscores alike,
 * so `/shopping-list` and `/Shopping list` both name "Shopping list".
 * @param name A list's name, or what was typed after the slash.
 * @returns Returns the name to compare.
 */
export function normaliseListName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase()
    .replace(/[\s_-]+/g, ' ');
}

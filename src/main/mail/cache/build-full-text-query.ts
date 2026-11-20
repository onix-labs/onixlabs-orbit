/**
 * Turns what the user typed into an FTS5 query that matches every word as a prefix, with every
 * word quoted so FTS5's own syntax (`OR`, `NEAR`, `*`, `-`) in the input is just text.
 * @param input What the user typed.
 * @returns Returns the query, or `undefined` when there are no words.
 */
export function buildFullTextQuery(input: string): string | undefined {
  const words: Array<string> = input
    .split(/\s+/)
    .map((word: string): string => word.replace(/"/g, ''))
    .filter((word: string): boolean => word !== '');
  return words.length === 0 ? undefined : words.map((word: string): string => `"${word}"*`).join(' ');
}

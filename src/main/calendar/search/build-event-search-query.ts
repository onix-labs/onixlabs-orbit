/**
 * Turns what someone typed into a safe FTS5 query: every word must appear, each as a prefix, so
 * "dent" finds the dentist and part of a name finds the person. Each word is quoted, so FTS5's own
 * syntax (`AND`, `NEAR`, `*`, `-`, column filters) cannot be injected, and a stray quote cannot
 * break the query.
 * @param input What was typed.
 * @returns Returns the query, or `undefined` when there are no words in it.
 */
export function buildEventSearchQuery(input: string): string | undefined {
  const words: ReadonlyArray<string> = input.match(/[\p{L}\p{N}_]+/gu) ?? [];
  if (words.length === 0) {
    return undefined;
  }
  return words
    .slice(0, 32)
    .map((word: string): string => `"${word}"*`)
    .join(' ');
}

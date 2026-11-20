/**
 * Turns what someone typed into a safe FTS5 query: every word must appear, the last one as a
 * prefix so results come while typing. Each word is quoted, so FTS5's own syntax (`AND`, `NEAR`,
 * `*`, `-`, column filters) cannot be injected, and a stray quote cannot break the query.
 * @param input What was typed.
 * @returns Returns the query, or `undefined` when there are no words in it.
 */
export function buildFtsQuery(input: string): string | undefined {
  const words: ReadonlyArray<string> = input.match(/[\p{L}\p{N}_]+/gu) ?? [];
  if (words.length === 0) {
    return undefined;
  }
  return words
    .slice(0, 32)
    .map((word: string, index: number, all: ReadonlyArray<string>): string =>
      index === all.length - 1 ? `"${word}"*` : `"${word}"`,
    )
    .join(' ');
}

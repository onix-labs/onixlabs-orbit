/**
 * The words in what someone typed into the calendar's search: letters and digits from any
 * language, punctuation dropped, 32 at most.
 * @param input What was typed.
 * @returns Returns the words, in the order typed.
 */
export function searchWordsOf(input: string): ReadonlyArray<string> {
  return (input.match(/[\p{L}\p{N}_]+/gu) ?? []).slice(0, 32);
}

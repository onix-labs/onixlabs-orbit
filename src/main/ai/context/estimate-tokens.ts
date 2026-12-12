/**
 * A cautious guess at how many tokens some text is. Services count differently and none says
 * before a call, so this takes three characters to a token, fewer than English prose averages,
 * because tool results are mostly JSON and markup, which split into more tokens.
 * @param text The text.
 * @returns Returns the estimate.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3);
}

import type { ModelPrice } from './model-price';

/**
 * Works out what a call cost at a price.
 * @param price The model's price, or `undefined` when it is not known.
 * @param inputTokens Tokens in.
 * @param outputTokens Tokens out.
 * @returns Returns the cost in US dollars, or `undefined` when the price is not known.
 */
export function estimateCost(
  price: ModelPrice | undefined,
  inputTokens: number,
  outputTokens: number,
): number | undefined {
  if (price === undefined) {
    return undefined;
  }
  return (inputTokens * price.inputPerMillion + outputTokens * price.outputPerMillion) / 1_000_000;
}

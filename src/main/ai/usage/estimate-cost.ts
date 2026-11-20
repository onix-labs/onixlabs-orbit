import type { ModelPrice } from './model-price';
import { modelPrices } from './model-prices';

/**
 * Estimates a call's cost from the price table. A dated or suffixed name (`gpt-4.1-mini-2025-04-14`)
 * uses the longest listed name it starts with.
 * @param model The model's name.
 * @param inputTokens Tokens in.
 * @param outputTokens Tokens out.
 * @returns Returns the estimate in US dollars, or `undefined` for a model not in the table.
 */
export function estimateCost(model: string, inputTokens: number, outputTokens: number): number | undefined {
  const name: string | undefined = [...modelPrices.keys()]
    .filter((listed: string): boolean => model === listed || model.startsWith(`${listed}-`))
    .sort((a: string, b: string): number => b.length - a.length)[0];
  const price: ModelPrice | undefined = name === undefined ? undefined : modelPrices.get(name);
  if (price === undefined) {
    return undefined;
  }
  return (inputTokens * price.inputPerMillion + outputTokens * price.outputPerMillion) / 1_000_000;
}

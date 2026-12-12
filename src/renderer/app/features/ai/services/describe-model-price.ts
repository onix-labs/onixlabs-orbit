import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import { ModelPriceSource } from '@shared/ai/model-price-source';

function dollars(amount: number): string {
  // Prices under a dollar are often fractions of a cent, so they are shown as they are.
  return `$${amount < 1 ? String(amount) : amount.toFixed(2)}`;
}

/**
 * A model's price in a few words: what a million tokens in and out cost, that it is free on this
 * computer, or that its price is unknown.
 * @param price The model's price, or `undefined` when Orbit has not been told about the model.
 * @returns Returns the words.
 */
export function describeModelPrice(price: ModelPriceInfo | undefined): string {
  if (price?.inputPerMillion === undefined || price.outputPerMillion === undefined) {
    return 'Price unknown';
  }
  if (price.source === ModelPriceSource.Local) {
    return 'Free (runs on this computer)';
  }
  const text: string = `${dollars(price.inputPerMillion)} in · ${dollars(price.outputPerMillion)} out per million tokens`;
  return price.source === ModelPriceSource.User ? `${text} (your price)` : text;
}

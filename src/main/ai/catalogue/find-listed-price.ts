import type { ListedModelPrice } from './listed-model-price';
import { modelCatalogue } from './model-catalogue';

/**
 * Finds a model in the price list. A dated or suffixed name (`gpt-4.1-mini-2025-04-14`) uses the
 * longest listed name it starts with.
 * @param model The model's name.
 * @returns Returns its entry, or `undefined` for a model not in the list at all.
 */
export function findListedPrice(model: string): ListedModelPrice | undefined {
  return modelCatalogue.prices
    .filter((listed: ListedModelPrice): boolean => model === listed.model || model.startsWith(`${listed.model}-`))
    .sort((a: ListedModelPrice, b: ListedModelPrice): number => b.model.length - a.model.length)[0];
}

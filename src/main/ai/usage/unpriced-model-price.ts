import type { ModelPrice } from './model-price';

/**
 * What background work on a model missing from the price table counts as against a dollar budget:
 * the dearest listed rate, so an unknown model can never slip past the limit.
 */
export const unpricedModelPrice: ModelPrice = { inputPerMillion: 10, outputPerMillion: 50 };

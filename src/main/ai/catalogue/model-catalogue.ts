import type { ModelCatalogueData } from './model-catalogue-data';

/**
 * The one file to update when services change their models or prices. Prices are list prices in
 * US dollars per million tokens, without caching or batch discounts, and every cost worked out from
 * them is shown as an estimate. A model whose price is not known is still listed, with `price:
 * undefined`, so the app says "price unknown" and the user can enter one; a test fails if a model
 * the presets suggest is missing from `prices`.
 *
 * Nothing here is fetched: Orbit never looks prices up by itself. Model names and limits are asked
 * of each service only when the user tests a connection or refreshes its model list.
 */
export const modelCatalogue: ModelCatalogueData = {
  reviewedOn: '2026-12-12',
  prices: [
    { model: 'claude-fable-5-1', price: { inputPerMillion: 10, outputPerMillion: 50 }, checkedOn: '2026-11' },
    { model: 'claude-fable-5', price: { inputPerMillion: 10, outputPerMillion: 50 }, checkedOn: '2026-11' },
    { model: 'claude-opus-5-5', price: { inputPerMillion: 4, outputPerMillion: 20 }, checkedOn: '2026-11' },
    { model: 'claude-opus-5', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-11' },
    { model: 'claude-opus-4-8', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-11' },
    { model: 'claude-opus-4-7', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-11' },
    { model: 'claude-opus-4-6', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-11' },
    { model: 'claude-sonnet-5-5', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-11' },
    { model: 'claude-sonnet-5', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-11' },
    { model: 'claude-sonnet-4-6', price: { inputPerMillion: 3, outputPerMillion: 15 }, checkedOn: '2026-11' },
    // Up to 100,000 tokens in a request; longer requests cost five times as much.
    { model: 'claude-haiku-5-5', price: { inputPerMillion: 0.1, outputPerMillion: 0.5 }, checkedOn: '2026-11' },
    { model: 'claude-haiku-4-5', price: { inputPerMillion: 1, outputPerMillion: 5 }, checkedOn: '2026-11' },
    { model: 'gpt-6.2-astra', price: { inputPerMillion: 8, outputPerMillion: 40 }, checkedOn: '2026-11' },
    { model: 'gpt-6.2-sol', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-11' },
    { model: 'gpt-6.1-terra', price: { inputPerMillion: 1, outputPerMillion: 5 }, checkedOn: '2026-11' },
    { model: 'gpt-6-luna', price: { inputPerMillion: 0.1, outputPerMillion: 0.5 }, checkedOn: '2026-11' },
    { model: 'gpt-4.1', price: { inputPerMillion: 2, outputPerMillion: 8 }, checkedOn: '2025-06' },
    { model: 'gpt-4.1-mini', price: { inputPerMillion: 0.4, outputPerMillion: 1.6 }, checkedOn: '2025-06' },
    { model: 'gpt-4o', price: { inputPerMillion: 2.5, outputPerMillion: 10 }, checkedOn: '2025-06' },
    { model: 'gpt-4o-mini', price: { inputPerMillion: 0.15, outputPerMillion: 0.6 }, checkedOn: '2025-06' },
    // The current Gemini, Grok and DeepSeek models have not been checked against their price pages.
    { model: 'gemini-3.8-flash', price: undefined, checkedOn: undefined },
    { model: 'gemini-3.6-flash', price: undefined, checkedOn: undefined },
    { model: 'gemini-3.5-flash-lite', price: undefined, checkedOn: undefined },
    { model: 'gemini-2.5-pro', price: { inputPerMillion: 1.25, outputPerMillion: 10 }, checkedOn: '2025-06' },
    { model: 'gemini-2.5-flash', price: { inputPerMillion: 0.3, outputPerMillion: 2.5 }, checkedOn: '2025-06' },
    { model: 'grok-4.7', price: undefined, checkedOn: undefined },
    { model: 'grok-4.6', price: undefined, checkedOn: undefined },
    { model: 'grok-4', price: { inputPerMillion: 3, outputPerMillion: 15 }, checkedOn: '2025-06' },
    { model: 'deepseek-flash', price: undefined, checkedOn: undefined },
    { model: 'deepseek-v4-pro', price: undefined, checkedOn: undefined },
    { model: 'deepseek-chat', price: { inputPerMillion: 0.27, outputPerMillion: 1.1 }, checkedOn: '2025-06' },
  ],
  // Deliberately on the low side: shortening a little early costs a little detail, while going over
  // makes the service refuse the whole request. These are only used when the service does not
  // report a model's window itself (Anthropic does, when a connection is tested).
  contextWindows: [
    { prefix: 'claude-', tokens: 200_000 },
    { prefix: 'gpt-6', tokens: 256_000 },
    { prefix: 'gpt-5', tokens: 256_000 },
    { prefix: 'gpt-4.1', tokens: 1_000_000 },
    { prefix: 'gpt-4o', tokens: 128_000 },
    { prefix: 'o3', tokens: 200_000 },
    { prefix: 'o4', tokens: 200_000 },
    { prefix: 'gemini-', tokens: 1_000_000 },
    { prefix: 'grok-4', tokens: 256_000 },
    { prefix: 'deepseek-', tokens: 64_000 },
  ],
};

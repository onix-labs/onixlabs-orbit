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
  reviewedOn: '2026-12-17',
  prices: [
    // Anthropic, checked 2026-12-17 at https://platform.claude.com/docs/en/about-claude/pricing (model
    // names from https://platform.claude.com/docs/en/about-claude/models/overview).
    { model: 'claude-fable-5-2', price: { inputPerMillion: 8, outputPerMillion: 40 }, checkedOn: '2026-12' },
    { model: 'claude-fable-5-1', price: { inputPerMillion: 10, outputPerMillion: 50 }, checkedOn: '2026-12' },
    { model: 'claude-fable-5', price: { inputPerMillion: 10, outputPerMillion: 50 }, checkedOn: '2026-12' },
    { model: 'claude-opus-5-5', price: { inputPerMillion: 4, outputPerMillion: 20 }, checkedOn: '2026-12' },
    { model: 'claude-opus-5', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-12' },
    { model: 'claude-opus-4-8', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-12' },
    { model: 'claude-opus-4-7', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-12' },
    { model: 'claude-opus-4-6', price: { inputPerMillion: 5, outputPerMillion: 25 }, checkedOn: '2026-12' },
    { model: 'claude-sonnet-5-5', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-12' },
    { model: 'claude-sonnet-5', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-12' },
    { model: 'claude-sonnet-4-6', price: { inputPerMillion: 3, outputPerMillion: 15 }, checkedOn: '2026-12' },
    // Up to 100,000 tokens in a request; longer requests cost five times as much.
    { model: 'claude-haiku-5-5', price: { inputPerMillion: 0.1, outputPerMillion: 0.5 }, checkedOn: '2026-12' },
    { model: 'claude-haiku-4-5', price: { inputPerMillion: 1, outputPerMillion: 5 }, checkedOn: '2026-12' },
    // OpenAI, checked 2026-12-17 at https://developers.openai.com/api/docs/pricing (standard tier, up to
    // 272,000 tokens in a request).
    { model: 'gpt-6.3-astra', price: { inputPerMillion: 8, outputPerMillion: 40 }, checkedOn: '2026-12' },
    { model: 'gpt-6.2-astra', price: { inputPerMillion: 8, outputPerMillion: 40 }, checkedOn: '2026-12' },
    { model: 'gpt-6-astra', price: { inputPerMillion: 10, outputPerMillion: 50 }, checkedOn: '2026-12' },
    { model: 'gpt-6.2-sol', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-12' },
    { model: 'gpt-6.1-sol', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-12' },
    { model: 'gpt-6-sol', price: { inputPerMillion: 2, outputPerMillion: 10 }, checkedOn: '2026-12' },
    { model: 'gpt-6.1-terra', price: { inputPerMillion: 1, outputPerMillion: 5 }, checkedOn: '2026-12' },
    { model: 'gpt-6-luna', price: { inputPerMillion: 0.1, outputPerMillion: 0.5 }, checkedOn: '2026-12' },
    { model: 'gpt-5.6-sol', price: { inputPerMillion: 5, outputPerMillion: 30 }, checkedOn: '2026-12' },
    { model: 'gpt-5.6-terra', price: { inputPerMillion: 2, outputPerMillion: 12 }, checkedOn: '2026-12' },
    { model: 'gpt-5.6-luna', price: { inputPerMillion: 0.2, outputPerMillion: 1.2 }, checkedOn: '2026-12' },
    { model: 'gpt-4.1', price: { inputPerMillion: 2, outputPerMillion: 8 }, checkedOn: '2026-12' },
    { model: 'gpt-4.1-mini', price: { inputPerMillion: 0.4, outputPerMillion: 1.6 }, checkedOn: '2026-12' },
    { model: 'gpt-4o', price: { inputPerMillion: 2.5, outputPerMillion: 10 }, checkedOn: '2026-12' },
    { model: 'gpt-4o-mini', price: { inputPerMillion: 0.15, outputPerMillion: 0.6 }, checkedOn: '2026-12' },
    // Google, checked 2026-12-17 at https://aistudio.google.com/docs/pricing (paid tier; model names
    // from https://aistudio.google.com/docs/models). 3.8 Flash and 3.6 Flash go up to 1.50 / 7.50 on
    // 2027-01-01. Gemini 2.5 Pro and Flash are deprecated and no longer priced there: their requests
    // are answered by 3.8 Flash and 3.5 Flash-Lite, so those prices are kept from the last check.
    { model: 'gemini-4-carbon', price: { inputPerMillion: 4, outputPerMillion: 20 }, checkedOn: '2026-12' },
    { model: 'gemini-4-neon', price: { inputPerMillion: 3, outputPerMillion: 15 }, checkedOn: '2026-12' },
    { model: 'gemini-4-hydrogen', price: { inputPerMillion: 1.5, outputPerMillion: 7.5 }, checkedOn: '2026-12' },
    { model: 'gemini-3.8-flash', price: { inputPerMillion: 0.75, outputPerMillion: 3.75 }, checkedOn: '2026-12' },
    { model: 'gemini-3.6-flash', price: { inputPerMillion: 0.75, outputPerMillion: 3.75 }, checkedOn: '2026-12' },
    { model: 'gemini-3.5-flash-lite', price: { inputPerMillion: 0.3, outputPerMillion: 2.5 }, checkedOn: '2026-12' },
    { model: 'gemini-3.1-flash-lite', price: { inputPerMillion: 0.25, outputPerMillion: 1.5 }, checkedOn: '2026-12' },
    { model: 'gemini-2.5-flash-lite', price: { inputPerMillion: 0.1, outputPerMillion: 0.4 }, checkedOn: '2026-12' },
    { model: 'gemini-2.5-pro', price: { inputPerMillion: 1.25, outputPerMillion: 10 }, checkedOn: '2025-06' },
    { model: 'gemini-2.5-flash', price: { inputPerMillion: 0.3, outputPerMillion: 2.5 }, checkedOn: '2025-06' },
    // xAI, checked 2026-12-17 at https://docs.grok.com/docs/models (where https://docs.x.ai/docs/models
    // now leads). Requests of 200,000 tokens or more cost twice as much. Grok 4 is no longer listed.
    { model: 'grok-4.7', price: { inputPerMillion: 2, outputPerMillion: 6 }, checkedOn: '2026-12' },
    { model: 'grok-4.6', price: { inputPerMillion: 2, outputPerMillion: 6 }, checkedOn: '2026-12' },
    { model: 'grok-4.5', price: { inputPerMillion: 2, outputPerMillion: 6 }, checkedOn: '2026-12' },
    { model: 'grok-4.3', price: { inputPerMillion: 1.25, outputPerMillion: 2.5 }, checkedOn: '2026-12' },
    { model: 'grok-4', price: { inputPerMillion: 3, outputPerMillion: 15 }, checkedOn: '2025-06' },
    // DeepSeek, checked 2026-12-17 at https://api-docs.deepseek.com/quick_start/pricing. These are the
    // peak-hour prices without a cache hit; off-peak hours cost half. The retired deepseek-v4-flash
    // names are still accepted and billed as Flash. deepseek-chat is retired and no longer listed, so
    // its price is kept from the last check.
    { model: 'deepseek-flash', price: { inputPerMillion: 0.3, outputPerMillion: 1.2 }, checkedOn: '2026-12' },
    { model: 'deepseek-v4-flash', price: { inputPerMillion: 0.3, outputPerMillion: 1.2 }, checkedOn: '2026-12' },
    { model: 'deepseek-v4-pro', price: { inputPerMillion: 1.32, outputPerMillion: 3.96 }, checkedOn: '2026-12' },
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

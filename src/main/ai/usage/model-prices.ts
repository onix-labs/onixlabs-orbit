import type { ModelPrice } from './model-price';

/**
 * List prices of well-known models, in US dollars per million tokens, for estimates only: they are
 * standard rates without caching or batch discounts, and change over time. The settings page marks
 * every cost worked out from this table as an estimate. Anthropic's and OpenAI's GPT-6 rates were
 * checked in November 2026; the others were last checked in 2025 and are the most likely to have moved.
 */
export const modelPrices: ReadonlyMap<string, ModelPrice> = new Map<string, ModelPrice>([
  ['claude-fable-5-1', { inputPerMillion: 10, outputPerMillion: 50 }],
  ['claude-fable-5', { inputPerMillion: 10, outputPerMillion: 50 }],
  ['claude-opus-5-5', { inputPerMillion: 4, outputPerMillion: 20 }],
  ['claude-opus-5', { inputPerMillion: 5, outputPerMillion: 25 }],
  ['claude-opus-4-8', { inputPerMillion: 5, outputPerMillion: 25 }],
  ['claude-opus-4-7', { inputPerMillion: 5, outputPerMillion: 25 }],
  ['claude-opus-4-6', { inputPerMillion: 5, outputPerMillion: 25 }],
  ['claude-sonnet-5-5', { inputPerMillion: 2, outputPerMillion: 10 }],
  ['claude-sonnet-5', { inputPerMillion: 2, outputPerMillion: 10 }],
  ['claude-sonnet-4-6', { inputPerMillion: 3, outputPerMillion: 15 }],
  ['claude-haiku-5-5', { inputPerMillion: 0.1, outputPerMillion: 0.5 }],
  ['claude-haiku-4-5', { inputPerMillion: 1, outputPerMillion: 5 }],
  ['gpt-6.2-astra', { inputPerMillion: 8, outputPerMillion: 40 }],
  ['gpt-6.2-sol', { inputPerMillion: 2, outputPerMillion: 10 }],
  ['gpt-6.1-terra', { inputPerMillion: 1, outputPerMillion: 5 }],
  ['gpt-6-luna', { inputPerMillion: 0.1, outputPerMillion: 0.5 }],
  ['gpt-4.1', { inputPerMillion: 2, outputPerMillion: 8 }],
  ['gpt-4.1-mini', { inputPerMillion: 0.4, outputPerMillion: 1.6 }],
  ['gpt-4o', { inputPerMillion: 2.5, outputPerMillion: 10 }],
  ['gpt-4o-mini', { inputPerMillion: 0.15, outputPerMillion: 0.6 }],
  ['gemini-2.5-pro', { inputPerMillion: 1.25, outputPerMillion: 10 }],
  ['gemini-2.5-flash', { inputPerMillion: 0.3, outputPerMillion: 2.5 }],
  ['grok-4', { inputPerMillion: 3, outputPerMillion: 15 }],
  ['deepseek-chat', { inputPerMillion: 0.27, outputPerMillion: 1.1 }],
]);

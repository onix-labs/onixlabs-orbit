/**
 * How many tokens each family of models reads at once, by the start of its name. Deliberately on
 * the low side: shortening a little early costs a little detail, while going over makes the service
 * refuse the whole request. Anthropic's 1M-token windows need a beta flag Orbit does not send, so
 * Claude counts as 200,000.
 */
export const modelContextWindows: ReadonlyMap<string, number> = new Map<string, number>([
  ['claude-', 200_000],
  ['gpt-6', 256_000],
  ['gpt-5', 256_000],
  ['gpt-4.1', 1_000_000],
  ['gpt-4o', 128_000],
  ['o3', 200_000],
  ['o4', 200_000],
  ['gemini-', 1_000_000],
  ['grok-4', 256_000],
  ['deepseek-', 64_000],
]);

/**
 * Tokens one call used. `cost` is in US dollars, only when the provider reports it.
 */
export interface ModelUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cost: number | undefined;
}

/**
 * What agents spent on work they did by themselves over a period. Ollama, which runs on the user's
 * own computer, is not counted.
 */
export interface BackgroundSpend {
  readonly tokens: number;
  /** In US dollars. A model with no known price is counted at a high rate, so the budget errs low. */
  readonly cost: number;
  readonly costIsEstimate: boolean;
}

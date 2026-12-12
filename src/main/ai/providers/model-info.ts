/**
 * One model a service offers, with the limits the service reports for it; a limit it does not
 * report is `undefined`, and Orbit's own estimate is used instead.
 */
export interface ModelInfo {
  readonly id: string;
  /** How many tokens it reads at once. */
  readonly contextWindow: number | undefined;
  /** The longest answer it may write, in tokens. */
  readonly maxOutputTokens: number | undefined;
}

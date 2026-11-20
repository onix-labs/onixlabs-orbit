/**
 * How the waker saves tokens.
 */
export interface WakeOptions {
  /** How long to wait after the first event for others to join the batch. */
  readonly batchDelayMs: number;
  /** The least time between two wakes of the same agent. */
  readonly minIntervalMs: number;
  /** The most events in one wake; the rest wait for the next. */
  readonly maxBatch: number;
}

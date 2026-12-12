/**
 * Why the open conversation's last answer is not finished, so the agent can be asked to go on.
 */
export enum UnfinishedReason {
  /** It used every step it may take in one go. */
  StepLimit = 'step-limit',
  Failed = 'failed',
  Stopped = 'stopped',
  /** A woken agent stopped because the background budget was used up. */
  BudgetReached = 'budget-reached',
  /** It ended before this window was watching (another window, or before a restart). */
  Unknown = 'unknown',
}

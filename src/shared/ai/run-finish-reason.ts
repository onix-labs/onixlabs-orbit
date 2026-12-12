/**
 * Why an agent stopped.
 */
export enum RunFinishReason {
  Completed = 'completed',
  Stopped = 'stopped',
  StepLimit = 'step-limit',
  /** A woken agent stopped because the background budget was used up. */
  BudgetReached = 'budget-reached',
  Failed = 'failed',
}

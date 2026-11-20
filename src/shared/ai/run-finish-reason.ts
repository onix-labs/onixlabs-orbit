/**
 * Why an agent stopped.
 */
export enum RunFinishReason {
  Completed = 'completed',
  Stopped = 'stopped',
  StepLimit = 'step-limit',
  Failed = 'failed',
}

/**
 * Puts a reminder off for a while.
 */
export interface SnoozeRequest {
  readonly reminderKey: string;
  readonly minutes: number;
}

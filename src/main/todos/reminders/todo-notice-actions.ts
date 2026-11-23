import type { SnoozeChoice } from '@shared/todos/snooze-choice';

/**
 * What the buttons on a reminder do.
 */
export interface TodoNoticeActions {
  /** The Snooze choices to offer, soonest first. */
  readonly snoozeChoices: ReadonlyArray<SnoozeChoice>;
  complete(): void;
  snooze(choice: SnoozeChoice): void;
  open(): void;
}

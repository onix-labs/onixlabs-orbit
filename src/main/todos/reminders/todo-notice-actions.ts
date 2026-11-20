/**
 * What the buttons on a reminder do.
 */
export interface TodoNoticeActions {
  complete(): void;
  snooze(): void;
  open(): void;
}

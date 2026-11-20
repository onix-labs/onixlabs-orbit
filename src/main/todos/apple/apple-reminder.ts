/**
 * A reminder as the pull script prints it.
 */
export interface AppleReminder {
  readonly id: string;
  readonly name: string;
  readonly body: string | null;
  readonly completed: boolean;
  readonly completionDate: string | null;
  readonly dueDate: string | null;
  /** The day of an all-day reminder, `YYYY-MM-DD` on this Mac's calendar. */
  readonly allDayDueDate: string | null;
  readonly remindMeDate: string | null;
  /** Reminders' priority: 0 none, 1–4 high, 5 medium, 6–9 low. */
  readonly priority: number;
  /** `null` on macOS versions whose Reminders can't script flags. */
  readonly flagged: boolean | null;
  readonly modificationDate: string | null;
}

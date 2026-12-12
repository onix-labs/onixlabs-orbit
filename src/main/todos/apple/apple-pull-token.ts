/**
 * Where the last pull from Apple Reminders left off: Reminders has no change tracking, so Orbit
 * remembers which reminders it saw and when.
 */
export interface ApplePullToken {
  readonly pulledAt: string;
  readonly ids: ReadonlyArray<string>;
  /**
   * The last pull found the list empty after it had several reminders, and held off deleting them
   * in Orbit until a second pull agrees (Reminders can answer empty while iCloud catches up).
   */
  readonly isEmptyUnconfirmed?: boolean | undefined;
}

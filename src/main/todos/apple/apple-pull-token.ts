/**
 * Where the last pull from Apple Reminders left off: Reminders has no change tracking, so Orbit
 * remembers which reminders it saw and when.
 */
export interface ApplePullToken {
  readonly pulledAt: string;
  readonly ids: ReadonlyArray<string>;
}

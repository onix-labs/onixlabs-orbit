/**
 * How {@link readIcsEvents} reads a file.
 */
export interface IcsReadOptions {
  /** The zone for floating times, UTC times' display, and zones Orbit cannot place. */
  readonly fallbackTimeZone: string;
  /** The user's own addresses, to find their answer among the attendees. */
  readonly ownEmails: ReadonlyArray<string>;
}

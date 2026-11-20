/**
 * The server's copy of an event changed since Orbit last fetched it (its ETag no longer matches),
 * so Orbit's change was not applied.
 */
export class CalendarConflictError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CalendarConflictError';
  }
}

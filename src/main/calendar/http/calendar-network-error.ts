/**
 * A calendar server could not be reached: offline, timed out, or refused.
 */
export class CalendarNetworkError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CalendarNetworkError';
  }
}

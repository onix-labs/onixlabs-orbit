/**
 * A calendar or event Orbit was asked about does not exist, or cannot be changed.
 */
export class CalendarStoreError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CalendarStoreError';
  }
}

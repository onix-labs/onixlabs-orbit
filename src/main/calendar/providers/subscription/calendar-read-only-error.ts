/**
 * The calendar is read-only (a subscription, or a shared calendar the user may only see).
 */
export class CalendarReadOnlyError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CalendarReadOnlyError';
  }
}

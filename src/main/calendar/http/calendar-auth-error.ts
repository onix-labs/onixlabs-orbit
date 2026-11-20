/**
 * The server refused the account's credentials: an expired sign-in or a revoked app-specific password.
 */
export class CalendarAuthError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CalendarAuthError';
  }
}

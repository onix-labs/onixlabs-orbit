/**
 * An action was asked for something it will not do, with the reason in words an agent can relay.
 */
export class CalendarActionError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'CalendarActionError';
  }
}

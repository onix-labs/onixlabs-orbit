/**
 * Another part of Orbit that mail hands work to (the calendar, to-dos, notes) has not registered
 * the action needed, so the work cannot be done.
 */
export class PartUnavailableError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'PartUnavailableError';
  }
}

/**
 * A file added to an event can't be kept or sent: too large, gone, or not all of it arrived.
 */
export class EventFileError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'EventFileError';
  }
}

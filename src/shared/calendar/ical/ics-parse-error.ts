/**
 * The text is not an iCalendar file Orbit can read.
 */
export class IcsParseError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'IcsParseError';
  }
}

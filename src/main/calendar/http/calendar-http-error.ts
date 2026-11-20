/**
 * A calendar server answered with an error.
 */
export class CalendarHttpError extends Error {
  public constructor(
    message: string,
    public readonly status: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'CalendarHttpError';
  }
}

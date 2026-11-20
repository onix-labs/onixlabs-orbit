/**
 * A web API answered with something Orbit does not understand: a status it did not expect, or a
 * body that failed its check. Carries the status, never the body, which may hold personal data.
 */
export class UnexpectedResponseError extends Error {
  public constructor(
    message: string,
    public readonly status: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'UnexpectedResponseError';
  }
}

/**
 * The provider asked Orbit to slow down (HTTP 429, or 503 with `Retry-After`).
 */
export class MailThrottledError extends Error {
  public constructor(
    public readonly retryAfterSeconds: number,
    options?: ErrorOptions,
  ) {
    super(`The mail provider asked to wait ${String(retryAfterSeconds)} seconds.`, options);
    this.name = 'MailThrottledError';
  }
}

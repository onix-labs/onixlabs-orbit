/**
 * A provider refused a request or sent something Orbit could not read. The message is safe to show:
 * it never carries the key, and secrets in it are hidden.
 */
export class ProviderError extends Error {
  public constructor(
    message: string,
    public readonly status: number | undefined,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

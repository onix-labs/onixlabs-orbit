/**
 * A web API could not be reached: the computer is offline, the name did not resolve, the
 * connection was refused or reset, or the request took too long. Names the host, never the path.
 */
export class NetworkError extends Error {
  public constructor(
    message: string,
    public readonly isTimeout: boolean,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'NetworkError';
  }
}

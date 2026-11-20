/**
 * Microsoft Graph answered with an error status.
 */
export class GraphError extends Error {
  public constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'GraphError';
  }
}

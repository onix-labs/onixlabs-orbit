/**
 * A program exited with an error, or took too long.
 */
export class ExecFileFailedError extends Error {
  public constructor(
    message: string,
    public readonly stderr: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ExecFileFailedError';
  }
}

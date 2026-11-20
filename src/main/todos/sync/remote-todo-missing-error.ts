/**
 * The linked service no longer has a to-do Orbit thought it had.
 */
export class RemoteTodoMissingError extends Error {
  public constructor(remoteId: string, options?: ErrorOptions) {
    super(`The linked service no longer has ${remoteId}.`, options);
    this.name = 'RemoteTodoMissingError';
  }
}

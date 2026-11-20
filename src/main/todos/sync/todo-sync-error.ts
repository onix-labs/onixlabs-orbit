/**
 * A sync with a linked service failed. The message is written for the person using Orbit, and is
 * shown beside the list.
 */
export class TodoSyncError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TodoSyncError';
  }
}

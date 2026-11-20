/**
 * A service cannot be used here and now (no account, not a Mac).
 */
export class TodoSyncUnavailableError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'TodoSyncUnavailableError';
  }
}

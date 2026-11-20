/**
 * A storage request failed on the storage thread.
 */
export class StorageError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'StorageError';
  }
}

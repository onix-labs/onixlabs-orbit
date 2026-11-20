/**
 * A file to import could not be read as the format the user chose.
 */
export class TodoFileError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TodoFileError';
  }
}

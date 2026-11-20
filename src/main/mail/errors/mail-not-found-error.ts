/**
 * The message, folder or attachment asked for is not there (any more).
 */
export class MailNotFoundError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MailNotFoundError';
  }
}

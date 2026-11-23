/**
 * The files added to a message add up to more than its service takes, or than Orbit keeps waiting.
 */
export class MailAttachmentsTooLargeError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MailAttachmentsTooLargeError';
  }
}

/**
 * The provider cannot do what was asked (such as saving an attachment that is itself an email).
 */
export class MailUnsupportedError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MailUnsupportedError';
  }
}

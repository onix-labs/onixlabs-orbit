/**
 * The mail service would not do what was asked to a message.
 */
export class MailActionRefusedError extends Error {
  public constructor(options?: ErrorOptions) {
    super('The mail service refused the change.', options);
    this.name = 'MailActionRefusedError';
  }
}

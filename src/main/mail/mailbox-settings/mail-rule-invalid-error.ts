/**
 * A rule or out-of-office reply the service can't keep as written. The message is for the user.
 */
export class MailRuleInvalidError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MailRuleInvalidError';
  }
}

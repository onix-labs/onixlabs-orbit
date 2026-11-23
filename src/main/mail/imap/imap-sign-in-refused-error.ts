/**
 * The mail server refused the username and password.
 */
export class ImapSignInRefusedError extends Error {
  public constructor(options?: ErrorOptions) {
    super('The mail server refused the username and password.', options);
    this.name = 'ImapSignInRefusedError';
  }
}

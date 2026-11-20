/**
 * Signing in did not work. The message is safe to show the user: it never carries a token or code.
 */
export class SignInFailedError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'SignInFailedError';
  }
}

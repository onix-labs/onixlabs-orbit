/**
 * The user cancelled signing in, declined it at the provider, or did not finish in time.
 */
export class SignInCancelledError extends Error {
  public constructor(options?: ErrorOptions) {
    super('Signing in was cancelled.', options);
    this.name = 'SignInCancelledError';
  }
}

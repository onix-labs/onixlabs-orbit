/**
 * The provider refused a code or refresh token (`invalid_grant`): it expired, was revoked, or the
 * password changed. The user must sign in again.
 */
export class OAuthGrantRefusedError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'OAuthGrantRefusedError';
  }
}

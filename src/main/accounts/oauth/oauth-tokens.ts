/**
 * The tokens one sign-in produced. Kept only in the main process, encrypted at rest.
 */
export interface OAuthTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
  /** When the access token expires, in milliseconds since the epoch. */
  readonly expiresAt: number;
  /** The scopes granted, separated by spaces. */
  readonly scope: string;
  /** The OpenID Connect ID token, which names the user. Not kept after sign-in. */
  readonly idToken: string | undefined;
}

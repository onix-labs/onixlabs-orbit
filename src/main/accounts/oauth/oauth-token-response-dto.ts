/**
 * A token endpoint's successful answer (RFC 6749 section 5.1), with its keys in camelCase.
 */
export interface OAuthTokenResponseDto {
  readonly accessToken: string;
  readonly tokenType: string;
  readonly expiresIn: number;
  readonly refreshToken?: string | undefined;
  readonly scope?: string | undefined;
  readonly idToken?: string | undefined;
}

/**
 * A token endpoint's error answer (RFC 6749 section 5.2), with its keys in camelCase.
 */
export interface OAuthErrorResponseDto {
  readonly error: string;
  readonly errorDescription?: string | undefined;
}

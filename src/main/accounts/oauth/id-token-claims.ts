/**
 * The parts of an OpenID Connect ID token Orbit reads to name the account, with keys in camelCase.
 */
export interface IdTokenClaims {
  readonly sub: string;
  readonly email?: string | undefined;
  readonly preferredUsername?: string | undefined;
  readonly name?: string | undefined;
}

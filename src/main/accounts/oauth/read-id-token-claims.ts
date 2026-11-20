import type { ZodSafeParseResult } from 'zod';

import type { IdTokenClaims } from './id-token-claims';
import { idTokenClaimsSchema } from './id-token-claims-schema';
import { SignInFailedError } from './sign-in-failed-error';

/**
 * Reads the claims of an ID token. The signature is not checked: the token came straight from the
 * provider's token endpoint over TLS in exchange for Orbit's own code, which OpenID Connect allows
 * (Core 1.0 section 3.1.3.7), and it is only used to name the account.
 * @param idToken The ID token.
 * @returns Returns the claims.
 * @throws SignInFailedError when the token cannot be read.
 */
export function readIdTokenClaims(idToken: string): IdTokenClaims {
  const payload: string | undefined = idToken.split('.')[1];
  if (payload === undefined) {
    throw new SignInFailedError('The provider’s ID token could not be read.');
  }
  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch (error: unknown) {
    throw new SignInFailedError('The provider’s ID token could not be read.', { cause: error });
  }
  const result: ZodSafeParseResult<IdTokenClaims> = idTokenClaimsSchema.safeParse(json);
  if (!result.success) {
    throw new SignInFailedError('The provider’s ID token did not name the account.');
  }
  return result.data;
}

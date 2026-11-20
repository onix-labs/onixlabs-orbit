import { randomBytes } from 'node:crypto';

/**
 * Makes an unguessable `state` for one sign-in, so a redirect that Orbit did not start is refused.
 * @returns Returns the state.
 */
export function createRandomState(): string {
  return randomBytes(24).toString('base64url');
}

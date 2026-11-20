import { createHash, randomBytes } from 'node:crypto';

import type { PkcePair } from './pkce-pair';

/**
 * Makes a fresh PKCE pair: 32 random bytes as the verifier (43 base64url characters), and its
 * SHA-256 as the challenge.
 * @returns Returns the pair.
 */
export function createPkcePair(): PkcePair {
  const verifier: string = randomBytes(32).toString('base64url');
  const challenge: string = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

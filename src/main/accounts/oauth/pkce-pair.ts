/**
 * A PKCE code verifier and its S256 challenge (RFC 7636).
 */
export interface PkcePair {
  readonly verifier: string;
  readonly challenge: string;
}

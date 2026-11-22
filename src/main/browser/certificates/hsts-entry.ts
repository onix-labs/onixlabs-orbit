/**
 * A site that asked to be reached over secure connections only, until a time.
 */
export interface HstsEntry {
  readonly host: string;
  /** Whether its subdomains asked too. */
  readonly includeSubdomains: boolean;
  /** When the request lapses, in milliseconds since 1970. */
  readonly expiresAt: number;
}

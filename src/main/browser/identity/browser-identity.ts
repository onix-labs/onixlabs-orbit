import type { ClientHintHeaders } from '../client-hint-headers';

/**
 * What Orbit tells a site it is: the User-Agent, and the client hints that must agree with it.
 */
export interface BrowserIdentity {
  readonly userAgent: string;
  readonly clientHints: ClientHintHeaders;
}

import type { ClientHintHeaders } from '../client-hint-headers';

/**
 * What Orbit tells a site it is: the User-Agent, and the client hints that must agree with it.
 */
export interface BrowserIdentity {
  readonly userAgent: string;
  /** The client hints, or `undefined` for an identity that sends none (Safari's). */
  readonly clientHints: ClientHintHeaders | undefined;
}

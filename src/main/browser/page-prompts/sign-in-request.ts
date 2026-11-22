/**
 * A server's (or a proxy's) request for HTTP sign-in, as Chromium reports it.
 */
export interface SignInRequest {
  /** The address that asked. */
  readonly url: string;
  /** The address of the page the request belongs to. */
  readonly pageUrl: string;
  readonly isProxy: boolean;
  readonly host: string;
  readonly port: number;
  /** The server's own description of what the sign-in is for: its text, untrusted. */
  readonly realm: string;
}

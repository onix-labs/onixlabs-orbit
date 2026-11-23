/**
 * How a newsletter says it can be left, from its `List-Unsubscribe` header (RFC 2369, RFC 8058).
 */
export interface MailUnsubscribe {
  /** A `mailto:` address that unsubscribes when written to. */
  readonly mailto?: string | undefined;
  /** An HTTPS page that unsubscribes. */
  readonly web?: string | undefined;
  /** The page unsubscribes at once when posted to, with nothing more to do (RFC 8058). */
  readonly isOneClick: boolean;
}

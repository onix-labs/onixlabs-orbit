/**
 * What a link in a message leads to, which decides what Orbit does with it.
 */
export enum MailLinkKind {
  /** A web page: opened in Orbit's browser. */
  Web = 'web',
  /** A `mailto:` address: opens a new message. */
  Mail = 'mail',
  /** Anything else (`javascript:`, `file:`, another app's scheme): never followed. */
  Blocked = 'blocked',
}

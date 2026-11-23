import type { ServerEndpoint } from './server-endpoint';

/**
 * Where an account's mail is read (IMAP) and sent (SMTP), and the names it signs in with.
 */
export interface MailServerSettings {
  readonly imap: ServerEndpoint;
  readonly smtp: ServerEndpoint;
  readonly imapUsername: string;
  readonly smtpUsername: string;
  /** The user insisted on a server that isn't encrypted, having been warned. */
  readonly allowsUnencrypted: boolean;
}

import type { ImapSession } from './imap-session';
import type { SmtpSender } from './smtp-sender';

/**
 * An account's way to its mail servers: IMAP to read, SMTP to send.
 */
export interface ImapLink {
  readonly session: ImapSession;
  readonly smtp: SmtpSender;
}

import type { MailAddress } from '@shared/mail/mail-address';

/**
 * An iTIP reply to an invitation (RFC 6047), sent to its organiser: a short note and the
 * `METHOD:REPLY` calendar the organiser's calendar reads.
 */
export interface CalendarReply {
  readonly to: MailAddress;
  readonly subject: string;
  readonly text: string;
  readonly ics: string;
}

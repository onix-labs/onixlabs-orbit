import type { MailAddress } from '@shared/mail/mail-address';

/**
 * What goes into an RFC 5322 message Orbit builds (for Gmail, which sends raw messages).
 */
export interface MimeMessageInput {
  readonly from: MailAddress;
  readonly to: ReadonlyArray<MailAddress>;
  readonly cc: ReadonlyArray<MailAddress>;
  readonly bcc: ReadonlyArray<MailAddress>;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  readonly date: Date;
  /** The `Message-ID` of the message replied to. */
  readonly inReplyTo?: string | undefined;
  readonly references?: string | undefined;
  /** The MIME boundary; random unless a test fixes it. */
  readonly boundary: string;
}

import type { MailAddress } from '@shared/mail/mail-address';

/**
 * A message as an IMAP listing gives it: its envelope, flags and a piece of its start for a preview.
 */
export interface ImapItem {
  readonly uid: number;
  readonly flags: ReadonlySet<string>;
  readonly receivedAt: string;
  readonly subject: string;
  readonly from: MailAddress;
  readonly to: ReadonlyArray<MailAddress>;
  readonly messageId: string | undefined;
  readonly inReplyTo: string | undefined;
  /** The `References` header, as it came. */
  readonly references: string;
  readonly hasAttachments: boolean;
  /** The first few kilobytes of the message, for a preview. */
  readonly head: Uint8Array;
}

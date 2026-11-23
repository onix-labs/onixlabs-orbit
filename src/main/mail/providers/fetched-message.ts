import type { MailUnsubscribe } from '@shared/mail/mail-unsubscribe';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailBody } from '@shared/mail/mail-body';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

/**
 * A whole message as a provider returns it, before Orbit looks inside it for meeting links and
 * invitations.
 */
export interface FetchedMessage {
  readonly summary: MailMessageSummary;
  readonly cc: ReadonlyArray<MailAddress>;
  readonly replyTo: ReadonlyArray<MailAddress>;
  readonly body: MailBody;
  readonly attachments: ReadonlyArray<MailAttachment>;
  /** From the `List-Unsubscribe` header, when the message has one. */
  readonly unsubscribe?: MailUnsubscribe | undefined;
}

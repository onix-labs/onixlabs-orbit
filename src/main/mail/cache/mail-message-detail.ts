import type { MailUnsubscribe } from '@shared/mail/mail-unsubscribe';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailBody } from '@shared/mail/mail-body';

/**
 * What Orbit keeps of a message beyond its summary, once it has been opened.
 */
export interface MailMessageDetail {
  readonly cc: ReadonlyArray<MailAddress>;
  readonly replyTo: ReadonlyArray<MailAddress>;
  readonly body: MailBody;
  readonly attachments: ReadonlyArray<MailAttachment>;
  readonly meetingLinks: ReadonlyArray<string>;
  readonly invitationUid?: string | undefined;
  readonly unsubscribe?: MailUnsubscribe | undefined;
}

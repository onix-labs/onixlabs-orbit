import type { MailUnsubscribe } from './mail-unsubscribe';
import type { MailAddress } from './mail-address';
import type { MailAttachment } from './mail-attachment';
import type { MailBody } from './mail-body';
import type { MailFolderId } from './mail-folder-id';
import type { MailMessageSummary } from './mail-message-summary';

/**
 * A whole message, as the reading pane shows it.
 */
export interface MailMessage extends MailMessageSummary {
  readonly cc: ReadonlyArray<MailAddress>;
  readonly replyTo: ReadonlyArray<MailAddress>;
  readonly body: MailBody;
  readonly attachments: ReadonlyArray<MailAttachment>;
  /** Teams, Google Meet and Zoom links found in the body. */
  readonly meetingLinks: ReadonlyArray<string>;
  /** The iCalendar UID of an attached invitation (`.ics`), if there is one. */
  readonly invitationUid: string | undefined;
  /** Whether the user allowed pictures from this sender, so remote images may load. */
  readonly remoteImagesAllowed: boolean;
  /** Every folder it is in, for accounts whose messages carry labels (Gmail); absent otherwise. */
  readonly labelIds?: ReadonlyArray<MailFolderId> | undefined;
  /** How to leave the list the message came from, when it says. */
  readonly unsubscribe?: MailUnsubscribe | undefined;
}

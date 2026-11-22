import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';

import type { AddressBook } from './address-book';

/**
 * Where the compose window sends what the user wrote. It waits for the answer, so the window stays
 * open (and the message intact) until the message has really gone.
 */
export interface ComposeOutbox extends AddressBook {
  send(mail: OutgoingMail): Promise<MailSendResult>;

  /**
   * Keeps what was written in the account's Drafts folder.
   * @param mail What was written.
   * @returns Returns `false` when it couldn't be saved.
   */
  saveDraft(mail: OutgoingMail): Promise<boolean>;

  /**
   * Reads a file the user added and hands it to the main process until the message is sent.
   * @param file The file.
   * @returns Returns its id, safe name and size.
   * @throws FileChangedError when it changed while being read.
   */
  stageAttachment(file: File): Promise<StagedAttachment>;

  discardAttachment(id: StagedAttachmentId): Promise<void>;
}

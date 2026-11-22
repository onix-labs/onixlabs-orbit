import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';

/**
 * Where the compose window sends what the user wrote. It waits for the answer, so the window stays
 * open (and the message intact) until the message has really gone.
 */
export interface ComposeOutbox {
  send(mail: OutgoingMail): Promise<MailSendResult>;

  /**
   * Keeps what was written in the account's Drafts folder.
   * @param mail What was written.
   * @returns Returns `false` when it couldn't be saved.
   */
  saveDraft(mail: OutgoingMail): Promise<boolean>;
}

import type { MailAddress } from '@shared/mail/mail-address';
import type { MailBody } from '@shared/mail/mail-body';
import type { MailUnsubscribe } from '@shared/mail/mail-unsubscribe';

import type { ParsedPart } from './parsed-part';

/**
 * A raw message read: what the reading pane needs of it, with its files.
 */
export interface ParsedMail {
  readonly body: MailBody;
  readonly cc: ReadonlyArray<MailAddress>;
  readonly replyTo: ReadonlyArray<MailAddress>;
  readonly parts: ReadonlyArray<ParsedPart>;
  readonly messageId: string | undefined;
  readonly references: string;
  readonly text: string;
  readonly unsubscribe: MailUnsubscribe | undefined;
}

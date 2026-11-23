import type { MessageRef } from '@shared/mail/message-ref';

/**
 * What a new-mail notification says, in plain text, and the message clicking it opens (none for
 * several at once, which opens Mail).
 */
export interface MailNotice {
  readonly title: string;
  readonly subtitle: string;
  readonly body: string;
  readonly opens: MessageRef | undefined;
}

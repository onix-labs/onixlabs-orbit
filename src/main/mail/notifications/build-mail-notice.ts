import type { Account } from '@shared/accounts/account';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

import type { MailNotice } from './mail-notice';
import { plainNoticeText } from './plain-notice-text';

function senderOf(message: MailMessageSummary): string {
  return plainNoticeText(message.from.name === '' ? message.from.address : message.from.name, 60) || 'Someone';
}

/**
 * The notification for new mail in one account: one message names its sender, subject and (when
 * wanted) a line of it; several at once become one notification that counts them.
 * @param account The account it came to.
 * @param messages The new messages, newest first, at least one.
 * @param isPreviewShown Whether to show the subject and a line of the message.
 * @returns Returns what the notification says.
 */
export function buildMailNotice(
  account: Account,
  messages: ReadonlyArray<MailMessageSummary>,
  isPreviewShown: boolean,
): MailNotice {
  const subtitle: string = plainNoticeText(account.email, 80);
  const [first]: ReadonlyArray<MailMessageSummary> = messages;
  if (first === undefined || messages.length > 1) {
    const senders: ReadonlyArray<string> = [...new Set<string>(messages.map(senderOf))];
    const named: string =
      senders.length <= 2
        ? senders.join(' and ')
        : `${senders.slice(0, 2).join(', ')} and ${String(senders.length - 2)} more`;
    return { title: `${String(messages.length)} new messages`, subtitle, body: `From ${named}`, opens: undefined };
  }
  const subject: string = plainNoticeText(first.subject, 120) || '(no subject)';
  return {
    title: senderOf(first),
    subtitle,
    body: isPreviewShown ? [subject, plainNoticeText(first.preview, 160)].filter(Boolean).join('\n') : 'New message',
    opens: { accountId: first.accountId, messageId: first.id },
  };
}

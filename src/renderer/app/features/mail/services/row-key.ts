import type { MailConversation } from '@shared/mail/mail-conversation';

/**
 * What tells a row of the message list from the others: its account and newest message.
 * @param row The row.
 * @returns Returns the key.
 */
export function rowKey(row: MailConversation): string {
  return `${row.latest.accountId}/${row.latest.id}`;
}

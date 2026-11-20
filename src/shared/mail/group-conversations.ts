import type { MailConversation } from './mail-conversation';
import type { MailMessageSummary } from './mail-message-summary';

/**
 * Groups messages by conversation (per account, since conversation ids are only unique within one),
 * keeping the list's newest-first order by each conversation's newest message.
 * @param messages The messages, in any order.
 * @returns Returns the conversations, newest first.
 */
export function groupConversations(messages: ReadonlyArray<MailMessageSummary>): ReadonlyArray<MailConversation> {
  const groups: Map<string, Array<MailMessageSummary>> = new Map<string, Array<MailMessageSummary>>();
  const sorted: Array<MailMessageSummary> = [...messages].sort((a: MailMessageSummary, b: MailMessageSummary): number =>
    b.receivedAt.localeCompare(a.receivedAt),
  );
  for (const message of sorted) {
    const key: string = `${message.accountId}\u0000${message.threadId}`;
    const group: Array<MailMessageSummary> = groups.get(key) ?? [];
    group.push(message);
    groups.set(key, group);
  }
  const conversations: Array<MailConversation> = [];
  for (const group of groups.values()) {
    const latest: MailMessageSummary | undefined = group[0];
    if (latest !== undefined) {
      conversations.push({
        latest,
        messages: group,
        unreadCount: group.filter((message: MailMessageSummary): boolean => !message.isRead).length,
        isFlagged: group.some((message: MailMessageSummary): boolean => message.isFlagged),
        hasAttachments: group.some((message: MailMessageSummary): boolean => message.hasAttachments),
      });
    }
  }
  return conversations;
}

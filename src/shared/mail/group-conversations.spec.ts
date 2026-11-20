import { describe, expect, it } from 'vitest';

import { pretendAccount } from '../accounts/pretend-account';
import { groupConversations } from './group-conversations';
import type { MailConversation } from './mail-conversation';
import type { MailMessageSummary } from './mail-message-summary';
import { PretendMailbox } from './pretend/pretend-mailbox';

describe('groupConversations', (): void => {
  it('groups a thread under its newest message, newest conversation first', (): void => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date('2026-11-20T09:00:00Z'));
    const all: ReadonlyArray<MailMessageSummary> = mailbox.allMessages();
    const conversations: ReadonlyArray<MailConversation> = groupConversations(all);
    expect(conversations.length).toBeLessThan(all.length);
    const thread: MailConversation | undefined = conversations.find(
      (conversation: MailConversation): boolean => conversation.messages.length > 1,
    );
    expect(thread?.latest.receivedAt).toBe(thread?.messages[0]?.receivedAt);
    const times: Array<string> = conversations.map(
      (conversation: MailConversation): string => conversation.latest.receivedAt,
    );
    expect(times).toEqual([...times].sort().reverse());
  });
});

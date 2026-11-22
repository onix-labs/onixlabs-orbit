import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailSignature } from '@shared/mail/mail-signature';
import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { describe, expect, it } from 'vitest';

import type { ComposeDraft } from './compose-draft';
import { createComposeDraft } from './create-compose-draft';

function roadmapReply(): MailMessage {
  const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date());
  const summary: MailMessageSummary | undefined = mailbox
    .allMessages()
    .find(
      (message: MailMessageSummary): boolean => message.from.name === 'Tom Okafor' && message.subject.startsWith('Re:'),
    );
  const message: MailMessage | undefined = summary === undefined ? undefined : mailbox.message(summary.id);
  if (message === undefined) {
    throw new Error('No message.');
  }
  return message;
}

describe('createComposeDraft', (): void => {
  it('replies to the sender with Re:', (): void => {
    const draft: ComposeDraft = createComposeDraft(ComposeMode.Reply, roadmapReply(), pretendAccount, undefined);
    expect(draft.to).toBe('Tom Okafor <tom.okafor@northwind.example>');
    expect(draft.subject).toBe('Re: Q4 roadmap review');
  });

  it('replies to everyone except the user', (): void => {
    const draft: ComposeDraft = createComposeDraft(ComposeMode.ReplyAll, roadmapReply(), pretendAccount, undefined);
    expect(draft.to).toBe('Tom Okafor <tom.okafor@northwind.example>, Priya Natarajan <priya@northwind.example>');
    expect(draft.to).not.toContain(pretendAccount.email);
  });

  it('forwards with Fwd: and no recipients', (): void => {
    const draft: ComposeDraft = createComposeDraft(ComposeMode.Forward, roadmapReply(), pretendAccount, undefined);
    expect(draft).toMatchObject({ to: '', subject: 'Fwd: Re: Q4 roadmap review' });
  });

  it('ends a new message with the account’s signature, and a reply only when asked', (): void => {
    const signature: MailSignature = { accountId: pretendAccount.id, text: 'Ada\n*Orbit*', isOnReplies: false };

    const fresh: ComposeDraft = createComposeDraft(ComposeMode.New, undefined, pretendAccount, undefined, [signature]);
    const reply: ComposeDraft = createComposeDraft(ComposeMode.Reply, roadmapReply(), pretendAccount, undefined, [
      signature,
    ]);
    const replyWith: ComposeDraft = createComposeDraft(ComposeMode.Reply, roadmapReply(), pretendAccount, undefined, [
      { ...signature, isOnReplies: true },
    ]);

    expect(fresh.body).toBe('\n\n\\--\nAda\n\\*Orbit\\*');
    expect(renderMailMarkdown(fresh.body)).toContain('*Orbit*');
    expect(renderMailMarkdown(fresh.body)).not.toContain('<h2');
    expect(reply.body).toBe('');
    expect(replyWith.body).toContain('Ada');
  });
});

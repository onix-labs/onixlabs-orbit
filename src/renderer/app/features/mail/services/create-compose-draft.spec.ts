import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailSignature } from '@shared/mail/mail-signature';
import { renderMailMarkdown } from '@shared/mail/render-mail-markdown';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { describe, expect, it } from 'vitest';

import type { ComposeDraft } from './compose-draft';
import { createComposeDraft } from './create-compose-draft';
import { mailEditorHtml } from './mail-editor-html';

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
    expect(reply.body).not.toContain('Ada');
    expect(replyWith.body).toContain('Ada');
  });

  it('quotes the original below room to write, with who wrote it and when', (): void => {
    const draft: ComposeDraft = createComposeDraft(ComposeMode.Reply, roadmapReply(), pretendAccount, undefined);

    expect(draft.body.startsWith('\n\n')).toBe(true);
    expect(draft.body).toMatch(/On .+, Tom Okafor \\<tom\.okafor@northwind\.example\\> wrote:/);
    expect(draft.body).toMatch(/^> /m);
  });

  it('writes a reply below the quote when the user asked for that', (): void => {
    const draft: ComposeDraft = createComposeDraft(
      ComposeMode.Reply,
      roadmapReply(),
      pretendAccount,
      undefined,
      [],
      true,
    );

    expect(draft.body.startsWith('On ')).toBe(true);
    expect(draft.body.endsWith('\n\n')).toBe(true);
  });

  it('carries a forward’s files and heading', (): void => {
    const original: MailMessage = messageAbout('Invoice');

    const draft: ComposeDraft = createComposeDraft(ComposeMode.Forward, original, pretendAccount, undefined);

    expect(draft.body).toContain('Forwarded message');
    expect(draft.body).toContain(`Subject: ${original.subject}`);
    expect(draft.forwardable?.map((attachment: MailAttachment): string => attachment.name)).toEqual([
      'INV-2026-1042.pdf',
    ]);
  });

  it('never brings the original’s scripts, styles or remote pictures into the reply', (): void => {
    const hostile: MailMessage = {
      ...roadmapReply(),
      body: {
        kind: MailBodyKind.Html,
        content:
          '<style>body{}</style><p>Hello <img src="https://tracker.example/p.gif"><script>steal()</script>' +
          '<a href="javascript:steal()">x</a><b onmouseover="steal()">bold</b></p>',
      },
    };

    const draft: ComposeDraft = createComposeDraft(ComposeMode.Reply, hostile, pretendAccount, undefined);
    const shown: string = mailEditorHtml(draft.body);

    expect(shown).not.toMatch(/<script|<style|<img|tracker\.example|javascript:|onmouseover|steal\(\)/);
    expect(shown).toContain('<strong>bold</strong>');
  });
});

function messageAbout(subject: string): MailMessage {
  const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date());
  const summary: MailMessageSummary | undefined = mailbox
    .allMessages()
    .find((message: MailMessageSummary): boolean => message.subject.includes(subject));
  const message: MailMessage | undefined = summary === undefined ? undefined : mailbox.message(summary.id);
  if (message === undefined) {
    throw new Error(`No message about ${subject}.`);
  }
  return message;
}

import { pretendAccount } from '@shared/accounts/pretend-account';
import { findMailMessageLink } from '@shared/mail/find-mail-message-link';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { describe, expect, it } from 'vitest';

import type { NewEventQuery } from './new-event-query';
import { newEventQueryOf } from './new-event-query-of';

function firstMessage(): MailMessage {
  const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date());
  const summary: MailMessageSummary | undefined = mailbox.allMessages()[0];
  const message: MailMessage | undefined = summary === undefined ? undefined : mailbox.message(summary.id);
  if (message === undefined) {
    throw new Error('No message.');
  }
  return message;
}

describe('newEventQueryOf', (): void => {
  it('makes the subject the title, the sender the person, and links the notes back to the message', (): void => {
    const message: MailMessage = firstMessage();

    const query: NewEventQuery = newEventQueryOf(message);

    expect(query.newEvent).toBe('1');
    expect(query.title).toBe(message.subject.replace(/\s+/g, ' ').trim());
    expect(query.attendee).toBe(message.from.address);
    expect(query.attendeeName).toBe(message.from.name);
    expect(query.notes).toContain(message.from.address);
    expect(findMailMessageLink(query.notes)).toEqual({ accountId: message.accountId, messageId: message.id });
  });

  it('names the sender as the title when there is no subject', (): void => {
    const message: MailMessage = { ...firstMessage(), subject: '  ' };

    expect(newEventQueryOf(message).title).toBe(
      `Email from ${message.from.name === '' ? message.from.address : message.from.name}`,
    );
  });
});

import { formatMailMessageLink } from '@shared/mail/format-mail-message-link';
import type { MailMessage } from '@shared/mail/mail-message';

import type { NewEventQuery } from './new-event-query';

/**
 * What a new event made from a message starts with: the subject as its title, the sender as the
 * person to invite, and in the notes who sent it and a link that opens the message in Orbit.
 * @param message The open message.
 * @returns Returns the calendar's query.
 */
export function newEventQueryOf(message: MailMessage): NewEventQuery {
  const sender: string =
    message.from.name === '' ? message.from.address : `${message.from.name} <${message.from.address}>`;
  const subject: string = message.subject.replace(/\s+/g, ' ').trim();
  const link: string = formatMailMessageLink({ accountId: message.accountId, messageId: message.id });
  return {
    newEvent: '1',
    title:
      subject === '' ? `Email from ${message.from.name === '' ? message.from.address : message.from.name}` : subject,
    notes: `From an email from ${sender}, ${message.receivedAt.slice(0, 10)}.\nOpen it in Orbit: ${link}`,
    attendee: message.from.address,
    attendeeName: message.from.name,
  };
}

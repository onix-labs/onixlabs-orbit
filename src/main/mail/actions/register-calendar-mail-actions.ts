import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { MailAddress } from '@shared/mail/mail-address';

import type { ActionRegistry } from '../../actions/action-registry';
import type { MailService } from '../mail-service';
import type { SendCalendarMessageActionInput } from './inputs/send-calendar-message-action-input';
import { sendCalendarMessageActionInputSchema } from './inputs/send-calendar-message-action-input-schema';
import type { SuggestAddressesActionInput } from './inputs/suggest-addresses-action-input';
import { suggestAddressesActionInputSchema } from './inputs/suggest-addresses-action-input-schema';
import { toAccountId } from './to-account-id';

/**
 * Registers what the calendar asks of mail when the user sets up a meeting: the people mail knows,
 * to suggest as attendees are typed, and sending the invitations, updates and cancellations of a
 * meeting on one of Orbit's own calendars (which has no server to send them).
 * @param registry The action registry.
 * @param mail The mail service.
 */
export function registerCalendarMailActions(registry: ActionRegistry, mail: MailService): void {
  registry.register<SuggestAddressesActionInput, ReadonlyArray<MailAddress>>({
    name: 'mail.suggest-addresses',
    part: OrbitPartName.Mail,
    title: 'Suggest addresses',
    description:
      'Finds people the user has written to or heard from whose name or address starts with what was typed, most used first. Answers each one’s name and address. Names were written by the senders themselves.',
    effect: ActionEffect.Read,
    input: suggestAddressesActionInputSchema,
    run: async (input: SuggestAddressesActionInput): Promise<ReadonlyArray<MailAddress>> =>
      mail.suggestAddresses({ query: input.query, limit: input.limit }),
  });

  registry.register<SendCalendarMessageActionInput, Readonly<Record<string, boolean>>>({
    name: 'mail.send-calendar-message',
    part: OrbitPartName.Mail,
    title: 'Send a calendar message',
    description:
      'Sends a meeting invitation, update or cancellation (iTIP REQUEST or CANCEL), or an answer to one (REPLY), by email from one of the user’s accounts, with the iCalendar text attached as calendars expect. The user always approves it first. For meetings on Microsoft, Google or iCloud calendars the calendar server sends these itself: use calendar.book-meeting instead.',
    effect: ActionEffect.Send,
    input: sendCalendarMessageActionInputSchema,
    run: async (input: SendCalendarMessageActionInput): Promise<Readonly<Record<string, boolean>>> => {
      await mail.sendCalendarMessage(toAccountId(input.accountId), {
        to: input.to,
        method: input.method,
        subject: input.subject,
        text: input.text,
        ics: input.ics,
      });
      return { sent: true };
    },
  });
}

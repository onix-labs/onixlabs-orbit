import { ItipMethod } from '@shared/calendar/ical/itip-method';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import type { AddedInvitation } from '@shared/mail/added-invitation';
import type { AnswerInvitationRequest } from '@shared/mail/answer-invitation-request';
import type { InvitationAnswer } from '@shared/mail/invitation-answer';
import { isEmailAddress } from '@shared/mail/is-email-address';
import type { MessageRef } from '@shared/mail/message-ref';

import type { ActionRegistry } from '../../actions/action-registry';
import { InvitationNotAnswerableError } from '../errors/invitation-not-answerable-error';
import type { MailService } from '../mail-service';
import type { CalendarAnswer } from './calendar-answer';
import { calendarAnswerSchema } from './calendar-answer-schema';
import type { ImportedInvitation } from './imported-invitation';
import { importedInvitationSchema } from './imported-invitation-schema';
import { invokePartAction } from './invoke-part-action';

const subjects: Readonly<Record<InvitationResponse, string>> = {
  [InvitationResponse.Accept]: 'Accepted',
  [InvitationResponse.Tentative]: 'Tentatively accepted',
  [InvitationResponse.Decline]: 'Declined',
};

const notes: Readonly<Record<InvitationResponse, string>> = {
  [InvitationResponse.Accept]: 'I have accepted this invitation.',
  [InvitationResponse.Tentative]: 'I have tentatively accepted this invitation.',
  [InvitationResponse.Decline]: 'I have declined this invitation.',
};

/**
 * Invitations attached to messages, handed to the calendar through its actions. Answering one
 * imports it first (which never duplicates a meeting an account calendar already has), then
 * answers it in the calendar; for an invitation kept only in Orbit the calendar hands back an iTIP
 * reply, which mail sends to the organiser from the account the invitation came to.
 */
export class MailInvitations {
  public constructor(
    private readonly mail: MailService,
    private readonly actions: ActionRegistry,
  ) {}

  public async add(ref: MessageRef): Promise<AddedInvitation> {
    const imported: ImportedInvitation = await this.import(ref);
    return {
      title: imported.title,
      start: imported.start,
      isNew: imported.isNew,
      isCancelled: imported.isCancelled,
    };
  }

  /**
   * Answers the invitation. Only reached from the reading pane's buttons, which say a reply will
   * be sent: pressing one is the user's approval of that Send.
   * @param request The message and the answer.
   * @returns Returns who was emailed the reply, if Orbit sent one.
   */
  public async answer(request: AnswerInvitationRequest): Promise<InvitationAnswer> {
    const imported: ImportedInvitation = await this.import(request);
    if (imported.eventId === undefined || imported.isCancelled) {
      throw new InvitationNotAnswerableError('This meeting was cancelled, so there is nothing to answer.');
    }
    const answer: CalendarAnswer = calendarAnswerSchema.parse(
      await invokePartAction(this.actions, 'calendar.respond-to-invitation', {
        eventId: imported.eventId,
        response: request.response,
      }),
    );
    if (answer.replyIcs === undefined || answer.replyTo === undefined) {
      // The account's own calendar (Outlook, iCloud) tells the organiser, or nobody is listed.
      return { title: imported.title, repliedTo: undefined };
    }
    if (!isEmailAddress(answer.replyTo)) {
      throw new InvitationNotAnswerableError('The organiser’s address is not an email address.');
    }
    await this.mail.sendCalendarMessage(request.accountId, {
      to: [{ name: '', address: answer.replyTo }],
      method: ItipMethod.Reply,
      subject: `${subjects[request.response]}: ${imported.title}`,
      text: notes[request.response],
      ics: answer.replyIcs,
    });
    return { title: imported.title, repliedTo: answer.replyTo };
  }

  private async import(ref: MessageRef): Promise<ImportedInvitation> {
    const ics: string = await this.mail.invitationText(ref);
    return importedInvitationSchema.parse(await invokePartAction(this.actions, 'calendar.import-invitation', { ics }));
  }
}

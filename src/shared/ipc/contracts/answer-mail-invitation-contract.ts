import type { AnswerInvitationRequest } from '../../mail/answer-invitation-request';
import { answerInvitationRequestSchema } from '../../mail/answer-invitation-request-schema';
import type { InvitationAnswer } from '../../mail/invitation-answer';
import { invitationAnswerSchema } from '../../mail/invitation-answer-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Accepts, tentatively accepts or declines the invitation attached to a message, telling the
 * organiser: the account's calendar does, or Orbit emails the reply itself. Only sent when the user
 * pressed the button, which says a reply will be sent.
 */
export const answerMailInvitationContract: InvokeContract<AnswerInvitationRequest, InvitationAnswer> = {
  channel: IpcChannel.MailAnswerInvitation,
  request: answerInvitationRequestSchema,
  response: invitationAnswerSchema,
};

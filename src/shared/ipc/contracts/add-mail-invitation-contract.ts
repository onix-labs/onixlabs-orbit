import type { AddedInvitation } from '../../mail/added-invitation';
import { addedInvitationSchema } from '../../mail/added-invitation-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Adds the invitation attached to a message to the calendar (through `calendar.import-invitation`),
 * without answering it.
 */
export const addMailInvitationContract: InvokeContract<MessageRef, AddedInvitation> = {
  channel: IpcChannel.MailAddInvitation,
  request: messageRefSchema,
  response: addedInvitationSchema,
};

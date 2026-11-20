import type { MailMessageId } from '../../mail/mail-message-id';
import { mailMessageIdSchema } from '../../mail/mail-message-id-schema';
import type { OutgoingMail } from '../../mail/outgoing-mail';
import { outgoingMailSchema } from '../../mail/outgoing-mail-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves a message as a draft, without sending it.
 */
export const saveMailDraftContract: InvokeContract<OutgoingMail, MailMessageId> = {
  channel: IpcChannel.MailSaveDraft,
  request: outgoingMailSchema,
  response: mailMessageIdSchema,
};

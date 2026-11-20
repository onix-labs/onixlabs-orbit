import type { OutgoingMail } from '../../mail/outgoing-mail';
import { outgoingMailSchema } from '../../mail/outgoing-mail-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Sends a message the user wrote. Only sent when the user pressed Send.
 */
export const sendMailContract: InvokeContract<OutgoingMail, boolean> = {
  channel: IpcChannel.MailSend,
  request: outgoingMailSchema,
  response: doneSchema,
};

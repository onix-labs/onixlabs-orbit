import type { MailSendResult } from '../../mail/mail-send-result';
import { mailSendResultSchema } from '../../mail/mail-send-result-schema';
import type { OutgoingMail } from '../../mail/outgoing-mail';
import { outgoingMailSchema } from '../../mail/outgoing-mail-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Sends a message the user wrote. Only sent when the user pressed Send. A failed send answers why,
 * so the window can keep the message and explain.
 */
export const sendMailContract: InvokeContract<OutgoingMail, MailSendResult> = {
  channel: IpcChannel.MailSend,
  request: outgoingMailSchema,
  response: mailSendResultSchema,
};

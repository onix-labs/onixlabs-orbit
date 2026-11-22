import type { MailSignature } from '../../mail/mail-signature';
import { mailSignatureSchema } from '../../mail/mail-signature-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps an account's signature.
 */
export const saveMailSignatureContract: InvokeContract<MailSignature, boolean> = {
  channel: IpcChannel.MailSaveSignature,
  request: mailSignatureSchema,
  response: doneSchema,
};

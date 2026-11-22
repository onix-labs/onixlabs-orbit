import type { SetLabelRequest } from '../../mail/set-label-request';
import { setLabelRequestSchema } from '../../mail/set-label-request-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts a label on a message or takes it off (Gmail).
 */
export const setMailLabelContract: InvokeContract<SetLabelRequest, boolean> = {
  channel: IpcChannel.MailSetLabel,
  request: setLabelRequestSchema,
  response: doneSchema,
};

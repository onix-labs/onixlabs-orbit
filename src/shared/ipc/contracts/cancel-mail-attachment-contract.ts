import * as z from 'zod';

import type { TransferRef } from '../../mail/transfer-ref';
import { transferRefSchema } from '../../mail/transfer-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Stops fetching an attachment, removing what was written of it.
 */
export const cancelMailAttachmentContract: InvokeContract<TransferRef, boolean> = {
  channel: IpcChannel.MailCancelAttachment,
  request: transferRefSchema,
  response: z.boolean(),
};

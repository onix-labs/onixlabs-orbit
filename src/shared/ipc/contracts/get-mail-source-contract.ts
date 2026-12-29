import * as z from 'zod';

import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * A message as it was sent, headers and all, for View Source.
 */
export const getMailSourceContract: InvokeContract<MessageRef, string> = {
  channel: IpcChannel.MailGetSource,
  request: messageRefSchema,
  response: z.string().max(3 * 1024 * 1024),
};

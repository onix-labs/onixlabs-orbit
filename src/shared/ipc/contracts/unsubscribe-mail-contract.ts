import * as z from 'zod';

import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Leaves the list a message came from in one click, at the address the message itself gives.
 */
export const unsubscribeMailContract: InvokeContract<MessageRef, boolean> = {
  channel: IpcChannel.MailUnsubscribe,
  request: messageRefSchema,
  response: z.boolean(),
};

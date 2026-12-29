import * as z from 'zod';

import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Brings a snoozed message back to the inbox now.
 */
export const unsnoozeMailContract: InvokeContract<MessageRef, boolean> = {
  channel: IpcChannel.MailUnsnooze,
  request: messageRefSchema,
  response: z.boolean(),
};

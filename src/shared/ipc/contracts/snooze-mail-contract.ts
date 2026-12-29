import * as z from 'zod';

import type { SnoozeRequest } from '../../mail/snooze-request';
import { snoozeRequestSchema } from '../../mail/snooze-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Hides a message from the inbox until a time, when it comes back unread.
 */
export const snoozeMailContract: InvokeContract<SnoozeRequest, boolean> = {
  channel: IpcChannel.MailSnooze,
  request: snoozeRequestSchema,
  response: z.boolean(),
};

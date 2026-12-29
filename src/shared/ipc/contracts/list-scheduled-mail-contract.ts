import * as z from 'zod';

import type { ScheduledMail } from '../../mail/scheduled-mail';
import { scheduledMailSchema } from '../../mail/scheduled-mail-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Messages set to send later, soonest first.
 */
export const listScheduledMailContract: InvokeContract<EmptyRequest, ReadonlyArray<ScheduledMail>> = {
  channel: IpcChannel.MailListScheduled,
  request: emptyRequestSchema,
  response: z.array(scheduledMailSchema).max(500),
};

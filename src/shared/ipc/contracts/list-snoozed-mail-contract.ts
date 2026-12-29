import * as z from 'zod';

import type { SnoozedMail } from '../../mail/snoozed-mail';
import { snoozedMailSchema } from '../../mail/snoozed-mail-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Messages snoozed, soonest back first.
 */
export const listSnoozedMailContract: InvokeContract<EmptyRequest, ReadonlyArray<SnoozedMail>> = {
  channel: IpcChannel.MailListSnoozed,
  request: emptyRequestSchema,
  response: z.array(snoozedMailSchema).max(1000),
};

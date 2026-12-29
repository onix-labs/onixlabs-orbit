import * as z from 'zod';

import type { UnsentChange } from '../../calendar/models/unsent-change';
import { unsentChangeSchema } from '../../calendar/models/unsent-change-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the changes that did not reach the user's accounts.
 */
export const calendarListUnsentContract: InvokeContract<EmptyRequest, ReadonlyArray<UnsentChange>> = {
  channel: IpcChannel.CalendarListUnsent,
  request: emptyRequestSchema,
  response: z.array(unsentChangeSchema).max(1000),
};

import * as z from 'zod';

import type { ActivityEntry } from '../../ai/activity-entry';
import { activityEntrySchema } from '../../ai/activity-entry-schema';
import type { ActivityQuery } from '../../ai/activity-query';
import { activityQuerySchema } from '../../ai/activity-query-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the activity log, newest first.
 */
export const listActivityContract: InvokeContract<ActivityQuery, ReadonlyArray<ActivityEntry>> = {
  channel: IpcChannel.AiListActivity,
  request: activityQuerySchema,
  response: z.array(activityEntrySchema),
};

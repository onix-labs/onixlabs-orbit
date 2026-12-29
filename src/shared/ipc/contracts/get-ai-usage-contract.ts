import * as z from 'zod';

import type { UsageQuery } from '../../ai/usage-query';
import { usageQuerySchema } from '../../ai/usage-query-schema';
import type { UsageRow } from '../../ai/usage-row';
import { usageRowSchema } from '../../ai/usage-row-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads token usage and cost for the last few days.
 */
export const getAiUsageContract: InvokeContract<UsageQuery, ReadonlyArray<UsageRow>> = {
  channel: IpcChannel.AiGetUsage,
  request: usageQuerySchema,
  response: z.array(usageRowSchema),
};

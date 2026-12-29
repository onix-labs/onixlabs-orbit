import * as z from 'zod';

import type { DailyTemplateRequest } from '../../notes/daily-template-request';
import { dailyTemplateRequestSchema } from '../../notes/daily-template-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Chooses the template new daily notes are made from, or none.
 */
export const setDailyTemplateContract: InvokeContract<DailyTemplateRequest, boolean> = {
  channel: IpcChannel.NotesSetDailyTemplate,
  request: dailyTemplateRequestSchema,
  response: z.boolean(),
};

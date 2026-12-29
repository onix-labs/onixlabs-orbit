import * as z from 'zod';

import type { AppendStagedFileRequest } from '../../calendar/files/append-staged-file-request';
import { appendStagedFileRequestSchema } from '../../calendar/files/append-staged-file-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Adds the next piece of a dropped file to what the main process keeps of it.
 */
export const calendarAppendStagedFileContract: InvokeContract<AppendStagedFileRequest, undefined> = {
  channel: IpcChannel.CalendarAppendStagedFile,
  request: appendStagedFileRequestSchema,
  response: z.undefined(),
};

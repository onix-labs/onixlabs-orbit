import * as z from 'zod';

import type { ReleaseStagedFilesRequest } from '../../calendar/files/release-staged-files-request';
import { releaseStagedFilesRequestSchema } from '../../calendar/files/release-staged-files-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lets go of files added to an event window and then removed, or never saved.
 */
export const calendarReleaseStagedFilesContract: InvokeContract<ReleaseStagedFilesRequest, undefined> = {
  channel: IpcChannel.CalendarReleaseStagedFiles,
  request: releaseStagedFilesRequestSchema,
  response: z.undefined(),
};

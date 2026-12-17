import type { RestoreSeriesRequest } from '../../calendar/requests/restore-series-request';
import { restoreSeriesRequestSchema } from '../../calendar/requests/restore-series-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts a kept series back as it was, and sends that to its account.
 */
export const calendarRestoreSeriesContract: InvokeContract<RestoreSeriesRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarRestoreSeries,
  request: restoreSeriesRequestSchema,
  response: emptyRequestSchema,
};

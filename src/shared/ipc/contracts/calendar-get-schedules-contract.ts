import type { SchedulesRequest } from '../../calendar/requests/schedules-request';
import { schedulesRequestSchema } from '../../calendar/requests/schedules-request-schema';
import type { SchedulesResult } from '../../calendar/requests/schedules-result';
import { schedulesResultSchema } from '../../calendar/requests/schedules-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * When a meeting's people are free and busy, for the event window's scheduling view, and the
 * next times that suit them all.
 */
export const calendarGetSchedulesContract: InvokeContract<SchedulesRequest, SchedulesResult> = {
  channel: IpcChannel.CalendarGetSchedules,
  request: schedulesRequestSchema,
  response: schedulesResultSchema,
};

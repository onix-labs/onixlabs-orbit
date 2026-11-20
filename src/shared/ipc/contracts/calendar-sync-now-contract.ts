import type { CalendarSyncStatus } from '../../calendar/models/calendar-sync-status';
import { calendarSyncStatusSchema } from '../../calendar/models/calendar-sync-status-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Syncs account calendars and subscriptions now.
 */
export const calendarSyncNowContract: InvokeContract<EmptyRequest, CalendarSyncStatus> = {
  channel: IpcChannel.CalendarSyncNow,
  request: emptyRequestSchema,
  response: calendarSyncStatusSchema,
};

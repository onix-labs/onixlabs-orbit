import type { CalendarSyncStatus } from '../../calendar/models/calendar-sync-status';
import { calendarSyncStatusSchema } from '../../calendar/models/calendar-sync-status-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads whether accounts are connected and how the last sync went.
 */
export const calendarGetSyncStatusContract: InvokeContract<EmptyRequest, CalendarSyncStatus> = {
  channel: IpcChannel.CalendarGetSyncStatus,
  request: emptyRequestSchema,
  response: calendarSyncStatusSchema,
};

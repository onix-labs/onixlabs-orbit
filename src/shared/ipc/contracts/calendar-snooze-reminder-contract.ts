import type { SnoozeRequest } from '../../calendar/requests/snooze-request';
import { snoozeRequestSchema } from '../../calendar/requests/snooze-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts a reminder off for a while.
 */
export const calendarSnoozeReminderContract: InvokeContract<SnoozeRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarSnoozeReminder,
  request: snoozeRequestSchema,
  response: emptyRequestSchema,
};

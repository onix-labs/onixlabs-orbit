import type { ReminderRequest } from '../../calendar/requests/reminder-request';
import { reminderRequestSchema } from '../../calendar/requests/reminder-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Takes a reminder off the list.
 */
export const calendarDismissReminderContract: InvokeContract<ReminderRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarDismissReminder,
  request: reminderRequestSchema,
  response: emptyRequestSchema,
};

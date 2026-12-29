import * as z from 'zod';

import type { ReminderItem } from '../../calendar/models/reminder-item';
import { reminderItemSchema } from '../../calendar/models/reminder-item-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the reminders that are due, snoozed or were missed.
 */
export const calendarListRemindersContract: InvokeContract<EmptyRequest, ReadonlyArray<ReminderItem>> = {
  channel: IpcChannel.CalendarListReminders,
  request: emptyRequestSchema,
  response: z.array(reminderItemSchema).max(500),
};

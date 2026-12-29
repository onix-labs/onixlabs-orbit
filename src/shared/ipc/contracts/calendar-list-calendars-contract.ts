import * as z from 'zod';

import type { CalendarSummary } from '../../calendar/models/calendar-summary';
import { calendarSummarySchema } from '../../calendar/models/calendar-summary-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists every calendar, from every account and subscription, and Orbit's own.
 */
export const calendarListCalendarsContract: InvokeContract<EmptyRequest, ReadonlyArray<CalendarSummary>> = {
  channel: IpcChannel.CalendarListCalendars,
  request: emptyRequestSchema,
  response: z.array(calendarSummarySchema).max(500),
};

import * as z from 'zod';

import type { CalendarOccurrence } from '../../calendar/models/calendar-occurrence';
import { calendarOccurrenceSchema } from '../../calendar/models/calendar-occurrence-schema';
import type { OccurrenceRangeRequest } from '../../calendar/requests/occurrence-range-request';
import { occurrenceRangeRequestSchema } from '../../calendar/requests/occurrence-range-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the occurrences of every event in a span of time, series expanded.
 */
export const calendarListOccurrencesContract: InvokeContract<
  OccurrenceRangeRequest,
  ReadonlyArray<CalendarOccurrence>
> = {
  channel: IpcChannel.CalendarListOccurrences,
  request: occurrenceRangeRequestSchema,
  response: z.array(calendarOccurrenceSchema).max(20_000),
};

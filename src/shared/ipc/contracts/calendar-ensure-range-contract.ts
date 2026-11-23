import type { OccurrenceRangeRequest } from '../../calendar/requests/occurrence-range-request';
import { occurrenceRangeRequestSchema } from '../../calendar/requests/occurrence-range-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Fetches a span beyond the usual window (up to about a year at a time) from the user's accounts,
 * for the view the user went to. Answers once it is in.
 */
export const calendarEnsureRangeContract: InvokeContract<OccurrenceRangeRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarEnsureRange,
  request: occurrenceRangeRequestSchema,
  response: emptyRequestSchema,
};

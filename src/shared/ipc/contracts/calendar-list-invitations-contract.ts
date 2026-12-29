import * as z from 'zod';

import type { CalendarOccurrence } from '../../calendar/models/calendar-occurrence';
import { calendarOccurrenceSchema } from '../../calendar/models/calendar-occurrence-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the invitations still waiting for an answer.
 */
export const calendarListInvitationsContract: InvokeContract<EmptyRequest, ReadonlyArray<CalendarOccurrence>> = {
  channel: IpcChannel.CalendarListInvitations,
  request: emptyRequestSchema,
  response: z.array(calendarOccurrenceSchema).max(1000),
};

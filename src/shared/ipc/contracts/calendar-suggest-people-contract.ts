import * as z from 'zod';

import type { CalendarPerson } from '../../calendar/models/calendar-person';
import { calendarPersonSchema } from '../../calendar/models/calendar-person-schema';
import type { SuggestPeopleRequest } from '../../calendar/requests/suggest-people-request';
import { suggestPeopleRequestSchema } from '../../calendar/requests/suggest-people-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Suggests people to invite for what was typed: those Mail knows the user has written to or heard
 * from, as Mail's compose suggests them.
 */
export const calendarSuggestPeopleContract: InvokeContract<SuggestPeopleRequest, ReadonlyArray<CalendarPerson>> = {
  channel: IpcChannel.CalendarSuggestPeople,
  request: suggestPeopleRequestSchema,
  response: z.array(calendarPersonSchema).max(20),
};

import * as z from 'zod';

import type { CalendarTodo } from '../../calendar/models/calendar-todo';
import { calendarTodoSchema } from '../../calendar/models/calendar-todo-schema';
import type { DueTodosRequest } from '../../calendar/requests/due-todos-request';
import { dueTodosRequestSchema } from '../../calendar/requests/due-todos-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the open to-dos due on the days the calendar shows, through the to-dos part's action.
 */
export const calendarListDueTodosContract: InvokeContract<DueTodosRequest, ReadonlyArray<CalendarTodo>> = {
  channel: IpcChannel.CalendarListDueTodos,
  request: dueTodosRequestSchema,
  response: z.array(calendarTodoSchema).max(500),
};

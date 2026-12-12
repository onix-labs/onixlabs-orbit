import type { CalendarTodoRequest } from '../../calendar/requests/calendar-todo-request';
import { calendarTodoRequestSchema } from '../../calendar/requests/calendar-todo-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Completes a to-do ticked on the calendar, through the to-dos part's action.
 */
export const calendarCompleteTodoContract: InvokeContract<CalendarTodoRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarCompleteTodo,
  request: calendarTodoRequestSchema,
  response: emptyRequestSchema,
};

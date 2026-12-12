import type { MoveTodoRequest } from '../../calendar/requests/move-todo-request';
import { moveTodoRequestSchema } from '../../calendar/requests/move-todo-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Gives a to-do dragged on the calendar its new due day and time, through the to-dos part's action.
 */
export const calendarMoveTodoContract: InvokeContract<MoveTodoRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarMoveTodo,
  request: moveTodoRequestSchema,
  response: emptyRequestSchema,
};

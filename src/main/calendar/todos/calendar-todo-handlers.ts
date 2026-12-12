import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CalendarTodoRequest } from '@shared/calendar/requests/calendar-todo-request';
import type { DueTodosRequest } from '@shared/calendar/requests/due-todos-request';
import type { MoveTodoRequest } from '@shared/calendar/requests/move-todo-request';
import { calendarCompleteTodoContract } from '@shared/ipc/contracts/calendar-complete-todo-contract';
import { calendarListDueTodosContract } from '@shared/ipc/contracts/calendar-list-due-todos-contract';
import { calendarMoveTodoContract } from '@shared/ipc/contracts/calendar-move-todo-contract';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { CalendarTodos } from './calendar-todos';

/**
 * Answers the calendar window's requests about the to-dos it shows.
 */
export class CalendarTodoHandlers {
  public constructor(private readonly todos: CalendarTodos) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      calendarListDueTodosContract,
      async (request: DueTodosRequest): Promise<ReadonlyArray<CalendarTodo>> =>
        this.todos.listDue(request.from, request.to),
    );
    registry.handle(calendarCompleteTodoContract, async (request: CalendarTodoRequest): Promise<undefined> => {
      await this.todos.complete(request.todoId);
      return undefined;
    });
    registry.handle(calendarMoveTodoContract, async (request: MoveTodoRequest): Promise<undefined> => {
      await this.todos.move(request.todoId, request.due);
      return undefined;
    });
  }
}

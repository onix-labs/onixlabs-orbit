import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';

import type { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { dueTodosAnswerSchema } from './due-todos-answer-schema';
import { TodosUnavailableError } from './todos-unavailable-error';

/**
 * The to-dos the calendar shows, read and changed only through the to-dos part's actions, never
 * its code. Each change runs because the user ticked a to-do on the calendar, which is the
 * approval, so the AI's approval gate is not involved.
 */
export class CalendarTodos {
  public constructor(private readonly actions: ActionRegistry) {}

  /**
   * The open to-dos due from one day to another, both included.
   * @param from The first day, as `YYYY-MM-DD`.
   * @param to The last day, as `YYYY-MM-DD`.
   * @returns Returns them; none when the to-dos part isn't there.
   */
  public async listDue(from: string, to: string): Promise<ReadonlyArray<CalendarTodo>> {
    const action: RegisteredAction | undefined = this.actions.get('todos.list-due-todos');
    if (action === undefined) {
      return [];
    }
    return dueTodosAnswerSchema.parse(await action.invoke({ from, to }));
  }

  public async complete(todoId: string): Promise<void> {
    await this.run('todos.complete-todo', { todoId, isCompleted: true });
  }

  private async run(name: string, input: unknown): Promise<void> {
    const action: RegisteredAction | undefined = this.actions.get(name);
    if (action === undefined) {
      throw new TodosUnavailableError(name);
    }
    await action.invoke(input);
  }
}

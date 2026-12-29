import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { beforeEach, describe, expect, it } from 'vitest';
import * as z from 'zod';

import { ActionRegistry } from '../../actions/action-registry';
import { CalendarTodos } from './calendar-todos';
import { TodosUnavailableError } from './todos-unavailable-error';

interface SpanInput {
  readonly from: string;
  readonly to: string;
}

interface UpdateInput {
  readonly todoId: string;
  readonly changes: Readonly<Record<string, unknown>>;
}

interface CompleteInput {
  readonly todoId: string;
  readonly isCompleted?: boolean | undefined;
}

// Stands in for the to-dos part: only its actions, as the calendar sees them.
class FakeTodos {
  public readonly spans: Array<SpanInput> = [];
  public readonly completed: Array<CompleteInput> = [];
  public readonly updated: Array<UpdateInput> = [];
  public answer: unknown = [];

  public register(registry: ActionRegistry): void {
    registry.register<SpanInput, unknown>({
      name: 'todos.list-due-todos',
      part: OrbitPartName.Todos,
      title: 'List due',
      description: 'List due.',
      effect: ActionEffect.Read,
      input: z.strictObject({ from: z.string(), to: z.string() }),
      run: async (input: SpanInput): Promise<unknown> => {
        this.spans.push(input);
        return Promise.resolve(this.answer);
      },
    });
    registry.register<CompleteInput, unknown>({
      name: 'todos.complete-todo',
      part: OrbitPartName.Todos,
      title: 'Complete',
      description: 'Complete.',
      effect: ActionEffect.Change,
      input: z.strictObject({ todoId: z.string(), isCompleted: z.boolean().optional() }),
      run: async (input: CompleteInput): Promise<unknown> => {
        this.completed.push(input);
        return Promise.resolve({ todo: { id: input.todoId } });
      },
    });
    registry.register<UpdateInput, unknown>({
      name: 'todos.update-todo',
      part: OrbitPartName.Todos,
      title: 'Update',
      description: 'Update.',
      effect: ActionEffect.Change,
      input: z.strictObject({ todoId: z.string(), changes: z.record(z.string(), z.unknown()) }),
      run: async (input: UpdateInput): Promise<unknown> => {
        this.updated.push(input);
        return Promise.resolve({ id: input.todoId });
      },
    });
  }
}

describe('CalendarTodos', (): void => {
  let fake: FakeTodos;
  let registry: ActionRegistry;
  let todos: CalendarTodos;

  beforeEach((): void => {
    fake = new FakeTodos();
    registry = new ActionRegistry();
    fake.register(registry);
    todos = new CalendarTodos(registry);
  });

  it('lists the due to-dos through the to-dos part, keeping only what the calendar shows', async (): Promise<void> => {
    fake.answer = [
      {
        id: 'todo-1',
        title: 'Send invoice',
        notes: 'Private notes the calendar never needs',
        due: { date: '2026-12-18', time: '15:00', timeZone: 'Europe/London' },
        tags: ['work'],
      },
    ];

    const due: ReadonlyArray<CalendarTodo> = await todos.listDue('2026-12-14', '2026-12-20');

    expect(fake.spans).toEqual([{ from: '2026-12-14', to: '2026-12-20' }]);
    expect(due).toEqual([
      { id: 'todo-1', title: 'Send invoice', due: { date: '2026-12-18', time: '15:00', timeZone: 'Europe/London' } },
    ]);
  });

  it('refuses an answer that is not a list of due to-dos', async (): Promise<void> => {
    fake.answer = [{ id: 'todo-1', title: 'No due day' }];

    await expect(todos.listDue('2026-12-14', '2026-12-20')).rejects.toThrow();
  });

  it('shows no to-dos when the to-dos part is not there', async (): Promise<void> => {
    const alone: CalendarTodos = new CalendarTodos(new ActionRegistry());

    await expect(alone.listDue('2026-12-14', '2026-12-20')).resolves.toEqual([]);
    await expect(alone.complete('todo-1')).rejects.toBeInstanceOf(TodosUnavailableError);
    await expect(alone.move('todo-1', { date: '2026-12-18' })).rejects.toBeInstanceOf(TodosUnavailableError);
  });

  it('completes a ticked to-do through the to-dos part', async (): Promise<void> => {
    await todos.complete('todo-1');

    expect(fake.completed).toEqual([{ todoId: 'todo-1', isCompleted: true }]);
  });

  it('gives a dragged to-do its new due day and time through the to-dos part', async (): Promise<void> => {
    await todos.move('todo-1', { date: '2026-12-19', time: '09:30', timeZone: 'Europe/London' });

    expect(fake.updated).toEqual([
      { todoId: 'todo-1', changes: { due: { date: '2026-12-19', time: '09:30', timeZone: 'Europe/London' } } },
    ]);
  });
});

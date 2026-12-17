import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { alwaysNeedsApproval } from '@shared/actions/always-needs-approval';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { Todo } from '@shared/todos/todo';
import type { TodoList } from '@shared/todos/todo-list';
import { beforeEach, describe, expect, it } from 'vitest';

import { ActionRegistry } from '../../actions/action-registry';
import type { RegisteredAction } from '../../actions/registered-action';
import { TodoTestBed } from '../testing/todo-test-bed';
import { TodosActions } from './todos-actions';

describe('TodosActions', (): void => {
  let bed: TodoTestBed;
  let registry: ActionRegistry;
  let list: TodoList;

  function action(name: string): RegisteredAction {
    const found: RegisteredAction | undefined = registry.get(name);
    if (found === undefined) {
      throw new Error(`${name} is not registered.`);
    }
    return found;
  }

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    list = await bed.service.createList({ name: 'Inbox' });
    registry = new ActionRegistry();
    new TodosActions(bed.service).register(registry);
  });

  it('registers the eight actions with honest effects and JSON Schemas', (): void => {
    const summaries: ReadonlyArray<ActionSummary> = registry.list(OrbitPartName.Todos);
    expect(summaries.map((summary: ActionSummary): [string, ActionEffect] => [summary.name, summary.effect])).toEqual([
      ['todos.list-lists', ActionEffect.Read],
      ['todos.list-todos', ActionEffect.Read],
      ['todos.read-todo', ActionEffect.Read],
      ['todos.list-due-todos', ActionEffect.Read],
      ['todos.create-todo', ActionEffect.Change],
      ['todos.update-todo', ActionEffect.Change],
      ['todos.complete-todo', ActionEffect.Change],
      ['todos.delete-todo', ActionEffect.Delete],
    ]);
    expect(alwaysNeedsApproval(action('todos.delete-todo').summary.effect)).toBe(true);
    expect(action('todos.update-todo').summary.inputSchema).toMatchObject({
      type: 'object',
      properties: { todoId: { type: 'string' } },
    });
  });

  it('creates in the first list, updates, completes, lists and deletes', async (): Promise<void> => {
    const created: unknown = await action('todos.create-todo').invoke({
      todo: { title: 'Book MOT', due: { date: '2026-11-25' }, tags: ['car'] },
    });
    const todo: Todo | undefined = (await bed.service.listTodos({ listId: list.id }))[0];
    expect(created).toEqual(todo);
    await action('todos.update-todo').invoke({ todoId: todo?.id, changes: { due: null, isFlagged: true } });
    expect(await bed.store.getTodo(todo?.id ?? createdId())).toMatchObject({ due: undefined, isFlagged: true });
    await action('todos.complete-todo').invoke({ todoId: todo?.id });
    expect(await action('todos.list-todos').invoke({ smartList: 'completed' })).toHaveLength(1);
    expect(await action('todos.list-lists').invoke({})).toMatchObject([{ name: 'Inbox', openCount: 0 }]);
    await action('todos.delete-todo').invoke({ todoId: todo?.id });
    expect(await bed.service.listTodos({ listId: list.id })).toEqual([]);
  });

  it('lists the open to-dos due in a span of days, in the order they are due', async (): Promise<void> => {
    const friday: Todo = await bed.service.createTodo(list.id, {
      title: 'Send invoice',
      due: { date: '2026-12-18', time: '15:00' },
    });
    const thursday: Todo = await bed.service.createTodo(list.id, { title: 'Pay rent', due: { date: '2026-12-17' } });
    const done: Todo = await bed.service.createTodo(list.id, { title: 'Done already', due: { date: '2026-12-17' } });
    await bed.service.completeTodo(done.id, true);
    await bed.service.createTodo(list.id, { title: 'Next month', due: { date: '2027-01-04' } });
    await bed.service.createTodo(list.id, { title: 'Some day' });

    const due: unknown = await action('todos.list-due-todos').invoke({ from: '2026-12-14', to: '2026-12-20' });

    expect(due).toEqual([thursday, friday]);
  });

  it('lists a to-do by its due day for the calendar even before its start date', async (): Promise<void> => {
    const waiting: Todo = await bed.service.createTodo(list.id, {
      title: 'File the return',
      due: { date: '2026-12-18' },
      startDate: '2026-12-16',
    });

    const due: unknown = await action('todos.list-due-todos').invoke({ from: '2026-12-14', to: '2026-12-20' });

    expect(due).toEqual([waiting]);
  });

  it('reads one to-do in full, with the name of its list', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Plan the trip',
      notes: 'Ask about trains',
      due: { date: '2026-12-18' },
      steps: [{ title: 'Book hotel', isCompleted: false }],
    });

    const read: unknown = await action('todos.read-todo').invoke({ todoId: todo.id });

    expect(read).toEqual({ ...todo, listName: 'Inbox' });
    expect(read).toMatchObject({ notes: 'Ask about trains', steps: [{ title: 'Book hotel', isCompleted: false }] });
  });

  it('refuses a due span that runs backwards or is too long', async (): Promise<void> => {
    await expect(action('todos.list-due-todos').invoke({ from: '2026-12-20', to: '2026-12-14' })).rejects.toThrow();
    await expect(action('todos.list-due-todos').invoke({ from: '2026-01-01', to: '2028-01-01' })).rejects.toThrow();
    await expect(action('todos.list-due-todos').invoke({ from: 'friday', to: '2026-12-14' })).rejects.toThrow();
  });

  it('refuses ids that are not to-do ids', async (): Promise<void> => {
    await expect(action('todos.complete-todo').invoke({ todoId: 'list-1' })).rejects.toThrow();
    await expect(action('todos.create-todo').invoke({ listId: 'nope', todo: { title: 'x' } })).rejects.toThrow();
  });
});

function createdId(): never {
  throw new Error('No to-do was created.');
}

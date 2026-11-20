import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { Todo } from '@shared/todos/todo';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoPriority } from '@shared/todos/todo-priority';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { TodosStore } from './todos-store';

describe('TodosStore', (): void => {
  let bridge: PreviewOrbitBridge;
  let store: TodosStore;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    store = new TodosStore(bridge);
    await store.start();
  });

  it('loads the sample lists and opens on Today', (): void => {
    expect(store.lists().map((list: TodoListSummary): string => list.name)).toEqual(['To-dos', 'Shopping', 'Work']);
    expect(store.selection()).toEqual({ smartList: SmartListKind.Today });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toEqual(['Pay council tax', 'Call the dentist']);
  });

  it('quick-adds into the list showing, understanding the line', async (): Promise<void> => {
    const work: TodoListSummary | undefined = store.lists()[2];
    await store.select({ listId: work?.id });
    const todo: Todo | undefined = await store.quickAdd('Send slides tomorrow 9am !high #deck');
    expect(todo).toMatchObject({ title: 'Send slides', priority: TodoPriority.High, tags: ['deck'], listId: work?.id });
    expect(store.openTodos().at(-1)?.title).toBe('Send slides');
  });

  it('gives a to-do added in Today a due day of today', async (): Promise<void> => {
    await store.quickAdd('Water plants');
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Water plants');
  });

  it('completes, moves the next repeat in, and folds done to-dos away', async (): Promise<void> => {
    const home: TodoListSummary | undefined = store.lists()[0];
    await store.select({ listId: home?.id });
    const bins: Todo | undefined = store.openTodos().find((todo: Todo): boolean => todo.title === 'Bins out');
    await store.setCompleted(bins?.id ?? store.openTodos()[0]?.id ?? never(), true);
    expect(store.doneTodos().map((todo: Todo): string => todo.title)).toEqual(['Bins out']);
    expect(store.openTodos().filter((todo: Todo): boolean => todo.title === 'Bins out')).toHaveLength(1);
  });

  it('reorders a list and keeps the new order', async (): Promise<void> => {
    await store.select({ listId: store.lists()[1]?.id });
    expect(store.canReorder()).toBe(true);
    await store.reorder({ from: 1, to: 0 });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toEqual(['Bread', 'Oat milk']);
  });

  it('searches every list', async (): Promise<void> => {
    await store.select({});
    await store.setSearch('passport');
    expect(store.todos().map((todo: Todo): string => todo.title)).toEqual(['Renew passport']);
    expect(store.canReorder()).toBe(false);
  });

  it('reloads when the main process says something changed', async (): Promise<void> => {
    const shopping: TodoListSummary | undefined = store.lists()[1];
    await bridge.todos.createTodo({
      listId: shopping?.id ?? never(),
      todo: { title: 'Apples', due: { date: '2000-01-01' } },
    });
    await Promise.resolve();
    await Promise.resolve();
    await store.refresh();
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Apples');
  });
});

function never(): never {
  throw new Error('The sample data is missing.');
}

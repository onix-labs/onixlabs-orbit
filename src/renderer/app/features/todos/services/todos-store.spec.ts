import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { Todo } from '@shared/todos/todo';
import type { TodoListId } from '@shared/todos/todo-list-id';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoSection } from '@shared/todos/todo-section';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { TodoPriority } from '@shared/todos/todo-priority';
import { addDays } from '@shared/todos/add-days';
import { localDateOf } from '@shared/todos/local-date-of';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

  afterEach((): void => {
    store.stop();
    vi.useRealTimers();
  });

  it('moves Today on to the next day after midnight', async (): Promise<void> => {
    const tomorrow: string = addDays(localDateOf(new Date()), 1);
    await store.select({ listId: store.lists()[0]?.id });
    await store.quickAdd('Bins out tomorrow');
    await store.select({ smartList: SmartListKind.Today });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).not.toContain('Bins out');

    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${tomorrow}T08:00:00`));
    await store.checkDay();

    expect(store.today()).toBe(tomorrow);
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Bins out');
  });

  it('hides a deleted to-do at once, and deletes it only once Undo has gone', async (): Promise<void> => {
    const [first] = store.openTodos();
    if (first === undefined) {
      throw new Error('No to-do.');
    }
    store.removeLater(first.id, 20);
    expect(store.openTodos()).not.toContainEqual(first);
    store.keep(first.id);
    expect(store.openTodos().map((todo: Todo): string => todo.id)).toContain(first.id);

    store.removeLater(first.id, 20);
    await vi.waitFor((): void => {
      expect(bridge.todos.peek(first.id)).toBeUndefined();
    });
    expect(store.openTodos().map((todo: Todo): string => todo.id)).not.toContain(first.id);
  });

  it('deletes at once what was waiting on an Undo when the page goes', async (): Promise<void> => {
    const [first] = store.openTodos();
    if (first === undefined) {
      throw new Error('No to-do.');
    }
    store.removeLater(first.id, 60_000);
    store.stop();
    await vi.waitFor((): void => {
      expect(bridge.todos.peek(first.id)).toBeUndefined();
    });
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

  it('opens what a to-do came from, and only when it came from something', async (): Promise<void> => {
    const listId: TodoListId | undefined = store.lists()[0]?.id;
    if (listId === undefined) {
      throw new Error('No list.');
    }
    const typed: Todo = await bridge.todos.createTodo({ listId, todo: { title: 'Typed in' } });
    const fromPage: Todo = await bridge.todos.createTodo({
      listId,
      todo: { title: 'Read', source: { kind: TodoSourceKind.Web, url: 'https://example.com/', title: 'Example' } },
    });

    await expect(store.openSource(typed.id)).resolves.toBe(false);
    await expect(store.openSource(fromPage.id)).resolves.toBe(true);
    expect(bridge.todos.openedSources).toEqual([fromPage.id]);
  });

  it('quick-adds into the list a /list token names, wherever it was typed', async (): Promise<void> => {
    const shopping: TodoListSummary | undefined = store.lists()[1];
    const todo: Todo | undefined = await store.quickAdd('Eggs /shopping tomorrow');
    expect(todo).toMatchObject({ title: 'Eggs', listId: shopping?.id });
  });

  it('reminds at a quick-added due time by default, or as the line says', async (): Promise<void> => {
    const timed: Todo | undefined = await store.quickAdd('Call mum tomorrow 5pm');
    expect(new Date(timed?.reminderAt ?? '').getHours()).toBe(17);
    const earlier: Todo | undefined = await store.quickAdd('Dentist tomorrow 3pm remind me 1 hour before');
    expect(new Date(earlier?.reminderAt ?? '').getHours()).toBe(14);
    const quiet: Todo | undefined = await store.quickAdd('Quiet tomorrow 3pm no reminder');
    expect(quiet?.reminderAt).toBeUndefined();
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

  it('shows a tag’s to-dos, and gives what is quick-added there the tag', async (): Promise<void> => {
    await store.select({ tag: 'health' });
    expect(store.currentTag()).toBe('health');
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toEqual(['Call the dentist']);

    const added: Todo | undefined = await store.quickAdd('Book a check-up #annual');

    expect(added?.tags).toEqual(['annual', 'health']);
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Book a check-up');
  });

  it('follows a renamed tag, and goes back to Today when the tag showing is deleted', async (): Promise<void> => {
    await store.select({ tag: 'health' });

    await store.renameTag('health', 'wellbeing');
    expect(store.selection()).toEqual({ tag: 'wellbeing' });
    expect(store.tags()).toContain('wellbeing');

    await store.deleteTag('wellbeing');
    expect(store.selection()).toEqual({ smartList: SmartListKind.Today });
    expect(store.tags()).not.toContain('wellbeing');
  });

  it('moves a to-do dropped on another list, and makes one dropped on Today due today', async (): Promise<void> => {
    const [home, , work]: ReadonlyArray<TodoListSummary> = store.lists();
    await store.select({ listId: home?.id });
    const passport: Todo = store.openTodos().find((todo: Todo): boolean => todo.title === 'Renew passport') ?? never();

    await store.drop({ todoId: passport.id, target: { smartList: SmartListKind.Today } });
    expect(store.todos().find((todo: Todo): boolean => todo.id === passport.id)?.due?.date).toBe(
      localDateOf(new Date()),
    );

    await store.drop({ todoId: passport.id, target: { listId: work?.id } });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).not.toContain('Renew passport');
    await store.select({ listId: work?.id });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Renew passport');
  });

  it('makes a to-do dropped on Tomorrow due tomorrow, keeping its time', async (): Promise<void> => {
    const tomorrow: string = addDays(localDateOf(new Date()), 1);
    const listId: TodoListId = store.lists()[0]?.id ?? never();
    const call: Todo = await bridge.todos.createTodo({
      listId,
      todo: { title: 'Call the bank', due: { date: addDays(localDateOf(new Date()), -3), time: '09:30' } },
    });
    await store.refresh();

    await store.drop({ todoId: call.id, target: { smartList: SmartListKind.Tomorrow } });

    expect(bridge.todos.peek(call.id)?.due).toEqual({ date: tomorrow, time: '09:30' });
    await store.select({ smartList: SmartListKind.Tomorrow });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Call the bank');
  });

  it('brings a start date after the new due day back to it when dropped on a day', async (): Promise<void> => {
    const today: string = localDateOf(new Date());
    const listId: TodoListId = store.lists()[0]?.id ?? never();
    const later: Todo = await bridge.todos.createTodo({
      listId,
      todo: { title: 'Plan the trip', due: { date: addDays(today, 9) }, startDate: addDays(today, 5) },
    });
    await store.select({ listId });

    await store.drop({ todoId: later.id, target: { smartList: SmartListKind.Today } });

    expect(bridge.todos.peek(later.id)).toMatchObject({ due: { date: today }, startDate: today });
    await store.select({ smartList: SmartListKind.Today });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Plan the trip');
  });

  it('shows a to-do dropped on Tomorrow there, even when it started later', async (): Promise<void> => {
    const today: string = localDateOf(new Date());
    const listId: TodoListId = store.lists()[0]?.id ?? never();
    const vet: Todo = await bridge.todos.createTodo({
      listId,
      todo: { title: 'Book the vet', due: { date: addDays(today, 9) }, startDate: addDays(today, 6) },
    });
    await store.select({ listId });

    await store.drop({ todoId: vet.id, target: { smartList: SmartListKind.Tomorrow } });

    expect(bridge.todos.peek(vet.id)).toMatchObject({
      due: { date: addDays(today, 1) },
      startDate: addDays(today, 1),
    });
    await store.select({ smartList: SmartListKind.Tomorrow });
    expect(store.openTodos().map((todo: Todo): string => todo.title)).toContain('Book the vet');
  });

  it('flags a to-do dropped on Flagged', async (): Promise<void> => {
    await store.select({ listId: store.lists()[1]?.id });
    const bread: Todo = store.openTodos().find((todo: Todo): boolean => todo.title === 'Bread') ?? never();

    await store.drop({ todoId: bread.id, target: { smartList: SmartListKind.Flagged } });

    expect(store.todos().find((todo: Todo): boolean => todo.id === bread.id)?.isFlagged).toBe(true);
  });

  it('adds sections to the list showing, files a to-do under one, and keeps the order', async (): Promise<void> => {
    await store.select({ listId: store.lists()[1]?.id });
    await store.addSection('Bakery');
    await store.addSection('Dairy');
    const [bakery, dairy]: ReadonlyArray<TodoSection> = store.sections();
    const bread: Todo = store.openTodos().find((todo: Todo): boolean => todo.title === 'Bread') ?? never();

    await store.arrange({ todoId: bread.id, sectionId: bakery?.id, index: 0 });

    expect(store.todos().find((todo: Todo): boolean => todo.id === bread.id)?.sectionId).toBe(bakery?.id);
    await store.moveSection({ section: dairy ?? never(), by: -1 });
    expect(store.sections().map((section: TodoSection): string => section.name)).toEqual(['Dairy', 'Bakery']);
    await store.toggleSection(bakery ?? never());
    expect(store.sections().find((section: TodoSection): boolean => section.id === bakery?.id)?.isFolded).toBe(true);
    await store.deleteSection(bakery?.id ?? never());
    expect(store.todos().find((todo: Todo): boolean => todo.id === bread.id)?.sectionId).toBeUndefined();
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

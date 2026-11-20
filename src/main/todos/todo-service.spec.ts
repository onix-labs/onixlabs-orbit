import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { ExportedTodoList } from '@shared/todos/exported-todo-list';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { Todo } from '@shared/todos/todo';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoStep } from '@shared/todos/todo-step';
import type { TodosOverview } from '@shared/todos/todos-overview';
import { Weekday } from '@shared/todos/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { TodoTestBed } from './testing/todo-test-bed';
import { TodoListNotFoundError } from './todo-list-not-found-error';

describe('TodoService', (): void => {
  let bed: TodoTestBed;
  let list: TodoList;

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    list = await bed.service.createList({ name: 'Home' });
  });

  it('keeps lists and every field of a to-do in SQLite', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: ' Pay the council tax ',
      notes: 'Ref 1234',
      due: { date: '2026-12-01', time: '17:30', timeZone: 'Europe/London' },
      reminderAt: '2026-12-01T16:30:00.000Z',
      repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [] },
      priority: TodoPriority.High,
      isFlagged: true,
      tags: ['money', 'money', 'home'],
      steps: [{ title: 'Find the letter' }, { title: 'Pay', isCompleted: true }],
    });
    expect(await bed.store.getTodo(todo.id)).toEqual(todo);
    expect(todo).toMatchObject({ title: 'Pay the council tax', tags: ['money', 'home'], order: 0 });
    expect(todo.steps.map((step: TodoStep): boolean => step.isCompleted)).toEqual([false, true]);
    expect(bed.changes.length).toBeGreaterThan(0);
  });

  it('counts smart lists and open to-dos per list', async (): Promise<void> => {
    await bed.service.createTodo(list.id, { title: 'Overdue', due: { date: '2026-11-19' } });
    await bed.service.createTodo(list.id, { title: 'Later', due: { date: '2026-12-25' }, isFlagged: true });
    const done: Todo = await bed.service.createTodo(list.id, { title: 'Done' });
    await bed.service.completeTodo(done.id, true);
    const overview: TodosOverview = await bed.service.overview();
    expect(overview.counts).toEqual({ today: 1, upcoming: 1, flagged: 1, completed: 1, all: 2 });
    expect(overview.lists.map((item: TodoListSummary): number => item.openCount)).toEqual([2]);
    const today: ReadonlyArray<Todo> = await bed.service.listTodos({ smartList: SmartListKind.Today });
    expect(today.map((item: Todo): string => item.title)).toEqual(['Overdue']);
  });

  it('updates fields, clears them with null, and moves a to-do between lists', async (): Promise<void> => {
    const other: TodoList = await bed.service.createList({ name: 'Work' });
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Call', due: { date: '2026-11-21' } });
    bed.tick();
    const moved: Todo = await bed.service.updateTodo(todo.id, {
      title: 'Call Sam',
      due: null,
      listId: other.id,
      steps: [{ title: 'Find number', isCompleted: false }],
    });
    expect(moved).toMatchObject({ title: 'Call Sam', due: undefined, listId: other.id });
    expect(await bed.service.listTodos({ listId: list.id })).toEqual([]);
    expect(await bed.service.listTodos({ listId: other.id })).toEqual([moved]);
    await expect(bed.service.updateTodo(todo.id, { listId: createTodoListId() })).rejects.toThrow(
      TodoListNotFoundError,
    );
  });

  it('makes the next occurrence when a repeating to-do is completed', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Bins out',
      due: { date: '2026-11-23', time: '07:00' },
      reminderAt: '2026-11-23T06:45:00.000Z',
      repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [Weekday.Monday, Weekday.Thursday] },
      steps: [{ title: 'Recycling', isCompleted: true }],
    });
    const result: CompleteTodoResult = await bed.service.completeTodo(todo.id, true);
    expect(result.todo.completedAt).toBe('2026-11-20T10:00:00.000Z');
    expect(result.next).toMatchObject({
      title: 'Bins out',
      due: { date: '2026-11-26', time: '07:00' },
      reminderAt: '2026-11-26T06:45:00.000Z',
      completedAt: undefined,
    });
    expect(result.next?.steps[0]?.isCompleted).toBe(false);
    expect(result.next?.id).not.toBe(todo.id);
  });

  it('leaves the next occurrence to a service that makes it itself', async (): Promise<void> => {
    bed.microsoft.managesRepeats = true;
    await bed.engine.link({ listId: list.id, service: bed.microsoft.service, remoteListId: 'remote-list-1' });
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Water plants',
      due: { date: '2026-11-20' },
      repeat: { frequency: RepeatFrequency.Daily, interval: 1, weekdays: [] },
    });
    expect((await bed.service.completeTodo(todo.id, true)).next).toBeUndefined();
  });

  it('reorders, snoozes and deletes', async (): Promise<void> => {
    const first: Todo = await bed.service.createTodo(list.id, { title: 'First' });
    const second: Todo = await bed.service.createTodo(list.id, { title: 'Second' });
    await bed.service.reorderTodos([second.id, first.id]);
    expect((await bed.service.listTodos({ listId: list.id })).map((todo: Todo): string => todo.title)).toEqual([
      'Second',
      'First',
    ]);
    expect((await bed.service.snooze(first.id, 10)).reminderAt).toBe('2026-11-20T10:10:00.000Z');
    await bed.service.deleteTodo(first.id);
    expect(await bed.store.getTodo(first.id)).toBeUndefined();
    await bed.service.deleteList(list.id);
    expect(await bed.service.lists()).toEqual([]);
  });

  it('imports lists as new lists and exports them back', async (): Promise<void> => {
    await bed.service.importLists([
      { name: 'Shopping', todos: [{ title: 'Milk' }, { title: 'Eggs', isFlagged: true }] },
    ]);
    const lists: ReadonlyArray<TodoList> = await bed.service.lists();
    expect(lists.map((item: TodoList): string => item.name)).toEqual(['Home', 'Shopping']);
    const exported: ReadonlyArray<ExportedTodoList> = await bed.service.exportLists(lists[1]?.id);
    expect(exported[0]?.todos.map((todo: Todo): string => todo.title)).toEqual(['Milk', 'Eggs']);
  });
});

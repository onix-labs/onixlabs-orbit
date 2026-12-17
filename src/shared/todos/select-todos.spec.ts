import { describe, expect, it } from 'vitest';

import { countSmartLists } from './count-smart-lists';
import { createTodoId } from './create-todo-id';
import { createTodoListId } from './create-todo-list-id';
import { selectTodos } from './select-todos';
import { SmartListKind } from './smart-list-kind';
import type { Todo } from './todo';
import type { TodoListId } from './todo-list-id';
import { TodoPriority } from './todo-priority';

const listId: TodoListId = createTodoListId();

function todo(title: string, fields: Partial<Todo> = {}): Todo {
  return {
    id: createTodoId(),
    listId,
    title,
    notes: '',
    priority: TodoPriority.None,
    isFlagged: false,
    isArchived: false,
    order: 0,
    steps: [],
    tags: [],
    createdAt: '2026-11-20T09:00:00.000Z',
    updatedAt: '2026-11-20T09:00:00.000Z',
    ...fields,
  };
}

const todos: ReadonlyArray<Todo> = [
  todo('Overdue', { due: { date: '2026-11-19' }, order: 3 }),
  todo('Today', { due: { date: '2026-11-20', time: '08:00' }, order: 2, tags: ['work'] }),
  todo('Later', { due: { date: '2026-12-01' }, isFlagged: true, order: 1 }),
  todo('Tomorrow', { due: { date: '2026-11-21' }, order: 5 }),
  todo('Done', { completedAt: '2026-11-20T08:00:00.000Z', order: 0 }),
  todo('Gone', { isArchived: true, completedAt: '2026-11-19T08:00:00.000Z', order: 4, notes: 'milk' }),
];

function titles(picked: ReadonlyArray<Todo>): ReadonlyArray<string> {
  return picked.map((item: Todo): string => item.title);
}

describe('selectTodos', (): void => {
  it('picks the smart lists', (): void => {
    const today: string = '2026-11-20';
    expect(titles(selectTodos(todos, { smartList: SmartListKind.Today }, today))).toEqual(['Overdue', 'Today']);
    expect(titles(selectTodos(todos, { smartList: SmartListKind.Overdue }, today))).toEqual(['Overdue']);
    expect(titles(selectTodos(todos, { smartList: SmartListKind.Tomorrow }, today))).toEqual(['Tomorrow']);
    expect(titles(selectTodos(todos, { smartList: SmartListKind.Upcoming }, today))).toEqual(['Tomorrow', 'Later']);
    expect(titles(selectTodos(todos, { smartList: SmartListKind.Flagged }, today))).toEqual(['Later']);
    expect(titles(selectTodos(todos, { smartList: SmartListKind.Completed }, today))).toEqual(['Done', 'Gone']);
    expect(titles(selectTodos(todos, { smartList: SmartListKind.All }, today))).toEqual([
      'Overdue',
      'Today',
      'Tomorrow',
      'Later',
    ]);
    expect(countSmartLists(todos, today)).toEqual({
      today: 2,
      overdue: 1,
      tomorrow: 1,
      upcoming: 2,
      flagged: 1,
      completed: 2,
      anytime: 0,
      all: 4,
    });
  });

  it('keeps a to-do out of the dated lists until its start date, in Anytime meanwhile', (): void => {
    const today: string = '2026-11-20';
    const waiting: ReadonlyArray<Todo> = [
      todo('Starts later, due today', { due: { date: today }, startDate: '2026-11-22' }),
      todo('Started, due later', { due: { date: '2026-11-30' }, startDate: today }),
      todo('Starts later, due tomorrow', { due: { date: '2026-11-21' }, startDate: '2026-11-21' }),
      todo('Starts after tomorrow, due tomorrow', { due: { date: '2026-11-21' }, startDate: '2026-11-22' }),
      todo('No date'),
    ];

    expect(titles(selectTodos(waiting, { smartList: SmartListKind.Today }, today))).toEqual([]);
    expect(titles(selectTodos(waiting, { smartList: SmartListKind.Upcoming }, today))).toEqual(['Started, due later']);
    expect(titles(selectTodos(waiting, { smartList: SmartListKind.Tomorrow }, today))).toEqual([
      'Starts later, due tomorrow',
    ]);
    expect(titles(selectTodos(waiting, { smartList: SmartListKind.Anytime }, today))).toEqual([
      'Starts later, due today',
      'Starts later, due tomorrow',
      'Starts after tomorrow, due tomorrow',
      'No date',
    ]);
    expect(titles(selectTodos(waiting, { smartList: SmartListKind.Today }, '2026-11-22'))).toEqual([
      'Starts later, due today',
      'Starts later, due tomorrow',
      'Starts after tomorrow, due tomorrow',
    ]);
  });

  it('orders a list by place, and searches title, notes and tags', (): void => {
    expect(titles(selectTodos(todos, { listId }, '2026-11-20'))).toEqual([
      'Done',
      'Later',
      'Today',
      'Overdue',
      'Gone',
      'Tomorrow',
    ]);
    expect(titles(selectTodos(todos, { search: 'MILK' }, '2026-11-20'))).toEqual(['Gone']);
    expect(titles(selectTodos(todos, { search: '#work' }, '2026-11-20'))).toEqual(['Today']);
    expect(titles(selectTodos(todos, { tag: 'work' }, '2026-11-20'))).toEqual(['Today']);
  });
});

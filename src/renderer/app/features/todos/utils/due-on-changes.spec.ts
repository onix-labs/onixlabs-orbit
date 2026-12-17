import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { Todo } from '@shared/todos/todo';
import type { TodoDue } from '@shared/todos/todo-due';
import { TodoPriority } from '@shared/todos/todo-priority';
import { describe, expect, it } from 'vitest';

import { dueOnChanges } from './due-on-changes';

function todo(due: TodoDue | undefined, startDate: string | undefined): Todo {
  return {
    id: createTodoId(),
    listId: createTodoListId(),
    title: 'Post the parcel',
    notes: '',
    due,
    startDate,
    priority: TodoPriority.None,
    isFlagged: false,
    isArchived: false,
    order: 0,
    steps: [],
    tags: [],
    createdAt: '2026-11-20T09:00:00.000Z',
    updatedAt: '2026-11-20T09:00:00.000Z',
  };
}

describe('dueOnChanges', (): void => {
  it('moves the due day and keeps the time of day and its time zone', (): void => {
    const timed: Todo = todo({ date: '2026-11-18', time: '09:30', timeZone: 'Europe/London' }, undefined);

    expect(dueOnChanges(timed, '2026-11-21')).toEqual({
      due: { date: '2026-11-21', time: '09:30', timeZone: 'Europe/London' },
    });
  });

  it('gives a to-do with no due day just the day', (): void => {
    expect(dueOnChanges(todo(undefined, undefined), '2026-11-20')).toEqual({ due: { date: '2026-11-20' } });
    expect(dueOnChanges(undefined, '2026-11-20')).toEqual({ due: { date: '2026-11-20' } });
  });

  it('brings a start date after the new day back to it', (): void => {
    expect(dueOnChanges(todo({ date: '2026-11-30' }, '2026-11-25'), '2026-11-21')).toEqual({
      due: { date: '2026-11-21' },
      startDate: '2026-11-21',
    });
  });

  it('leaves a start date on or before the new day alone', (): void => {
    expect(dueOnChanges(todo({ date: '2026-11-30' }, '2026-11-21'), '2026-11-21')).toEqual({
      due: { date: '2026-11-21' },
    });
    expect(dueOnChanges(todo({ date: '2026-11-30' }, '2026-11-10'), '2026-11-21')).toEqual({
      due: { date: '2026-11-21' },
    });
  });
});

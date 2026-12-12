import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import { describe, expect, it } from 'vitest';

import type { TodoGroup } from '../models/todo-group';
import { groupOverdue } from './group-overdue';

function todo(title: string, date: string): Todo {
  return {
    id: createTodoId(),
    listId: createTodoListId(),
    title,
    notes: '',
    due: { date },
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

function shape(groups: ReadonlyArray<TodoGroup>): ReadonlyArray<string> {
  return groups.map(
    (group: TodoGroup): string =>
      `${group.heading ?? '-'}: ${group.todos.map((item: Todo): string => item.title).join(', ')}`,
  );
}

describe('groupOverdue', (): void => {
  it('puts the overdue to-dos together at the top, under their own heading', (): void => {
    const todos: ReadonlyArray<Todo> = [todo('Late', '2026-11-18'), todo('Now', '2026-11-20')];

    expect(shape(groupOverdue(todos, '2026-11-20'))).toEqual(['Overdue: Late', 'Today: Now']);
  });

  it('keeps one group without a heading when nothing is overdue', (): void => {
    expect(shape(groupOverdue([todo('Now', '2026-11-20')], '2026-11-20'))).toEqual(['-: Now']);
  });
});

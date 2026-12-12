import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import { createTodoSectionId } from '@shared/todos/create-todo-section-id';
import type { Todo } from '@shared/todos/todo';
import type { TodoListId } from '@shared/todos/todo-list-id';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoSection } from '@shared/todos/todo-section';
import { describe, expect, it } from 'vitest';

import type { TodoGroup } from '../models/todo-group';
import { groupBySection } from './group-by-section';

const listId: TodoListId = createTodoListId();
const at: string = '2026-11-20T09:00:00.000Z';

function section(name: string, order: number): TodoSection {
  return { id: createTodoSectionId(), listId, name, order, isFolded: false, createdAt: at, updatedAt: at };
}

function todo(title: string, filed?: TodoSection): Todo {
  return {
    id: createTodoId(),
    listId,
    sectionId: filed?.id,
    title,
    notes: '',
    priority: TodoPriority.None,
    isFlagged: false,
    isArchived: false,
    order: 0,
    steps: [],
    tags: [],
    createdAt: at,
    updatedAt: at,
  };
}

function shape(groups: ReadonlyArray<TodoGroup>): ReadonlyArray<string> {
  return groups.map(
    (group: TodoGroup): string =>
      `${group.heading ?? '-'}: ${group.todos.map((item: Todo): string => item.title).join(', ')}`,
  );
}

describe('groupBySection', (): void => {
  it('puts unfiled to-dos first, then each section with its own, in order', (): void => {
    const errands: TodoSection = section('Errands', 0);
    const calls: TodoSection = section('Calls', 1);
    const todos: ReadonlyArray<Todo> = [
      todo('Bread'),
      todo('Post', errands),
      todo('Mum', calls),
      todo('Bank', errands),
    ];

    expect(shape(groupBySection(todos, [errands, calls]))).toEqual(['-: Bread', 'Errands: Post, Bank', 'Calls: Mum']);
  });

  it('keeps a to-do whose section has gone with the unfiled ones', (): void => {
    const gone: TodoSection = section('Gone', 0);

    expect(shape(groupBySection([todo('Bread', gone)], []))).toEqual(['-: Bread']);
  });
});
